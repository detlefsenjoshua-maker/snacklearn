export type UnitDuration = 5 | 10;
export type UnitDiagramKind = "learning-loop" | "material-flow" | "marketing-mix" | "break-even";

export type DocumentKind = "pdf" | "image" | "powerpoint" | "word" | "text";
export type DocumentStorageKind = "indexeddb" | "memory" | "localStorage";

export type SubjectColor =
  | "blue"
  | "green"
  | "amber"
  | "rose"
  | "violet"
  | "cyan";

export interface Subject {
  id: string;
  name: string;
  shortName: string;
  color: SubjectColor;
  progress: number; // 1–10 in 0.5 steps
  progressMode?: "manual" | "automatic";
  createdAt: string;
}

export interface LearningUnit {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  duration: UnitDuration;
  content: string;
  imageUrl?: string;
  diagram?: UnitDiagramKind;
  createdAt: string;
  completed: boolean;
  completedAt?: string;
}

export interface QuizQuestion {
  id: string;
  unitId: string;
  question: string;
  correctAnswer: string;
  wrongAnswers: string[];
  explanation: string;
  misconception?: string;
}

export interface ReviewCard {
  id: string;
  unitId: string;
  subjectId: string;
  front: string;
  back: string;
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReviewDate: string;
  lastReviewedAt?: string;
}

export interface CalendarEvent {
  id: string;
  subjectId?: string;
  title: string;
  date: string;
  type: "exam" | "deadline" | "learning";
  description?: string;
  durationMinutes?: number;
  planId?: string;
  unitId?: string;
  reviewCardId?: string;
}

export type StudySessionSource = "manual" | "unit" | "quiz" | "snack-hop";

export interface StudySession {
  id: string;
  date: string;
  durationMinutes: number;
  durationSeconds?: number;
  source?: StudySessionSource;
  subjectId?: string;
  unitsCompleted: number;
}

export interface QuizAttempt {
  id: string;
  questionId: string;
  unitId: string;
  subjectId: string;
  answeredAt: string;
  selectedAnswer: string;
  correct: boolean;
  responseSeconds: number;
}

export interface UploadedFile {
  id: string;
  name: string;
  type: string;
  size: number;
  subjectId?: string;
  uploadedAt: string;
  status: "processing" | "ready" | "error";
  kind?: DocumentKind;
  extractedText?: string;
  pageCount?: number;
  textTruncated?: boolean;
  textStorage?: DocumentStorageKind;
  originalFileAvailable?: boolean;
  errorMessage?: string;
}

export type LearnerProfileKind = "adult" | "child";

export interface LearnerProfile {
  id: string;
  name: string;
  kind: LearnerProfileKind;
  color: SubjectColor;
  createdAt: string;
}

export interface ProfileData {
  subjects: Subject[];
  units: LearningUnit[];
  questions: QuizQuestion[];
  reviewCards: ReviewCard[];
  events: CalendarEvent[];
  sessions: StudySession[];
  quizAttempts?: QuizAttempt[];
  files: UploadedFile[];
  dailyGoalMinutes: number;
  preferredUnitDuration: UnitDuration;
}

export interface AppState extends ProfileData {
  profiles?: LearnerProfile[];
  activeProfileId?: string;
  profileData?: Record<string, ProfileData>;
}

export interface FullBackupDocument {
  profileId: string;
  documentId: string;
  name: string;
  type: string;
  size: number;
  dataBase64: string;
  text: string;
  updatedAt: string;
}

export interface FullBackupEnvelope {
  format: "snacklearn-full-backup";
  version: 2;
  exportedAt: string;
  state: AppState;
  documents: FullBackupDocument[];
}
