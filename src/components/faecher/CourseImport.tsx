"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { AlertCircle, CheckCircle2, Upload } from "lucide-react";
import {
  MAX_COURSE_PACKAGE_BYTES,
  parseCoursePackage,
} from "@/lib/course-package";
import { useAppStore } from "@/lib/store";

export function CourseImport() {
  const inputRef = useRef<HTMLInputElement>(null);
  const {
    importCourse,
    syncConflict,
    profileMutationPending,
    files,
    profileData,
  } = useAppStore();
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const processing = Boolean(
    syncConflict ||
    profileMutationPending ||
    files.some((file) => file.status === "processing") ||
    Object.values(profileData).some((data) =>
      data.files.some((file) => file.status === "processing")
    )
  );
  const busy = importing || processing;

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setImporting(true);
    setMessage(null);
    setError(null);
    try {
      if (file.size > MAX_COURSE_PACKAGE_BYTES) {
        throw new Error("Das Kurspaket ist größer als 2 MB.");
      }
      const course = parseCoursePackage(await file.text());
      const confirmed = window.confirm(
        `Kurs „${course.subject.name}“ mit ${course.units.length} Lerneinheit${course.units.length === 1 ? "" : "en"} dem aktiven Profil hinzufügen? Vorhandene Lerndaten werden nicht ersetzt. Nur bisher keinem Fach zugeordnete Dateien mit passendem Dateinamen werden verknüpft.`
      );
      if (!confirmed) return;
      const result = importCourse(course);
      const warnings = [
        result.assignedFileCount > 0
          ? `${result.assignedFileCount} bisher freie Datei${result.assignedFileCount === 1 ? "" : "en"} zugeordnet.`
          : "",
        result.missingFileNames.length > 0
          ? `Nicht gefunden: ${result.missingFileNames.join(", ")}.`
          : "",
        result.skippedAssignedFileNames.length > 0
          ? `Bereits einem anderen Fach zugeordnet und unverändert: ${result.skippedAssignedFileNames.join(", ")}.`
          : "",
      ].filter(Boolean);
      setMessage(
        `Kurs „${result.subjectName}“ importiert: ${result.importedUnits} ${result.importedUnits === 1 ? "Einheit" : "Einheiten"}, ${result.importedQuestions} ${result.importedQuestions === 1 ? "Quizfrage" : "Quizfragen"} und ${result.importedReviewCards} ${result.importedReviewCards === 1 ? "Wiederholungskarte" : "Wiederholungskarten"}. ${warnings.join(" ")}`
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Das Kurspaket konnte nicht importiert werden.");
    } finally {
      setImporting(false);
      input.value = "";
    }
  };

  return (
    <section aria-labelledby="course-import-title" className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h2 id="course-import-title" className="text-lg font-semibold">Kurspaket importieren</h2>
      <p className="mt-2 text-sm leading-relaxed text-zinc-500">
        Ergänze ein privates JSON-Kurspaket im aktiven Profil. Vorhandene Inhalte werden nicht ersetzt;
        bei Fach-, Titel- oder ID-Konflikten bricht der Import vollständig ab. Das Format enthält keine
        Originaldateien, Base64-Daten oder Dokument-Volltexte.
      </p>
      <div className="mt-5">
        <button
          type="button"
          disabled={busy}
          title={processing ? "Import nach Abschluss der Verarbeitung und Konfliktklärung möglich" : undefined}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          <Upload className="h-4 w-4" />
          {importing ? "Import läuft …" : "Kurspaket auswählen"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          disabled={busy}
          onChange={(event) => void handleImport(event)}
          className="hidden"
          aria-label="JSON-Kurspaket auswählen"
        />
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
