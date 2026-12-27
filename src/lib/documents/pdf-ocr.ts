import type { ImageLike } from "tesseract.js";
import { openPdfDocument, type ExtractedPdf } from "./pdf";
import { extractImageText, type OcrOptions } from "./ocr";

export interface PdfOcrOptions extends OcrOptions {
  workerSrc?: string;
  standardFontDataUrl?: string;
  wasmUrl?: string;
  scale?: number;
}

type PdfDocument = Awaited<ReturnType<typeof openPdfDocument>>["document"];
type PdfPage = Awaited<ReturnType<PdfDocument["getPage"]>>;

async function renderPage(page: PdfPage, scale: number): Promise<ImageLike> {
  const baseViewport = page.getViewport({ scale: 1 });
  const largestSide = Math.max(baseViewport.width, baseViewport.height, 1);
  const boundedScale = Math.min(scale, 2000 / largestSide);
  const viewport = page.getViewport({ scale: boundedScale });
  const width = Math.max(1, Math.ceil(viewport.width));
  const height = Math.max(1, Math.ceil(viewport.height));

  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Der Canvas-Kontext konnte nicht erstellt werden.");
    }
    context.fillStyle = "white";
    context.fillRect(0, 0, width, height);
    await page.render({ canvas: null, canvasContext: context, viewport }).promise;

    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Die PDF-Seite konnte nicht als Bild exportiert werden."));
      }, "image/png");
    });
  }

  const nodeCanvasPackage = "@napi-rs/canvas";
  const { createCanvas } = await import(
    /* turbopackIgnore: true */ /* webpackIgnore: true */ nodeCanvasPackage
  );
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d");
  context.fillStyle = "white";
  context.fillRect(0, 0, width, height);
  await page.render({
    canvas: null,
    canvasContext: context as unknown as CanvasRenderingContext2D,
    viewport,
  }).promise;
  return canvas.toBuffer("image/png");
}

export async function extractScannedPdfText(
  file: File,
  options: PdfOcrOptions = {}
): Promise<ExtractedPdf> {
  const { document, loadingTask } = await openPdfDocument(
    file,
    options.workerSrc,
    options.standardFontDataUrl,
    options.wasmUrl
  );

  try {
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      try {
        const image = await renderPage(page, options.scale ?? 2);
        const text = await extractImageText(image, options);
        pages.push(`Seite ${pageNumber}\n${text}`);
      } finally {
        await page.cleanup();
      }
    }

    const extractedText = pages.join("\n\n").trim();
    if (!extractedText) {
      throw new Error("In den PDF-Seiten wurde kein Text erkannt.");
    }
    return { extractedText, pageCount: document.numPages };
  } finally {
    await loadingTask.destroy();
  }
}
