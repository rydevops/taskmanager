/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// See AGENT.md for the project's folder-structure conventions: application
// source lives in `src/`, tests live in `test/`, and the deployable output
// lives in `build/` (populated from the Vite `dist/` output by
// `scripts/copy-build.js`, run as part of `npm run build`).
//
// `base` is set to the repo-name path because this is a GitHub Pages
// *project* site (served from https://rydevops.github.io/taskmanager/,
// not the root of the rydevops.github.io domain). Without this, built
// asset URLs would be rooted at `/` and fail to resolve on Pages.
export default defineConfig({
  base: '/taskmanager/',
  build: {
    outDir: 'dist',
  },
  plugins: [
    VitePWA({
      // 'prompt' (not 'autoUpdate') so a new service worker never takes
      // over silently - see src/updatePrompt.ts, which drives the
      // reload-confirmation banner via `onNeedRefresh` + `updateSW(true)`.
      registerType: 'prompt',
      manifest: {
        name: 'Task Manager',
        short_name: 'TaskManager',
        description:
          'A local-first Progressive Web App for keeping track of things you are working on or need to do.',
        start_url: '/taskmanager/',
        scope: '/taskmanager/',
        display: 'standalone',
        theme_color: '#2563eb',
        background_color: '#ffffff',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
      workbox: {
        // Only fall back to the app shell for navigation requests under
        // the project's own scope.
        navigateFallback: '/taskmanager/index.html',
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    // 'threads' (worker_threads) rather than the default 'forks'
    // (child_process.fork()): CI runners (e.g. GitHub Actions) can leave an
    // empty NODE_CHANNEL_FD env var set, which breaks the IPC channel that
    // 'forks' depends on (TypeError: Cannot read properties of undefined
    // (reading 'bind') in tinypool's forked worker entry), causing every
    // test file to fail to even start. worker_threads doesn't use that IPC
    // mechanism, so it isn't affected.
    pool: 'threads',
    include: ['test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.ts'],
    },
  },
});
