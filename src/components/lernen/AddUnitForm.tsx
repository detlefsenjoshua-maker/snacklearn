"use client";

import { useState } from "react";
import { useAppStore } from "@/lib/store";
import type { UnitDiagramKind, UnitDuration } from "@/lib/types";
import { unitDiagramKinds, unitDiagramLabels } from "@/lib/learning-media";
import { buildManualCourseDraft } from "@/lib/manual-course";
import { Plus, X } from "lucide-react";

export function AddUnitForm() {
  const { subjects, preferredUnitDuration, addGeneratedCourse } = useAppStore();
  const [open, setOpen] = useState(false);
  const [subjectId, setSubjectId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [duration, setDuration] = useState<UnitDuration>(preferredUnitDuration);
  const [diagram, setDiagram] = useState<UnitDiagramKind | "">("");
  const [question, setQuestion] = useState("");
  const [correctAnswer, setCorrectAnswer] = useState("");
  const [wrongAnswersText, setWrongAnswersText] = useState("");
  const [explanation, setExplanation] = useState("");
  const [misconception, setMisconception] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subjectId) return;

    setFormError(null);
    try {
      const draft = buildManualCourseDraft({
        title,
        description,
        content,
        diagram: diagram || undefined,
        question,
        correctAnswer,
        wrongAnswersText,
        explanation,
        misconception,
      });
      addGeneratedCourse(subjectId, duration, draft);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Die Lerneinheit konnte nicht angelegt werden.");
      return;
    }

    setTitle("");
    setDescription("");
    setContent("");
    setDiagram("");
    setQuestion("");
    setCorrectAnswer("");
    setWrongAnswersText("");
    setExplanation("");
    setMisconception("");
    setSubjectId("");
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-zinc-300 p-4 text-zinc-500 transition-colors hover:border-amber-400 hover:text-amber-600 dark:border-zinc-700"
      >
        <Plus className="h-5 w-5" />
        Neue Lerneinheit anlegen
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">Neue Lerneinheit</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Formular schließen"
          className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="mb-4 text-xs text-zinc-500">
        Manuelle Eingabe: Deine Inhalte werden ohne KI übernommen.
      </p>

      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="unit-subject" className="mb-1 block text-sm text-zinc-500">
              Fach
            </label>
            <select
              id="unit-subject"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              required
            >
              <option value="">Wählen …</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="mb-1 block text-sm text-zinc-500">Dauer</span>
            <div className="flex rounded-lg border border-zinc-300 text-sm dark:border-zinc-700">
              <button
                type="button"
                aria-pressed={duration === 5}
                onClick={() => setDuration(5)}
                className={`flex-1 rounded-l-lg px-3 py-2 font-medium transition-colors ${
                  duration === 5
                    ? "bg-amber-400 text-amber-950"
                    : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                5 Min
              </button>
              <button
                type="button"
                aria-pressed={duration === 10}
                onClick={() => setDuration(10)}
                className={`flex-1 rounded-r-lg px-3 py-2 font-medium transition-colors ${
                  duration === 10
                    ? "bg-amber-400 text-amber-950"
                    : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                10 Min
              </button>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="unit-diagram" className="mb-1 block text-sm text-zinc-500">
            Lernschema
          </label>
          <select
            id="unit-diagram"
            value={diagram}
            onChange={(event) => setDiagram(event.target.value as UnitDiagramKind | "")}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          >
            <option value="">Automatisch aus dem Inhalt erkennen</option>
            {unitDiagramKinds.map((kind) => (
              <option key={kind} value={kind}>{unitDiagramLabels[kind]}</option>
            ))}
          </select>
          <p className="mt-1 text-xs text-zinc-400">
            Beschriftetes lokales SVG-Lernschema, keine KI-Bildgenerierung.
          </p>
        </div>

        <div>
          <label htmlFor="unit-title" className="mb-1 block text-sm text-zinc-500">
            Titel
          </label>
          <input
            id="unit-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="z.B. Die sechs Stufen der Bedarfsermittlung"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
            required
          />
        </div>

        <div>
          <label htmlFor="unit-desc" className="mb-1 block text-sm text-zinc-500">
            Kurzbeschreibung
          </label>
          <input
            id="unit-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Worum geht es in dieser Einheit?"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          />
        </div>

        <div>
          <label htmlFor="unit-content" className="mb-1 block text-sm text-zinc-500">
            Inhalt
          </label>
          <textarea
            id="unit-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Der Lerninhalt der Einheit …"
            rows={4}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          />
        </div>

        <fieldset className="space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-700">
          <legend className="px-1 text-sm font-medium">Optional: eine Quizfrage</legend>
          <p className="text-xs text-zinc-500">
            Für das Quiz und Snack Hop kannst du direkt eine Frage mit genau drei falschen Antworten anlegen.
          </p>
          <div>
            <label htmlFor="unit-question" className="mb-1 block text-sm text-zinc-500">Frage</label>
            <textarea
              id="unit-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              rows={2}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>
          <div>
            <label htmlFor="unit-correct-answer" className="mb-1 block text-sm text-zinc-500">
              Richtige Antwort
            </label>
            <input
              id="unit-correct-answer"
              value={correctAnswer}
              onChange={(event) => setCorrectAnswer(event.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>
          <div>
            <label htmlFor="unit-wrong-answers" className="mb-1 block text-sm text-zinc-500">
              Drei falsche Antworten (eine pro Zeile)
            </label>
            <textarea
              id="unit-wrong-answers"
              value={wrongAnswersText}
              onChange={(event) => setWrongAnswersText(event.target.value)}
              rows={3}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>
          <div>
            <label htmlFor="unit-explanation" className="mb-1 block text-sm text-zinc-500">
              Erklärung
            </label>
            <textarea
              id="unit-explanation"
              value={explanation}
              onChange={(event) => setExplanation(event.target.value)}
              rows={2}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>
          <div>
            <label htmlFor="unit-misconception" className="mb-1 block text-sm text-zinc-500">
              Typischer Denkfehler (optional)
            </label>
            <input
              id="unit-misconception"
              value={misconception}
              onChange={(event) => setMisconception(event.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>
        </fieldset>

        {formError && <p role="alert" className="text-sm text-rose-600">{formError}</p>}

        <button
          type="submit"
          disabled={!title.trim() || !subjectId}
          className="w-full rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950 transition-colors hover:bg-amber-500 disabled:opacity-50"
        >
          Einheit anlegen
        </button>
      </div>
    </form>
  );
}
