import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_AI_OUTPUT_TOKENS,
  MAX_AI_OUTPUT_TOKENS,
  parseAiConfig,
  parseAiUsage,
} from "../src/lib/ai-generation.ts";
import { clearAiRateLimits, consumeAiRequest } from "../src/lib/ai-rate-limit.ts";
import { parseCourseGenerationRequest } from "../src/lib/course-generation.ts";
import {
  MISTRAL_API_URL,
  calculateMistralCostUsd,
  estimateMistralInputTokens,
  generateMistralCourse,
} from "../src/lib/mistral-course-provider.ts";

function draft() {
  return {
    units: [{ key: "one", title: "Einheit", description: "", content: "Inhalt" }],
    questions: [{
      unitKey: "one",
      question: "Frage?",
      correctAnswer: "Richtig",
      wrongAnswers: ["Falsch 1", "Falsch 2", "Falsch 3"],
      explanation: "Erklärung",
    }],
    reviewCards: [{ unitKey: "one", front: "Front", back: "Back" }],
  };
}

function request() {
  return {
    subjectId: "subject",
    topic: "Synthetisches Thema",
    duration: 5,
    sourceDocuments: [{ id: "doc", name: "privater-dateiname.txt", text: "Synthetischer Quelltext" }],
  };
}

function payload(content = JSON.stringify(draft()), usage = { prompt_tokens: 120, completion_tokens: 40, total_tokens: 160 }) {
  return {
    choices: [{ message: { content } }],
    usage,
  };
}

test("Mistral-Adapter neutralisiert Dateinamen und berechnet gemessene Nutzung", async () => {
  let capturedUrl = "";
  let capturedInit;
  const fetchImpl = async (url, init) => {
    capturedUrl = String(url);
    capturedInit = init;
    return new Response(JSON.stringify(payload()), { status: 200 });
  };
  const result = await generateMistralCourse(request(), {
    apiKey: "test-credential",
    model: "test-model",
    maxOutputTokens: 123,
    inputUsdPerMillion: 1,
    outputUsdPerMillion: 2,
    fetchImpl,
  });
  assert.equal(capturedUrl, MISTRAL_API_URL);
  assert.equal(capturedInit.method, "POST");
  assert.equal(capturedInit.headers.Authorization, "Bearer test-credential");
  const body = JSON.parse(capturedInit.body);
  assert.equal(body.model, "test-model");
  assert.equal(body.max_tokens, 123);
  assert.deepEqual(body.response_format, { type: "json_object" });
  assert.ok(!capturedInit.body.includes("privater-dateiname.txt"));
  assert.ok(capturedInit.body.includes("Dokument 1"));
  assert.ok(capturedInit.body.includes("Synthetischer Quelltext"));
  assert.equal(result.providerId, "mistral:test-model");
  assert.deepEqual(result.draft, draft());
  assert.deepEqual(result.usage, {
    inputTokens: 120,
    outputTokens: 40,
    totalTokens: 160,
    costUsd: 0.0002,
    measured: true,
  });
  assert.equal(estimateMistralInputTokens(request()), Math.ceil((request().topic.length + request().sourceDocuments[0].text.length) / 3));
  assert.equal(calculateMistralCostUsd(100, 50), null);
  assert.throws(() => calculateMistralCostUsd(100, 50, 1), /unvollständig/);
});

test("Mistral-HTTP-Fehler enthalten keine Antwortdaten oder Zugangsdaten", async () => {
  const fetchImpl = async () => new Response("vertrauliche antwort", { status: 401 });
  await assert.rejects(
    generateMistralCourse(request(), {
      apiKey: "test-credential",
      model: "test-model",
      maxOutputTokens: 100,
      fetchImpl,
    }),
    (error) => {
      assert.match(error.message, /HTTP 401/);
      assert.ok(!error.message.includes("vertrauliche antwort"));
      assert.ok(!error.message.includes("test-credential"));
      return true;
    }
  );
});

test("Mistral-Adapter weist ungültiges JSON und Nutzungsdaten zurück", async () => {
  const invalidJson = await generateMistralCourse(request(), {
    apiKey: "test-credential",
    model: "test-model",
    maxOutputTokens: 100,
    fetchImpl: async () => new Response(JSON.stringify(payload("kein-json")), { status: 200 }),
  }).then(() => null, (error) => error);
  assert.match(invalidJson.message, / Kursentwurf|Kursentwurf/);

  const invalidUsage = await generateMistralCourse(request(), {
    apiKey: "test-credential",
    model: "test-model",
    maxOutputTokens: 100,
    fetchImpl: async () => new Response(JSON.stringify(payload(JSON.stringify(draft()), { prompt_tokens: 10, completion_tokens: 5, total_tokens: 99 })), { status: 200 }),
  }).then(() => null, (error) => error);
  assert.match(invalidUsage.message, /Nutzungsdaten/);
});

test("Rate-Limit blockiert vierte Anfrage und lässt das Fenster ablaufen", () => {
  clearAiRateLimits();
  const now = 1_000_000;
  for (let index = 0; index < 3; index += 1) {
    assert.deepEqual(consumeAiRequest("local", now + index, 3, 1000), { allowed: true, retryAfterSeconds: 0 });
  }
  const blocked = consumeAiRequest("local", now + 3, 3, 1000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);
  assert.equal(consumeAiRequest("local", now + 1000, 3, 1000).allowed, true);
  assert.throws(() => consumeAiRequest("local", now, 0, 1000), /Rate-Limit/);
  clearAiRateLimits();
});

test("KI-Konfiguration und Nutzungsdaten werden strikt validiert", () => {
  const config = {
    configured: true,
    isLive: false,
    maxSourceDocuments: 21,
    maxTotalSourceCharacters: 500000,
    maxOutputTokens: DEFAULT_AI_OUTPUT_TOKENS,
    maxRequestsPerDay: 3,
    maxUsdPerRequest: null,
    priceConfigured: false,
  };
  assert.deepEqual(parseAiConfig(config), config);
  assert.throws(() => parseAiConfig({ ...config, maxOutputTokens: MAX_AI_OUTPUT_TOKENS + 1 }), /KI-Konfiguration/);
  assert.deepEqual(parseAiUsage({ inputTokens: 2, outputTokens: 3, totalTokens: 5, costUsd: null, measured: false }), {
    inputTokens: 2,
    outputTokens: 3,
    totalTokens: 5,
    costUsd: null,
    measured: false,
  });
  assert.throws(() => parseAiUsage({ inputTokens: 2, outputTokens: 3, totalTokens: 6, costUsd: null, measured: false }), /Nutzungsdaten/);
});

test("Kursanfragen akzeptieren 21 und weisen 22 Dokumente zurück", () => {
  const documents = (count) => Array.from({ length: count }, (_, index) => ({
    id: `doc-${index}`,
    name: `document-${index}.txt`,
    text: `Synthetischer Text ${index}`,
  }));
  assert.equal(parseCourseGenerationRequest({ ...request(), sourceDocuments: documents(21) }).sourceDocuments.length, 21);
  assert.throws(() => parseCourseGenerationRequest({ ...request(), sourceDocuments: documents(22) }), /1 bis 21/);
});
