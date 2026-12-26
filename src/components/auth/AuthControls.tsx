"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogIn, LogOut } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/config";

export function AuthControls() {
  const router = useRouter();
  const configured = getSupabaseConfig() !== null;
  const [email, setEmail] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const client = createSupabaseBrowserClient();
    if (!client) return;

    let active = true;
    void client.auth.getUser().then(({ data }) => {
      if (active) setEmail(data.user?.email ?? null);
    });
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (active) setEmail(session?.user.email ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    const client = createSupabaseBrowserClient();
    if (!client) return;

    setPending(true);
    const { error } = await client.auth.signOut();
    setPending(false);
    if (error) return;

    setEmail(null);
    router.replace("/login");
    router.refresh();
  };

  if (!configured) {
    return (
      <Link
        href="/login"
        aria-label="Login"
        className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
        title="Supabase ist noch nicht konfiguriert"
      >
        <LogIn className="h-4 w-4" />
        <span className="hidden sm:inline">Login</span>
      </Link>
    );
  }

  if (!email) {
    return (
      <Link
        href="/login"
        aria-label="Login"
        className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
      >
        <LogIn className="h-4 w-4" />
        <span className="hidden sm:inline">Login</span>
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={pending}
      aria-label={pending ? "Abmeldung läuft" : "Logout"}
      className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-600 hover:bg-zinc-100 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800"
      title={email}
    >
      <LogOut className="h-4 w-4" />
      <span className="hidden sm:inline">{pending ? "Abmelden …" : "Logout"}</span>
    </button>
  );
}
