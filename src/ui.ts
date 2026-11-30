/**
 * Plain TypeScript + DOM rendering for the task list UI (no framework, per
 * AGENT.md). Orchestrates the add-task form, settings panel (which hosts
 * backup/import-export controls and the reset-environment action), and
 * task list, each implemented in `src/ui/*` (split up per
 * [issue #23](https://github.com/rydevops/taskmanager/issues/23) so the
 * various feature slices can be developed independently).
 */
import type { TaskStore } from './taskStore';
import {
  buildSearchFilterBar,
  EMPTY_FILTER_CRITERIA,
  type FilterCriteria,
} from './ui/searchFilter';
import { buildSettingsControl } from './ui/settings';
import { buildTaskForm } from './ui/taskForm';
import { buildTaskList } from './ui/taskList';

/** Mounts the task manager UI into the given container element. */
export function renderApp(container: HTMLElement, store: TaskStore): void {
  container.innerHTML = '';

  let criteria: FilterCriteria = EMPTY_FILTER_CRITERIA;

  const heading = document.createElement('h1');
  heading.textContent = 'Task Manager';
  container.appendChild(heading);

  const settingsControl = buildSettingsControl(store, {
    onImported: () => render(),
    onReset: () => render(),
  });
  container.appendChild(settingsControl);

  const form = buildTaskForm({ store, onCreated: () => render() });
  container.appendChild(form);

  const searchFilterBar = buildSearchFilterBar((nextCriteria) => {
    criteria = nextCriteria;
    render();
  });
  container.appendChild(searchFilterBar);

  const listContainer = document.createElement('div');
  listContainer.className = 'task-list-container';
  container.appendChild(listContainer);

  function render(): void {
    listContainer.innerHTML = '';
    listContainer.appendChild(buildTaskList(store, render, criteria));
  }

  render();
}
