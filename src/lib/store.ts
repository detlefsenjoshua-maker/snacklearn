import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  AppState,
  CalendarEvent,
  LearningUnit,
  QuizAttempt,
  QuizQuestion,
  ReviewCard,
  Subject,
  StudySession,
  UnitDuration,
  UploadedFile,
} from "./types";
import { scheduleReview, type RecallRating } from "./spaced-repetition";
import { materializeCourse, type GeneratedCourseDraft } from "./course-generation";
import { recalculateSubjectProgress } from "./learning-progress";

interface AppStore extends AppState {
  quizAttempts: QuizAttempt[];
  replaceState: (state: AppState) => void;
  addSubject: (subject: Omit<Subject, "id" | "createdAt">) => void;
  updateSubjectProgress: (id: string, progress: number) => void;
  setSubjectProgressMode: (id: string, mode: "manual" | "automatic") => void;
  removeSubject: (id: string) => void;
  addUnit: (unit: Omit<LearningUnit, "id" | "createdAt" | "completed">) => void;
  completeUnit: (id: string) => void;
  setUnitDuration: (id: string, duration: UnitDuration) => void;
  addQuestion: (question: Omit<QuizQuestion, "id">) => void;
  addReviewCard: (card: Omit<ReviewCard, "easeFactor" | "interval" | "repetitions" | "nextReviewDate">) => void;
  addGeneratedCourse: (subjectId: string, duration: UnitDuration, draft: GeneratedCourseDraft) => void;
  reviewCard: (id: string, rating: RecallRating) => void;
  recordQuizAttempt: (attempt: Omit<QuizAttempt, "id">) => void;
  addEvent: (event: Omit<CalendarEvent, "id">) => void;
  replaceExamPlan: (planId: string, events: Omit<CalendarEvent, "id">[]) => void;
  removeEvent: (id: string) => void;
  addSession: (session: Omit<StudySession, "id">) => void;
  addFile: (file: Omit<UploadedFile, "id" | "uploadedAt">) => string;
  updateFileStatus: (id: string, status: UploadedFile["status"]) => void;
  updateFileResult: (
    id: string,
    result:
      | {
          status: "ready";
          extractedText: string;
          pageCount?: number;
          textTruncated?: boolean;
          textStorage?: UploadedFile["textStorage"];
          originalFileAvailable?: boolean;
        }
      | { status: "error"; errorMessage: string }
  ) => void;
  removeFile: (id: string) => void;
  setDailyGoal: (minutes: number) => void;
  setPreferredUnitDuration: (duration: UnitDuration) => void;
}

function uid(): string {
  return crypto.randomUUID();
}

function automaticSubjects(
  state: Pick<AppState, "subjects" | "units" | "questions" | "quizAttempts" | "reviewCards">
): Subject[] {
  return recalculateSubjectProgress(state);
}

const defaultSubjects: Subject[] = [
  { id: "bwl-allg", name: "Allgemeine BWL", shortName: "ABWL", color: "blue", progress: 1, createdAt: new Date().toISOString() },
  { id: "buchfuehrung", name: "Buchführung", shortName: "Buchfü", color: "green", progress: 1, createdAt: new Date().toISOString() },
  { id: "kostenrechnung", name: "Kostenrechnung", shortName: "KLR", color: "amber", progress: 1, createdAt: new Date().toISOString() },
  { id: "marketing", name: "Marketing", shortName: "MKT", color: "rose", progress: 1, createdAt: new Date().toISOString() },
  { id: "finanzierung", name: "Finanzierung", shortName: "FIN", color: "violet", progress: 1, createdAt: new Date().toISOString() },
  { id: "wirtschaftsrecht", name: "Wirtschaftsrecht", shortName: "WIRT", color: "cyan", progress: 1, createdAt: new Date().toISOString() },
];

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      subjects: defaultSubjects,
      units: [],
      questions: [],
      reviewCards: [],
      events: [],
      sessions: [],
      quizAttempts: [],
      files: [],
      dailyGoalMinutes: 50,
      preferredUnitDuration: 5,

      replaceState: (state) => set(() => ({ ...state, quizAttempts: state.quizAttempts ?? [] })),

      addSubject: (subject) =>
        set((state) => ({
          subjects: [
            ...state.subjects,
            { ...subject, id: uid(), progressMode: "automatic", createdAt: new Date().toISOString() },
          ],
        })),

      updateSubjectProgress: (id, progress) =>
        set((state) => ({
          subjects: state.subjects.map((s) =>
            s.id === id
              ? {
                  ...s,
                  progress: Math.min(10, Math.max(1, Math.round(progress * 2) / 2)),
                  progressMode: "manual",
                }
              : s
          ),
        })),

      setSubjectProgressMode: (id, mode) =>
        set((state) => {
          const subjects = state.subjects.map((subject) =>
            subject.id === id ? { ...subject, progressMode: mode } : subject
          );
          return {
            subjects: mode === "automatic"
              ? automaticSubjects({ ...state, subjects })
              : subjects,
          };
        }),

      removeSubject: (id) =>
        set((state) => ({
          subjects: state.subjects.filter((s) => s.id !== id),
        })),

      addUnit: (unit) =>
        set((state) => {
          const units = [
            ...state.units,
            {
              ...unit,
              id: uid(),
              createdAt: new Date().toISOString(),
              completed: false,
            },
          ];
          return { units, subjects: automaticSubjects({ ...state, units }) };
        }),

      completeUnit: (id) =>
        set((state) => {
          const unit = state.units.find((item) => item.id === id);
          if (!unit || unit.completed) return state;
          const completedAt = new Date().toISOString();
          const units = state.units.map((item) =>
            item.id === id ? { ...item, completed: true, completedAt } : item
          );
          return { units, subjects: automaticSubjects({ ...state, units }) };
        }),

      setUnitDuration: (id, duration) =>
        set((state) => ({
          units: state.units.map((u) => (u.id === id ? { ...u, duration } : u)),
        })),

      addQuestion: (question) =>
        set((state) => ({
          questions: [...state.questions, { ...question, id: uid() }],
        })),

      addReviewCard: (card) =>
        set((state) => {
          const reviewCards = [
            ...state.reviewCards,
            {
              ...card,
              id: uid(),
              easeFactor: 2.5,
              interval: 0,
              repetitions: 0,
              nextReviewDate: new Date().toISOString(),
            },
          ];
          return { reviewCards, subjects: automaticSubjects({ ...state, reviewCards }) };
        }),

      addGeneratedCourse: (subjectId, duration, draft) => {
        const generated = materializeCourse({
          draft,
          subjectId,
          duration,
          createdAt: new Date().toISOString(),
          createId: uid,
        });
        set((state) => {
          const units = [...state.units, ...generated.units];
          const questions = [...state.questions, ...generated.questions];
          const reviewCards = [...state.reviewCards, ...generated.reviewCards];
          return {
            units,
            questions,
            reviewCards,
            subjects: automaticSubjects({ ...state, units, questions, reviewCards }),
          };
        });
      },

      reviewCard: (id, rating) =>
        set((state) => {
          const reviewCards = state.reviewCards.map((card) =>
            card.id === id ? scheduleReview(card, rating) : card
          );
          return { reviewCards, subjects: automaticSubjects({ ...state, reviewCards }) };
        }),

      recordQuizAttempt: (attempt) =>
        set((state) => {
          const quizAttempts = [...state.quizAttempts, { ...attempt, id: uid() }];
          const answeredAt = new Date(attempt.answeredAt);
          const reviewCards = state.reviewCards.map((card) =>
            card.unitId === attempt.unitId
              ? scheduleReview(card, attempt.correct ? "good" : "again", answeredAt)
              : card
          );
          const sessions = attempt.responseSeconds > 0
            ? [
                ...state.sessions,
                {
                  id: uid(),
                  date: attempt.answeredAt,
                  durationMinutes: attempt.responseSeconds / 60,
                  durationSeconds: attempt.responseSeconds,
                  source: "quiz" as const,
                  subjectId: attempt.subjectId,
                  unitsCompleted: 0,
                },
              ]
            : state.sessions;
          return {
            quizAttempts,
            reviewCards,
            sessions,
            subjects: automaticSubjects({ ...state, quizAttempts, reviewCards }),
          };
        }),

      addEvent: (event) =>
        set((state) => ({
          events: [...state.events, { ...event, id: uid() }],
        })),

      replaceExamPlan: (planId, events) =>
        set((state) => ({
          events: [
            ...state.events.filter((event) => event.planId !== planId),
            ...events.map((event) => ({ ...event, id: uid(), planId })),
          ],
        })),

      removeEvent: (id) =>
        set((state) => ({
          events: state.events.filter((e) => e.id !== id),
        })),

      addSession: (session) =>
        set((state) => ({
          sessions: [
            ...state.sessions,
            {
              ...session,
              id: uid(),
              durationSeconds: session.durationSeconds ?? Math.round(session.durationMinutes * 60),
              source: session.source ?? "manual",
            },
          ],
        })),

      addFile: (file) => {
        const id = uid();
        set((state) => ({
          files: [
            ...state.files,
            { ...file, id, uploadedAt: new Date().toISOString() },
          ],
        }));
        return id;
      },

      updateFileStatus: (id, status) =>
        set((state) => ({
          files: state.files.map((f) => (f.id === id ? { ...f, status } : f)),
        })),

      updateFileResult: (id, result) =>
        set((state) => ({
          files: state.files.map((file) =>
            file.id === id ? { ...file, ...result } : file
          ),
        })),

      removeFile: (id) =>
        set((state) => ({
          files: state.files.filter((f) => f.id !== id),
        })),

      setDailyGoal: (minutes) => set({ dailyGoalMinutes: minutes }),

      setPreferredUnitDuration: (duration) =>
        set({ preferredUnitDuration: duration }),
    }),
    { name: "snacklearn-storage" }
  )
);
