"use client";

import { useAppStore } from "@/lib/store";
import { useNow } from "@/lib/use-now";
import { Target, Flame, Clock } from "lucide-react";

export function DailyGoal() {
  const { sessions, dailyGoalMinutes, setDailyGoal } = useAppStore();
  const now = useNow();

  if (!now) {
    return (
      <div className="h-64 animate-pulse rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900" />
    );
  }

  const today = now.toDateString();
  const todayMinutes = sessions
    .filter((s) => new Date(s.date).toDateString() === today)
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const percentage = Math.min(100, Math.round((todayMinutes / dailyGoalMinutes) * 100));
  const remaining = Math.max(0, dailyGoalMinutes - todayMinutes);

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    const key = d.toDateString();
    const minutes = sessions
      .filter((s) => new Date(s.date).toDateString() === key)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    return {
      day: d.toLocaleDateString("de-DE", { weekday: "short" }),
      minutes,
      isToday: i === 6,
    };
  });

  const maxMinutes = Math.max(dailyGoalMinutes, ...last7Days.map((d) => d.minutes), 1);

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Target className="h-5 w-5 text-amber-500" />
          Tagesziel
        </h2>
        <div className="flex items-center gap-2 text-sm">
          <label htmlFor="goal" className="text-zinc-500">
            Ziel:
          </label>
          <select
            id="goal"
            value={dailyGoalMinutes}
            onChange={(e) => setDailyGoal(Number(e.target.value))}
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
          <span className="text-4xl font-bold tabular-nums">{todayMinutes}</span>
          <span className="ml-1 text-lg text-zinc-500">/ {dailyGoalMinutes} Min</span>
        </div>
        <div className="text-right">
          {remaining > 0 ? (
            <span className="flex items-center gap-1 text-sm text-zinc-500">
              <Clock className="h-4 w-4" />
              noch {remaining} Min
            </span>
          ) : (
            <span className="flex items-center gap-1 text-sm font-medium text-green-600">
              <Flame className="h-4 w-4" />
              Ziel erreicht! 🎉
            </span>
          )}
        </div>
      </div>

      <div className="mb-6 h-3 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            percentage >= 100 ? "bg-green-500" : "bg-amber-400"
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="flex h-32 items-end gap-2">
        {last7Days.map((d, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-xs tabular-nums text-zinc-500">{d.minutes}</span>
            <div
              className={`w-full rounded-t-md transition-all ${
                d.minutes >= dailyGoalMinutes
                  ? "bg-green-500"
                  : d.isToday
                    ? "bg-amber-400"
                    : "bg-zinc-300 dark:bg-zinc-700"
              }`}
              style={{
                height: `${Math.max(4, (d.minutes / maxMinutes) * 100)}%`,
                minHeight: "4px",
              }}
            />
            <span
              className={`text-xs ${
                d.isToday ? "font-bold text-amber-600" : "text-zinc-500"
              }`}
            >
              {d.day}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
