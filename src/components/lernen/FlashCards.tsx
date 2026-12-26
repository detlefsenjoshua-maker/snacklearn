"use client";

import { useState } from "react";
import { useAppStore } from "@/lib/store";
import { getDueCards } from "@/lib/spaced-repetition";
import { useNow } from "@/lib/use-now";
import { Layers, RotateCcw, Eye } from "lucide-react";

export function FlashCards() {
  const { reviewCards, reviewCard, subjects } = useAppStore();
  const now = useNow();
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);

  if (!now) {
    return (
      <div className="h-64 animate-pulse rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900" />
    );
  }

  const dueCards = getDueCards(reviewCards, now);
  const current = currentId
    ? dueCards.find((c) => c.id === currentId) ?? dueCards[0]
    : dueCards[0];

  if (reviewCards.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
        <Layers className="mx-auto mb-3 h-10 w-10 text-zinc-300" />
        <p className="text-zinc-500">
          Noch keine Wiederholungskarten vorhanden. Sie werden beim Abschluss
          von Lerneinheiten automatisch nach dem Spaced-Repetition-Prinzip
          angelegt.
        </p>
      </div>
    );
  }

  if (dueCards.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
        <Layers className="mx-auto mb-3 h-10 w-10 text-green-400" />
        <h3 className="mb-1 font-semibold">Alles wiederholt! 🎉</h3>
        <p className="text-sm text-zinc-500">
          {reviewCards.length} Karte{reviewCards.length === 1 ? "" : "n"} im
          System – die nächsten Fälligkeiten kommen automatisch.
        </p>
      </div>
    );
  }

  if (!current) return null;

  const subject = subjects.find((s) => s.id === current.subjectId);

  const handleRate = (rating: "again" | "hard" | "good" | "easy") => {
    reviewCard(current.id, rating);
    setFlipped(false);
    setCurrentId(null);
  };

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-4 flex items-center justify-between text-sm text-zinc-500">
        <span className="flex items-center gap-1.5">
          <Layers className="h-4 w-4 text-violet-500" />
          Spaced Repetition
          {subject && (
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800">
              {subject.shortName}
            </span>
          )}
        </span>
        <span className="tabular-nums">{dueCards.length} fällig</span>
      </div>

      <button
        onClick={() => setFlipped(!flipped)}
        className="mb-4 flex min-h-40 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-200 bg-zinc-50 p-6 text-center transition-colors hover:border-violet-300 dark:border-zinc-700 dark:bg-zinc-800/50"
      >
        <span className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-400">
          {flipped ? "Antwort" : "Frage"}
        </span>
        <span className="text-lg font-medium">
          {flipped ? current.back : current.front}
        </span>
        {!flipped && (
          <span className="mt-3 flex items-center gap-1 text-xs text-violet-500">
            <Eye className="h-3.5 w-3.5" />
            Klicken zum Umdrehen
          </span>
        )}
      </button>

      {flipped ? (
        <div className="grid grid-cols-4 gap-2">
          <button
            onClick={() => handleRate("again")}
            className="rounded-lg bg-rose-100 px-2 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-200 dark:bg-rose-950 dark:text-rose-300"
          >
            Nochmal
          </button>
          <button
            onClick={() => handleRate("hard")}
            className="rounded-lg bg-amber-100 px-2 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-300"
          >
            Schwer
          </button>
          <button
            onClick={() => handleRate("good")}
            className="rounded-lg bg-green-100 px-2 py-2 text-xs font-semibold text-green-700 hover:bg-green-200 dark:bg-green-950 dark:text-green-300"
          >
            Gut
          </button>
          <button
            onClick={() => handleRate("easy")}
            className="rounded-lg bg-blue-100 px-2 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-200 dark:bg-blue-950 dark:text-blue-300"
          >
            Leicht
          </button>
        </div>
      ) : (
        <button
          onClick={() => setFlipped(true)}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-violet-500 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-600"
        >
          <RotateCcw className="h-4 w-4" />
          Antwort zeigen
        </button>
      )}
    </div>
  );
}
