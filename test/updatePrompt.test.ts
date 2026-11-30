/**
 * Unit tests for the PWA update-prompt banner UI and its wiring to
 * `virtual:pwa-register`. Since `virtual:pwa-register` is a Vite virtual
 * module supplied by `vite-plugin-pwa` at build/dev time, it does not exist
 * as a real module for Vitest to resolve, so it is mocked with `vi.mock`.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RegisterSWOptions } from 'virtual:pwa-register';

const { registerSWMock } = vi.hoisted(() => ({
  registerSWMock: vi.fn(),
}));

vi.mock('virtual:pwa-register', () => ({
  registerSW: registerSWMock,
}));

const { showUpdateBanner, initUpdatePrompt } = await import('../src/updatePrompt');

describe('showUpdateBanner', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('renders a banner with a message and reload/dismiss buttons', () => {
    showUpdateBanner(vi.fn(), vi.fn());

    const banner = document.getElementById('pwa-update-banner');
    expect(banner).not.toBeNull();
    expect(banner?.textContent).toContain('new version');
    expect(document.querySelector('.update-banner__reload')).not.toBeNull();
    expect(document.querySelector('.update-banner__dismiss')).not.toBeNull();
  });

  it('calls onReload and removes the banner when Reload is clicked', () => {
    const onReload = vi.fn();
    const onDismiss = vi.fn();
    showUpdateBanner(onReload, onDismiss);

    document.querySelector<HTMLButtonElement>('.update-banner__reload')?.click();

    expect(onReload).toHaveBeenCalledOnce();
    expect(onDismiss).not.toHaveBeenCalled();
    expect(document.getElementById('pwa-update-banner')).toBeNull();
  });

  it('calls onDismiss and removes the banner when Dismiss is clicked', () => {
    const onReload = vi.fn();
    const onDismiss = vi.fn();
    showUpdateBanner(onReload, onDismiss);

    document.querySelector<HTMLButtonElement>('.update-banner__dismiss')?.click();

    expect(onDismiss).toHaveBeenCalledOnce();
    expect(onReload).not.toHaveBeenCalled();
    expect(document.getElementById('pwa-update-banner')).toBeNull();
  });

  it('replaces an existing banner instead of stacking multiple copies', () => {
    showUpdateBanner(vi.fn(), vi.fn());
    showUpdateBanner(vi.fn(), vi.fn());

    expect(document.querySelectorAll('#pwa-update-banner')).toHaveLength(1);
  });
});

describe('initUpdatePrompt', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    registerSWMock.mockReset();
  });

  it('registers the service worker without showing a banner up front', () => {
    registerSWMock.mockImplementation(() => vi.fn());

    initUpdatePrompt();

    expect(registerSWMock).toHaveBeenCalledOnce();
    expect(document.getElementById('pwa-update-banner')).toBeNull();
  });

  it('shows the update banner when onNeedRefresh fires', () => {
    let capturedOptions: RegisterSWOptions | undefined;
    registerSWMock.mockImplementation((options: RegisterSWOptions) => {
      capturedOptions = options;
      return vi.fn();
    });

    initUpdatePrompt();
    capturedOptions?.onNeedRefresh?.();

    expect(document.getElementById('pwa-update-banner')).not.toBeNull();
  });

  it('calls updateSW(true) when the user accepts the reload prompt', () => {
    const updateSWMock = vi.fn();
    registerSWMock.mockImplementation((options: RegisterSWOptions) => {
      options.onNeedRefresh?.();
      return updateSWMock;
    });

    initUpdatePrompt();
    document.querySelector<HTMLButtonElement>('.update-banner__reload')?.click();

    expect(updateSWMock).toHaveBeenCalledWith(true);
  });

  it('does not call updateSW when the user dismisses the prompt', () => {
    const updateSWMock = vi.fn();
    registerSWMock.mockImplementation((options: RegisterSWOptions) => {
      options.onNeedRefresh?.();
      return updateSWMock;
    });

    initUpdatePrompt();
    document.querySelector<HTMLButtonElement>('.update-banner__dismiss')?.click();

    expect(updateSWMock).not.toHaveBeenCalled();
  });
});
