"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Clock, Eye, Flame, Play, RotateCcw, X, XCircle, Zap } from "lucide-react";
import { createSnackHopItems, remainingHopSeconds, snackHopXp, type SnackHopItem } from "@/lib/learning-session";
import { getDueCards } from "@/lib/spaced-repetition";
import { useAppStore } from "@/lib/store";
import type { RecallRating } from "@/lib/spaced-repetition";
import type { UnitDuration } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import { useActivePeriod } from "@/lib/use-active-period";

type HopStatus = "idle" | "active" | "finished";

function formatElapsed(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${(seconds % 60).toString().padStart(2, "0")} Min`;
}

export function SnackHop() {
  const { questions, reviewCards, units, reviewCard, addSession } = useAppStore();
  const now = useNow();
  const dueCards = useMemo(
    () => now ? getDueCards(reviewCards, now) : [],
    [reviewCards, now]
  );
  const [duration, setDuration] = useState<UnitDuration>(5);
  const [status, setStatus] = useState<HopStatus>("idle");
  const [items, setItems] = useState<SnackHopItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [itemCompleted, setItemCompleted] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const [startedAt, setStartedAt] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(duration * 60);
  const [hopKey, setHopKey] = useState("idle");
  const getHopSeconds = useActivePeriod(hopKey);
  const recorded = useRef(false);

  const currentItem = items[currentIndex];
  const correctCount = results.filter(Boolean).length;
  const xp = snackHopXp(results.length, correctCount);
  const currentUnit = currentItem?.kind === "quiz"
    ? units.find((unit) => unit.id === currentItem.question.unitId)
    : undefined;

  const startHop = () => {
    const seed = `snack-hop-${Date.now()}`;
    const nextItems = createSnackHopItems(
      questions,
      dueCards,
      duration === 5 ? 5 : 10,
      seed
    );
    if (nextItems.length === 0) return;
    recorded.current = false;
    setHopKey(seed);
    setItems(nextItems);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setCardFlipped(false);
    setItemCompleted(false);
    setResults([]);
    setStartedAt(Date.now());
    setElapsedSeconds(0);
    setRemainingSeconds(duration * 60);
    setStatus("active");
  };

  const finishHop = useCallback((finishedAt: number) => {
    if (recorded.current) return;
    recorded.current = true;
    const activeSeconds = getHopSeconds(finishedAt);
    const subjectIds = new Set(items.flatMap((item) => {
      if (item.kind === "review") return [item.card.subjectId];
      const unit = units.find((candidate) => candidate.id === item.question.unitId);
      return unit ? [unit.subjectId] : [];
    }));
    if (activeSeconds > 0) {
      addSession({
        date: new Date(finishedAt).toISOString(),
        durationMinutes: activeSeconds / 60,
        durationSeconds: activeSeconds,
        source: "snack-hop",
        subjectId: subjectIds.size === 1 ? [...subjectIds][0] : undefined,
        unitsCompleted: 0,
      });
    }
    setElapsedSeconds(activeSeconds);
    setStatus("finished");
  }, [addSession, getHopSeconds, items, units]);

  const handleNext = (finishedAt: number) => {
    if (currentIndex + 1 >= items.length) {
      finishHop(finishedAt);
      return;
    }
    setCurrentIndex((index) => index + 1);
    setSelectedAnswer(null);
    setCardFlipped(false);
    setItemCompleted(false);
  };

  const answerQuiz = (answer: string) => {
    if (currentItem?.kind !== "quiz" || itemCompleted) return;
    setSelectedAnswer(answer);
    setItemCompleted(true);
    setResults((current) => [...current, answer === currentItem.question.correctAnswer]);
  };

  const rateCard = (rating: RecallRating, finishedAt: number) => {
    if (currentItem?.kind !== "review" || !cardFlipped || itemCompleted) return;
    reviewCard(currentItem.card.id, rating);
    setItemCompleted(true);
    setResults((current) => [...current, rating === "good" || rating === "easy"]);
    handleNext(finishedAt);
  };

  useEffect(() => {
    if (status !== "active") return;
    const timer = window.setInterval(() => {
      const currentTime = Date.now();
      const remaining = remainingHopSeconds(duration, startedAt, currentTime);
      setRemainingSeconds(remaining);
      if (remaining === 0) finishHop(currentTime);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status, startedAt, duration, finishHop]);

  if (!now) {
    return <div className="h-64 animate-pulse rounded-2xl bg-white dark:bg-zinc-900" />;
  }

  if (status === "idle") {
    const available = questions.length + dueCards.length;
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <Flame className="mx-auto mb-3 h-12 w-12 text-amber-500" />
        <h2 className="text-xl font-bold">Snack Hop</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-zinc-500">
          Ein kurzer Lernlauf mit gemischten Quizfragen und fälligen Wiederholungskarten. Beantworte so viele Häppchen wie möglich.
        </p>
        <div className="mx-auto mt-5 flex max-w-xs rounded-lg border border-zinc-300 p-1 dark:border-zinc-700" aria-label="Hop-Dauer">
          {([5, 10] as UnitDuration[]).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={duration === value}
              onClick={() => setDuration(value)}
              className={`flex-1 rounded-md px-4 py-2 text-sm font-medium ${duration === value ? "bg-amber-400 text-amber-950" : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}
            >
              {value} Min · bis zu {value === 5 ? 5 : 10} Aufgaben
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-zinc-500">
          {available} verfügbare Aufgabe{available === 1 ? "" : "n"} · XP nur für diesen Hop
        </p>
        <button
          type="button"
          onClick={startHop}
          disabled={available === 0}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-amber-950 hover:bg-amber-500 disabled:opacity-50"
        >
          <Play className="h-4 w-4" /> Hop starten
        </button>
        {available === 0 && (
          <p className="mt-3 text-xs text-zinc-400">Für einen Hop werden Quizfragen oder fällige Wiederholungskarten benötigt.</p>
        )}
      </div>
    );
  }

  if (status === "finished") {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <Zap className="mx-auto mb-3 h-12 w-12 text-amber-500" />
        <h2 className="text-2xl font-bold">Hop abgeschlossen!</h2>
        <p className="mt-2 text-3xl font-bold text-amber-600">{xp} XP</p>
        <p className="mt-2 text-sm text-zinc-500">
          {results.length} Aufgaben · {correctCount} starke Antworten · {formatElapsed(elapsedSeconds)}
        </p>
        <p className="mt-1 text-xs text-zinc-400">
          {elapsedSeconds > 0
            ? "XP bleiben Sitzungsdaten; die aktive Lernzeit wurde gespeichert."
            : "XP bleiben Sitzungsdaten; es wurde keine aktive Lernzeit gemessen."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={startHop} className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-500">
            <RotateCcw className="h-4 w-4" /> Neuer Hop
          </button>
          <button type="button" onClick={() => setStatus("idle")} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700">
            Dauer ändern
          </button>
        </div>
      </div>
    );
  }

  if (!currentItem) {
    return (
      <button type="button" onClick={() => setStatus("idle")} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700">
        Hop neu auswählen
      </button>
    );
  }

  const progress = (results.length / items.length) * 100;
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-2 font-medium">
          <Flame className="h-4 w-4 text-amber-500" /> Aufgabe {currentIndex + 1} / {items.length}
        </span>
        <span className="font-semibold text-amber-600">{xp} XP</span>
        <span className="inline-flex items-center gap-1 text-xs text-zinc-500"><Clock className="h-3.5 w-3.5" /> {formatElapsed(remainingSeconds)}</span>
        <button type="button" onClick={() => finishHop(Date.now())} className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-rose-600">
          <X className="h-3.5 w-3.5" /> Verlassen
        </button>
      </div>
      <div className="mb-5 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800" role="progressbar" aria-label="Snack-Hop-Fortschritt" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={results.length}>
        <div className="h-full rounded-full bg-amber-400 transition-[width]" style={{ width: `${progress}%` }} />
      </div>

      {currentItem.kind === "quiz" ? (
        <section aria-labelledby="snack-hop-question">
          <p className="mb-2 text-xs text-zinc-500">{currentUnit?.title ?? "Active Recall"}</p>
          <h3 id="snack-hop-question" className="mb-4 text-lg font-semibold">{currentItem.question.question}</h3>
          <div className="space-y-2">
            {currentItem.options.map((option) => {
              const correctOption = option === currentItem.question.correctAnswer;
              const selected = selectedAnswer === option;
              let classes = "border-zinc-200 hover:border-amber-400 dark:border-zinc-700";
              if (itemCompleted && correctOption) classes = "border-green-500 bg-green-50 dark:bg-green-950/30";
              else if (itemCompleted && selected) classes = "border-rose-500 bg-rose-50 dark:bg-rose-950/30";
              else if (itemCompleted) classes = "border-zinc-200 opacity-50 dark:border-zinc-700";
              return (
                <button
                  key={option}
                  type="button"
                  disabled={itemCompleted}
                  aria-pressed={selected}
                  onClick={() => answerQuiz(option)}
                  className={`flex w-full items-center justify-between rounded-xl border-2 px-4 py-3 text-left text-sm ${classes}`}
                >
                  {option}
                  {itemCompleted && correctOption && <CheckCircle2 className="h-5 w-5 text-green-600" />}
                  {itemCompleted && selected && !correctOption && <XCircle className="h-5 w-5 text-rose-600" />}
                </button>
              );
            })}
          </div>
          {itemCompleted && (
            <div aria-live="polite" className="mt-4 rounded-xl bg-zinc-50 p-4 text-sm dark:bg-zinc-800/50">
              <p className="font-medium">{selectedAnswer === currentItem.question.correctAnswer ? "Starker Hop!" : "Guter Versuch – schau dir die Erklärung an."}</p>
              <p className="mt-1 text-zinc-600 dark:text-zinc-300">{currentItem.question.explanation}</p>
              {selectedAnswer !== currentItem.question.correctAnswer && currentItem.question.misconception && (
                <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">Denkfehler: {currentItem.question.misconception}</p>
              )}
            </div>
          )}
          {itemCompleted && (
            <button type="button" onClick={() => handleNext(Date.now())} className="mt-4 w-full rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-500">
              {currentIndex + 1 >= items.length ? "Hop auswerten" : "Nächstes Häppchen"}
            </button>
          )}
        </section>
      ) : (
        <section aria-labelledby="snack-hop-review">
          <p className="mb-2 text-xs text-zinc-500">Fällige Wiederholung</p>
          <h3 id="snack-hop-review" className="sr-only">Wiederholungskarte</h3>
          <button
            type="button"
            onClick={() => setCardFlipped((flipped) => !flipped)}
            disabled={itemCompleted}
            className="flex min-h-44 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-200 bg-violet-50 p-6 text-center dark:border-violet-800 dark:bg-violet-950/20"
          >
            <span className="text-xs uppercase tracking-wide text-violet-500">{cardFlipped ? "Antwort" : "Frage"}</span>
            <span className="mt-3 text-lg font-medium">{cardFlipped ? currentItem.card.back : currentItem.card.front}</span>
            {!cardFlipped && <span className="mt-4 inline-flex items-center gap-1 text-xs text-violet-600"><Eye className="h-4 w-4" /> Antwort zeigen</span>}
          </button>
          {cardFlipped && !itemCompleted && (
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Wiederholung bewerten">
              {(["again", "hard", "good", "easy"] as RecallRating[]).map((rating) => (
                <button
                  key={rating}
                  type="button"
                  onClick={() => rateCard(rating, Date.now())}
                  className="rounded-lg border border-zinc-300 px-3 py-2 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                >
                  {rating === "again" ? "Nochmal" : rating === "hard" ? "Schwer" : rating === "good" ? "Gut" : "Leicht"}
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
