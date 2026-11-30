import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getThemePreference, initTheme, setThemePreference } from '../src/theme';

/** A minimal `MediaQueryList`-like stub, since jsdom doesn't implement `matchMedia`. */
function createMatchMediaStub(initialMatches: boolean): {
  matchMedia: (query: string) => MediaQueryList;
  setMatches: (matches: boolean) => void;
  dispatchChange: () => void;
} {
  let matches = initialMatches;
  let changeListener: ((event: MediaQueryListEvent) => void) | undefined;

  const mediaQueryList = {
    get matches() {
      return matches;
    },
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addEventListener: vi.fn((type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (type === 'change') {
        changeListener = listener;
      }
    }),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList;

  return {
    matchMedia: () => mediaQueryList,
    setMatches: (next: boolean) => {
      matches = next;
    },
    dispatchChange: () => {
      changeListener?.({ matches } as MediaQueryListEvent);
    },
  };
}

describe('theme', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('defaults to "system" when nothing is stored', () => {
    expect(getThemePreference()).toBe('system');
  });

  it('ignores invalid stored values and falls back to "system"', () => {
    window.localStorage.setItem('taskmanager.theme', 'rainbow');
    expect(getThemePreference()).toBe('system');
  });

  it('setThemePreference persists the choice and applies it immediately', () => {
    setThemePreference('dark');
    expect(getThemePreference()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    setThemePreference('light');
    expect(getThemePreference()).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('initTheme resolves "system" using the OS prefers-color-scheme setting', () => {
    const stub = createMatchMediaStub(true);
    vi.stubGlobal('matchMedia', stub.matchMedia);

    initTheme();

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('initTheme applies a previously-stored explicit preference over the OS setting', () => {
    const stub = createMatchMediaStub(true);
    vi.stubGlobal('matchMedia', stub.matchMedia);
    window.localStorage.setItem('taskmanager.theme', 'light');

    initTheme();

    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('keeps the theme in sync with OS changes while preference is "system"', () => {
    const stub = createMatchMediaStub(false);
    vi.stubGlobal('matchMedia', stub.matchMedia);

    initTheme();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    stub.setMatches(true);
    stub.dispatchChange();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('does not react to OS changes once the user has chosen an explicit theme', () => {
    const stub = createMatchMediaStub(false);
    vi.stubGlobal('matchMedia', stub.matchMedia);

    initTheme();
    setThemePreference('light');

    stub.setMatches(true);
    stub.dispatchChange();

    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });
});
