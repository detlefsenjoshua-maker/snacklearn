import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  AppState,
  CalendarEvent,
  LearningUnit,
  LearnerProfile,
  LearnerProfileKind,
  ProfileData,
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
import { deleteDocument } from "./documents/document-storage";

interface AppStore extends AppState {
  quizAttempts: QuizAttempt[];
  profiles: LearnerProfile[];
  activeProfileId: string;
  profileData: Record<string, ProfileData>;
  replaceState: (state: AppState) => void;
  addProfile: (profile: Pick<LearnerProfile, "name" | "kind" | "color">) => boolean;
  switchProfile: (id: string) => boolean;
  removeProfile: (id: string) => Promise<boolean>;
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

export const DEFAULT_PROFILE_ID = "local";

const defaultProfile: LearnerProfile = {
  id: DEFAULT_PROFILE_ID,
  name: "Mein Lernprofil",
  kind: "adult",
  color: "amber",
  createdAt: new Date().toISOString(),
};

function emptyProfileData(kind: LearnerProfileKind): ProfileData {
  return {
    subjects: defaultSubjects.map((subject) => ({
      ...subject,
      progressMode: "automatic" as const,
    })),
    units: [],
    questions: [],
    reviewCards: [],
    events: [],
    sessions: [],
    quizAttempts: [],
    files: [],
    dailyGoalMinutes: kind === "child" ? 20 : 50,
    preferredUnitDuration: 5,
  };
}

function currentProfileData(state: AppStore): ProfileData {
  return {
    subjects: state.subjects,
    units: state.units,
    questions: state.questions,
    reviewCards: state.reviewCards,
    events: state.events,
    sessions: state.sessions,
    quizAttempts: state.quizAttempts,
    files: state.files,
    dailyGoalMinutes: state.dailyGoalMinutes,
    preferredUnitDuration: state.preferredUnitDuration,
  };
}

function normalizeState(
  state: AppState
): AppState & Required<Pick<AppState, "profiles" | "activeProfileId" | "profileData" | "quizAttempts">> {
  const activeProfileId = state.activeProfileId ?? DEFAULT_PROFILE_ID;
  const profiles = state.profiles ? [...state.profiles] : [];
  if (!profiles.some((profile) => profile.id === activeProfileId)) {
    profiles.push(
      activeProfileId === DEFAULT_PROFILE_ID
        ? { ...defaultProfile }
        : {
            id: activeProfileId,
            name: "Importiertes Profil",
            kind: "adult",
            color: "amber",
            createdAt: new Date().toISOString(),
          }
    );
  }
  const profileData = { ...state.profileData };
  delete profileData[activeProfileId];
  for (const profile of profiles) {
    if (profile.id !== activeProfileId && !Object.hasOwn(profileData, profile.id)) {
      profileData[profile.id] = emptyProfileData(profile.kind);
    }
  }
  return {
    ...state,
    profiles,
    activeProfileId,
    profileData,
    quizAttempts: state.quizAttempts ?? [],
  };
}

function isProcessing(state: AppStore): boolean {
  return state.files.some((file) => file.status === "processing");
}

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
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
      profiles: [defaultProfile],
      activeProfileId: DEFAULT_PROFILE_ID,
      profileData: {},

      replaceState: (state) => set(() => normalizeState(state)),

      addProfile: (input) => {
        const state = get();
        const name = input.name.trim();
        if (!name || name.length > 80 || isProcessing(state)) return false;
        const profile: LearnerProfile = {
          id: uid(),
          name,
          kind: input.kind,
          color: input.color,
          createdAt: new Date().toISOString(),
        };
        const data = emptyProfileData(profile.kind);
        set({
          profiles: [...state.profiles, profile],
          profileData: {
            ...state.profileData,
            [state.activeProfileId]: currentProfileData(state),
          },
          activeProfileId: profile.id,
          ...data,
          quizAttempts: [],
        });
        return true;
      },

      switchProfile: (id) => {
        const state = get();
        if (id === state.activeProfileId) return true;
        const target = Object.hasOwn(state.profileData, id) ? state.profileData[id] : undefined;
        if (!target || !state.profiles.some((profile) => profile.id === id) || isProcessing(state)) {
          return false;
        }
        const profileData = {
          ...state.profileData,
          [state.activeProfileId]: currentProfileData(state),
        };
        delete profileData[id];
        set({
          ...target,
          quizAttempts: target.quizAttempts ?? [],
          profiles: state.profiles,
          activeProfileId: id,
          profileData,
        });
        return true;
      },

      removeProfile: async (id) => {
        const state = get();
        const target = Object.hasOwn(state.profileData, id) ? state.profileData[id] : undefined;
        if (
          id === state.activeProfileId ||
          state.profiles.length <= 1 ||
          !target ||
          !state.profiles.some((profile) => profile.id === id) ||
          isProcessing(state)
        ) {
          return false;
        }
        await Promise.all(target.files.map((file) => deleteDocument(file.id, id)));
        const current = get();
        if (id === current.activeProfileId || !Object.hasOwn(current.profileData, id)) return false;
        const profileData = { ...current.profileData };
        delete profileData[id];
        set({
          profiles: current.profiles.filter((profile) => profile.id !== id),
          profileData,
        });
        return true;
      },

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
