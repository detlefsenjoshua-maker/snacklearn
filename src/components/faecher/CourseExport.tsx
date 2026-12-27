"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Download } from "lucide-react";
import { serializeCoursePackage } from "@/lib/course-package";
import { useAppStore } from "@/lib/store";

function filenameStem(value: string): string {
  const stem = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("de-DE")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return stem || "kurs";
}

function downloadJson(json: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([json], { type: "application/json;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function CourseExport() {
  const { subjects, units, files, syncConflict, profileMutationPending } = useAppStore();
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const selectedSubject = subjects.find((subject) => subject.id === selectedSubjectId);
  const unitCount = units.filter((unit) => unit.subjectId === selectedSubjectId).length;
  const processing = Boolean(
    syncConflict ||
    profileMutationPending ||
    files.some((file) => file.status === "processing")
  );

  const handleExport = () => {
    setMessage(null);
    setError(null);
    try {
      const json = serializeCoursePackage(useAppStore.getState(), selectedSubjectId);
      const date = new Date().toISOString().slice(0, 10);
      downloadJson(
        json,
        `snacklearn-kurs-${filenameStem(selectedSubject?.name ?? "kurs")}-${date}.json`
      );
      setMessage(
        `Kurspaket „${selectedSubject?.name}“ mit ${unitCount} ${unitCount === 1 ? "Einheit" : "Einheiten"} exportiert. Originaldateien, Dokument-Volltexte und Lernfortschritt sind nicht enthalten.`
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Das Kurspaket konnte nicht exportiert werden.");
    }
  };

  return (
    <section aria-labelledby="course-export-title" className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h2 id="course-export-title" className="text-lg font-semibold">Kurspaket exportieren</h2>
      <p className="mt-2 text-sm leading-relaxed text-zinc-500">
        Sichere Kursinhalte und Dateinamen als private JSON-Datei. Nicht enthalten sind Originaldateien,
        Dokument-Volltexte, Lernzeit, Quizversuche und Wiederholungsplanung. Die Datei ist unverschlüsselt;
        gib sie nur privat weiter.
      </p>
      <div className="mt-5 space-y-3">
        <label htmlFor="course-export-subject" className="block text-sm font-medium text-zinc-500">
          Fach für den Export
        </label>
        <select
          id="course-export-subject"
          value={selectedSubjectId}
          disabled={processing}
          onChange={(event) => {
            setSelectedSubjectId(event.target.value);
            setMessage(null);
            setError(null);
          }}
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
        >
          <option value="">Fach auswählen …</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>{subject.name}</option>
          ))}
        </select>
        {selectedSubject && (
          <p className="text-xs text-zinc-500">
            {unitCount} {unitCount === 1 ? "Lerneinheit" : "Lerneinheiten"} in diesem Fach
          </p>
        )}
        <button
          type="button"
          disabled={!selectedSubject || unitCount === 0 || processing}
          title={unitCount === 0 ? "Bitte wähle ein Fach mit Lerneinheiten." : undefined}
          onClick={handleExport}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-500 disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          Kurspaket exportieren
        </button>
      </div>
      {message && (
        <p role="status" className="mt-4 flex items-start gap-2 text-sm text-green-600">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{message}</span>
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 flex items-start gap-2 text-sm text-rose-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </section>
  );
}
