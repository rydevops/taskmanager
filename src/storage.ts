/**
 * Local persistence for tasks, backed by the browser's `localStorage`.
 *
 * `localStorage` is used (rather than IndexedDB) per AGENT.md's "no backend"
 * constraint and because it is the simplest storage mechanism sufficient for
 * a flat list of tasks. All data is namespaced under a single storage key as
 * a JSON array, which also keeps future export/import (whole-dataset backup)
 * straightforward.
 */
import type { Task } from './task';

const STORAGE_KEY = 'taskmanager.tasks';

/**
 * Narrows an unknown value to a `Task`, without using `any`. Exported so
 * other modules (e.g. backup import validation) can reuse this type guard
 * rather than duplicating it.
 */
export function isTask(value: unknown): value is Task {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['id'] === 'string' &&
    typeof candidate['title'] === 'string' &&
    typeof candidate['description'] === 'string' &&
    typeof candidate['completed'] === 'boolean' &&
    typeof candidate['createdAt'] === 'string' &&
    typeof candidate['updatedAt'] === 'string'
  );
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
    return parsed.filter(isTask);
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
