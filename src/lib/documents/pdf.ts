export interface ExtractedPdf {
  extractedText: string;
  pageCount: number;
}

export class EmptyPdfTextError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmptyPdfTextError";
  }
}

export function textContentToPageText(content: { items: unknown[] }): string {
  return content.items
    .map((item) => {
      if (
        typeof item === "object" &&
        item !== null &&
        "str" in item &&
        typeof item.str === "string"
      ) {
        return item.str;
      }
      return "";
    })
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function openPdfDocument(
  file: File,
  workerSrc?: string,
  standardFontDataUrl = "/standard_fonts/",
  wasmUrl = "/pdfjs/wasm/"
) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc =
    workerSrc ??
    new URL(
      "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
      import.meta.url
    ).toString();

  const data = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({
    data,
    standardFontDataUrl,
    wasmUrl,
    disableFontFace: true,
  });

  try {
    const document = await loadingTask.promise;
    return { document, loadingTask };
  } catch (error) {
    await loadingTask.destroy();
    throw error;
  }
}

export async function extractPdfText(
  file: File,
  workerSrc?: string,
  standardFontDataUrl = "/standard_fonts/",
  wasmUrl = "/pdfjs/wasm/"
): Promise<ExtractedPdf> {
  const { document, loadingTask } = await openPdfDocument(
    file,
    workerSrc,
    standardFontDataUrl,
    wasmUrl
  );

  try {
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(textContentToPageText(content));
    }

    const extractedText = pages.join("\n\n").trim();
    if (!extractedText) {
      throw new EmptyPdfTextError(
        "Das PDF enthält keinen extrahierbaren Text. Bei Scans ist OCR erforderlich."
      );
    }

    return { extractedText, pageCount: document.numPages };
  } finally {
    await loadingTask.destroy();
  }
}
