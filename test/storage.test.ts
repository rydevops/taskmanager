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

  it('fills in defaults for tasks persisted before priority/dates/references/parentId existed', () => {
    window.localStorage.setItem(
      'taskmanager.tasks',
      JSON.stringify([
        {
          id: 'legacy-1',
          title: 'Legacy task',
          description: 'desc',
          completed: false,
          createdAt: '2020-01-01T00:00:00.000Z',
          updatedAt: '2020-01-01T00:00:00.000Z',
        },
      ]),
    );

    const [task] = loadTasks();

    expect(task?.priority).toBe('none');
    expect(task?.dueDate).toBeNull();
    expect(task?.reminderDate).toBeNull();
    expect(task?.parentId).toBeNull();
    expect(task?.references).toEqual([]);
    expect(task?.notes).toEqual([]);
  });

  it('filters out entries whose notes are not an array of valid TaskNote objects', () => {
    const validTask = createTask({ title: 'Valid' });
    window.localStorage.setItem(
      'taskmanager.tasks',
      JSON.stringify([validTask, { ...validTask, id: 'bad-notes', notes: [{ id: 'n1' }] }]),
    );

    expect(loadTasks()).toEqual([validTask]);
  });
});
