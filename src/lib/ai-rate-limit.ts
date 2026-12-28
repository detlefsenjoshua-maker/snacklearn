const requests = new Map<string, number[]>();

export interface AiRateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export function consumeAiRequest(
  key: string,
  now = Date.now(),
  limit: number,
  windowMs: number
): AiRateLimitResult {
  if (!Number.isInteger(limit) || limit < 1 || !Number.isFinite(windowMs) || windowMs <= 0) {
    throw new Error("Das KI-Rate-Limit ist ungültig.");
  }
  const recent = (requests.get(key) ?? []).filter((timestamp) => now - timestamp < windowMs);
  if (recent.length >= limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000));
    requests.set(key, recent);
    return { allowed: false, retryAfterSeconds };
  }
  recent.push(now);
  requests.set(key, recent);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function clearAiRateLimits(): void {
  requests.clear();
}
