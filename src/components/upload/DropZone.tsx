"use client";

import { useCallback, useState } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import {
  AlertCircle,
  CheckCircle2,
  File as FileTypeIcon,
  FileText,
  Image as ImageIcon,
  Loader2,
  UploadCloud,
  X,
} from "lucide-react";
import { processDocumentFile } from "@/lib/documents/process";
import {
  getDocumentKind,
  MAX_FILE_BYTES,
  validateDocumentFile,
} from "@/lib/documents/validation";
import { useAppStore } from "@/lib/store";
import type { DocumentKind } from "@/lib/types";

const ACCEPTED_TYPES = {
  "application/pdf": [".pdf"],
  "image/*": [".png", ".jpg", ".jpeg", ".webp"],
  "application/vnd.ms-powerpoint": [".ppt"],
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
  "text/plain": [".txt"],
  "text/markdown": [".md"],
};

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
    : "Die Datei konnte nicht verarbeitet werden.";
}

export function DropZone() {
  const { subjects, files, addFile, updateFileResult, removeFile } = useAppStore();
  const [subjectId, setSubjectId] = useState("");

  const onDrop = useCallback(
    (acceptedFiles: File[], rejections: FileRejection[]) => {
      for (const rejection of rejections) {
        const kind = getDocumentKind(rejection.file);
        addFile({
          name: rejection.file.name,
          type: rejection.file.type || "application/octet-stream",
          size: rejection.file.size,
          subjectId: subjectId || undefined,
          status: "error",
          kind: kind ?? undefined,
          errorMessage: rejection.errors
            .map((error) => {
              if (error.code === "file-too-large") return "Die Datei ist größer als 15 MB.";
              if (error.code === "file-invalid-type") return "Dieses Dateiformat wird nicht unterstützt.";
              return "Die Datei konnte nicht angenommen werden.";
            })
            .join(" "),
        });
      }

      for (const file of acceptedFiles) {
        let kind: DocumentKind;
        try {
          kind = validateDocumentFile(file);
        } catch (error) {
          addFile({
            name: file.name,
            type: file.type || "application/octet-stream",
            size: file.size,
            subjectId: subjectId || undefined,
            status: "error",
            kind: getDocumentKind(file) ?? undefined,
            errorMessage: errorMessage(error),
          });
          continue;
        }

        const id = addFile({
          name: file.name,
          type: file.type || "application/octet-stream",
          size: file.size,
          subjectId: subjectId || undefined,
          status: "processing",
          kind,
        });

        void processDocumentFile(file, kind)
          .then((result) => {
            updateFileResult(id, { status: "ready", ...result });
          })
          .catch((error: unknown) => {
            updateFileResult(id, { status: "error", errorMessage: errorMessage(error) });
          });
      }
    },
    [addFile, subjectId, updateFileResult]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_TYPES,
    maxSize: MAX_FILE_BYTES,
  });

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="subject-select" className="mb-1 block text-sm font-medium">
          Fach zuordnen (optional)
        </label>
        <select
          id="subject-select"
          value={subjectId}
          onChange={(event) => setSubjectId(event.target.value)}
          className="w-full max-w-xs rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
        >
          <option value="">Kein Fach</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>
      </div>

      <div
        {...getRootProps()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-12 text-center transition-colors ${
          isDragActive
            ? "border-amber-400 bg-amber-50 dark:bg-amber-950/20"
            : "border-zinc-300 bg-white hover:border-amber-400 dark:border-zinc-700 dark:bg-zinc-900"
        }`}
      >
        <input {...getInputProps()} />
        <UploadCloud
          className={`mb-4 h-12 w-12 ${isDragActive ? "text-amber-500" : "text-zinc-400"}`}
        />
        {isDragActive ? (
          <p className="font-medium text-amber-600">Dateien hier loslassen …</p>
        ) : (
          <>
            <p className="font-medium">VL- und Übungsfolien hierher ziehen</p>
            <p className="mt-1 text-sm text-zinc-500">
              oder klicken zum Auswählen – PDF, TXT, MD, PPT, PPTX, PNG, JPG; maximal 15 MB
            </p>
            <p className="mt-2 text-xs text-zinc-400">
              PDF, Text, PPTX und Bilder werden lokal verarbeitet. Die KI-Generierung folgt später.
            </p>
          </>
        )}
      </div>

      {files.length > 0 && (
        <div>
          <h3 className="mb-3 text-sm font-semibold text-zinc-500">
            Hochgeladene Dateien
          </h3>
          <div className="space-y-2">
            {files.map((file) => {
              const subject = subjects.find((item) => item.id === file.subjectId);
              return (
                <div
                  key={file.id}
                  className="rounded-xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900"
                >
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
                      onClick={() => removeFile(file.id)}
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
                    <details className="mt-3 rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800/50">
                      <summary className="cursor-pointer text-xs font-medium text-zinc-600 dark:text-zinc-300">
                        Extrahierten Text anzeigen
                      </summary>
                      {file.textTruncated && (
                        <p className="mt-2 text-xs text-amber-600">
                          Der gespeicherte Text wurde aus Speichergründen gekürzt.
                        </p>
                      )}
                      <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                        {file.extractedText.slice(0, 5000)}
                        {file.extractedText.length > 5000 ? "\n…" : ""}
                      </pre>
                    </details>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
