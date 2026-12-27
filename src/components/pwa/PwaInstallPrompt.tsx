"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, X } from "lucide-react";
import { isMacSafari } from "@/lib/pwa-install";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

function subscribeToDisplayMode(callback: () => void): () => void {
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getSafariHintSnapshot(): boolean {
  return isMacSafari(
    navigator.userAgent,
    window.matchMedia("(display-mode: standalone)").matches
  );
}

function getServerSafariHintSnapshot(): boolean {
  return false;
}

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [safariHintDismissed, setSafariHintDismissed] = useState(false);
  const safariHint = useSyncExternalStore(
    subscribeToDisplayMode,
    getSafariHintSnapshot,
    getServerSafariHintSnapshot
  ) && !safariHintDismissed;

  useEffect(() => {
    const handlePrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setSafariHintDismissed(true);
      setMessage(null);
    };
    const handleInstalled = () => {
      setDeferredPrompt(null);
      setSafariHintDismissed(true);
      setMessage("Snacklearn wurde installiert.");
    };
    window.addEventListener("beforeinstallprompt", handlePrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handlePrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setMessage(choice.outcome === "accepted" ? "Installation gestartet." : "Installation abgebrochen.");
      setDeferredPrompt(null);
    } catch {
      setMessage("Die Installation konnte nicht gestartet werden.");
    }
  };

  if (!deferredPrompt && !message && !safariHint) return null;

  return (
    <aside aria-label="App-Installation" className="fixed bottom-3 left-3 z-50 max-w-xs rounded-xl border border-zinc-200 bg-white p-4 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
      <div className="flex items-start gap-3">
        <Download className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
        <div>
          <h2 className="text-sm font-semibold">Snacklearn als App installieren</h2>
          <p className="mt-1 text-xs leading-relaxed text-zinc-500">
            {safariHint && !deferredPrompt
              ? "Auf deinem Mac über Safari: Ablage → Zum Dock hinzufügen … . Das setzt eine macOS-Version mit Web-App-Unterstützung voraus."
              : "Direkt über den Browser auf deinem Gerät – ohne Store-Upload."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setDeferredPrompt(null);
            setSafariHintDismissed(true);
            setMessage(null);
          }}
          aria-label="Installationshinweis schließen"
          className="rounded p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      {deferredPrompt && (
        <button
          type="button"
          onClick={() => void install()}
          className="mt-3 w-full rounded-lg bg-amber-400 px-3 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-500"
        >
          Jetzt installieren
        </button>
      )}
      {message && <p role="status" className="mt-2 text-xs text-zinc-600 dark:text-zinc-300">{message}</p>}
    </aside>
  );
}
