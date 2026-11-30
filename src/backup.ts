/**
 * Export/import of the full task list as a JSON "backup" file, per
 * [issue #9](https://github.com/rydevops/taskmanager/issues/9).
 *
 * The pure/data logic (filename generation, serializing a payload, parsing
 * and validating an uploaded file) is kept separate from the DOM
 * side-effects (triggering a browser download via a `Blob` + temporary
 * `<a download>` element, reading a `File` via `FileReader`) so the former
 * can be unit tested directly under jsdom without needing to stub browser
 * download/navigation behavior that jsdom does not implement.
 */
import type { Task } from './task';
import { isTaskArray, normalizeTask } from './storage';
import type { TaskStore } from './taskStore';

/** Zero-pads a number to at least two digits, e.g. `3` -> `'03'`. */
function pad2(value: number): string {
  return value.toString().padStart(2, '0');
}

/**
 * Builds the backup filename for the given date (defaults to now), formatted
 * as `TaskManager-<YYYY-MM-DD>.json` using the local date (zero-padded).
 */
export function backupFileName(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `TaskManager-${year}-${month}-${day}.json`;
}

/** Builds the pretty-printed JSON payload (string) for a backup export. */
export function serializeBackup(tasks: readonly Task[]): string {
  return JSON.stringify(tasks, null, 2);
}

/** Result of attempting to parse/validate an imported backup file's contents. */
export type ImportResult =
  | { readonly success: true; readonly tasks: Task[] }
  | { readonly success: false; readonly error: string };

/**
 * Parses and validates a backup file's raw text content. Returns the parsed
 * tasks on success, or a descriptive error (without throwing) if the content
 * is not valid JSON or doesn't match the expected task-list shape.
 */
export function parseBackup(raw: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { success: false, error: 'File is not valid JSON.' };
  }
  if (!isTaskArray(parsed)) {
    return { success: false, error: 'File does not contain a valid task list.' };
  }
  return { success: true, tasks: parsed.map(normalizeTask) };
}

/**
 * Validates and imports a backup's raw JSON text into `store`, wiping the
 * current task list and replacing it with the imported data. Returns the
 * `ImportResult` so callers can report success/failure; on failure, existing
 * data is left untouched.
 */
export function importBackup(store: TaskStore, raw: string): ImportResult {
  const result = parseBackup(raw);
  if (result.success) {
    store.replaceAll(result.tasks);
  }
  return result;
}

/**
 * Triggers a browser download of the given task list as a backup JSON file,
 * using a `Blob` + temporary `<a download>` element. This is the DOM
 * side-effect half of export; `backupFileName`/`serializeBackup` above hold
 * the testable logic.
 */
export function downloadBackup(tasks: readonly Task[], date: Date = new Date()): void {
  const json = serializeBackup(tasks);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = backupFileName(date);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Reads an uploaded `File` as text and attempts to import it into `store`
 * via `importBackup`. Returns a promise resolving to the `ImportResult`.
 */
export function importBackupFile(store: TaskStore, file: File): Promise<ImportResult> {
  return file.text().then((raw) => importBackup(store, raw));
}
