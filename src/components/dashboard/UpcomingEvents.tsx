"use client";

import Link from "next/link";
import { useAppStore } from "@/lib/store";
import { useNow } from "@/lib/use-now";
import { CalendarDays, ArrowRight, AlertCircle, FileText, GraduationCap } from "lucide-react";

const typeConfig = {
  exam: { icon: AlertCircle, label: "Klausur", classes: "text-rose-600 bg-rose-50 dark:bg-rose-950" },
  deadline: { icon: FileText, label: "Abgabe", classes: "text-amber-600 bg-amber-50 dark:bg-amber-950" },
  learning: { icon: GraduationCap, label: "Lerntermin", classes: "text-blue-600 bg-blue-50 dark:bg-blue-950" },
};

export function UpcomingEvents() {
  const { events, subjects } = useAppStore();
  const now = useNow();

  if (!now) {
    return (
      <div className="h-40 animate-pulse rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900" />
    );
  }

  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const upcoming = events
    .filter((e) => new Date(e.date) >= startOfToday)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <CalendarDays className="h-5 w-5 text-blue-500" />
          Anstehende Termine
        </h2>
        <Link
          href="/kalender"
          className="flex items-center gap-1 text-sm text-blue-600 hover:underline"
        >
          Kalender
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {upcoming.length === 0 ? (
        <p className="text-sm text-zinc-500">
          Keine Termine eingetragen. Füge Klausuren und Abgaben im Kalender hinzu.
        </p>
      ) : (
        <div className="space-y-2">
          {upcoming.map((event) => {
            const config = typeConfig[event.type];
            const Icon = config.icon;
            const subject = subjects.find((s) => s.id === event.subjectId);
            const date = new Date(event.date);
            const daysUntil = Math.ceil(
              (date.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24)
            );
            return (
              <div
                key={event.id}
                className="flex items-center gap-3 rounded-lg bg-zinc-50 px-3 py-2 dark:bg-zinc-800/50"
              >
                <div className={`rounded-lg p-2 ${config.classes}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{event.title}</p>
                  <p className="text-xs text-zinc-500">
                    {subject ? `${subject.shortName} · ` : ""}
                    {date.toLocaleDateString("de-DE", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                    daysUntil <= 7
                      ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                      : "bg-zinc-200 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  {daysUntil === 0
                    ? "Heute"
                    : daysUntil === 1
                      ? "Morgen"
                      : `in ${daysUntil} Tagen`}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
