"use client";

import { useState } from "react";
import { useAppStore } from "@/lib/store";

export function ProfileSwitcher() {
  const { profiles, activeProfileId, files, syncConflict, profileMutationPending, switchProfile } = useAppStore();
  const [error, setError] = useState<string | null>(null);
  const processing = Boolean(syncConflict) || profileMutationPending || files.some((file) => file.status === "processing");

  const changeProfile = (id: string) => {
    const switched = switchProfile(id);
    setError(
      switched
        ? null
        : "Der Profilwechsel ist gerade nicht möglich. Warte die Dateiverarbeitung ab oder prüfe das Profil."
    );
  };

  return (
    <div className="relative flex shrink-0 items-center">
      <label htmlFor="profile-switcher" className="sr-only">
        Aktives Lernprofil
      </label>
      <select
        id="profile-switcher"
        value={activeProfileId}
        disabled={processing}
        onChange={(event) => changeProfile(event.target.value)}
        title={processing ? "Profilwechsel nach der Dateiverarbeitung möglich" : "Lernprofil wechseln"}
        className="min-h-10 max-w-28 rounded-lg border border-zinc-300 bg-white px-2 text-xs font-medium text-zinc-700 disabled:cursor-wait disabled:opacity-60 sm:max-w-40 sm:px-3 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
      >
        {profiles.map((profile) => (
          <option key={profile.id} value={profile.id}>
            {profile.name}
          </option>
        ))}
      </select>
      {error && (
        <p
          role="alert"
          className="absolute right-0 top-12 z-50 w-64 rounded-lg border border-rose-200 bg-white p-3 text-xs text-rose-700 shadow-lg dark:border-rose-900 dark:bg-zinc-900 dark:text-rose-300"
        >
          {error}
        </p>
      )}
    </div>
  );
}
