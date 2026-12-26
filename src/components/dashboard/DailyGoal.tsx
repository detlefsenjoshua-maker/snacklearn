"use client";

import { Clock, Flame, Target } from "lucide-react";
import { formatMinutesFromSeconds, sessionDurationSeconds } from "@/lib/learning-session";
import { useAppStore } from "@/lib/store";
import { useNow } from "@/lib/use-now";

export function DailyGoal() {
  const { sessions, dailyGoalMinutes, setDailyGoal } = useAppStore();
  const now = useNow();

  if (!now) {
    return (
      <div className="h-64 animate-pulse rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900" />
    );
  }

  const today = now.toDateString();
  const todaySeconds = sessions
    .filter((session) => new Date(session.date).toDateString() === today)
    .reduce((sum, session) => sum + sessionDurationSeconds(session), 0);
  const goalSeconds = dailyGoalMinutes * 60;
  const percentage = Math.min(100, Math.round((todaySeconds / goalSeconds) * 100));
  const remainingSeconds = Math.max(0, goalSeconds - todaySeconds);

  const last7Days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now);
    date.setDate(date.getDate() - (6 - index));
    const key = date.toDateString();
    const seconds = sessions
      .filter((session) => new Date(session.date).toDateString() === key)
      .reduce((sum, session) => sum + sessionDurationSeconds(session), 0);
    return {
      day: date.toLocaleDateString("de-DE", { weekday: "short" }),
      seconds,
      isToday: index === 6,
    };
  });

  const maxSeconds = Math.max(goalSeconds, ...last7Days.map((day) => day.seconds), 1);

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Target className="h-5 w-5 text-amber-500" />
          Tagesziel
        </h2>
        <div className="flex items-center gap-2 text-sm">
          <label htmlFor="goal" className="text-zinc-500">Ziel:</label>
          <select
            id="goal"
            value={dailyGoalMinutes}
            onChange={(event) => setDailyGoal(Number(event.target.value))}
            className="rounded-lg border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          >
            <option value={30}>30 Min</option>
            <option value={50}>50 Min</option>
            <option value={90}>90 Min</option>
            <option value={120}>120 Min</option>
          </select>
        </div>
      </div>

      <div className="mb-2 flex items-end justify-between">
        <div>
          <span className="text-4xl font-bold tabular-nums">{formatMinutesFromSeconds(todaySeconds)}</span>
          <span className="ml-1 text-lg text-zinc-500">/ {dailyGoalMinutes} Min</span>
        </div>
        <div className="text-right">
          {remainingSeconds > 0 ? (
            <span className="flex items-center gap-1 text-sm text-zinc-500">
              <Clock className="h-4 w-4" />
              noch {formatMinutesFromSeconds(remainingSeconds)} Min
            </span>
          ) : (
            <span className="flex items-center gap-1 text-sm font-medium text-green-600">
              <Flame className="h-4 w-4" /> Ziel erreicht!
            </span>
          )}
        </div>
      </div>

      <div
        className="mb-6 h-3 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
        role="progressbar"
        aria-label="Tagesziel-Fortschritt"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${percentage >= 100 ? "bg-green-500" : "bg-amber-400"}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="flex h-32 items-end gap-2">
        {last7Days.map((day, index) => (
          <div key={index} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-xs tabular-nums text-zinc-500">{formatMinutesFromSeconds(day.seconds)}</span>
            <div
              className={`w-full rounded-t-md transition-all ${day.seconds >= goalSeconds ? "bg-green-500" : day.isToday ? "bg-amber-400" : "bg-zinc-300 dark:bg-zinc-700"}`}
              style={{ height: `${Math.max(4, (day.seconds / maxSeconds) * 100)}%`, minHeight: "4px" }}
            />
            <span className={`text-xs ${day.isToday ? "font-bold text-amber-600" : "text-zinc-500"}`}>
              {day.day}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-zinc-400">Gemessene aktive Lernzeit; ältere Einträge werden aus Minuten umgerechnet.</p>
    </div>
  );
}
