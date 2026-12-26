"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, LogIn, UserPlus } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/config";

type AuthMode = "login" | "signup";

export function AuthForm() {
  const router = useRouter();
  const configured = getSupabaseConfig() !== null;
  const [mode, setMode] = useState<AuthMode>("login");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");

    setError(null);
    setMessage(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Bitte gib eine gültige E-Mail-Adresse ein.");
      return;
    }
    if (password.length < 8) {
      setError("Das Passwort muss mindestens 8 Zeichen lang sein.");
      return;
    }

    const client = createSupabaseBrowserClient();
    if (!client) {
      setError("Supabase ist noch nicht konfiguriert.");
      return;
    }

    setPending(true);
    try {
      if (mode === "login") {
        const { error: authError } = await client.auth.signInWithPassword({
          email,
          password,
        });
        if (authError) {
          setError("Anmeldung fehlgeschlagen. Bitte prüfe deine Zugangsdaten.");
          return;
        }
        router.replace("/");
        router.refresh();
        return;
      }

      const { data: signUpData, error: authError } = await client.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/login` },
      });
      if (authError) {
        setError("Die Registrierung konnte nicht abgeschlossen werden.");
        return;
      }
      if (signUpData.session) {
        router.replace("/");
        router.refresh();
        return;
      }

      setMode("login");
      setMessage("Bitte bestätige deine E-Mail-Adresse und melde dich danach an.");
      form.reset();
    } catch {
      setError("Der Auth-Dienst ist derzeit nicht erreichbar.");
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="mx-auto max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400 text-2xl">
          ⚡
        </div>
        <h1 className="text-2xl font-bold">
          {mode === "login" ? "Willkommen zurück" : "Konto erstellen"}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          {mode === "login"
            ? "Melde dich an, um deinen Lernstand zu synchronisieren."
            : "Lege dein Snacklearn-Konto für die Cloud-Synchronisation an."}
        </p>
      </div>

      {!configured && (
        <p role="status" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          Supabase ist in dieser lokalen Umgebung noch nicht konfiguriert. Das
          Formular bleibt deaktiviert, bis die öffentlichen Projektwerte gesetzt
          sind.
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="auth-email" className="mb-1 block text-sm font-medium">
            E-Mail
          </label>
          <input
            id="auth-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            disabled={!configured || pending}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800"
            placeholder="du@beispiel.de"
          />
        </div>
        <div>
          <label htmlFor="auth-password" className="mb-1 block text-sm font-medium">
            Passwort
          </label>
          <input
            id="auth-password"
            name="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={8}
            required
            disabled={!configured || pending}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800"
            placeholder="Mindestens 8 Zeichen"
          />
        </div>

        {error && (
          <p role="alert" className="flex items-center gap-2 text-sm text-rose-600">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="flex items-center gap-2 text-sm text-green-600">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={!configured || pending}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-500 disabled:opacity-50"
        >
          {mode === "login" ? (
            <LogIn className="h-4 w-4" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          {pending
            ? "Bitte warten …"
            : mode === "login"
              ? "Anmelden"
              : "Konto erstellen"}
        </button>
      </form>

      <button
        type="button"
        onClick={() => {
          setMode(mode === "login" ? "signup" : "login");
          setError(null);
          setMessage(null);
        }}
        className="mt-4 w-full text-center text-sm text-amber-700 hover:underline dark:text-amber-300"
      >
        {mode === "login"
          ? "Noch kein Konto? Registrieren"
          : "Bereits registriert? Anmelden"}
      </button>
    </section>
  );
}
