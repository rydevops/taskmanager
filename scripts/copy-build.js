// Copies the Vite build output (`dist/`) into the deployable `build/`
// folder, per the convention documented in AGENT.md: `dist/` is a build
// artifact, while `build/` is the folder actually served via GitHub Pages.
import { cpSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const rootDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const distDir = path.join(rootDir, 'dist');
const buildDir = path.join(rootDir, 'build');

if (!existsSync(distDir)) {
  throw new Error('dist/ does not exist. Run `npm run build` to generate it before copying.');
}

rmSync(buildDir, { recursive: true, force: true });
cpSync(distDir, buildDir, { recursive: true });

console.log('Copied dist/ to build/');
