/**
 * Typed data model for a single task managed by the application.
 *
 * Task identifiers are generated client-side (see `createTask`) since there
 * is no backend; timestamps are stored as ISO 8601 strings so that tasks can
 * be serialized to/from JSON (e.g. for localStorage persistence and future
 * backup export/import) without any loss of information.
 */
export const TASK_PRIORITIES = ['none', 'low', 'medium', 'high'] as const;

/** A task's relative importance. `'none'` is the default for new tasks. */
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

/**
 * A link to an external source related to a task (e.g. an email, a
 * SharePoint site, or any other website). `label` is the human-readable
 * display text; `url` is the target link.
 */
export interface TaskReference {
  readonly id: string;
  label: string;
  url: string;
}

export interface Task {
  readonly id: string;
  title: string;
  description: string;
  completed: boolean;
  readonly createdAt: string;
  updatedAt: string;
  priority: TaskPriority;
  /** Date the task is due, as a `YYYY-MM-DD` string, or `null` if unset. */
  dueDate: string | null;
  /** Date to be reminded about the task, as a `YYYY-MM-DD` string, or `null` if unset. */
  reminderDate: string | null;
  /** Id of the parent task, or `null` if this is a top-level task. */
  parentId: string | null;
  references: TaskReference[];
}

/**
 * Fields a caller may supply when creating a new task. `title` is required;
 * all other fields are optional and default per `createTask`'s behavior.
 */
export interface NewTaskInput {
  title: string;
  description?: string;
  priority?: TaskPriority;
  dueDate?: string | null;
  reminderDate?: string | null;
  parentId?: string | null;
  references?: readonly TaskReference[];
}

/**
 * Fields a caller may supply when updating an existing task. All fields are
 * optional so that callers can patch only what changed.
 */
export interface TaskUpdateInput {
  title?: string;
  description?: string;
  completed?: boolean;
  priority?: TaskPriority;
  dueDate?: string | null;
  reminderDate?: string | null;
  parentId?: string | null;
  references?: readonly TaskReference[];
}

/**
 * Generates a reasonably unique id. Prefers the standard `crypto.randomUUID`
 * when available (all modern browsers), falling back to a timestamp + random
 * suffix for environments where it is not (e.g. older test runners). Used
 * both for task ids and task reference ids.
 */
export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Creates a new `TaskReference` with a generated id from a label and url. */
export function createTaskReference(label: string, url: string): TaskReference {
  const trimmedLabel = label.trim();
  const trimmedUrl = url.trim();
  if (trimmedLabel.length === 0) {
    throw new Error('Reference label must not be empty.');
  }
  if (trimmedUrl.length === 0) {
    throw new Error('Reference url must not be empty.');
  }
  return { id: generateId(), label: trimmedLabel, url: trimmedUrl };
}

/** Creates a new task with a generated id and created/updated timestamps. */
export function createTask(input: NewTaskInput): Task {
  const now = new Date().toISOString();
  const title = input.title.trim();
  if (title.length === 0) {
    throw new Error('Task title must not be empty.');
  }
  return {
    id: generateId(),
    title,
    description: input.description?.trim() ?? '',
    completed: false,
    createdAt: now,
    updatedAt: now,
    priority: input.priority ?? 'none',
    dueDate: input.dueDate ?? null,
    reminderDate: input.reminderDate ?? null,
    parentId: input.parentId ?? null,
    references: input.references ? [...input.references] : [],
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
    priority: update.priority ?? task.priority,
    dueDate: update.dueDate !== undefined ? update.dueDate : task.dueDate,
    reminderDate: update.reminderDate !== undefined ? update.reminderDate : task.reminderDate,
    parentId: update.parentId !== undefined ? update.parentId : task.parentId,
    references: update.references ? [...update.references] : task.references,
    updatedAt: new Date().toISOString(),
  };
}
