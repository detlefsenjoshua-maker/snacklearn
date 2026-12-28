"use client";

import Link from "next/link";
import { useAppStore } from "@/lib/store";
import { BookOpen, ArrowRight } from "lucide-react";

const colorClasses: Record<string, string> = {
  blue: "bg-blue-500",
  green: "bg-green-500",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  violet: "bg-violet-500",
  cyan: "bg-cyan-500",
};

export function ProgressOverview() {
  const { subjects, units } = useAppStore();

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <BookOpen className="h-5 w-5 text-amber-500" />
          Fortschritt pro Fach
        </h2>
        <Link
          href="/faecher"
          className="flex items-center gap-1 text-sm text-amber-600 hover:underline"
        >
          Alle Fächer
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="space-y-4">
        {subjects.map((subject) => {
          const subjectUnits = units.filter((u) => u.subjectId === subject.id);
          const completed = subjectUnits.filter((u) => u.completed).length;
          return (
            <div key={subject.id}>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="font-medium">{subject.name}</span>
                <span className="tabular-nums text-zinc-500">
                  {subject.progress.toFixed(1).replace(".", ",")} / 10
                  {subjectUnits.length > 0 && (
                    <span className="ml-2 text-xs">
                      ({completed}/{subjectUnits.length} Einheiten)
                    </span>
                  )}
                </span>
              </div>
              <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${colorClasses[subject.color]}`}
                  style={{ width: `${(subject.progress / 10) * 100}%` }}
                />
                <div className="absolute inset-0 flex justify-between px-[10%]">
                  {Array.from({ length: 9 }, (_, i) => (
                    <div key={i} className="h-full w-px bg-white/40 dark:bg-zinc-900/40" />
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-4 text-xs text-zinc-400">
        Automatisch aus Einheiten, Quiz und Karten (50/30/20) – auf der Fächer-Seite manuell übersteuerbar.
      </p>
    </div>
  );
}
