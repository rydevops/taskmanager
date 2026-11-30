import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { serializeBackup } from '../src/backup';
import { createTask } from '../src/task';
import { TaskStore } from '../src/taskStore';
import { renderApp } from '../src/ui';

describe('renderApp', () => {
  let container: HTMLDivElement;
  let store: TaskStore;

  beforeEach(() => {
    window.localStorage.clear();
    container = document.createElement('div');
    store = new TaskStore();
  });

  function getTitleInput(): HTMLInputElement {
    const input = container.querySelector<HTMLInputElement>('input[aria-label="Task title"]');
    if (!input) {
      throw new Error('Title input not found');
    }
    return input;
  }

  function getForm(): HTMLFormElement {
    const form = container.querySelector('form');
    if (!form) {
      throw new Error('Form not found');
    }
    return form;
  }

  it('shows an empty-state message when there are no tasks', () => {
    renderApp(container, store);

    expect(container.querySelector('.task-list__empty')).not.toBeNull();
  });

  it('adding a task via the form renders it in the list and persists it', () => {
    renderApp(container, store);

    getTitleInput().value = 'Write report';
    getForm().dispatchEvent(new Event('submit', { cancelable: true }));

    expect(container.querySelectorAll('.task-item')).toHaveLength(1);
    expect(store.getTasks()).toHaveLength(1);
    expect(store.getTasks()[0]?.title).toBe('Write report');
  });

  it('checking the completed checkbox toggles task completion', () => {
    store.addTask({ title: 'Existing task' });
    renderApp(container, store);

    const checkbox = container.querySelector<HTMLInputElement>('.task-item input[type="checkbox"]');
    expect(checkbox).not.toBeNull();
    checkbox!.checked = true;
    checkbox!.dispatchEvent(new Event('change'));

    expect(store.getTasks()[0]?.completed).toBe(true);
  });

  it('clicking delete removes the task from the list and store', () => {
    store.addTask({ title: 'Removable task' });
    renderApp(container, store);

    const deleteButton = container.querySelector<HTMLButtonElement>('.task-item__delete');
    expect(deleteButton).not.toBeNull();
    deleteButton!.dispatchEvent(new Event('click', { bubbles: true }));

    expect(container.querySelectorAll('.task-item')).toHaveLength(0);
    expect(store.getTasks()).toHaveLength(0);
  });
});

describe('renderApp backup controls', () => {
  let container: HTMLDivElement;
  let store: TaskStore;
  let createObjectURLSpy: ReturnType<typeof vi.fn>;
  let anchorClickSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    window.localStorage.clear();
    container = document.createElement('div');
    store = new TaskStore();
    createObjectURLSpy = vi.fn(() => 'blob:mock-url');
    URL.createObjectURL = createObjectURLSpy as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn();
    anchorClickSpy = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
      anchorClickSpy as unknown as () => void,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function getExportButton(): HTMLButtonElement {
    const button = container.querySelector<HTMLButtonElement>('.backup-controls__export');
    if (!button) {
      throw new Error('Export button not found');
    }
    return button;
  }

  function getImportInput(): HTMLInputElement {
    const input = container.querySelector<HTMLInputElement>('.backup-controls__import');
    if (!input) {
      throw new Error('Import input not found');
    }
    return input;
  }

  function dispatchFileSelection(input: HTMLInputElement, file: File): void {
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
  }

  it('clicking Export triggers a backup download', () => {
    store.addTask({ title: 'Existing task' });
    renderApp(container, store);

    getExportButton().click();

    expect(createObjectURLSpy).toHaveBeenCalledTimes(1);
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
  });

  it('importing a valid backup file wipes and restores data, then re-renders', async () => {
    store.addTask({ title: 'Old task' });
    renderApp(container, store);

    const importedTasks = [createTask({ title: 'Imported task' })];
    const file = new File([serializeBackup(importedTasks)], 'backup.json', {
      type: 'application/json',
    });
    dispatchFileSelection(getImportInput(), file);

    await vi.waitFor(() => {
      expect(store.getTasks()).toHaveLength(1);
    });
    expect(store.getTasks()[0]?.title).toBe('Imported task');
    expect(container.querySelectorAll('.task-item')).toHaveLength(1);
    expect(container.querySelector('.backup-controls__error')?.hasAttribute('hidden')).toBe(true);
  });

  it('importing an invalid backup file shows an error and leaves data untouched', async () => {
    store.addTask({ title: 'Existing task' });
    renderApp(container, store);

    const file = new File(['not json{'], 'backup.json', { type: 'application/json' });
    dispatchFileSelection(getImportInput(), file);

    await vi.waitFor(() => {
      expect(container.querySelector('.backup-controls__error')?.hasAttribute('hidden')).toBe(
        false,
      );
    });
    expect(store.getTasks()).toHaveLength(1);
    expect(store.getTasks()[0]?.title).toBe('Existing task');
  });
});
