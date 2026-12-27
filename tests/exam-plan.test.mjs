import assert from "node:assert/strict";
import test from "node:test";
import { buildExamPlan } from "../src/lib/exam-plan.ts";

const exam = {
  id: "exam-1",
  subjectId: "subject-1",
  title: "Klausur BWL",
  date: "2026-01-15",
  type: "exam",
};

function unit(id, duration = 10, completed = false) {
  return {
    id,
    subjectId: "subject-1",
    title: id,
    description: "",
    duration,
    content: "Inhalt",
    createdAt: `2026-01-01T00:00:00.000${id.endsWith("2") ? "1" : "0"}Z`,
    completed,
  };
}

function card(id, nextReviewDate = "2026-01-13T00:00:00.000Z") {
  return {
    id,
    unitId: "unit-1",
    subjectId: "subject-1",
    front: id,
    back: "Antwort",
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReviewDate,
  };
}

function input(overrides = {}) {
  return {
    exam,
    units: [],
    reviewCards: [],
    events: [],
    dailyGoalMinutes: 30,
    now: new Date("2026-01-12T12:00:00.000Z"),
    ...overrides,
  };
}

test("plant Einheiten und Wiederholungen abwechselnd vor der Klausur", () => {
  const result = buildExamPlan(input({
    units: [unit("unit-1", 10), unit("unit-2", 5)],
    reviewCards: [card("card-1"), card("card-2")],
  }));
  assert.equal(result.scheduledMinutes, 25);
  assert.equal(result.unscheduledMinutes, 0);
  assert.equal(result.unscheduledTasks, 0);
  assert.equal(result.daysUsed, 1);
  assert.deepEqual(result.events.map((event) => event.title), [
    "Lernen: unit-1",
    "Wiederholen: card-1",
    "Lernen: unit-2",
    "Wiederholen: card-2",
  ]);
  assert.ok(result.events.every((event) =>
    event.date === "2026-01-12" &&
    event.planId === exam.id &&
    event.type === "learning"
  ));
  assert.deepEqual(result.events.map((event) => event.unitId ?? event.reviewCardId), [
    "unit-1",
    "card-1",
    "unit-2",
    "card-2",
  ]);
});

test("weist nicht passende Restaufgaben ausdrücklich als Warnung aus", () => {
  const result = buildExamPlan(input({
    now: new Date("2026-01-14T12:00:00.000Z"),
    dailyGoalMinutes: 10,
    units: [unit("unit-1", 10), unit("unit-2", 5)],
    reviewCards: [card("card-1"), card("card-2")],
  }));
  assert.equal(result.scheduledMinutes, 10);
  assert.equal(result.unscheduledMinutes, 15);
  assert.equal(result.unscheduledTasks, 3);
  assert.ok(result.warnings.some((warning) => warning.includes("15 Minuten")));
});

test("berücksichtigt andere Lerntermine, aber nicht den eigenen alten Plan", () => {
  const result = buildExamPlan(input({
    now: new Date("2026-01-14T12:00:00.000Z"),
    dailyGoalMinutes: 10,
    reviewCards: [card("card-1")],
    events: [
      {
        id: "old-own",
        subjectId: "subject-1",
        title: "Alter eigener Plan",
        date: "2026-01-14",
        type: "learning",
        durationMinutes: 10,
        planId: exam.id,
      },
      {
        id: "other",
        subjectId: "subject-1",
        title: "Anderer Termin",
        date: "2026-01-14",
        type: "learning",
        durationMinutes: 5,
      },
    ],
  }));
  assert.equal(result.events.length, 1);
  assert.equal(result.scheduledMinutes, 5);
  assert.equal(result.unscheduledMinutes, 0);
});

test("lässt Wochenenden und vergangene Klausurtermine nicht still aus", () => {
  const weekend = buildExamPlan(input({
    exam: { ...exam, date: "2026-01-19" },
    now: new Date("2026-01-17T12:00:00.000Z"),
    units: [unit("unit-1", 10)],
  }));
  assert.equal(weekend.events.length, 0);
  assert.equal(weekend.unscheduledMinutes, 10);
  assert.ok(weekend.warnings.length > 0);

  const past = buildExamPlan(input({
    now: new Date("2026-01-20T12:00:00.000Z"),
    units: [unit("unit-1", 10)],
  }));
  assert.ok(past.warnings.some((warning) => warning.includes("Vergangenheit")));
});

test("validiert Datum, Tagesziel und fehlende Aufgaben", () => {
  assert.throws(() => buildExamPlan(input({ exam: { ...exam, date: "2026-02-30" } })), /Datum/);
  assert.throws(() => buildExamPlan(input({ dailyGoalMinutes: 0 })), /Tagesziel/);
  const empty = buildExamPlan(input());
  assert.equal(empty.events.length, 0);
  assert.ok(empty.warnings[0].includes("Keine offenen"));
});
