import type { GeneratedCourseDraft } from "./course-generation";
import type { UnitDiagramKind } from "./types";

export interface ManualCourseInput {
  title: string;
  description: string;
  content: string;
  diagram?: UnitDiagramKind;
  question: string;
  correctAnswer: string;
  wrongAnswersText: string;
  explanation: string;
  misconception: string;
}

export function splitAnswerLines(value: string): string[] {
  return value
    .split("\n")
    .map((answer) => answer.trim())
    .filter((answer) => answer.length > 0);
}

export function buildManualCourseDraft(input: ManualCourseInput): GeneratedCourseDraft {
  const title = input.title.trim();
  if (!title) throw new Error("Bitte gib einen Titel für die Lerneinheit ein.");
  const description = input.description.trim();
  const content = input.content.trim() || description || title;
  const question = input.question.trim();
  const correctAnswer = input.correctAnswer.trim();
  const explanation = input.explanation.trim();
  const misconception = input.misconception.trim();
  const hasQuizInput = [question, correctAnswer, input.wrongAnswersText, explanation, misconception]
    .some((value) => value.trim().length > 0);

  let questions: GeneratedCourseDraft["questions"] = [];
  if (hasQuizInput) {
    if (!question || !correctAnswer || !explanation) {
      throw new Error("Für eine Quizfrage werden Frage, richtige Antwort und Erklärung benötigt.");
    }
    const wrongAnswers = splitAnswerLines(input.wrongAnswersText);
    if (wrongAnswers.length !== 3) {
      throw new Error("Gib genau drei falsche Antworten ein, eine pro Zeile.");
    }
    if (
      new Set(wrongAnswers).size !== wrongAnswers.length ||
      wrongAnswers.includes(correctAnswer)
    ) {
      throw new Error("Die richtige und alle falschen Antworten müssen eindeutig sein.");
    }
    questions = [{
      unitKey: "manual-unit",
      question,
      correctAnswer,
      wrongAnswers,
      explanation,
      misconception: misconception || undefined,
    }];
  }

  return {
    units: [{
      key: "manual-unit",
      title,
      description,
      content,
      diagram: input.diagram,
    }],
    questions,
    reviewCards: [{
      unitKey: "manual-unit",
      front: title,
      back: description || content.slice(0, 200) || title,
    }],
  };
}
