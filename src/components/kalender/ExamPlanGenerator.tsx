"use client";

import { useMemo, useState } from "react";
import { CalendarPlus, Eye, Save, Trash2 } from "lucide-react";
import { buildExamPlan, type ExamPlanResult } from "@/lib/exam-plan";
import { useAppStore } from "@/lib/store";

export function ExamPlanGenerator({ now }: { now: Date }) {
  const { events, units, reviewCards, dailyGoalMinutes, replaceExamPlan } = useAppStore();
  const exams = useMemo(
    () => events.filter((event) => event.type === "exam").sort((a, b) => a.date.localeCompare(b.date)),
    [events]
  );
  const [examId, setExamId] = useState("");
  const [draft, setDraft] = useState<ExamPlanResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const selectedExam = exams.find((exam) => exam.id === examId);
  const existingPlanCount = selectedExam
    ? events.filter((event) => event.planId === selectedExam.id).length
    : 0;

  const selectExam = (id: string) => {
    setExamId(id);
    setDraft(null);
    setMessage(null);
    setError(null);
  };

  const suggestPlan = () => {
    setMessage(null);
    setError(null);
    if (!selectedExam) {
      setError("Bitte wähle zuerst einen Klausurtermin.");
      return;
    }
    try {
      setDraft(buildExamPlan({
        exam: selectedExam,
        units,
        reviewCards,
        events,
        dailyGoalMinutes,
        now,
      }));
    } catch (reason) {
      setDraft(null);
      setError(reason instanceof Error ? reason.message : "Der Lernplan konnte nicht erstellt werden.");
    }
  };

  const savePlan = () => {
    if (!selectedExam || !draft || draft.events.length === 0) return;
    replaceExamPlan(selectedExam.id, draft.events);
    setMessage(`${draft.events.length} Lerntermine für ${selectedExam.title} gespeichert.`);
    setDraft(null);
    setError(null);
  };

  const removePlan = () => {
    if (!selectedExam || existingPlanCount === 0) return;
    if (!window.confirm(`Alle ${existingPlanCount} generierten Lerntermine für ${selectedExam.title} löschen?`)) return;
    replaceExamPlan(selectedExam.id, []);
    setDraft(null);
    setMessage("Generierter Lernplan gelöscht.");
    setError(null);
  };

  const draftDates = draft
    ? [...new Set(draft.events.map((event) => event.date))].sort()
    : [];

  return (
    <section aria-labelledby="exam-plan-title" className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h3 id="exam-plan-title" className="flex items-center gap-2 font-semibold">
        <CalendarPlus className="h-5 w-5 text-blue-500" /> Klausur-Lernplan
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-zinc-500">
        Verteilt offene Einheiten und Wiederholungen auf Werktagen vor der Klausur – maximal bis zum Tagesziel.
      </p>

      <label htmlFor="exam-plan-exam" className="mb-1 mt-4 block text-xs font-medium text-zinc-500">
        Klausurtermin
      </label>
      <select
        id="exam-plan-exam"
        value={examId}
        onChange={(event) => selectExam(event.target.value)}
        className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
      >
        <option value="">Klausur auswählen …</option>
        {exams.map((exam) => (
          <option key={exam.id} value={exam.id}>
            {exam.title} · {exam.date}{exam.subjectId ? "" : " · Fach fehlt"}
          </option>
        ))}
      </select>
      {exams.length === 0 && (
        <p className="mt-2 text-xs text-zinc-400">Lege zuerst einen Klausurtermin mit Fach an.</p>
      )}
      {selectedExam && !selectedExam.subjectId && (
        <p role="alert" className="mt-2 text-xs text-amber-700 dark:text-amber-300">
          Bitte verknüpfe die Klausur mit einem Fach, bevor du einen Plan erzeugst.
        </p>
      )}
      {selectedExam && (
        <p className="mt-2 text-xs text-zinc-500">
          Tagesziel: {dailyGoalMinutes} Min · vorhandene Plantermine: {existingPlanCount}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={suggestPlan}
          disabled={!selectedExam?.subjectId}
          className="inline-flex items-center gap-1 rounded-lg bg-blue-100 px-3 py-2 text-xs font-medium text-blue-800 hover:bg-blue-200 disabled:opacity-50 dark:bg-blue-950 dark:text-blue-200"
        >
          <Eye className="h-3.5 w-3.5" /> Plan vorschlagen
        </button>
        {existingPlanCount > 0 && (
          <button
            type="button"
            onClick={removePlan}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-2 text-xs text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" /> Plan löschen
          </button>
        )}
      </div>

      {error && <p role="alert" className="mt-3 text-xs text-rose-600">{error}</p>}
      {message && <p role="status" className="mt-3 text-xs text-green-700 dark:text-green-400">{message}</p>}

      {draft && (
        <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/50 p-3 dark:border-blue-900 dark:bg-blue-950/20">
          <p className="text-sm font-medium">Vorschau – noch nicht gespeichert</p>
          <p className="mt-1 text-xs text-zinc-500">
            {draft.scheduledMinutes} Minuten an {draft.daysUsed} Tag{draft.daysUsed === 1 ? "" : "en"} · {draft.unscheduledTasks} offene Aufgaben
          </p>
          {draft.warnings.map((warning) => (
            <p key={warning} role="alert" className="mt-2 text-xs text-amber-700 dark:text-amber-300">{warning}</p>
          ))}

          <div className="mt-3 max-h-64 space-y-3 overflow-y-auto">
            {draftDates.map((date) => (
              <div key={date}>
                <h4 className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                  {new Date(`${date}T00:00:00.000Z`).toLocaleDateString("de-DE", {
                    weekday: "short",
                    day: "2-digit",
                    month: "2-digit",
                    timeZone: "UTC",
                  })}
                </h4>
                <ul className="mt-1 space-y-1">
                  {draft.events.filter((event) => event.date === date).map((event, index) => (
                    <li key={`${date}-${index}`} className="flex justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-300">
                      <span>{event.title}</span>
                      <span className="shrink-0 tabular-nums">{event.durationMinutes} Min</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={savePlan}
              disabled={draft.events.length === 0}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" /> Plan speichern
            </button>
            <button type="button" onClick={() => setDraft(null)} className="rounded-lg border border-zinc-300 px-3 py-2 text-xs dark:border-zinc-700">
              Verwerfen
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
