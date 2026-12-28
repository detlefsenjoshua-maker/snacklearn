"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  getUploadRejectionReason,
  isRejectedUploadMetadata,
  MAX_FILE_BYTES,
  validateUploadFiles,
} from "@/lib/documents/validation";
import { useAppStore } from "@/lib/store";
import { findLearningDuplicates, matchesLearningSearch } from "@/lib/learning-management";
import { UploadedFileItem } from "./UploadedFileItem";

const ACCEPTED_TYPES = {
  "application/pdf": [".pdf"],
  "image/*": [".png", ".jpg", ".jpeg", ".webp"],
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
  const [uploadRejections, setUploadRejections] = useState<string[]>([]);
  const [fileQuery, setFileQuery] = useState("");
  const [fileSubjectFilter, setFileSubjectFilter] = useState("");
  const [duplicatesOnly, setDuplicatesOnly] = useState(false);
  const visibleFiles = files.filter((file) => !isRejectedUploadMetadata(file));
  const duplicates = useMemo(
    () => findLearningDuplicates({
      units: [],
      questions: [],
      reviewCards: [],
      files: files.filter((file) => !isRejectedUploadMetadata(file)),
    }),
    [files]
  );
  const filteredFiles = visibleFiles.filter((file) => {
    const subjectMatches = !fileSubjectFilter ||
      (fileSubjectFilter === "unassigned" ? !file.subjectId : file.subjectId === fileSubjectFilter);
    const subjectName = subjects.find((subject) => subject.id === file.subjectId)?.name ?? "";
    return subjectMatches &&
      (!duplicatesOnly || duplicates.files.has(file.id)) &&
      matchesLearningSearch(`${file.name} ${file.type} ${subjectName}`, fileQuery);
  });
  const resetFileFilters = () => {
    setFileQuery("");
    setFileSubjectFilter("");
    setDuplicatesOnly(false);
  };

  useEffect(() => {
    const current = useAppStore.getState();
    if (current.syncConflict || current.profileMutationPending) return;
    for (const file of current.files.filter(isRejectedUploadMetadata)) {
      current.removeFile(file.id);
    }
  }, [files, removeFile]);

  const onDrop = useCallback(
    (acceptedFiles: File[], rejections: FileRejection[]) => {
      setUploadRejections([]);
      const rejectionMessages = rejections.map((rejection) =>
        `${rejection.file.name}: ${rejection.errors
          .map((error) => getUploadRejectionReason(error.code))
          .join(" ")}`
      );
      const validation = validateUploadFiles(acceptedFiles);
      for (const rejection of validation.rejected) {
        rejectionMessages.push(`${rejection.file.name}: ${rejection.reason}`);
      }
      if (rejectionMessages.length > 0) setUploadRejections(rejectionMessages);

      for (const { file, kind } of validation.accepted) {
        const profileId = activeProfileId;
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
              oder klicken zum Auswählen – PDF, PPTX, DOCX, TXT, MD, PNG, JPG, JPEG, WEBP; maximal 15 MB
            </p>
            <p className="mt-2 text-xs text-zinc-400">
              Verarbeitung und Dokumentenablage erfolgen lokal. Es findet keine KI-Generierung statt.
            </p>
          </>
        )}
      </div>

      {uploadRejections.length > 0 && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
          <p className="font-medium">Upload verweigert</p>
          <p className="mt-1">Diese Dateien wurden nicht angenommen und nicht gespeichert:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {uploadRejections.map((rejection) => <li key={rejection}>{rejection}</li>)}
          </ul>
        </div>
      )}

      {removeError && (
        <p role="alert" className="text-sm text-rose-600">
          Datei konnte nicht entfernt werden: {removeError}
        </p>
      )}

      {visibleFiles.length > 0 && (
        <section aria-labelledby="uploaded-files-title" className="space-y-3">
          <h3 id="uploaded-files-title" className="text-sm font-semibold text-zinc-500">
            Hochgeladene Dateien
          </h3>
          <div className="grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-medium text-zinc-500">
              Dateien durchsuchen
              <input
                id="file-search"
                type="search"
                value={fileQuery}
                onChange={(event) => setFileQuery(event.target.value)}
                placeholder="Dateiname oder Typ …"
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              />
            </label>
            <label className="block text-xs font-medium text-zinc-500">
              Fachfilter
              <select
                id="file-subject-filter"
                value={fileSubjectFilter}
                onChange={(event) => setFileSubjectFilter(event.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              >
                <option value="">Alle Dateien</option>
                <option value="unassigned">Ohne Fach</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>{subject.name}</option>
                ))}
              </select>
            </label>
            <label className="flex items-end gap-2 pb-2 text-sm text-zinc-600 dark:text-zinc-300">
              <input
                id="file-duplicates"
                type="checkbox"
                checked={duplicatesOnly}
                onChange={(event) => setDuplicatesOnly(event.target.checked)}
                className="h-4 w-4 rounded border-zinc-300"
              />
              Nur Duplikate ({duplicates.files.size})
            </label>
          </div>
          <div className="flex items-center justify-between gap-3 text-xs text-zinc-500">
            <span aria-live="polite">{filteredFiles.length} von {visibleFiles.length} Dateien</span>
            {(fileQuery || fileSubjectFilter || duplicatesOnly) && (
              <button type="button" onClick={resetFileFilters} className="font-medium text-amber-700 underline underline-offset-2 dark:text-amber-400">
                Dateifilter zurücksetzen
              </button>
            )}
          </div>
          {filteredFiles.length === 0 ? (
            <p className="rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
              Keine Dateien entsprechen dieser Auswahl.
            </p>
          ) : (
            <div className="space-y-2">
              {filteredFiles.map((file) => (
                <UploadedFileItem
                  key={file.id}
                  file={file}
                  profileId={activeProfileId}
                  subject={subjects.find((item) => item.id === file.subjectId)}
                  duplicate={duplicates.files.has(file.id)}
                  onRemove={handleRemove}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
