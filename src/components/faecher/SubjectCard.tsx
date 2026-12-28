"use client";

import { useState } from "react";
import { useAppStore } from "@/lib/store";
import type { Subject } from "@/lib/types";
import { Minus, Plus, Trash2, BookOpen, CheckCircle2 } from "lucide-react";

const colorClasses: Record<string, { bg: string; text: string; bar: string }> = {
  blue: { bg: "bg-blue-100 dark:bg-blue-950", text: "text-blue-700 dark:text-blue-300", bar: "bg-blue-500" },
  green: { bg: "bg-green-100 dark:bg-green-950", text: "text-green-700 dark:text-green-300", bar: "bg-green-500" },
  amber: { bg: "bg-amber-100 dark:bg-amber-950", text: "text-amber-700 dark:text-amber-300", bar: "bg-amber-500" },
  rose: { bg: "bg-rose-100 dark:bg-rose-950", text: "text-rose-700 dark:text-rose-300", bar: "bg-rose-500" },
  violet: { bg: "bg-violet-100 dark:bg-violet-950", text: "text-violet-700 dark:text-violet-300", bar: "bg-violet-500" },
  cyan: { bg: "bg-cyan-100 dark:bg-cyan-950", text: "text-cyan-700 dark:text-cyan-300", bar: "bg-cyan-500" },
};

interface SubjectCardProps {
  subject: Subject;
}

export function SubjectCard({ subject }: SubjectCardProps) {
  const { updateSubjectProgress, setSubjectProgressMode, removeSubject, units } = useAppStore();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const colors = colorClasses[subject.color];

  const subjectUnits = units.filter((u) => u.subjectId === subject.id);
  const completedUnits = subjectUnits.filter((u) => u.completed).length;
  const automatic = subject.progressMode !== "manual";

  const step = (direction: 1 | -1) => {
    const next = Math.min(10, Math.max(1, subject.progress + direction * 0.5));
    updateSubjectProgress(subject.id, next);
  };

  const handleRemove = () => {
    const removed = removeSubject(subject.id);
    setConfirmDelete(false);
    setDeleteError(removed ? null : "Das Fach ist noch mit Einheiten, Karten, Dateien oder Terminen verknüpft. Verschiebe oder lösche diese Inhalte zuerst.");
  };

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-3 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className={`rounded-xl p-2.5 ${colors.bg}`}>
            <BookOpen className={`h-5 w-5 ${colors.text}`} />
          </div>
          <div>
            <h3 className="font-semibold">{subject.name}</h3>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${colors.bg} ${colors.text}`}>
              {subject.shortName}
            </span>
          </div>
        </div>
        {confirmDelete ? (
          <div className="flex items-center gap-1">
            <button
              onClick={handleRemove}
              className="rounded-lg bg-rose-600 px-2 py-1 text-xs font-medium text-white hover:bg-rose-700"
            >
              Löschen
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              className="rounded-lg bg-zinc-200 px-2 py-1 text-xs dark:bg-zinc-700"
            >
              Abbrechen
            </button>
          </div>
        ) : (
          <button
            onClick={() => {
              setConfirmDelete(true);
              setDeleteError(null);
            }}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
            aria-label="Fach löschen"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {deleteError && (
        <p role="alert" className="mb-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          {deleteError}
        </p>
      )}

      <div className="mb-3">
        <div className="mb-1 flex items-center justify-between text-sm">
          <span className="text-zinc-500">Fortschritt · {automatic ? "automatisch" : "manuell"}</span>
          <span className="font-bold tabular-nums">
            {subject.progress.toFixed(1).replace(".", ",")}
            <span className="font-normal text-zinc-400"> / 10</span>
          </span>
        </div>
        <div className="relative h-3 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${colors.bar}`}
            style={{ width: `${((subject.progress - 1) / 9) * 100}%` }}
          />
        </div>
        <div className="mt-0.5 flex justify-between text-[10px] text-zinc-400">
          <span>1</span>
          <span>2</span>
          <span>3</span>
          <span>4</span>
          <span>5</span>
          <span>6</span>
          <span>7</span>
          <span>8</span>
          <span>9</span>
          <span>10</span>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => step(-1)}
            disabled={subject.progress <= 1}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 transition-colors hover:bg-zinc-100 disabled:opacity-30 dark:border-zinc-700 dark:hover:bg-zinc-800"
            aria-label="Fortschritt verringern"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-12 text-center text-sm font-bold tabular-nums">
            {subject.progress.toFixed(1).replace(".", ",")}
          </span>
          <button
            onClick={() => step(1)}
            disabled={subject.progress >= 10}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 transition-colors hover:bg-zinc-100 disabled:opacity-30 dark:border-zinc-700 dark:hover:bg-zinc-800"
            aria-label="Fortschritt erhöhen"
          >
            <Plus className="h-4 w-4" />
          </button>
          <span className="ml-1 text-xs text-zinc-400">0,5er-Schritte</span>
        </div>

        {subjectUnits.length > 0 && (
          <span className="flex items-center gap-1 text-xs text-zinc-500">
            <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
            {completedUnits}/{subjectUnits.length} Einheiten
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={() => setSubjectProgressMode(subject.id, automatic ? "manual" : "automatic")}
        className="mt-3 text-xs font-medium text-amber-700 underline underline-offset-2 dark:text-amber-400"
      >
        {automatic ? "Auf manuell umstellen" : "Fortschritt automatisch berechnen"}
      </button>
    </div>
  );
}
