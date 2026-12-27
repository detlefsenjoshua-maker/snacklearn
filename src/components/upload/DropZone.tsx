"use client";

import { useCallback, useState } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { UploadCloud } from "lucide-react";
import {
  DOCUMENT_PREVIEW_CHARACTERS,
  deleteDocument,
  getDocument,
  hasDocumentReference,
  saveDocument,
} from "@/lib/documents/document-storage";
import { processDocumentFile } from "@/lib/documents/process";
import {
  getDocumentKind,
  MAX_FILE_BYTES,
  validateDocumentFile,
} from "@/lib/documents/validation";
import { useAppStore } from "@/lib/store";
import type { DocumentKind } from "@/lib/types";
import { UploadedFileItem } from "./UploadedFileItem";

const ACCEPTED_TYPES = {
  "application/pdf": [".pdf"],
  "image/*": [".png", ".jpg", ".jpeg", ".webp"],
  "application/vnd.ms-powerpoint": [".ppt"],
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "text/plain": [".txt"],
  "text/markdown": [".md"],
};

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Die Datei konnte nicht verarbeitet werden.";
}

export function DropZone() {
  const { subjects, files, activeProfileId, syncConflict, profileMutationPending, addFile, updateFileResult, removeFile } = useAppStore();
  const [subjectId, setSubjectId] = useState("");
  const [removeError, setRemoveError] = useState<string | null>(null);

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
        const profileId = activeProfileId;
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
        if (!id) continue;

        void processDocumentFile(file, kind)
          .then(async (result) => {
            const current = useAppStore.getState();
            if (
              current.syncConflict ||
              current.profileMutationPending ||
              current.activeProfileId !== profileId ||
              !current.files.some((item) => item.id === id)
            ) {
              return;
            }
            const textStorage = await saveDocument(id, file, result.extractedText, profileId);
            const afterSave = useAppStore.getState();
            if (
              afterSave.syncConflict ||
              afterSave.profileMutationPending ||
              afterSave.activeProfileId !== profileId ||
              !afterSave.files.some((item) => item.id === id)
            ) {
              const referencedByIncoming = afterSave.syncConflict
                ? hasDocumentReference(afterSave.syncConflict.state, id, profileId)
                : false;
              if (!referencedByIncoming) await deleteDocument(id, profileId);
              return;
            }
            updateFileResult(id, {
              status: "ready",
              extractedText: result.extractedText.slice(0, DOCUMENT_PREVIEW_CHARACTERS),
              pageCount: result.pageCount,
              textTruncated: result.extractedText.length > DOCUMENT_PREVIEW_CHARACTERS,
              textStorage,
              originalFileAvailable: true,
            });
          })
          .catch((error: unknown) => {
            const current = useAppStore.getState();
            if (
              current.activeProfileId === profileId &&
              current.files.some((item) => item.id === id)
            ) {
              updateFileResult(id, { status: "error", errorMessage: errorMessage(error) });
            }
          });
      }
    },
    [activeProfileId, addFile, subjectId, updateFileResult]
  );

  const handleRemove = useCallback(
    async (id: string) => {
      setRemoveError(null);
      const current = useAppStore.getState();
      if (current.syncConflict || current.profileMutationPending) return;
      try {
        const stored = await getDocument(id, activeProfileId);
        await deleteDocument(id, activeProfileId);
        const afterDelete = useAppStore.getState();
        if (afterDelete.syncConflict || afterDelete.profileMutationPending) {
          if (stored) {
            await saveDocument(id, stored.file, stored.text, activeProfileId, stored.updatedAt);
          }
          return;
        }
        removeFile(id);
      } catch (error) {
        setRemoveError(errorMessage(error));
      }
    },
    [activeProfileId, removeFile]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_TYPES,
    maxSize: MAX_FILE_BYTES,
    disabled: Boolean(syncConflict) || profileMutationPending,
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
              oder klicken zum Auswählen – PDF, TXT, MD, PPT, PPTX, DOCX, PNG, JPG; maximal 15 MB
            </p>
            <p className="mt-2 text-xs text-zinc-400">
              Verarbeitung und Dokumentenablage erfolgen lokal. Es findet keine KI-Generierung statt.
            </p>
          </>
        )}
      </div>

      {removeError && (
        <p role="alert" className="text-sm text-rose-600">
          Datei konnte nicht entfernt werden: {removeError}
        </p>
      )}

      {files.length > 0 && (
        <div>
          <h3 className="mb-3 text-sm font-semibold text-zinc-500">
            Hochgeladene Dateien
          </h3>
          <div className="space-y-2">
            {files.map((file) => (
              <UploadedFileItem
                key={file.id}
                file={file}
                profileId={activeProfileId}
                subject={subjects.find((item) => item.id === file.subjectId)}
                onRemove={handleRemove}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
