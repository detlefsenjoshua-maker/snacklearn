"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  File as FileTypeIcon,
  FileText,
  Image as ImageIcon,
  Loader2,
  X,
} from "lucide-react";
import {
  getDocument,
  getDocumentText,
} from "@/lib/documents/document-storage";
import type { Subject, UploadedFile } from "@/lib/types";

const TEXT_VIEW_CHARACTERS = 50_000;

interface UploadedFileItemProps {
  file: UploadedFile;
  profileId: string;
  subject?: Subject;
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

export function UploadedFileItem({ file, profileId, subject, onRemove }: UploadedFileItemProps) {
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

  const displayedText = fullText ?? file.extractedText ?? "";

  return (
    <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center gap-3">
        <FileIcon type={file.type} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{file.name}</p>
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
          onClick={() => void onRemove(file.id)}
          className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-rose-600 dark:hover:bg-zinc-800"
          aria-label="Datei entfernen"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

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
    </div>
  );
}
