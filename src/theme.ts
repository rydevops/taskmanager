/**
 * Manual dark-mode preference (see
 * [issue #31](https://github.com/rydevops/taskmanager/issues/31)).
 *
 * Previously the app only switched to the dark palette defined in
 * `src/style.css` automatically via `prefers-color-scheme`, with no way for
 * a user to override that. This module lets a user explicitly pick
 * `'light'` or `'dark'` (persisted in `localStorage`), or stick with
 * `'system'` (the previous OS-driven behavior). The resolved theme is
 * applied as a `data-theme` attribute on `<html>`, which `style.css` reads
 * instead of relying solely on the `prefers-color-scheme` media query.
 */

const STORAGE_KEY = 'taskmanager.theme';

export const THEME_PREFERENCES = ['light', 'dark', 'system'] as const;

/** A user's chosen theme preference. `'system'` follows the OS setting. */
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

const DEFAULT_PREFERENCE: ThemePreference = 'system';

function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === 'string' && (THEME_PREFERENCES as readonly string[]).includes(value);
}

/** Reads the stored theme preference, falling back to `'system'`. */
export function getThemePreference(): ThemePreference {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  return isThemePreference(raw) ? raw : DEFAULT_PREFERENCE;
}

/** Resolves `'system'` to the OS-reported light/dark preference. */
function resolveSystemTheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Resolves a preference to the concrete `'light' | 'dark'` theme to apply. */
function resolveTheme(preference: ThemePreference): 'light' | 'dark' {
  return preference === 'system' ? resolveSystemTheme() : preference;
}

/** Applies the resolved theme to `<html data-theme="...">`. */
function applyResolvedTheme(preference: ThemePreference): void {
  document.documentElement.setAttribute('data-theme', resolveTheme(preference));
}

/**
 * Persists and applies a new theme preference. Pass `'system'` to clear the
 * explicit override and follow the OS setting again.
 */
export function setThemePreference(preference: ThemePreference): void {
  window.localStorage.setItem(STORAGE_KEY, preference);
  applyResolvedTheme(preference);
}

/**
 * Applies the current stored (or default) theme preference, and keeps it in
 * sync with OS-level `prefers-color-scheme` changes while the preference
 * remains `'system'`. Call once on app startup.
 */
export function initTheme(): void {
  applyResolvedTheme(getThemePreference());

  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const onSystemChange = (): void => {
    if (getThemePreference() === 'system') {
      applyResolvedTheme('system');
    }
  };
  // addEventListener is preferred, but older environments only expose the
  // deprecated addListener API (e.g. jsdom in some configurations).
  if (typeof media.addEventListener === 'function') {
    media.addEventListener('change', onSystemChange);
  } else {
    media.addListener(onSystemChange);
  }
}
