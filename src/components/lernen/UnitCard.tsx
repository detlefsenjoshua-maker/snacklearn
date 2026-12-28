"use client";

import { useState } from "react";
import { useAppStore } from "@/lib/store";
import type { LearningUnit } from "@/lib/types";
import { exportUnitToPdf } from "@/lib/pdf-export";
import { NarrationControl } from "./NarrationControl";
import { UnitStudyTimer } from "./UnitStudyTimer";
import { UnitDiagram } from "./UnitDiagram";
import { Clock, Download, CheckCircle2, Circle, ChevronDown, ChevronUp } from "lucide-react";

interface UnitCardProps {
  unit: LearningUnit;
}

export function UnitCard({ unit }: UnitCardProps) {
  const { subjects, setUnitDuration, completeUnit } = useAppStore();
  const [expanded, setExpanded] = useState(false);
  const subject = subjects.find((s) => s.id === unit.subjectId);

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="p-5">
        <div className="mb-2 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-2">
              {subject && (
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  {subject.shortName}
                </span>
              )}
              <div role="group" aria-label="Einheitendauer" className="flex items-center rounded-full border border-zinc-200 text-xs dark:border-zinc-700">
                <button
                  type="button"
                  aria-pressed={unit.duration === 5}
                  onClick={() => setUnitDuration(unit.id, 5)}
                  className={`rounded-l-full px-2.5 py-0.5 font-medium transition-colors ${
                    unit.duration === 5
                      ? "bg-amber-400 text-amber-950"
                      : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  5 Min
                </button>
                <button
                  type="button"
                  aria-pressed={unit.duration === 10}
                  onClick={() => setUnitDuration(unit.id, 10)}
                  className={`rounded-r-full px-2.5 py-0.5 font-medium transition-colors ${
                    unit.duration === 10
                      ? "bg-amber-400 text-amber-950"
                      : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  10 Min
                </button>
              </div>
            </div>
            <h3 className="font-semibold">{unit.title}</h3>
            <p className="mt-0.5 text-sm text-zinc-500">{unit.description}</p>
          </div>

          <button
            type="button"
            onClick={() => completeUnit(unit.id)}
            disabled={unit.completed}
            className={`shrink-0 rounded-full p-1.5 transition-colors ${
              unit.completed
                ? "text-green-500"
                : "text-zinc-300 hover:bg-green-50 hover:text-green-500 dark:hover:bg-green-950"
            }`}
            aria-label={unit.completed ? "Abgeschlossen" : "Als abgeschlossen markieren"}
          >
            {unit.completed ? (
              <CheckCircle2 className="h-6 w-6" />
            ) : (
              <Circle className="h-6 w-6" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={`unit-content-${unit.id}`}
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
            {expanded ? "Weniger" : "Inhalt anzeigen"}
          </button>
          <button
            type="button"
            onClick={() => exportUnitToPdf(unit, subject)}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            title="Einheit als PDF konvertieren und herunterladen"
          >
            <Download className="h-4 w-4" />
            PDF
          </button>
          <span className="ml-auto flex items-center gap-1 text-xs text-zinc-400">
            <Clock className="h-3.5 w-3.5" />
            {unit.duration} Min
          </span>
        </div>
      </div>

      {expanded && (
        <div id={`unit-content-${unit.id}`} className="border-t border-zinc-100 px-5 py-4 dark:border-zinc-800">
          <UnitStudyTimer unit={unit} />
          <NarrationControl unit={unit} />
          <UnitDiagram unit={unit} />
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
            {unit.content}
          </p>
        </div>
      )}
    </div>
  );
}
