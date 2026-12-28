import type {
  LearningUnit,
  QuizAttempt,
  QuizQuestion,
  ReviewCard,
  Subject,
} from "./types";

export interface ProgressInput {
  subjects: Subject[];
  units: LearningUnit[];
  questions: QuizQuestion[];
  quizAttempts?: QuizAttempt[];
  reviewCards: ReviewCard[];
}

export interface SubjectProgressDetails {
  progress: number;
  completionRate: number;
  quizRate: number | null;
  reviewRate: number | null;
}

function roundedProgress(value: number): number {
  return Math.min(10, Math.max(1, Math.round(value * 2) / 2));
}

function cardStrength(card: ReviewCard): number {
  const repetitionScore = Math.min(1, card.repetitions / 3);
  const easeScore = Math.min(1, Math.max(0, (card.easeFactor - 1.3) / 1.5));
  return repetitionScore * 0.7 + easeScore * 0.3;
}

export function calculateSubjectProgress(
  input: ProgressInput,
  subjectId: string
): SubjectProgressDetails {
  const units = input.units.filter((unit) => unit.subjectId === subjectId);
  if (units.length === 0) {
    return { progress: 1, completionRate: 0, quizRate: null, reviewRate: null };
  }

  const unitIds = new Set(units.map((unit) => unit.id));
  const completionRate = units.filter((unit) => unit.completed).length / units.length;
  const attempts = (input.quizAttempts ?? []).filter(
    (attempt) => attempt.subjectId === subjectId || unitIds.has(attempt.unitId)
  );
  const quizRate = attempts.length > 0
    ? attempts.filter((attempt) => attempt.correct).length / attempts.length
    : null;
  const cards = input.reviewCards.filter((card) => card.subjectId === subjectId);
  const reviewRate = cards.length > 0
    ? cards.reduce((sum, card) => sum + cardStrength(card), 0) / cards.length
    : null;
  const weightedRate = completionRate * 0.5 + (quizRate ?? 0.5) * 0.3 + (reviewRate ?? 0.5) * 0.2;

  return {
    progress: roundedProgress(1 + weightedRate * 9),
    completionRate,
    quizRate,
    reviewRate,
  };
}

export function recalculateSubjectProgress(input: ProgressInput): Subject[] {
  return input.subjects.map((subject) => {
    if (subject.progressMode === "manual") return subject;
    return {
      ...subject,
      progress: calculateSubjectProgress(input, subject.id).progress,
      progressMode: "automatic",
    };
  });
}
