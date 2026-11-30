/**
 * Task-list management: an in-memory list of tasks that stays synchronized
 * with `localStorage` via the `storage` module. Kept separate from any DOM
 * concerns so it can be unit tested directly.
 */
import {
  applyTaskUpdate,
  createTask,
  type NewTaskInput,
  type Task,
  type TaskUpdateInput,
} from './task';
import { loadTasks, saveTasks } from './storage';

export class TaskStore {
  private tasks: Task[];

  constructor() {
    this.tasks = loadTasks();
  }

  /**
   * Returns a read-only snapshot of all tasks, most recently created first.
   * Ties (tasks created within the same millisecond) are broken by reversing
   * insertion order, since the array is reversed before a stable sort.
   */
  getTasks(): readonly Task[] {
    return [...this.tasks].reverse().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /** Creates and persists a new task, returning it. */
  addTask(input: NewTaskInput): Task {
    const task = createTask(input);
    this.tasks.push(task);
    this.persist();
    return task;
  }

  /** Updates and persists an existing task by id. Returns the updated task, or `undefined` if not found. */
  updateTask(id: string, update: TaskUpdateInput): Task | undefined {
    const index = this.tasks.findIndex((task) => task.id === id);
    const existing = this.tasks[index];
    if (index === -1 || existing === undefined) {
      return undefined;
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
   * Wipes the current task list and replaces it with `tasks`, persisting the
   * result. Used by backup import to restore a previously exported dataset.
   */
  replaceAll(tasks: readonly Task[]): void {
    this.tasks = [...tasks];
    this.persist();
  }

  /** Deletes the task with the given id. Returns `true` if a task was removed. */
  deleteTask(id: string): boolean {
    const originalLength = this.tasks.length;
    this.tasks = this.tasks.filter((task) => task.id !== id);
    const removed = this.tasks.length !== originalLength;
    if (removed) {
      this.persist();
    }
    return removed;
  }

  private persist(): void {
    saveTasks(this.tasks);
  }
}
