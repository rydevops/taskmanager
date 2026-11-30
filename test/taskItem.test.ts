import { beforeEach, describe, expect, it } from 'vitest';

import { createTask } from '../src/task';
import { TaskStore } from '../src/taskStore';
import { buildTaskItem } from '../src/ui/taskItem';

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
});
