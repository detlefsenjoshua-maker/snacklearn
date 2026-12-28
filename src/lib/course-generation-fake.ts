import type {
  CourseGenerationProvider,
  CourseGenerationRequest,
  GeneratedCourseDraft,
} from "./course-generation";

const MAX_FAKE_LESSONS = 12;

function splitText(text: string, partCount: number): string[] {
  const parts: string[] = [];
  let remaining = text;

  for (let index = 0; index < partCount; index += 1) {
    const partsLeft = partCount - index;
    if (partsLeft === 1) {
      parts.push(remaining);
      break;
    }

    const targetLength = Math.ceil(remaining.length / partsLeft);
    let end = Math.min(remaining.length, targetLength);
    const whitespaceIndex = remaining.lastIndexOf(" ", end);
    if (whitespaceIndex > Math.floor(targetLength / 2)) {
      end = whitespaceIndex;
    }
    parts.push(remaining.slice(0, end).trim());
    remaining = remaining.slice(end).trim();
  }

  return parts;
}

export const deterministicFakeProvider: CourseGenerationProvider = {
  id: "deterministic-fake",
  isLive: false,

  async generateCourse(request: CourseGenerationRequest): Promise<GeneratedCourseDraft> {
    const sourceText = request.sourceDocuments
      .map((document) => `${document.name}\n${document.text}`)
      .join("\n\n")
      .replace(/\s+/g, " ")
      .trim();
    const targetCharacters = request.duration === 5 ? 1200 : 2400;
    const lessonCount = Math.min(
      MAX_FAKE_LESSONS,
      Math.max(1, Math.ceil(sourceText.length / targetCharacters))
    );
    const parts = splitText(sourceText, lessonCount);

    return {
      units: parts.map((content, index) => ({
        key: `fake-unit-${index + 1}`,
        title: `${request.topic} – Teil ${index + 1}`,
        description: `Deterministisches Demo-Häppchen ${index + 1} von ${parts.length}; keine echte KI und keine fachliche Freigabe.`,
        content,
      })),
      questions: parts.map((content, index) => ({
        unitKey: `fake-unit-${index + 1}`,
        question: `Welche Kernaussage stammt aus ${request.topic}, Teil ${index + 1}?`,
        correctAnswer: `Kernaussage aus Teil ${index + 1}: ${content.slice(0, 200)}`,
        wrongAnswers: [
          "Dieser Teil enthält keine aus dem Quelltext ableitbare Kernaussage.",
          "Das Quelldokument wurde für diesen Teil nicht verarbeitet.",
          "Dieser Teil gehört nachweislich zu einem anderen Fach.",
        ],
        explanation: "Deterministische Demo-Auswertung ohne fachliche KI-Prüfung.",
        misconception: "Demo-Denkfehler: Eine Antwort ohne erkennbaren Bezug zum Quelltext auswählen.",
      })),
      reviewCards: parts.map((content, index) => ({
        unitKey: `fake-unit-${index + 1}`,
        front: `Was ist die Kernaussage von ${request.topic}, Teil ${index + 1}?`,
        back: content.slice(0, 300),
      })),
    };
  },
};
