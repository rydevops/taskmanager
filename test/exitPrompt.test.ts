import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createTask } from '../src/task';
import { TaskStore } from '../src/taskStore';
import * as backup from '../src/backup';
import { initExitPrompt } from '../src/exitPrompt';

describe('initExitPrompt', () => {
  let downloadBackupSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    window.localStorage.clear();
    downloadBackupSpy = vi.spyOn(backup, 'downloadBackup').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('registers beforeunload and pagehide listeners on the given target', () => {
    const addEventListener = vi.fn();
    const target = { addEventListener } as unknown as EventTarget;
    const store = new TaskStore();

    initExitPrompt(store, target);

    expect(addEventListener).toHaveBeenCalledWith('beforeunload', expect.any(Function));
    expect(addEventListener).toHaveBeenCalledWith('pagehide', expect.any(Function));
  });

  it('exports a backup of the current tasks when beforeunload fires and tasks exist', () => {
    const store = new TaskStore();
    store.addTask({ title: 'Task A' });

    const target = new EventTarget();
    initExitPrompt(store, target);
    target.dispatchEvent(new Event('beforeunload'));

    expect(downloadBackupSpy).toHaveBeenCalledTimes(1);
    expect(downloadBackupSpy).toHaveBeenCalledWith(store.getTasks());
  });

  it('exports a backup when pagehide fires and tasks exist', () => {
    const store = new TaskStore();
    store.addTask({ title: 'Task A' });

    const target = new EventTarget();
    initExitPrompt(store, target);
    target.dispatchEvent(new Event('pagehide'));

    expect(downloadBackupSpy).toHaveBeenCalledTimes(1);
  });

  it('does not export a backup when there are no tasks', () => {
    const store = new TaskStore();

    const target = new EventTarget();
    initExitPrompt(store, target);
    target.dispatchEvent(new Event('beforeunload'));
    target.dispatchEvent(new Event('pagehide'));

    expect(downloadBackupSpy).not.toHaveBeenCalled();
  });

  it('stops exporting once all tasks have been deleted', () => {
    const store = new TaskStore();
    const task = createTask({ title: 'Task A' });
    store.addTask(task);
    store.deleteTask(store.getTasks()[0]?.id ?? '');

    const target = new EventTarget();
    initExitPrompt(store, target);
    target.dispatchEvent(new Event('beforeunload'));

    expect(downloadBackupSpy).not.toHaveBeenCalled();
  });
});
