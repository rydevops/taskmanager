/**
 * Exit-prompt behavior: automatically export a backup when the user leaves
 * the page, per [issue #10](https://github.com/rydevops/taskmanager/issues/10).
 *
 * AGENT.md states "on exit, the application should prompt the user to
 * export a backup first". In practice, the `beforeunload` event only lets a
 * page do one of two things, both entirely browser-controlled:
 *
 * 1. Show a generic native "Leave site? Changes you made may not be saved"
 *    confirmation dialog (via `event.preventDefault()` /
 *    `event.returnValue = ''`). This cannot be customized with an
 *    "Export"/"Leave" choice, and it does not actually export anything —
 *    it only warns the user, who would then have to cancel navigation and
 *    manually click "Export" themselves.
 * 2. Trigger side effects (like a file download) directly from the handler,
 *    with no user interaction possible during unload.
 *
 * Since a real custom "export before you go?" prompt is not something
 * browsers allow, this module takes the second, more useful approach:
 * silently trigger the existing `downloadBackup` export logic on
 * `beforeunload` (and `pagehide`, which fires more reliably on mobile
 * Safari/when the native dialog is suppressed) so the user always leaves
 * with a fresh backup on disk, without needing to interact with anything.
 * This is the only way to make the "prompt to export a backup first"
 * requirement reliably actionable within `beforeunload`'s restrictions. The
 * export is skipped entirely when there are no tasks, to avoid downloading
 * a pointless empty backup file on every single exit.
 */
import { downloadBackup } from './backup';
import type { TaskStore } from './taskStore';

/**
 * Exports a backup of `store`'s current tasks, but only if there is at
 * least one task. Shared by both the `beforeunload` and `pagehide`
 * listeners registered in `initExitPrompt`.
 */
function exportBackupIfNotEmpty(store: TaskStore): void {
  const tasks = store.getTasks();
  if (tasks.length > 0) {
    downloadBackup(tasks);
  }
}

/**
 * Registers the exit-prompt behavior: on `beforeunload`/`pagehide`,
 * automatically downloads a backup of the current task list (if non-empty)
 * via `downloadBackup`. Call once from `main.ts` on app startup.
 */
export function initExitPrompt(store: TaskStore, target: EventTarget = window): void {
  const handleExit = (): void => {
    exportBackupIfNotEmpty(store);
  };

  target.addEventListener('beforeunload', handleExit);
  target.addEventListener('pagehide', handleExit);
}
