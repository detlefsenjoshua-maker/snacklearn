import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_TOTAL_SOURCE_CHARACTERS,
  generateValidatedCourse,
  materializeCourse,
  parseCourseGenerationRequest,
  parseGeneratedCourseDraft,
} from "../src/lib/course-generation.ts";
import { deterministicFakeProvider } from "../src/lib/course-generation-fake.ts";

function request(duration = 5, text = "Die Bedarfsermittlung plant Material und Kapazitäten.") {
  return {
    subjectId: "bwl-allg",
    topic: "Bedarfsermittlung",
    duration,
    sourceDocuments: [{ id: "doc-1", name: "folien.txt", text }],
  };
}

test("validiert und normalisiert Kursanfragen", () => {
  const parsed = parseCourseGenerationRequest({
    ...request(),
    topic: "  Bedarfsermittlung  ",
    sourceDocuments: [{ id: " doc-1 ", name: " folien.txt ", text: "  Text  " }],
  });
  assert.equal(parsed.topic, "Bedarfsermittlung");
  assert.equal(parsed.sourceDocuments[0].id, "doc-1");
  assert.equal(parsed.sourceDocuments[0].text, "Text");

  assert.throws(() => parseCourseGenerationRequest({ ...request(), duration: 7 }), /Dauer/);
  assert.throws(() => parseCourseGenerationRequest({ ...request(), sourceDocuments: [] }), /1 bis 20/);
  assert.throws(
    () => parseCourseGenerationRequest({
      ...request(),
      sourceDocuments: [
        { id: "gleich", name: "a.txt", text: "A" },
        { id: "gleich", name: "b.txt", text: "B" },
      ],
    }),
    /eindeutig/
  );
});

test("begrenzt die gesamte Quelltextmenge", () => {
  const halfLimit = Math.floor(MAX_TOTAL_SOURCE_CHARACTERS / 2) + 1;
  assert.throws(
    () => parseCourseGenerationRequest({
      ...request(),
      sourceDocuments: [
        { id: "doc-1", name: "a.txt", text: "a".repeat(halfLimit) },
        { id: "doc-2", name: "b.txt", text: "b".repeat(halfLimit) },
      ],
    }),
    /begrenzt/
  );
});

test("erzeugt deterministische Fake-Kurse mit dauerabhängiger Lektionszahl", async () => {
  const text = "Die Bedarfsermittlung plant Material und Kapazitäten für die Produktion. ".repeat(150);
  const fiveMinutes = await generateValidatedCourse(deterministicFakeProvider, request(5, text));
  const tenMinutes = await generateValidatedCourse(deterministicFakeProvider, request(10, text));
  const repeated = await generateValidatedCourse(deterministicFakeProvider, request(5, text));

  assert.equal(fiveMinutes.providerId, "deterministic-fake");
  assert.equal(fiveMinutes.isLive, false);
  assert.ok(fiveMinutes.draft.units.length > tenMinutes.draft.units.length);
  assert.ok(fiveMinutes.draft.units.length <= 12);
  assert.equal(fiveMinutes.draft.questions.length, fiveMinutes.draft.units.length);
  assert.equal(fiveMinutes.draft.reviewCards.length, fiveMinutes.draft.units.length);
  assert.deepEqual(repeated, fiveMinutes);
});

test("weist ungültige Provider-Ergebnisse und Querverweise zurück", async () => {
  const valid = await deterministicFakeProvider.generateCourse(request());
  const unknownUnit = structuredClone(valid);
  unknownUnit.questions[0].unitKey = "fehlt";
  assert.throws(() => parseGeneratedCourseDraft(unknownUnit), /unbekannte Lerneinheit/);

  const duplicateAnswers = structuredClone(valid);
  duplicateAnswers.questions[0].wrongAnswers[1] = duplicateAnswers.questions[0].wrongAnswers[0];
  assert.throws(() => parseGeneratedCourseDraft(duplicateAnswers), /doppelte Antwortoptionen/);

  const correctAlsoWrong = structuredClone(valid);
  correctAlsoWrong.questions[0].wrongAnswers[0] = correctAlsoWrong.questions[0].correctAnswer;
  assert.throws(() => parseGeneratedCourseDraft(correctAlsoWrong), /doppelte Antwortoptionen/);

  const invalidDiagram = structuredClone(valid);
  invalidDiagram.units[0].diagram = "unbekannt";
  assert.throws(() => parseGeneratedCourseDraft(invalidDiagram), /Lernschema/);

  const invalidMisconception = structuredClone(valid);
  invalidMisconception.questions[0].misconception = 42;
  assert.throws(() => parseGeneratedCourseDraft(invalidMisconception), /Denkfehler/);

  await assert.rejects(
    generateValidatedCourse(
      { id: "broken", isLive: true, generateCourse: async () => ({ ...valid, units: [] }) },
      request()
    ),
    /Lerneinheiten/
  );
});

test("verknüpft eine manuelle Einheit ohne Quiz mit ihrer Wiederholungskarte", () => {
  const generated = materializeCourse({
    draft: {
      units: [{
        key: "manual-unit",
        title: "Bedarfsermittlung",
        description: "Grundlagen",
        content: "Material- und Kapazitätsbedarf planen.",
        diagram: "material-flow",
      }],
      questions: [],
      reviewCards: [{
        unitKey: "manual-unit",
        front: "Was plant die Bedarfsermittlung?",
        back: "Material- und Kapazitätsbedarf.",
      }],
    },
    subjectId: "bwl-allg",
    duration: 5,
    createdAt: "2026-01-02T03:04:05.000Z",
    createId: (() => {
      let id = 0;
      return () => `manual-${++id}`;
    })(),
  });

  assert.equal(generated.questions.length, 0);
  assert.equal(generated.units[0].diagram, "material-flow");
  assert.equal(generated.reviewCards.length, 1);
  assert.equal(generated.reviewCards[0].unitId, generated.units[0].id);
});

test("materialisiert Einheiten, Quizze und Karten mit konsistenten IDs", async () => {
  const draft = await deterministicFakeProvider.generateCourse(request());
  let counter = 0;
  const createdAt = "2026-01-02T03:04:05.000Z";
  const generated = materializeCourse({
    draft,
    subjectId: " bwl-allg ",
    duration: 10,
    createdAt,
    createId: () => `id-${++counter}`,
  });

  assert.ok(generated.units.length > 0);
  assert.ok(generated.units.every((unit) =>
    unit.subjectId === "bwl-allg" &&
    unit.duration === 10 &&
    unit.createdAt === createdAt &&
    unit.completed === false
  ));
  assert.ok(generated.questions.every((question) =>
    generated.units.some((unit) => unit.id === question.unitId) &&
    question.misconception.startsWith("Demo-Denkfehler")
  ));
  assert.ok(generated.reviewCards.every((card) =>
    generated.units.some((unit) => unit.id === card.unitId) &&
    card.subjectId === "bwl-allg" &&
    card.easeFactor === 2.5 &&
    card.interval === 0 &&
    card.repetitions === 0 &&
    card.nextReviewDate === createdAt
  ));

  const allIds = [
    ...generated.units.map((unit) => unit.id),
    ...generated.questions.map((question) => question.id),
    ...generated.reviewCards.map((card) => card.id),
  ];
  assert.equal(new Set(allIds).size, allIds.length);
  assert.throws(
    () => materializeCourse({
      draft,
      subjectId: "bwl-allg",
      duration: 5,
      createdAt,
      createId: () => "doppelt",
    }),
    /doppelte ID/
  );
});
