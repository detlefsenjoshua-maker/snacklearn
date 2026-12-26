import assert from "node:assert/strict";
import test from "node:test";
import {
  getDocumentKind,
  MAX_FILE_BYTES,
  validateDocumentFile,
} from "../src/lib/documents/validation.ts";
import { textContentToPageText } from "../src/lib/documents/pdf.ts";
import { parseAppState, serializeAppState } from "../src/lib/state-codec.ts";

function file(name, type, size = 128) {
  return { name, type, size };
}

test("erkennt die unterstützten Dokumentgruppen", () => {
  assert.equal(getDocumentKind(file("folien.pdf", "application/pdf")), "pdf");
  assert.equal(getDocumentKind(file("notiz.md", "text/markdown")), "text");
  assert.equal(getDocumentKind(file("foto.png", "image/png")), "image");
  assert.equal(getDocumentKind(file("folien.pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation")), "powerpoint");
});

test("validiert leere, zu große und unbekannte Dateien", () => {
  assert.throws(() => validateDocumentFile(file("leer.pdf", "application/pdf", 0)), /leer/);
  assert.throws(
    () => validateDocumentFile(file("gross.pdf", "application/pdf", MAX_FILE_BYTES + 1)),
    /15 MB/
  );
  assert.throws(() => validateDocumentFile(file("programm.exe", "application/octet-stream")), /nicht unterstützt/);
  assert.equal(validateDocumentFile(file("gueltig.pdf", "application/pdf")), "pdf");
});

test("normalisiert PDF-Text und ignoriert Marked-Content-Einträge", () => {
  const text = textContentToPageText({
    items: [
      { str: "  Hallo" },
      { type: "beginMarkedContent" },
      { str: "BWL\n Welt" },
    ],
  });
  assert.equal(text, "Hallo BWL Welt");
});

test("erhält Upload-Metadaten beim versionierten Export", () => {
  const state = {
    subjects: [],
    units: [],
    questions: [],
    reviewCards: [],
    events: [],
    sessions: [],
    files: [
      {
        id: "datei-1",
        name: "folien.pdf",
        type: "application/pdf",
        size: 128,
        uploadedAt: new Date().toISOString(),
        status: "ready",
        kind: "pdf",
        extractedText: "BWL",
        pageCount: 2,
        textTruncated: true,
        textStorage: "indexeddb",
        originalFileAvailable: true,
      },
    ],
    dailyGoalMinutes: 50,
    preferredUnitDuration: 5,
  };

  assert.deepEqual(parseAppState(serializeAppState(state)), state);

  const invalidState = {
    ...state,
    files: [{ ...state.files[0], textStorage: "unbekannt" }],
  };
  assert.throws(
    () => parseAppState(JSON.stringify(invalidState)),
    /gültigen Snacklearn-Datenstand/
  );
});
