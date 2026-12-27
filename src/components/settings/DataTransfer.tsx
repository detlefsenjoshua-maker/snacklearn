"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { AlertCircle, CheckCircle2, Download, Upload } from "lucide-react";
import {
  downloadFullBackup,
  readBackupKind,
  restoreAppStateFile,
} from "@/lib/persistence";
import { useAppStore } from "@/lib/store";
import { comparableAppState } from "@/lib/sync";
import { cleanupUnreferencedDocuments } from "@/lib/documents/document-storage";

export function DataTransfer() {
  const inputRef = useRef<HTMLInputElement>(null);
  const replaceState = useAppStore((state) => state.replaceState);
  const processing = useAppStore((state) =>
    Boolean(state.syncConflict) ||
    state.profileMutationPending ||
    state.files.some((file) => file.status === "processing") ||
    Object.values(state.profileData).some((data) =>
      data.files.some((file) => file.status === "processing")
    )
  );
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const busy = importing || exporting || processing;

  const handleExport = async () => {
    setExporting(true);
    setMessage(null);
    setError(null);
    try {
      await downloadFullBackup(comparableAppState(useAppStore.getState()));
      setMessage("Vollbackup mit allen Profilen, Originaldateien und Volltexten wurde exportiert.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Der Export konnte nicht erstellt werden.");
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    setImporting(true);
    setMessage(null);
    setError(null);

    try {
      const kind = await readBackupKind(file);
      const confirmed = window.confirm(
        kind === "full"
          ? "Dadurch werden die aktuellen lokalen Daten aller Profile ersetzt und die Dokumente aus dem Vollbackup wiederhergestellt. Fortfahren?"
          : "Dadurch werden die aktuellen lokalen Daten aller Profile durch die importierten Metadaten ersetzt. Dieses ältere Backup enthält keine Originaldateien oder vollständigen Volltexte. Fortfahren?"
      );
      if (confirmed) {
        const restored = await restoreAppStateFile(file);
        const previousState = comparableAppState(useAppStore.getState());
        replaceState(restored.state);
        try {
          await cleanupUnreferencedDocuments(
            previousState,
            comparableAppState(useAppStore.getState())
          );
        } catch {
          setError("Der Import war erfolgreich, aber nicht mehr benötigte alte Dokumentdaten konnten nicht vollständig entfernt werden.");
        }
        setMessage(
          restored.backupKind === "full"
            ? `Vollbackup importiert: ${restored.restoredDocuments} Dokument(e) mit Original und Volltext wiederhergestellt.`
            : restored.missingDocuments > 0
              ? `Metadaten importiert. Bei ${restored.missingDocuments} Datei(en) fehlen Original und Volltext; nur die Vorschau ist verfügbar.`
              : "Metadaten importiert und vorhandene Dokumentdaten wieder verknüpft."
        );
      }
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Die Datei konnte nicht importiert werden."
      );
    } finally {
      setImporting(false);
      input.value = "";
    }
  };

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-lg font-semibold">Datensicherung und Migration</h2>
      <p className="mt-2 text-sm leading-relaxed text-zinc-500">
        Das Vollbackup enthält alle Profile, Originaldateien und vollständigen
        Volltexte. Ältere Metadaten-Backups bleiben importierbar, enthalten aber
        nur Textvorschauen. Export und Import sind während der Dateiverarbeitung,
        Profiländerung oder bei einem ungelösten Tab-Konflikt gesperrt. Beim Import
        werden nicht mehr referenzierte alte Dokumentdaten entfernt.
        Die JSON-Datei ist nicht verschlüsselt; bewahre sie sicher auf.
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          title={processing ? "Export nach Abschluss der Verarbeitung und Konfliktklärung möglich" : undefined}
          onClick={() => void handleExport()}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-500 disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {exporting ? "Export läuft …" : "Vollbackup exportieren"}
        </button>
        <button
          type="button"
          disabled={busy}
          title={processing ? "Import nach Abschluss der Verarbeitung und Konfliktklärung möglich" : undefined}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          <Upload className="h-4 w-4" />
          {importing ? "Import läuft …" : "Backup importieren"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          onChange={(event) => void handleImport(event)}
          className="hidden"
          aria-label="Snacklearn-Backup auswählen"
        />
      </div>

      {message && (
        <p role="status" className="mt-4 flex items-center gap-2 text-sm text-green-600">
          <CheckCircle2 className="h-4 w-4" />
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 flex items-center gap-2 text-sm text-rose-600">
          <AlertCircle className="h-4 w-4" />
          {error}
        </p>
      )}
    </section>
  );
}
