import { beforeEach, describe, expect, it } from 'vitest';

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
