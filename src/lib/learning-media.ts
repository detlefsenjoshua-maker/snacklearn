import type { LearningUnit, UnitDiagramKind } from "./types";

export const unitDiagramLabels: Record<UnitDiagramKind, string> = {
  "learning-loop": "Lernkreislauf",
  "material-flow": "Materialfluss",
  "marketing-mix": "Marketing-Mix (4P)",
  "break-even": "Break-even-Diagramm",
};

export const unitDiagramKinds = Object.keys(unitDiagramLabels) as UnitDiagramKind[];

export function inferDiagramKind(
  unit: Pick<LearningUnit, "title" | "description" | "content" | "diagram">
): UnitDiagramKind {
  if (unit.diagram) return unit.diagram;
  const title = unit.title.toLowerCase();
  const details = `${unit.description} ${unit.content}`.toLowerCase();
  if (/break.?even|deckungsbeitrag|fixkosten|gewinnschwelle/.test(`${title} ${details}`)) {
    return "break-even";
  }
  if (/marketing|kommunikation|distribution|preisstrategie/.test(title)) {
    return "marketing-mix";
  }
  if (/bedarf|material|bestell|wareneingang|lager/.test(title)) {
    return "material-flow";
  }
  if (/marketing|kommunikation|distribution|preisstrategie|price|promotion/.test(details)) {
    return "marketing-mix";
  }
  if (/bedarf|material|bestell|wareneingang|lager/.test(details)) {
    return "material-flow";
  }
  return "learning-loop";
}

export function getNarrationText(
  unit: Pick<LearningUnit, "title" | "description" | "content">
): string {
  return [unit.title, unit.description, unit.content]
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .join(". ")
    .replace(/\s+/g, " ")
    .trim();
}

export function chunkNarrationText(text: string, maxCharacters = 4000): string[] {
  if (!Number.isInteger(maxCharacters) || maxCharacters < 80) {
    throw new Error("Die Chunk-Größe muss eine Ganzzahl von mindestens 80 Zeichen sein.");
  }

  let remaining = text.replace(/\s+/g, " ").trim();
  if (!remaining) return [];
  const chunks: string[] = [];

  while (remaining.length > maxCharacters) {
    const sentenceEnd = Math.max(
      remaining.lastIndexOf(". ", maxCharacters),
      remaining.lastIndexOf("! ", maxCharacters),
      remaining.lastIndexOf("? ", maxCharacters)
    );
    const wordEnd = remaining.lastIndexOf(" ", maxCharacters);
    let end = sentenceEnd >= maxCharacters / 2 ? sentenceEnd + 1 : wordEnd;
    if (end < maxCharacters / 2) end = maxCharacters;

    chunks.push(remaining.slice(0, end).trim());
    remaining = remaining.slice(end).trim();
  }

  if (remaining) chunks.push(remaining);
  return chunks;
}

export interface ChartLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export const breakEvenChart = {
  revenue: { x1: 55, y1: 245, x2: 555, y2: 80 },
  totalCost: { x1: 55, y1: 185, x2: 555, y2: 120 },
  point: { x: 355, y: 146 },
} as const;

export function lineYAtX(line: ChartLine, x: number): number {
  return line.y1 + ((line.y2 - line.y1) * (x - line.x1)) / (line.x2 - line.x1);
}

export interface NarrationVoice {
  name: string;
  lang: string;
  localService: boolean;
  default: boolean;
}

export function selectGermanVoice<T extends NarrationVoice>(
  voices: readonly T[]
): T | undefined {
  return voices
    .filter((voice) => voice.lang.toLowerCase().startsWith("de"))
    .sort((a, b) =>
      Number(b.localService) - Number(a.localService) ||
      Number(b.default) - Number(a.default)
    )[0];
}
