# AGENT.md

> **This is the source of truth for AI agents working on this project.**
> Read this file in full before making any changes. Keep it up to date whenever
> the project's scope, structure, or conventions change, so that a brand new
> agent can pick up exactly where the previous agent left off.

## Project Overview

**Task Manager** is a Progressive Web Application (PWA) that allows users to
keep track of things they are working on or need to do. Key characteristics:

- All data is stored locally in the browser (no backend/server-side storage).
- Users can **export** their data as a backup file for safekeeping.
- Users can **import** a backup file, which wipes current data and restores
  the imported data.
- On exit, the application should prompt the user to export a backup first.
  Backup files must be named `TaskManager-<YYYY-MM-DD>.json`.
- On load/refresh, the application should check for a new version and, if one
  is available, ask the user if they want to reload to get the update.
- The application is hosted via **GitHub Pages**.

## Folder Structure

The folder structure must remain well-defined so that agents and developers
can always locate functionality. This is the authoritative layout for the
repository:

```
/
├── src/            # Node.js application source code used to build the PWA
├── test/            # All unit tests and browser-based tests
├── build/           # The actual, deployable application (served via GitHub Pages)
├── AGENT.md         # This file - source of truth for AI agents
├── CLAUDE.md        # Entry point for Claude models, references AGENT.md
└── README.md        # Project description, features, and usage instructions
```

Rules for this structure:

- `src/` contains all application source code (the Node.js project used to
  build the PWA).
- `test/` contains all unit tests and browser-based tests for the
  application.
- `build/` contains the actual application that gets deployed/served. If the
  build tooling produces a `dist/` folder, the required output files must be
  copied from `dist/` into `build/` as part of the build process — `dist/`
  itself is a build artifact, not the deployable folder.
- Do not scatter application code, tests, or build output outside of these
  folders. If a new top-level area of functionality is introduced, this
  section of AGENT.md must be updated to describe where it lives.

## House Rules

These rules apply to every change made to this repository and must be
followed by every agent:

1. **Strict coding standards must be enforced.** For example, TypeScript code
   must not use the `any` type. Prefer explicit, well-typed interfaces and
   types over loosely typed code.
2. **The folder structure must remain well-defined.** Any changes to the
   structure must be reflected in this file (AGENT.md) so agents and
   developers always have clear direction on where functionality lives.
3. **All changes must be made on a new branch** created specifically for the
   work being done, and committed there (never commit directly to `main`).
4. **Once changes are committed, the branch must be pushed to the remote and
   a pull request opened.** The PR description must state which issue (a
   feature or a bug) it addresses.
5. **README.md must be updated for any change** that affects what the
   application is, what features it includes, or how to use it.
6. **AGENT.md must be updated for any change**, with enough detail that a
   brand new agent could pick up the project without any other context.
7. **CLAUDE.md should not need to be updated** unless additional references
   for Claude models are specifically requested.
8. **When in doubt about the requested activity, ask questions** rather than
   guessing at intent.

## Current Status

This repository has just been initialized. As of this change (addressing
[issue #1](https://github.com/rydevops/taskmanager/issues/1)):

- `AGENT.md` and `CLAUDE.md` have been created.
- `README.md` has been updated with an initial project description.
- No application code, build tooling, or tests have been added yet — the
  `src/`, `test/`, and `build/` folders described above do not exist yet and
  are planned structure for upcoming work.

As of [issue #3](https://github.com/rydevops/taskmanager/issues/3):

- A `.gitignore` has been added, covering `node_modules/`, the `/dist`
  build-artifact folder, `.env` files, logs, coverage output, editor/IDE
  files, and OS files. The deployable `build/` folder is intentionally
  **not** ignored, since it is committed and served via GitHub Pages.

## Next Steps (for the next agent)

The following have **not** been implemented yet and are good candidates for
follow-up issues/PRs:

- Scaffold a Node.js project in `src/` to build the PWA (choose and document
  a build tool, e.g. Vite/Webpack, and a PWA plugin/strategy).
- Implement local browser storage for tasks (e.g. IndexedDB or
  `localStorage`), with a typed data model (no `any` types).
- Implement export-to-JSON (`TaskManager-<YYYY-MM-DD>.json`) and import
  (wipe-and-restore) functionality.
- Implement a "beforeunload"/exit prompt offering to export a backup.
- Implement a service-worker based version-check that prompts the user to
  reload when a new version is available.
- Set up the `build/` output and, if a `dist/` folder is produced by the
  build tool, copy the required files from `dist/` into `build/`.
- Set up GitHub Pages deployment from the `build/` folder.
- Add unit tests and browser-based tests under `test/`.
- Update this file and `README.md` as each of the above lands.
