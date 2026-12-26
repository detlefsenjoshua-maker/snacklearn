"use client";

import { useSyncExternalStore } from "react";

function subscribe(): () => void {
  return () => {};
}

let cachedNow: Date | null = null;

function getSnapshot(): Date {
  if (!cachedNow) {
    cachedNow = new Date();
  }
  return cachedNow;
}

function getServerSnapshot(): null {
  return null;
}

export function useNow(): Date | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
