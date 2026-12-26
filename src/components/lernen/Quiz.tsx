"use client";

import { useMemo, useState } from "react";
import { useAppStore } from "@/lib/store";
import { CheckCircle2, XCircle, Brain, RotateCcw } from "lucide-react";

export function Quiz() {
  const { questions, units, subjects } = useAppStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [finished, setFinished] = useState(false);

  const shuffledQuestions = useMemo(
    () =>
      questions.map((q) => ({
        ...q,
        options: [q.correctAnswer, ...q.wrongAnswers].sort(() => Math.random() - 0.5),
      })),
    [questions]
  );

  if (questions.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
        <Brain className="mx-auto mb-3 h-10 w-10 text-zinc-300" />
        <p className="text-zinc-500">
          Noch keine Quizfragen vorhanden. Lade Material hoch, um Lerneinheiten
          mit Quizfragen zu generieren.
        </p>
      </div>
    );
  }

  if (finished) {
    const percentage = score.total > 0 ? Math.round((score.correct / score.total) * 100) : 0;
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="mb-2 text-xl font-bold">Quiz abgeschlossen!</h3>
        <p className="mb-4 text-zinc-500">
          {score.correct} von {score.total} richtig ({percentage}%)
        </p>
        <div className="mx-auto mb-6 h-3 max-w-xs overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
          <div
            className={`h-full rounded-full ${percentage >= 70 ? "bg-green-500" : percentage >= 40 ? "bg-amber-400" : "bg-rose-500"}`}
            style={{ width: `${percentage}%` }}
          />
        </div>
        <button
          onClick={() => {
            setCurrentIndex(0);
            setSelectedAnswer(null);
            setScore({ correct: 0, total: 0 });
            setFinished(false);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-500"
        >
          <RotateCcw className="h-4 w-4" />
          Nochmal üben
        </button>
      </div>
    );
  }

  const question = shuffledQuestions[currentIndex];
  const unit = units.find((u) => u.id === question.unitId);
  const subject = subjects.find((s) => s.id === unit?.subjectId);
  const isAnswered = selectedAnswer !== null;
  const isCorrect = selectedAnswer === question.correctAnswer;

  const handleAnswer = (answer: string) => {
    if (isAnswered) return;
    setSelectedAnswer(answer);
    setScore((s) => ({
      correct: s.correct + (answer === question.correctAnswer ? 1 : 0),
      total: s.total + 1,
    }));
  };

  const handleNext = () => {
    if (currentIndex + 1 >= shuffledQuestions.length) {
      setFinished(true);
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedAnswer(null);
    }
  };

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-4 flex items-center justify-between text-sm text-zinc-500">
        <span className="flex items-center gap-1.5">
          <Brain className="h-4 w-4 text-violet-500" />
          Active Recall
          {subject && <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800">{subject.shortName}</span>}
        </span>
        <span className="tabular-nums">
          Frage {currentIndex + 1} / {shuffledQuestions.length}
        </span>
      </div>

      <h3 className="mb-4 text-lg font-semibold">{question.question}</h3>

      <div className="mb-4 space-y-2">
        {question.options.map((option) => {
          const isSelected = selectedAnswer === option;
          const isCorrectOption = option === question.correctAnswer;
          let classes = "border-zinc-200 hover:border-amber-400 hover:bg-amber-50 dark:border-zinc-700 dark:hover:bg-amber-950/20";
          if (isAnswered) {
            if (isCorrectOption) {
              classes = "border-green-500 bg-green-50 dark:bg-green-950/30";
            } else if (isSelected && !isCorrectOption) {
              classes = "border-rose-500 bg-rose-50 dark:bg-rose-950/30";
            } else {
              classes = "border-zinc-200 opacity-50 dark:border-zinc-700";
            }
          }
          return (
            <button
              key={option}
              onClick={() => handleAnswer(option)}
              disabled={isAnswered}
              className={`flex w-full items-center justify-between rounded-xl border-2 px-4 py-3 text-left text-sm font-medium transition-colors ${classes}`}
            >
              {option}
              {isAnswered && isCorrectOption && <CheckCircle2 className="h-5 w-5 shrink-0 text-green-500" />}
              {isAnswered && isSelected && !isCorrectOption && <XCircle className="h-5 w-5 shrink-0 text-rose-500" />}
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div
          className={`mb-4 rounded-xl p-4 text-sm ${
            isCorrect
              ? "bg-green-50 text-green-800 dark:bg-green-950/30 dark:text-green-200"
              : "bg-rose-50 text-rose-800 dark:bg-rose-950/30 dark:text-rose-200"
          }`}
        >
          <p className="mb-1 font-semibold">
            {isCorrect ? "Richtig! 🎉" : "Leider falsch – typischer Denkfehler!"}
          </p>
          <p>{question.explanation}</p>
        </div>
      )}

      {isAnswered && (
        <button
          onClick={handleNext}
          className="w-full rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-500"
        >
          {currentIndex + 1 >= shuffledQuestions.length ? "Auswerten" : "Nächste Frage"}
        </button>
      )}
    </div>
  );
}
