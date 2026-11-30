/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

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
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.ts'],
    },
  },
});
