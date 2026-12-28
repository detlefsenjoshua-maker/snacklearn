import type { ReviewCard } from "./types";

export type RecallRating = "again" | "hard" | "good" | "easy";

export function scheduleReview(
  card: ReviewCard,
  rating: RecallRating,
  now: Date = new Date()
): ReviewCard {
  let { easeFactor, interval, repetitions } = card;

  switch (rating) {
    case "again":
      repetitions = 0;
      interval = 0;
      easeFactor = Math.max(1.3, easeFactor - 0.2);
      break;
    case "hard":
      repetitions = Math.max(0, repetitions - 1);
      interval = repetitions === 0 ? 1 : Math.max(1, Math.round(interval * 1.2));
      easeFactor = Math.max(1.3, easeFactor - 0.15);
      break;
    case "good":
      repetitions += 1;
      if (repetitions === 1) interval = 1;
      else if (repetitions === 2) interval = 3;
      else interval = Math.round(interval * easeFactor);
      break;
    case "easy":
      repetitions += 1;
      if (repetitions === 1) interval = 2;
      else if (repetitions === 2) interval = 5;
      else interval = Math.round(interval * easeFactor * 1.3);
      easeFactor = easeFactor + 0.15;
      break;
  }

  const nextReview = new Date(now);
  nextReview.setDate(nextReview.getDate() + interval);

  return {
    ...card,
    easeFactor,
    interval,
    repetitions,
    lastReviewedAt: now.toISOString(),
    nextReviewDate: nextReview.toISOString(),
  };
}

export function createReviewCard(
  id: string,
  unitId: string,
  subjectId: string,
  front: string,
  back: string,
  now: Date = new Date()
): ReviewCard {
  return {
    id,
    unitId,
    subjectId,
    front,
    back,
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReviewDate: now.toISOString(),
  };
}

export function getDueCards(cards: ReviewCard[], now: Date = new Date()): ReviewCard[] {
  const nowIso = now.toISOString();
  return cards
    .filter((c) => c.nextReviewDate <= nowIso)
    .sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate));
}
