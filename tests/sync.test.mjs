import assert from "node:assert/strict";
import test from "node:test";
import { comparableAppState, dataEqual } from "../src/lib/sync.ts";
import { parsePersistedAppState } from "../src/lib/state-codec.ts";

const state = {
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
  profiles: [],
  activeProfileId: "local",
  profileData: {},
};

test("Vergleichsdaten enthalten nur den persistierten AppState", () => {
  const comparable = comparableAppState({
    ...state,
    syncConflict: { state },
    profileMutationPending: true,
    replaceState: () => {},
  });
  assert.deepEqual(comparable, state);
  assert.equal("syncConflict" in comparable, false);
  assert.equal("profileMutationPending" in comparable, false);
  assert.equal("replaceState" in comparable, false);
});

test("Datenvergleich ignoriert Schlüsselreihenfolge und nicht serialisierte Undefined-Werte", () => {
  assert.equal(dataEqual(
    { a: 1, b: { c: 2 }, optional: undefined },
    { b: { c: 2 }, a: 1 }
  ), true);
  assert.equal(dataEqual({ items: [1, 2] }, { items: [2, 1] }), false);
  assert.equal(dataEqual({ nested: { value: 1 } }, { nested: { value: 2 } }), false);
});

test("Datenvergleich erkennt tatsächlich gleiche verschachtelte Profilstände", () => {
  const left = { profiles: [{ id: "local" }], profileData: { child: { files: [] } } };
  const right = { profileData: { child: { files: [] } }, profiles: [{ id: "local" }] };
  assert.equal(dataEqual(left, right), true);
  assert.equal(dataEqual(left, { ...right, profiles: [{ id: "other" }] }), false);
});

test("Storage-Events werden nur mit validiertem AppState angenommen", () => {
  const validState = {
    ...state,
    profiles: [{ id: "local", name: "Lokal", kind: "adult", color: "amber", createdAt: "2026-01-01T00:00:00.000Z" }],
    activeProfileId: "local",
  };
  assert.deepEqual(parsePersistedAppState(JSON.stringify({ state: validState, version: 0 })), validState);
  assert.equal(parsePersistedAppState("kaputt"), null);
  assert.equal(parsePersistedAppState(JSON.stringify({ state: { files: [] }, version: 0 })), null);
});
