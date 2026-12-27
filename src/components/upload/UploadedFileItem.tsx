"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  File as FileTypeIcon,
  FileText,
  Image as ImageIcon,
  Loader2,
  Pencil,
  X,
} from "lucide-react";
import {
  getDocument,
  getDocumentText,
} from "@/lib/documents/document-storage";
import type { Subject, UploadedFile } from "@/lib/types";
import { useAppStore } from "@/lib/store";

const TEXT_VIEW_CHARACTERS = 50_000;

interface UploadedFileItemProps {
  file: UploadedFile;
  profileId: string;
  subject?: Subject;
  duplicate?: boolean;
  onRemove: (id: string) => Promise<void>;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileIcon({ type }: { type: string }) {
  if (type.includes("pdf")) return <FileText className="h-5 w-5 text-rose-500" />;
  if (type.includes("image")) return <ImageIcon className="h-5 w-5 text-blue-500" />;
  return <FileTypeIcon className="h-5 w-5 text-amber-500" />;
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Der Dokumentenspeicher konnte nicht gelesen werden.";
}

function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function UploadedFileItem({ file, profileId, subject, duplicate = false, onRemove }: UploadedFileItemProps) {
  const { subjects, updateFile } = useAppStore();
  const [editing, setEditing] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [textOpen, setTextOpen] = useState(false);
  const [fullText, setFullText] = useState<string | null>(null);
  const [textLoading, setTextLoading] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  const toggleText = async () => {
    if (textOpen) {
      setTextOpen(false);
      return;
    }

    setTextOpen(true);
    setStorageError(null);
    if (file.textStorage !== "indexeddb" && file.textStorage !== "memory") {
      setFullText(file.extractedText ?? null);
      return;
    }

    setTextLoading(true);
    try {
      const text = await getDocumentText(file.id, profileId);
      if (text === null) {
        throw new Error("Der Volltext wurde nicht gefunden. Bitte lade die Datei erneut hoch.");
      }
      setFullText(text);
    } catch (error) {
      setStorageError(errorMessage(error));
    } finally {
      setTextLoading(false);
    }
  };

  const downloadOriginal = async () => {
    setStorageError(null);
    try {
      const stored = await getDocument(file.id, profileId);
      if (!stored) {
        throw new Error("Die Originaldatei wurde nicht gefunden. Bitte lade sie erneut hoch.");
      }
      downloadBlob(stored.file, file.name);
    } catch (error) {
      setStorageError(errorMessage(error));
    }
  };

  const handleEditSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setEditError(null);
    try {
      updateFile(file.id, {
        name: String(data.get("name") ?? ""),
        subjectId: String(data.get("subjectId") ?? "") || undefined,
      });
      setEditing(false);
    } catch (error) {
      setEditError(error instanceof Error ? error.message : "Die Datei konnte nicht aktualisiert werden.");
    }
  };

  const displayedText = fullText ?? file.extractedText ?? "";

  return (
    <article className="rounded-xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center gap-3">
        <FileIcon type={file.type} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-medium">{file.name}</p>
            {duplicate && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                <Copy className="h-3 w-3" /> Mögliches Duplikat
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-500">
            {formatSize(file.size)}
            {subject ? ` · ${subject.shortName}` : ""}
            {file.pageCount ? ` · ${file.pageCount} Seiten` : ""}
          </p>
        </div>
        {file.status === "processing" && (
          <span className="flex items-center gap-1 text-xs text-amber-600">
            <Loader2 className="h-4 w-4 animate-spin" />
            Verarbeite…
          </span>
        )}
        {file.status === "ready" && (
          <span className="flex items-center gap-1 text-xs text-green-600">
            <CheckCircle2 className="h-4 w-4" />
            Text bereit
          </span>
        )}
        {file.status === "error" && (
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-500" />
        )}
        <button
          type="button"
          onClick={() => {
            setEditing((current) => !current);
            setEditError(null);
          }}
          className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-amber-600 dark:hover:bg-zinc-800"
          aria-label={`Datei „${file.name}“ bearbeiten`}
          aria-expanded={editing}
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          onClick={() => void onRemove(file.id)}
          className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-rose-600 dark:hover:bg-zinc-800"
          aria-label="Datei entfernen"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {editing && (
        <form onSubmit={handleEditSubmit} className="mt-3 space-y-3 rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800/50">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-zinc-500">
              Dateiname
              <input
                name="name"
                defaultValue={file.name}
                maxLength={255}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
                required
              />
            </label>
            <label className="block text-xs font-medium text-zinc-500">
              Fach
              <select
                name="subjectId"
                defaultValue={file.subjectId ?? ""}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              >
                <option value="">Kein Fach</option>
                {subjects.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </label>
          </div>
          <p className="text-xs text-zinc-500">Originalbytes und Volltext bleiben unverändert. Die Dateiendung muss erhalten bleiben.</p>
          {editError && <p role="alert" className="text-xs text-rose-600">{editError}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="rounded-lg bg-amber-400 px-3 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-500">
              Datei speichern
            </button>
            <button type="button" onClick={() => setEditing(false)} className="rounded-lg border border-zinc-300 px-3 py-2 text-xs dark:border-zinc-700">
              Abbrechen
            </button>
          </div>
        </form>
      )}

      {file.errorMessage && (
        <p role="alert" className="mt-2 text-xs text-rose-600">
          {file.errorMessage}
        </p>
      )}

      {file.extractedText && (
        <div className="mt-3 rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800/50">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void toggleText()}
              aria-expanded={textOpen}
              className="text-xs font-medium text-zinc-600 underline underline-offset-2 dark:text-zinc-300"
            >
              {textOpen ? "Text schließen" : "Text anzeigen"}
            </button>
            {file.originalFileAvailable && (
              <button
                type="button"
                onClick={() => void downloadOriginal()}
                className="flex items-center gap-1 text-xs font-medium text-zinc-600 underline underline-offset-2 dark:text-zinc-300"
              >
                <Download className="h-3 w-3" /> Original
              </button>
            )}
            {fullText !== null && (
              <button
                type="button"
                onClick={() =>
                  downloadBlob(
                    new Blob([fullText], { type: "text/plain;charset=utf-8" }),
                    `${file.name}.txt`
                  )
                }
                className="flex items-center gap-1 text-xs font-medium text-zinc-600 underline underline-offset-2 dark:text-zinc-300"
              >
                <Download className="h-3 w-3" />
                {file.textStorage === "indexeddb" || file.textStorage === "memory"
                  ? "Volltext als TXT"
                  : "Text als TXT"}
              </button>
            )}
          </div>

          {file.textStorage === "memory" && (
            <p role="alert" className="mt-2 text-xs text-amber-600">
              IndexedDB ist nicht verfügbar. Datei und Volltext bleiben nur für diese Browsersitzung im Arbeitsspeicher.
            </p>
          )}
          {storageError && (
            <p role="alert" className="mt-2 text-xs text-rose-600">
              {storageError}
            </p>
          )}

          {textOpen && (
            <div className="mt-2">
              {file.textTruncated &&
                (file.textStorage === "indexeddb" || file.textStorage === "memory" ? (
                  <p className="mb-2 text-xs text-amber-600">
                    In den Metadaten liegt nur eine gekürzte Vorschau. Der vollständige Text wird aus dem Dokumentenspeicher geladen.
                  </p>
                ) : (
                  <p className="mb-2 text-xs text-amber-600">
                    Nur die vorhandene gekürzte Textfassung ist verfügbar. Für den Volltext lade die Datei bitte erneut hoch.
                  </p>
                ))}
              {textLoading ? (
                <p className="flex items-center gap-2 text-xs text-zinc-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Volltext wird geladen…
                </p>
              ) : (
                displayedText && (
                  <pre className="max-h-64 overflow-auto whitespace-pre-wrap text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                    {displayedText.slice(0, TEXT_VIEW_CHARACTERS)}
                    {displayedText.length > TEXT_VIEW_CHARACTERS ? "\n…" : ""}
                  </pre>
                )
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
