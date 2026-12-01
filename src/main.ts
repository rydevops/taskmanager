/**
 * Application entry point. Bootstraps a `TaskStore` (backed by
 * `localStorage`, see `storage.ts`/`taskStore.ts`) and renders the task list
 * UI (see `ui.ts`) into the `#app` element defined in `index.html`. Also
 * applies the user's light/dark theme preference (see `theme.ts`),
 * registers the PWA service worker and wires up the version-check reload
 * prompt (see `updatePrompt.ts`) and the exit confirmation for unexported
 * changes (see `exitPrompt.ts`).
 */
import './style.css';
import { TaskStore } from './taskStore';
import { initTheme } from './theme';
import { renderApp } from './ui';
import { initUpdatePrompt } from './updatePrompt';
import { initExitPrompt } from './exitPrompt';

// Applied before `renderApp` so the chosen theme's variables are in effect
// as soon as the stylesheet loads, minimizing any flash of the wrong theme.
initTheme();

const root = document.querySelector<HTMLDivElement>('#app');

if (root) {
  const store = new TaskStore();
  renderApp(root, store);
  initExitPrompt(store);
}

initUpdatePrompt();
