"use client";

import { useState } from "react";
import { useAppStore } from "@/lib/store";
import { useNow } from "@/lib/use-now";
import { ExamPlanGenerator } from "./ExamPlanGenerator";
import type { CalendarEvent } from "@/lib/types";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  AlertCircle,
  FileText,
  GraduationCap,
  Trash2,
} from "lucide-react";

const typeConfig = {
  exam: { icon: AlertCircle, label: "Klausur", dot: "bg-rose-500", chip: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300" },
  deadline: { icon: FileText, label: "Abgabe", dot: "bg-amber-500", chip: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
  learning: { icon: GraduationCap, label: "Lerntermin", dot: "bg-blue-500", chip: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" },
};

function toISODate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function CalendarView() {
  const { events, subjects, addEvent, removeEvent } = useAppStore();
  const now = useNow();
  const [currentMonth, setCurrentMonth] = useState<Date | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formTitle, setFormTitle] = useState("");
  const [formType, setFormType] = useState<CalendarEvent["type"]>("exam");
  const [formSubject, setFormSubject] = useState("");
  const [formDuration, setFormDuration] = useState(30);

  const activeMonth =
    currentMonth ??
    (now ? new Date(now.getFullYear(), now.getMonth(), 1) : null);

  if (!activeMonth || !now) {
    return (
      <div className="h-96 animate-pulse rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900" />
    );
  }

  const year = activeMonth.getFullYear();
  const month = activeMonth.getMonth();

  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (Date | null)[] = [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1)),
  ];

  const todayIso = toISODate(now);

  const eventsForDate = (iso: string) => events.filter((e) => e.date === iso);

  const prevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));

  const monthLabel = activeMonth.toLocaleDateString("de-DE", {
    month: "long",
    year: "numeric",
  });

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !selectedDate) return;
    addEvent({
      title: formTitle.trim(),
      date: selectedDate,
      type: formType,
      subjectId: formSubject || undefined,
      durationMinutes: formType === "learning" ? formDuration : undefined,
    });
    setFormTitle("");
    setFormDuration(30);
    setFormType("exam");
    setFormSubject("");
    setShowForm(false);
  };

  const selectedEvents = selectedDate ? eventsForDate(selectedDate) : [];

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-2">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold capitalize">{monthLabel}</h2>
          <div className="flex gap-1">
            <button
              onClick={prevMonth}
              className="rounded-lg p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Vorheriger Monat"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={nextMonth}
              className="rounded-lg p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Nächster Monat"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mb-1 grid grid-cols-7 text-center text-xs font-medium text-zinc-400">
          {["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((date, i) => {
            if (!date) return <div key={i} />;
            const iso = toISODate(date);
            const dayEvents = eventsForDate(iso);
            const isToday = iso === todayIso;
            const isSelected = iso === selectedDate;
            return (
              <button
                key={i}
                onClick={() => {
                  setSelectedDate(iso);
                  setShowForm(false);
                }}
                className={`flex min-h-16 flex-col items-center rounded-xl border p-1.5 text-sm transition-colors ${
                  isSelected
                    ? "border-amber-400 bg-amber-50 dark:bg-amber-950/20"
                    : isToday
                      ? "border-amber-300 dark:border-amber-700"
                      : "border-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs ${
                    isToday ? "bg-amber-400 font-bold text-amber-950" : ""
                  }`}
                >
                  {date.getDate()}
                </span>
                <div className="mt-0.5 flex flex-wrap justify-center gap-0.5">
                  {dayEvents.slice(0, 4).map((ev) => (
                    <span
                      key={ev.id}
                      className={`h-1.5 w-1.5 rounded-full ${typeConfig[ev.type].dot}`}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-4 border-t border-zinc-100 pt-3 text-xs text-zinc-500 dark:border-zinc-800">
          {(Object.keys(typeConfig) as CalendarEvent["type"][]).map((t) => (
            <span key={t} className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${typeConfig[t].dot}`} />
              {typeConfig[t].label}
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold">
              {selectedDate
                ? new Date(selectedDate).toLocaleDateString("de-DE", {
                    weekday: "long",
                    day: "2-digit",
                    month: "long",
                  })
                : "Tag auswählen"}
            </h3>
            {selectedDate && (
              <button
                onClick={() => setShowForm(!showForm)}
                className="flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-500"
              >
                <Plus className="h-3.5 w-3.5" />
                Termin
              </button>
            )}
          </div>

          {showForm && selectedDate && (
            <form onSubmit={handleAddEvent} className="mb-4 space-y-2 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800/50">
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Titel (z.B. Klausur Buchführung)"
                aria-label="Termin Titel"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-800"
                autoFocus
                required
              />
              <div className="flex gap-2">
                <select
                  value={formType}
                  aria-label="Terminart"
                  onChange={(e) => setFormType(e.target.value as CalendarEvent["type"])}
                  className="flex-1 rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-800"
                >
                  <option value="exam">Klausur</option>
                  <option value="deadline">Abgabe</option>
                  <option value="learning">Lerntermin</option>
                </select>
                <select
                  value={formSubject}
                  aria-label="Fach für den Termin"
                  onChange={(e) => setFormSubject(e.target.value)}
                  className="flex-1 rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-800"
                >
                  <option value="">Kein Fach</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shortName}
                    </option>
                  ))}
                </select>
              </div>
              {formType === "learning" && (
                <label className="block text-xs text-zinc-500">
                  Dauer in Minuten
                  <input
                    type="number"
                    min={5}
                    max={480}
                    step={5}
                    value={formDuration}
                    onChange={(event) => setFormDuration(Number(event.target.value))}
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-800"
                    required
                  />
                </label>
              )}
              <button
                type="submit"
                className="w-full rounded-lg bg-amber-400 px-3 py-1.5 text-sm font-semibold text-amber-950 hover:bg-amber-500"
              >
                Speichern
              </button>
            </form>
          )}

          {selectedDate ? (
            selectedEvents.length === 0 ? (
              <p className="text-sm text-zinc-500">Keine Termine an diesem Tag.</p>
            ) : (
              <div className="space-y-2">
                {selectedEvents.map((ev) => {
                  const config = typeConfig[ev.type];
                  const Icon = config.icon;
                  const subject = subjects.find((s) => s.id === ev.subjectId);
                  return (
                    <div
                      key={ev.id}
                      className="flex items-center gap-2 rounded-xl border border-zinc-100 px-3 py-2 dark:border-zinc-800"
                    >
                      <span className={`rounded-lg p-1.5 ${config.chip}`}>
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{ev.title}</p>
                        <p className="text-xs text-zinc-500">
                          {config.label}
                          {subject ? ` · ${subject.name}` : ""}
                          {ev.durationMinutes ? ` · ${ev.durationMinutes} Min` : ""}
                        </p>
                      </div>
                      <button
                        onClick={() => removeEvent(ev.id)}
                        className="rounded-lg p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
                        aria-label="Termin löschen"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <p className="text-sm text-zinc-500">
              Wähle links einen Tag aus, um Termine zu sehen oder hinzuzufügen.
            </p>
          )}
        </div>

        <ExamPlanGenerator now={now} />

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="mb-3 font-semibold">Alle Termine</h3>
          {events.length === 0 ? (
            <p className="text-sm text-zinc-500">
              Noch keine Termine. Trage Klausuren und Abgaben ein, damit dein
              Lernplan darauf abgestimmt werden kann.
            </p>
          ) : (
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {[...events]
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((ev) => {
                  const config = typeConfig[ev.type];
                  const subject = subjects.find((s) => s.id === ev.subjectId);
                  return (
                    <div key={ev.id} className="flex items-center gap-2 text-sm">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${config.dot}`} />
                      <span className="shrink-0 tabular-nums text-zinc-500">
                        {new Date(ev.date).toLocaleDateString("de-DE", {
                          day: "2-digit",
                          month: "2-digit",
                        })}
                      </span>
                      <span className="truncate">{ev.title}</span>
                      {ev.durationMinutes && (
                        <span className="shrink-0 text-xs tabular-nums text-zinc-400">{ev.durationMinutes} Min</span>
                      )}
                      {subject && (
                        <span className="ml-auto shrink-0 rounded-full bg-zinc-100 px-1.5 py-0.5 text-[10px] dark:bg-zinc-800">
                          {subject.shortName}
                        </span>
                      )}
                      <button
                        onClick={() => removeEvent(ev.id)}
                        className="shrink-0 rounded p-0.5 text-zinc-300 hover:text-rose-600"
                        aria-label="Termin löschen"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
