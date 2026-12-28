"use client";

import Link from "next/link";
import { useAppStore } from "@/lib/store";
import { getDueCards } from "@/lib/spaced-repetition";
import { useNow } from "@/lib/use-now";
import { Brain, ArrowRight } from "lucide-react";

export function DueReviews() {
  const { reviewCards, subjects } = useAppStore();
  const now = useNow();

  if (!now) {
    return (
      <div className="h-40 animate-pulse rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900" />
    );
  }

  const dueCards = getDueCards(reviewCards, now);

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Brain className="h-5 w-5 text-violet-500" />
          Wiederholungen
        </h2>
        <Link
          href="/lernen?modus=wiederholung"
          className="flex items-center gap-1 text-sm text-violet-600 hover:underline"
        >
          Starten
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {dueCards.length === 0 ? (
        <p className="text-sm text-zinc-500">
          Keine Wiederholungen fällig. Geschafft! 🎉
        </p>
      ) : (
        <>
          <p className="mb-3 text-sm text-zinc-500">
            <span className="text-2xl font-bold text-violet-600">{dueCards.length}</span>{" "}
            Karte{dueCards.length === 1 ? "" : "n"} nach Spaced Repetition fällig
          </p>
          <div className="space-y-2">
            {dueCards.slice(0, 5).map((card) => {
              const subject = subjects.find((s) => s.id === card.subjectId);
              return (
                <div
                  key={card.id}
                  className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2 text-sm dark:bg-zinc-800/50"
                >
                  <span className="truncate">{card.front}</span>
                  {subject && (
                    <span className="ml-2 shrink-0 rounded-full bg-zinc-200 px-2 py-0.5 text-xs dark:bg-zinc-700">
                      {subject.shortName}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
