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

  it('addTask creates a sub-task when parentId refers to an existing task', () => {
    const store = new TaskStore();
    const parent = store.addTask({ title: 'Parent' });

    const child = store.addTask({ title: 'Child', parentId: parent.id });

    expect(child.parentId).toBe(parent.id);
    expect(store.getChildren(parent.id).map((t) => t.id)).toEqual([child.id]);
    expect(store.getRootTasks().map((t) => t.id)).toEqual([parent.id]);
  });

  it('addTask throws when parentId does not refer to an existing task', () => {
    const store = new TaskStore();

    expect(() => store.addTask({ title: 'Orphan', parentId: 'missing' })).toThrow(/not found/i);
  });

  it('updateTask throws when reparenting would create a cycle', () => {
    const store = new TaskStore();
    const parent = store.addTask({ title: 'Parent' });
    const child = store.addTask({ title: 'Child', parentId: parent.id });

    expect(() => store.updateTask(parent.id, { parentId: child.id })).toThrow(/cannot set/i);
    expect(() => store.updateTask(child.id, { parentId: child.id })).toThrow(/cannot set/i);
  });

  it('updateTask throws when reparenting to a non-existent task', () => {
    const store = new TaskStore();
    const task = store.addTask({ title: 'Task' });

    expect(() => store.updateTask(task.id, { parentId: 'missing' })).toThrow(/not found/i);
  });

  it('deleteTask cascades to remove nested sub-tasks', () => {
    const store = new TaskStore();
    const parent = store.addTask({ title: 'Parent' });
    const child = store.addTask({ title: 'Child', parentId: parent.id });
    store.addTask({ title: 'Grandchild', parentId: child.id });

    const removed = store.deleteTask(parent.id);

    expect(removed).toBe(true);
    expect(store.getTasks()).toEqual([]);
  });

  it('addNote appends a timestamped note and persists it', () => {
    const store = new TaskStore();
    const task = store.addTask({ title: 'Has notes' });

    const updated = store.addNote(task.id, 'Called the vendor, waiting on a quote.');

    expect(updated?.notes).toHaveLength(1);
    expect(updated?.notes[0]?.text).toBe('Called the vendor, waiting on a quote.');
    expect(updated?.notes[0]?.id).toBeTruthy();
    expect(() => new Date(updated!.notes[0]!.createdAt).toISOString()).not.toThrow();
    expect(loadTasks().find((t) => t.id === task.id)?.notes).toEqual(updated?.notes);
  });

  it('addNote appends subsequent notes in order (oldest first)', () => {
    const store = new TaskStore();
    const task = store.addTask({ title: 'Has notes' });

    store.addNote(task.id, 'First note');
    const updated = store.addNote(task.id, 'Second note');

    expect(updated?.notes.map((n) => n.text)).toEqual(['First note', 'Second note']);
  });

  it('addNote returns undefined for an unknown id', () => {
    const store = new TaskStore();

    expect(store.addNote('missing-id', 'Some text')).toBeUndefined();
  });

  it('addNote throws when the text is empty or whitespace-only', () => {
    const store = new TaskStore();
    const task = store.addTask({ title: 'Has notes' });

    expect(() => store.addNote(task.id, '   ')).toThrow(/text must not be empty/i);
  });

  describe('hasUnsavedChanges / markExported', () => {
    it('starts with no unsaved changes', () => {
      const store = new TaskStore();

      expect(store.hasUnsavedChanges()).toBe(false);
    });

    it('marks changes as unsaved after a mutation', () => {
      const store = new TaskStore();

      store.addTask({ title: 'Task A' });

      expect(store.hasUnsavedChanges()).toBe(true);
    });

    it('clears the unsaved-changes flag after markExported', () => {
      const store = new TaskStore();
      store.addTask({ title: 'Task A' });

      store.markExported();

      expect(store.hasUnsavedChanges()).toBe(false);
    });

    it('marks changes as unsaved again after a further mutation post-export', () => {
      const store = new TaskStore();
      const task = store.addTask({ title: 'Task A' });
      store.markExported();

      store.updateTask(task.id, { title: 'Task A (edited)' });

      expect(store.hasUnsavedChanges()).toBe(true);
    });

    it('clears the unsaved-changes flag after resetAll', () => {
      const store = new TaskStore();
      store.addTask({ title: 'Task A' });

      store.resetAll();

      expect(store.hasUnsavedChanges()).toBe(false);
    });
  });
});
