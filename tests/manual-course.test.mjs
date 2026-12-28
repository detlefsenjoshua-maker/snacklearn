import assert from "node:assert/strict";
import test from "node:test";
import {
  buildManualCourseDraft,
  splitAnswerLines,
} from "../src/lib/manual-course.ts";

function input(overrides = {}) {
  return {
    title: "  Break-even  ",
    description: "  Grundlagen  ",
    content: "",
    diagram: "break-even",
    question: "",
    correctAnswer: "",
    wrongAnswersText: "",
    explanation: "",
    misconception: "",
    ...overrides,
  };
}

test("liest Antwortzeilen und erstellt eine manuelle Einheit ohne Quiz", () => {
  assert.deepEqual(splitAnswerLines(" Eins \n\n Zwei\nDrei "), ["Eins", "Zwei", "Drei"]);
  const draft = buildManualCourseDraft(input());
  assert.equal(draft.units[0].title, "Break-even");
  assert.equal(draft.units[0].content, "Grundlagen");
  assert.equal(draft.questions.length, 0);
  assert.equal(draft.reviewCards[0].unitKey, "manual-unit");
});

test("übernimmt eine vollständige manuelle Quizfrage mit Denkfehler-Hinweis", () => {
  const draft = buildManualCourseDraft(input({
    question: "  Wo liegt die Gewinnschwelle?  ",
    correctAnswer: "  Bei gleichen Erlösen und Gesamtkosten  ",
    wrongAnswersText: "Bei maximalem Gewinn\nBei null Fixkosten\nBei minimalem Umsatz",
    explanation: "  Dort ist der Gewinn null.  ",
    misconception: "  Break-even mit maximalem Gewinn verwechseln.  ",
  }));
  assert.equal(draft.questions.length, 1);
  assert.deepEqual(draft.questions[0], {
    unitKey: "manual-unit",
    question: "Wo liegt die Gewinnschwelle?",
    correctAnswer: "Bei gleichen Erlösen und Gesamtkosten",
    wrongAnswers: ["Bei maximalem Gewinn", "Bei null Fixkosten", "Bei minimalem Umsatz"],
    explanation: "Dort ist der Gewinn null.",
    misconception: "Break-even mit maximalem Gewinn verwechseln.",
  });
});

test("verlangt bei begonnener Quizfrage alle Pflichtangaben und drei Falschantworten", () => {
  assert.throws(
    () => buildManualCourseDraft(input({ question: "Nur eine Frage" })),
    /Frage, richtige Antwort und Erklärung/
  );
  assert.throws(
    () => buildManualCourseDraft(input({
      question: "Frage",
      correctAnswer: "Richtig",
      wrongAnswersText: "Falsch 1\nFalsch 2",
      explanation: "Erklärung",
    })),
    /genau drei falsche Antworten/
  );
});

test("weist doppelte Antwortoptionen und die richtige Antwort unter den Falschantworten zurück", () => {
  const base = {
    question: "Frage",
    correctAnswer: "Richtig",
    explanation: "Erklärung",
  };
  assert.throws(
    () => buildManualCourseDraft(input({
      ...base,
      wrongAnswersText: "Falsch\nFalsch\nAnders",
    })),
    /eindeutig/
  );
  assert.throws(
    () => buildManualCourseDraft(input({
      ...base,
      wrongAnswersText: "Richtig\nFalsch 1\nFalsch 2",
    })),
    /eindeutig/
  );
});
