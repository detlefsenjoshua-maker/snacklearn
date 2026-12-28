import type {
  AppState,
  CalendarEvent,
  LearningUnit,
  QuizAttempt,
  QuizQuestion,
  ReviewCard,
  UnitDiagramKind,
  UnitDuration,
} from "./types";

export interface UnitCorrection {
  subjectId: string;
  title: string;
  description: string;
  content: string;
  duration: UnitDuration;
  diagram?: UnitDiagramKind;
}

export interface QuestionCorrection {
  question: string;
  correctAnswer: string;
  wrongAnswersText: string;
  explanation: string;
  misconception: string;
}

export interface ValidatedQuestionCorrection {
  question: string;
  correctAnswer: string;
  wrongAnswers: string[];
  explanation: string;
  misconception?: string;
}

export interface ReviewCardCorrection {
  front: string;
  back: string;
}

export interface FileCorrection {
  name: string;
  subjectId?: string;
}

export interface LearningDuplicateIds {
  units: Set<string>;
  questions: Set<string>;
  reviewCards: Set<string>;
  files: Set<string>;
}

export interface UnitReferenceState {
  units: LearningUnit[];
  questions: QuizQuestion[];
  reviewCards: ReviewCard[];
  quizAttempts?: QuizAttempt[];
}

const diagramKinds: readonly UnitDiagramKind[] = [
  "learning-loop",
  "material-flow",
  "marketing-mix",
  "break-even",
];

function splitAnswerLines(value: string): string[] {
  return value
    .split("\n")
    .map((answer) => answer.trim())
    .filter((answer) => answer.length > 0);
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase("de-DE")
    .trim()
    .replace(/\s+/g, " ");
}

export function matchesLearningSearch(value: string, query: string): boolean {
  const normalizedQuery = normalizeSearchText(query);
  return !normalizedQuery || normalizeSearchText(value).includes(normalizedQuery);
}

function validatedText(
  value: string,
  maximum: number,
  label: string,
  allowEmpty = false
): string {
  const trimmed = value.trim();
  if ((!allowEmpty && !trimmed) || trimmed.length > maximum) {
    throw new Error(
      allowEmpty
        ? `${label} darf höchstens ${maximum} Zeichen enthalten.`
        : `${label} ist erforderlich und darf höchstens ${maximum} Zeichen enthalten.`
    );
  }
  return trimmed;
}

export function validateUnitCorrection(input: UnitCorrection): UnitCorrection {
  const subjectId = validatedText(input.subjectId, 200, "Das Fach");
  const title = validatedText(input.title, 300, "Der Titel");
  const description = validatedText(input.description, 1000, "Die Kurzbeschreibung", true);
  const content = validatedText(
    input.content.trim() || description || title,
    50_000,
    "Der Inhalt"
  );
  if (input.duration !== 5 && input.duration !== 10) {
    throw new Error("Die Dauer muss 5 oder 10 Minuten betragen.");
  }
  if (input.diagram !== undefined && !diagramKinds.includes(input.diagram)) {
    throw new Error("Das Lernschema ist ungültig.");
  }
  return {
    subjectId,
    title,
    description,
    content,
    duration: input.duration,
    diagram: input.diagram,
  };
}

export function validateQuestionCorrection(
  input: QuestionCorrection
): ValidatedQuestionCorrection {
  const question = validatedText(input.question, 2000, "Die Frage");
  const correctAnswer = validatedText(input.correctAnswer, 5000, "Die richtige Antwort");
  const explanation = validatedText(input.explanation, 5000, "Die Erklärung");
  const misconception = validatedText(input.misconception, 1000, "Der Denkfehler-Hinweis", true);
  const wrongAnswers = splitAnswerLines(input.wrongAnswersText).map((answer) =>
    validatedText(answer, 5000, "Jede falsche Antwort")
  );
  if (wrongAnswers.length !== 3) {
    throw new Error("Gib genau drei falsche Antworten ein, eine pro Zeile.");
  }
  const normalizedAnswers = wrongAnswers.map(normalizeSearchText);
  if (
    new Set(normalizedAnswers).size !== normalizedAnswers.length ||
    normalizedAnswers.includes(normalizeSearchText(correctAnswer))
  ) {
    throw new Error("Die richtige und alle falschen Antworten müssen eindeutig sein.");
  }
  return {
    question,
    correctAnswer,
    wrongAnswers,
    explanation,
    misconception: misconception || undefined,
  };
}

export function validateReviewCardCorrection(
  input: ReviewCardCorrection
): ReviewCardCorrection {
  return {
    front: validatedText(input.front, 5000, "Die Kartenfrage"),
    back: validatedText(input.back, 5000, "Die Kartenantwort"),
  };
}

function fileExtension(name: string): string {
  return name.match(/\.[^.\/\\]+$/)?.[0].toLocaleLowerCase("de-DE") ?? "";
}

export function validateFileCorrection(
  input: FileCorrection,
  currentName: string
): FileCorrection {
  const name = validatedText(input.name, 255, "Der Dateiname");
  if (fileExtension(name) !== fileExtension(currentName)) {
    throw new Error(`Die Dateiendung ${fileExtension(currentName)} muss erhalten bleiben.`);
  }
  const subjectId = input.subjectId?.trim() || undefined;
  if (subjectId && subjectId.length > 200) {
    throw new Error("Die Fach-ID ist zu lang.");
  }
  return { name, subjectId };
}

function duplicateIds<T>(
  items: T[],
  getId: (item: T) => string,
  getKey: (item: T) => string
): Set<string> {
  const groups = new Map<string, string[]>();
  for (const item of items) {
    const key = getKey(item);
    groups.set(key, [...(groups.get(key) ?? []), getId(item)]);
  }
  return new Set([...groups.values()].filter((ids) => ids.length > 1).flat());
}

export function findLearningDuplicates(
  state: Pick<AppState, "units" | "questions" | "reviewCards" | "files">
): LearningDuplicateIds {
  return {
    units: duplicateIds(
      state.units,
      (unit) => unit.id,
      (unit) => JSON.stringify([unit.subjectId, normalizeSearchText(unit.title)])
    ),
    questions: duplicateIds(
      state.questions,
      (question) => question.id,
      (question) => JSON.stringify([question.unitId, normalizeSearchText(question.question)])
    ),
    reviewCards: duplicateIds(
      state.reviewCards,
      (card) => card.id,
      (card) => JSON.stringify([card.unitId, normalizeSearchText(card.front)])
    ),
    files: duplicateIds(
      state.files,
      (file) => file.id,
      (file) => JSON.stringify([normalizeSearchText(file.name), file.size])
    ),
  };
}

export function isUnitPlanEvent(event: CalendarEvent, unit: LearningUnit): boolean {
  if (!event.planId || event.type !== "learning") return false;
  if (event.unitId !== undefined) return event.unitId === unit.id;
  return event.reviewCardId === undefined &&
    event.subjectId === unit.subjectId &&
    event.title === `Lernen: ${unit.title}`;
}

export function isReviewCardPlanEvent(event: CalendarEvent, card: ReviewCard): boolean {
  if (!event.planId || event.type !== "learning") return false;
  if (event.reviewCardId !== undefined) return event.reviewCardId === card.id;
  return event.unitId === undefined &&
    event.subjectId === card.subjectId &&
    event.title === `Wiederholen: ${card.front}`;
}

export function deleteUnitReferences<T extends UnitReferenceState>(
  state: T,
  unitId: string
): UnitReferenceState {
  return {
    units: state.units.filter((unit) => unit.id !== unitId),
    questions: state.questions.filter((question) => question.unitId !== unitId),
    reviewCards: state.reviewCards.filter((card) => card.unitId !== unitId),
    quizAttempts: state.quizAttempts?.filter((attempt) => attempt.unitId !== unitId),
  };
}
