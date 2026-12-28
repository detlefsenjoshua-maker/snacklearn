import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const route = readFileSync(new URL("../src/app/api/ai/course/route.ts", import.meta.url), "utf8");
const provider = readFileSync(new URL("../src/lib/mistral-course-provider.ts", import.meta.url), "utf8");
const generator = readFileSync(new URL("../src/components/faecher/CourseGenerator.tsx", import.meta.url), "utf8");
const store = readFileSync(new URL("../src/lib/store.ts", import.meta.url), "utf8");

test("KI-Route bleibt lokal, bestätigt Übertragung und protokolliert keine Secrets", () => {
  assert.match(route, /SNACKLEARN_LOCAL_AI !== "true"/);
  assert.match(route, /127\.0\.0\.1/);
  assert.match(route, /localhost/);
  assert.match(route, /origin/);
  assert.match(route, /privacyAccepted !== true/);
  assert.match(route, /costAccepted !== true/);
  assert.match(route, /MAX_AI_REQUEST_BYTES/);
  assert.match(route, /consumeAiRequest/);
  assert.match(route, /no-store, max-age=0/);
  assert.match(route, /SNACKLEARN_AI_MOCK === "true"/);
  assert.doesNotMatch(route, /NEXT_PUBLIC_MISTRAL|console\.|0\.0\.0\.0/);
  assert.match(provider, /https:\/\/api\.mistral\.ai\/v1\/chat\/completions/);
  assert.doesNotMatch(provider, /NEXT_PUBLIC|console\./);
});

test("Generator bestätigt und validiert vor dem atomaren Speichern", () => {
  assert.match(generator, /window\.confirm/);
  assert.match(generator, /privacyAccepted: true/);
  assert.match(generator, /costAccepted: true/);
  assert.match(generator, /getDocument\(file\.id, activeProfileId\)/);
  assert.match(generator, /parseGeneratedCourseDraft\(draft\)/);
  assert.match(generator, /addGeneratedCourse\(subjectId, duration, validated\)/);
  const action = store.slice(store.indexOf("addGeneratedCourse: (subjectId"));
  assert.match(action, /isProcessing\(get\(\)\)/);
  assert.match(action, /Das Zielfach wurde nicht gefunden/);
  assert.match(action, /materializeCourse/);
});
