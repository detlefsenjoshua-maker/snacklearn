"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { useAppStore } from "@/lib/store";
import { UploadCloud, FileText, Image as ImageIcon, File, X, CheckCircle2, Loader2 } from "lucide-react";

const ACCEPTED_TYPES = {
  "application/pdf": [".pdf"],
  "image/*": [".png", ".jpg", ".jpeg", ".webp"],
  "application/vnd.ms-powerpoint": [".ppt"],
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileIcon({ type }: { type: string }) {
  if (type.includes("pdf")) return <FileText className="h-5 w-5 text-rose-500" />;
  if (type.includes("image")) return <ImageIcon className="h-5 w-5 text-blue-500" />;
  return <File className="h-5 w-5 text-amber-500" />;
}

export function DropZone() {
  const { subjects, files, addFile, updateFileStatus, removeFile } = useAppStore();
  const [subjectId, setSubjectId] = useState<string>("");

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      for (const file of acceptedFiles) {
        addFile({
          name: file.name,
          type: file.type || "application/octet-stream",
          size: file.size,
          subjectId: subjectId || undefined,
          status: "processing",
        });
        // Simulate processing – in production this would upload to a server
        // and trigger AI-based content extraction.
        const filesSnapshot = useAppStore.getState().files;
        const added = filesSnapshot[filesSnapshot.length - 1];
        setTimeout(() => {
          updateFileStatus(added.id, "ready");
        }, 1500);
      }
    },
    [addFile, updateFileStatus, subjectId]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_TYPES,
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
          onChange={(e) => setSubjectId(e.target.value)}
          className="w-full max-w-xs rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
        >
          <option value="">Kein Fach</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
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
            <p className="font-medium">
              VL- und Übungsfolien hierher ziehen
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              oder klicken zum Auswählen – PDF, PPT, PPTX, PNG, JPG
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
              const subject = subjects.find((s) => s.id === file.subjectId);
              return (
                <div
                  key={file.id}
                  className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <FileIcon type={file.type} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{file.name}</p>
                    <p className="text-xs text-zinc-500">
                      {formatSize(file.size)}
                      {subject ? ` · ${subject.shortName}` : ""}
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
                      Bereit
                    </span>
                  )}
                  <button
                    onClick={() => removeFile(file.id)}
                    className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-rose-600 dark:hover:bg-zinc-800"
                    aria-label="Datei entfernen"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
