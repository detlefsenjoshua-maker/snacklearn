"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import {
  parseAiConfig,
  parseAiUsage,
  type AIGenerationConfig,
  type AIUsage,
} from "@/lib/ai-generation";
import {
  parseCourseGenerationRequest,
  parseGeneratedCourseDraft,
  type CourseGenerationRequest,
  type GeneratedCourseDraft,
} from "@/lib/course-generation";
import type { UnitDuration } from "@/lib/types";
import { getDocument } from "@/lib/documents/document-storage";
import { useAppStore } from "@/lib/store";
import { CourseDraftEditor } from "@/components/faecher/CourseDraftEditor";

interface PendingGeneration {
  request: CourseGenerationRequest;
  characters: number;
}

interface GenerationResult {
  providerId: string;
  isLive: boolean;
  usage: AIUsage;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function CourseGenerator() {
  const {
    subjects,
    files,
    activeProfileId,
    syncConflict,
    profileMutationPending,
    addGeneratedCourse,
  } = useAppStore();
  const [config, setConfig] = useState<AIGenerationConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState("");
  const [topic, setTopic] = useState("");
  const [duration, setDuration] = useState<UnitDuration>(5);
  const [selectedFileIds, setSelectedFileIds] = useState<string[]>([]);
  const [pending, setPending] = useState<PendingGeneration | null>(null);
  const [draft, setDraft] = useState<GeneratedCourseDraft | null>(null);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadConfig = async () => {
      try {
        const response = await fetch("/api/ai/course", { cache: "no-store" });
        const payload: unknown = await response.json();
        if (!response.ok) {
          throw new Error(isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : "Die KI-Konfiguration konnte nicht geladen werden.");
        }
        const parsed = parseAiConfig(payload);
        if (active) setConfig(parsed);
      } catch (reason) {
        if (active) {
          setConfigError(reason instanceof Error ? reason.message : "Die KI-Konfiguration konnte nicht geladen werden.");
        }
      }
    };
    void loadConfig();
    return () => { active = false; };
  }, []);

  const processing = Boolean(
    syncConflict ||
    profileMutationPending ||
    files.some((file) => file.status === "processing")
  );
  const busy = preparing || generating || saving;
  const disabled = processing || busy || !config?.configured;
  const availableFiles = files.filter((file) =>
    file.subjectId === subjectId && file.status === "ready"
  );

  const clearOutput = () => {
    setPending(null);
    setDraft(null);
    setResult(null);
    setMessage(null);
    setError(null);
  };

  const prepareSources = async () => {
    setMessage(null);
    setError(null);
    setPending(null);
    setDraft(null);
    setResult(null);
    if (!subjectId || !topic.trim() || selectedFileIds.length === 0) {
      setError("Bitte wähle Fach, Thema und mindestens ein Dokument.");
      return;
    }
    setPreparing(true);
    try {
      const selectedFiles = files.filter((file) => selectedFileIds.includes(file.id));
      const sourceDocuments = await Promise.all(selectedFiles.map(async (file) => {
        const stored = await getDocument(file.id, activeProfileId);
        if (!stored?.text.trim()) {
          throw new Error(`Für „${file.name}“ fehlt der vollständige Text. Verarbeite die Datei erneut oder wähle ein anderes Dokument.`);
        }
        return { id: file.id, name: file.name, text: stored.text };
      }));
      const request = parseCourseGenerationRequest({
        subjectId,
        topic,
        duration,
        sourceDocuments,
      });
      const characters = request.sourceDocuments.reduce((sum, document) => sum + document.text.length, 0);
      setPending({ request, characters });
    } catch (reason) {
      setPending(null);
      setError(reason instanceof Error ? reason.message : "Die Dokumente konnten nicht geprüft werden.");
    } finally {
      setPreparing(false);
    }
  };

  const generateDraft = async () => {
    if (!pending || !config) return;
    const count = pending.request.sourceDocuments.length;
    const confirmation = config.isLive
      ? `${count} extrahierte Volltexte mit insgesamt ${pending.characters} Zeichen und das Thema werden zur Kurserstellung an Mistral übertragen. Originaldateien bleiben auf diesem Mac. Es können API-Kosten anfallen; die konfigurierten Limits gelten. Fortfahren?`
      : `Demo-Modus: ${count} synthetische oder lokale Texte mit insgesamt ${pending.characters} Zeichen werden nur an die lokale Demo-Route übergeben. Es findet keine echte Mistral-Generierung und keine externe API-Abrechnung statt. Fortfahren?`;
    if (!window.confirm(confirmation)) return;
    setGenerating(true);
    setMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/ai/course", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          request: pending.request,
          privacyAccepted: true,
          costAccepted: true,
        }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        throw new Error(isRecord(payload) && typeof payload.error === "string"
          ? payload.error
          : `Die Generierung ist mit HTTP ${response.status} fehlgeschlagen.`);
      }
      if (!isRecord(payload) || typeof payload.providerId !== "string" || typeof payload.isLive !== "boolean") {
        throw new Error("Die Generierung hat ein ungültiges Antwortformat gesendet.");
      }
      const nextDraft = parseGeneratedCourseDraft(payload.draft);
      const usage = parseAiUsage(payload.usage);
      setDraft(nextDraft);
      setResult({ providerId: payload.providerId, isLive: payload.isLive, usage });
      setPending(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Der Entwurf konnte nicht erstellt werden.");
    } finally {
      setGenerating(false);
    }
  };

  const saveDraft = () => {
    if (!draft || !result) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const validated = parseGeneratedCourseDraft(draft);
      addGeneratedCourse(subjectId, duration, validated);
      setMessage(`Entwurf gespeichert: ${validated.units.length} Einheiten, ${validated.questions.length} Quizfragen und ${validated.reviewCards.length} Wiederholungskarten.`);
      setDraft(null);
      setResult(null);
      setPending(null);
      setSelectedFileIds([]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Der Entwurf konnte nicht gespeichert werden.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="ai-course-title" className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h2 id="ai-course-title" className="text-lg font-semibold">Optionaler KI-Kursentwurf</h2>
      <p className="mt-2 text-sm leading-relaxed text-zinc-500">
        Erstelle einen Entwurf aus Dokumenten desselben Fachs. Volltexte werden erst nach deiner ausdrücklichen
        Bestätigung übertragen; Originaldateien bleiben lokal. Gespeichert wird erst nach deiner Prüfung.
        Ohne KI bleibt die <Link href="/lernen" className="underline">manuelle Lernverwaltung</Link> vollständig nutzbar.
      </p>

      {!config && !configError && <p className="mt-4 text-sm text-zinc-500">KI-Konfiguration wird geladen …</p>}
      {config && !config.configured && (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
          Mistral ist auf diesem Gerät noch nicht eingerichtet. Die manuelle Kurserstellung bleibt verfügbar.
        </p>
      )}
      {config?.configured && (
        <div className="mt-4 rounded-lg bg-zinc-50 p-3 text-xs leading-relaxed text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
          <p>{config.isLive ? "Mistral ist für diesen lokalen Start konfiguriert." : "Demo-Modus: keine echte KI und keine externe API-Abrechnung."}</p>
          <p>Limits: {config.maxSourceDocuments} Dokumente, {config.maxTotalSourceCharacters} Quellzeichen, {config.maxOutputTokens} Ausgabe-Token und {config.maxRequestsPerDay} Anfragen pro 24 Stunden.</p>
          {config.maxUsdPerRequest !== null && <p>Kostenlimit pro Anfrage: {config.maxUsdPerRequest} USD.</p>}
        </div>
      )}
      {configError && <p role="alert" className="mt-4 text-sm text-rose-600">{configError}</p>}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="ai-course-subject" className="mb-1 block text-sm font-medium">Fach</label>
          <select id="ai-course-subject" value={subjectId} disabled={disabled} onChange={(event) => { setSubjectId(event.target.value); setSelectedFileIds([]); clearOutput(); }} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800">
            <option value="">Fach auswählen …</option>
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="ai-course-duration" className="mb-1 block text-sm font-medium">Dauer pro Einheit</label>
          <select id="ai-course-duration" value={duration} disabled={disabled} onChange={(event) => { setDuration(Number(event.target.value) as UnitDuration); clearOutput(); }} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800">
            <option value={5}>5 Minuten</option>
            <option value={10}>10 Minuten</option>
          </select>
        </div>
      </div>
      <div className="mt-4">
        <label htmlFor="ai-course-topic" className="mb-1 block text-sm font-medium">Kursthema</label>
        <input id="ai-course-topic" value={topic} disabled={disabled} onChange={(event) => { setTopic(event.target.value); clearOutput(); }} placeholder="z. B. Grundlagen des Themas" className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800" />
      </div>

      <fieldset className="mt-4" disabled={disabled}>
        <legend className="text-sm font-medium">Quelldokumente des Fachs</legend>
        <p className="mt-1 text-xs text-zinc-500">Wähle höchstens {config?.maxSourceDocuments ?? 21} Dateien. Der vollständige Text wird erst beim Prüfen geladen.</p>
        <div className="mt-3 max-h-64 space-y-2 overflow-y-auto rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
          {availableFiles.length === 0 && <p className="text-sm text-zinc-500">Weise diesem Fach zuerst Dokumente unter Upload zu.</p>}
          {availableFiles.map((file, index) => (
            <label key={file.id} htmlFor={`ai-file-${index}`} className="flex items-start gap-2 text-sm">
              <input id={`ai-file-${index}`} type="checkbox" checked={selectedFileIds.includes(file.id)} onChange={(event) => {
                const maximum = config?.maxSourceDocuments ?? 21;
                if (event.target.checked && selectedFileIds.length >= maximum) {
                  setError(`Es sind höchstens ${maximum} Dokumente pro Entwurf erlaubt.`);
                  return;
                }
                setSelectedFileIds((current) => event.target.checked ? [...current, file.id] : current.filter((id) => id !== file.id));
                clearOutput();
              }} className="mt-1" />
              <span>{file.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <button type="button" disabled={disabled || selectedFileIds.length === 0} onClick={() => void prepareSources()} className="mt-4 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800">
        {preparing ? "Dokumente werden geprüft …" : "Dokumente für Entwurf prüfen"}
      </button>

      {pending && (
        <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950">
          <p className="text-sm font-medium">{pending.request.sourceDocuments.length} Dokumente mit {pending.characters} Zeichen vollständig geladen.</p>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">Nach der nächsten Bestätigung werden nur die extrahierten Texte und das Thema übertragen, keine Originaldateien.</p>
          <button type="button" disabled={generating || preparing || processing} onClick={() => void generateDraft()} className="mt-3 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-500 disabled:opacity-50">
            {generating ? "Entwurf wird erstellt …" : "Entwurf erstellen"}
          </button>
        </div>
      )}

      {message && <p role="status" className="mt-4 flex items-start gap-2 text-sm text-green-600"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /><span>{message}</span></p>}
      {error && <p role="alert" className="mt-4 flex items-start gap-2 text-sm text-rose-600"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{error}</span></p>}

      {draft && result && (
        <CourseDraftEditor
          draft={draft}
          providerId={result.providerId}
          isLive={result.isLive}
          usage={result.usage}
          saving={saving || processing}
          onChange={setDraft}
          onSave={saveDraft}
          onCancel={() => { setDraft(null); setResult(null); setMessage("Entwurf verworfen. Es wurde nichts gespeichert."); setError(null); }}
        />
      )}
    </section>
  );
}
