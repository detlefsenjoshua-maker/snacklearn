"use client";

import { useState, type FormEvent } from "react";
import { useAppStore } from "@/lib/store";
import type { LearnerProfileKind, SubjectColor, UnitDuration } from "@/lib/types";

const colors: { value: SubjectColor; label: string }[] = [
  { value: "amber", label: "Gelb" },
  { value: "blue", label: "Blau" },
  { value: "green", label: "Grün" },
  { value: "rose", label: "Rot" },
  { value: "violet", label: "Violett" },
  { value: "cyan", label: "Türkis" },
];

export function ProfileSettings() {
  const {
    profiles,
    activeProfileId,
    files,
    dailyGoalMinutes,
    preferredUnitDuration,
    syncConflict,
    profileMutationPending,
    addProfile,
    removeProfile,
    setDailyGoal,
    setPreferredUnitDuration,
  } = useAppStore();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<LearnerProfileKind>("child");
  const [color, setColor] = useState<SubjectColor>("blue");
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const processing = Boolean(syncConflict) || profileMutationPending || files.some((file) => file.status === "processing");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const added = addProfile({ name, kind, color });
    if (!added) {
      setError("Das Profil konnte nicht angelegt werden. Prüfe den Namen und warte laufende Uploads ab.");
      return;
    }
    setName("");
    setError(null);
  };

  const remove = async (id: string) => {
    const profile = profiles.find((item) => item.id === id);
    if (!profile || !window.confirm(`Profil „${profile.name}“ und seine lokalen Daten endgültig löschen?`)) {
      return;
    }
    setRemoving(true);
    setError(null);
    try {
      const removed = await removeProfile(id);
      if (!removed) throw new Error("Das Profil konnte nicht gelöscht werden.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Das Profil konnte nicht gelöscht werden.");
    } finally {
      setRemoving(false);
    }
  };

  return (
    <section className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div>
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Lernprofile</h2>
        <p className="mt-1 text-sm leading-relaxed text-zinc-500">
          Jedes Profil hat eigene Fächer, Lerneinheiten, Fortschritte, Termine, Uploads und Ziele.
          Beim Anlegen wird das neue Profil direkt aktiv.
        </p>
      </div>

      <ul className="space-y-2" aria-label="Vorhandene Lernprofile">
        {profiles.map((profile) => (
          <li
            key={profile.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-zinc-50 px-4 py-3 text-sm dark:bg-zinc-800/50"
          >
            <div>
              <span className="font-medium">{profile.name}</span>
              <span className="ml-2 text-xs text-zinc-500">
                {profile.kind === "child" ? "Kinderprofil" : "Erwachsenenprofil"}
                {profile.id === activeProfileId ? " · aktiv" : ""}
              </span>
            </div>
            <button
              type="button"
              disabled={profile.id === activeProfileId || profiles.length <= 1 || processing || removing}
              onClick={() => void remove(profile.id)}
              title={profile.id === activeProfileId ? "Wechsle zuerst zu einem anderen Profil" : "Profil und lokale Daten löschen"}
              className="min-h-9 rounded-lg px-3 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-rose-950/30"
            >
              Löschen
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={submit} className="grid gap-3 rounded-xl border border-zinc-200 p-4 sm:grid-cols-2 dark:border-zinc-700">
        <div className="sm:col-span-2">
          <label htmlFor="profile-name" className="mb-1 block text-sm font-medium">Name</label>
          <input
            id="profile-name"
            value={name}
            maxLength={80}
            required
            onChange={(event) => setName(event.target.value)}
            className="min-h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          />
        </div>
        <div>
          <label htmlFor="profile-kind" className="mb-1 block text-sm font-medium">Profilart</label>
          <select
            id="profile-kind"
            value={kind}
            onChange={(event) => setKind(event.target.value as LearnerProfileKind)}
            className="min-h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          >
            <option value="child">Kinderprofil</option>
            <option value="adult">Erwachsenenprofil</option>
          </select>
        </div>
        <div>
          <label htmlFor="profile-color" className="mb-1 block text-sm font-medium">Farbe</label>
          <select
            id="profile-color"
            value={color}
            onChange={(event) => setColor(event.target.value as SubjectColor)}
            className="min-h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          >
            {colors.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
        <button
          type="submit"
          disabled={processing || removing}
          className="min-h-10 rounded-lg bg-amber-400 px-4 text-sm font-semibold text-zinc-950 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2"
        >
          Profil anlegen und wechseln
        </button>
      </form>

      <div className="grid gap-4 border-t border-zinc-200 pt-4 sm:grid-cols-2 dark:border-zinc-700">
        <div>
          <label htmlFor="profile-daily-goal" className="mb-1 block text-sm font-medium">
            Tägliches Ziel des aktiven Profils (Minuten)
          </label>
          <input
            id="profile-daily-goal"
            type="number"
            min={5}
            max={480}
            step={5}
            value={dailyGoalMinutes}
            onChange={(event) => setDailyGoal(Math.min(480, Math.max(5, Number(event.target.value))))}
            className="min-h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          />
        </div>
        <div>
          <label htmlFor="profile-unit-duration" className="mb-1 block text-sm font-medium">
            Bevorzugte Lerneinheit
          </label>
          <select
            id="profile-unit-duration"
            value={preferredUnitDuration}
            onChange={(event) => setPreferredUnitDuration(Number(event.target.value) as UnitDuration)}
            className="min-h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          >
            <option value={5}>5 Minuten</option>
            <option value={10}>10 Minuten</option>
          </select>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-amber-700 dark:text-amber-300">
        Kinderprofile trennen Lerndaten, sind aber keine Altersprüfung, Jugendschutzfilter oder
        Kindersicherung. Die Profilauswahl in der Navigation ist während der Dateiverarbeitung gesperrt.
      </p>
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
    </section>
  );
}
