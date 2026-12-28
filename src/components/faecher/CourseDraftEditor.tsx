"use client";

import type {
  GeneratedCourseDraft,
  GeneratedQuestionDraft,
  GeneratedReviewCardDraft,
  GeneratedUnitDraft,
} from "@/lib/course-generation";
import type { AIUsage } from "@/lib/ai-generation";

interface CourseDraftEditorProps {
  draft: GeneratedCourseDraft;
  providerId: string;
  isLive: boolean;
  usage: AIUsage;
  saving: boolean;
  onChange: (draft: GeneratedCourseDraft) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function CourseDraftEditor({
  draft,
  providerId,
  isLive,
  usage,
  saving,
  onChange,
  onSave,
  onCancel,
}: CourseDraftEditorProps) {
  const updateUnit = (index: number, patch: Partial<GeneratedUnitDraft>) => {
    onChange({
      ...draft,
      units: draft.units.map((unit, unitIndex) => unitIndex === index ? { ...unit, ...patch } : unit),
    });
  };
  const moveUnit = (index: number, target: number) => {
    if (target < 0 || target >= draft.units.length) return;
    const units = [...draft.units];
    const [unit] = units.splice(index, 1);
    units.splice(target, 0, unit);
    onChange({ ...draft, units });
  };
  const removeUnit = (key: string) => {
    onChange({
      units: draft.units.filter((unit) => unit.key !== key),
      questions: draft.questions.filter((question) => question.unitKey !== key),
      reviewCards: draft.reviewCards.filter((card) => card.unitKey !== key),
    });
  };
  const updateQuestion = (index: number, patch: Partial<GeneratedQuestionDraft>) => {
    onChange({
      ...draft,
      questions: draft.questions.map((question, questionIndex) =>
        questionIndex === index ? { ...question, ...patch } : question
      ),
    });
  };
  const updateCard = (index: number, patch: Partial<GeneratedReviewCardDraft>) => {
    onChange({
      ...draft,
      reviewCards: draft.reviewCards.map((card, cardIndex) =>
        cardIndex === index ? { ...card, ...patch } : card
      ),
    });
  };

  return (
    <div className="mt-6 space-y-5 border-t border-zinc-200 pt-6 dark:border-zinc-800">
      <div>
        <h3 className="text-base font-semibold">Bearbeitbarer Entwurf</h3>
        <p className="mt-1 text-sm text-zinc-500">
          {isLive
            ? `Echter Mistral-Entwurf über ${providerId}. Bitte vor dem Speichern fachlich prüfen.`
            : "Demo-Entwurf ohne echte KI und ohne externe API-Kosten. Nicht als fachlich geprüften ISA-Kurs verwenden."}
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          {usage.measured ? "Gemessene" : "Demo-"}Nutzung: {usage.inputTokens} Eingabe- und {usage.outputTokens} Ausgabe-Token
          {usage.costUsd === null ? ", keine Kostenangabe" : `, ${usage.costUsd} USD`}.
        </p>
      </div>

      {draft.units.map((unit, unitIndex) => {
        const questions = draft.questions.filter((question) => question.unitKey === unit.key);
        const cards = draft.reviewCards.filter((card) => card.unitKey === unit.key);
        return (
          <section key={unit.key} className="space-y-4 rounded-xl border border-zinc-200 p-4 dark:border-zinc-700">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold">Einheit {unitIndex + 1}</h4>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => moveUnit(unitIndex, unitIndex - 1)} disabled={unitIndex === 0} className="rounded-lg border border-zinc-300 px-2 py-1 text-xs disabled:opacity-40 dark:border-zinc-700" aria-label={`Einheit ${unitIndex + 1} nach oben`}>Nach oben</button>
                <button type="button" onClick={() => moveUnit(unitIndex, unitIndex + 1)} disabled={unitIndex === draft.units.length - 1} className="rounded-lg border border-zinc-300 px-2 py-1 text-xs disabled:opacity-40 dark:border-zinc-700" aria-label={`Einheit ${unitIndex + 1} nach unten`}>Nach unten</button>
                <button type="button" onClick={() => removeUnit(unit.key)} className="rounded-lg border border-rose-300 px-2 py-1 text-xs text-rose-600" aria-label={`Einheit ${unitIndex + 1} entfernen`}>Entfernen</button>
              </div>
            </div>
            <div>
              <label htmlFor={`draft-unit-${unitIndex}-title`} className="mb-1 block text-sm font-medium">Titel</label>
              <input id={`draft-unit-${unitIndex}-title`} value={unit.title} onChange={(event) => updateUnit(unitIndex, { title: event.target.value })} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800" />
            </div>
            <div>
              <label htmlFor={`draft-unit-${unitIndex}-description`} className="mb-1 block text-sm font-medium">Kurzbeschreibung</label>
              <textarea id={`draft-unit-${unitIndex}-description`} value={unit.description} onChange={(event) => updateUnit(unitIndex, { description: event.target.value })} rows={2} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800" />
            </div>
            <div>
              <label htmlFor={`draft-unit-${unitIndex}-content`} className="mb-1 block text-sm font-medium">Lerninhalt</label>
              <textarea id={`draft-unit-${unitIndex}-content`} value={unit.content} onChange={(event) => updateUnit(unitIndex, { content: event.target.value })} rows={8} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800" />
            </div>

            {questions.map((question) => {
              const questionIndex = draft.questions.indexOf(question);
              const localIndex = questions.indexOf(question);
              return (
                <div key={`${unit.key}-question-${questionIndex}`} className="space-y-3 rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800/60">
                  <div className="flex items-center justify-between gap-2">
                    <h5 className="text-sm font-semibold">Quizfrage {localIndex + 1}</h5>
                    <button type="button" onClick={() => onChange({ ...draft, questions: draft.questions.filter((_, index) => index !== questionIndex) })} className="text-xs text-rose-600" aria-label={`Quizfrage ${localIndex + 1} zu Einheit ${unitIndex + 1} entfernen`}>Frage entfernen</button>
                  </div>
                  <div>
                    <label htmlFor={`draft-question-${questionIndex}`} className="mb-1 block text-xs font-medium">Frage</label>
                    <textarea id={`draft-question-${questionIndex}`} value={question.question} onChange={(event) => updateQuestion(questionIndex, { question: event.target.value })} rows={2} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800" />
                  </div>
                  <div>
                    <label htmlFor={`draft-answer-${questionIndex}`} className="mb-1 block text-xs font-medium">Richtige Antwort</label>
                    <textarea id={`draft-answer-${questionIndex}`} value={question.correctAnswer} onChange={(event) => updateQuestion(questionIndex, { correctAnswer: event.target.value })} rows={2} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800" />
                  </div>
                  <div>
                    <label htmlFor={`draft-wrong-${questionIndex}`} className="mb-1 block text-xs font-medium">Drei falsche Antworten, eine pro Zeile</label>
                    <textarea id={`draft-wrong-${questionIndex}`} value={question.wrongAnswers.join("\n")} onChange={(event) => updateQuestion(questionIndex, { wrongAnswers: event.target.value.split("\n") })} rows={3} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800" />
                  </div>
                  <div>
                    <label htmlFor={`draft-explanation-${questionIndex}`} className="mb-1 block text-xs font-medium">Erklärung</label>
                    <textarea id={`draft-explanation-${questionIndex}`} value={question.explanation} onChange={(event) => updateQuestion(questionIndex, { explanation: event.target.value })} rows={2} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800" />
                  </div>
                  <div>
                    <label htmlFor={`draft-misconception-${questionIndex}`} className="mb-1 block text-xs font-medium">Denkfehler-Hinweis (optional)</label>
                    <input id={`draft-misconception-${questionIndex}`} value={question.misconception ?? ""} onChange={(event) => updateQuestion(questionIndex, { misconception: event.target.value.trim() ? event.target.value : undefined })} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800" />
                  </div>
                </div>
              );
            })}
            <button type="button" onClick={() => onChange({ ...draft, questions: [...draft.questions, { unitKey: unit.key, question: "", correctAnswer: "", wrongAnswers: ["", "", ""], explanation: "" }] })} className="rounded-lg border border-zinc-300 px-3 py-2 text-xs dark:border-zinc-700" aria-label={`Quizfrage zu Einheit ${unitIndex + 1} hinzufügen`}>Quizfrage hinzufügen</button>

            {cards.map((card) => {
              const cardIndex = draft.reviewCards.indexOf(card);
              const localIndex = cards.indexOf(card);
              return (
                <div key={`${unit.key}-card-${cardIndex}`} className="space-y-3 rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800/60">
                  <div className="flex items-center justify-between gap-2">
                    <h5 className="text-sm font-semibold">Wiederholungskarte {localIndex + 1}</h5>
                    <button type="button" onClick={() => onChange({ ...draft, reviewCards: draft.reviewCards.filter((_, index) => index !== cardIndex) })} className="text-xs text-rose-600" aria-label={`Wiederholungskarte ${localIndex + 1} zu Einheit ${unitIndex + 1} entfernen`}>Karte entfernen</button>
                  </div>
                  <div>
                    <label htmlFor={`draft-card-front-${cardIndex}`} className="mb-1 block text-xs font-medium">Kartenfrage</label>
                    <textarea id={`draft-card-front-${cardIndex}`} value={card.front} onChange={(event) => updateCard(cardIndex, { front: event.target.value })} rows={2} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800" />
                  </div>
                  <div>
                    <label htmlFor={`draft-card-back-${cardIndex}`} className="mb-1 block text-xs font-medium">Kartenantwort</label>
                    <textarea id={`draft-card-back-${cardIndex}`} value={card.back} onChange={(event) => updateCard(cardIndex, { back: event.target.value })} rows={2} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800" />
                  </div>
                </div>
              );
            })}
            <button type="button" onClick={() => onChange({ ...draft, reviewCards: [...draft.reviewCards, { unitKey: unit.key, front: "", back: "" }] })} className="rounded-lg border border-zinc-300 px-3 py-2 text-xs dark:border-zinc-700" aria-label={`Wiederholungskarte zu Einheit ${unitIndex + 1} hinzufügen`}>Wiederholungskarte hinzufügen</button>
          </section>
        );
      })}

      <button type="button" onClick={() => onChange({ ...draft, units: [...draft.units, { key: crypto.randomUUID(), title: "", description: "", content: "" }] })} className="rounded-lg border border-dashed border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700">Lerneinheit hinzufügen</button>
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={saving} onClick={onSave} className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-500 disabled:opacity-50">{saving ? "Speichern läuft …" : "Entwurf speichern"}</button>
        <button type="button" disabled={saving} onClick={onCancel} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700">Entwurf verwerfen</button>
      </div>
    </div>
  );
}
