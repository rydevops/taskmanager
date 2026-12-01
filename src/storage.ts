/**
 * Local persistence for tasks, backed by the browser's `localStorage`.
 *
 * `localStorage` is used (rather than IndexedDB) per AGENT.md's "no backend"
 * constraint and because it is the simplest storage mechanism sufficient for
 * a flat list of tasks. All data is namespaced under a single storage key as
 * a JSON array, which also keeps future export/import (whole-dataset backup)
 * straightforward.
 */
import {
  TASK_PRIORITIES,
  type Task,
  type TaskNote,
  type TaskPriority,
  type TaskReference,
} from './task';

const STORAGE_KEY = 'taskmanager.tasks';

function isTaskPriority(value: unknown): value is TaskPriority {
  return typeof value === 'string' && (TASK_PRIORITIES as readonly string[]).includes(value);
}

function isOptionalDateString(value: unknown): value is string | null | undefined {
  return value === undefined || value === null || typeof value === 'string';
}

function isTaskReference(value: unknown): value is TaskReference {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['id'] === 'string' &&
    typeof candidate['label'] === 'string' &&
    typeof candidate['url'] === 'string'
  );
}

function isTaskNote(value: unknown): value is TaskNote {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['id'] === 'string' &&
    typeof candidate['text'] === 'string' &&
    typeof candidate['createdAt'] === 'string'
  );
}

/**
 * Narrows an unknown value to a `Task`, without using `any`. Exported so
 * other modules (e.g. backup import validation) can reuse this type guard
 * rather than duplicating it.
 *
 * The newer fields (`priority`, `dueDate`, `reminderDate`, `parentId`,
 * `references`, `notes`) are validated as optional here, so that data
 * persisted before those fields existed (older `localStorage` entries or
 * backup files) is still accepted; `normalizeTask` fills in their defaults
 * afterwards so the rest of the app can rely on every `Task` having them
 * populated.
 */
export function isTask(value: unknown): value is Task {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  const hasBaseFields =
    typeof candidate['id'] === 'string' &&
    typeof candidate['title'] === 'string' &&
    typeof candidate['description'] === 'string' &&
    typeof candidate['completed'] === 'boolean' &&
    typeof candidate['createdAt'] === 'string' &&
    typeof candidate['updatedAt'] === 'string';
  if (!hasBaseFields) {
    return false;
  }
  if (candidate['priority'] !== undefined && !isTaskPriority(candidate['priority'])) {
    return false;
  }
  if (!isOptionalDateString(candidate['dueDate'])) {
    return false;
  }
  if (!isOptionalDateString(candidate['reminderDate'])) {
    return false;
  }
  if (!isOptionalDateString(candidate['parentId'])) {
    return false;
  }
  if (
    candidate['references'] !== undefined &&
    !(Array.isArray(candidate['references']) && candidate['references'].every(isTaskReference))
  ) {
    return false;
  }
  if (
    candidate['notes'] !== undefined &&
    !(Array.isArray(candidate['notes']) && candidate['notes'].every(isTaskNote))
  ) {
    return false;
  }
  return true;
}

/**
 * Narrows an unknown value to a `Task[]`: must be an array where every
 * element passes `isTask`. Unlike `loadTasks` (which silently filters out
 * malformed entries for resilience against partially-corrupt storage), this
 * is strict/all-or-nothing, which is what backup import validation needs so
 * that an invalid file is rejected outright rather than partially applied.
 */
export function isTaskArray(value: unknown): value is Task[] {
  return Array.isArray(value) && value.every(isTask);
}

/**
 * Fills in default values for any newer `Task` fields that may be missing
 * from older persisted/imported data (see `isTask`), so the rest of the app
 * can always rely on every field being populated.
 */
export function normalizeTask(task: Task): Task {
  return {
    ...task,
    priority: task.priority ?? 'none',
    dueDate: task.dueDate ?? null,
    reminderDate: task.reminderDate ?? null,
    parentId: task.parentId ?? null,
    references: task.references ?? [],
    notes: task.notes ?? [],
  };
}

/**
 * Reads all tasks from `localStorage`. Returns an empty array if nothing has
 * been stored yet, or if the stored data is missing/corrupt/invalid (rather
 * than throwing), so callers always receive a usable task list.
 */
export function loadTasks(): Task[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isTask).map(normalizeTask);
  } catch {
    return [];
  }
}

/** Persists the full list of tasks to `localStorage`, replacing any previous data. */
export function saveTasks(tasks: readonly Task[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

/** Removes all stored tasks. */
export function clearTasks(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}
