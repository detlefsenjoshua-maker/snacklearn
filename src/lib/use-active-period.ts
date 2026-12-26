"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  activePeriodSeconds,
  pauseActivePeriod,
  resumeActivePeriod,
  type ActivePeriod,
} from "./learning-session";

export function useActivePeriod(key: string): (finishedAt: number) => number {
  const period = useRef<ActivePeriod>({ accumulatedSeconds: 0, startedAt: null });

  useEffect(() => {
    period.current = {
      accumulatedSeconds: 0,
      startedAt: document.visibilityState === "visible" ? Date.now() : null,
    };

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        period.current = pauseActivePeriod(period.current, Date.now());
      } else {
        period.current = resumeActivePeriod(period.current, Date.now());
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [key]);

  return useCallback(
    (finishedAt: number) => activePeriodSeconds(period.current, finishedAt),
    []
  );
}
