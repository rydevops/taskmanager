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

  it('changing the priority select updates the task priority', () => {
    store.addTask({ title: 'Prioritize me' });
    renderApp(container, store);

    const select = container.querySelector<HTMLSelectElement>('.task-item .task-priority-select');
    expect(select).not.toBeNull();
    select!.value = 'high';
    select!.dispatchEvent(new Event('change'));

    expect(store.getTasks()[0]?.priority).toBe('high');
  });

  it('setting the due date input updates the task due date', () => {
    store.addTask({ title: 'Has a due date' });
    renderApp(container, store);

    const dueInput = container.querySelector<HTMLInputElement>('input[aria-label^="Due date for"]');
    expect(dueInput).not.toBeNull();
    dueInput!.value = '2030-05-01';
    dueInput!.dispatchEvent(new Event('change'));

    expect(store.getTasks()[0]?.dueDate).toBe('2030-05-01');
  });

  it('adding a reference via the reference form attaches it to the task', () => {
    store.addTask({ title: 'Needs a reference' });
    renderApp(container, store);

    const labelInput = container.querySelector<HTMLInputElement>(
      'input[aria-label="New reference label"]',
    );
    const urlInput = container.querySelector<HTMLInputElement>(
      'input[aria-label="New reference URL"]',
    );
    const referenceForm = container.querySelector<HTMLFormElement>('.task-item__reference-form');
    expect(labelInput && urlInput && referenceForm).toBeTruthy();

    labelInput!.value = 'Spec doc';
    urlInput!.value = 'https://example.com/spec';
    referenceForm!.dispatchEvent(new Event('submit', { cancelable: true }));

    const references = store.getTasks()[0]?.references ?? [];
    expect(references).toHaveLength(1);
    expect(references[0]).toMatchObject({ label: 'Spec doc', url: 'https://example.com/spec' });
    expect(container.querySelector('.task-item__reference-list a')?.textContent).toBe('Spec doc');
  });

  it('adding a sub-task via "Add sub-task" nests it under the parent task', () => {
    const parent = store.addTask({ title: 'Parent task' });
    renderApp(container, store);

    const toggle = container.querySelector<HTMLButtonElement>('.task-item__add-subtask-toggle');
    expect(toggle).not.toBeNull();
    toggle!.click();

    const subtaskTitleInputs = container.querySelectorAll<HTMLInputElement>(
      'input[aria-label="Task title"]',
    );
    // Index 0 is the top-level add-task form; index 1 is the revealed sub-task form.
    const subtaskTitleInput = subtaskTitleInputs[1];
    if (!subtaskTitleInput) {
      throw new Error('Sub-task title input not found');
    }
    subtaskTitleInput.value = 'Child task';
    subtaskTitleInput.closest('form')!.dispatchEvent(new Event('submit', { cancelable: true }));

    expect(store.getChildren(parent.id)).toHaveLength(1);
    expect(container.querySelectorAll('.task-list--nested .task-item')).toHaveLength(1);
  });
});

describe('renderApp search/filter bar', () => {
  let container: HTMLDivElement;
  let store: TaskStore;

  beforeEach(() => {
    window.localStorage.clear();
    container = document.createElement('div');
    store = new TaskStore();
  });

  function getSearchInput(): HTMLInputElement {
    const input = container.querySelector<HTMLInputElement>('.search-filter-bar__text');
    if (!input) {
      throw new Error('Search input not found');
    }
    return input;
  }

  function getStatusSelect(): HTMLSelectElement {
    const select = container.querySelector<HTMLSelectElement>('.search-filter-bar__status');
    if (!select) {
      throw new Error('Status filter select not found');
    }
    return select;
  }

  function getClearButton(): HTMLButtonElement {
    const button = container.querySelector<HTMLButtonElement>('.search-filter-bar__clear');
    if (!button) {
      throw new Error('Clear filters button not found');
    }
    return button;
  }

  function visibleTitles(): string[] {
    return Array.from(container.querySelectorAll<HTMLInputElement>('.task-item__title')).map(
      (input) => input.value,
    );
  }

  it('typing a search term hides non-matching tasks and keeps matching ones visible', () => {
    store.addTask({ title: 'Write quarterly report' });
    store.addTask({ title: 'Buy groceries' });
    renderApp(container, store);

    const searchInput = getSearchInput();
    searchInput.value = 'quarterly';
    searchInput.dispatchEvent(new Event('input'));

    expect(visibleTitles()).toEqual(['Write quarterly report']);
    expect(container.querySelector('.task-list__no-results')).toBeNull();
  });

  it('keeps a parent task visible when only its sub-task matches the filter', () => {
    const parent = store.addTask({ title: 'Project Alpha' });
    store.addTask({ title: 'Find this nested item', parentId: parent.id });
    store.addTask({ title: 'Project Beta' });
    renderApp(container, store);

    const searchInput = getSearchInput();
    searchInput.value = 'nested';
    searchInput.dispatchEvent(new Event('input'));

    expect(visibleTitles()).toEqual(['Project Alpha', 'Find this nested item']);
  });

  it('selecting the completed status filter hides incomplete tasks', () => {
    store.addTask({ title: 'Incomplete task' });
    const completedTask = store.addTask({ title: 'Completed task' });
    store.toggleCompleted(completedTask.id);
    renderApp(container, store);

    const statusSelect = getStatusSelect();
    statusSelect.value = 'completed';
    statusSelect.dispatchEvent(new Event('change'));

    expect(visibleTitles()).toEqual(['Completed task']);
  });

  it('clearing filters restores the full list', () => {
    store.addTask({ title: 'Write quarterly report' });
    store.addTask({ title: 'Buy groceries' });
    renderApp(container, store);

    const searchInput = getSearchInput();
    searchInput.value = 'quarterly';
    searchInput.dispatchEvent(new Event('input'));
    expect(visibleTitles()).toEqual(['Write quarterly report']);

    getClearButton().click();

    expect(searchInput.value).toBe('');
    expect(visibleTitles().sort()).toEqual(['Buy groceries', 'Write quarterly report'].sort());
  });

  it('shows a distinct no-results message when no task matches the filter', () => {
    store.addTask({ title: 'Buy groceries' });
    renderApp(container, store);

    const searchInput = getSearchInput();
    searchInput.value = 'nonexistent search term';
    searchInput.dispatchEvent(new Event('input'));

    expect(container.querySelector('.task-list__no-results')).not.toBeNull();
    expect(container.querySelector('.task-list__empty')).toBeNull();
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
