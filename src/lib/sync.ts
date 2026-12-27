import type { AppState } from "./types";

export const SYNC_CONFLICT_SESSION_KEY = "snacklearn-sync-conflict";

export function comparableAppState(state: AppState): AppState {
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
    profiles: state.profiles,
    activeProfileId: state.activeProfileId,
    profileData: state.profileData,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalized(value: unknown): unknown {
  const serialized = JSON.stringify(value);
  return serialized === undefined ? undefined : JSON.parse(serialized);
}

function deepEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (Array.isArray(left) || Array.isArray(right)) {
    return (
      Array.isArray(left) &&
      Array.isArray(right) &&
      left.length === right.length &&
      left.every((item, index) => deepEqual(item, right[index]))
    );
  }
  if (isRecord(left) && isRecord(right)) {
    const leftKeys = Object.keys(left).sort();
    const rightKeys = Object.keys(right).sort();
    return (
      leftKeys.length === rightKeys.length &&
      leftKeys.every((key, index) =>
        key === rightKeys[index] &&
        Object.hasOwn(right, key) &&
        deepEqual(left[key], right[key])
      )
    );
  }
  return false;
}

export function dataEqual(left: unknown, right: unknown): boolean {
  return deepEqual(normalized(left), normalized(right));
}
