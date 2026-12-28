import { connection, NextResponse } from "next/server";
import {
  MAX_AI_OUTPUT_TOKENS,
  MAX_AI_REQUEST_BYTES,
  MAX_AI_REQUESTS_PER_DAY,
  AI_RATE_WINDOW_MS,
  DEFAULT_AI_OUTPUT_TOKENS,
  parseAiUsage,
  type AIGenerationConfig,
} from "@/lib/ai-generation";
import { consumeAiRequest } from "@/lib/ai-rate-limit";
import {
  MAX_COURSE_SOURCE_DOCUMENTS,
  MAX_TOTAL_SOURCE_CHARACTERS,
  generateValidatedCourse,
  parseCourseGenerationRequest,
  parseGeneratedCourseDraft,
  type CourseGenerationRequest,
} from "@/lib/course-generation";
import { deterministicFakeProvider } from "@/lib/course-generation-fake";
import {
  calculateMistralCostUsd,
  estimateMistralInputTokens,
  generateMistralCourse,
} from "@/lib/mistral-course-provider";

interface LocalAiConfig {
  mock: boolean;
  configured: boolean;
  isLive: boolean;
  apiKey: string;
  model: string;
  maxOutputTokens: number;
  inputRate?: number;
  outputRate?: number;
  maxUsd: number | null;
  priceConfigured: boolean;
}

function json(body: unknown, status = 200, headers?: Record<string, string>): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0", ...headers },
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function localAccessError(request: Request): NextResponse | null {
  if (process.env.SNACKLEARN_LOCAL_AI !== "true") {
    return json({ error: "Die lokale KI-Nutzung ist deaktiviert." }, 503);
  }
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return json({ error: "Ungültige Anfrageadresse." }, 400);
  }
  const host = (request.headers.get("host") ?? url.host).toLowerCase();
  const hostname = host.startsWith("[")
    ? host.slice(1, host.indexOf("]"))
    : host.split(":")[0];
  if (!["127.0.0.1", "localhost", "::1"].includes(hostname)) {
    return json({ error: "Die KI-Route ist nur über Loopback verfügbar." }, 403);
  }
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const originUrl = new URL(origin);
      if (originUrl.protocol !== url.protocol || originUrl.host.toLowerCase() !== host) {
        return json({ error: "Die Anfrage-Origin ist nicht zulässig." }, 403);
      }
    } catch {
      return json({ error: "Die Anfrage-Origin ist ungültig." }, 403);
    }
  }
  return null;
}

function optionalNumber(name: string): number | undefined {
  const raw = process.env[name]?.trim();
  if (!raw) return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} ist ungültig.`);
  }
  return value;
}

function outputTokenLimit(): number {
  const configured = optionalNumber("MISTRAL_MAX_OUTPUT_TOKENS") ?? DEFAULT_AI_OUTPUT_TOKENS;
  if (!Number.isInteger(configured) || configured < 1 || configured > MAX_AI_OUTPUT_TOKENS) {
    throw new Error(`MISTRAL_MAX_OUTPUT_TOKENS muss zwischen 1 und ${MAX_AI_OUTPUT_TOKENS} liegen.`);
  }
  return configured;
}

function localConfig(): LocalAiConfig {
  const mock = process.env.SNACKLEARN_AI_MOCK === "true";
  if (mock) {
    return {
      mock: true,
      configured: true,
      isLive: false,
      apiKey: "",
      model: "",
      maxOutputTokens: DEFAULT_AI_OUTPUT_TOKENS,
      maxUsd: null,
      priceConfigured: false,
    };
  }
  const apiKey = process.env.MISTRAL_API_KEY?.trim() ?? "";
  const model = process.env.MISTRAL_MODEL?.trim() ?? "";
  if (Boolean(apiKey) !== Boolean(model)) {
    throw new Error("MISTRAL_API_KEY und MISTRAL_MODEL müssen gemeinsam konfiguriert werden.");
  }
  const inputRate = optionalNumber("MISTRAL_INPUT_USD_PER_MILLION");
  const outputRate = optionalNumber("MISTRAL_OUTPUT_USD_PER_MILLION");
  if (Boolean(inputRate !== undefined) !== Boolean(outputRate !== undefined)) {
    throw new Error("Beide Mistral-Preiswerte müssen gemeinsam konfiguriert werden.");
  }
  const maxUsd = optionalNumber("MISTRAL_MAX_USD_PER_REQUEST") ?? null;
  const priceConfigured = inputRate !== undefined && outputRate !== undefined;
  if (maxUsd !== null && !priceConfigured) {
    throw new Error("MISTRAL_MAX_USD_PER_REQUEST benötigt beide Preiswerte.");
  }
  const liveConfigured = Boolean(apiKey && model);
  return {
    mock,
    configured: mock || liveConfigured,
    isLive: !mock && liveConfigured,
    apiKey,
    model,
    maxOutputTokens: outputTokenLimit(),
    inputRate,
    outputRate,
    maxUsd,
    priceConfigured,
  };
}

function publicConfig(config: LocalAiConfig): AIGenerationConfig {
  return {
    configured: config.configured,
    isLive: config.isLive,
    maxSourceDocuments: MAX_COURSE_SOURCE_DOCUMENTS,
    maxTotalSourceCharacters: MAX_TOTAL_SOURCE_CHARACTERS,
    maxOutputTokens: config.maxOutputTokens,
    maxRequestsPerDay: MAX_AI_REQUESTS_PER_DAY,
    maxUsdPerRequest: config.maxUsd,
    priceConfigured: config.priceConfigured,
  };
}

export async function GET(request: Request) {
  await connection();
  const accessError = localAccessError(request);
  if (accessError) return accessError;
  try {
    return json(publicConfig(localConfig()));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Ungültige KI-Konfiguration." }, 500);
  }
}

async function parseRequest(request: Request): Promise<
  | { request: CourseGenerationRequest }
  | { response: NextResponse }
> {
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return { response: json({ error: "Application/JSON wird benötigt." }, 415) };
  }
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_AI_REQUEST_BYTES) {
    return { response: json({ error: "Die KI-Anfrage ist zu groß." }, 413) };
  }
  let body: unknown;
  try {
    body = JSON.parse(raw) as unknown;
  } catch {
    return { response: json({ error: "Die KI-Anfrage enthält kein gültiges JSON." }, 400) };
  }
  if (!isRecord(body) || body.privacyAccepted !== true || body.costAccepted !== true) {
    return { response: json({ error: "Datenschutz- und Kostenbestätigung fehlen." }, 400) };
  }
  try {
    return { request: parseCourseGenerationRequest(body.request) };
  } catch (error) {
    return {
      response: json({
        error: error instanceof Error ? error.message : "Ungültige Kursanfrage.",
      }, 400),
    };
  }
}

export async function POST(request: Request) {
  await connection();
  const accessError = localAccessError(request);
  if (accessError) return accessError;
  let config: LocalAiConfig;
  try {
    config = localConfig();
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Ungültige KI-Konfiguration." }, 500);
  }
  if (!config.configured) {
    return json({ error: "Mistral ist noch nicht konfiguriert." }, 503);
  }
  const parsed = await parseRequest(request);
  if ("response" in parsed) return parsed.response;
  const courseRequest = parsed.request;
  const rate = consumeAiRequest(
    "local",
    Date.now(),
    MAX_AI_REQUESTS_PER_DAY,
    AI_RATE_WINDOW_MS
  );
  if (!rate.allowed) {
    return json(
      { error: "Das tägliche KI-Limit ist erreicht. Bitte versuche es später erneut." },
      429,
      { "Retry-After": String(rate.retryAfterSeconds) }
    );
  }

  if (config.mock) {
    try {
      const generated = await generateValidatedCourse(deterministicFakeProvider, courseRequest);
      const inputTokens = estimateMistralInputTokens(courseRequest);
      const outputTokens = Math.min(1000, config.maxOutputTokens);
      return json({
        draft: generated.draft,
        providerId: generated.providerId,
        isLive: false,
        usage: parseAiUsage({
          inputTokens,
          outputTokens,
          totalTokens: inputTokens + outputTokens,
          costUsd: null,
          measured: false,
        }),
      });
    } catch {
      return json({ error: "Der Demo-Entwurf konnte nicht erstellt werden." }, 500);
    }
  }

  try {
    const estimatedInputTokens = estimateMistralInputTokens(courseRequest);
    const estimatedCost = calculateMistralCostUsd(
      estimatedInputTokens,
      config.maxOutputTokens,
      config.inputRate,
      config.outputRate
    );
    if (config.maxUsd !== null && estimatedCost !== null && estimatedCost > config.maxUsd) {
      return json({
        error: `Die geschätzten Kosten von ${estimatedCost} USD überschreiten das Limit von ${config.maxUsd} USD.`,
      }, 413);
    }
    const generated = await generateMistralCourse(courseRequest, {
      apiKey: config.apiKey,
      model: config.model,
      maxOutputTokens: config.maxOutputTokens,
      inputUsdPerMillion: config.inputRate,
      outputUsdPerMillion: config.outputRate,
    });
    return json({
      draft: parseGeneratedCourseDraft(generated.draft),
      providerId: generated.providerId,
      isLive: true,
      usage: parseAiUsage(generated.usage),
    });
  } catch {
    return json({
      error: "Mistral konnte den Entwurf nicht erstellen. Prüfe Modell, Kontingent und Netzwerk.",
    }, 502);
  }
}
