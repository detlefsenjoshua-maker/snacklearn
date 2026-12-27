import JSZip from "jszip";
import { XMLParser } from "fast-xml-parser";

export interface ExtractedPptx {
  extractedText: string;
  pageCount: number;
}

interface SlideFile {
  name: string;
  number: number;
}

const entities: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function decodeXmlEntities(text: string): string {
  return text.replace(
    /&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,
    (entity, code: string) => {
      const normalized = code.toLowerCase();
      if (normalized.startsWith("#x") || normalized.startsWith("#")) {
        const radix = normalized.startsWith("#x") ? 16 : 10;
        const digits = normalized.slice(radix === 16 ? 2 : 1);
        const point = Number.parseInt(digits, radix);
        if (Number.isInteger(point) && point > 0 && point <= 0x10ffff) {
          try {
            return String.fromCodePoint(point);
          } catch {
            return entity;
          }
        }
        return entity;
      }
      return entities[normalized] ?? entity;
    }
  );
}

function textValue(value: unknown): string[] {
  if (typeof value === "string" || typeof value === "number") {
    return [decodeXmlEntities(String(value))];
  }
  if (Array.isArray(value)) {
    return value.flatMap(textValue);
  }
  if (isRecord(value)) {
    if (typeof value["#text"] === "string" || typeof value["#text"] === "number") {
      return [decodeXmlEntities(String(value["#text"]))];
    }
    return collectXmlText(value);
  }
  return [];
}

export function collectXmlText(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.flatMap(collectXmlText);
  }
  if (!isRecord(value)) {
    return [];
  }

  return Object.entries(value).flatMap(([key, child]) =>
    key === "a:t" ? textValue(child) : collectXmlText(child)
  );
}

export function parseSlideXml(xml: string, parser?: XMLParser): string {
  const xmlParser =
    parser ??
    new XMLParser({
      ignoreAttributes: false,
      processEntities: false,
      parseTagValue: false,
      trimValues: false,
    });
  const parsed = xmlParser.parse(xml) as unknown;
  return collectXmlText(parsed).join(" ").replace(/\s+/g, " ").trim();
}

export async function extractPptxText(file: File): Promise<ExtractedPptx> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const slideFiles = Object.keys(zip.files)
    .map((name): SlideFile | null => {
      const match = /^ppt\/slides\/slide(\d+)\.xml$/.exec(name);
      return match ? { name, number: Number(match[1]) } : null;
    })
    .filter((file): file is SlideFile => file !== null)
    .sort((a, b) => a.number - b.number);

  if (slideFiles.length === 0) {
    throw new Error("Die PPTX-Datei enthält keine Folien.");
  }

  const parser = new XMLParser({
    ignoreAttributes: false,
    processEntities: false,
    parseTagValue: false,
    trimValues: false,
  });
  const slides: { number: number; text: string }[] = [];

  for (const slide of slideFiles) {
    const entry = zip.file(slide.name);
    if (!entry) {
      throw new Error(`Die Folie ${slide.number} konnte nicht gelesen werden.`);
    }
    const text = parseSlideXml(await entry.async("string"), parser);
    slides.push({ number: slide.number, text });
  }

  if (!slides.some((slide) => slide.text.length > 0)) {
    throw new Error("Die Präsentation enthält keinen extrahierbaren Text.");
  }

  return {
    extractedText: slides
      .map((slide) => `Folie ${slide.number}\n${slide.text || "(Kein Text)"}`)
      .join("\n\n"),
    pageCount: slides.length,
  };
}
