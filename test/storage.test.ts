import { beforeEach, describe, expect, it } from 'vitest';

import { createTask } from '../src/task';
import { clearTasks, loadTasks, saveTasks } from '../src/storage';

describe('storage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('returns an empty array when nothing has been stored', () => {
    expect(loadTasks()).toEqual([]);
  });

  it('round-trips tasks saved via saveTasks', () => {
    const tasks = [createTask({ title: 'Task A' }), createTask({ title: 'Task B' })];

    saveTasks(tasks);

    expect(loadTasks()).toEqual(tasks);
  });

  it('returns an empty array when the stored data is not valid JSON', () => {
    window.localStorage.setItem('taskmanager.tasks', 'not json{');

    expect(loadTasks()).toEqual([]);
  });

  it('returns an empty array when the stored data is not an array', () => {
    window.localStorage.setItem('taskmanager.tasks', JSON.stringify({ not: 'an array' }));

    expect(loadTasks()).toEqual([]);
  });

  it('filters out entries that do not look like tasks', () => {
    const validTask = createTask({ title: 'Valid' });
    window.localStorage.setItem(
      'taskmanager.tasks',
      JSON.stringify([validTask, { id: 'bad', title: 'missing fields' }, null, 42]),
    );

    expect(loadTasks()).toEqual([validTask]);
  });

  it('clearTasks removes all stored data', () => {
    saveTasks([createTask({ title: 'Task' })]);

    clearTasks();

    expect(loadTasks()).toEqual([]);
    expect(window.localStorage.getItem('taskmanager.tasks')).toBeNull();
  });
});
