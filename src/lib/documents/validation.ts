import type { DocumentKind } from "../types";

export const MAX_FILE_BYTES = 15 * 1024 * 1024;

const textExtensions = new Set(["txt", "md"]);
const imageExtensions = new Set(["png", "jpg", "jpeg", "webp"]);
const powerpointExtensions = new Set(["ppt", "pptx"]);
const wordExtensions = new Set(["docx"]);

export function getDocumentKind(
  file: Pick<File, "name" | "type">
): DocumentKind | null {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const mimeType = file.type.toLowerCase();

  if (extension === "pdf" || mimeType === "application/pdf") return "pdf";
  if (imageExtensions.has(extension) || mimeType.startsWith("image/")) return "image";
  if (
    powerpointExtensions.has(extension) ||
    mimeType.includes("powerpoint") ||
    mimeType.includes("presentation")
  ) {
    return "powerpoint";
  }
  if (wordExtensions.has(extension) || mimeType.includes("wordprocessingml")) return "word";
  if (textExtensions.has(extension) || mimeType.startsWith("text/")) return "text";

  return null;
}

export function validateDocumentFile(file: File): DocumentKind {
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
