"use client";

import { useSyncExternalStore } from "react";

const NOW_REFRESH_MS = 1000;
let cachedNow: Date | null = null;

function subscribe(onStoreChange: () => void): () => void {
  cachedNow = new Date();
  const interval = window.setInterval(() => {
    cachedNow = new Date();
    onStoreChange();
  }, NOW_REFRESH_MS);
  return () => window.clearInterval(interval);
}

function getSnapshot(): Date {
  if (!cachedNow) cachedNow = new Date();
  return cachedNow;
}

function getServerSnapshot(): null {
  return null;
}

export function useNow(): Date | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
