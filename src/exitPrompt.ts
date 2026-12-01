/**
 * Exit-prompt behavior: warn the user before they leave if they have
 * unexported changes, per the revised approach agreed in
 * [issue #43](https://github.com/rydevops/taskmanager/issues/43).
 *
 * **Design history:** the original implementation (per
 * [issue #10](https://github.com/rydevops/taskmanager/issues/10))
 * automatically, silently downloaded a backup file on every
 * `beforeunload`/`pagehide`, reasoning that a real custom "export before
 * you go?" dialog isn't something browsers allow. That turned out to be
 * disruptive in practice (an unwanted file download on every tab close/
 * navigation) and unnecessary, since tasks already persist automatically to
 * `localStorage` on every change. It has been replaced with this simpler,
 * less intrusive approach: only ask the user to confirm if they actually
 * have changes that haven't been exported yet, using the browser's native
 * `beforeunload` confirmation dialog.
 *
 * **Why `beforeunload` (and not `pagehide`):** `beforeunload` is the only
 * navigation event a page can make *cancelable* — calling
 * `event.preventDefault()` (and, for maximum legacy-browser compatibility,
 * also setting `event.returnValue`) makes the browser show its own native
 * "Leave site? Changes you made may not be saved." confirmation, letting
 * the user cancel and go export first. Browsers do not allow a custom
 * title/message/buttons on this dialog (for security reasons — a site
 * can't pretend to be a trusted OS dialog), but it is a genuine blocking
 * confirmation, which satisfies "ask before exit if not yet exported".
 * `pagehide` cannot be canceled at all, so it has been dropped entirely —
 * it was previously only used as a more reliable trigger for the
 * now-removed automatic download.
 */
import type { TaskStore } from './taskStore';

/**
 * Registers the exit-confirmation behavior: on `beforeunload`, if
 * `store.hasUnsavedChanges()` is `true` (i.e. the task list has changed
 * since the last successful export), the navigation is marked cancelable
 * so the browser shows its native "leave site?" confirmation. If the last
 * action was an export (or nothing has changed since load), the user
 * leaves without any prompt. Call once from `main.ts` on app startup.
 */
export function initExitPrompt(store: TaskStore, target: EventTarget = window): void {
  target.addEventListener('beforeunload', (event) => {
    if (!store.hasUnsavedChanges()) {
      return;
    }
    event.preventDefault();
    // Legacy browsers require `returnValue` to be set to a truthy value
    // (modern browsers ignore its actual content and show a generic
    // message); plain `Event` doesn't declare `returnValue` (only
    // `BeforeUnloadEvent` does), but the handler is also exercised in
    // tests against a plain `Event` dispatched on an `EventTarget`, so it
    // is set dynamically via an index signature cast instead.
    (event as unknown as Record<string, unknown>)['returnValue'] = '';
  });
}
