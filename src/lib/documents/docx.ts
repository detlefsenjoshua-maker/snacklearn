import JSZip from "jszip";
import { XMLParser } from "fast-xml-parser";

export interface ExtractedDocx {
  extractedText: string;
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

function decodeEntities(text: string): string {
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

function textValue(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") {
    return decodeEntities(String(value));
  }
  if (Array.isArray(value)) return value.map(textValue).join("");
  if (isRecord(value) && Object.hasOwn(value, "#text")) {
    return textValue(value["#text"]);
  }
  return collectText(value);
}

function collectText(value: unknown): string {
  if (Array.isArray(value)) return value.map(collectText).join("");
  if (!isRecord(value)) return "";
  return Object.entries(value)
    .map(([key, child]) => {
      if (key === "w:t") return textValue(child);
      if (key === "w:tab") return " ";
      if (key === "w:br" || key === "w:cr") return "\n";
      if (key === ":@") return "";
      return collectText(child);
    })
    .join("");
}

export function parseDocumentXml(xml: string, parser?: XMLParser): string {
  const xmlParser = parser ?? new XMLParser({
    ignoreAttributes: false,
    processEntities: false,
    parseTagValue: false,
    trimValues: false,
    preserveOrder: true,
  });
  const parsed = xmlParser.parse(xml) as unknown;
  const paragraphs: string[] = [];

  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      for (const child of value) visit(child);
      return;
    }
    if (!isRecord(value)) return;
    for (const [key, child] of Object.entries(value)) {
      if (key === "w:p") {
        const text = collectText(child)
          .replace(/[^\S\n]+/g, " ")
          .replace(/ *\n */g, "\n")
          .trim();
        if (text) paragraphs.push(text);
      } else if (key !== ":@") {
        visit(child);
      }
    }
  };

  visit(parsed);
  return paragraphs.join("\n").trim();
}

export async function extractDocxText(file: File): Promise<ExtractedDocx> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const documentEntry = zip.file("word/document.xml");
  if (!documentEntry) {
    throw new Error("Die DOCX-Datei enthält kein lesbares Hauptdokument.");
  }
  const extractedText = parseDocumentXml(await documentEntry.async("string"));
  if (!extractedText) {
    throw new Error("Die DOCX-Datei enthält keinen extrahierbaren Text.");
  }
  return { extractedText };
}
