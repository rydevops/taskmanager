import { beforeEach, describe, expect, it } from 'vitest';

import { createTask } from '../src/task';
import { TaskStore } from '../src/taskStore';
import { buildTaskItem } from '../src/ui/taskItem';
import { buildTaskForm } from '../src/ui/taskForm';

describe('buildTaskItem', () => {
  let store: TaskStore;

  beforeEach(() => {
    window.localStorage.clear();
    store = new TaskStore();
  });

  function render(task: ReturnType<typeof createTask>): HTMLLIElement {
    return buildTaskItem(task, store, () => {});
  }

  it('defaults to rendered (view) mode for title and description', () => {
    const task = store.addTask({ title: '**Bold** title', description: '# Heading\ndescription' });
    const item = render(task);

    const titleRendered = item.querySelector<HTMLDivElement>('.task-item__title--rendered');
    const descriptionRendered = item.querySelector<HTMLDivElement>(
      '.task-item__description--rendered',
    );
    expect(titleRendered?.hidden).toBe(false);
    expect(titleRendered?.innerHTML).toBe('<p><strong>Bold</strong> title</p>');
    expect(descriptionRendered?.hidden).toBe(false);
    expect(descriptionRendered?.innerHTML).toBe('<h1>Heading</h1><p>description</p>');

    expect(item.querySelector<HTMLInputElement>('.task-item__title--editor')?.hidden).toBe(true);
    expect(item.querySelector<HTMLTextAreaElement>('.task-item__description--editor')?.hidden).toBe(
      true,
    );
  });

  it('clicking the rendered title switches to the editor with the raw markdown value', () => {
    const task = store.addTask({ title: '**Bold** title' });
    const item = render(task);

    const titleRendered = item.querySelector<HTMLDivElement>('.task-item__title--rendered');
    titleRendered!.dispatchEvent(new Event('click', { bubbles: true }));

    const titleEditor = item.querySelector<HTMLInputElement>('.task-item__title--editor');
    expect(titleRendered!.hidden).toBe(true);
    expect(titleEditor?.hidden).toBe(false);
    expect(titleEditor?.value).toBe('**Bold** title');
  });

  it('pressing Enter on the rendered title (keyboard activation) switches to the editor', () => {
    const task = store.addTask({ title: 'Plain title' });
    const item = render(task);

    const titleRendered = item.querySelector<HTMLDivElement>('.task-item__title--rendered');
    titleRendered!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );

    expect(item.querySelector<HTMLInputElement>('.task-item__title--editor')?.hidden).toBe(false);
  });

  it('committing a title edit (blur) persists the change and re-renders the view', () => {
    const task = store.addTask({ title: 'Old title' });
    const item = render(task);

    const titleRendered = item.querySelector<HTMLDivElement>('.task-item__title--rendered');
    titleRendered!.dispatchEvent(new Event('click', { bubbles: true }));

    const titleEditor = item.querySelector<HTMLInputElement>('.task-item__title--editor');
    titleEditor!.value = '**New** title';
    titleEditor!.dispatchEvent(new Event('blur'));

    expect(store.getTasks().find((t) => t.id === task.id)?.title).toBe('**New** title');
    expect(titleRendered!.hidden).toBe(false);
    expect(titleRendered!.innerHTML).toBe('<p><strong>New</strong> title</p>');
    expect(titleEditor!.hidden).toBe(true);
  });

  it('committing a description edit persists the change and re-renders the view', () => {
    const task = store.addTask({ title: 'Has description', description: 'old desc' });
    const item = render(task);

    const descriptionRendered = item.querySelector<HTMLDivElement>(
      '.task-item__description--rendered',
    );
    descriptionRendered!.dispatchEvent(new Event('click', { bubbles: true }));

    const descriptionEditor = item.querySelector<HTMLTextAreaElement>(
      '.task-item__description--editor',
    );
    expect(descriptionEditor?.value).toBe('old desc');
    descriptionEditor!.value = 'line one\nline two';
    descriptionEditor!.dispatchEvent(new Event('blur'));

    expect(store.getTasks().find((t) => t.id === task.id)?.description).toBe('line one\nline two');
    expect(descriptionRendered!.innerHTML).toBe('<p>line one<br>line two</p>');
  });

  it('exposes an accessible role and aria-label on the rendered view elements', () => {
    const task = store.addTask({ title: 'Accessible task', description: 'desc' });
    const item = render(task);

    const titleRendered = item.querySelector('.task-item__title--rendered');
    const descriptionRendered = item.querySelector('.task-item__description--rendered');

    expect(titleRendered?.getAttribute('role')).toBe('button');
    expect(titleRendered?.getAttribute('tabindex')).toBe('0');
    expect(titleRendered?.getAttribute('aria-label')).toMatch(/task title/i);
    expect(descriptionRendered?.getAttribute('role')).toBe('button');
    expect(descriptionRendered?.getAttribute('tabindex')).toBe('0');
    expect(descriptionRendered?.getAttribute('aria-label')).toMatch(/description/i);
  });

  describe('notes', () => {
    it('renders no note entries when the task has none', () => {
      const task = store.addTask({ title: 'No notes yet' });
      const item = render(task);

      expect(item.querySelectorAll('.task-item__note')).toHaveLength(0);
    });

    it('renders existing notes with their text', () => {
      const task = store.addTask({ title: 'Has notes' });
      store.addNote(task.id, 'First note');
      store.addNote(task.id, 'Second note');
      const updated = store.getTasks().find((t) => t.id === task.id)!;

      const item = render(updated);

      const noteTexts = Array.from(item.querySelectorAll('.task-item__note-text')).map(
        (el) => el.textContent,
      );
      expect(noteTexts).toEqual(['First note', 'Second note']);
    });

    it('submitting the add-note form appends a note and re-renders via onChanged', () => {
      const task = store.addTask({ title: 'Add a note to me' });
      const item = buildTaskItem(task, store, () => {});

      const textarea = item.querySelector<HTMLTextAreaElement>('.task-item__note-form textarea')!;
      const form = item.querySelector<HTMLFormElement>('.task-item__note-form')!;
      textarea.value = 'Called the vendor, waiting on a quote.';
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      const stored = store.getTasks().find((t) => t.id === task.id);
      expect(stored?.notes).toHaveLength(1);
      expect(stored?.notes[0]?.text).toBe('Called the vendor, waiting on a quote.');
      expect(textarea.value).toBe('');
    });

    it('ignores submitting the add-note form with empty/whitespace-only text', () => {
      const task = store.addTask({ title: 'No empty notes' });
      const item = buildTaskItem(task, store, () => {});

      const textarea = item.querySelector<HTMLTextAreaElement>('.task-item__note-form textarea')!;
      const form = item.querySelector<HTMLFormElement>('.task-item__note-form')!;
      textarea.value = '   ';
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      expect(store.getTasks().find((t) => t.id === task.id)?.notes).toEqual([]);
    });
  });
});

describe('buildTaskItem expand/collapse (issue #35)', () => {
  let store: TaskStore;

  beforeEach(() => {
    window.localStorage.clear();
    store = new TaskStore();
  });

  function detailElements(item: HTMLLIElement) {
    return {
      priority: item.querySelector<HTMLSelectElement>('.task-priority-select'),
      delete: item.querySelector<HTMLButtonElement>('.task-item__delete'),
      description: item.querySelector<HTMLDivElement>('.task-item__description-wrapper'),
      dates: item.querySelector<HTMLDivElement>('.task-item__dates'),
      references: item.querySelector<HTMLDivElement>('.task-item__references'),
      subtasks: item.querySelector<HTMLDivElement>('.task-item__subtasks'),
    };
  }

  it('renders collapsed by default, showing only the toggle, checkbox and title', () => {
    const task = store.addTask({ title: 'Collapsed task', description: 'hidden by default' });
    const item = buildTaskItem(task, store, () => {});

    expect(item.classList.contains('task-item--collapsed')).toBe(true);
    const toggle = item.querySelector<HTMLButtonElement>('.task-item__toggle');
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');

    const {
      priority,
      delete: deleteButton,
      description,
      dates,
      references,
      subtasks,
    } = detailElements(item);
    expect(priority?.hidden).toBe(true);
    expect(deleteButton?.hidden).toBe(true);
    expect(description?.hidden).toBe(true);
    expect(dates?.hidden).toBe(true);
    expect(references?.hidden).toBe(true);
    expect(subtasks?.hidden).toBe(true);

    // Title and checkbox remain visible.
    expect(item.querySelector('.task-item__title-wrapper')).not.toBeNull();
    expect(item.querySelector('input[type="checkbox"]')).not.toBeNull();
  });

  it('clicking the toggle expands the task, revealing its full detail', () => {
    const task = store.addTask({ title: 'Expandable task', description: 'full detail' });
    const item = buildTaskItem(task, store, () => {});
    const toggle = item.querySelector<HTMLButtonElement>('.task-item__toggle');

    toggle!.dispatchEvent(new Event('click', { bubbles: true }));

    expect(item.classList.contains('task-item--expanded')).toBe(true);
    expect(toggle?.getAttribute('aria-expanded')).toBe('true');
    const {
      priority,
      delete: deleteButton,
      description,
      dates,
      references,
      subtasks,
    } = detailElements(item);
    expect(priority?.hidden).toBe(false);
    expect(deleteButton?.hidden).toBe(false);
    expect(description?.hidden).toBe(false);
    expect(dates?.hidden).toBe(false);
    expect(references?.hidden).toBe(false);
    expect(subtasks?.hidden).toBe(false);
  });

  it('clicking the toggle again re-collapses the task', () => {
    const task = store.addTask({ title: 'Toggle twice' });
    const item = buildTaskItem(task, store, () => {});
    const toggle = item.querySelector<HTMLButtonElement>('.task-item__toggle');

    toggle!.dispatchEvent(new Event('click', { bubbles: true }));
    toggle!.dispatchEvent(new Event('click', { bubbles: true }));

    expect(item.classList.contains('task-item--collapsed')).toBe(true);
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    expect(detailElements(item).description?.hidden).toBe(true);
  });

  it('defaults nested sub-tasks to collapsed too, independent of the expanded parent', () => {
    const parent = store.addTask({ title: 'Parent task' });
    store.addTask({ title: 'Child task', description: 'child detail', parentId: parent.id });

    const expandedIds = new Set<string>([parent.id]);
    const item = buildTaskItem(parent, store, () => {}, undefined, expandedIds);

    // Parent is expanded, so its subtasks section (and the nested child
    // `<li>`) is visible...
    const subtasksSection = item.querySelector<HTMLDivElement>('.task-item__subtasks');
    expect(subtasksSection?.hidden).toBe(false);

    // ...but the child itself still defaults to collapsed, since its id is
    // not in `expandedIds`.
    const childItem = subtasksSection!.querySelector<HTMLLIElement>('.task-item');
    expect(childItem?.classList.contains('task-item--collapsed')).toBe(true);
    expect(childItem?.querySelector('.task-item__description-wrapper')).toHaveProperty(
      'hidden',
      true,
    );
  });

  it('toggling one task does not affect a sibling task’s expand state', () => {
    const taskA = store.addTask({ title: 'Task A' });
    const taskB = store.addTask({ title: 'Task B' });
    const expandedIds = new Set<string>();

    const itemA = buildTaskItem(taskA, store, () => {}, undefined, expandedIds);
    const itemB = buildTaskItem(taskB, store, () => {}, undefined, expandedIds);

    itemA
      .querySelector<HTMLButtonElement>('.task-item__toggle')!
      .dispatchEvent(new Event('click', { bubbles: true }));

    expect(itemA.classList.contains('task-item--expanded')).toBe(true);
    expect(itemB.classList.contains('task-item--collapsed')).toBe(true);
    expect(expandedIds.has(taskA.id)).toBe(true);
    expect(expandedIds.has(taskB.id)).toBe(false);
  });
});

describe('buildTaskItem sub-task form button label', () => {
  let store: TaskStore;

  beforeEach(() => {
    window.localStorage.clear();
    store = new TaskStore();
  });

  // See issue #34: the "Add sub-task" toggle button must keep its label
  // while the sub-task form is closed, but the form's own submit button
  // must read "Save Task" once open, since that is the actual control that
  // commits the in-progress sub-task (rather than starting another one).
  it('keeps the toggle button reading "Add sub-task" when the form is closed', () => {
    const task = store.addTask({ title: 'Parent task' });
    const item = buildTaskItem(task, store, () => {});

    const toggleButton = item.querySelector<HTMLButtonElement>('.task-item__add-subtask-toggle');
    expect(toggleButton?.textContent).toBe('Add sub-task');
  });

  it('shows a "Save Task" submit button on the sub-task form once opened', () => {
    const task = store.addTask({ title: 'Parent task' });
    const item = buildTaskItem(task, store, () => {});

    const toggleButton = item.querySelector<HTMLButtonElement>('.task-item__add-subtask-toggle');
    toggleButton!.dispatchEvent(new Event('click', { bubbles: true }));

    const subtaskForm = item.querySelector<HTMLFormElement>('.task-form');
    const submitButton = subtaskForm?.querySelector<HTMLButtonElement>('button[type="submit"]');
    expect(submitButton?.textContent).toBe('Save Task');
    // The toggle button itself still just toggles visibility; it is
    // unaffected by the form's own submit-button label.
    expect(toggleButton?.textContent).toBe('Add sub-task');
  });

  it('does not affect the top-level "Add Task" form submit label', () => {
    const task = store.addTask({ title: 'Parent task' });
    const item = buildTaskItem(task, store, () => {});
    const toggleButton = item.querySelector<HTMLButtonElement>('.task-item__add-subtask-toggle');
    toggleButton!.dispatchEvent(new Event('click', { bubbles: true }));

    // The sub-task form's submit button is "Save Task"...
    const subtaskForm = item.querySelector<HTMLFormElement>('.task-form');
    expect(
      subtaskForm?.querySelector<HTMLButtonElement>('button[type="submit"]')?.textContent,
    ).toBe('Save Task');

    // ...while a brand-new top-level task form (no parentId/submitLabel)
    // still defaults to "Add Task".
    const topLevelForm = buildTaskForm({ store, onCreated: () => {} });
    expect(topLevelForm.querySelector<HTMLButtonElement>('button[type="submit"]')?.textContent).toBe(
      'Add Task',
    );
  });
});
