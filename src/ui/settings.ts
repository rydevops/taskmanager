/**
 * Builds the "Settings" control: a toggle button that shows/hides a settings
 * panel. The panel hosts an "Appearance" theme selector (light/dark/system,
 * see `src/theme.ts`, [issue #31](https://github.com/rydevops/taskmanager/issues/31)),
 * the import/export backup controls (reusing `buildBackupControls` as-is,
 * see `backupControls.ts`), and a destructive "Reset environment" action
 * that wipes all stored data.
 *
 * Implemented as a simple toggled `hidden` panel (not a native `<dialog>`)
 * appended alongside the rest of the app, consistent with the in-page
 * banner style used by `updatePrompt.ts` rather than native browser
 * dialogs. Split out of `ui.ts` (see
 * [issue #23](https://github.com/rydevops/taskmanager/issues/23)).
 */
import type { TaskStore } from '../taskStore';
import { buildBackupControls } from './backupControls';
import { getThemePreference, setThemePreference, type ThemePreference } from '../theme';

/** Callbacks the host view needs to react to settings-panel actions. */
export interface SettingsCallbacks {
  /** Called after a backup file has been successfully imported. */
  readonly onImported: () => void;
  /** Called after the environment has been reset (all tasks deleted). */
  readonly onReset: () => void;
}

/**
 * The exact phrase a user must type into the reset-confirmation input
 * before the destructive "Permanently delete all tasks" button is enabled.
 * Chosen to require deliberate, explicit action (per AGENT.md's house style
 * of avoiding blocking native `window.confirm()` dialogs in favor of
 * in-page confirmation UI, similar in spirit to `updatePrompt.ts`'s banner).
 */
const RESET_CONFIRMATION_PHRASE = 'DELETE';

/**
 * Builds the "Reset environment" section: a warning message, a button that
 * reveals a confirmation step, and a text input that must contain
 * `RESET_CONFIRMATION_PHRASE` before the final destructive button is
 * enabled. On confirmation, wipes the store (`TaskStore.resetAll`, which
 * also clears `localStorage`) and calls `onReset`.
 */
function buildResetSection(store: TaskStore, onReset: () => void): HTMLDivElement {
  const section = document.createElement('div');
  section.className = 'settings-panel__reset';

  const heading = document.createElement('h3');
  heading.textContent = 'Reset environment';
  section.appendChild(heading);

  const warning = document.createElement('p');
  warning.className = 'settings-panel__reset-warning';
  warning.textContent =
    'This permanently deletes every task stored on this device. This action cannot be undone.';
  section.appendChild(warning);

  const revealButton = document.createElement('button');
  revealButton.type = 'button';
  revealButton.className = 'settings-panel__reset-reveal';
  revealButton.textContent = 'Reset environment\u2026';
  section.appendChild(revealButton);

  const confirmWrapper = document.createElement('div');
  confirmWrapper.className = 'settings-panel__reset-confirm';
  confirmWrapper.hidden = true;

  const confirmLabel = document.createElement('label');
  confirmLabel.className = 'settings-panel__reset-confirm-label';
  confirmLabel.textContent = `Type "${RESET_CONFIRMATION_PHRASE}" to confirm:`;
  confirmWrapper.appendChild(confirmLabel);

  const confirmInput = document.createElement('input');
  confirmInput.type = 'text';
  confirmInput.className = 'settings-panel__reset-confirm-input';
  confirmInput.setAttribute('aria-label', `Type ${RESET_CONFIRMATION_PHRASE} to confirm reset`);
  confirmLabel.appendChild(confirmInput);

  const confirmButton = document.createElement('button');
  confirmButton.type = 'button';
  confirmButton.className = 'settings-panel__reset-confirm-button';
  confirmButton.textContent = 'Permanently delete all tasks';
  confirmButton.disabled = true;
  confirmWrapper.appendChild(confirmButton);

  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.className = 'settings-panel__reset-cancel';
  cancelButton.textContent = 'Cancel';
  confirmWrapper.appendChild(cancelButton);

  section.appendChild(confirmWrapper);

  function resetConfirmState(): void {
    confirmInput.value = '';
    confirmButton.disabled = true;
    confirmWrapper.hidden = true;
    revealButton.hidden = false;
  }

  revealButton.addEventListener('click', () => {
    confirmWrapper.hidden = false;
    revealButton.hidden = true;
    confirmInput.focus();
  });

  cancelButton.addEventListener('click', () => {
    resetConfirmState();
  });

  confirmInput.addEventListener('input', () => {
    confirmButton.disabled = confirmInput.value !== RESET_CONFIRMATION_PHRASE;
  });

  confirmButton.addEventListener('click', () => {
    if (confirmInput.value !== RESET_CONFIRMATION_PHRASE) {
      return;
    }
    store.resetAll();
    resetConfirmState();
    onReset();
  });

  return section;
}

/**
 * The Light/Dark/System options shown in the theme `<select>`, in display
 * order. Kept alongside `buildThemeSection` since nothing else needs this
 * mapping.
 */
const THEME_OPTIONS: ReadonlyArray<{ value: ThemePreference; label: string }> = [
  { value: 'system', label: 'Match system' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

/**
 * Builds the "Appearance" section: a `<select>` for choosing the Light /
 * Dark / System theme preference (see `src/theme.ts`, issue #31). Changing
 * the selection immediately persists and applies the new theme via
 * `setThemePreference`.
 */
function buildThemeSection(): HTMLDivElement {
  const section = document.createElement('div');
  section.className = 'settings-panel__theme';

  const heading = document.createElement('h3');
  heading.textContent = 'Appearance';
  section.appendChild(heading);

  const label = document.createElement('label');
  label.className = 'settings-panel__theme-label';
  label.textContent = 'Theme';

  const select = document.createElement('select');
  select.className = 'settings-panel__theme-select';
  for (const option of THEME_OPTIONS) {
    const optionElement = document.createElement('option');
    optionElement.value = option.value;
    optionElement.textContent = option.label;
    select.appendChild(optionElement);
  }
  select.value = getThemePreference();
  label.appendChild(select);
  section.appendChild(label);

  select.addEventListener('change', () => {
    setThemePreference(select.value as ThemePreference);
  });

  return section;
}

/**
 * Builds the full settings control: a "Settings" toggle button plus the
 * (initially hidden) settings panel containing the theme selector, backup
 * controls, and the reset-environment section.
 */
export function buildSettingsControl(
  store: TaskStore,
  callbacks: SettingsCallbacks,
): HTMLDivElement {
  const wrapper = document.createElement('div');
  wrapper.className = 'settings-control';

  const toggleButton = document.createElement('button');
  toggleButton.type = 'button';
  toggleButton.className = 'settings-control__toggle';
  toggleButton.textContent = 'Settings';
  toggleButton.setAttribute('aria-expanded', 'false');

  const panel = document.createElement('div');
  panel.className = 'settings-panel';
  panel.hidden = true;

  const heading = document.createElement('h2');
  heading.textContent = 'Settings';
  panel.appendChild(heading);

  const themeSection = buildThemeSection();
  panel.appendChild(themeSection);

  const backupHeading = document.createElement('h3');
  backupHeading.textContent = 'Backup';
  panel.appendChild(backupHeading);

  const backupControls = buildBackupControls(store, callbacks.onImported);
  panel.appendChild(backupControls);

  function openPanel(): void {
    panel.hidden = false;
    toggleButton.setAttribute('aria-expanded', 'true');
  }

  function closePanel(): void {
    panel.hidden = true;
    toggleButton.setAttribute('aria-expanded', 'false');
  }

  const resetSection = buildResetSection(store, () => {
    // After a reset, the current task list/settings context is gone, so
    // close the panel in addition to notifying the host view to re-render.
    closePanel();
    callbacks.onReset();
  });
  panel.appendChild(resetSection);

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'settings-panel__close';
  closeButton.textContent = 'Close';
  panel.appendChild(closeButton);

  toggleButton.addEventListener('click', () => {
    if (panel.hidden) {
      openPanel();
    } else {
      closePanel();
    }
  });

  closeButton.addEventListener('click', () => {
    closePanel();
  });

  wrapper.appendChild(toggleButton);
  wrapper.appendChild(panel);

  return wrapper;
}
