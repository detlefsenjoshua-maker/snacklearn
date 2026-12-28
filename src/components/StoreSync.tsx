"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { isAppState, parsePersistedAppState } from "@/lib/state-codec";
import { hasDocumentConflict } from "@/lib/documents/document-storage";
import { SYNC_CONFLICT_SESSION_KEY } from "@/lib/sync";

export function StoreSync() {
  const store = useAppStore();
  const conflict = store.syncConflict;
  const pending = store.profileMutationPending;
  const reportExternalState = store.reportExternalState;
  const resolveSyncConflict = store.resolveSyncConflict;
  const restoreSyncConflict = store.restoreSyncConflict;
  const documentConflict = conflict ? hasDocumentConflict(store, conflict.state) : false;

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(SYNC_CONFLICT_SESSION_KEY);
      if (!raw) return;
      const snapshot = JSON.parse(raw) as { local?: unknown; incoming?: unknown };
      if (!isAppState(snapshot.local) || !isAppState(snapshot.incoming)) {
        throw new Error("Ungültiger Konfliktstand");
      }
      const persisted = window.localStorage.getItem("snacklearn-storage");
      const latest = persisted ? parsePersistedAppState(persisted) : null;
      restoreSyncConflict(snapshot.local, latest ?? snapshot.incoming);
    } catch {
      try {
        window.sessionStorage.removeItem(SYNC_CONFLICT_SESSION_KEY);
      } catch {
        return;
      }
    }
  }, [restoreSyncConflict]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== "snacklearn-storage" || !event.newValue) return;
      const incoming = parsePersistedAppState(event.newValue);
      if (incoming) reportExternalState(incoming);
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [reportExternalState]);

  useEffect(() => {
    const main = document.getElementById("main-content");
    if (!main) return;
    main.inert = Boolean(conflict);
    if (conflict) {
      main.setAttribute("aria-disabled", "true");
    } else {
      main.removeAttribute("aria-disabled");
    }
    return () => {
      main.inert = false;
      main.removeAttribute("aria-disabled");
    };
  }, [conflict]);

  useEffect(() => {
    if (!conflict) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "Der Tab-Konflikt ist noch nicht entschieden.";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [conflict]);

  if (!conflict) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed inset-x-4 bottom-4 z-[100] mx-auto max-w-3xl rounded-2xl border border-amber-300 bg-white p-5 shadow-2xl dark:border-amber-700 dark:bg-zinc-900"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <h2 className="font-semibold">Unterschiedlicher Stand in einem anderen Tab</h2>
          <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            Deine lokale Version wurde nicht automatisch überschrieben. Wähle, welche Version weiterverwendet werden soll.
          </p>
        </div>
      </div>
      {documentConflict && (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm leading-relaxed text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          Der andere Stand verändert Dokumente. „Eigene Version behalten“ ist gesperrt,
          damit keine alten Metadaten mit überschriebenen oder gelöschten Originaldateien
          verknüpft werden. Lade den neuen Stand.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={pending}
          onClick={() => resolveSyncConflict("load")}
          className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-500 disabled:opacity-50"
        >
          Neuen Stand laden
        </button>
        <button
          type="button"
          disabled={pending || documentConflict}
          title={documentConflict ? "Bei Dokument-Konflikten nur den neuen Stand laden" : undefined}
          onClick={() => resolveSyncConflict("keep")}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          Eigene Version behalten
        </button>
      </div>
    </div>
  );
}
