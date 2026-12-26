import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateSubjectProgress,
  recalculateSubjectProgress,
} from "../src/lib/learning-progress.ts";

const subject = {
  id: "subject-1",
  name: "Allgemeine BWL",
  shortName: "ABWL",
  color: "blue",
  progress: 1,
  createdAt: "2026-01-01T00:00:00.000Z",
};

function unit(id, completed) {
  return {
    id,
    subjectId: subject.id,
    title: id,
    description: "",
    duration: 5,
    content: "Inhalt",
    createdAt: "2026-01-01T00:00:00.000Z",
    completed,
  };
}

function attempt(id, correct) {
  return {
    id,
    questionId: `question-${id}`,
    unitId: "unit-1",
    subjectId: subject.id,
    answeredAt: "2026-01-01T00:00:00.000Z",
    selectedAnswer: "Antwort",
    correct,
    responseSeconds: 30,
  };
}

function card(repetitions, easeFactor) {
  return {
    id: "card-1",
    unitId: "unit-1",
    subjectId: subject.id,
    front: "Front",
    back: "Back",
    easeFactor,
    interval: 3,
    repetitions,
    nextReviewDate: "2026-01-01T00:00:00.000Z",
  };
}

function input(overrides = {}) {
  return {
    subjects: [subject],
    units: [],
    questions: [],
    quizAttempts: [],
    reviewCards: [],
    ...overrides,
  };
}

test("berechnet Fortschritt ohne Einheiten und respektiert manuelle Fächer", () => {
  assert.deepEqual(calculateSubjectProgress(input(), subject.id), {
    progress: 1,
    completionRate: 0,
    quizRate: null,
    reviewRate: null,
  });

  const manual = { ...subject, progress: 4.5, progressMode: "manual" };
  const recalculated = recalculateSubjectProgress(input({
    subjects: [manual],
    units: [unit("unit-1", true)],
  }));
  assert.equal(recalculated[0].progress, 4.5);
  assert.equal(recalculated[0].progressMode, "manual");
});

test("gewichtet Abschluss, Quiz und Karten mit neutralen fehlenden Daten", () => {
  const details = calculateSubjectProgress(input({
    units: [unit("unit-1", true), unit("unit-2", false)],
    quizAttempts: [attempt("a-1", true), attempt("a-2", false)],
  }), subject.id);
  assert.equal(details.completionRate, 0.5);
  assert.equal(details.quizRate, 0.5);
  assert.equal(details.reviewRate, null);
  assert.equal(details.progress, 5.5);

  const withoutAssessment = calculateSubjectProgress(input({
    units: [unit("unit-1", true)],
  }), subject.id);
  assert.equal(withoutAssessment.progress, 8);
});

test("erreicht das Maximum nur mit Abschluss und starken Lernergebnissen", () => {
  const details = calculateSubjectProgress(input({
    units: [unit("unit-1", true)],
    quizAttempts: [attempt("a-1", true), attempt("a-2", true)],
    reviewCards: [card(3, 2.8)],
  }), subject.id);
  assert.equal(details.progress, 10);
  assert.equal(details.quizRate, 1);
  assert.ok(details.reviewRate > 0.9);

  const recalculated = recalculateSubjectProgress(input({
    units: [unit("unit-1", true)],
  }));
  assert.equal(recalculated[0].progressMode, "automatic");
});
