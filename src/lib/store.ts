import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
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
import {
  parseCoursePackage,
  planCourseImport,
  type CourseImportResult,
} from "./course-package";
import { recalculateSubjectProgress } from "./learning-progress";
import {
  deleteUnitReferences,
  isReviewCardPlanEvent,
  isUnitPlanEvent,
  validateFileCorrection,
  validateQuestionCorrection,
  validateReviewCardCorrection,
  validateUnitCorrection,
  type FileCorrection,
  type QuestionCorrection,
  type ReviewCardCorrection,
  type UnitCorrection,
} from "./learning-management";
import { deleteDocument, getDocument, hasDocumentConflict, saveDocument } from "./documents/document-storage";
import { comparableAppState, dataEqual, SYNC_CONFLICT_SESSION_KEY } from "./sync";

let persistenceSuspended = false;

function withoutPersistence(update: () => void): void {
  persistenceSuspended = true;
  try {
    update();
  } finally {
    persistenceSuspended = false;
  }
}

function preserveConflictSnapshot(local: AppState, incoming: AppState): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage?.setItem(
      SYNC_CONFLICT_SESSION_KEY,
      JSON.stringify({
        local: comparableAppState(local),
        incoming: comparableAppState(incoming),
      })
    );
  } catch {
    return;
  }
}

function clearConflictSnapshot(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage?.removeItem(SYNC_CONFLICT_SESSION_KEY);
  } catch {
    return;
  }
}

interface AppStore extends AppState {
  quizAttempts: QuizAttempt[];
  profiles: LearnerProfile[];
  activeProfileId: string;
  profileData: Record<string, ProfileData>;
  syncConflict: { state: AppState } | null;
  profileMutationPending: boolean;
  replaceState: (state: AppState) => void;
  reportExternalState: (state: AppState) => void;
  restoreSyncConflict: (local: AppState, incoming: AppState) => void;
  resolveSyncConflict: (choice: "load" | "keep") => boolean;
  addProfile: (profile: Pick<LearnerProfile, "name" | "kind" | "color">) => boolean;
  switchProfile: (id: string) => boolean;
  removeProfile: (id: string) => Promise<boolean>;
  addSubject: (subject: Omit<Subject, "id" | "createdAt">) => void;
  updateSubjectProgress: (id: string, progress: number) => void;
  setSubjectProgressMode: (id: string, mode: "manual" | "automatic") => void;
  removeSubject: (id: string) => boolean;
  addUnit: (unit: Omit<LearningUnit, "id" | "createdAt" | "completed">) => void;
  completeUnit: (id: string) => void;
  setUnitDuration: (id: string, duration: UnitDuration) => void;
  updateUnit: (id: string, input: UnitCorrection) => void;
  removeUnit: (id: string) => void;
  addQuestion: (question: Omit<QuizQuestion, "id">) => void;
  updateQuestion: (id: string, input: QuestionCorrection) => void;
  removeQuestion: (id: string) => void;
  addReviewCard: (card: Omit<ReviewCard, "easeFactor" | "interval" | "repetitions" | "nextReviewDate">) => void;
  updateReviewCard: (id: string, input: ReviewCardCorrection) => void;
  removeReviewCard: (id: string) => void;
  addGeneratedCourse: (subjectId: string, duration: UnitDuration, draft: GeneratedCourseDraft) => void;
  importCourse: (input: unknown) => CourseImportResult;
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
  updateFile: (id: string, input: FileCorrection) => void;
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
  return Boolean(
    state.syncConflict ||
    state.profileMutationPending ||
    state.files.some((file) => file.status === "processing")
  );
}

export const useAppStore = create<AppStore>()(
  persist(
    (persistSet, get) => {
      const set = (
        partial: AppStore | Partial<AppStore> | ((state: AppStore) => AppStore | Partial<AppStore>)
      ) => {
        if (get().syncConflict || get().profileMutationPending) return;
        persistSet(partial as Partial<AppStore>);
      };
      const setTransient = (state: Partial<AppStore>) => {
        withoutPersistence(() => persistSet(state));
      };

      return {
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
      syncConflict: null,
      profileMutationPending: false,

      replaceState: (state) => {
        clearConflictSnapshot();
        persistSet(() => ({
          ...normalizeState(state),
          syncConflict: null,
          profileMutationPending: false,
        }));
      },

      reportExternalState: (incoming) => {
        const current = get();
        const normalized = normalizeState(incoming);
        if (dataEqual(comparableAppState(current), comparableAppState(normalized))) {
          if (current.syncConflict) {
            clearConflictSnapshot();
            setTransient({ syncConflict: null });
          }
          return;
        }
        if (
          current.syncConflict &&
          dataEqual(comparableAppState(current.syncConflict.state), comparableAppState(normalized))
        ) {
          return;
        }
        preserveConflictSnapshot(current, normalized);
        setTransient({ syncConflict: { state: normalized } });
      },

      restoreSyncConflict: (local, incoming) => {
        const normalizedLocal = normalizeState(local);
        const normalizedIncoming = normalizeState(incoming);
        if (dataEqual(comparableAppState(normalizedLocal), comparableAppState(normalizedIncoming))) {
          clearConflictSnapshot();
          return;
        }
        preserveConflictSnapshot(normalizedLocal, normalizedIncoming);
        withoutPersistence(() => persistSet(() => ({
          ...normalizedLocal,
          syncConflict: { state: normalizedIncoming },
          profileMutationPending: false,
        })));
      },

      resolveSyncConflict: (choice) => {
        const current = get();
        const conflict = current.syncConflict;
        if (!conflict || current.profileMutationPending) return false;
        if (choice === "load") {
          persistSet(() => ({
            ...normalizeState(conflict.state),
            syncConflict: null,
            profileMutationPending: false,
          }));
          clearConflictSnapshot();
          return true;
        }
        if (hasDocumentConflict(current, conflict.state)) return false;
        persistSet({
          files: current.files.map((file) =>
            file.status === "processing"
              ? {
                  ...file,
                  status: "error",
                  errorMessage: "Die Verarbeitung wurde durch einen Tab-Konflikt unterbrochen. Bitte lade die Datei erneut hoch.",
                }
              : file
          ),
          syncConflict: null,
        });
        clearConflictSnapshot();
        return true;
      },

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
        if (state.syncConflict || state.profileMutationPending) return false;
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
        setTransient({ profileMutationPending: true });
        const documents: {
          id: string;
          stored: Awaited<ReturnType<typeof getDocument>>;
        }[] = [];
        const restoreDocuments = () => Promise.all(
          documents.map(({ id: documentId, stored }) =>
            stored
              ? saveDocument(documentId, stored.file, stored.text, id, stored.updatedAt)
              : Promise.resolve()
          )
        );
        try {
          documents.push(...await Promise.all(
            target.files.map(async (file) => ({
              id: file.id,
              stored: await getDocument(file.id, id),
            }))
          ));
          await Promise.all(target.files.map((file) => deleteDocument(file.id, id)));
          const current = get();
          if (
            current.syncConflict ||
            id === current.activeProfileId ||
            !Object.hasOwn(current.profileData, id) ||
            !current.profiles.some((profile) => profile.id === id)
          ) {
            await restoreDocuments();
            return false;
          }
          const profileData = { ...current.profileData };
          delete profileData[id];
          persistSet({
            profiles: current.profiles.filter((profile) => profile.id !== id),
            profileData,
            profileMutationPending: false,
          });
          return true;
        } catch (error) {
          await restoreDocuments();
          throw error;
        } finally {
          if (get().profileMutationPending) setTransient({ profileMutationPending: false });
        }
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

      removeSubject: (id) => {
        const state = get();
        if (
          isProcessing(state) ||
          state.units.some((unit) => unit.subjectId === id) ||
          state.reviewCards.some((card) => card.subjectId === id) ||
          state.files.some((file) => file.subjectId === id) ||
          state.events.some((event) => event.subjectId === id)
        ) {
          return false;
        }
        set({ subjects: state.subjects.filter((subject) => subject.id !== id) });
        return true;
      },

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

      updateUnit: (id, input) => {
        const correction = validateUnitCorrection(input);
        if (!get().subjects.some((subject) => subject.id === correction.subjectId)) {
          throw new Error("Bitte wähle ein vorhandenes Fach.");
        }
        set((state) => {
          const units = state.units.map((unit) =>
            unit.id === id ? { ...unit, ...correction } : unit
          );
          const reviewCards = state.reviewCards.map((card) =>
            card.unitId === id ? { ...card, subjectId: correction.subjectId } : card
          );
          const quizAttempts = state.quizAttempts.map((attempt) =>
            attempt.unitId === id ? { ...attempt, subjectId: correction.subjectId } : attempt
          );
          return {
            units,
            reviewCards,
            quizAttempts,
            subjects: automaticSubjects({ ...state, units, reviewCards, quizAttempts }),
          };
        });
      },

      removeUnit: (id) =>
        set((state) => {
          const unit = state.units.find((item) => item.id === id);
          const cards = state.reviewCards.filter((card) => card.unitId === id);
          const references = deleteUnitReferences(state, id);
          const events = state.events.filter((event) =>
            (!unit || !isUnitPlanEvent(event, unit)) &&
            cards.every((card) => !isReviewCardPlanEvent(event, card))
          );
          return {
            ...references,
            events,
            subjects: automaticSubjects({ ...state, ...references }),
          };
        }),

      addQuestion: (question) =>
        set((state) => ({
          questions: [...state.questions, { ...question, id: uid() }],
        })),

      updateQuestion: (id, input) => {
        const correction = validateQuestionCorrection(input);
        set((state) => ({
          questions: state.questions.map((question) =>
            question.id === id ? { ...question, ...correction } : question
          ),
        }));
      },

      removeQuestion: (id) =>
        set((state) => {
          const questions = state.questions.filter((question) => question.id !== id);
          const quizAttempts = state.quizAttempts.filter((attempt) => attempt.questionId !== id);
          return {
            questions,
            quizAttempts,
            subjects: automaticSubjects({ ...state, questions, quizAttempts }),
          };
        }),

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

      updateReviewCard: (id, input) => {
        const correction = validateReviewCardCorrection(input);
        set((state) => ({
          reviewCards: state.reviewCards.map((card) =>
            card.id === id ? { ...card, ...correction } : card
          ),
        }));
      },

      removeReviewCard: (id) =>
        set((state) => {
          const card = state.reviewCards.find((item) => item.id === id);
          const reviewCards = state.reviewCards.filter((item) => item.id !== id);
          const events = state.events.filter((event) => !card || !isReviewCardPlanEvent(event, card));
          return {
            reviewCards,
            events,
            subjects: automaticSubjects({ ...state, reviewCards }),
          };
        }),

      addGeneratedCourse: (subjectId, duration, draft) => {
        if (isProcessing(get())) {
          throw new Error("Das Speichern ist während der Dateiverarbeitung, Profiländerung oder Konfliktklärung gesperrt.");
        }
        if (!get().subjects.some((subject) => subject.id === subjectId)) {
          throw new Error("Das Zielfach wurde nicht gefunden. Es wurde nichts gespeichert.");
        }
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

      importCourse: (input) => {
        if (isProcessing(get())) {
          throw new Error("Der Kursimport ist während der Dateiverarbeitung, Profiländerung oder Konfliktklärung gesperrt.");
        }
        const course = parseCoursePackage(input);
        const plan = planCourseImport(get(), course, new Date().toISOString());
        set((state) => {
          const subjectList = [...state.subjects, plan.subject];
          const units = [...state.units, ...plan.units];
          const questions = [...state.questions, ...plan.questions];
          const reviewCards = [...state.reviewCards, ...plan.reviewCards];
          const files = state.files.map((file) =>
            plan.fileIds.has(file.id) ? { ...file, subjectId: plan.subjectId } : file
          );
          return {
            subjects: automaticSubjects({
              ...state,
              subjects: subjectList,
              units,
              questions,
              reviewCards,
            }),
            units,
            questions,
            reviewCards,
            files,
          };
        });
        return {
          subjectId: plan.subjectId,
          subjectName: plan.subjectName,
          importedUnits: plan.importedUnits,
          importedQuestions: plan.importedQuestions,
          importedReviewCards: plan.importedReviewCards,
          assignedFileCount: plan.assignedFileCount,
          missingFileNames: plan.missingFileNames,
          skippedAssignedFileNames: plan.skippedAssignedFileNames,
        };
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
        if (get().syncConflict || get().profileMutationPending) return "";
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

      updateFile: (id, input) => {
        const current = get().files.find((file) => file.id === id);
        if (!current) return;
        const correction = validateFileCorrection(input, current.name);
        if (
          correction.subjectId &&
          !get().subjects.some((subject) => subject.id === correction.subjectId)
        ) {
          throw new Error("Bitte wähle ein vorhandenes Fach.");
        }
        set((state) => ({
          files: state.files.map((file) =>
            file.id === id ? { ...file, ...correction } : file
          ),
        }));
      },

      removeFile: (id) =>
        set((state) => ({
          files: state.files.filter((f) => f.id !== id),
        })),

      setDailyGoal: (minutes) => set({ dailyGoalMinutes: minutes }),

      setPreferredUnitDuration: (duration) =>
        set({ preferredUnitDuration: duration }),
      };
    },
    {
      name: "snacklearn-storage",
      storage: createJSONStorage(() => ({
        getItem: (name) => window.localStorage.getItem(name),
        setItem: (name, value) => {
          if (!persistenceSuspended) window.localStorage.setItem(name, value);
        },
        removeItem: (name) => window.localStorage.removeItem(name),
      })),
      partialize: (state) => comparableAppState(state),
    }
  )
);
