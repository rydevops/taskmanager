/**
 * Plain TypeScript + DOM rendering for the task list UI (no framework, per
 * AGENT.md). Orchestrates the add-task form, settings panel (which hosts
 * backup/import-export controls and the reset-environment action), and
 * task list, each implemented in `src/ui/*` (split up per
 * [issue #23](https://github.com/rydevops/taskmanager/issues/23) so the
 * various feature slices can be developed independently).
 *
 * The top-level layout (see
 * [issue #29](https://github.com/rydevops/taskmanager/issues/29)) is a
 * semantic `<header>` + `<aside>`/`<main>` shell (`.app-shell` /
 * `.app-header` / `.app-body` / `.app-sidebar` / `.app-main`) so the
 * stylesheet can present it as a single stacked column on narrow/mobile
 * viewports and as a header-plus-sidebar desktop layout on wider ones,
 * without changing any of the existing component class names the tests
 * and other `src/ui/*` modules rely on.
 */
import type { TaskStore } from './taskStore';
import {
  buildSearchFilterBar,
  DEFAULT_FILTER_CRITERIA,
  type FilterCriteria,
} from './ui/searchFilter';
import { buildSettingsControl } from './ui/settings';
import { buildTaskForm } from './ui/taskForm';
import { buildTaskList } from './ui/taskList';

/** Mounts the task manager UI into the given container element. */
export function renderApp(container: HTMLElement, store: TaskStore): void {
  container.innerHTML = '';

  let criteria: FilterCriteria = DEFAULT_FILTER_CRITERIA;
  // Expand/collapse state (see issue #35): transient UI state only, not
  // persisted to the task store/localStorage - every task defaults to
  // collapsed on each page load. Held in a `Set` that outlives individual
  // `render()` calls so toggling (or any other change elsewhere that
  // triggers a full list rebuild) never resets other tasks' expand state.
  const expandedIds = new Set<string>();

  const shell = document.createElement('div');
  shell.className = 'app-shell';

  const header = document.createElement('header');
  header.className = 'app-header';

  const heading = document.createElement('h1');
  heading.className = 'app-header__title';
  heading.textContent = 'Task Manager';
  header.appendChild(heading);

  const settingsControl = buildSettingsControl(store, {
    onImported: () => render(),
    onReset: () => render(),
  });
  settingsControl.classList.add('app-header__settings');
  header.appendChild(settingsControl);

  shell.appendChild(header);

  const body = document.createElement('div');
  body.className = 'app-body';

  const sidebar = document.createElement('aside');
  sidebar.className = 'app-sidebar';
  sidebar.setAttribute('aria-label', 'Add task and filters');

  const form = buildTaskForm({ store, onCreated: () => render() });
  sidebar.appendChild(form);

  const searchFilterBar = buildSearchFilterBar((nextCriteria) => {
    criteria = nextCriteria;
    render();
  });
  sidebar.appendChild(searchFilterBar);

  body.appendChild(sidebar);

  const main = document.createElement('main');
  main.className = 'app-main';

  const listContainer = document.createElement('div');
  listContainer.className = 'task-list-container';
  main.appendChild(listContainer);

  body.appendChild(main);
  shell.appendChild(body);
  container.appendChild(shell);

  function render(): void {
    listContainer.innerHTML = '';
    listContainer.appendChild(buildTaskList(store, render, criteria, expandedIds));
  }

  render();
}
