import type { DocumentKind } from "../types";
import { extractPdfText } from "./pdf";

export const MAX_STORED_TEXT_CHARACTERS = 100_000;

export interface ProcessedDocument {
  extractedText: string;
  pageCount?: number;
  textTruncated?: boolean;
}

function limitStoredText(text: string): Pick<ProcessedDocument, "extractedText" | "textTruncated"> {
  if (text.length <= MAX_STORED_TEXT_CHARACTERS) {
    return { extractedText: text };
  }
  return {
    extractedText: text.slice(0, MAX_STORED_TEXT_CHARACTERS),
    textTruncated: true,
  };
}

export async function processDocumentFile(
  file: File,
  kind: DocumentKind
): Promise<ProcessedDocument> {
  if (kind === "pdf") {
    const result = await extractPdfText(file);
    return { ...result, ...limitStoredText(result.extractedText) };
  }

  if (kind === "text") {
    const extractedText = (await file.text()).trim();
    if (!extractedText) {
      throw new Error("Die Textdatei enthält keinen Text.");
    }
    return limitStoredText(extractedText);
  }

  if (kind === "image") {
    throw new Error("Die OCR-Verarbeitung für Bilder ist noch nicht implementiert.");
  }

  throw new Error("Die PPTX-Textextraktion ist noch nicht implementiert.");
}
