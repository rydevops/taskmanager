import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createTask } from '../src/task';
import { TaskStore } from '../src/taskStore';
import {
  backupFileName,
  downloadBackup,
  importBackup,
  importBackupFile,
  parseBackup,
  serializeBackup,
} from '../src/backup';

describe('backupFileName', () => {
  it('formats the date as TaskManager-YYYY-MM-DD.json', () => {
    expect(backupFileName(new Date(2026, 10, 30))).toBe('TaskManager-2026-11-30.json');
  });

  it('zero-pads single-digit months and days', () => {
    expect(backupFileName(new Date(2026, 0, 5))).toBe('TaskManager-2026-01-05.json');
  });

  it('defaults to the current date when none is given', () => {
    const now = new Date();
    const expected = `TaskManager-${now.getFullYear()}-${(now.getMonth() + 1)
      .toString()
      .padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}.json`;
    expect(backupFileName()).toBe(expected);
  });
});

describe('serializeBackup', () => {
  it('serializes the task list as pretty-printed JSON', () => {
    const tasks = [createTask({ title: 'Task A' })];
    const json = serializeBackup(tasks);
    expect(JSON.parse(json)).toEqual(tasks);
    expect(json).toContain('\n');
  });

  it('serializes an empty list as an empty JSON array', () => {
    expect(serializeBackup([])).toBe('[]');
  });
});

describe('parseBackup', () => {
  it('returns success with the parsed tasks for a valid backup', () => {
    const tasks = [createTask({ title: 'Task A' }), createTask({ title: 'Task B' })];
    const result = parseBackup(serializeBackup(tasks));
    expect(result).toEqual({ success: true, tasks });
  });

  it('rejects content that is not valid JSON', () => {
    const result = parseBackup('not json{');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toMatch(/not valid JSON/);
    }
  });

  it('rejects JSON that is not an array', () => {
    const result = parseBackup(JSON.stringify({ not: 'a list' }));
    expect(result.success).toBe(false);
  });

  it('rejects an array containing entries that are not valid tasks', () => {
    const validTask = createTask({ title: 'Valid' });
    const result = parseBackup(JSON.stringify([validTask, { id: 'bad' }]));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toMatch(/valid task list/);
    }
  });
});

describe('importBackup', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('wipes current data and restores the imported tasks on success', () => {
    const store = new TaskStore();
    store.addTask({ title: 'Old task' });

    const importedTasks = [createTask({ title: 'Imported task' })];
    const result = importBackup(store, serializeBackup(importedTasks));

    expect(result.success).toBe(true);
    expect(store.getTasks()).toEqual(importedTasks);
  });

  it('round-trips notes through export/import', () => {
    const store = new TaskStore();
    const task = store.addTask({ title: 'Task with notes' });
    const withNote = store.addNote(task.id, 'Called the vendor, waiting on a quote.');

    const importResult = importBackup(store, serializeBackup([withNote!]));

    expect(importResult.success).toBe(true);
    expect(store.getTasks()[0]?.notes).toEqual(withNote?.notes);
  });

  it('leaves existing data untouched when the backup is invalid JSON', () => {
    const store = new TaskStore();
    store.addTask({ title: 'Existing task' });

    const result = importBackup(store, 'not json{');

    expect(result.success).toBe(false);
    expect(store.getTasks()).toHaveLength(1);
    expect(store.getTasks()[0]?.title).toBe('Existing task');
  });

  it('leaves existing data untouched when the backup does not match the task shape', () => {
    const store = new TaskStore();
    store.addTask({ title: 'Existing task' });

    const result = importBackup(store, JSON.stringify([{ id: 'bad' }]));

    expect(result.success).toBe(false);
    expect(store.getTasks()).toHaveLength(1);
  });
});

describe('importBackupFile', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('reads the file content and imports it', async () => {
    const store = new TaskStore();
    const importedTasks = [createTask({ title: 'From file' })];
    const file = new File([serializeBackup(importedTasks)], 'backup.json', {
      type: 'application/json',
    });

    const result = await importBackupFile(store, file);

    expect(result.success).toBe(true);
    expect(store.getTasks()).toEqual(importedTasks);
  });

  it('rejects an invalid file without wiping existing data', async () => {
    const store = new TaskStore();
    store.addTask({ title: 'Existing task' });
    const file = new File(['not json{'], 'backup.json', { type: 'application/json' });

    const result = await importBackupFile(store, file);

    expect(result.success).toBe(false);
    expect(store.getTasks()).toHaveLength(1);
  });
});

describe('downloadBackup', () => {
  // jsdom does not implement real file downloads/navigation, so stub the
  // Blob-URL and anchor-click DOM side-effects to verify they are invoked
  // correctly, consistent with how test/ui.test.ts stubs DOM interactions.
  let createObjectURLSpy: ReturnType<typeof vi.fn>;
  let revokeObjectURLSpy: ReturnType<typeof vi.fn>;
  let anchorClickSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    createObjectURLSpy = vi.fn(() => 'blob:mock-url');
    revokeObjectURLSpy = vi.fn();
    URL.createObjectURL = createObjectURLSpy as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = revokeObjectURLSpy as unknown as typeof URL.revokeObjectURL;
    anchorClickSpy = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
      anchorClickSpy as unknown as () => void,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a Blob URL, triggers a download via a temporary anchor, and revokes the URL', () => {
    const tasks = [createTask({ title: 'Task A' })];

    downloadBackup(tasks, new Date(2026, 10, 30));

    expect(createObjectURLSpy).toHaveBeenCalledTimes(1);
    const [blob] = createObjectURLSpy.mock.calls[0] as [Blob];
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe('application/json');
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-url');
  });
});
