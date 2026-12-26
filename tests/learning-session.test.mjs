import assert from "node:assert/strict";
import test from "node:test";
import {
  activePeriodSeconds,
  buildQuizOptions,
  createSnackHopItems,
  elapsedSecondsBetween,
  formatMinutesFromSeconds,
  pauseActivePeriod,
  remainingHopSeconds,
  resumeActivePeriod,
  sessionDurationSeconds,
  shuffleItems,
  snackHopXp,
} from "../src/lib/learning-session.ts";

function question(id) {
  return {
    id,
    unitId: "unit-1",
    question: `Frage ${id}`,
    correctAnswer: `Richtig ${id}`,
    wrongAnswers: [`Falsch A ${id}`, `Falsch B ${id}`, `Falsch C ${id}`],
    explanation: `Erklärung ${id}`,
    misconception: `Denkfehler ${id}`,
  };
}

function card(id) {
  return {
    id,
    unitId: "unit-1",
    subjectId: "bwl-allg",
    front: `Front ${id}`,
    back: `Back ${id}`,
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReviewDate: "2026-01-01T00:00:00.000Z",
  };
}

test("mischt deterministisch ohne die Eingabeliste zu verändern", () => {
  const items = [1, 2, 3, 4, 5, 6, 7, 8];
  const original = [...items];
  const first = shuffleItems(items, "fester-seed");
  const second = shuffleItems(items, "fester-seed");
  assert.deepEqual(first, second);
  assert.deepEqual(items, original);
  assert.deepEqual([...first].sort((a, b) => a - b), items);
});

test("erzeugt eindeutige Quizoptionen einschließlich der richtigen Antwort", () => {
  const item = { ...question("q-1"), wrongAnswers: ["A", "A", "B", "C"] };
  const options = buildQuizOptions(item, "options-seed");
  assert.equal(options.length, 4);
  assert.equal(new Set(options).size, 4);
  assert.ok(options.includes(item.correctAnswer));
  assert.deepEqual(options, buildQuizOptions(item, "options-seed"));
});

test("stellt Snack Hop aus Quiz und Wiederholungen in fester Mischung zusammen", () => {
  const questions = ["q-1", "q-2", "q-3", "q-4"].map(question);
  const cards = ["c-1", "c-2"].map(card);
  const items = createSnackHopItems(questions, cards, 6, "hop-seed");

  assert.equal(items.length, 6);
  assert.deepEqual(items.map((item) => item.kind), ["quiz", "review", "quiz", "review", "quiz", "quiz"]);
  assert.deepEqual(items, createSnackHopItems(questions, cards, 6, "hop-seed"));
  assert.equal(new Set(items.map((item) => `${item.kind}-${item.kind === "quiz" ? item.question.id : item.card.id}`)).size, 6);
  for (const item of items) {
    if (item.kind === "quiz") assert.ok(item.options.includes(item.question.correctAnswer));
  }

  assert.equal(createSnackHopItems(questions, cards, 10, "hop-seed").length, 6);
  assert.deepEqual(createSnackHopItems([], [], 5, "hop-seed"), []);
  assert.throws(() => createSnackHopItems(questions, cards, 0, "hop-seed"), /zwischen 1 und 50/);
});

test("berechnet verstrichene und verbleibende Hop-Zeit an den Grenzen", () => {
  const startedAt = 1_000_000;
  assert.equal(elapsedSecondsBetween(startedAt, startedAt + 65_900), 65);
  assert.equal(remainingHopSeconds(5, startedAt, startedAt), 300);
  assert.equal(remainingHopSeconds(5, startedAt, startedAt + 299_000), 1);
  assert.equal(remainingHopSeconds(5, startedAt, startedAt + 300_000), 0);
  assert.equal(remainingHopSeconds(5, startedAt, startedAt + 360_000), 0);
  assert.throws(() => elapsedSecondsBetween(startedAt, startedAt - 1), /Lernzeitraum/);
});

test("rechnet alte und neue Sessions um und formatiert Sekundengenauigkeit", () => {
  assert.equal(sessionDurationSeconds({ durationMinutes: 2 }), 120);
  assert.equal(sessionDurationSeconds({ durationMinutes: 1.5, durationSeconds: 90 }), 90);
  assert.equal(formatMinutesFromSeconds(90), "1,5");
  assert.equal(formatMinutesFromSeconds(60), "1");
  assert.equal(formatMinutesFromSeconds(0), "0");
});

test("pausiert aktive Lernperioden bei ausgeblendetem Tab ohne Doppelzählung", () => {
  const running = { accumulatedSeconds: 10, startedAt: 1000 };
  assert.equal(activePeriodSeconds(running, 61_000), 70);
  const paused = pauseActivePeriod(running, 61_000);
  assert.deepEqual(paused, { accumulatedSeconds: 70, startedAt: null });
  assert.equal(activePeriodSeconds(paused, 999_000), 70);
  assert.equal(pauseActivePeriod(paused, 999_000), paused);

  const resumed = resumeActivePeriod(paused, 100_000);
  assert.equal(resumeActivePeriod(resumed, 200_000), resumed);
  assert.equal(activePeriodSeconds(resumed, 160_000), 130);
});

test("berechnet Snack-Hop-XP und weist unmögliche Auswertungen zurück", () => {
  assert.equal(snackHopXp(3, 2), 40);
  assert.equal(snackHopXp(0, 0), 0);
  assert.throws(() => snackHopXp(1, 2), /Ungültige/);
  assert.throws(() => snackHopXp(-1, 0), /Ungültige/);
});
