"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, Square, Volume2 } from "lucide-react";
import {
  chunkNarrationText,
  getNarrationText,
  selectGermanVoice,
} from "@/lib/learning-media";
import type { LearningUnit } from "@/lib/types";

type NarrationStatus = "idle" | "speaking" | "paused";
type SupportStatus = "unknown" | "supported" | "unsupported";

export function NarrationControl({ unit }: { unit: LearningUnit }) {
  const { title, description, content } = unit;
  const chunks = useMemo(
    () => chunkNarrationText(getNarrationText({ title, description, content })),
    [title, description, content]
  );
  const [status, setStatus] = useState<NarrationStatus>("idle");
  const [support, setSupport] = useState<SupportStatus>("unknown");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [rate, setRate] = useState(1);
  const [currentChunk, setCurrentChunk] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const activeUtterance = useRef<SpeechSynthesisUtterance | null>(null);
  const cancelled = useRef(false);

  const cancelSpeech = useCallback(() => {
    cancelled.current = true;
    if (activeUtterance.current) {
      activeUtterance.current.onend = null;
      activeUtterance.current.onerror = null;
      activeUtterance.current = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  const stop = useCallback(() => {
    cancelSpeech();
    setStatus("idle");
    setCurrentChunk(0);
  }, [cancelSpeech]);

  useEffect(() => {
    if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
      setSupport("unsupported");
      return;
    }

    const synthesis = window.speechSynthesis;
    const loadVoices = () => setVoices(synthesis.getVoices());
    setSupport("supported");
    loadVoices();
    synthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      synthesis.removeEventListener("voiceschanged", loadVoices);
      cancelSpeech();
    };
  }, [cancelSpeech]);

  useEffect(() => {
    stop();
    setError(null);
  }, [chunks, stop]);

  const speakChunk = useCallback(
    function speak(index: number) {
      if (cancelled.current) return;
      const text = chunks[index];
      if (!text) {
        setStatus("idle");
        setCurrentChunk(0);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      const voice = selectGermanVoice(voices);
      utterance.lang = "de-DE";
      utterance.rate = rate;
      if (voice) utterance.voice = voice;
      activeUtterance.current = utterance;
      setCurrentChunk(index + 1);

      utterance.onend = () => {
        if (cancelled.current) return;
        activeUtterance.current = null;
        if (index + 1 < chunks.length) speak(index + 1);
        else {
          setStatus("idle");
          setCurrentChunk(0);
        }
      };
      utterance.onerror = (event) => {
        if (cancelled.current || event.error === "canceled" || event.error === "interrupted") return;
        activeUtterance.current = null;
        setStatus("idle");
        setCurrentChunk(0);
        setError(`Die Vorlesestimme konnte nicht abgespielt werden (${event.error}).`);
      };
      window.speechSynthesis.speak(utterance);
    },
    [chunks, rate, voices]
  );

  const start = () => {
    if (support !== "supported") return;
    setError(null);
    if (status === "paused") {
      cancelled.current = false;
      window.speechSynthesis.resume();
      setStatus("speaking");
      return;
    }

    cancelSpeech();
    cancelled.current = false;
    setStatus("speaking");
    speakChunk(0);
  };

  const pause = () => {
    window.speechSynthesis.pause();
    setStatus("paused");
  };

  const voice = selectGermanVoice(voices);
  const statusText = status === "speaking"
    ? `Vorlesung läuft, Abschnitt ${currentChunk} von ${chunks.length}.`
    : status === "paused"
      ? "Vorlesung pausiert."
      : "Vorlesung gestoppt.";

  return (
    <div className="my-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center gap-2">
        <Volume2 className="h-4 w-4 text-violet-500" aria-hidden="true" />
        <span className="mr-auto text-sm font-medium">Vorlesestimme</span>
        <label htmlFor={`narration-rate-${unit.id}`} className="text-xs text-zinc-500">
          Tempo
        </label>
        <select
          id={`narration-rate-${unit.id}`}
          value={rate}
          disabled={status !== "idle" || support !== "supported"}
          onChange={(event) => setRate(Number(event.target.value))}
          className="rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-800"
        >
          <option value={0.85}>0,85×</option>
          <option value={1}>1×</option>
          <option value={1.15}>1,15×</option>
        </select>

        {status === "speaking" ? (
          <button type="button" onClick={pause} className="inline-flex items-center gap-1 rounded-lg bg-violet-100 px-3 py-1.5 text-xs font-medium text-violet-800 hover:bg-violet-200 dark:bg-violet-950 dark:text-violet-200">
            <Pause className="h-3.5 w-3.5" /> Pause
          </button>
        ) : (
          <button
            type="button"
            onClick={start}
            disabled={support !== "supported" || chunks.length === 0}
            className="inline-flex items-center gap-1 rounded-lg bg-violet-100 px-3 py-1.5 text-xs font-medium text-violet-800 hover:bg-violet-200 disabled:opacity-50 dark:bg-violet-950 dark:text-violet-200"
          >
            <Play className="h-3.5 w-3.5" /> {status === "paused" ? "Weiter" : "Vorlesen"}
          </button>
        )}
        {status !== "idle" && (
          <button type="button" onClick={stop} className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs dark:border-zinc-700">
            <Square className="h-3.5 w-3.5" /> Stopp
          </button>
        )}
      </div>

      <p aria-live="polite" className="mt-2 text-xs text-zinc-500">
        {support === "unknown" && "Sprachunterstützung wird geprüft …"}
        {support === "unsupported" && "Dieser Browser unterstützt keine Vorlesestimme. Der vollständige Text bleibt lesbar."}
        {support === "supported" && statusText}
      </p>
      {support === "supported" && (
        <p className="mt-1 text-xs text-zinc-400">
          {voice
            ? `Stimme: ${voice.name} (${voice.localService ? "lokal" : "online"})`
            : "Keine deutsche Stimme gefunden; der Systemstandard wird verwendet."}
        </p>
      )}
      {error && <p role="alert" className="mt-2 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
