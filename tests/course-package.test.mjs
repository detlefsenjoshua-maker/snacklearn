import assert from "node:assert/strict";
import test from "node:test";
import {
  COURSE_PACKAGE_FORMAT,
  COURSE_PACKAGE_VERSION,
  createCoursePackage,
  parseCoursePackage,
  planCourseImport,
  serializeCoursePackage,
} from "../src/lib/course-package.ts";

const createdAt = "2026-01-01T00:00:00.000Z";

function validPackage() {
  return {
    format: COURSE_PACKAGE_FORMAT,
    version: COURSE_PACKAGE_VERSION,
    subject: { key: "demo", name: "Demo Kurs", shortName: "DEMO", color: "cyan" },
    fileNames: ["free.txt", "assigned.txt", "missing.txt"],
    units: [
      {
        key: "one",
        title: "Erste Einheit",
        description: "Beschreibung",
        content: "Inhalt",
        duration: 5,
        question: {
          question: "Frage?",
          correctAnswer: "Richtig",
          wrongAnswers: ["Falsch 1", "Falsch 2", "Falsch 3"],
          explanation: "Erklärung",
        },
        reviewCard: { front: "Front", back: "Back" },
      },
      {
        key: "two",
        title: "Zweite Einheit",
        description: "",
        content: "Weiterer Inhalt",
        duration: 10,
      },
    ],
  };
}

function subject(id, name) {
  return {
    id,
    name,
    shortName: "ALT",
    color: "blue",
    progress: 1,
    progressMode: "automatic",
    createdAt,
  };
}

function file(id, name, subjectId) {
  return {
    id,
    name,
    type: "text/plain",
    size: 10,
    subjectId,
    uploadedAt: createdAt,
    status: "ready",
  };
}

function state(overrides = {}) {
  return {
    subjects: [],
    units: [],
    questions: [],
    reviewCards: [],
    events: [],
    sessions: [],
    quizAttempts: [],
    files: [],
    dailyGoalMinutes: 50,
    preferredUnitDuration: 5,
    profiles: [{ id: "local", name: "Profil", kind: "adult", color: "amber", createdAt }],
    activeProfileId: "local",
    profileData: {},
    ...overrides,
  };
}

test("validiert und normalisiert ein synthetisches Kurspaket", () => {
  const course = validPackage();
  course.subject.name = "  Demo Kurs  ";
  course.fileNames = undefined;
  const parsed = parseCoursePackage(JSON.stringify(course));
  assert.equal(parsed.subject.name, "Demo Kurs");
  assert.deepEqual(parsed.fileNames, []);
  assert.equal(parsed.units.length, 2);
  assert.equal(parsed.units[0].question.wrongAnswers.length, 3);
  assert.equal(parsed.units[1].question, undefined);
});

test("weist fremde Formate und Dokumentdaten im Kurspaket zurück", () => {
  const wrongFormat = validPackage();
  wrongFormat.format = "snacklearn-full-backup";
  assert.throws(() => parseCoursePackage(wrongFormat), /Format oder die Version/);

  const documents = validPackage();
  documents.documents = [{ dataBase64: "cHJpdmF0ZQ==" }];
  assert.throws(() => parseCoursePackage(documents), /nicht erlaubte Feld/);

  const embedded = validPackage();
  embedded.units[0].question.dataBase64 = "cHJpdmF0ZQ==";
  assert.throws(() => parseCoursePackage(embedded), /nicht erlaubte Feld/);
});

test("validiert Einheitenschlüssel und deren Eindeutigkeit", () => {
  const invalidKey = validPackage();
  invalidKey.units[0].key = "un gültig";
  assert.throws(() => parseCoursePackage(invalidKey), /Schlüssel/);

  const duplicate = validPackage();
  duplicate.units[1].key = duplicate.units[0].key;
  assert.throws(() => parseCoursePackage(duplicate), /Einheitenschlüssel/);
});

test("validiert Quizfragen mit genau drei eindeutigen Antworten", () => {
  const tooFew = validPackage();
  tooFew.units[0].question.wrongAnswers = ["Falsch 1", "Falsch 2"];
  assert.throws(() => parseCoursePackage(tooFew), /genau drei/);

  const duplicate = validPackage();
  duplicate.units[0].question.wrongAnswers = [" Richtig ", "Falsch 2", "Falsch 3"];
  assert.throws(() => parseCoursePackage(duplicate), /eindeutig/);

  const missingExplanation = validPackage();
  missingExplanation.units[0].question.explanation = " ";
  assert.throws(() => parseCoursePackage(missingExplanation), /Erklärung/);
});

test("begrenzt Einheitenzahl, Gesamttext und Dateinamen", () => {
  const tooMany = validPackage();
  tooMany.units = Array.from({ length: 51 }, (_, index) => ({
    key: `unit-${index}`,
    title: `Einheit ${index}`,
    description: "",
    content: "Inhalt",
    duration: 5,
  }));
  assert.throws(() => parseCoursePackage(tooMany), /1 bis 50/);

  const tooMuchText = validPackage();
  tooMuchText.units = Array.from({ length: 11 }, (_, index) => ({
    key: `unit-${index}`,
    title: `Einheit ${index}`,
    description: "",
    content: "x".repeat(50_000),
    duration: 5,
  }));
  assert.throws(() => parseCoursePackage(tooMuchText), /500000 Zeichen/);

  const duplicateNames = validPackage();
  duplicateNames.fileNames = ["Folien.txt", " folien.TXT "];
  assert.throws(() => parseCoursePackage(duplicateNames), /Dateinamen/);
});

test("plant verknüpfte Inhalte und nur freie Dateizuordnungen", () => {
  const current = state({
    subjects: [subject("other", "Anderes Fach")],
    files: [
      file("free", "free.txt", undefined),
      file("assigned", "assigned.txt", "other"),
    ],
  });
  const plan = planCourseImport(current, parseCoursePackage(validPackage()), createdAt);
  assert.equal(plan.subjectId, "course-v1:demo:subject");
  assert.equal(plan.importedUnits, 2);
  assert.equal(plan.importedQuestions, 1);
  assert.equal(plan.importedReviewCards, 1);
  assert.equal(plan.assignedFileCount, 1);
  assert.deepEqual([...plan.fileIds], ["free"]);
  assert.deepEqual(plan.missingFileNames, ["missing.txt"]);
  assert.deepEqual(plan.skippedAssignedFileNames, ["assigned.txt"]);
  assert.equal(plan.questions[0].unitId, plan.units[0].id);
  assert.equal(plan.reviewCards[0].subjectId, plan.subjectId);
  assert.equal(plan.reviewCards[0].nextReviewDate, createdAt);
  assert.equal(current.files[0].subjectId, undefined);
  assert.equal(current.units.length, 0);
});

test("blockiert vorhandene Fachnamen und ID-Kollisionen ohne Mutation", () => {
  const course = parseCoursePackage(validPackage());
  const byName = state({ subjects: [subject("existing", " demo   KURS ")] });
  assert.throws(() => planCourseImport(byName, course, createdAt), /nichts importiert/);
  assert.equal(byName.units.length, 0);

  const byId = state({ subjects: [subject("course-v1:demo:subject", "Anderer Name")] });
  assert.throws(() => planCourseImport(byId, course, createdAt), /bereits vorhanden/);
  assert.equal(byId.units.length, 0);
});

test("blockiert eine kollidierende Einheit vor jedem teilweisen Import", () => {
  const course = parseCoursePackage(validPackage());
  const current = state({
    units: [{
      id: "course-v1:demo:one:unit",
      subjectId: "orphan",
      title: "Vorhanden",
      description: "",
      content: "Inhalt",
      duration: 5,
      createdAt,
      completed: false,
    }],
  });
  assert.throws(() => planCourseImport(current, course, createdAt), /nichts importiert/);
  assert.equal(current.units.length, 1);
  assert.equal(current.questions.length, 0);
  assert.equal(current.reviewCards.length, 0);
});

test("Export und Import bilden einen Rundlauf mit stabilen Schlüsseln", () => {
  const course = parseCoursePackage(validPackage());
  const plan = planCourseImport(state(), course, createdAt);
  const current = state({
    subjects: [plan.subject],
    units: plan.units.map((unit) => ({ ...unit, completed: true, completedAt: createdAt })),
    questions: plan.questions,
    reviewCards: plan.reviewCards.map((card) => ({
      ...card,
      repetitions: 4,
      interval: 20,
      nextReviewDate: "2027-01-01T00:00:00.000Z",
    })),
    files: [
      file("free", "free.txt", plan.subjectId),
      file("assigned", "assigned.txt", "other"),
    ],
    sessions: [{ id: "private-session", date: createdAt, durationMinutes: 30, unitsCompleted: 1 }],
    quizAttempts: [{ id: "private-attempt", questionId: plan.questions[0].id, unitId: plan.units[0].id }],
  });
  const serialized = serializeCoursePackage(current, plan.subjectId);
  const exported = parseCoursePackage(serialized);
  assert.equal(exported.subject.key, "demo");
  assert.deepEqual(exported.units.map((unit) => unit.key), ["one", "two"]);
  assert.deepEqual(exported.fileNames, ["free.txt"]);
  assert.deepEqual(exported.units, course.units);
  assert.ok(!serialized.includes("private-session"));
  assert.ok(!serialized.includes("private-attempt"));
  assert.ok(!serialized.includes("completedAt"));
  assert.ok(!serialized.includes("nextReviewDate"));
  assert.ok(!serialized.includes("assigned.txt"));

  const restored = planCourseImport(state(), exported, createdAt);
  assert.equal(restored.subjectId, plan.subjectId);
  assert.deepEqual(restored.units.map((unit) => unit.id), plan.units.map((unit) => unit.id));
  assert.deepEqual(restored.questions.map((question) => question.id), plan.questions.map((question) => question.id));
  assert.deepEqual(restored.reviewCards.map((card) => card.id), plan.reviewCards.map((card) => card.id));
});

test("Export verwendet technische IDs manueller Inhalte als gültige Schlüssel", () => {
  const manualSubject = subject("manual-subject", "Manuelles Fach");
  const current = state({
    subjects: [manualSubject],
    units: [{
      id: "manual-unit",
      subjectId: manualSubject.id,
      title: "Manuelle Einheit",
      description: "",
      content: "Inhalt",
      duration: 5,
      createdAt,
      completed: false,
    }],
  });
  const exported = createCoursePackage(current, manualSubject.id);
  assert.equal(exported.subject.key, "manual-subject");
  assert.equal(exported.units[0].key, "manual-unit");
});

test("Export bricht ohne Einheiten sowie bei mehreren Fragen oder Karten ab", () => {
  const empty = state({ subjects: [subject("empty", "Leer")] });
  assert.throws(() => createCoursePackage(empty, "empty"), /keine Lerneinheiten/);

  const course = parseCoursePackage(validPackage());
  const plan = planCourseImport(state(), course, createdAt);
  const multiple = state({
    subjects: [plan.subject],
    units: plan.units,
    questions: [...plan.questions, { ...plan.questions[0], id: "second-question" }],
    reviewCards: plan.reviewCards,
  });
  assert.throws(() => createCoursePackage(multiple, plan.subjectId), /mehrere Quizfragen oder Karten/);
});

test("Export verweigert nicht unterstützte Bildverknüpfungen statt Inhalte zu verlieren", () => {
  const course = parseCoursePackage(validPackage());
  const plan = planCourseImport(state(), course, createdAt);
  const current = state({
    subjects: [plan.subject],
    units: plan.units.map((unit, index) => index === 0 ? { ...unit, imageUrl: "/private.png" } : unit),
    questions: plan.questions,
    reviewCards: plan.reviewCards,
  });
  assert.throws(() => createCoursePackage(current, plan.subjectId), /Bildverknüpfung/);
});
