import { beforeEach, describe, expect, it } from 'vitest';

import { TaskStore } from '../src/taskStore';
import { loadTasks } from '../src/storage';

describe('TaskStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('starts empty when localStorage has no stored tasks', () => {
    const store = new TaskStore();

    expect(store.getTasks()).toEqual([]);
  });

  it('loads previously persisted tasks on construction', () => {
    const seedStore = new TaskStore();
    seedStore.addTask({ title: 'Persisted task' });

    const reloadedStore = new TaskStore();

    expect(reloadedStore.getTasks()).toHaveLength(1);
    expect(reloadedStore.getTasks()[0]?.title).toBe('Persisted task');
  });

  it('addTask adds and persists a new task', () => {
    const store = new TaskStore();

    const task = store.addTask({ title: 'New task', description: 'Details' });

    expect(store.getTasks()).toHaveLength(1);
    expect(loadTasks()).toEqual([task]);
  });

  it('getTasks returns tasks most-recently-created first', () => {
    const store = new TaskStore();
    const first = store.addTask({ title: 'First' });
    const second = store.addTask({ title: 'Second' });

    const result = store.getTasks();

    expect(result.map((task) => task.id)).toEqual([second.id, first.id]);
  });

  it('updateTask updates and persists fields for an existing task', () => {
    const store = new TaskStore();
    const task = store.addTask({ title: 'Original' });

    const updated = store.updateTask(task.id, { title: 'Changed', completed: true });

    expect(updated?.title).toBe('Changed');
    expect(updated?.completed).toBe(true);
    expect(loadTasks().find((t) => t.id === task.id)?.title).toBe('Changed');
  });

  it('updateTask returns undefined for an unknown id', () => {
    const store = new TaskStore();

    expect(store.updateTask('missing-id', { title: 'X' })).toBeUndefined();
  });

  it('toggleCompleted flips the completed flag', () => {
    const store = new TaskStore();
    const task = store.addTask({ title: 'Toggle me' });

    const toggledOnce = store.toggleCompleted(task.id);
    const toggledTwice = store.toggleCompleted(task.id);

    expect(toggledOnce?.completed).toBe(true);
    expect(toggledTwice?.completed).toBe(false);
  });

  it('toggleCompleted returns undefined for an unknown id', () => {
    const store = new TaskStore();

    expect(store.toggleCompleted('missing-id')).toBeUndefined();
  });

  it('deleteTask removes and persists the deletion, returning true', () => {
    const store = new TaskStore();
    const task = store.addTask({ title: 'Delete me' });

    const removed = store.deleteTask(task.id);

    expect(removed).toBe(true);
    expect(store.getTasks()).toEqual([]);
    expect(loadTasks()).toEqual([]);
  });

  it('deleteTask returns false for an unknown id', () => {
    const store = new TaskStore();
    store.addTask({ title: 'Keep me' });

    const removed = store.deleteTask('missing-id');

    expect(removed).toBe(false);
    expect(store.getTasks()).toHaveLength(1);
  });
});
