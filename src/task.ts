/**
 * Typed data model for a single task managed by the application.
 *
 * Task identifiers are generated client-side (see `createTask`) since there
 * is no backend; timestamps are stored as ISO 8601 strings so that tasks can
 * be serialized to/from JSON (e.g. for localStorage persistence and future
 * backup export/import) without any loss of information.
 */
export interface Task {
  readonly id: string;
  title: string;
  description: string;
  completed: boolean;
  readonly createdAt: string;
  updatedAt: string;
}

/**
 * Fields a caller may supply when creating a new task. `title` is required;
 * `description` defaults to an empty string when omitted.
 */
export interface NewTaskInput {
  title: string;
  description?: string;
}

/**
 * Fields a caller may supply when updating an existing task. All fields are
 * optional so that callers can patch only what changed.
 */
export interface TaskUpdateInput {
  title?: string;
  description?: string;
  completed?: boolean;
}

/**
 * Generates a reasonably unique task id. Prefers the standard `crypto.randomUUID`
 * when available (all modern browsers), falling back to a timestamp + random
 * suffix for environments where it is not (e.g. older test runners).
 */
function generateTaskId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Creates a new task with a generated id and created/updated timestamps. */
export function createTask(input: NewTaskInput): Task {
  const now = new Date().toISOString();
  const title = input.title.trim();
  if (title.length === 0) {
    throw new Error('Task title must not be empty.');
  }
  return {
    id: generateTaskId(),
    title,
    description: input.description?.trim() ?? '',
    completed: false,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Returns a new task object with the given updates applied and `updatedAt`
 * refreshed. Does not mutate the original task.
 */
export function applyTaskUpdate(task: Task, update: TaskUpdateInput): Task {
  const nextTitle = update.title !== undefined ? update.title.trim() : task.title;
  if (nextTitle.length === 0) {
    throw new Error('Task title must not be empty.');
  }
  return {
    ...task,
    title: nextTitle,
    description: update.description !== undefined ? update.description.trim() : task.description,
    completed: update.completed ?? task.completed,
    updatedAt: new Date().toISOString(),
  };
}
