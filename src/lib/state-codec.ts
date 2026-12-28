import type {
  AppState,
  CalendarEvent,
  FullBackupDocument,
  FullBackupEnvelope,
  LearningUnit,
  LearnerProfile,
  ProfileData,
  QuizAttempt,
  QuizQuestion,
  ReviewCard,
  Subject,
  SubjectColor,
  StudySession,
  UnitDuration,
  UploadedFile,
} from "./types";

export const STATE_EXPORT_VERSION = 1;

export interface AppStateExport {
  version: typeof STATE_EXPORT_VERSION;
  exportedAt: string;
  state: AppState;
}

const subjectColors: readonly SubjectColor[] = [
  "blue",
  "green",
  "amber",
  "rose",
  "violet",
  "cyan",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isOptionalString(value: unknown): value is string | undefined {
  return value === undefined || typeof value === "string";
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isDuration(value: unknown): value is UnitDuration {
  return value === 5 || value === 10;
}

function isSubject(value: unknown): value is Subject {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.name) &&
    isString(value.shortName) &&
    isString(value.color) &&
    subjectColors.includes(value.color as SubjectColor) &&
    isNumber(value.progress) &&
    value.progress >= 1 &&
    value.progress <= 10 &&
    Number.isInteger(value.progress * 2) &&
    (value.progressMode === undefined || value.progressMode === "manual" || value.progressMode === "automatic") &&
    isString(value.createdAt)
  );
}

function isLearningUnit(value: unknown): value is LearningUnit {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.subjectId) &&
    isString(value.title) &&
    isString(value.description) &&
    isDuration(value.duration) &&
    isString(value.content) &&
    isOptionalString(value.imageUrl) &&
    (value.diagram === undefined ||
      value.diagram === "learning-loop" ||
      value.diagram === "material-flow" ||
      value.diagram === "marketing-mix" ||
      value.diagram === "break-even") &&
    isString(value.createdAt) &&
    typeof value.completed === "boolean" &&
    isOptionalString(value.completedAt)
  );
}

function isQuizQuestion(value: unknown): value is QuizQuestion {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.unitId) &&
    isString(value.question) &&
    isString(value.correctAnswer) &&
    Array.isArray(value.wrongAnswers) &&
    value.wrongAnswers.every(isString) &&
    isString(value.explanation) &&
    (value.misconception === undefined || isString(value.misconception))
  );
}

function isReviewCard(value: unknown): value is ReviewCard {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.unitId) &&
    isString(value.subjectId) &&
    isString(value.front) &&
    isString(value.back) &&
    isNumber(value.easeFactor) &&
    value.easeFactor > 0 &&
    isNumber(value.interval) &&
    value.interval >= 0 &&
    isNumber(value.repetitions) &&
    value.repetitions >= 0 &&
    isString(value.nextReviewDate) &&
    isOptionalString(value.lastReviewedAt)
  );
}

function isCalendarEvent(value: unknown): value is CalendarEvent {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isOptionalString(value.subjectId) &&
    isString(value.title) &&
    isString(value.date) &&
    (value.type === "exam" || value.type === "deadline" || value.type === "learning") &&
    isOptionalString(value.description) &&
    (value.durationMinutes === undefined ||
      (isNumber(value.durationMinutes) && value.durationMinutes > 0)) &&
    isOptionalString(value.planId) &&
    isOptionalString(value.unitId) &&
    isOptionalString(value.reviewCardId)
  );
}

function isStudySession(value: unknown): value is StudySession {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.date) &&
    isNumber(value.durationMinutes) &&
    value.durationMinutes >= 0 &&
    (value.durationSeconds === undefined ||
      (isNumber(value.durationSeconds) && Number.isInteger(value.durationSeconds) && value.durationSeconds >= 0)) &&
    (value.source === undefined ||
      value.source === "manual" ||
      value.source === "unit" ||
      value.source === "quiz" ||
      value.source === "snack-hop") &&
    isOptionalString(value.subjectId) &&
    isNumber(value.unitsCompleted) &&
    value.unitsCompleted >= 0
  );
}

function isQuizAttempt(value: unknown): value is QuizAttempt {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.questionId) &&
    isString(value.unitId) &&
    isString(value.subjectId) &&
    isString(value.answeredAt) &&
    isString(value.selectedAnswer) &&
    typeof value.correct === "boolean" &&
    isNumber(value.responseSeconds) &&
    Number.isInteger(value.responseSeconds) &&
    value.responseSeconds >= 0
  );
}

function isUploadedFile(value: unknown): value is UploadedFile {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.name) &&
    isString(value.type) &&
    isNumber(value.size) &&
    value.size >= 0 &&
    isOptionalString(value.subjectId) &&
    isString(value.uploadedAt) &&
    (value.status === "processing" || value.status === "ready" || value.status === "error") &&
    (value.kind === undefined ||
      value.kind === "pdf" ||
      value.kind === "image" ||
      value.kind === "powerpoint" ||
      value.kind === "word" ||
      value.kind === "text") &&
    isOptionalString(value.extractedText) &&
    (value.pageCount === undefined ||
      (isNumber(value.pageCount) && Number.isInteger(value.pageCount) && value.pageCount > 0)) &&
    (value.textTruncated === undefined || typeof value.textTruncated === "boolean") &&
    (value.textStorage === undefined ||
      value.textStorage === "indexeddb" ||
      value.textStorage === "memory" ||
      value.textStorage === "localStorage") &&
    (value.originalFileAvailable === undefined ||
      typeof value.originalFileAvailable === "boolean") &&
    isOptionalString(value.errorMessage)
  );
}

function isLearnerProfile(value: unknown): value is LearnerProfile {
  return (
    isRecord(value) &&
    isString(value.id) &&
    value.id.length > 0 &&
    value.id.length <= 200 &&
    isString(value.name) &&
    value.name.trim().length > 0 &&
    value.name.length <= 80 &&
    (value.kind === "adult" || value.kind === "child") &&
    isString(value.color) &&
    subjectColors.includes(value.color as SubjectColor) &&
    isString(value.createdAt)
  );
}

export function isProfileData(value: unknown): value is ProfileData {
  return (
    isRecord(value) &&
    Array.isArray(value.subjects) &&
    value.subjects.every(isSubject) &&
    Array.isArray(value.units) &&
    value.units.every(isLearningUnit) &&
    Array.isArray(value.questions) &&
    value.questions.every(isQuizQuestion) &&
    Array.isArray(value.reviewCards) &&
    value.reviewCards.every(isReviewCard) &&
    Array.isArray(value.events) &&
    value.events.every(isCalendarEvent) &&
    Array.isArray(value.sessions) &&
    value.sessions.every(isStudySession) &&
    (value.quizAttempts === undefined ||
      (Array.isArray(value.quizAttempts) && value.quizAttempts.every(isQuizAttempt))) &&
    Array.isArray(value.files) &&
    value.files.every(isUploadedFile) &&
    isNumber(value.dailyGoalMinutes) &&
    value.dailyGoalMinutes > 0 &&
    isDuration(value.preferredUnitDuration)
  );
}

export function isAppState(value: unknown): value is AppState {
  if (!isRecord(value) || !isProfileData(value)) return false;
  const hasProfileFields =
    value.profiles !== undefined ||
    value.activeProfileId !== undefined ||
    value.profileData !== undefined;
  if (!hasProfileFields) return true;
  if (
    !Array.isArray(value.profiles) ||
    value.profiles.length === 0 ||
    !value.profiles.every(isLearnerProfile) ||
    !isString(value.activeProfileId) ||
    !isRecord(value.profileData) ||
    !Object.values(value.profileData).every(isProfileData)
  ) {
    return false;
  }

  const profileData = value.profileData;
  const profileIds = value.profiles.map((profile) => profile.id);
  if (
    new Set(profileIds).size !== profileIds.length ||
    !profileIds.includes(value.activeProfileId)
  ) {
    return false;
  }
  const snapshotIds = Object.keys(profileData);
  const expectedSnapshotIds = profileIds.filter((id) => id !== value.activeProfileId);
  return (
    snapshotIds.length === expectedSnapshotIds.length &&
    expectedSnapshotIds.every((id) => Object.hasOwn(profileData, id))
  );
}

export function parsePersistedAppState(input: string): AppState | null {
  try {
    const envelope = JSON.parse(input) as unknown;
    if (isRecord(envelope) && isAppState(envelope.state)) return envelope.state;
  } catch {
    return null;
  }
  return null;
}

export function serializeAppState(state: AppState): string {
  const envelope: AppStateExport = {
    version: STATE_EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    state,
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseAppState(input: string): AppState {
  let decoded: unknown;
  try {
    decoded = JSON.parse(input) as unknown;
  } catch {
    throw new Error("Die Datei enthält kein gültiges JSON.");
  }

  if (isRecord(decoded) && "version" in decoded) {
    if (decoded.version !== STATE_EXPORT_VERSION) {
      throw new Error("Die Version der Exportdatei wird nicht unterstützt.");
    }
    decoded = decoded.state;
  }

  if (!isAppState(decoded)) {
    throw new Error("Die Datei enthält keinen gültigen Snacklearn-Datenstand.");
  }

  return decoded;
}

export const FULL_BACKUP_VERSION = 2;

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

export function base64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  if (value.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) {
    throw new Error("Ungültige Base64-Daten.");
  }
  const binary = atob(value);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function isFullBackupDocument(value: unknown): value is FullBackupDocument {
  if (
    !isRecord(value) ||
    !isString(value.profileId) ||
    value.profileId.length === 0 ||
    value.profileId.length > 200 ||
    !isString(value.documentId) ||
    value.documentId.length === 0 ||
    value.documentId.length > 200 ||
    !isString(value.name) ||
    value.name.length === 0 ||
    value.name.length > 255 ||
    !isString(value.type) ||
    value.type.length > 255 ||
    !isNumber(value.size) ||
    !Number.isInteger(value.size) ||
    value.size < 0 ||
    !isString(value.dataBase64) ||
    !isString(value.text) ||
    !isString(value.updatedAt) ||
    Number.isNaN(Date.parse(value.updatedAt))
  ) {
    return false;
  }
  try {
    return base64ToBytes(value.dataBase64).byteLength === value.size;
  } catch {
    return false;
  }
}

function stateDocumentFiles(state: AppState): { profileId: string; file: UploadedFile }[] {
  return [
    ...state.files.map((file) => ({
      profileId: state.activeProfileId ?? "local",
      file,
    })),
    ...Object.entries(state.profileData ?? {}).flatMap(([profileId, data]) =>
      data.files.map((file) => ({ profileId, file }))
    ),
  ];
}

function needsStoredDocument(file: UploadedFile): boolean {
  return Boolean(
    file.originalFileAvailable ||
    file.textStorage === "indexeddb" ||
    file.textStorage === "memory"
  );
}

function documentKey(profileId: string, documentId: string): string {
  return JSON.stringify([profileId, documentId]);
}

export function serializeFullBackup(
  state: AppState,
  documents: FullBackupDocument[]
): string {
  const envelope: FullBackupEnvelope = {
    format: "snacklearn-full-backup",
    version: FULL_BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    state,
    documents,
  };
  return JSON.stringify(envelope);
}

export function parseFullBackup(input: string): FullBackupEnvelope {
  let decoded: unknown;
  try {
    decoded = JSON.parse(input) as unknown;
  } catch {
    throw new Error("Die Datei enthält kein gültiges JSON.");
  }
  if (
    !isRecord(decoded) ||
    decoded.format !== "snacklearn-full-backup" ||
    decoded.version !== FULL_BACKUP_VERSION ||
    !isString(decoded.exportedAt) ||
    !isAppState(decoded.state) ||
    !Array.isArray(decoded.documents) ||
    !decoded.documents.every(isFullBackupDocument)
  ) {
    throw new Error("Die Datei enthält kein gültiges Snacklearn-Vollbackup.");
  }

  const envelope = decoded as unknown as FullBackupEnvelope;
  const expectedFiles = stateDocumentFiles(envelope.state).filter(({ file }) =>
    needsStoredDocument(file)
  );
  const expectedKeys = expectedFiles.map(({ profileId, file }) =>
    documentKey(profileId, file.id)
  );
  const actualKeys = envelope.documents.map((document) =>
    documentKey(document.profileId, document.documentId)
  );
  const uniqueExpectedKeys = new Set(expectedKeys);
  const uniqueActualKeys = new Set(actualKeys);
  if (
    uniqueExpectedKeys.size !== expectedKeys.length ||
    uniqueActualKeys.size !== actualKeys.length ||
    uniqueExpectedKeys.size !== uniqueActualKeys.size ||
    expectedKeys.some((key) => !uniqueActualKeys.has(key))
  ) {
    throw new Error("Das Vollbackup ist unvollständig oder enthält doppelte beziehungsweise verwaiste Dokumente.");
  }
  const expectedByKey = new Map(
    expectedFiles.map(({ profileId, file }) => [documentKey(profileId, file.id), file])
  );
  for (const document of envelope.documents) {
    const file = expectedByKey.get(documentKey(document.profileId, document.documentId));
    if (!file || file.name !== document.name || file.size !== document.size) {
      throw new Error("Die Dateimetadaten und Dokumentdaten im Vollbackup stimmen nicht überein.");
    }
  }
  return envelope;
}
