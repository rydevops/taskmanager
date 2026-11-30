/**
 * Application entry point. Bootstraps a `TaskStore` (backed by
 * `localStorage`, see `storage.ts`/`taskStore.ts`) and renders the task list
 * UI (see `ui.ts`) into the `#app` element defined in `index.html`. Also
 * registers the PWA service worker and wires up the version-check reload
 * prompt (see `updatePrompt.ts`) and the exit-prompt auto-backup (see
 * `exitPrompt.ts`).
 */
import './style.css';
import { TaskStore } from './taskStore';
import { renderApp } from './ui';
import { initUpdatePrompt } from './updatePrompt';
import { initExitPrompt } from './exitPrompt';

const root = document.querySelector<HTMLDivElement>('#app');

if (root) {
  const store = new TaskStore();
  renderApp(root, store);
  initExitPrompt(store);
}

initUpdatePrompt();
