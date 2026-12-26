import assert from "node:assert/strict";
import test from "node:test";
import {
  FULL_BACKUP_VERSION,
  base64ToBytes,
  bytesToBase64,
  parseFullBackup,
  serializeFullBackup,
} from "../src/lib/state-codec.ts";

const emptyProfile = {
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
};

function file(id, name, size) {
  return {
    id,
    name,
    type: "application/octet-stream",
    size,
    uploadedAt: "2026-01-01T00:00:00.000Z",
    status: "ready",
    kind: "text",
    extractedText: "Vorschau",
    textStorage: "indexeddb",
    originalFileAvailable: true,
  };
}

function document(profileId, documentId, name, bytes, text = "Volltext") {
  return {
    profileId,
    documentId,
    name,
    type: "application/octet-stream",
    size: bytes.length,
    dataBase64: bytesToBase64(bytes),
    text,
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

function fixture() {
  const localBytes = new Uint8Array([0, 1, 127, 128, 255]);
  const childBytes = new TextEncoder().encode("Kinddokument");
  const state = {
    ...emptyProfile,
    files: [file("local-file", "lokal.bin", localBytes.length)],
    profiles: [
      { id: "local", name: "Lokal", kind: "adult", color: "amber", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "child", name: "Kind", kind: "child", color: "blue", createdAt: "2026-01-01T00:00:00.000Z" },
    ],
    activeProfileId: "local",
    profileData: {
      child: {
        ...emptyProfile,
        files: [file("child-file", "kind.txt", childBytes.length)],
        dailyGoalMinutes: 20,
      },
    },
  };
  const documents = [
    document("local", "local-file", "lokal.bin", localBytes, "Lokaler Volltext"),
    document("child", "child-file", "kind.txt", childBytes, "Kind-Volltext"),
  ];
  return { state, documents, localBytes, childBytes };
}

test("Base64 erhält binäre Inhalte auch über Chunk-Grenzen", () => {
  const bytes = new Uint8Array(70_000);
  for (let index = 0; index < bytes.length; index += 1) bytes[index] = index % 256;
  const decoded = base64ToBytes(bytesToBase64(bytes));
  assert.deepEqual(decoded, bytes);
  assert.throws(() => base64ToBytes("!!!"), /Base64/);
});

test("Vollbackup enthält aktive und inaktive Profile mit Original und Volltext", () => {
  const { state, documents, localBytes, childBytes } = fixture();
  const parsed = parseFullBackup(serializeFullBackup(state, documents));
  assert.equal(parsed.format, "snacklearn-full-backup");
  assert.equal(parsed.version, FULL_BACKUP_VERSION);
  assert.deepEqual(parsed.state, state);
  assert.equal(parsed.documents.length, 2);
  assert.deepEqual(base64ToBytes(parsed.documents[0].dataBase64), localBytes);
  assert.deepEqual(base64ToBytes(parsed.documents[1].dataBase64), childBytes);
  assert.equal(parsed.documents[1].text, "Kind-Volltext");
});

test("weist ein Vollbackup mit fehlendem Profildokument zurück", () => {
  const { state, documents } = fixture();
  assert.throws(
    () => parseFullBackup(serializeFullBackup(state, [documents[0]])),
    /unvollständig/
  );
});

test("weist doppelte und verwaiste Dokumente zurück", () => {
  const { state, documents } = fixture();
  assert.throws(
    () => parseFullBackup(serializeFullBackup(state, [documents[0], documents[0], documents[1]])),
    /unvollständig/
  );
  const orphan = { ...documents[1], documentId: "verwaist" };
  assert.throws(
    () => parseFullBackup(serializeFullBackup(state, [documents[0], orphan])),
    /unvollständig/
  );
});

test("weist ungültige Base64-Daten und abweichende Bytegrößen zurück", () => {
  const { state, documents } = fixture();
  const invalidBase64 = { ...documents[0], dataBase64: "!!!" };
  assert.throws(
    () => parseFullBackup(serializeFullBackup(state, [invalidBase64, documents[1]])),
    /gültiges Snacklearn-Vollbackup/
  );
  const invalidSize = { ...documents[0], size: documents[0].size + 1 };
  assert.throws(
    () => parseFullBackup(serializeFullBackup(state, [invalidSize, documents[1]])),
    /gültiges Snacklearn-Vollbackup/
  );
  const invalidMetadata = {
    ...state,
    files: [{ ...state.files[0], size: state.files[0].size + 1 }],
  };
  assert.throws(
    () => parseFullBackup(serializeFullBackup(invalidMetadata, documents)),
    /Dateimetadaten und Dokumentdaten/
  );
});

test("akzeptiert Preview-only-Dateien ohne Dokumentdatensatz", () => {
  const { state, documents } = fixture();
  const previewState = {
    ...state,
    files: [{ ...state.files[0], textStorage: "localStorage", originalFileAvailable: false }],
  };
  const parsed = parseFullBackup(serializeFullBackup(previewState, [documents[1]]));
  assert.equal(parsed.documents.length, 1);
  assert.equal(parsed.state.files[0].textStorage, "localStorage");
});
