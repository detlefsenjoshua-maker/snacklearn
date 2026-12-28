"use client";

import { useId, type ReactNode } from "react";
import { breakEvenChart, inferDiagramKind, unitDiagramLabels } from "@/lib/learning-media";
import type { LearningUnit, UnitDiagramKind } from "@/lib/types";

interface UnitDiagramProps {
  unit: LearningUnit;
}

interface FlowStep {
  title: string;
  subtitle: string;
}

const boxClass = "fill-white stroke-zinc-300 dark:fill-zinc-900 dark:stroke-zinc-700";
const textClass = "fill-zinc-800 dark:fill-zinc-100";
const mutedTextClass = "fill-zinc-500 dark:fill-zinc-400";

function FlowDiagram({ steps, markerId }: { steps: FlowStep[]; markerId: string }) {
  const width = steps.length === 4 ? 150 : 180;
  const gap = steps.length === 4 ? 30 : 45;
  const start = (720 - (steps.length * width + (steps.length - 1) * gap)) / 2;

  return (
    <svg viewBox="0 0 720 190" className="h-auto w-full" aria-hidden="true">
      <defs>
        <marker id={markerId} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" className="fill-amber-500" />
        </marker>
      </defs>
      {steps.map((step, index) => {
        const x = start + index * (width + gap);
        const nextX = x + width + gap;
        return (
          <g key={step.title}>
            <rect x={x} y="45" width={width} height="90" rx="14" className={boxClass} strokeWidth="2" />
            <text x={x + width / 2} y="78" textAnchor="middle" className={`${textClass} text-sm font-semibold`}>
              {step.title}
            </text>
            <text x={x + width / 2} y="103" textAnchor="middle" className={`${mutedTextClass} text-xs`}>
              {step.subtitle}
            </text>
            {index < steps.length - 1 && (
              <line
                x1={x + width + 5}
                y1="90"
                x2={nextX - 7}
                y2="90"
                className="stroke-amber-500"
                strokeWidth="3"
                markerEnd={`url(#${markerId})`}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

function MarketingDiagram() {
  const items = [
    { x: 35, y: 35, title: "Product", subtitle: "Produkt und Nutzen" },
    { x: 335, y: 35, title: "Price", subtitle: "Preis und Konditionen" },
    { x: 35, y: 165, title: "Place", subtitle: "Distribution und Verkauf" },
    { x: 335, y: 165, title: "Promotion", subtitle: "Kommunikation und Werbung" },
  ];
  return (
    <svg viewBox="0 0 670 300" className="h-auto w-full" aria-hidden="true">
      {items.map((item) => (
        <g key={item.title}>
          <rect x={item.x} y={item.y} width="300" height="100" rx="16" className={boxClass} strokeWidth="2" />
          <text x={item.x + 150} y={item.y + 43} textAnchor="middle" className={`${textClass} text-lg font-semibold`}>
            {item.title}
          </text>
          <text x={item.x + 150} y={item.y + 72} textAnchor="middle" className={`${mutedTextClass} text-sm`}>
            {item.subtitle}
          </text>
        </g>
      ))}
    </svg>
  );
}

function BreakEvenDiagram() {
  return (
    <svg viewBox="0 0 640 300" className="h-auto w-full" aria-hidden="true">
      <line x1="55" y1="245" x2="600" y2="245" className="stroke-zinc-500" strokeWidth="2" />
      <line x1="55" y1="245" x2="55" y2="25" className="stroke-zinc-500" strokeWidth="2" />
      <text x="580" y="270" textAnchor="end" className={mutedTextClass}>Menge</text>
      <text x="20" y="35" className={mutedTextClass}>Euro</text>

      <line x1="55" y1="185" x2="555" y2="185" className="stroke-zinc-400" strokeDasharray="6 5" strokeWidth="2" />
      <text x="65" y="176" className={mutedTextClass}>Fixkosten</text>

      <line {...breakEvenChart.totalCost} className="stroke-rose-500" strokeWidth="3" />
      <text x="450" y="112" className="fill-rose-600 text-sm">Gesamtkosten</text>

      <line {...breakEvenChart.revenue} className="stroke-green-600" strokeWidth="3" />
      <text x="485" y="72" className="fill-green-700 text-sm dark:fill-green-400">Erlöse</text>

      <line x1={breakEvenChart.point.x} y1={breakEvenChart.point.y} x2={breakEvenChart.point.x} y2="245" className="stroke-amber-500" strokeDasharray="5 4" strokeWidth="2" />
      <circle cx={breakEvenChart.point.x} cy={breakEvenChart.point.y} r="6" className="fill-amber-400" />
      <text x="365" y="132" className={`${textClass} text-sm font-semibold`}>Break-even</text>
      <text x="365" y="151" className={mutedTextClass}>Gewinnschwelle</text>
      <text x="120" y="215" className="fill-rose-600 text-sm">Verlustbereich</text>
      <text x="450" y="125" className="fill-green-700 text-sm dark:fill-green-400">Gewinnbereich</text>
    </svg>
  );
}

const diagramContent: Record<UnitDiagramKind, { steps?: FlowStep[]; description: string }> = {
  "learning-loop": {
    steps: [
      { title: "1 · Verstehen", subtitle: "Inhalt erschließen" },
      { title: "2 · Abrufen", subtitle: "Wissen aktiv reproduzieren" },
      { title: "3 · Wiederholen", subtitle: "Abstände vergrößern" },
    ],
    description: "Drei Schritte von der ersten Auseinandersetzung bis zur verteilten Wiederholung.",
  },
  "material-flow": {
    steps: [
      { title: "Bedarf planen", subtitle: "Menge und Zeitpunkt" },
      { title: "Bestellen", subtitle: "Bedarf auslösen" },
      { title: "Wareneingang", subtitle: "Material bereitstellen" },
      { title: "Verbrauch", subtitle: "Bedarf decken" },
    ],
    description: "Materialfluss von der Bedarfsplanung bis zum Verbrauch.",
  },
  "marketing-mix": {
    description: "Die vier Bereiche Product, Price, Place und Promotion des Marketing-Mix.",
  },
  "break-even": {
    description: "Erlöse und Gesamtkosten schneiden sich in der Gewinnschwelle; Fixkosten bleiben zunächst konstant.",
  },
};

export function UnitDiagram({ unit }: UnitDiagramProps) {
  const reactId = useId().replace(/:/g, "");
  const kind = inferDiagramKind(unit);
  const content = diagramContent[kind];
  const label = unitDiagramLabels[kind];

  let diagram: ReactNode;
  if (kind === "break-even") diagram = <BreakEvenDiagram />;
  else if (kind === "marketing-mix") diagram = <MarketingDiagram />;
  else diagram = <FlowDiagram steps={content.steps ?? []} markerId={`arrow-${reactId}`} />;

  return (
    <figure className="my-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-950/40">
      <div role="img" aria-label={`${label} zu ${unit.title}. ${content.description}`}>
        {diagram}
      </div>
      <figcaption className="mt-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
        <strong className="font-medium text-zinc-700 dark:text-zinc-200">{label}:</strong>{" "}
        {content.description} Lokal erzeugtes Lernschema, keine KI-Bildgenerierung.
      </figcaption>
    </figure>
  );
}
