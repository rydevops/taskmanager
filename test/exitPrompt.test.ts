import { beforeEach, describe, expect, it } from 'vitest';

import { TaskStore } from '../src/taskStore';
import { initExitPrompt } from '../src/exitPrompt';

describe('initExitPrompt', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('registers a beforeunload listener on the given target', () => {
    let registeredEvent: string | undefined;
    const target = {
      addEventListener: (event: string) => {
        registeredEvent = event;
      },
    } as unknown as EventTarget;
    const store = new TaskStore();

    initExitPrompt(store, target);

    expect(registeredEvent).toBe('beforeunload');
  });

  it('cancels beforeunload (prompting the user) when there are unsaved changes', () => {
    const store = new TaskStore();
    store.addTask({ title: 'Task A' });
    expect(store.hasUnsavedChanges()).toBe(true);

    const target = new EventTarget();
    initExitPrompt(store, target);
    const event = new Event('beforeunload', { cancelable: true });
    const notCanceled = target.dispatchEvent(event);

    expect(notCanceled).toBe(false);
    expect(event.defaultPrevented).toBe(true);
  });

  it('does not cancel beforeunload when there are no unsaved changes (nothing changed yet)', () => {
    const store = new TaskStore();

    const target = new EventTarget();
    initExitPrompt(store, target);
    const event = new Event('beforeunload', { cancelable: true });
    const notCanceled = target.dispatchEvent(event);

    expect(notCanceled).toBe(true);
    expect(event.defaultPrevented).toBe(false);
  });

  it('does not cancel beforeunload once the last action taken was an export', () => {
    const store = new TaskStore();
    store.addTask({ title: 'Task A' });
    store.markExported();

    const target = new EventTarget();
    initExitPrompt(store, target);
    const event = new Event('beforeunload', { cancelable: true });
    const notCanceled = target.dispatchEvent(event);

    expect(notCanceled).toBe(true);
    expect(event.defaultPrevented).toBe(false);
  });

  it('cancels beforeunload again once a new change is made after an export', () => {
    const store = new TaskStore();
    store.addTask({ title: 'Task A' });
    store.markExported();
    store.addTask({ title: 'Task B' });

    const target = new EventTarget();
    initExitPrompt(store, target);
    const event = new Event('beforeunload', { cancelable: true });
    const notCanceled = target.dispatchEvent(event);

    expect(notCanceled).toBe(false);
    expect(event.defaultPrevented).toBe(true);
  });
});

