import type {
  LearningUnit,
  QuizQuestion,
  ReviewCard,
  UnitDuration,
  UnitDiagramKind,
} from "./types";

export const MAX_TOTAL_SOURCE_CHARACTERS = 500_000;
export const MAX_COURSE_UNITS = 24;
export const MAX_COURSE_SOURCE_DOCUMENTS = 21;

export interface CourseSourceDocument {
  id: string;
  name: string;
  text: string;
}

export interface CourseGenerationRequest {
  subjectId: string;
  topic: string;
  duration: UnitDuration;
  sourceDocuments: CourseSourceDocument[];
}

export interface GeneratedUnitDraft {
  key: string;
  title: string;
  description: string;
  content: string;
  diagram?: UnitDiagramKind;
}

export interface GeneratedQuestionDraft {
  unitKey: string;
  question: string;
  correctAnswer: string;
  wrongAnswers: string[];
  explanation: string;
  misconception?: string;
}

export interface GeneratedReviewCardDraft {
  unitKey: string;
  front: string;
  back: string;
}

export interface GeneratedCourseDraft {
  units: GeneratedUnitDraft[];
  questions: GeneratedQuestionDraft[];
  reviewCards: GeneratedReviewCardDraft[];
}

export interface CourseGenerationProvider {
  readonly id: string;
  readonly isLive: boolean;
  generateCourse(request: CourseGenerationRequest): Promise<unknown>;
}

export interface CourseGenerationResult {
  draft: GeneratedCourseDraft;
  providerId: string;
  isLive: boolean;
}

export interface MaterializeCourseOptions {
  draft: GeneratedCourseDraft;
  subjectId: string;
  duration: UnitDuration;
  createdAt: string;
  createId: () => string;
}

export interface MaterializedCourse {
  units: LearningUnit[];
  questions: QuizQuestion[];
  reviewCards: ReviewCard[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown, maxLength: number, allowEmpty = false): value is string {
  return (
    typeof value === "string" &&
    value.length <= maxLength &&
    (allowEmpty || value.trim().length > 0)
  );
}

function isUnitDiagramKind(value: unknown): value is UnitDiagramKind {
  return (
    value === "learning-loop" ||
    value === "material-flow" ||
    value === "marketing-mix" ||
    value === "break-even"
  );
}

function invalid(message: string): never {
  throw new Error(`Ungültige Kursgenerierung: ${message}`);
}

export function parseCourseGenerationRequest(
  input: unknown
): CourseGenerationRequest {
  if (!isRecord(input)) invalid("Die Anfrage muss ein Objekt sein.");
  if (!isText(input.subjectId, 200)) invalid("subjectId fehlt oder ist zu lang.");
  if (!isText(input.topic, 200)) invalid("Ein Thema mit höchstens 200 Zeichen ist erforderlich.");
  if (input.duration !== 5 && input.duration !== 10) {
    invalid("Die Dauer muss 5 oder 10 Minuten betragen.");
  }
  if (
    !Array.isArray(input.sourceDocuments) ||
    input.sourceDocuments.length === 0 ||
    input.sourceDocuments.length > MAX_COURSE_SOURCE_DOCUMENTS
  ) {
    invalid(`Es werden 1 bis ${MAX_COURSE_SOURCE_DOCUMENTS} Quelldokumente benötigt.`);
  }

  const documentIds = new Set<string>();
  let totalCharacters = 0;
  const sourceDocuments = input.sourceDocuments.map((entry, index) => {
    if (!isRecord(entry)) invalid(`Quelldokument ${index + 1} ist kein Objekt.`);
    if (!isText(entry.id, 200)) invalid(`Quelldokument ${index + 1} hat keine gültige ID.`);
    if (!isText(entry.name, 255)) invalid(`Quelldokument ${index + 1} hat keinen gültigen Namen.`);
    if (!isText(entry.text, MAX_TOTAL_SOURCE_CHARACTERS)) {
      invalid(`Quelldokument ${index + 1} hat keinen gültigen Text.`);
    }

    const id = entry.id.trim();
    if (documentIds.has(id)) invalid("Die IDs der Quelldokumente müssen eindeutig sein.");
    documentIds.add(id);
    totalCharacters += entry.text.length;
    if (totalCharacters > MAX_TOTAL_SOURCE_CHARACTERS) {
      invalid(`Der Quelltext ist auf ${MAX_TOTAL_SOURCE_CHARACTERS} Zeichen begrenzt.`);
    }

    return {
      id,
      name: entry.name.trim(),
      text: entry.text.trim(),
    };
  });

  return {
    subjectId: input.subjectId.trim(),
    topic: input.topic.trim(),
    duration: input.duration,
    sourceDocuments,
  };
}

export function parseGeneratedCourseDraft(input: unknown): GeneratedCourseDraft {
  if (!isRecord(input)) invalid("Das Provider-Ergebnis muss ein Objekt sein.");
  if (
    !Array.isArray(input.units) ||
    input.units.length === 0 ||
    input.units.length > MAX_COURSE_UNITS
  ) {
    invalid(`Es werden 1 bis ${MAX_COURSE_UNITS} Lerneinheiten benötigt.`);
  }
  if (!Array.isArray(input.questions) || input.questions.length > 96) {
    invalid("questions muss ein Array mit höchstens 96 Einträgen sein.");
  }
  if (!Array.isArray(input.reviewCards) || input.reviewCards.length > 96) {
    invalid("reviewCards muss ein Array mit höchstens 96 Einträgen sein.");
  }

  const unitKeys = new Set<string>();
  const units = input.units.map((entry, index) => {
    if (!isRecord(entry)) invalid(`Lerneinheit ${index + 1} ist kein Objekt.`);
    if (!isText(entry.key, 200)) invalid(`Lerneinheit ${index + 1} hat keinen gültigen Schlüssel.`);
    if (!isText(entry.title, 300)) invalid(`Lerneinheit ${index + 1} hat keinen gültigen Titel.`);
    if (!isText(entry.description, 1000, true)) {
      invalid(`Lerneinheit ${index + 1} hat eine ungültige Beschreibung.`);
    }
    if (!isText(entry.content, 50_000)) {
      invalid(`Lerneinheit ${index + 1} hat keinen gültigen Inhalt.`);
    }
    if (entry.diagram !== undefined && !isUnitDiagramKind(entry.diagram)) {
      invalid(`Lerneinheit ${index + 1} hat ein ungültiges Lernschema.`);
    }

    const key = entry.key.trim();
    if (unitKeys.has(key)) invalid("Die Schlüssel der Lerneinheiten müssen eindeutig sein.");
    unitKeys.add(key);
    return {
      key,
      title: entry.title.trim(),
      description: entry.description.trim(),
      content: entry.content.trim(),
      diagram: entry.diagram,
    };
  });

  const questions = input.questions.map((entry, index) => {
    if (!isRecord(entry)) invalid(`Quizfrage ${index + 1} ist kein Objekt.`);
    if (!isText(entry.unitKey, 200) || !unitKeys.has(entry.unitKey.trim())) {
      invalid(`Quizfrage ${index + 1} verweist auf eine unbekannte Lerneinheit.`);
    }
    if (!isText(entry.question, 2000)) invalid(`Quizfrage ${index + 1} ist leer oder zu lang.`);
    if (!isText(entry.correctAnswer, 5000)) {
      invalid(`Quizfrage ${index + 1} hat keine gültige richtige Antwort.`);
    }
    if (!isText(entry.explanation, 5000)) {
      invalid(`Quizfrage ${index + 1} hat keine gültige Erklärung.`);
    }
    if (entry.misconception !== undefined && !isText(entry.misconception, 1000)) {
      invalid(`Quizfrage ${index + 1} hat einen ungültigen Denkfehler-Hinweis.`);
    }
    if (
      !Array.isArray(entry.wrongAnswers) ||
      entry.wrongAnswers.length !== 3 ||
      !entry.wrongAnswers.every((answer) => isText(answer, 5000))
    ) {
      invalid(`Quizfrage ${index + 1} benötigt genau drei gültige falsche Antworten.`);
    }

    const correctAnswer = entry.correctAnswer.trim();
    const wrongAnswers = entry.wrongAnswers.map((answer) => answer.trim());
    if (new Set(wrongAnswers).size !== wrongAnswers.length || wrongAnswers.includes(correctAnswer)) {
      invalid(`Quizfrage ${index + 1} hat doppelte Antwortoptionen.`);
    }

    return {
      unitKey: entry.unitKey.trim(),
      question: entry.question.trim(),
      correctAnswer,
      wrongAnswers,
      explanation: entry.explanation.trim(),
      misconception: typeof entry.misconception === "string" ? entry.misconception.trim() : undefined,
    };
  });

  const reviewCards = input.reviewCards.map((entry, index) => {
    if (!isRecord(entry)) invalid(`Wiederholungskarte ${index + 1} ist kein Objekt.`);
    if (!isText(entry.unitKey, 200) || !unitKeys.has(entry.unitKey.trim())) {
      invalid(`Wiederholungskarte ${index + 1} verweist auf eine unbekannte Lerneinheit.`);
    }
    if (!isText(entry.front, 5000) || !isText(entry.back, 5000)) {
      invalid(`Wiederholungskarte ${index + 1} benötigt eine Frage und eine Antwort.`);
    }
    return {
      unitKey: entry.unitKey.trim(),
      front: entry.front.trim(),
      back: entry.back.trim(),
    };
  });

  return { units, questions, reviewCards };
}

export async function generateValidatedCourse(
  provider: CourseGenerationProvider,
  input: unknown
): Promise<CourseGenerationResult> {
  if (!isText(provider.id, 200) || typeof provider.isLive !== "boolean") {
    invalid("Der Provider hat keine gültigen Metadaten.");
  }
  const request = parseCourseGenerationRequest(input);
  const draft = parseGeneratedCourseDraft(await provider.generateCourse(request));
  return { draft, providerId: provider.id, isLive: provider.isLive };
}

export function materializeCourse(options: MaterializeCourseOptions): MaterializedCourse {
  const draft = parseGeneratedCourseDraft(options.draft);
  if (!isText(options.subjectId, 200)) invalid("subjectId fehlt oder ist zu lang.");
  if (options.duration !== 5 && options.duration !== 10) {
    invalid("Die Dauer muss 5 oder 10 Minuten betragen.");
  }
  const date = new Date(options.createdAt);
  if (Number.isNaN(date.getTime())) invalid("createdAt ist kein gültiges Datum.");
  const createdAt = date.toISOString();
  const usedIds = new Set<string>();

  const nextId = () => {
    const id = options.createId().trim();
    if (!id || id.length > 200) invalid("Der ID-Generator hat eine ungültige ID erzeugt.");
    if (usedIds.has(id)) invalid("Der ID-Generator hat eine doppelte ID erzeugt.");
    usedIds.add(id);
    return id;
  };

  const unitIds = new Map<string, string>();
  const units = draft.units.map((unit) => {
    const id = nextId();
    unitIds.set(unit.key, id);
    return {
      id,
      subjectId: options.subjectId.trim(),
      title: unit.title,
      description: unit.description,
      duration: options.duration,
      content: unit.content,
      diagram: unit.diagram,
      createdAt,
      completed: false,
    };
  });

  const linkedUnitId = (unitKey: string) => {
    const unitId = unitIds.get(unitKey);
    if (!unitId) invalid(`Unbekannter Einheitsschlüssel: ${unitKey}`);
    return unitId;
  };

  const questions = draft.questions.map((question) => ({
    id: nextId(),
    unitId: linkedUnitId(question.unitKey),
    question: question.question,
    correctAnswer: question.correctAnswer,
    wrongAnswers: [...question.wrongAnswers],
    explanation: question.explanation,
    misconception: question.misconception,
  }));

  const reviewCards = draft.reviewCards.map((card) => ({
    id: nextId(),
    unitId: linkedUnitId(card.unitKey),
    subjectId: options.subjectId.trim(),
    front: card.front,
    back: card.back,
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReviewDate: createdAt,
  }));

  return { units, questions, reviewCards };
}
