import type {
  AppState,
  LearningUnit,
  QuizQuestion,
  ReviewCard,
  Subject,
  SubjectColor,
  UnitDiagramKind,
  UnitDuration,
} from "./types";

export const COURSE_PACKAGE_FORMAT = "snacklearn-course";
export const COURSE_PACKAGE_VERSION = 1;
export const MAX_COURSE_PACKAGE_BYTES = 2 * 1024 * 1024;
export const MAX_COURSE_PACKAGE_UNITS = 50;
export const MAX_COURSE_TOTAL_CHARACTERS = 500_000;

export interface CoursePackageSubject {
  key: string;
  name: string;
  shortName: string;
  color: SubjectColor;
}

export interface CoursePackageQuestion {
  question: string;
  correctAnswer: string;
  wrongAnswers: string[];
  explanation: string;
  misconception?: string;
}

export interface CoursePackageReviewCard {
  front: string;
  back: string;
}

export interface CoursePackageUnit {
  key: string;
  title: string;
  description: string;
  content: string;
  duration: UnitDuration;
  diagram?: UnitDiagramKind;
  question?: CoursePackageQuestion;
  reviewCard?: CoursePackageReviewCard;
}

export interface CoursePackage {
  format: typeof COURSE_PACKAGE_FORMAT;
  version: typeof COURSE_PACKAGE_VERSION;
  subject: CoursePackageSubject;
  fileNames: string[];
  units: CoursePackageUnit[];
}

export interface CourseImportResult {
  subjectId: string;
  subjectName: string;
  importedUnits: number;
  importedQuestions: number;
  importedReviewCards: number;
  assignedFileCount: number;
  missingFileNames: string[];
  skippedAssignedFileNames: string[];
}

export interface CourseImportPlan extends CourseImportResult {
  subject: Subject;
  units: LearningUnit[];
  questions: QuizQuestion[];
  reviewCards: ReviewCard[];
  fileIds: Set<string>;
}

const subjectColors: readonly SubjectColor[] = [
  "blue",
  "green",
  "amber",
  "rose",
  "violet",
  "cyan",
];

const diagramKinds: readonly UnitDiagramKind[] = [
  "learning-loop",
  "material-flow",
  "marketing-mix",
  "break-even",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function record(value: unknown, label: string): Record<string, unknown> {
  if (!isRecord(value)) throw new Error(`${label} muss ein Objekt sein.`);
  return value;
}

function allowedKeys(
  value: Record<string, unknown>,
  keys: readonly string[],
  label: string
): void {
  const allowed = new Set(keys);
  const unknown = Object.keys(value).find((key) => !allowed.has(key));
  if (unknown) throw new Error(`${label} enthält das nicht erlaubte Feld „${unknown}“.`);
}

function text(
  value: unknown,
  maximum: number,
  label: string,
  allowEmpty = false
): string {
  if (typeof value !== "string") throw new Error(`${label} muss Text sein.`);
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

function entityKey(value: unknown, label: string): string {
  const key = text(value, 80, label);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(key)) {
    throw new Error(`${label} darf nur Buchstaben, Ziffern, Punkt, Bindestrich und Unterstrich enthalten.`);
  }
  return key;
}

function normalized(value: string): string {
  return value.normalize("NFKC").toLocaleLowerCase("de-DE").trim().replace(/\s+/g, " ");
}

function optionalMisconception(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  return text(value, 1000, "Der Denkfehler-Hinweis", true) || undefined;
}

function parseQuestion(value: unknown): CoursePackageQuestion {
  const question = record(value, "Die Quizfrage");
  allowedKeys(
    question,
    ["question", "correctAnswer", "wrongAnswers", "explanation", "misconception"],
    "Die Quizfrage"
  );
  const correctAnswer = text(question.correctAnswer, 5000, "Die richtige Antwort");
  if (!Array.isArray(question.wrongAnswers) || question.wrongAnswers.length !== 3) {
    throw new Error("Jede Quizfrage benötigt genau drei falsche Antworten.");
  }
  const wrongAnswers = question.wrongAnswers.map((answer) =>
    text(answer, 5000, "Jede falsche Antwort")
  );
  const answers = [correctAnswer, ...wrongAnswers].map(normalized);
  if (new Set(answers).size !== answers.length) {
    throw new Error("Die richtige und alle falschen Antworten müssen eindeutig sein.");
  }
  return {
    question: text(question.question, 2000, "Die Frage"),
    correctAnswer,
    wrongAnswers,
    explanation: text(question.explanation, 5000, "Die Erklärung"),
    misconception: optionalMisconception(question.misconception),
  };
}

function parseReviewCard(value: unknown): CoursePackageReviewCard {
  const card = record(value, "Die Wiederholungskarte");
  allowedKeys(card, ["front", "back"], "Die Wiederholungskarte");
  return {
    front: text(card.front, 5000, "Die Kartenfrage"),
    back: text(card.back, 5000, "Die Kartenantwort"),
  };
}

function parseUnit(value: unknown, index: number): CoursePackageUnit {
  const unit = record(value, `Lerneinheit ${index + 1}`);
  allowedKeys(
    unit,
    ["key", "title", "description", "content", "duration", "diagram", "question", "reviewCard"],
    `Lerneinheit ${index + 1}`
  );
  if (unit.duration !== 5 && unit.duration !== 10) {
    throw new Error(`Lerneinheit ${index + 1}: Die Dauer muss 5 oder 10 Minuten betragen.`);
  }
  if (unit.diagram !== undefined && !diagramKinds.includes(unit.diagram as UnitDiagramKind)) {
    throw new Error(`Lerneinheit ${index + 1}: Das Lernschema ist ungültig.`);
  }
  return {
    key: entityKey(unit.key, `Lerneinheit ${index + 1}: Der Schlüssel`),
    title: text(unit.title, 300, `Lerneinheit ${index + 1}: Der Titel`),
    description: text(unit.description, 1000, `Lerneinheit ${index + 1}: Die Kurzbeschreibung`, true),
    content: text(unit.content, 50_000, `Lerneinheit ${index + 1}: Der Inhalt`),
    duration: unit.duration,
    diagram: unit.diagram as UnitDiagramKind | undefined,
    question: unit.question === undefined ? undefined : parseQuestion(unit.question),
    reviewCard: unit.reviewCard === undefined ? undefined : parseReviewCard(unit.reviewCard),
  };
}

export function parseCoursePackage(input: unknown): CoursePackage {
  let decoded = input;
  if (typeof input === "string") {
    if (new TextEncoder().encode(input).byteLength > MAX_COURSE_PACKAGE_BYTES) {
      throw new Error("Das Kurspaket ist größer als 2 MB.");
    }
    try {
      decoded = JSON.parse(input) as unknown;
    } catch {
      throw new Error("Das Kurspaket enthält kein gültiges JSON.");
    }
  }
  const root = record(decoded, "Das Kurspaket");
  allowedKeys(root, ["format", "version", "subject", "fileNames", "units"], "Das Kurspaket");
  if (root.format !== COURSE_PACKAGE_FORMAT || root.version !== COURSE_PACKAGE_VERSION) {
    throw new Error("Das Kurspaket-Format oder die Version wird nicht unterstützt.");
  }

  const subject = record(root.subject, "Das Fach");
  allowedKeys(subject, ["key", "name", "shortName", "color"], "Das Fach");
  if (!subjectColors.includes(subject.color as SubjectColor)) {
    throw new Error("Die Fachfarbe ist ungültig.");
  }
  const parsedSubject: CoursePackageSubject = {
    key: entityKey(subject.key, "Der Fach-Schlüssel"),
    name: text(subject.name, 200, "Der Fachname"),
    shortName: text(subject.shortName, 20, "Das Fachkürzel"),
    color: subject.color as SubjectColor,
  };

  let fileNames: string[] = [];
  if (root.fileNames !== undefined) {
    if (!Array.isArray(root.fileNames) || root.fileNames.length > 100) {
      throw new Error("fileNames muss eine Liste mit höchstens 100 Dateinamen sein.");
    }
    fileNames = root.fileNames.map((name) => text(name, 255, "Jeder Dateiname"));
    if (new Set(fileNames.map(normalized)).size !== fileNames.length) {
      throw new Error("Die Dateinamen im Kurspaket müssen eindeutig sein.");
    }
  }

  if (!Array.isArray(root.units) || root.units.length === 0 || root.units.length > MAX_COURSE_PACKAGE_UNITS) {
    throw new Error(`Das Kurspaket benötigt 1 bis ${MAX_COURSE_PACKAGE_UNITS} Lerneinheiten.`);
  }
  const units = root.units.map(parseUnit);
  if (new Set(units.map((unit) => unit.key)).size !== units.length) {
    throw new Error("Die Einheitenschlüssel im Kurspaket müssen eindeutig sein.");
  }
  const totalCharacters = units.reduce((sum, unit) => sum + [
    unit.title,
    unit.description,
    unit.content,
    unit.question?.question ?? "",
    unit.question?.correctAnswer ?? "",
    ...(unit.question?.wrongAnswers ?? []),
    unit.question?.explanation ?? "",
    unit.question?.misconception ?? "",
    unit.reviewCard?.front ?? "",
    unit.reviewCard?.back ?? "",
  ].reduce((characters, value) => characters + value.length, 0), 0);
  if (totalCharacters > MAX_COURSE_TOTAL_CHARACTERS) {
    throw new Error(`Der Kursinhalt ist auf ${MAX_COURSE_TOTAL_CHARACTERS} Zeichen begrenzt.`);
  }

  return {
    format: COURSE_PACKAGE_FORMAT,
    version: COURSE_PACKAGE_VERSION,
    subject: parsedSubject,
    fileNames,
    units,
  };
}

function subjectId(course: CoursePackage): string {
  return `course-v1:${course.subject.key}:subject`;
}

function unitId(course: CoursePackage, unitKey: string): string {
  return `course-v1:${course.subject.key}:${unitKey}:unit`;
}

function questionId(course: CoursePackage, unitKey: string): string {
  return `course-v1:${course.subject.key}:${unitKey}:question`;
}

function reviewCardId(course: CoursePackage, unitKey: string): string {
  return `course-v1:${course.subject.key}:${unitKey}:card`;
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

export function planCourseImport(
  state: AppState,
  course: CoursePackage,
  createdAt: string
): CourseImportPlan {
  if (Number.isNaN(Date.parse(createdAt))) throw new Error("Der Importzeitpunkt ist ungültig.");
  const id = subjectId(course);
  if (
    state.subjects.some((subject) =>
      subject.id === id || normalized(subject.name) === normalized(course.subject.name)
    )
  ) {
    throw new Error(`Das Fach „${course.subject.name}“ ist bereits vorhanden. Es wurde nichts importiert.`);
  }

  const existingUnitIds = new Set(state.units.map((unit) => unit.id));
  const existingQuestionIds = new Set(state.questions.map((question) => question.id));
  const existingCardIds = new Set(state.reviewCards.map((card) => card.id));
  const existingTitles = new Set(
    state.units
      .filter((unit) => unit.subjectId === id)
      .map((unit) => normalized(unit.title))
  );
  for (const unit of course.units) {
    if (
      existingUnitIds.has(unitId(course, unit.key)) ||
      (unit.question && existingQuestionIds.has(questionId(course, unit.key))) ||
      (unit.reviewCard && existingCardIds.has(reviewCardId(course, unit.key))) ||
      existingTitles.has(normalized(unit.title))
    ) {
      throw new Error(`Für „${unit.title}“ existiert bereits ein Inhalt mit demselben Kursschlüssel oder Titel. Es wurde nichts importiert.`);
    }
  }

  const units: LearningUnit[] = [];
  const questions: QuizQuestion[] = [];
  const reviewCards: ReviewCard[] = [];
  for (const unit of course.units) {
    const currentUnitId = unitId(course, unit.key);
    units.push({
      id: currentUnitId,
      subjectId: id,
      title: unit.title,
      description: unit.description,
      content: unit.content,
      duration: unit.duration,
      diagram: unit.diagram,
      createdAt,
      completed: false,
    });
    if (unit.question) {
      questions.push({
        id: questionId(course, unit.key),
        unitId: currentUnitId,
        ...unit.question,
      });
    }
    if (unit.reviewCard) {
      reviewCards.push({
        id: reviewCardId(course, unit.key),
        unitId: currentUnitId,
        subjectId: id,
        front: unit.reviewCard.front,
        back: unit.reviewCard.back,
        easeFactor: 2.5,
        interval: 0,
        repetitions: 0,
        nextReviewDate: createdAt,
      });
    }
  }

  const requestedNames = new Set(course.fileNames.map(normalized));
  const matchingFiles = state.files.filter((file) => requestedNames.has(normalized(file.name)));
  const assignableFiles = matchingFiles.filter((file) => !file.subjectId);
  const matchedNames = new Set(matchingFiles.map((file) => normalized(file.name)));
  const missingFileNames = course.fileNames.filter((name) => !matchedNames.has(normalized(name)));
  const skippedAssignedFileNames = unique(
    matchingFiles.filter((file) => file.subjectId).map((file) => file.name)
  );
  const subject: Subject = {
    id,
    name: course.subject.name,
    shortName: course.subject.shortName,
    color: course.subject.color,
    progress: 1,
    progressMode: "automatic",
    createdAt,
  };

  return {
    subject,
    units,
    questions,
    reviewCards,
    fileIds: new Set(assignableFiles.map((file) => file.id)),
    subjectId: id,
    subjectName: subject.name,
    importedUnits: units.length,
    importedQuestions: questions.length,
    importedReviewCards: reviewCards.length,
    assignedFileCount: assignableFiles.length,
    missingFileNames,
    skippedAssignedFileNames,
  };
}

function exportedSubjectKey(subject: Subject): string {
  const match = subject.id.match(
    /^course-v1:([A-Za-z0-9][A-Za-z0-9._-]{0,79}):subject$/
  );
  return entityKey(match?.[1] ?? subject.id, "Der Fach-Schlüssel");
}

function exportedUnitKey(unit: LearningUnit): string {
  const match = unit.id.match(
    /^course-v1:[A-Za-z0-9][A-Za-z0-9._-]{0,79}:([A-Za-z0-9][A-Za-z0-9._-]{0,79}):unit$/
  );
  return entityKey(match?.[1] ?? unit.id, `Einheit „${unit.title}“: Der Schlüssel`);
}

export function createCoursePackage(state: AppState, selectedSubjectId: string): CoursePackage {
  const subject = state.subjects.find((item) => item.id === selectedSubjectId);
  if (!subject) throw new Error("Bitte wähle ein vorhandenes Fach für den Export.");
  const selectedUnits = state.units
    .filter((unit) => unit.subjectId === selectedSubjectId)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id));
  if (selectedUnits.length === 0) {
    throw new Error(`Für „${subject.name}“ sind keine Lerneinheiten vorhanden.`);
  }

  const units = selectedUnits.map((unit): CoursePackageUnit => {
    if (unit.imageUrl) {
      throw new Error(`„${unit.title}“ enthält eine Bildverknüpfung, die das Kurspaket nicht unterstützt.`);
    }
    const questions = state.questions.filter((question) => question.unitId === unit.id);
    const cards = state.reviewCards.filter((card) => card.unitId === unit.id);
    if (questions.length > 1 || cards.length > 1) {
      throw new Error(`„${unit.title}“ hat mehrere Quizfragen oder Karten. Bitte reduziere die Einheit vor dem Export auf je eine.`);
    }
    const question = questions[0];
    const card = cards[0];
    return {
      key: exportedUnitKey(unit),
      title: unit.title,
      description: unit.description,
      content: unit.content,
      duration: unit.duration,
      diagram: unit.diagram,
      question: question ? {
        question: question.question,
        correctAnswer: question.correctAnswer,
        wrongAnswers: [...question.wrongAnswers],
        explanation: question.explanation,
        misconception: question.misconception,
      } : undefined,
      reviewCard: card ? { front: card.front, back: card.back } : undefined,
    };
  });
  const fileNames: string[] = [];
  const seenNames = new Set<string>();
  const sortedNames = state.files
    .filter((file) => file.subjectId === selectedSubjectId)
    .map((file) => file.name)
    .sort((left, right) => left.localeCompare(right, "de-DE"));
  for (const name of sortedNames) {
    const key = normalized(name);
    if (!seenNames.has(key)) {
      seenNames.add(key);
      fileNames.push(name);
    }
  }

  return parseCoursePackage({
    format: COURSE_PACKAGE_FORMAT,
    version: COURSE_PACKAGE_VERSION,
    subject: {
      key: exportedSubjectKey(subject),
      name: subject.name,
      shortName: subject.shortName,
      color: subject.color,
    },
    fileNames,
    units,
  });
}

export function serializeCoursePackage(state: AppState, selectedSubjectId: string): string {
  return JSON.stringify(createCoursePackage(state, selectedSubjectId), null, 2);
}
