import type { DocumentKind, UploadedFile } from "../types";

export const MAX_FILE_BYTES = 15 * 1024 * 1024;

const textExtensions = new Set(["txt", "md"]);
const imageExtensions = new Set(["png", "jpg", "jpeg", "webp"]);
const powerpointExtensions = new Set(["pptx"]);
const wordExtensions = new Set(["docx"]);

export function getDocumentKind(
  file: Pick<File, "name" | "type">
): DocumentKind | null {
  const extension = file.name.includes(".")
    ? file.name.split(".").pop()?.toLowerCase() ?? ""
    : "";

  if (extension === "pdf") return "pdf";
  if (imageExtensions.has(extension)) return "image";
  if (powerpointExtensions.has(extension)) return "powerpoint";
  if (wordExtensions.has(extension)) return "word";
  if (textExtensions.has(extension)) return "text";

  return null;
}

export function validateDocumentFile(
  file: Pick<File, "name" | "type" | "size">
): DocumentKind {
  if (file.size <= 0) {
    throw new Error("Die Datei ist leer.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("Die Datei ist größer als das Limit von 15 MB.");
  }

  const kind = getDocumentKind(file);
  if (!kind) {
    throw new Error("Dieses Dateiformat wird nicht unterstützt.");
  }
  return kind;
}

export function validateUploadFiles<T extends Pick<File, "name" | "type" | "size">>(
  files: T[]
): {
  accepted: Array<{ file: T; kind: DocumentKind }>;
  rejected: Array<{ file: T; reason: string }>;
} {
  const accepted: Array<{ file: T; kind: DocumentKind }> = [];
  const rejected: Array<{ file: T; reason: string }> = [];

  for (const file of files) {
    try {
      accepted.push({ file, kind: validateDocumentFile(file) });
    } catch (error) {
      rejected.push({
        file,
        reason: error instanceof Error
          ? error.message
          : "Die Datei konnte nicht angenommen werden.",
      });
    }
  }

  return { accepted, rejected };
}

export function getUploadRejectionReason(code: string): string {
  if (code === "file-too-large") return "Die Datei ist größer als 15 MB.";
  if (code === "file-invalid-type") return "Dieses Dateiformat wird nicht unterstützt.";
  if (code === "too-many-files") return "Die Datei überschreitet die Anzahlbegrenzung.";
  return "Die Datei konnte nicht angenommen werden.";
}

export function isRejectedUploadMetadata(file: UploadedFile): boolean {
  return file.status === "error" &&
    !file.originalFileAvailable &&
    !file.textStorage &&
    !file.extractedText &&
    (getDocumentKind(file) === null || file.size <= 0 || file.size > MAX_FILE_BYTES);
}
