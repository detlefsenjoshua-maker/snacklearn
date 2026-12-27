import type { CalendarEvent, LearningUnit, ReviewCard } from "./types";

export type ExamPlanEvent = Omit<CalendarEvent, "id">;

export interface ExamPlanInput {
  exam: CalendarEvent;
  units: LearningUnit[];
  reviewCards: ReviewCard[];
  events: CalendarEvent[];
  dailyGoalMinutes: number;
  now: Date;
}

export interface ExamPlanResult {
  events: ExamPlanEvent[];
  scheduledMinutes: number;
  unscheduledMinutes: number;
  unscheduledTasks: number;
  daysUsed: number;
  warnings: string[];
}

interface PlanTask {
  title: string;
  description: string;
  durationMinutes: number;
  unitId?: string;
  reviewCardId?: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDateOnly(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`Ungültiges Datum: ${value}`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error(`Ungültiges Datum: ${value}`);
  }
  return date;
}

function dateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

function startOfUtcDay(date: Date): Date {
  if (Number.isNaN(date.getTime())) throw new Error("Ungültiger Startzeitpunkt.");
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function buildExamPlan(input: ExamPlanInput): ExamPlanResult {
  if (input.exam.type !== "exam") throw new Error("Der Plan benötigt einen Klausurtermin.");
  if (!input.exam.subjectId) throw new Error("Der Klausurtermin benötigt ein Fach.");
  if (
    !Number.isFinite(input.dailyGoalMinutes) ||
    input.dailyGoalMinutes <= 0 ||
    input.dailyGoalMinutes > 480
  ) {
    throw new Error("Das Tagesziel muss zwischen 1 und 480 Minuten liegen.");
  }

  const examDate = parseDateOnly(input.exam.date);
  const firstDay = startOfUtcDay(input.now);
  const daysUntilExam = Math.round((examDate.getTime() - firstDay.getTime()) / DAY_MS);
  if (daysUntilExam > 366) throw new Error("Der Planungshorizont ist auf 366 Tage begrenzt.");

  const units = input.units
    .filter((unit) => unit.subjectId === input.exam.subjectId && !unit.completed)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const cards = input.reviewCards
    .filter((card) =>
      card.subjectId === input.exam.subjectId &&
      parseDateOnly(card.nextReviewDate.slice(0, 10)) <= examDate
    )
    .sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate));
  if (units.length + cards.length > 200) {
    throw new Error("Der Lernplan ist auf 200 Aufgaben begrenzt.");
  }

  const tasks: PlanTask[] = [];
  let unitIndex = 0;
  let cardIndex = 0;
  while (unitIndex < units.length || cardIndex < cards.length) {
    if (unitIndex < units.length) {
      const unit = units[unitIndex];
      tasks.push({
        title: `Lernen: ${unit.title}`,
        description: `Lerneinheit · ${unit.duration} Minuten`,
        durationMinutes: unit.duration,
        unitId: unit.id,
      });
      unitIndex += 1;
    }
    if (cardIndex < cards.length) {
      const card = cards[cardIndex];
      tasks.push({
        title: `Wiederholen: ${card.front}`,
        description: "Wiederholungskarte · 5 Minuten",
        durationMinutes: 5,
        reviewCardId: card.id,
      });
      cardIndex += 1;
    }
  }

  if (tasks.length === 0) {
    return {
      events: [],
      scheduledMinutes: 0,
      unscheduledMinutes: 0,
      unscheduledTasks: 0,
      daysUsed: 0,
      warnings: ["Keine offenen Einheiten oder Wiederholungen für dieses Fach."],
    };
  }

  const reserved = new Map<string, number>();
  for (const event of input.events) {
    if (event.planId === input.exam.id || event.type !== "learning") continue;
    reserved.set(event.date, (reserved.get(event.date) ?? 0) + (event.durationMinutes ?? 0));
  }

  const events: ExamPlanEvent[] = [];
  let taskIndex = 0;
  let cursor = firstDay;
  while (cursor < examDate && taskIndex < tasks.length) {
    const day = dateOnly(cursor);
    const weekday = cursor.getUTCDay();
    if (weekday !== 0 && weekday !== 6) {
      let remaining = Math.max(0, input.dailyGoalMinutes - (reserved.get(day) ?? 0));
      while (taskIndex < tasks.length && remaining > 0) {
        const task = tasks[taskIndex];
        if (task.durationMinutes > remaining) break;
        events.push({
          subjectId: input.exam.subjectId,
          title: task.title,
          date: day,
          type: "learning",
          description: task.description,
          durationMinutes: task.durationMinutes,
          planId: input.exam.id,
          ...(task.unitId ? { unitId: task.unitId } : {}),
          ...(task.reviewCardId ? { reviewCardId: task.reviewCardId } : {}),
        });
        remaining -= task.durationMinutes;
        taskIndex += 1;
      }
    }
    cursor = addDays(cursor, 1);
  }

  const unscheduled = tasks.slice(taskIndex);
  const unscheduledMinutes = unscheduled.reduce((sum, task) => sum + task.durationMinutes, 0);
  const scheduledMinutes = events.reduce((sum, event) => sum + (event.durationMinutes ?? 0), 0);
  const warnings: string[] = [];
  if (daysUntilExam <= 0) {
    warnings.push("Der Klausurtermin liegt heute oder in der Vergangenheit.");
  }
  if (unscheduled.length > 0) {
    warnings.push(
      `${unscheduledMinutes} Minuten in ${unscheduled.length} Aufgabe${unscheduled.length === 1 ? "" : "n"} passen nicht vor den Klausurtermin.`
    );
  }

  return {
    events,
    scheduledMinutes,
    unscheduledMinutes,
    unscheduledTasks: unscheduled.length,
    daysUsed: new Set(events.map((event) => event.date)).size,
    warnings,
  };
}
