import assert from "node:assert/strict";
import test from "node:test";
import {
  parseAppState,
  serializeAppState,
  STATE_EXPORT_VERSION,
} from "../src/lib/state-codec.ts";

const emptyState = {
  subjects: [],
  units: [],
  questions: [],
  reviewCards: [],
  events: [],
  sessions: [],
  files: [],
  dailyGoalMinutes: 50,
  preferredUnitDuration: 5,
};

test("serialisiert und liest einen versionierten Datenstand", () => {
  const serialized = serializeAppState(emptyState);
  const envelope = JSON.parse(serialized);

  assert.equal(envelope.version, STATE_EXPORT_VERSION);
  assert.equal(typeof envelope.exportedAt, "string");
  assert.deepEqual(parseAppState(serialized), emptyState);
});

test("akzeptiert auch einen rohen Datenstand", () => {
  assert.deepEqual(parseAppState(JSON.stringify(emptyState)), emptyState);
});

test("weist fehlerhaftes JSON zurück", () => {
  assert.throws(() => parseAppState("{not-json"), /gültiges JSON/);
});

test("weist unbekannte Exportversionen zurück", () => {
  const envelope = JSON.stringify({
    version: STATE_EXPORT_VERSION + 1,
    exportedAt: new Date().toISOString(),
    state: emptyState,
  });

  assert.throws(() => parseAppState(envelope), /Version/);
});

test("weist ungültige verschachtelte Einträge zurück", () => {
  const invalidState = {
    ...emptyState,
    subjects: [
      {
        id: "fach-1",
        name: "BWL",
        shortName: "BWL",
        color: "blue",
        progress: 11,
        createdAt: new Date().toISOString(),
      },
    ],
  };

  assert.throws(
    () => parseAppState(JSON.stringify(invalidState)),
    /gültigen Snacklearn-Datenstand/
  );
});

test("validiert optionale Lernschemata in Lerneinheiten", () => {
  const state = {
    ...emptyState,
    units: [{
      id: "unit-1",
      subjectId: "bwl-allg",
      title: "Break-even",
      description: "Gewinnschwelle",
      duration: 5,
      content: "Erlöse und Kosten vergleichen.",
      diagram: "break-even",
      createdAt: "2026-01-01T00:00:00.000Z",
      completed: false,
    }],
  };
  assert.deepEqual(parseAppState(serializeAppState(state)), state);

  const invalidState = {
    ...state,
    units: [{ ...state.units[0], diagram: "unbekannt" }],
  };
  assert.throws(() => parseAppState(JSON.stringify(invalidState)), /gültigen Snacklearn-Datenstand/);
});

test("validiert optionale Denkfehler-Hinweise in Quizfragen", () => {
  const state = {
    ...emptyState,
    questions: [{
      id: "question-1",
      unitId: "unit-1",
      question: "Was ist der Deckungsbeitrag?",
      correctAnswer: "Preis minus variable Stückkosten",
      wrongAnswers: ["Fixkosten", "Umsatz", "Liquidität"],
      explanation: "Der Deckungsbeitrag deckt zunächst die Fixkosten.",
      misconception: "Fixkosten mit variablen Stückkosten verwechseln.",
    }],
  };
  assert.deepEqual(parseAppState(serializeAppState(state)), state);

  const invalidState = {
    ...state,
    questions: [{ ...state.questions[0], misconception: 42 }],
  };
  assert.throws(() => parseAppState(JSON.stringify(invalidState)), /gültigen Snacklearn-Datenstand/);
});
