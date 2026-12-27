import assert from "node:assert/strict";
import test from "node:test";
import { cleanupUnreferencedDocuments, getDocument, hasDocumentConflict, saveDocument } from "../src/lib/documents/document-storage.ts";

const emptyData = {
  subjects: [],
  units: [],
  questions: [],
  reviewCards: [],
  events: [],
  sessions: [],
  quizAttempts: [],
  dailyGoalMinutes: 50,
  preferredUnitDuration: 5,
};

function file(id, textStorage = "indexeddb") {
  return {
    id,
    name: `${id}.txt`,
    type: "text/plain",
    size: 4,
    uploadedAt: "2026-01-01T00:00:00.000Z",
    status: "ready",
    kind: "text",
    textStorage,
    originalFileAvailable: textStorage !== "localStorage",
  };
}

function state(files, profileData = {}) {
  return {
    ...emptyData,
    files,
    profiles: [{ id: "local", name: "Lokal", kind: "adult", color: "amber", createdAt: "2026-01-01T00:00:00.000Z" }],
    activeProfileId: "local",
    profileData,
  };
}

test("Importbereinigung löscht nur alte nicht mehr referenzierte Dokumente", async () => {
  const previous = state(
    [file("alt"), file("behalten"), file("nur-metadaten")],
    { kind: { ...emptyData, files: [file("kind-alt")] } }
  );
  const next = state([file("behalten"), file("nur-metadaten", "localStorage")]);
  for (const [id, profileId] of [["alt", "local"], ["behalten", "local"], ["nur-metadaten", "local"], ["kind-alt", "kind"]]) {
    await saveDocument(id, new Blob(["Text"]), `Volltext ${id}`, profileId);
  }

  assert.equal(await cleanupUnreferencedDocuments(previous, next), 3);
  assert.equal(await getDocument("alt"), null);
  assert.equal(await getDocument("nur-metadaten"), null);
  assert.equal(await getDocument("kind-alt", "kind"), null);
  assert.equal((await getDocument("behalten"))?.text, "Volltext behalten");
  await cleanupUnreferencedDocuments(next, state([]));
});

test("Dokument-Konflikte verhindern das Behalten veränderter oder entfernter Dateistände", () => {
  const original = state([file("dokument")]);
  assert.equal(hasDocumentConflict(original, state([file("dokument")])), false);
  assert.equal(hasDocumentConflict(original, state([])), true);
  assert.equal(hasDocumentConflict(original, state([file("anderes")])), true);
  assert.equal(hasDocumentConflict(original, state([{ ...file("dokument"), status: "processing" }])), true);
});

test("Gleiche Dokument-IDs bleiben in ihrem eigenen Profil-Namespace erhalten", async () => {
  const id = `gleich-${crypto.randomUUID()}`;
  const previous = state([file(id)], { kind: { ...emptyData, files: [file(id)] } });
  const next = state([file(id)]);
  await saveDocument(id, new Blob(["lokal"]), "lokal", "local");
  await saveDocument(id, new Blob(["kind"]), "kind", "kind");

  assert.equal(await cleanupUnreferencedDocuments(previous, next), 1);
  assert.equal((await getDocument(id, "local"))?.text, "lokal");
  assert.equal(await getDocument(id, "kind"), null);
  await cleanupUnreferencedDocuments(next, state([]));
});
