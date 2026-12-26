import assert from "node:assert/strict";
import test from "node:test";
import {
  DOCUMENT_PREVIEW_CHARACTERS,
  documentStorageKey,
  deleteDocument,
  getDocument,
  getDocumentText,
  saveDocument,
} from "../src/lib/documents/document-storage.ts";

test("speichert Original und ungekürzten Volltext im Fallback und löscht beide", async () => {
  const id = `test-${crypto.randomUUID()}`;
  const text = "aktive Erinnerung und verteiltes Wiederholen\n".repeat(4000);
  const bytes = new Uint8Array([0, 1, 2, 127, 128, 255]);
  const original = new Blob([bytes], { type: "application/pdf" });

  assert.ok(text.length > 100_000);
  assert.equal(DOCUMENT_PREVIEW_CHARACTERS, 5000);
  assert.equal(await saveDocument(id, original, text), "memory");
  assert.equal(await getDocumentText(id), text);

  const stored = await getDocument(id);
  assert.ok(stored);
  assert.equal(stored.text, text);
  assert.equal(stored.file.type, "application/pdf");
  assert.deepEqual(new Uint8Array(await stored.file.arrayBuffer()), bytes);

  await deleteDocument(id);
  assert.equal(await getDocument(id), null);
  assert.equal(await getDocumentText(id), null);
});

test("überschreibt einen vorhandenen Dokumentdatensatz anhand seiner ID", async () => {
  const id = `test-${crypto.randomUUID()}`;
  await saveDocument(id, new Blob(["alt"]), "alter Text");
  await saveDocument(id, new Blob(["neu"]), "neuer Text", "local", "2026-01-02T03:04:05.000Z");

  const stored = await getDocument(id);
  assert.equal(stored?.text, "neuer Text");
  assert.equal(stored?.updatedAt, "2026-01-02T03:04:05.000Z");
  assert.equal(await stored?.file.text(), "neu");

  await deleteDocument(id);
});

test("trennt Dokumente mit gleicher Datei-ID nach Profil und erhält Legacy-Schlüssel", async () => {
  const id = `test-${crypto.randomUUID()}`;
  assert.equal(documentStorageKey(id), id);
  assert.equal(documentStorageKey(id, "local"), id);
  assert.equal(documentStorageKey(id, "kind-1"), `kind-1:${id}`);

  await saveDocument(id, new Blob(["lokal"]), "Lokaler Text", "local");
  await saveDocument(id, new Blob(["kind"]), "Kindtext", "kind-1");
  assert.equal(await getDocumentText(id, "local"), "Lokaler Text");
  assert.equal(await getDocumentText(id, "kind-1"), "Kindtext");
  assert.equal(await getDocumentText(id, "kind-2"), null);
  assert.equal((await getDocument(id, "kind-1"))?.documentId, id);

  await deleteDocument(id, "kind-1");
  assert.equal(await getDocumentText(id, "kind-1"), null);
  assert.equal(await getDocumentText(id, "local"), "Lokaler Text");
  await deleteDocument(id, "local");
});
