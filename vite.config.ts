/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

// See AGENT.md for the project's folder-structure conventions: application
// source lives in `src/`, tests live in `test/`, and the deployable output
// lives in `build/` (populated from the Vite `dist/` output by
// `scripts/copy-build.js`, run as part of `npm run build`).
export default defineConfig({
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
