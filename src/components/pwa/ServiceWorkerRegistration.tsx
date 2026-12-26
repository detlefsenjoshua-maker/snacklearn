"use client";

import { useEffect, useState } from "react";
import { CloudOff, WifiOff } from "lucide-react";

type RegistrationStatus = "idle" | "ready" | "offline" | "error";

export function ServiceWorkerRegistration() {
  const [status, setStatus] = useState<RegistrationStatus>("idle");

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let active = true;

    const updateConnectivity = () => {
      if (active) setStatus(navigator.onLine ? "ready" : "offline");
    };
    updateConnectivity();
    window.addEventListener("online", updateConnectivity);
    window.addEventListener("offline", updateConnectivity);

    navigator.serviceWorker.register("/sw.js").catch(() => {
      if (active) setStatus("error");
    });

    return () => {
      active = false;
      window.removeEventListener("online", updateConnectivity);
      window.removeEventListener("offline", updateConnectivity);
    };
  }, []);

  if (status === "offline") {
    return (
      <div role="status" className="fixed bottom-3 right-3 z-50 flex items-center gap-2 rounded-lg bg-zinc-900 px-3 py-2 text-xs text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900">
        <WifiOff className="h-4 w-4" /> Offline – zuvor geladene Inhalte bleiben verfügbar
      </div>
    );
  }
  if (status === "error") {
    return (
      <div role="alert" className="fixed bottom-3 right-3 z-50 flex items-center gap-2 rounded-lg bg-rose-700 px-3 py-2 text-xs text-white shadow-lg">
        <CloudOff className="h-4 w-4" /> Offline-Modus konnte nicht eingerichtet werden
      </div>
    );
  }
  return null;
}
