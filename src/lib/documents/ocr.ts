import { createWorker, type ImageLike } from "tesseract.js";

export interface OcrOptions {
  language?: string;
  workerPath?: string;
  corePath?: string;
  langPath?: string;
}

export async function extractImageText(
  image: ImageLike,
  options: OcrOptions = {}
): Promise<string> {
  const browser = typeof window !== "undefined";
  const worker = await createWorker(options.language ?? "deu", 1, {
    ...(browser
      ? {
          workerPath: options.workerPath ?? "/tesseract/worker.min.js",
          corePath: options.corePath ?? "/tesseract/core",
          langPath: options.langPath ?? "/tesseract/lang",
          workerBlobURL: false,
        }
      : { langPath: options.langPath }),
    gzip: true,
    cacheMethod: browser ? "write" : "none",
  });

  try {
    const { data } = await worker.recognize(image);
    const text = data.text
      .replace(/\r/g, "")
      .replace(/[\t ]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    if (!text) {
      throw new Error("Auf dem Bild wurde kein Text erkannt.");
    }
    return text;
  } finally {
    await worker.terminate();
  }
}
