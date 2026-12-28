"use client";

import { useEffect, useState } from "react";
import { Clock, Play, Square } from "lucide-react";
import { formatMinutesFromSeconds } from "@/lib/learning-session";
import { useAppStore } from "@/lib/store";
import type { LearningUnit } from "@/lib/types";
import { useActivePeriod } from "@/lib/use-active-period";

export function UnitStudyTimer({ unit }: { unit: LearningUnit }) {
  const addSession = useAppStore((state) => state.addSession);
  const [periodKey, setPeriodKey] = useState(unit.id);
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const getSeconds = useActivePeriod(periodKey);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSeconds(getSeconds(Date.now()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, getSeconds]);

  const start = () => {
    setPeriodKey(`${unit.id}:${Date.now()}`);
    setSeconds(0);
    setMessage(null);
    setRunning(true);
  };

  const stop = (finishedAt: number) => {
    const activeSeconds = getSeconds(finishedAt);
    setRunning(false);
    setSeconds(activeSeconds);
    if (activeSeconds > 0) {
      addSession({
        date: new Date(finishedAt).toISOString(),
        durationMinutes: activeSeconds / 60,
        durationSeconds: activeSeconds,
        source: "unit",
        subjectId: unit.subjectId,
        unitsCompleted: 0,
      });
      setMessage(`${activeSeconds} Sekunden aktive Lernzeit gespeichert.`);
    } else {
      setMessage("Es wurde keine messbare aktive Lernzeit erfasst.");
    }
  };

  return (
    <div className="my-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center gap-2">
        <Clock className="h-4 w-4 text-blue-500" aria-hidden="true" />
        <span className="mr-auto text-sm font-medium">Lernzeit für diese Einheit</span>
        <span className="text-xs tabular-nums text-zinc-500" aria-live="polite">
          {seconds} s · {formatMinutesFromSeconds(seconds)} Min
        </span>
        {running ? (
          <button
            type="button"
            onClick={() => stop(Date.now())}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-100 px-3 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-200 dark:bg-blue-950 dark:text-blue-200"
          >
            <Square className="h-3.5 w-3.5" /> Stoppen & speichern
          </button>
        ) : (
          <button
            type="button"
            onClick={start}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-100 px-3 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-200 dark:bg-blue-950 dark:text-blue-200"
          >
            <Play className="h-3.5 w-3.5" /> Lernzeit starten
          </button>
        )}
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        {running
          ? "Die Messung läuft. Zeit mit ausgeblendetem Tab wird nicht mitgezählt."
          : "Zum Speichern die Messung ausdrücklich stoppen."}
      </p>
      {message && <p role="status" className="mt-1 text-xs text-green-700 dark:text-green-400">{message}</p>}
    </div>
  );
}
