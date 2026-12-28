import assert from "node:assert/strict";
import test from "node:test";
import {
  deleteUnitReferences,
  findLearningDuplicates,
  isReviewCardPlanEvent,
  isUnitPlanEvent,
  matchesLearningSearch,
  normalizeSearchText,
  validateFileCorrection,
  validateQuestionCorrection,
  validateReviewCardCorrection,
  validateUnitCorrection,
} from "../src/lib/learning-management.ts";

const unit = (id, overrides = {}) => ({
  id,
  subjectId: "subject-1",
  title: `Einheit ${id}`,
  description: "Beschreibung",
  duration: 5,
  content: "Inhalt",
  createdAt: "2026-01-01T00:00:00.000Z",
  completed: false,
  ...overrides,
});

const question = (id, overrides = {}) => ({
  id,
  unitId: "unit-1",
  question: `Frage ${id}`,
  correctAnswer: "Richtig",
  wrongAnswers: ["Falsch 1", "Falsch 2", "Falsch 3"],
  explanation: "Erklärung",
  ...overrides,
});

const card = (id, overrides = {}) => ({
  id,
  unitId: "unit-1",
  subjectId: "subject-1",
  front: `Front ${id}`,
  back: "Back",
  easeFactor: 2.5,
  interval: 0,
  repetitions: 0,
  nextReviewDate: "2026-01-01T00:00:00.000Z",
  ...overrides,
});

const file = (id, overrides = {}) => ({
  id,
  name: `${id}.txt`,
  type: "text/plain",
  size: 100,
  uploadedAt: "2026-01-01T00:00:00.000Z",
  status: "ready",
  ...overrides,
});

test("Suche normalisiert Großschreibung, Unicode und Leerzeichen", () => {
  assert.equal(normalizeSearchText("  ISA   Prüfung Ａ "), "isa prüfung a");
  assert.equal(matchesLearningSearch("International Standards of Auditing", "  standards   OF "), true);
  assert.equal(matchesLearningSearch("Buchführung", "ISA"), false);
  assert.equal(matchesLearningSearch("Buchführung", "   "), true);
});

test("Einheitenkorrektur trimmt Pflichtfelder und ergänzt fehlenden Inhalt", () => {
  assert.deepEqual(validateUnitCorrection({
    subjectId: " subject-1 ",
    title: "  ISA Grundlagen  ",
    description: "  Überblick ",
    content: "   ",
    duration: 10,
  }), {
    subjectId: "subject-1",
    title: "ISA Grundlagen",
    description: "Überblick",
    content: "Überblick",
    duration: 10,
    diagram: undefined,
  });
  assert.throws(() => validateUnitCorrection({
    subjectId: "",
    title: "Titel",
    description: "",
    content: "Inhalt",
    duration: 5,
  }), /Fach/);
  assert.throws(() => validateUnitCorrection({
    subjectId: "subject-1",
    title: "Titel",
    description: "",
    content: "Inhalt",
    duration: 7,
  }), /5 oder 10/);
});

test("Quizkorrektur verlangt drei eindeutige Antworten und Erklärung", () => {
  const valid = validateQuestionCorrection({
    question: " Frage? ",
    correctAnswer: " Richtig ",
    wrongAnswersText: " Falsch 1 \nFalsch 2\nFalsch 3",
    explanation: " Erklärung ",
    misconception: " ",
  });
  assert.deepEqual(valid.wrongAnswers, ["Falsch 1", "Falsch 2", "Falsch 3"]);
  assert.equal(valid.misconception, undefined);
  assert.throws(() => validateQuestionCorrection({
    question: "Frage?",
    correctAnswer: "Richtig",
    wrongAnswersText: "Richtig\nFalsch 2\nFalsch 3",
    explanation: "Erklärung",
    misconception: "",
  }), /eindeutig/);
  assert.throws(() => validateQuestionCorrection({
    question: "Frage?",
    correctAnswer: "Richtig",
    wrongAnswersText: "Falsch 1\nfalsch 1\nFalsch 3",
    explanation: "Erklärung",
    misconception: "",
  }), /eindeutig/);
  assert.throws(() => validateQuestionCorrection({
    question: "Frage?",
    correctAnswer: "Richtig",
    wrongAnswersText: "Falsch 1\nFalsch 2",
    explanation: "Erklärung",
    misconception: "",
  }), /genau drei/);
});

test("Karten- und Dateikorrekturen validieren Pflichtfelder und Dateiendung", () => {
  assert.deepEqual(validateReviewCardCorrection({ front: " Frage ", back: " Antwort " }), {
    front: "Frage",
    back: "Antwort",
  });
  assert.throws(() => validateReviewCardCorrection({ front: "", back: "Antwort" }), /Kartenfrage/);
  assert.deepEqual(validateFileCorrection({ name: " neu.txt ", subjectId: " subject-1 " }, "alt.txt"), {
    name: "neu.txt",
    subjectId: "subject-1",
  });
  assert.throws(() => validateFileCorrection({ name: "neu.pdf" }, "alt.txt"), /Dateiendung/);
});

test("Duplikate werden fach- und einheitenbezogen erkannt", () => {
  const duplicates = findLearningDuplicates({
    units: [
      unit("unit-1", { title: "  ISA   Grundlagen " }),
      unit("unit-2", { title: "isa grundlagen" }),
      unit("unit-3", { subjectId: "subject-2", title: "ISA Grundlagen" }),
    ],
    questions: [
      question("question-1", { question: " Was ist ISA? " }),
      question("question-2", { question: "was ist isa?" }),
      question("question-3", { unitId: "unit-2", question: "Was ist ISA?" }),
    ],
    reviewCards: [
      card("card-1", { front: " ISA " }),
      card("card-2", { front: "isa" }),
      card("card-3", { unitId: "unit-2", front: "ISA" }),
    ],
    files: [],
  });
  assert.deepEqual([...duplicates.units].sort(), ["unit-1", "unit-2"]);
  assert.deepEqual([...duplicates.questions].sort(), ["question-1", "question-2"]);
  assert.deepEqual([...duplicates.reviewCards].sort(), ["card-1", "card-2"]);
});

test("Dateiduplikate verwenden normalisierten Namen und Bytegröße", () => {
  const duplicates = findLearningDuplicates({
    units: [],
    questions: [],
    reviewCards: [],
    files: [
      file("file-1", { name: " Folien.PPTX ", size: 200 }),
      file("file-2", { name: "folien.pptx", size: 200 }),
      file("file-3", { name: "Folien.pptx", size: 201 }),
    ],
  });
  assert.deepEqual([...duplicates.files].sort(), ["file-1", "file-2"]);
});

test("Einheitenlöschung entfernt abhängige Inhalte und Quizversuche ohne Mutation", () => {
  const state = {
    units: [unit("unit-1"), unit("unit-2")],
    questions: [question("question-1"), question("question-2", { unitId: "unit-2" })],
    reviewCards: [card("card-1"), card("card-2", { unitId: "unit-2" })],
    quizAttempts: [
      { id: "attempt-1", unitId: "unit-1" },
      { id: "attempt-2", unitId: "unit-2" },
    ],
  };
  const result = deleteUnitReferences(state, "unit-1");
  assert.deepEqual(result.units.map((item) => item.id), ["unit-2"]);
  assert.deepEqual(result.questions.map((item) => item.id), ["question-2"]);
  assert.deepEqual(result.reviewCards.map((item) => item.id), ["card-2"]);
  assert.deepEqual(result.quizAttempts.map((item) => item.id), ["attempt-2"]);
  assert.equal(state.units.length, 2);
  assert.equal(state.questions.length, 2);
});

test("Plantermine werden nur über eindeutige Quellen oder passende Legacy-Daten zugeordnet", () => {
  const learningUnit = unit("unit-1", { title: "ISA" });
  const reviewCard = card("card-1", { front: "ISA" });
  const baseEvent = {
    id: "event-1",
    subjectId: "subject-1",
    date: "2026-01-02",
    type: "learning",
    planId: "exam-1",
  };
  assert.equal(isUnitPlanEvent({ ...baseEvent, title: "Lernen: ISA", unitId: "unit-1" }, learningUnit), true);
  assert.equal(isUnitPlanEvent({ ...baseEvent, title: "Lernen: ISA", unitId: "unit-2" }, learningUnit), false);
  assert.equal(isUnitPlanEvent({ ...baseEvent, title: "Lernen: ISA" }, learningUnit), true);
  assert.equal(isUnitPlanEvent({ ...baseEvent, title: "Lernen: ISA", planId: undefined }, learningUnit), false);
  assert.equal(isUnitPlanEvent({ ...baseEvent, title: "Manueller Termin" }, learningUnit), false);
  assert.equal(isReviewCardPlanEvent({ ...baseEvent, title: "Wiederholen: ISA", reviewCardId: "card-1" }, reviewCard), true);
  assert.equal(isReviewCardPlanEvent({ ...baseEvent, title: "Wiederholen: ISA" }, reviewCard), true);
  assert.equal(isReviewCardPlanEvent({ ...baseEvent, title: "Wiederholen: ISA", unitId: "unit-1" }, reviewCard), false);
});
