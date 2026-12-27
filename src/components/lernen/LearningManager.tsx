"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Brain,
  Copy,
  Layers,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import {
  findLearningDuplicates,
  matchesLearningSearch,
} from "@/lib/learning-management";
import { unitDiagramKinds, unitDiagramLabels } from "@/lib/learning-media";
import { useAppStore } from "@/lib/store";
import type {
  LearningUnit,
  QuizQuestion,
  ReviewCard,
  Subject,
  UnitDiagramKind,
  UnitDuration,
} from "@/lib/types";

type ManagementKind = "unit" | "question" | "card";
type KindFilter = "all" | ManagementKind;

interface EditingTarget {
  kind: ManagementKind;
  id: string;
}

interface EditFormProps {
  onCancel: () => void;
  onSaved: (message: string) => void;
}

const inputClass = "mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800";
const labelClass = "block text-xs font-medium text-zinc-500";
const secondaryButtonClass = "rounded-lg border border-zinc-300 px-3 py-2 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800";

function UnitEditForm({ unit, onCancel, onSaved }: EditFormProps & { unit: LearningUnit }) {
  const { subjects, updateUnit } = useAppStore();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const diagram = String(data.get("diagram") ?? "");
    setError(null);
    try {
      updateUnit(unit.id, {
        subjectId: String(data.get("subjectId") ?? ""),
        title: String(data.get("title") ?? ""),
        description: String(data.get("description") ?? ""),
        content: String(data.get("content") ?? ""),
        duration: Number(data.get("duration")) as UnitDuration,
        diagram: diagram ? diagram as UnitDiagramKind : undefined,
      });
      onSaved("Lerneinheit aktualisiert.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Die Einheit konnte nicht aktualisiert werden.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-800/50">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          Fach
          <select name="subjectId" defaultValue={unit.subjectId} className={inputClass} required>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>{subject.name}</option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Dauer
          <select name="duration" defaultValue={unit.duration} className={inputClass}>
            <option value={5}>5 Minuten</option>
            <option value={10}>10 Minuten</option>
          </select>
        </label>
      </div>
      <label className={labelClass}>
        Titel
        <input name="title" defaultValue={unit.title} maxLength={300} className={inputClass} required />
      </label>
      <label className={labelClass}>
        Kurzbeschreibung
        <input name="description" defaultValue={unit.description} maxLength={1000} className={inputClass} />
      </label>
      <label className={labelClass}>
        Inhalt
        <textarea name="content" defaultValue={unit.content} rows={6} maxLength={50000} className={inputClass} required />
      </label>
      <label className={labelClass}>
        Lernschema
        <select name="diagram" defaultValue={unit.diagram ?? ""} className={inputClass}>
          <option value="">Kein Lernschema</option>
          {unitDiagramKinds.map((kind) => (
            <option key={kind} value={kind}>{unitDiagramLabels[kind]}</option>
          ))}
        </select>
      </label>
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="rounded-lg bg-amber-400 px-3 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-500">
          Änderungen speichern
        </button>
        <button type="button" onClick={onCancel} className={secondaryButtonClass}>Abbrechen</button>
      </div>
    </form>
  );
}

function QuestionEditForm({ question, onCancel, onSaved }: EditFormProps & { question: QuizQuestion }) {
  const updateQuestion = useAppStore((state) => state.updateQuestion);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError(null);
    try {
      updateQuestion(question.id, {
        question: String(data.get("question") ?? ""),
        correctAnswer: String(data.get("correctAnswer") ?? ""),
        wrongAnswersText: String(data.get("wrongAnswersText") ?? ""),
        explanation: String(data.get("explanation") ?? ""),
        misconception: String(data.get("misconception") ?? ""),
      });
      onSaved("Quizfrage aktualisiert.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Die Quizfrage konnte nicht aktualisiert werden.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-800/50">
      <label className={labelClass}>
        Frage
        <textarea name="question" defaultValue={question.question} rows={3} maxLength={2000} className={inputClass} required />
      </label>
      <label className={labelClass}>
        Richtige Antwort
        <textarea name="correctAnswer" defaultValue={question.correctAnswer} rows={2} maxLength={5000} className={inputClass} required />
      </label>
      <label className={labelClass}>
        Drei falsche Antworten (eine pro Zeile)
        <textarea name="wrongAnswersText" defaultValue={question.wrongAnswers.join("\n")} rows={3} maxLength={15000} className={inputClass} required />
      </label>
      <label className={labelClass}>
        Erklärung
        <textarea name="explanation" defaultValue={question.explanation} rows={3} maxLength={5000} className={inputClass} required />
      </label>
      <label className={labelClass}>
        Typischer Denkfehler (optional)
        <textarea name="misconception" defaultValue={question.misconception ?? ""} rows={2} maxLength={1000} className={inputClass} />
      </label>
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="rounded-lg bg-amber-400 px-3 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-500">
          Änderungen speichern
        </button>
        <button type="button" onClick={onCancel} className={secondaryButtonClass}>Abbrechen</button>
      </div>
    </form>
  );
}

function ReviewCardEditForm({ card, onCancel, onSaved }: EditFormProps & { card: ReviewCard }) {
  const updateReviewCard = useAppStore((state) => state.updateReviewCard);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError(null);
    try {
      updateReviewCard(card.id, {
        front: String(data.get("front") ?? ""),
        back: String(data.get("back") ?? ""),
      });
      onSaved("Wiederholungskarte aktualisiert.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Die Karte konnte nicht aktualisiert werden.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-800/50">
      <label className={labelClass}>
        Kartenfrage
        <textarea name="front" defaultValue={card.front} rows={3} maxLength={5000} className={inputClass} required />
      </label>
      <label className={labelClass}>
        Kartenantwort
        <textarea name="back" defaultValue={card.back} rows={4} maxLength={5000} className={inputClass} required />
      </label>
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="rounded-lg bg-amber-400 px-3 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-500">
          Änderungen speichern
        </button>
        <button type="button" onClick={onCancel} className={secondaryButtonClass}>Abbrechen</button>
      </div>
    </form>
  );
}

function SubjectBadge({ subject }: { subject?: Subject }) {
  if (!subject) return null;
  return (
    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
      {subject.shortName}
    </span>
  );
}

export function LearningManager() {
  const {
    units,
    questions,
    reviewCards,
    files,
    subjects,
    removeUnit,
    removeQuestion,
    removeReviewCard,
  } = useAppStore();
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [duplicatesOnly, setDuplicatesOnly] = useState(false);
  const [editing, setEditing] = useState<EditingTarget | null>(null);
  const [deleting, setDeleting] = useState<EditingTarget | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const duplicates = useMemo(
    () => findLearningDuplicates({ units, questions, reviewCards, files }),
    [units, questions, reviewCards, files]
  );

  const subjectName = (id: string) => subjects.find((subject) => subject.id === id)?.name ?? "";
  const unitForQuestion = (question: QuizQuestion) => units.find((unit) => unit.id === question.unitId);
  const unitForCard = (card: ReviewCard) => units.find((unit) => unit.id === card.unitId);
  const matchesSubject = (subjectId: string) => !subjectFilter || subjectId === subjectFilter;
  const matchesDuplicates = (kind: ManagementKind, id: string) => {
    if (!duplicatesOnly) return true;
    const ids = kind === "unit" ? duplicates.units : kind === "question" ? duplicates.questions : duplicates.reviewCards;
    return ids.has(id);
  };

  const visibleUnits = units.filter((unit) =>
    (kindFilter === "all" || kindFilter === "unit") &&
    matchesSubject(unit.subjectId) &&
    matchesDuplicates("unit", unit.id) &&
    matchesLearningSearch(
      [unit.title, unit.description, unit.content, subjectName(unit.subjectId)].join(" "),
      query
    )
  );
  const visibleQuestions = questions.filter((question) => {
    const unit = unitForQuestion(question);
    return (kindFilter === "all" || kindFilter === "question") &&
      matchesSubject(unit?.subjectId ?? "") &&
      matchesDuplicates("question", question.id) &&
      matchesLearningSearch(
        [question.question, question.correctAnswer, question.wrongAnswers.join(" "), question.explanation, unit?.title ?? ""].join(" "),
        query
      );
  });
  const visibleCards = reviewCards.filter((card) => {
    const unit = unitForCard(card);
    return (kindFilter === "all" || kindFilter === "card") &&
      matchesSubject(card.subjectId) &&
      matchesDuplicates("card", card.id) &&
      matchesLearningSearch([card.front, card.back, unit?.title ?? "", subjectName(card.subjectId)].join(" "), query);
  });
  const resultCount = visibleUnits.length + visibleQuestions.length + visibleCards.length;
  const duplicateCount = duplicates.units.size + duplicates.questions.size + duplicates.reviewCards.size;

  const startEditing = (kind: ManagementKind, id: string) => {
    setEditing({ kind, id });
    setDeleting(null);
    setMessage(null);
  };
  const startDeleting = (kind: ManagementKind, id: string) => {
    setDeleting({ kind, id });
    setEditing(null);
    setMessage(null);
  };
  const saved = (text: string) => {
    setEditing(null);
    setMessage(`${text} Generierte Lernpläne bitte bei Bedarf neu erstellen.`);
  };
  const confirmDelete = (kind: ManagementKind, id: string) => {
    if (kind === "unit") removeUnit(id);
    if (kind === "question") removeQuestion(id);
    if (kind === "card") removeReviewCard(id);
    setDeleting(null);
    setMessage(kind === "question"
      ? "Quizfrage gelöscht. Gemessene Lernzeit und Kalendertermine bleiben erhalten."
      : "Inhalt gelöscht. Gemessene Lernzeit und manuelle Kalendertermine bleiben erhalten.");
  };
  const resetFilters = () => {
    setQuery("");
    setSubjectFilter("");
    setKindFilter("all");
    setDuplicatesOnly(false);
  };

  const actions = (kind: ManagementKind, id: string, title: string, label: string) => (
    <div className="flex shrink-0 flex-wrap gap-1">
      <button
        type="button"
        onClick={() => startEditing(kind, id)}
        aria-label={`${label} „${title}“ bearbeiten`}
        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
      >
        <Pencil className="h-3.5 w-3.5" /> Bearbeiten
      </button>
      <button
        type="button"
        onClick={() => startDeleting(kind, id)}
        aria-label={`${label} „${title}“ löschen`}
        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-zinc-600 hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-300 dark:hover:bg-rose-950"
      >
        <Trash2 className="h-3.5 w-3.5" /> Löschen
      </button>
    </div>
  );

  const duplicateBadge = (kind: ManagementKind, id: string) => {
    const ids = kind === "unit" ? duplicates.units : kind === "question" ? duplicates.questions : duplicates.reviewCards;
    if (!ids.has(id)) return null;
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">
        <Copy className="h-3 w-3" /> Mögliches Duplikat
      </span>
    );
  };

  const deleteConfirmation = (kind: ManagementKind, id: string) => {
    if (deleting?.kind !== kind || deleting.id !== id) return null;
    return (
      <div role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
        <p>
          {kind === "unit"
            ? "Auch zugehörige Quizfragen, Karten, Quizversuche und eindeutig verknüpfte generierte Lernplantermine werden gelöscht. Gemessene Lernzeit und manuelle Kalendertermine bleiben erhalten."
            : kind === "question"
              ? "Zugehörige Quizversuche werden ebenfalls gelöscht. Gemessene Lernzeit bleibt erhalten."
              : "Diese Wiederholungskarte und eindeutig verknüpfte generierte Lernplantermine werden dauerhaft gelöscht. Gemessene Lernzeit und manuelle Kalendertermine bleiben erhalten."}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => confirmDelete(kind, id)} className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700">
            Endgültig löschen
          </button>
          <button type="button" onClick={() => setDeleting(null)} className={secondaryButtonClass}>Abbrechen</button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <section aria-labelledby="management-filter-title" className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 id="management-filter-title" className="flex items-center gap-2 font-semibold">
          <Search className="h-5 w-5 text-amber-500" /> Inhalte suchen und filtern
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Korrigiere eigene Inhalte ohne KI. Duplikate werden gemeldet, aber nie automatisch gelöscht. Erstelle generierte Lernpläne nach Korrekturen neu.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className={labelClass}>
            Suchbegriff
            <input
              id="management-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Titel, Inhalt, Frage …"
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Fach
            <select id="management-subject" value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)} className={inputClass}>
              <option value="">Alle Fächer</option>
              {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
            </select>
          </label>
          <label className={labelClass}>
            Inhaltstyp
            <select id="management-kind" value={kindFilter} onChange={(event) => setKindFilter(event.target.value as KindFilter)} className={inputClass}>
              <option value="all">Alle Inhalte</option>
              <option value="unit">Lerneinheiten</option>
              <option value="question">Quizfragen</option>
              <option value="card">Wiederholungskarten</option>
            </select>
          </label>
          <label className="flex items-end gap-2 pb-2 text-sm text-zinc-600 dark:text-zinc-300">
            <input
              id="management-duplicates"
              type="checkbox"
              checked={duplicatesOnly}
              onChange={(event) => setDuplicatesOnly(event.target.checked)}
              className="h-4 w-4 rounded border-zinc-300"
            />
            Nur Duplikate ({duplicateCount})
          </label>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 text-xs text-zinc-500">
          <span aria-live="polite">{resultCount} Treffer</span>
          {(query || subjectFilter || kindFilter !== "all" || duplicatesOnly) && (
            <button type="button" onClick={resetFilters} className="font-medium text-amber-700 underline underline-offset-2 dark:text-amber-400">
              Filter zurücksetzen
            </button>
          )}
        </div>
      </section>

      {message && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950/30 dark:text-green-200">{message}</p>}

      {resultCount === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <Search className="mx-auto mb-3 h-10 w-10 text-zinc-300" />
          <p className="text-zinc-500">Keine Inhalte entsprechen dieser Auswahl.</p>
          <button type="button" onClick={resetFilters} className="mt-3 text-sm font-medium text-amber-700 underline dark:text-amber-400">
            Alle Inhalte anzeigen
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {visibleUnits.length > 0 && (
            <section aria-labelledby="manage-units-title" className="space-y-3">
              <h2 id="manage-units-title" className="flex items-center gap-2 font-semibold"><BookOpen className="h-5 w-5 text-amber-500" /> Lerneinheiten ({visibleUnits.length})</h2>
              {visibleUnits.map((unit) => (
                <article key={unit.id} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <SubjectBadge subject={subjects.find((subject) => subject.id === unit.subjectId)} />
                        {duplicateBadge("unit", unit.id)}
                      </div>
                      <h3 className="font-semibold">{unit.title}</h3>
                      <p className="mt-1 text-sm text-zinc-500">{unit.description}</p>
                    </div>
                    {actions("unit", unit.id, unit.title, "Lerneinheit")}
                  </div>
                  {editing?.kind === "unit" && editing.id === unit.id && (
                    <UnitEditForm key={unit.id} unit={unit} onCancel={() => setEditing(null)} onSaved={saved} />
                  )}
                  {deleteConfirmation("unit", unit.id)}
                </article>
              ))}
            </section>
          )}

          {visibleQuestions.length > 0 && (
            <section aria-labelledby="manage-questions-title" className="space-y-3">
              <h2 id="manage-questions-title" className="flex items-center gap-2 font-semibold"><Brain className="h-5 w-5 text-violet-500" /> Quizfragen ({visibleQuestions.length})</h2>
              {visibleQuestions.map((question) => {
                const unit = unitForQuestion(question);
                return (
                  <article key={question.id} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <SubjectBadge subject={subjects.find((subject) => subject.id === unit?.subjectId)} />
                          {duplicateBadge("question", question.id)}
                        </div>
                        <h3 className="font-semibold">{question.question}</h3>
                        <p className="mt-1 text-sm text-zinc-500">{unit?.title ?? "Verknüpfte Einheit fehlt"}</p>
                      </div>
                      {actions("question", question.id, question.question, "Quizfrage")}
                    </div>
                    {editing?.kind === "question" && editing.id === question.id && (
                      <QuestionEditForm key={question.id} question={question} onCancel={() => setEditing(null)} onSaved={saved} />
                    )}
                    {deleteConfirmation("question", question.id)}
                  </article>
                );
              })}
            </section>
          )}

          {visibleCards.length > 0 && (
            <section aria-labelledby="manage-cards-title" className="space-y-3">
              <h2 id="manage-cards-title" className="flex items-center gap-2 font-semibold"><Layers className="h-5 w-5 text-blue-500" /> Wiederholungskarten ({visibleCards.length})</h2>
              {visibleCards.map((card) => (
                <article key={card.id} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <SubjectBadge subject={subjects.find((subject) => subject.id === card.subjectId)} />
                        {duplicateBadge("card", card.id)}
                      </div>
                      <h3 className="font-semibold">{card.front}</h3>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-500">{card.back}</p>
                    </div>
                    {actions("card", card.id, card.front, "Wiederholungskarte")}
                  </div>
                  {editing?.kind === "card" && editing.id === card.id && (
                    <ReviewCardEditForm key={card.id} card={card} onCancel={() => setEditing(null)} onSaved={saved} />
                  )}
                  {deleteConfirmation("card", card.id)}
                </article>
              ))}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
