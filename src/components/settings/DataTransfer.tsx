"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { AlertCircle, CheckCircle2, Download, Upload } from "lucide-react";
import { downloadAppState, readAppStateFile } from "@/lib/persistence";
import { useAppStore } from "@/lib/store";

export function DataTransfer() {
  const inputRef = useRef<HTMLInputElement>(null);
  const replaceState = useAppStore((state) => state.replaceState);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const handleExport = () => {
    try {
      downloadAppState(useAppStore.getState());
      setError(null);
      setMessage("Der Datenstand wurde als JSON-Datei exportiert.");
    } catch {
      setMessage(null);
      setError("Der Export konnte nicht erstellt werden.");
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
      const importedState = await readAppStateFile(file);
      const confirmed = window.confirm(
        "Dadurch wird der aktuelle lokale Datenstand durch die importierte Datei ersetzt. Fortfahren?"
      );
      if (confirmed) {
        replaceState(importedState);
        setMessage("Der Datenstand wurde erfolgreich importiert.");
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
        Exportiere deinen aktuellen lokalen Stand, bevor wir die Daten auf ein
        Benutzerkonto und eine produktive Datenbank umstellen. Der Import
        prüft Version und Struktur der Datei, bevor etwas ersetzt wird.
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-500"
        >
          <Download className="h-4 w-4" />
          Daten exportieren
        </button>
        <button
          type="button"
          disabled={importing}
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
          onChange={handleImport}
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
