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

test("migriert Lerntracking-Felder rückwärtskompatibel", () => {
  const legacy = {
    ...emptyState,
    sessions: [{
      id: "old-session",
      date: "2026-01-01T00:00:00.000Z",
      durationMinutes: 2,
      unitsCompleted: 1,
    }],
  };
  assert.deepEqual(parseAppState(JSON.stringify(legacy)), legacy);

  const state = {
    ...legacy,
    subjects: [{
      id: "subject-1",
      name: "BWL",
      shortName: "BWL",
      color: "blue",
      progress: 5,
      progressMode: "automatic",
      createdAt: "2026-01-01T00:00:00.000Z",
    }],
    sessions: [{
      id: "new-session",
      date: "2026-01-01T00:00:00.000Z",
      durationMinutes: 1.5,
      durationSeconds: 90,
      source: "snack-hop",
      unitsCompleted: 0,
    }],
    quizAttempts: [{
      id: "attempt-1",
      questionId: "question-1",
      unitId: "unit-1",
      subjectId: "subject-1",
      answeredAt: "2026-01-01T00:00:00.000Z",
      selectedAnswer: "Antwort",
      correct: true,
      responseSeconds: 30,
    }],
  };
  assert.deepEqual(parseAppState(serializeAppState(state)), state);

  assert.throws(() => parseAppState(JSON.stringify({
    ...state,
    quizAttempts: [{ ...state.quizAttempts[0], responseSeconds: -1 }],
  })), /gültigen Snacklearn-Datenstand/);
  assert.throws(() => parseAppState(JSON.stringify({
    ...state,
    sessions: [{ ...state.sessions[0], source: "unbekannt" }],
  })), /gültigen Snacklearn-Datenstand/);
});

test("validiert Dauer, Plan-ID und Quellen-IDs von Kalendereinträgen", () => {
  const state = {
    ...emptyState,
    events: [{
      id: "event-1",
      subjectId: "subject-1",
      title: "Lernen: Break-even",
      date: "2026-01-12",
      type: "learning",
      durationMinutes: 25,
      planId: "exam-1",
      unitId: "unit-1",
    }],
  };
  assert.deepEqual(parseAppState(serializeAppState(state)), state);
  assert.throws(() => parseAppState(JSON.stringify({
    ...state,
    events: [{ ...state.events[0], durationMinutes: 0 }],
  })), /gültigen Snacklearn-Datenstand/);
  assert.throws(() => parseAppState(JSON.stringify({
    ...state,
    events: [{ ...state.events[0], planId: 42 }],
  })), /gültigen Snacklearn-Datenstand/);
  assert.throws(() => parseAppState(JSON.stringify({
    ...state,
    events: [{ ...state.events[0], reviewCardId: 42 }],
  })), /gültigen Snacklearn-Datenstand/);
});

test("validiert Profile und getrennte inaktive Profilstände", () => {
  const state = {
    ...emptyState,
    profiles: [
      {
        id: "local",
        name: "Mein Lernprofil",
        kind: "adult",
        color: "amber",
        createdAt: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "kind",
        name: "Kind",
        kind: "child",
        color: "blue",
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ],
    activeProfileId: "local",
    profileData: {
      kind: {
        ...emptyState,
        dailyGoalMinutes: 20,
        quizAttempts: [],
      },
    },
  };
  assert.deepEqual(parseAppState(serializeAppState(state)), state);

  assert.throws(() => parseAppState(JSON.stringify({
    ...state,
    profiles: [{ ...state.profiles[0], kind: "unbekannt" }, state.profiles[1]],
  })), /gültigen Snacklearn-Datenstand/);
  assert.throws(() => parseAppState(JSON.stringify({
    ...state,
    profileData: { kind: { ...emptyState, dailyGoalMinutes: 0 } },
  })), /gültigen Snacklearn-Datenstand/);
});

test("weist inkonsistente Profilbeziehungen statt stiller Normalisierung zurück", () => {
  const profile = {
    id: "local",
    name: "Lokal",
    kind: "adult",
    color: "amber",
    createdAt: "2026-01-01T00:00:00.000Z",
  };
  const child = { ...profile, id: "kind", name: "Kind", kind: "child" };
  const valid = {
    ...emptyState,
    profiles: [profile, child],
    activeProfileId: "local",
    profileData: { kind: emptyState },
  };
  const invalidStates = [
    { ...valid, profiles: [profile, { ...child, id: "local" }] },
    { ...valid, activeProfileId: "fehlt" },
    { ...valid, profileData: {} },
    { ...valid, profiles: [profile] },
    { ...valid, profiles: undefined },
    { ...valid, profiles: [profile, { ...child, name: "x".repeat(81) }] },
  ];
  for (const state of invalidStates) {
    assert.throws(() => parseAppState(JSON.stringify(state)), /gültigen Snacklearn-Datenstand/);
  }
  assert.deepEqual(parseAppState(JSON.stringify(emptyState)), emptyState);
});
