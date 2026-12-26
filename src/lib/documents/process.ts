import type { DocumentKind } from "../types";
import { EmptyPdfTextError, extractPdfText } from "./pdf";
import { extractPptxText } from "./pptx";
import type { PdfOcrOptions } from "./pdf-ocr";

export interface DocumentProcessOptions {
  pdfWorkerSrc?: string;
  pdfStandardFontDataUrl?: string;
  ocr?: PdfOcrOptions;
}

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
  kind: DocumentKind,
  options: DocumentProcessOptions = {}
): Promise<ProcessedDocument> {
  if (kind === "pdf") {
    try {
      const result = await extractPdfText(
        file,
        options.pdfWorkerSrc,
        options.pdfStandardFontDataUrl
      );
      return { ...result, ...limitStoredText(result.extractedText) };
    } catch (error) {
      if (!(error instanceof EmptyPdfTextError)) {
        throw error;
      }
      const { extractScannedPdfText } = await import("./pdf-ocr");
      const result = await extractScannedPdfText(file, options.ocr);
      return { ...result, ...limitStoredText(result.extractedText) };
    }
  }

  if (kind === "text") {
    const extractedText = (await file.text()).trim();
    if (!extractedText) {
      throw new Error("Die Textdatei enthält keinen Text.");
    }
    return limitStoredText(extractedText);
  }

  if (kind === "image") {
    const { extractImageText } = await import("./ocr");
    const extractedText = await extractImageText(file, options.ocr);
    return limitStoredText(extractedText);
  }

  if (file.name.toLowerCase().endsWith(".ppt")) {
    throw new Error("Das alte PPT-Format wird nicht unterstützt. Bitte lade die Datei als PPTX hoch.");
  }

  const result = await extractPptxText(file);
  return { ...result, ...limitStoredText(result.extractedText) };
}
