"use client";

import { useMemo, useState } from "react";
import { Brain, CheckCircle2, RotateCcw, Shuffle, XCircle } from "lucide-react";
import { buildQuizOptions, shuffleItems } from "@/lib/learning-session";
import { useAppStore } from "@/lib/store";
import { useActivePeriod } from "@/lib/use-active-period";

interface AnswerRecord {
  questionId: string;
  selectedAnswer: string;
  correct: boolean;
}

export function Quiz() {
  const { questions, units, subjects, recordQuizAttempt } = useAppStore();
  const [subjectFilter, setSubjectFilter] = useState("");
  const [session, setSession] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [finished, setFinished] = useState(false);

  const filteredQuestions = useMemo(
    () => subjectFilter
      ? questions.filter((question) =>
          units.find((unit) => unit.id === question.unitId)?.subjectId === subjectFilter
        )
      : questions,
    [questions, units, subjectFilter]
  );
  const sessionQuestions = useMemo(
    () => shuffleItems(filteredQuestions, `quiz-${session}`).map((question) => ({
      ...question,
      options: buildQuizOptions(question, `quiz-${session}`),
    })),
    [filteredQuestions, session]
  );
  const currentQuestion = sessionQuestions[currentIndex];
  const currentUnit = units.find((unit) => unit.id === currentQuestion?.unitId);
  const getQuestionSeconds = useActivePeriod(`${session}:${currentIndex}:${currentQuestion?.id ?? "empty"}`);
  const correctCount = answers.filter((answer) => answer.correct).length;
  const incorrectAnswers = answers.flatMap((answer) => {
    const question = sessionQuestions.find((item) => item.id === answer.questionId);
    return question && !answer.correct ? [{ answer, question }] : [];
  });

  const resetAnswers = () => {
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setAnswers([]);
    setFinished(false);
  };

  const startNewSession = () => {
    setSession((value) => value + 1);
    resetAnswers();
  };

  const changeSubject = (value: string) => {
    setSubjectFilter(value);
    setSession((sessionValue) => sessionValue + 1);
    resetAnswers();
  };

  const handleAnswer = (answer: string, answeredAt: number) => {
    if (!currentQuestion || selectedAnswer !== null) return;
    if (currentUnit) {
      recordQuizAttempt({
        questionId: currentQuestion.id,
        unitId: currentQuestion.unitId,
        subjectId: currentUnit.subjectId,
        answeredAt: new Date(answeredAt).toISOString(),
        selectedAnswer: answer,
        correct: answer === currentQuestion.correctAnswer,
        responseSeconds: getQuestionSeconds(answeredAt),
      });
    }
    setSelectedAnswer(answer);
    setAnswers((current) => [
      ...current,
      {
        questionId: currentQuestion.id,
        selectedAnswer: answer,
        correct: answer === currentQuestion.correctAnswer,
      },
    ]);
  };

  const handleNext = () => {
    if (currentIndex + 1 >= sessionQuestions.length) {
      setFinished(true);
    } else {
      setCurrentIndex((index) => index + 1);
      setSelectedAnswer(null);
    }
  };

  const filter = (
    <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div>
        <label htmlFor="quiz-subject" className="mb-1 block text-xs font-medium text-zinc-500">
          Fach für dieses Quiz
        </label>
        <select
          id="quiz-subject"
          value={subjectFilter}
          onChange={(event) => changeSubject(event.target.value)}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
        >
          <option value="">Alle Fächer</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>{subject.name}</option>
          ))}
        </select>
      </div>
      <button
        type="button"
        onClick={startNewSession}
        disabled={sessionQuestions.length === 0}
        className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
      >
        <Shuffle className="h-4 w-4" /> Neu mischen
      </button>
      <span className="ml-auto text-xs text-zinc-500">
        {sessionQuestions.length} Frage{sessionQuestions.length === 1 ? "" : "n"}
      </span>
    </div>
  );

  if (sessionQuestions.length === 0) {
    return (
      <div className="space-y-4">
        {filter}
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <Brain className="mx-auto mb-3 h-10 w-10 text-zinc-300" />
          <p className="text-zinc-500">
            {questions.length === 0
              ? "Noch keine Quizfragen vorhanden. Lege Lerneinheiten mit Quizfragen an."
              : "Für diese Auswahl sind keine Quizfragen vorhanden."}
          </p>
          {questions.length > 0 && subjectFilter && (
            <button type="button" onClick={() => changeSubject("")} className="mt-3 text-sm font-medium text-amber-700 underline">
              Alle Fächer anzeigen
            </button>
          )}
        </div>
      </div>
    );
  }

  if (finished) {
    const total = answers.length;
    const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    return (
      <div className="space-y-4">
        {filter}
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="mb-2 text-xl font-bold">Quiz abgeschlossen!</h3>
          <p className="mb-4 text-zinc-500">
            {correctCount} von {total} richtig ({percentage}%)
          </p>
          <div
            className="mx-auto mb-6 h-3 max-w-xs overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
            role="progressbar"
            aria-label="Quiz-Ergebnis"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percentage}
          >
            <div
              className={`h-full rounded-full ${percentage >= 70 ? "bg-green-500" : percentage >= 40 ? "bg-amber-400" : "bg-rose-500"}`}
              style={{ width: `${percentage}%` }}
            />
          </div>
          <button
            type="button"
            onClick={startNewSession}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-500"
          >
            <RotateCcw className="h-4 w-4" /> Nochmal mischen
          </button>
        </div>

        {incorrectAnswers.length > 0 && (
          <section aria-labelledby="quiz-review-title" className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <h3 id="quiz-review-title" className="mb-3 font-semibold">Diese Fragen wiederholst du am besten</h3>
            <div className="space-y-4">
              {incorrectAnswers.map(({ answer, question }) => (
                <article key={question.id} className="rounded-xl bg-zinc-50 p-4 dark:bg-zinc-800/50">
                  <h4 className="text-sm font-medium">{question.question}</h4>
                  <p className="mt-2 text-xs text-rose-600">Deine Antwort: {answer.selectedAnswer}</p>
                  <p className="mt-1 text-xs text-green-700 dark:text-green-400">Richtig: {question.correctAnswer}</p>
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{question.explanation}</p>
                  {question.misconception && (
                    <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                      <strong>Typischer Denkfehler:</strong> {question.misconception}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="space-y-4">
        {filter}
        <button type="button" onClick={startNewSession} className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950">
          Quiz neu starten
        </button>
      </div>
    );
  }

  const isAnswered = selectedAnswer !== null;
  const isCorrect = selectedAnswer === currentQuestion.correctAnswer;
  const answeredCount = currentIndex + (isAnswered ? 1 : 0);

  return (
    <div className="space-y-4">
      {filter}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-500">
          <span className="flex items-center gap-1.5">
            <Brain className="h-4 w-4 text-violet-500" />
            Active Recall
            {currentUnit && <span className="text-xs">· {currentUnit.title}</span>}
          </span>
          <span className="tabular-nums">Frage {currentIndex + 1} / {sessionQuestions.length}</span>
        </div>
        <div
          className="mb-5 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
          role="progressbar"
          aria-label="Quiz-Fortschritt"
          aria-valuemin={0}
          aria-valuemax={sessionQuestions.length}
          aria-valuenow={answeredCount}
        >
          <div className="h-full rounded-full bg-violet-500 transition-[width]" style={{ width: `${(answeredCount / sessionQuestions.length) * 100}%` }} />
        </div>

        <h3 className="mb-4 text-lg font-semibold">{currentQuestion.question}</h3>
        <div className="mb-4 space-y-2">
          {currentQuestion.options.map((option) => {
            const isSelected = selectedAnswer === option;
            const isCorrectOption = option === currentQuestion.correctAnswer;
            let classes = "border-zinc-200 hover:border-amber-400 hover:bg-amber-50 dark:border-zinc-700 dark:hover:bg-amber-950/20";
            if (isAnswered) {
              if (isCorrectOption) classes = "border-green-500 bg-green-50 dark:bg-green-950/30";
              else if (isSelected) classes = "border-rose-500 bg-rose-50 dark:bg-rose-950/30";
              else classes = "border-zinc-200 opacity-50 dark:border-zinc-700";
            }
            return (
              <button
                key={option}
                type="button"
                onClick={() => handleAnswer(option, Date.now())}
                disabled={isAnswered}
                aria-pressed={isSelected}
                className={`flex w-full items-center justify-between rounded-xl border-2 px-4 py-3 text-left text-sm font-medium transition-colors ${classes}`}
              >
                {option}
                {isAnswered && isCorrectOption && <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600" />}
                {isAnswered && isSelected && !isCorrectOption && <XCircle className="h-5 w-5 shrink-0 text-rose-600" />}
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div aria-live="polite" className={`mb-4 rounded-xl p-4 text-sm ${isCorrect ? "bg-green-50 text-green-800 dark:bg-green-950/30 dark:text-green-200" : "bg-rose-50 text-rose-800 dark:bg-rose-950/30 dark:text-rose-200"}`}>
            <p className="mb-1 font-semibold">{isCorrect ? "Richtig!" : "Noch nicht richtig."}</p>
            <p>{currentQuestion.explanation}</p>
            {!isCorrect && currentQuestion.misconception && (
              <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <strong>Typischer Denkfehler:</strong> {currentQuestion.misconception}
              </p>
            )}
          </div>
        )}

        {isAnswered && (
          <button type="button" onClick={handleNext} className="w-full rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-500">
            {currentIndex + 1 >= sessionQuestions.length ? "Auswerten" : "Nächste Frage"}
          </button>
        )}
      </div>
    </div>
  );
}
