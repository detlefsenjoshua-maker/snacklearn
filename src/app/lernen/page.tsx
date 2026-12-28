"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { UnitCard } from "@/components/lernen/UnitCard";
import { AddUnitForm } from "@/components/lernen/AddUnitForm";
import { Quiz } from "@/components/lernen/Quiz";
import { FlashCards } from "@/components/lernen/FlashCards";
import { SnackHop } from "@/components/lernen/SnackHop";
import { LearningManager } from "@/components/lernen/LearningManager";
import { BookOpen, Brain, Flame, Layers, Settings2 } from "lucide-react";

type Tab = "einheiten" | "quiz" | "wiederholung" | "snack-hop" | "verwalten";

function LernenContent() {
  const searchParams = useSearchParams();
  const initialTab: Tab =
    searchParams.get("modus") === "wiederholung" ? "wiederholung" : "einheiten";
  const [tab, setTab] = useState<Tab>(initialTab);
  const { units, subjects, preferredUnitDuration, setPreferredUnitDuration } =
    useAppStore();
  const [subjectFilter, setSubjectFilter] = useState<string>("");

  const filteredUnits = subjectFilter
    ? units.filter((u) => u.subjectId === subjectFilter)
    : units;

  const tabs = [
    { id: "einheiten" as Tab, label: "Lerneinheiten", icon: BookOpen },
    { id: "quiz" as Tab, label: "Quiz", icon: Brain },
    { id: "wiederholung" as Tab, label: "Wiederholung", icon: Layers },
    { id: "snack-hop" as Tab, label: "Snack Hop", icon: Flame },
    { id: "verwalten" as Tab, label: "Verwalten", icon: Settings2 },
  ];

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, id: Tab) => {
    const currentIndex = tabs.findIndex((tabItem) => tabItem.id === id);
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % tabs.length;
    if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = tabs.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    const nextTab = tabs[nextIndex].id;
    setTab(nextTab);
    document.getElementById(`tab-${nextTab}`)?.focus();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Lernen</h1>
          <p className="mt-1 text-zinc-500">
            Kurze Häppchen, Active Recall und Spaced Repetition – genau das
            Richtige für zwischendurch.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-zinc-500">Standard-Dauer:</span>
          <div className="flex rounded-lg border border-zinc-300 text-xs dark:border-zinc-700">
            <button
              onClick={() => setPreferredUnitDuration(5)}
              className={`rounded-l-lg px-3 py-1.5 font-medium transition-colors ${
                preferredUnitDuration === 5
                  ? "bg-amber-400 text-amber-950"
                  : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              5 Min
            </button>
            <button
              onClick={() => setPreferredUnitDuration(10)}
              className={`rounded-r-lg px-3 py-1.5 font-medium transition-colors ${
                preferredUnitDuration === 10
                  ? "bg-amber-400 text-amber-950"
                  : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              10 Min
            </button>
          </div>
        </div>
      </div>

      <div role="tablist" aria-label="Lernmodi" className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800 sm:flex">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            onKeyDown={(event) => handleTabKeyDown(event, id)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === id
                ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-900 dark:text-zinc-100"
                : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
      {tab === "einheiten" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <label htmlFor="filter" className="text-sm text-zinc-500">
              Fach:
            </label>
            <select
              id="filter"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-800"
            >
              <option value="">Alle Fächer</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {filteredUnits.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <BookOpen className="mx-auto mb-3 h-10 w-10 text-zinc-300" />
              <p className="text-zinc-500">
                Noch keine Lerneinheiten. Lege unten eine neue Einheit manuell an.
                Hochgeladene Unterlagen werden nicht automatisch zu Kursen verarbeitet.
              </p>
            </div>
          ) : (
            filteredUnits.map((unit) => <UnitCard key={unit.id} unit={unit} />)
          )}

          <AddUnitForm />
        </div>
      )}

      {tab === "quiz" && <Quiz />}
      {tab === "wiederholung" && <FlashCards />}
      {tab === "snack-hop" && <SnackHop />}
      {tab === "verwalten" && <LearningManager />}
      </div>
    </div>
  );
}

export default function LernenPage() {
  return (
    <Suspense>
      <LernenContent />
    </Suspense>
  );
}
