/**
 * Drives the PWA "new version available" reload prompt.
 *
 * `registerSW` (from the `virtual:pwa-register` module injected by
 * `vite-plugin-pwa`, configured with `registerType: 'prompt'` in
 * `vite.config.ts`) registers the service worker but never swaps it in
 * silently. When a new service worker has installed and is waiting,
 * `onNeedRefresh` fires; we show an in-page banner asking the user whether
 * to reload. Only if they accept do we call the `updateSW(true)` callback
 * returned by `registerSW`, which activates the new service worker and
 * reloads the page.
 */
import { registerSW } from 'virtual:pwa-register';

const BANNER_ID = 'pwa-update-banner';

/**
 * Builds (and appends to `document.body`) the update-available banner, with
 * "Reload" and "Dismiss" buttons. Exported separately from
 * `initUpdatePrompt` so the UI itself can be unit-tested without needing to
 * go through the real/mocked service-worker registration flow.
 *
 * If a banner is already present (e.g. a stray leftover from an earlier
 * call), it is removed first so only one banner is ever shown at a time.
 */
export function showUpdateBanner(
  onReload: () => void,
  onDismiss: () => void,
  doc: Document = document,
): HTMLElement {
  const existing = doc.getElementById(BANNER_ID);
  if (existing) {
    existing.remove();
  }

  const banner = doc.createElement('div');
  banner.id = BANNER_ID;
  banner.className = 'update-banner';
  banner.setAttribute('role', 'alert');

  const message = doc.createElement('span');
  message.className = 'update-banner__message';
  message.textContent = 'A new version of Task Manager is available.';
  banner.appendChild(message);

  const reloadButton = doc.createElement('button');
  reloadButton.type = 'button';
  reloadButton.className = 'update-banner__reload';
  reloadButton.textContent = 'Reload';
  reloadButton.addEventListener('click', () => {
    banner.remove();
    onReload();
  });
  banner.appendChild(reloadButton);

  const dismissButton = doc.createElement('button');
  dismissButton.type = 'button';
  dismissButton.className = 'update-banner__dismiss';
  dismissButton.textContent = 'Dismiss';
  dismissButton.setAttribute('aria-label', 'Dismiss update notification');
  dismissButton.addEventListener('click', () => {
    banner.remove();
    onDismiss();
  });
  banner.appendChild(dismissButton);

  doc.body.appendChild(banner);
  return banner;
}

/**
 * Registers the service worker and wires up the reload-confirmation
 * banner. Call once from `main.ts` on app startup.
 */
export function initUpdatePrompt(doc: Document = document): void {
  const updateSW = registerSW({
    onNeedRefresh() {
      showUpdateBanner(
        () => {
          void updateSW(true);
        },
        () => {
          // User chose to keep using the current version for now; the
          // banner is dismissed and no further action is taken. The
          // waiting service worker will still be used on the next full
          // reload/navigation.
        },
        doc,
      );
    },
  });
}
