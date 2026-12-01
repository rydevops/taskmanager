/**
 * Task-list management: an in-memory list of tasks that stays synchronized
 * with `localStorage` via the `storage` module. Kept separate from any DOM
 * concerns so it can be unit tested directly.
 */
import {
  applyTaskUpdate,
  createTask,
  createTaskNote,
  type NewTaskInput,
  type Task,
  type TaskUpdateInput,
} from './task';
import { clearTasks, loadTasks, saveTasks } from './storage';

export class TaskStore {
  private tasks: Task[];

  /**
   * Tracks whether any task data has changed since the last export, so
   * `exitPrompt.ts` can warn before leaving only when there's actually
   * something unexported at risk. Starts `false` on load (the in-memory
   * state matches what's persisted), flips to `true` on every mutation via
   * `persist()`, and is cleared by `markExported()`/`resetAll()`.
   */
  private dirty = false;

  constructor() {
    this.tasks = loadTasks();
  }

  /** Returns `true` if any task has changed since the last `markExported()` call. */
  hasUnsavedChanges(): boolean {
    return this.dirty;
  }

  /**
   * Marks the current task data as exported/backed-up, clearing the
   * unsaved-changes flag. Call this immediately after a successful export
   * (see `backupControls.ts`).
   */
  markExported(): void {
    this.dirty = false;
  }

  /**
   * Returns a read-only snapshot of all tasks, most recently created first.
   * Ties (tasks created within the same millisecond) are broken by reversing
   * insertion order, since the array is reversed before a stable sort.
   */
  getTasks(): readonly Task[] {
    return [...this.tasks].reverse().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /**
   * Returns the top-level (non-sub-task) tasks, most recently created first.
   */
  getRootTasks(): readonly Task[] {
    return this.getTasks().filter((task) => task.parentId === null);
  }

  /** Returns the direct sub-tasks of the task with the given id, most recently created first. */
  getChildren(parentId: string): readonly Task[] {
    return this.getTasks().filter((task) => task.parentId === parentId);
  }

  /** Returns `true` if `descendantId` is `ancestorId` itself or a (possibly indirect) sub-task of it. */
  private isSameOrDescendant(ancestorId: string, descendantId: string): boolean {
    let current: Task | undefined = this.tasks.find((task) => task.id === descendantId);
    while (current !== undefined) {
      if (current.id === ancestorId) {
        return true;
      }
      const parentId: string | null = current.parentId;
      current = parentId === null ? undefined : this.tasks.find((task) => task.id === parentId);
    }
    return false;
  }

  /**
   * Creates and persists a new task, returning it. If `input.parentId` is
   * set, the new task is created as a sub-task of that task; an `Error` is
   * thrown if no task with that id exists.
   */
  addTask(input: NewTaskInput): Task {
    if (input.parentId != null && !this.tasks.some((task) => task.id === input.parentId)) {
      throw new Error(`Parent task "${input.parentId}" not found.`);
    }
    const task = createTask(input);
    this.tasks.push(task);
    this.persist();
    return task;
  }

  /**
   * Updates and persists an existing task by id. Returns the updated task,
   * or `undefined` if not found. Throws an `Error` if `update.parentId`
   * would reparent the task to itself or to one of its own descendants
   * (which would create a cycle), or to a non-existent task.
   */
  updateTask(id: string, update: TaskUpdateInput): Task | undefined {
    const index = this.tasks.findIndex((task) => task.id === id);
    const existing = this.tasks[index];
    if (index === -1 || existing === undefined) {
      return undefined;
    }
    if (update.parentId != null) {
      if (!this.tasks.some((task) => task.id === update.parentId)) {
        throw new Error(`Parent task "${update.parentId}" not found.`);
      }
      if (this.isSameOrDescendant(id, update.parentId)) {
        throw new Error('Cannot set a task\u2019s parent to itself or one of its own sub-tasks.');
      }
    }
    const updated = applyTaskUpdate(existing, update);
    this.tasks[index] = updated;
    this.persist();
    return updated;
  }

  /** Toggles the `completed` state of the task with the given id. */
  toggleCompleted(id: string): Task | undefined {
    const existing = this.tasks.find((task) => task.id === id);
    if (existing === undefined) {
      return undefined;
    }
    return this.updateTask(id, { completed: !existing.completed });
  }

  /**
   * Appends a new, timestamped note to the task with the given id. Returns
   * the updated task, or `undefined` if not found. Throws an `Error` if
   * `text` is empty/whitespace-only (via `createTaskNote`).
   *
   * **Design decision (append-only notes, issue #33):** unlike
   * `references`, there is deliberately no `removeNote`/`updateNote` here
   * and `notes` is not part of `TaskUpdateInput` - notes are meant to be a
   * running log of free-form thoughts/events over a task's lifetime (e.g.
   * "called the vendor, waiting on a quote"), where the value is in an
   * immutable, chronological record rather than an editable field. This
   * keeps the feature simple (per the issue's "keep it simple" guidance)
   * and sidesteps needing confirmation UI for note deletion. If a real need
   * for editing/removing individual notes emerges later, this is the single
   * place to add it.
   */
  addNote(id: string, text: string): Task | undefined {
    const index = this.tasks.findIndex((task) => task.id === id);
    const existing = this.tasks[index];
    if (index === -1 || existing === undefined) {
      return undefined;
    }
    const note = createTaskNote(text);
    const updated: Task = {
      ...existing,
      notes: [...existing.notes, note],
      updatedAt: new Date().toISOString(),
    };
    this.tasks[index] = updated;
    this.persist();
    return updated;
  }

  /**
   * Wipes the current task list and replaces it with `tasks`, persisting the
   * result. Used by backup import to restore a previously exported dataset.
   */
  replaceAll(tasks: readonly Task[]): void {
    this.tasks = [...tasks];
    this.persist();
  }

  /**
   * Deletes the task with the given id, along with all of its (possibly
   * nested) sub-tasks. Returns `true` if a task was removed.
   */
  deleteTask(id: string): boolean {
    const idsToDelete = new Set<string>([id]);
    // Repeatedly sweep for children of ids already marked for deletion,
    // since sub-tasks may be nested more than one level deep.
    let added = true;
    while (added) {
      added = false;
      for (const task of this.tasks) {
        if (task.parentId !== null && idsToDelete.has(task.parentId) && !idsToDelete.has(task.id)) {
          idsToDelete.add(task.id);
          added = true;
        }
      }
    }
    const originalLength = this.tasks.length;
    this.tasks = this.tasks.filter((task) => !idsToDelete.has(task.id));
    const removed = this.tasks.length !== originalLength;
    if (removed) {
      this.persist();
    }
    return removed;
  }

  /**
   * Completely wipes the "database": clears the in-memory task list and
   * removes all persisted data from `localStorage` (via `clearTasks`,
   * rather than `saveTasks([])`, so no empty-array entry is left behind
   * under the storage key either). Used by the settings page's destructive
   * "Reset environment" action; irreversible.
   *
   * Clears `dirty` too: with no tasks left, there is nothing unexported to
   * warn about on exit.
   */
  resetAll(): void {
    this.tasks = [];
    this.dirty = false;
    clearTasks();
  }

  private persist(): void {
    saveTasks(this.tasks);
    this.dirty = true;
  }
}
