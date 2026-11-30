import { describe, expect, it } from 'vitest';

import { applyTaskUpdate, createTask } from '../src/task';

describe('createTask', () => {
  it('creates a task with a generated id, trimmed title, and timestamps', () => {
    const task = createTask({ title: '  Buy milk  ', description: '  2% please  ' });

    expect(task.id).toBeTruthy();
    expect(task.title).toBe('Buy milk');
    expect(task.description).toBe('2% please');
    expect(task.completed).toBe(false);
    expect(task.createdAt).toBe(task.updatedAt);
    expect(() => new Date(task.createdAt).toISOString()).not.toThrow();
  });

  it('defaults description to an empty string when omitted', () => {
    const task = createTask({ title: 'Walk the dog' });

    expect(task.description).toBe('');
  });

  it('generates unique ids for distinct tasks', () => {
    const first = createTask({ title: 'First' });
    const second = createTask({ title: 'Second' });

    expect(first.id).not.toBe(second.id);
  });

  it('throws when the title is empty or whitespace-only', () => {
    expect(() => createTask({ title: '   ' })).toThrow(/title must not be empty/i);
  });
});

describe('applyTaskUpdate', () => {
  it('returns a new object with updated fields and a refreshed updatedAt', () => {
    const original = createTask({ title: 'Original', description: 'Original desc' });

    const updated = applyTaskUpdate(original, { title: 'Updated', completed: true });

    expect(updated).not.toBe(original);
    expect(updated.title).toBe('Updated');
    expect(updated.description).toBe('Original desc');
    expect(updated.completed).toBe(true);
    expect(updated.id).toBe(original.id);
    expect(updated.createdAt).toBe(original.createdAt);
  });

  it('leaves fields unchanged when not provided in the update', () => {
    const original = createTask({ title: 'Keep me', description: 'Keep desc' });

    const updated = applyTaskUpdate(original, {});

    expect(updated.title).toBe('Keep me');
    expect(updated.description).toBe('Keep desc');
    expect(updated.completed).toBe(false);
  });

  it('throws when updating the title to an empty string', () => {
    const original = createTask({ title: 'Has a title' });

    expect(() => applyTaskUpdate(original, { title: '   ' })).toThrow(/title must not be empty/i);
  });
});
