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
 * How often to re-check for an updated service worker while the app stays
 * open, in addition to the immediate check performed on every registration
 * (see `initUpdatePrompt`). An hour is frequent enough to catch an update
 * during a long-lived session without hammering the server.
 */
const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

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
 *
 * Browsers only perform their *own* automatic update check on their own
 * schedule (bypassing the HTTP cache only if the last check was more than
 * 24 hours ago - see the Service Worker spec / MDN's
 * `ServiceWorkerRegistration.update()` docs) - simply loading/reloading the
 * page does not guarantee a fresh check happens on every visit. Since
 * GitHub Pages serves `sw.js` with normal HTTP caching, a user reopening
 * the app more often than once every 24 hours could go a full day without
 * ever being offered an available update. `onRegisteredSW` exposes the
 * underlying `ServiceWorkerRegistration`, so we explicitly call `update()`
 * immediately after every registration (i.e. on every app load/reload),
 * plus on an interval for long-lived sessions, to make sure a real update
 * check actually happens regardless of the browser's internal throttling.
 */
export function initUpdatePrompt(doc: Document = document): void {
  const updateSW = registerSW({
    onRegisteredSW(_swScriptUrl, registration) {
      if (!registration) {
        return;
      }

      void registration.update();
      setInterval(() => {
        void registration.update();
      }, UPDATE_CHECK_INTERVAL_MS);
    },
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
