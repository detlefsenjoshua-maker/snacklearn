import type { DocumentKind } from "../types";
import { extractDocxText } from "./docx";
import { EmptyPdfTextError, extractPdfText } from "./pdf";
import { extractPptxText } from "./pptx";
import type { PdfOcrOptions } from "./pdf-ocr";

export interface DocumentProcessOptions {
  pdfWorkerSrc?: string;
  pdfStandardFontDataUrl?: string;
  pdfWasmUrl?: string;
  ocr?: PdfOcrOptions;
}

export interface ProcessedDocument {
  extractedText: string;
  pageCount?: number;
}

export async function processDocumentFile(
  file: File,
  kind: DocumentKind,
  options: DocumentProcessOptions = {}
): Promise<ProcessedDocument> {
  if (kind === "pdf") {
    try {
      return await extractPdfText(
        file,
        options.pdfWorkerSrc,
        options.pdfStandardFontDataUrl,
        options.pdfWasmUrl
      );
    } catch (error) {
      if (!(error instanceof EmptyPdfTextError)) {
        throw error;
      }
      const { extractScannedPdfText } = await import("./pdf-ocr");
      return await extractScannedPdfText(file, {
        ...options.ocr,
        workerSrc: options.pdfWorkerSrc ?? options.ocr?.workerSrc,
        standardFontDataUrl: options.pdfStandardFontDataUrl ?? options.ocr?.standardFontDataUrl,
        wasmUrl: options.pdfWasmUrl ?? options.ocr?.wasmUrl,
      });
    }
  }

  if (kind === "text") {
    const extractedText = (await file.text()).trim();
    if (!extractedText) {
      throw new Error("Die Textdatei enthält keinen Text.");
    }
    return { extractedText };
  }

  if (kind === "image") {
    const { extractImageText } = await import("./ocr");
    const extractedText = await extractImageText(file, options.ocr);
    return { extractedText };
  }

  if (kind === "word") {
    return await extractDocxText(file);
  }

  if (file.name.toLowerCase().endsWith(".ppt")) {
    throw new Error("Das alte PPT-Format wird nicht unterstützt. Bitte lade die Datei als PPTX hoch.");
  }

  return await extractPptxText(file);
}
