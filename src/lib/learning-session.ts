import type { QuizQuestion, ReviewCard, StudySession, UnitDuration } from "./types";

export type SnackHopItem =
  | { kind: "quiz"; question: QuizQuestion; options: string[] }
  | { kind: "review"; card: ReviewCard };

function seedHash(input: string): number {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleItems<T>(items: readonly T[], seed: string): T[] {
  const shuffled = [...items];
  const random = seededRandom(seedHash(seed));
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
  }
  return shuffled;
}

export function buildQuizOptions(question: QuizQuestion, seed: string): string[] {
  return shuffleItems(
    [...new Set([question.correctAnswer, ...question.wrongAnswers])],
    `${seed}:${question.id}`
  );
}

export function createSnackHopItems(
  questions: readonly QuizQuestion[],
  reviewCards: readonly ReviewCard[],
  limit: number,
  seed: string
): SnackHopItem[] {
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw new Error("Die Snack-Hop-Länge muss eine Ganzzahl zwischen 1 und 50 sein.");
  }

  const quizItems = shuffleItems(questions, `${seed}:quiz`).map((question) => ({
    kind: "quiz" as const,
    question,
    options: buildQuizOptions(question, `${seed}:options`),
  }));
  const reviewItems = shuffleItems(reviewCards, `${seed}:review`).map((card) => ({
    kind: "review" as const,
    card,
  }));
  const items: SnackHopItem[] = [];
  let quizIndex = 0;
  let reviewIndex = 0;

  while (items.length < limit && (quizIndex < quizItems.length || reviewIndex < reviewItems.length)) {
    if (quizIndex < quizItems.length && (items.length % 2 === 0 || reviewIndex >= reviewItems.length)) {
      items.push(quizItems[quizIndex]);
      quizIndex += 1;
    } else if (reviewIndex < reviewItems.length) {
      items.push(reviewItems[reviewIndex]);
      reviewIndex += 1;
    }
  }

  return items;
}

export function elapsedSecondsBetween(startedAt: number, finishedAt: number): number {
  if (!Number.isFinite(startedAt) || !Number.isFinite(finishedAt) || finishedAt < startedAt) {
    throw new Error("Ungültiger Lernzeitraum.");
  }
  return Math.floor((finishedAt - startedAt) / 1000);
}

export function remainingHopSeconds(
  duration: UnitDuration,
  startedAt: number,
  now: number
): number {
  if (duration !== 5 && duration !== 10) throw new Error("Ungültige Hop-Dauer.");
  return Math.max(0, duration * 60 - elapsedSecondsBetween(startedAt, now));
}

export function sessionDurationSeconds(
  session: Pick<StudySession, "durationMinutes" | "durationSeconds">
): number {
  return session.durationSeconds ?? Math.round(session.durationMinutes * 60);
}

export function formatMinutesFromSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) throw new Error("Ungültige Lernzeit.");
  const minutes = Math.round((seconds / 60) * 10) / 10;
  return String(minutes).replace(".", ",");
}

export interface ActivePeriod {
  accumulatedSeconds: number;
  startedAt: number | null;
}

export function activePeriodSeconds(period: ActivePeriod, now: number): number {
  return period.accumulatedSeconds + (
    period.startedAt === null ? 0 : elapsedSecondsBetween(period.startedAt, now)
  );
}

export function pauseActivePeriod(period: ActivePeriod, now: number): ActivePeriod {
  if (period.startedAt === null) return period;
  return { accumulatedSeconds: activePeriodSeconds(period, now), startedAt: null };
}

export function resumeActivePeriod(period: ActivePeriod, now: number): ActivePeriod {
  if (period.startedAt !== null) return period;
  return { ...period, startedAt: now };
}

export function snackHopXp(completedItems: number, correctItems: number): number {
  if (
    !Number.isInteger(completedItems) ||
    !Number.isInteger(correctItems) ||
    completedItems < 0 ||
    correctItems < 0 ||
    correctItems > completedItems
  ) {
    throw new Error("Ungültige Snack-Hop-Auswertung.");
  }
  return completedItems * 10 + correctItems * 5;
}
