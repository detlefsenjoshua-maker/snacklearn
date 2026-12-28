import type { GeneratedCourseDraft } from "./course-generation";

export const MAX_AI_REQUEST_BYTES = 3_000_000;
export const MAX_AI_OUTPUT_TOKENS = 4000;
export const DEFAULT_AI_OUTPUT_TOKENS = 2000;
export const MAX_AI_REQUESTS_PER_DAY = 3;
export const AI_RATE_WINDOW_MS = 24 * 60 * 60 * 1000;

export interface AIUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  costUsd: number | null;
  measured: boolean;
}

export interface AIGenerationConfig {
  configured: boolean;
  isLive: boolean;
  maxSourceDocuments: number;
  maxTotalSourceCharacters: number;
  maxOutputTokens: number;
  maxRequestsPerDay: number;
  maxUsdPerRequest: number | null;
  priceConfigured: boolean;
}

export interface AIGenerationResponse {
  draft: GeneratedCourseDraft;
  providerId: string;
  isLive: boolean;
  usage: AIUsage;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function positiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function optionalCost(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isFinite(value) && value >= 0);
}

export function parseAiUsage(input: unknown): AIUsage {
  if (!isRecord(input)) throw new Error("Ungültige KI-Nutzungsdaten.");
  if (
    !nonNegativeInteger(input.inputTokens) ||
    !nonNegativeInteger(input.outputTokens) ||
    !nonNegativeInteger(input.totalTokens) ||
    input.totalTokens !== input.inputTokens + input.outputTokens ||
    !optionalCost(input.costUsd) ||
    typeof input.measured !== "boolean"
  ) {
    throw new Error("Ungültige KI-Nutzungsdaten.");
  }
  return {
    inputTokens: input.inputTokens,
    outputTokens: input.outputTokens,
    totalTokens: input.totalTokens,
    costUsd: input.costUsd,
    measured: input.measured,
  };
}

export function parseAiConfig(input: unknown): AIGenerationConfig {
  if (!isRecord(input)) throw new Error("Ungültige KI-Konfiguration.");
  if (
    typeof input.configured !== "boolean" ||
    typeof input.isLive !== "boolean" ||
    !positiveInteger(input.maxSourceDocuments) ||
    !positiveInteger(input.maxTotalSourceCharacters) ||
    !positiveInteger(input.maxOutputTokens) ||
    input.maxOutputTokens > MAX_AI_OUTPUT_TOKENS ||
    !positiveInteger(input.maxRequestsPerDay) ||
    !optionalCost(input.maxUsdPerRequest) ||
    typeof input.priceConfigured !== "boolean"
  ) {
    throw new Error("Ungültige KI-Konfiguration.");
  }
  return {
    configured: input.configured,
    isLive: input.isLive,
    maxSourceDocuments: input.maxSourceDocuments,
    maxTotalSourceCharacters: input.maxTotalSourceCharacters,
    maxOutputTokens: input.maxOutputTokens,
    maxRequestsPerDay: input.maxRequestsPerDay,
    maxUsdPerRequest: input.maxUsdPerRequest,
    priceConfigured: input.priceConfigured,
  };
}
