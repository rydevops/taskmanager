/**
 * Application entry point. Bootstraps a `TaskStore` (backed by
 * `localStorage`, see `storage.ts`/`taskStore.ts`) and renders the task list
 * UI (see `ui.ts`) into the `#app` element defined in `index.html`.
 */
import { TaskStore } from './taskStore';
import { renderApp } from './ui';

const root = document.querySelector<HTMLDivElement>('#app');

if (root) {
  const store = new TaskStore();
  renderApp(root, store);
}
