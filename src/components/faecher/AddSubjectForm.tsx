"use client";

import { useState } from "react";
import { useAppStore } from "@/lib/store";
import type { SubjectColor } from "@/lib/types";
import { Plus, X } from "lucide-react";

const colors: { value: SubjectColor; label: string; class: string }[] = [
  { value: "blue", label: "Blau", class: "bg-blue-500" },
  { value: "green", label: "Grün", class: "bg-green-500" },
  { value: "amber", label: "Amber", class: "bg-amber-500" },
  { value: "rose", label: "Rot", class: "bg-rose-500" },
  { value: "violet", label: "Violett", class: "bg-violet-500" },
  { value: "cyan", label: "Cyan", class: "bg-cyan-500" },
];

export function AddSubjectForm() {
  const addSubject = useAppStore((s) => s.addSubject);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [color, setColor] = useState<SubjectColor>("blue");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addSubject({
      name: name.trim(),
      shortName: shortName.trim() || name.trim().slice(0, 6),
      color,
      progress: 1,
    });
    setName("");
    setShortName("");
    setColor("blue");
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-zinc-300 p-5 text-zinc-500 transition-colors hover:border-amber-400 hover:text-amber-600 dark:border-zinc-700"
      >
        <Plus className="h-5 w-5" />
        Neues Fach hinzufügen
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">Neues Fach</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-3">
        <div>
          <label htmlFor="subject-name" className="mb-1 block text-sm text-zinc-500">
            Name
          </label>
          <input
            id="subject-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="z.B. Investition & Finanzierung"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
            autoFocus
          />
        </div>
        <div>
          <label htmlFor="subject-short" className="mb-1 block text-sm text-zinc-500">
            Kürzel
          </label>
          <input
            id="subject-short"
            type="text"
            value={shortName}
            onChange={(e) => setShortName(e.target.value)}
            placeholder="z.B. INV"
            maxLength={8}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          />
        </div>
        <div>
          <span className="mb-1 block text-sm text-zinc-500">Farbe</span>
          <div className="flex gap-2">
            {colors.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setColor(c.value)}
                className={`h-8 w-8 rounded-full ${c.class} transition-transform ${
                  color === c.value ? "ring-2 ring-zinc-900 ring-offset-2 dark:ring-white dark:ring-offset-zinc-900 scale-110" : ""
                }`}
                aria-label={c.label}
              />
            ))}
          </div>
        </div>
        <button
          type="submit"
          disabled={!name.trim()}
          className="w-full rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950 transition-colors hover:bg-amber-500 disabled:opacity-50"
        >
          Fach anlegen
        </button>
      </div>
    </form>
  );
}
