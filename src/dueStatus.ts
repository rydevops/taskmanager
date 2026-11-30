/**
 * Pure logic for classifying a task's due-date urgency, used to visually
 * emphasize tasks that are close to or past their due date (see
 * [issue #23](https://github.com/rydevops/taskmanager/issues/23)).
 */
import type { Task } from './task';

export const DUE_SOON_THRESHOLD_DAYS = 3;

export type DueStatus = 'none' | 'upcoming' | 'due-soon' | 'overdue';

/** Parses a `YYYY-MM-DD` date string as a local-midnight `Date`. */
function parseDateOnly(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1);
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Returns the number of whole days between `now` and the task's due date
 * (negative if overdue), or `null` if the task has no due date.
 */
export function daysUntilDue(task: Pick<Task, 'dueDate'>, now: Date = new Date()): number | null {
  if (task.dueDate === null) {
    return null;
  }
  const due = startOfDay(parseDateOnly(task.dueDate));
  const today = startOfDay(now);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((due.getTime() - today.getTime()) / msPerDay);
}

/**
 * Classifies a task's due-date urgency for visual emphasis:
 * - `'overdue'`: due date has passed and the task is not completed.
 * - `'due-soon'`: due within `DUE_SOON_THRESHOLD_DAYS` days (inclusive) and
 *   not completed.
 * - `'upcoming'`: has a due date further out, or the task is completed.
 * - `'none'`: no due date set.
 */
export function getDueStatus(
  task: Pick<Task, 'dueDate' | 'completed'>,
  now: Date = new Date(),
): DueStatus {
  const days = daysUntilDue(task, now);
  if (days === null) {
    return 'none';
  }
  if (task.completed) {
    return 'upcoming';
  }
  if (days < 0) {
    return 'overdue';
  }
  if (days <= DUE_SOON_THRESHOLD_DAYS) {
    return 'due-soon';
  }
  return 'upcoming';
}
