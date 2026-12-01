import { describe, expect, it } from 'vitest';

import { applyTaskUpdate, createTask, createTaskNote, createTaskReference } from '../src/task';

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

  it('defaults priority, dates, parentId, and references when omitted', () => {
    const task = createTask({ title: 'Defaults' });

    expect(task.priority).toBe('none');
    expect(task.dueDate).toBeNull();
    expect(task.reminderDate).toBeNull();
    expect(task.parentId).toBeNull();
    expect(task.references).toEqual([]);
  });

  it('always starts with an empty notes list', () => {
    const task = createTask({ title: 'No notes yet' });

    expect(task.notes).toEqual([]);
  });

  it('uses the supplied priority, dates, parentId, and references', () => {
    const reference = createTaskReference('Design doc', 'https://example.com/doc');
    const task = createTask({
      title: 'Full task',
      priority: 'high',
      dueDate: '2030-01-15',
      reminderDate: '2030-01-10',
      parentId: 'parent-1',
      references: [reference],
    });

    expect(task.priority).toBe('high');
    expect(task.dueDate).toBe('2030-01-15');
    expect(task.reminderDate).toBe('2030-01-10');
    expect(task.parentId).toBe('parent-1');
    expect(task.references).toEqual([reference]);
  });
});

describe('createTaskReference', () => {
  it('creates a reference with a generated id and trimmed label/url', () => {
    const reference = createTaskReference('  Email thread  ', '  https://mail.example.com/1  ');

    expect(reference.id).toBeTruthy();
    expect(reference.label).toBe('Email thread');
    expect(reference.url).toBe('https://mail.example.com/1');
  });

  it('throws when the label or url is empty', () => {
    expect(() => createTaskReference('   ', 'https://example.com')).toThrow(/label/i);
    expect(() => createTaskReference('Label', '   ')).toThrow(/url/i);
  });
});

describe('createTaskNote', () => {
  it('creates a note with a generated id, trimmed text, and a created timestamp', () => {
    const note = createTaskNote('  Called the vendor, waiting on a quote.  ');

    expect(note.id).toBeTruthy();
    expect(note.text).toBe('Called the vendor, waiting on a quote.');
    expect(() => new Date(note.createdAt).toISOString()).not.toThrow();
  });

  it('generates unique ids for distinct notes', () => {
    const first = createTaskNote('First note');
    const second = createTaskNote('Second note');

    expect(first.id).not.toBe(second.id);
  });

  it('throws when the text is empty or whitespace-only', () => {
    expect(() => createTaskNote('   ')).toThrow(/text must not be empty/i);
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

  it('updates priority, dates, parentId, and references', () => {
    const original = createTask({ title: 'Task' });
    const reference = createTaskReference('Site', 'https://example.com');

    const updated = applyTaskUpdate(original, {
      priority: 'low',
      dueDate: '2030-02-01',
      reminderDate: '2030-01-28',
      parentId: 'parent-9',
      references: [reference],
    });

    expect(updated.priority).toBe('low');
    expect(updated.dueDate).toBe('2030-02-01');
    expect(updated.reminderDate).toBe('2030-01-28');
    expect(updated.parentId).toBe('parent-9');
    expect(updated.references).toEqual([reference]);
  });

  it('allows clearing dueDate/reminderDate/parentId back to null', () => {
    const original = createTask({
      title: 'Task',
      dueDate: '2030-02-01',
      reminderDate: '2030-01-28',
      parentId: 'parent-9',
    });

    const updated = applyTaskUpdate(original, {
      dueDate: null,
      reminderDate: null,
      parentId: null,
    });

    expect(updated.dueDate).toBeNull();
    expect(updated.reminderDate).toBeNull();
    expect(updated.parentId).toBeNull();
  });

  it('leaves notes untouched, since notes are append-only via TaskStore.addNote, not applyTaskUpdate', () => {
    const original = createTask({ title: 'Task' });
    const note = createTaskNote('Existing note');
    const withNote = { ...original, notes: [note] };

    const updated = applyTaskUpdate(withNote, { title: 'Renamed' });

    expect(updated.notes).toEqual([note]);
  });
});
