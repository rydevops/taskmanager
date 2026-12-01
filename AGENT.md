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
- The application is hosted via **GitHub Pages**, live at
  <https://rydevops.github.io/taskmanager/>.

## Folder Structure

The folder structure must remain well-defined so that agents and developers
can always locate functionality. This is the authoritative layout for the
repository:

```
/
├── .github/
│   └── workflows/  # CI/CD GitHub Actions workflows (e.g. deploy.yml)
├── src/            # Node.js application source code used to build the PWA
├── test/            # All unit tests and browser-based tests
├── scripts/         # Node.js helper scripts used by npm scripts (e.g. build)
├── public/          # Static assets copied verbatim into the build (e.g. PWA icons)
├── build/           # The actual, deployable application (served via GitHub Pages)
├── index.html       # Vite entry HTML page, references src/main.ts
├── vite.config.ts   # Vite build config + Vitest unit-test config
├── tsconfig.json    # TypeScript compiler options (strict, no `any`)
├── eslint.config.js # ESLint flat config (typescript-eslint + Prettier)
├── .prettierrc.json # Prettier formatting rules
├── package.json     # npm scripts, dependencies, Node engine requirement
├── AGENT.md         # This file - source of truth for AI agents
├── CLAUDE.md        # Entry point for Claude models, references AGENT.md
└── README.md        # Project description, features, and usage instructions
```

Rules for this structure:

- `src/` contains all application source code (the Node.js project used to
  build the PWA).
- `test/` contains all unit tests and browser-based tests for the
  application.
- `scripts/` contains small Node.js helper scripts invoked from `package.json`
  (currently just `copy-build.js`, used by `npm run build`).
- `public/` contains static assets that Vite copies as-is into the build
  output root (currently just `public/icons/`, the PWA manifest icons
  referenced from the `manifest` option in `vite.config.ts` — see **PWA &
  Update Notifications** below).
- `build/` contains the actual application that gets deployed/served. If the
  build tooling produces a `dist/` folder, the required output files must be
  copied from `dist/` into `build/` as part of the build process — `dist/`
  itself is a build artifact, not the deployable folder. `npm run build` does
  this automatically via `scripts/copy-build.js`. Both `dist/` and `build/`
  are gitignored (`/dist`, `/build`): the GitHub Pages deployment workflow
  (see **Deployment** below) regenerates `build/` in CI and uploads it
  directly as a Pages artifact, so neither folder needs to be committed.
- `.github/workflows/` contains GitHub Actions workflow definitions, e.g.
  `deploy.yml` which builds and deploys `build/` to GitHub Pages on every
  push to `main`.
- Do not scatter application code, tests, or build output outside of these
  folders. If a new top-level area of functionality is introduced, this
  section of AGENT.md must be updated to describe where it lives.

## Tooling

The project is scaffolded as a [Vite](https://vite.dev/) + TypeScript
project (no UI framework yet). Build/tooling choices, as required by
[issue #4](https://github.com/rydevops/taskmanager/issues/4):

- **Runtime requirement:** Node.js `>=26` (see `.nvmrc` and the `engines`
  field in `package.json`). This was bumped from `>=20` because `jsdom`
  (used for the Vitest `jsdom` test environment, see **Unit tests** below)
  pulls in `undici`, whose `node:zlib` Zstandard decompression support
  requires a Node version jsdom's own `engines` field restricts to
  `^22.22.2 || ^24.15.0 || >=26.0.0` — Node 20 is not in that range at all,
  so `npm test` crashed immediately on CI (which pinned Node via `.nvmrc`)
  with `TypeError: Cannot read properties of undefined (reading 'bind')`
  while loading `undici`'s decompress interceptor.
- **Build tool:** [Vite](https://vite.dev/). `index.html` is the entry point
  and loads `src/main.ts`.
- **PWA/service worker:** [`vite-plugin-pwa`](https://vite-pwa-org.netlify.app/),
  configured in `vite.config.ts` with `registerType: 'prompt'` (deliberately
  **not** `'autoUpdate'`, so a new service worker/version is never applied
  silently — see the **PWA & Update Notifications** section below). The
  plugin also generates the web app manifest (name, icons, theme/background
  colors, `start_url`/`scope`) from the `manifest` option, and the service
  worker (`sw.js`) + precache manifest at build time (`generateSW` mode,
  the plugin's default). Placeholder icons live in `public/icons/` and are
  copied verbatim into the build output by Vite's static-asset handling.
- **Language:** TypeScript in `strict` mode, with additional compiler
  options (`noImplicitAny`, `noUncheckedIndexedAccess`, `noUnusedLocals`,
  etc.) configured in `tsconfig.json`. Run `npm run typecheck` to type-check
  without emitting output.
- **Linting:** [ESLint](https://eslint.org/) (flat config in
  `eslint.config.js`) using `typescript-eslint`'s type-checked rules, with
  `@typescript-eslint/no-explicit-any` set to `error` to enforce the "no
  `any`" house rule. Run `npm run lint`.
- **Formatting:** [Prettier](https://prettier.io/) (`.prettierrc.json`). Run
  `npm run format` to write changes or `npm run format:check` to verify. The
  pre-existing root `AGENT.md`, `CLAUDE.md`, and `README.md` files are
  excluded in `.prettierignore` because they use CRLF line endings; new
  Markdown files are not excluded.
- **Unit tests:** [Vitest](https://vitest.dev/) with a `jsdom` environment,
  configured in `vite.config.ts`. Tests live in `test/**/*.test.ts`. Run
  `npm test` (single run) or `npm run test:watch` (watch mode); `npm run
  coverage` produces a coverage report via `@vitest/coverage-v8`.
- **Build output:** `npm run build` runs `vite build` (producing `dist/`)
  and then `scripts/copy-build.js`, which copies `dist/` into `build/` per
  the folder-structure rules above. Neither `dist/` nor `build/` output is
  committed by this change — they are generated locally/by CI.
- **Continuous Integration:** [GitHub Actions](https://github.com/features/actions)
  workflow at `.github/workflows/ci.yml` (see
  [issue #12](https://github.com/rydevops/taskmanager/issues/12)). It
  triggers on every `push` and `pull_request`, checks out the repo, reads
  the Node.js version from `.nvmrc` (kept in sync with the `engines` field
  in `package.json`), sets up Node with `actions/setup-node` (with npm
  caching), runs `npm ci`, and then runs `npm run lint`, `npm run
  typecheck`, `npm test`, and `npm run build` as separate steps so a
  failure is clearly attributable to the stage that caused it.
- **Base path:** `vite.config.ts` sets `base: '/taskmanager/'` because this
  is a GitHub Pages *project* site served from
  `https://rydevops.github.io/taskmanager/` rather than the root of a
  `<user>.github.io` domain. If the repository is ever renamed, or the site
  is moved to a custom domain/root site, this `base` value must be updated
  to match (use `base: '/'` for a root/custom-domain site).

## PWA & Update Notifications

Implemented in [issue #11](https://github.com/rydevops/taskmanager/issues/11)
(part of [issue #5](https://github.com/rydevops/taskmanager/issues/5)):

- **Service worker / manifest:** `vite-plugin-pwa` (configured in
  `vite.config.ts`) generates the web app manifest
  (`dist/manifest.webmanifest` at build time) and a service worker
  (`dist/sw.js`) that precaches the built app shell, enabling install and
  offline-start support. The manifest's `name`/`short_name`/icons/colors are
  set via the plugin's `manifest` option; `start_url`/`scope` are set to
  `/taskmanager/` to match the Vite `base` (see **Tooling** above).
  `public/icons/icon-192.png` and `public/icons/icon-512.png` are simple
  placeholder solid-color PNGs — replace them with real branded icons
  whenever design assets are available.
- **`registerType: 'prompt'`:** deliberately chosen over `'autoUpdate'` so a
  newly-fetched service worker is never activated/applied without the user
  being asked first, per the "ask the user if they want to reload" rule in
  **Project Overview** above.
- **Update prompt wiring:** `src/updatePrompt.ts` calls `registerSW` from
  the `virtual:pwa-register` module (a Vite virtual module supplied by
  `vite-plugin-pwa`; its types are pulled in via the
  `/// <reference types="vite-plugin-pwa/client" />` declaration in
  `src/vite-env.d.ts`). Its `onNeedRefresh` callback fires once a new
  service worker has installed and is waiting; at that point
  `showUpdateBanner` appends a small in-page banner (`#pwa-update-banner`,
  not a native `window.confirm`) with "Reload" and "Dismiss" buttons. If the
  user clicks "Reload", the `updateSW(true)` callback returned by
  `registerSW` is invoked, which activates the new service worker and
  reloads the page; "Dismiss" just removes the banner and takes no further
  action (the user keeps using the current version until their next full
  reload). `src/main.ts` calls `initUpdatePrompt()` once on startup.
- **Testing:** `test/updatePrompt.test.ts` mocks the `virtual:pwa-register`
  module with `vi.mock` (it cannot be resolved for real outside a Vite
  build) and covers both the banner UI in isolation (render, reload click,
  dismiss click, no duplicate banners) and the `registerSW`/`updateSW(true)`
  wiring in `initUpdatePrompt`.
- **Explicit update checks (fix for [issue #39](https://github.com/rydevops/taskmanager/issues/39)):**
  simply loading/reloading the page does **not** guarantee the browser
  checks for a new service worker version on every visit — per the Service
  Worker spec/MDN, browsers only run their *own* automatic update check on
  their own internal schedule, bypassing the HTTP cache only if the last
  check was more than 24 hours ago. Since GitHub Pages serves `sw.js` with
  normal HTTP caching, a user reopening the app more often than once every
  24 hours could go a full day without ever being offered an available
  update. `initUpdatePrompt` now uses the `onRegisteredSW` callback (which
  receives the underlying `ServiceWorkerRegistration`) to call
  `registration.update()` explicitly immediately after every registration
  (i.e. on every app load/reload), plus on a repeating one-hour
  `setInterval` to also catch an update during a long-lived session,
  instead of relying solely on the browser's own throttled automatic check.
  `test/updatePrompt.test.ts` covers the immediate `update()` call on
  registration, the hourly repeat (via `vi.useFakeTimers`), and the
  no-registration-available case (`onRegisteredSW` can be called with
  `undefined` if `serviceWorker` isn't supported).

## Exit Prompt

Originally implemented in [issue #10](https://github.com/rydevops/taskmanager/issues/10)
(part of [issue #5](https://github.com/rydevops/taskmanager/issues/5)), and
**reworked in [issue #43](https://github.com/rydevops/taskmanager/issues/43)**
after real-world feedback that the original automatic-download behavior was
disruptive:

- **Original design (superseded):** `beforeunload`/`pagehide` only let a
  page do one of two things, both entirely browser-controlled: (1) show a
  generic native "leave site?" confirmation (via `event.preventDefault()`/
  `event.returnValue`), which can't be customized with an "Export"/"Leave"
  choice and doesn't actually export anything itself, or (2) trigger a
  side effect (like a file download) directly, with no further user
  interaction possible during unload. The original implementation chose
  option 2: silently, automatically downloading a `TaskManager-<date>.json`
  backup on every `beforeunload`/`pagehide`. In practice this meant an
  unwanted file download landed in the user's Downloads folder every time
  they closed a tab, switched tabs on mobile, or navigated away — even
  though tasks already persist automatically to `localStorage` on every
  change, making the forced download largely redundant day-to-day.
- **Current design:** `src/exitPrompt.ts`'s `initExitPrompt` instead only
  warns the user when they actually have something at risk. `TaskStore`
  (`src/taskStore.ts`) tracks a `dirty` flag: it starts `false`, is set to
  `true` by `persist()` on every mutation (add/update/delete/import/notes),
  and is cleared by `markExported()` (called by the Settings panel's
  "Export" button after `downloadBackup`, see `src/ui/backupControls.ts`)
  or by `resetAll()` (nothing left to lose after a reset). On
  `beforeunload`, if `store.hasUnsavedChanges()` is `true`, the event is
  made cancelable (`event.preventDefault()` plus setting `returnValue` for
  legacy browsers), which makes the browser show its native "Leave site?
  Changes you made may not be saved." confirmation — giving the user a
  genuine chance to cancel navigation and export first. If the user's most
  recent action was already an export (or nothing has changed since load),
  they can leave without any prompt at all. `pagehide` is no longer
  listened for, since it cannot be canceled and was only ever useful for
  triggering the now-removed automatic download.
- **Limitation (same as before):** browsers do not allow a custom
  title/message/buttons on the `beforeunload` confirmation dialog (a
  security restriction so a site can't impersonate a trusted OS dialog),
  so the exact wording is generic and browser-controlled; this is still
  the closest thing to a genuine "are you sure you want to exit without
  exporting?" prompt that the web platform allows.
- **Wiring:** `src/main.ts` still calls `initExitPrompt(store)` on startup,
  unchanged.
- **Testing:** `test/exitPrompt.test.ts` covers: the `beforeunload`
  listener is registered; the event is canceled (triggering the browser's
  confirmation) when there are unsaved changes; the event is *not*
  canceled when there are no unsaved changes (fresh load, or after
  `markExported()`); and a new change after an export cancels the event
  again. `test/taskStore.test.ts` gained a `hasUnsavedChanges /
  markExported` suite covering the `dirty` flag's full lifecycle
  (starts clean, dirtied by a mutation, cleared by `markExported()`,
  re-dirtied by a further mutation, cleared by `resetAll()`).

## Styling & Due-Date Emphasis

Implemented as part of [issue #23](https://github.com/rydevops/taskmanager/issues/23)
(the "modern styling + due-date emphasis" slice):

- **Stylesheet:** `src/style.css` is a single global stylesheet imported
  once from `src/main.ts` (`import './style.css'`) — the standard Vite way
  to pull in global CSS, so it is automatically bundled/hashed by
  `vite build` with no changes needed to `index.html`. It defines a modern
  light theme (CSS custom properties on `:root`) with a `prefers-color-
  scheme: dark` override, styles every existing DOM class used by
  `src/ui/*.ts` (forms, buttons, the task list/items, backup controls,
  nested sub-tasks), gives the priority `<select>` color coding via
  `:has(option[value=...]:checked)` (with per-`<option>` color as a
  graceful fallback in browsers without `:has()` support), and includes a
  mobile-friendly responsive breakpoint.
- **`src/vite-env.d.ts`** gained a
  `/// <reference types="vite/client" />` directive (it previously only
  referenced `vite-plugin-pwa/client`) so `tsc --noEmit` recognizes the
  side-effect `import './style.css'` in strict mode.
- **Due-date visual emphasis:** `src/dueStatus.ts` (pre-existing pure logic)
  classifies a task as `'none' | 'upcoming' | 'due-soon' | 'overdue'` via
  `getDueStatus(task, now)`. `src/ui/taskItem.ts`'s `buildTaskItem` now adds
  a matching `task-item--due-soon` / `task-item--overdue` (or `--upcoming`)
  class to the task's `<li class="task-item">` right next to the existing
  `task-item--completed` class. `.task-item--due-soon` gets a warm
  accent/warning treatment; `.task-item--overdue` is styled noticeably more
  strongly (a red/danger accent) so overdue, incomplete tasks stand out
  clearly from merely due-soon ones. Completed tasks never get either class
  (per `getDueStatus`'s existing behavior, since a completed task is no
  longer actionable).
- **Testing:** `test/ui.test.ts` gained a `renderApp due-date emphasis`
  suite covering an overdue task, a due-soon task (due today and due in 2
  days), a task due further out (no emphasis class), and a completed task
  that would otherwise be overdue (no emphasis class) — all computed via
  relative day offsets from `new Date()` rather than hardcoded dates, so the
  tests remain stable over time.
- `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` all
  pass.

## Responsive App Shell (Mobile/Desktop Layout)

Implemented as part of [issue #29](https://github.com/rydevops/taskmanager/issues/29),
addressing the lack of visual separation between sections and giving the app
a device-appropriate layout (a simple stacked layout on mobile, a
header-plus-sidebar layout on desktop):

- **`src/ui.ts`'s `renderApp`** now builds a semantic layout shell instead of
  appending every section directly to the root container:
  - `.app-shell` (a `<div>`) wraps the whole app.
  - `.app-header` (a `<header>`) holds the `<h1 class="app-header__title">`
    and the settings control (wrapped in `.app-header__settings`).
  - `.app-body` (a `<div>`) holds an `.app-sidebar` (an `<aside
    aria-label="Add task and filters">`, containing the add-task form and
    the search/filter bar) and an `.app-main` (a `<main>`, containing the
    `.task-list-container`).
  - None of the existing component class names (`task-form`,
    `search-filter-bar`, `settings-control`, `task-list-container`,
    `task-item`, etc.) changed, so `src/ui/*.ts` and every existing test
    that queries by class name are unaffected.
- **`src/style.css`** styles the shell mobile-first: `.app-shell` is a
  column flexbox, `.app-header` is a sticky top bar, and `.app-body`/
  `.app-sidebar`/`.app-main` stack as a single column of visually distinct
  cards (each existing section already has its own card-like background/
  border/shadow; the previously unstyled `.settings-control`/
  `.settings-panel` and `.search-filter-bar` gained matching card styling
  so the page no longer reads as one undifferentiated block of white
  space). From a `900px` desktop breakpoint up, `.app-body` switches to a
  row layout: `.app-sidebar` becomes a fixed-width (`--sidebar-width:
  300px`) sticky column (`position: sticky; top: calc(var(--header-height)
  + 1.5rem)`) next to a scrolling `.app-main`.
- **Settings panel positioning:** the settings panel (`.settings-panel`,
  toggled via the existing `hidden` attribute in `src/ui/settings.ts`) is
  now visually anchored as a dropdown under the header's "Settings" button
  via `position: absolute` on desktop, and becomes a `position: fixed`
  full-width dropdown just below the header on narrow (`max-width: 600px`)
  viewports so it never gets clipped off-screen.
  - **Important CSS-specificity gotcha:** giving a toggled element its own
    `display: flex`/`display: grid` rule (as `.settings-panel` and
    `.settings-panel__reset-confirm` both do, to lay out their contents)
    silently defeats the browser's built-in `[hidden] { display: none }`
    rule, because both rules have equal specificity and the later
    author-stylesheet rule wins the cascade — the element stays visible
    even while its `hidden` attribute is set. Any class that both sets its
    own `display` **and** is toggled via the `hidden` DOM property/attribute
    needs an explicit `.my-class[hidden] { display: none; }` override (see
    both of the above classes in `src/style.css` for the pattern). Watch for
    this any time a new toggled/collapsible section is added.
- **Testing:** no new automated tests were added for this change (it is
  pure layout/CSS restructuring with no new behavior to unit test); the
  existing `test/ui.test.ts` suite (which queries by class name rather than
  DOM nesting/order) continues to pass unmodified, confirming the
  restructuring didn't change any component's rendered class names or
  behavior. Verified manually in a browser at both a narrow (390px) mobile
  viewport and a wide (1400px) desktop viewport, in both light and dark
  color schemes.
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and
  `npm run format:check` all pass.

## Search and Filter

Implemented as part of [issue #23](https://github.com/rydevops/taskmanager/issues/23)
(modernization work on the `issue-23-modernize-task-manager` tracking
branch):

- **New module `src/ui/searchFilter.ts`:** keeps the filter-matching logic
  pure/DOM-free so it is directly unit-testable, per the pattern already
  used by `src/dueStatus.ts` and `src/backup.ts`:
  - `FilterCriteria` is `{ text, priority, status, dueDate, hideCompleted }`:
    `text` is a free-text search string; `priority` is a
    `TaskPriority | 'any'`; `status` is `'any' | 'active' | 'completed'`;
    `dueDate` is a `DueStatus | 'any'` (reusing `DueStatus` from
    `src/dueStatus.ts` rather than reimplementing due-date bucket
    classification); `hideCompleted` is a boolean (see
    [issue #41](https://github.com/rydevops/taskmanager/issues/41)) that
    hides completed tasks unless `status` is explicitly `'completed'`.
  - `taskMatchesFilter(task, criteria, now?)` is the pure predicate: a task
    must satisfy **every** active (non-`'any'`/non-empty) criterion
    simultaneously. Text matching is a case-insensitive substring match
    against `${title} ${description}`. `hideCompleted` is checked last and
    is overridden by an explicit `status: 'completed'` filter, so switching
    the status dropdown to "Completed" always works regardless of the
    checkbox.
  - `getVisibleTaskIds(store, criteria, now?)` computes tree-aware
    visibility across the whole (flat, parent-linked) task list: a task id
    is included if the task itself matches `taskMatchesFilter`, **or** if
    any of its (possibly nested) sub-tasks is visible. This is computed
    with a memoized recursive walk (post-order over the parent/child
    relationships derived from `Task.parentId`), so a sub-task match keeps
    every ancestor up to the root visible, while a non-matching sibling
    with no matching descendants of its own is still excluded — even when
    its own parent happens to match.
  - `EMPTY_FILTER_CRITERIA` matches every task (`hideCompleted: false`);
    `DEFAULT_FILTER_CRITERIA` is identical except `hideCompleted: true` —
    this is the criteria the app actually starts with, per issue #41's
    "on by default" requirement.
  - `buildSearchFilterBar(onChange)` builds the DOM search/filter bar: a
    `<input type="search">` (fires `onChange` on every `input` event, i.e.
    live as the user types, not just on blur/`change`), three `<select>`s
    (priority/status/due-date, each firing `onChange` on `change`), a
    "Hide completed tasks" `<label><input type="checkbox">...</label>`
    (`.search-filter-bar__hide-completed-input`, checked by default, firing
    `onChange` on `change`), and a "Clear filters" button that resets every
    control back to its default (text/`select`s to `EMPTY_FILTER_CRITERIA`'s
    values, the checkbox back to **checked**) and fires `onChange` once.
- **Wiring:** `src/ui.ts`'s `renderApp` holds the current `FilterCriteria`
  in a closure variable (starting at `DEFAULT_FILTER_CRITERIA`, so completed
  tasks are hidden from the very first render), renders
  `buildSearchFilterBar` once (between the add-task form and the task
  list), and re-renders the list (not the whole app, so the search/filter
  controls themselves are never recreated/reset) whenever its `onChange`
  callback fires.
- **`src/ui/taskList.ts`:** `buildTaskList` now takes an optional `criteria`
  parameter (defaulting to `EMPTY_FILTER_CRITERIA`, so existing callers /
  tests that don't filter see unchanged behavior). It distinguishes three
  states: (1) no tasks at all → the original `.task-list__empty` "No tasks
  yet..." message; (2) tasks exist but none are visible under the current
  filter → a new `.task-list__no-results` "No tasks match your
  search/filters." message; (3) otherwise, it computes
  `getVisibleTaskIds` once and renders only root tasks present in that set,
  passing the same `visibleIds` set down to `buildTaskItem`.
- **`src/ui/taskItem.ts`:** `buildTaskItem` takes an optional
  `visibleIds: ReadonlySet<string>` parameter (defaulting to `undefined`,
  meaning "render every sub-task unfiltered") and filters
  `store.getChildren(task.id)` down to only ids present in `visibleIds`
  before recursing, so the same visibility decision applies consistently at
  every nesting depth without recomputing it per node.
- **Testing:** `test/searchFilter.test.ts` covers `taskMatchesFilter` for
  each criterion individually and in combination (all-must-match), and
  `getVisibleTaskIds` for the tree-aware cases (parent kept visible via a
  nested match, non-matching sibling hidden even under a matching parent).
  `test/ui.test.ts` gained a `renderApp search/filter bar` suite covering
  live text search, the parent-stays-visible-for-a-matching-sub-task case,
  the completed-status filter, "Clear filters" restoring the full list, and
  the distinct no-results message.

As of [issue #41](https://github.com/rydevops/taskmanager/issues/41), the
"Hide completed tasks" checkbox was added (checked by default) — see the
`FilterCriteria`/`DEFAULT_FILTER_CRITERIA` details above.
`test/searchFilter.test.ts` gained coverage for `taskMatchesFilter`
hiding/showing completed tasks and the status-dropdown override, plus a
`DEFAULT_FILTER_CRITERIA` equality check; `test/ui.test.ts` gained tests for
the checkbox's default-checked state, unchecking it to reveal completed
tasks, the status-filter override, and "Clear filters" re-checking it. The
pre-existing `renderApp due-date emphasis` test for a completed/overdue task
now explicitly unchecks the box before asserting, since that task would
otherwise be hidden by the new default.

## Settings Page

Implemented as part of [issue #23](https://github.com/rydevops/taskmanager/issues/23)
(modernization work on the `issue-23-modernize-task-manager` tracking
branch):

- **New module `src/ui/settings.ts` (`buildSettingsControl`):** a
  "Settings" toggle button plus an initially-`hidden` settings panel
  (a plain toggled `<div>`, not a native `<dialog>`, consistent with the
  in-page banner style `updatePrompt.ts` uses instead of native browser
  dialogs). The panel has its own "Close" button in addition to the
  toggle.
- **Backup controls relocated:** the import/export controls previously
  rendered inline above the add-task form now live inside the Settings
  panel. `settings.ts` imports and calls the existing
  `buildBackupControls` from `backupControls.ts` unchanged (same
  `.backup-controls__*` class names/structure), so no backup logic was
  duplicated; `src/ui.ts` no longer renders `buildBackupControls` directly.
- **Destructive "Reset environment" action:** wipes the entire local
  "database" — `TaskStore.resetAll()` clears the in-memory task list and
  calls `storage.ts`'s existing `clearTasks()`, removing everything under
  the `taskmanager.tasks` `localStorage` key. Because this is irreversible
  and never relies on a blocking native `window.confirm()`, it requires
  two deliberate steps:
  1. A warning message states the action permanently deletes all tasks and
     cannot be undone; a "Reset environment…" button reveals the
     confirmation step without deleting anything itself.
  2. A text input requires typing the exact phrase `DELETE`
     (`RESET_CONFIRMATION_PHRASE` in `settings.ts`) before the final
     "Permanently delete all tasks" button becomes enabled; only clicking
     that enabled button calls `resetAll()`.
  After a successful reset, the panel closes and `renderApp` re-renders so
  the task list immediately reflects the now-empty state.
- **Testing:** `test/ui.test.ts`'s backup-controls tests were updated to
  open the Settings panel (click `.settings-control__toggle`) before
  querying `.backup-controls__*` elements, since those controls are no
  longer visible by default. A `renderApp settings panel` suite covers the
  panel being hidden by default and toggling open/closed via both the
  toggle and "Close" buttons, that clicking "Reset environment…" without
  completing the confirmation phrase does **not** delete any data, and
  that typing `DELETE` and clicking the confirm button clears tasks from
  both the `TaskStore` and `localStorage`, leaving the task list empty.

## Collapsed Task View

Implemented for [issue #35](https://github.com/rydevops/taskmanager/issues/35)
("Default task list to collapsed view with expand/collapse on demand"):

- **Behavior:** every task and sub-task defaults to a **collapsed** state,
  showing only its completed checkbox, title, and an expand/collapse toggle
  button (`.task-item__toggle`, a disclosure-triangle `▸`/`▾` button with
  `aria-expanded="false"|"true"` and a descriptive `aria-label`, e.g.
  `Expand details for "Buy milk"`). Clicking the toggle reveals the task's
  full existing detail — priority select, delete button, description, due/
  reminder dates, references, and its (collapsed-by-default) sub-tasks list
  — exactly as it rendered before this change; clicking it again hides that
  detail. Expand/collapse is **per-task and fully independent**: toggling
  one task's state never affects any other task's, including its own
  parent or siblings. Sub-tasks nested inside an expanded parent still
  default to collapsed themselves (recursively, at every nesting depth)
  until individually expanded, per the issue's acceptance criteria.
- **Design decision — no persistence across reloads:** expand/collapse
  state is intentionally **not** written to `localStorage`/the task store;
  every task renders fully collapsed again on every fresh page load. This
  keeps it purely transient UI state with no schema/migration concerns,
  matching the issue's explicitly-allowed simpler option.
- **Design decision — state survives re-renders via a shared `Set`:**
  `src/ui.ts`'s `renderApp` fully rebuilds the task list DOM
  (`listContainer.innerHTML = ''` + `buildTaskList(...)`) on every mutation
  (add/edit/delete/toggle-complete/filter change/etc., via the existing
  `onChanged`/`render()` pattern). If expand/collapse state were stored
  only as local variables inside each `buildTaskItem` call, every such
  rebuild would silently re-collapse every task - a bad regression. Instead,
  `renderApp` holds one `const expandedIds = new Set<string>()` in its
  closure (alongside the existing `criteria` variable) that survives across
  `render()` calls, and threads it as a new parameter through
  `buildTaskList(store, onChanged, criteria, expandedIds)` and
  `buildTaskItem(task, store, onChanged, visibleIds, expandedIds)` (both
  default this parameter to `new Set()` so every other/pre-existing caller,
  including every existing test, is unaffected). The same `Set` instance is
  passed to every recursively-built sub-task, so a toggle anywhere in the
  tree mutates the one shared set consistently.
- **Design decision — toggling updates the DOM in place, not via a full
  re-render:** rather than calling the existing `onChanged()` callback
  (which would trigger `renderApp`'s full list rebuild just to flip one
  task's visibility), `buildTaskItem`'s toggle button directly mutates
  `expandedIds` and calls a local `applyExpanded(expanded)` closure that
  toggles `task-item--collapsed`/`task-item--expanded` classes on the `<li>`,
  updates the toggle's `aria-expanded`/`aria-label`/icon text, and sets
  `.hidden` on the already-built priority-select, delete button,
  description field, dates row, references section, and sub-tasks section
  elements. This is both simpler (no event propagation needed) and avoids
  an unnecessary full-tree DOM rebuild/flicker for what is a purely local,
  non-persisted UI toggle; the shared `expandedIds` `Set` still ensures the
  same task renders with the correct expand state the next time something
  *else* triggers a full rebuild.
- **Design decision — independent of search/filter:** per the issue's
  explicitly-offered simpler alternative, expand/collapse state is **not**
  coupled to `src/ui/searchFilter.ts`'s existing visibility logic, which is
  left entirely unchanged. A task that matches an active search/filter (or
  has a matching descendant) still renders in the list exactly as before —
  collapsed by default, like every other task — rather than being
  auto-expanded. This keeps the two features fully decoupled (simpler to
  reason about and test) at the cost of needing one extra click to see
  *why* a collapsed task matched; the user can always click its toggle.
- **What stays visible while collapsed:** per the issue's guidance to
  "show only the title," the completed checkbox and the toggle button are
  also kept visible (not just the bare title) since hiding the only way to
  mark a task complete, or to even find the expand control, would be poor
  UX; everything else (priority select, delete button, description,
  dates, references, sub-tasks/"Add sub-task") is hidden until expanded.
- **Styling:** `src/style.css` adds `.task-item__toggle` (a small outlined
  disclosure button matching the existing muted-text/accent-on-hover style
  used elsewhere) and a `.task-item--collapsed` modifier (adds a little
  extra bottom padding so a collapsed row doesn't look cramped); no new
  selectors were needed for the expanded state since the previously-*only*
  layout (`.task-item__main`, etc.) is reused unchanged once a task is
  expanded.
- **Testing:** `test/taskItem.test.ts` gained a `buildTaskItem expand/
  collapse (issue #35)` suite covering: a task rendering collapsed by
  default (toggle/checkbox/title visible, every other element `hidden`);
  clicking the toggle expanding it (every element visible,
  `aria-expanded="true"`); clicking it again re-collapsing it; a nested
  sub-task defaulting to collapsed even while its parent is passed in
  already-expanded (multi-level nesting); and that toggling one task does
  not change a sibling task's expand state (independent toggling, verified
  against the shared `expandedIds` set directly as well as via the DOM).
  The pre-existing `buildTaskItem`/`renderApp` tests that exercise the
  priority select, delete button, reference form, and "Add sub-task"
  toggle continue to pass unmodified, since they drive those (now
  `hidden`-while-collapsed) elements via `dispatchEvent` directly rather
  than depending on visibility.

## Task Notes

Implemented for [issue #33](https://github.com/rydevops/taskmanager/issues/33):

- **Data model (`src/task.ts`):** a new `TaskNote` interface —
  `{ readonly id, readonly text, readonly createdAt }` — and a `notes:
  TaskNote[]` field on `Task` (ordered, oldest-first). `createTaskNote(text)`
  generates an id and an ISO `createdAt` timestamp and throws if `text` is
  empty/whitespace-only, mirroring `createTaskReference`'s validation
  style. `createTask` always initializes `notes: []` for a brand-new task.
- **Design decision — append-only, no edit/delete (the open question the
  issue raised):** unlike `TaskReference` (which supports add *and*
  remove via `updateTask({ references: [...] })`), `notes` is deliberately
  **not** part of `NewTaskInput`/`TaskUpdateInput`, and `applyTaskUpdate`
  never touches it (it is carried over unchanged via the existing `...task`
  spread). The only way to add a note is `TaskStore.addNote(id, text)`,
  and there is intentionally no `removeNote`/`updateNote`. Rationale: notes
  are meant to be a reliable, chronological running log of free-form
  thoughts/events over a task's life (e.g. "called the vendor, waiting on
  a quote"), where an immutable record is more valuable than an editable
  one, and append-only avoids needing extra confirmation UI for deletion
  (keeping the feature "simple", per the issue). If a genuine need to edit
  or remove an individual note emerges later, `TaskStore.addNote` is the
  single place designed to grow a sibling `removeNote`/`updateNote` method.
- **`TaskStore.addNote(id, text)` (`src/taskStore.ts`):** looks up the task,
  calls `createTaskNote(text)` (so an empty note throws), appends it to a
  **new** `notes` array (immutability consistent with the rest of the
  store), refreshes `updatedAt`, persists, and returns the updated task (or
  `undefined` for an unknown id).
- **Persistence (`src/storage.ts`):** a new `isTaskNote` type guard
  validates `{ id, text, createdAt }` are all strings; `isTask` now also
  accepts an optional `notes` array (validated element-by-element via
  `isTaskNote`) so older persisted/imported tasks without a `notes` field
  are still accepted, and `normalizeTask` defaults `notes` to `[]` when
  missing — the same backward-compatibility pattern already used for
  `references`/`priority`/etc.
- **Backup export/import (`src/backup.ts`):** required no changes — it
  already delegates shape validation to `isTaskArray`/`isTask` and
  round-trips whatever fields a `Task` has, so notes are included in
  exported JSON and restored on import automatically once `isTask`/
  `normalizeTask` understood the new field.
- **UI (`src/ui/taskItem.ts`):** a new `buildNotesSection` renders each
  task's notes as a `<ul class="task-item__note-list">` (each entry showing
  a formatted local timestamp and the note text) plus a
  `<form class="task-item__note-form">` with a `<textarea>` and an "Add
  note" submit button; submitting with non-empty text calls
  `store.addNote` and clears the textarea, submitting with empty/
  whitespace-only text is a no-op. Placed between the references section
  and the sub-tasks section in `buildTaskItem`'s output; since
  `buildTaskItem` is already recursive, every sub-task gets its own
  independent notes log for free, with no extra wiring needed.
- **Styling (`src/style.css`):** `.task-item__notes`/`.task-item__note-list`/
  `.task-item__note`/`.task-item__note-timestamp`/`.task-item__note-text`/
  `.task-item__note-form` follow the same card-adjacent, flex-based layout
  already used for `.task-item__references`/`.task-item__reference-list`
  (the closest existing analog), reusing the same spacing scale and
  `--color-text-muted` custom property for the timestamp.
- **Testing:** `test/task.test.ts` covers `createTaskNote` (id generation,
  trimming, empty-text rejection) and that `applyTaskUpdate` leaves
  `notes` untouched; `test/taskStore.test.ts` covers `addNote` appending
  in order, persisting, returning `undefined` for an unknown id, and
  throwing on empty text; `test/storage.test.ts` extends the
  legacy-defaults test to assert `notes` defaults to `[]` and adds a case
  rejecting entries with a malformed `notes` array; `test/backup.test.ts`
  adds a round-trip test exporting/importing a task with a note attached;
  `test/taskItem.test.ts` adds a `notes` suite covering the empty state,
  rendering existing notes in order, submitting the add-note form (via
  `store.addNote` and `onChanged`), and ignoring an empty/whitespace-only
  submission.
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and
  `npm run format:check` all pass.

## Deployment

The app is deployed to **GitHub Pages** via the `deploy.yml` GitHub Actions
workflow in `.github/workflows/`:

- **Trigger:** every push to `main`, plus a manual `workflow_dispatch`
  trigger for on-demand redeploys.
- **Build job:** runs `npm ci` then `npm run build` (producing `build/`),
  and uploads `build/` as a Pages artifact via
  `actions/upload-pages-artifact`.
- **Deploy job:** publishes that artifact via `actions/deploy-pages` to the
  `github-pages` environment. The workflow requests `pages: write` and
  `id-token: write` permissions, which `actions/deploy-pages` requires.
- **Live URL:** <https://rydevops.github.io/taskmanager/>.
- **One-time manual setup required:** in the repository's Settings → Pages,
  the "Source" must be set to **GitHub Actions** (instead of "Deploy from a
  branch"). This is a repo-settings change that cannot be made via code and
  must be done once by a repo admin before the workflow can successfully
  publish.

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
5. **No pull request may be auto-merged into `main`.** Merging into `main`
   is always a manual, explicit action taken by a maintainer, regardless of
   CI status or review approvals. If a set of related PRs needs to be
   combined before that manual merge, they may be automatically merged into
   a designated **primary PR** (tied to a primary tracking issue) — but the
   primary PR/branch itself must still be merged into `main` manually, never
   automatically. No automation (GitHub Actions, auto-merge settings, bots,
   etc.) in this repository may be configured to merge any branch into
   `main` automatically.
6. **README.md must be updated for any change** that affects what the
   application is, what features it includes, or how to use it.
7. **AGENT.md must be updated for any change**, with enough detail that a
   brand new agent could pick up the project without any other context.
8. **CLAUDE.md should not need to be updated** unless additional references
   for Claude models are specifically requested.
9. **When in doubt about the requested activity, ask questions** rather than
   guessing at intent.
10. **This repository only allows "Rebase and merge" on pull requests** —
    merge commits and squash merges are disabled in the repo's merge-button
    settings (`allow_merge_commit: false`, `allow_squash_merge: false`,
    `allow_rebase_merge: true`). This has an important consequence: **a
    branch/PR must have a linear history free of merge commits before it can
    be merged without conflicts.** GitHub's "Mergeable" / conflict check
    (and `gh pr view`'s `mergeable`/`mergeStateStatus` fields) only reflects
    a regular three-way merge of the branch tip against the base — it does
    **not** reflect whether "Rebase and merge" will succeed, because
    rebasing replays each of the branch's underlying commits individually
    (dropping merge commits and reapplying their two parents' original,
    possibly-conflicting diffs), not the already-resolved merge result. A
    branch can therefore show as cleanly "Mergeable" while still hitting
    conflicts when the "Rebase and merge" button is actually used.
    - **Avoid creating merge commits on any branch destined for a PR/rebase
      merge.** In particular, when combining multiple feature branches into
      a single tracking branch (e.g. for parallel sub-task work), do **not**
      use `git merge --no-ff`. Instead, either rebase each feature branch
      onto the tracking branch one at a time (resolving conflicts as part of
      the rebase, which keeps history linear), or — more robustly, since
      agent-authored sibling commits were never written to stack cleanly on
      top of each other — collapse the combined result into a single linear
      commit via `git merge --squash <branch>` (apply the full diff with no
      merge commit, then make one plain commit) before pushing/opening the
      PR.
    - Before telling a user a PR is ready to merge, verify it is actually
      rebase-mergeable: confirm `git log <base>..<branch>` contains **no**
      merge commits (no commits with more than one parent), in addition to
      checking `gh pr view <number> --json mergeable,mergeStateStatus`.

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
  files, and OS files.

As of [issue #4](https://github.com/rydevops/taskmanager/issues/4):

- The Node.js project has been scaffolded: `package.json` (with an `engines`
  requirement and `dev`/`build`/`test`/`lint`/`format` scripts),
  `tsconfig.json`, `vite.config.ts`, `index.html`, `src/`, `test/`, and
  `scripts/` have all been added. See the new **Tooling** section above for
  details on the build tool, linter, formatter, and test runner choices.
- A minimal placeholder module (`src/app.ts`/`src/main.ts`) and a matching
  unit test (`test/app.test.ts`) were added purely to prove out the
  toolchain end-to-end; they contain no real task-management logic yet.
- `npm run build`, `npm run lint`, `npm run typecheck`, `npm run
  format:check`, and `npm test` all pass. No PWA features (service worker,
  storage, import/export) have been implemented yet.

As of [issue #12](https://github.com/rydevops/taskmanager/issues/12):

- A GitHub Actions CI workflow was added at `.github/workflows/ci.yml`. It
  runs on every `push` and `pull_request`, and runs `npm ci` followed by
  `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` as
  separate steps, using the Node.js version from `.nvmrc`. See the updated
  **Tooling** section above for details.

As of [issue #8](https://github.com/rydevops/taskmanager/issues/8) (part of
[issue #5](https://github.com/rydevops/taskmanager/issues/5)):

- A typed task data model has been added (`src/task.ts`): the `Task`
  interface (`id`, `title`, `description`, `completed`, `createdAt`,
  `updatedAt`, all strictly typed, no `any`), plus `createTask` and
  `applyTaskUpdate` helper functions that generate ids/timestamps and
  validate that a task's title is non-empty.
- Local persistence has been implemented using `localStorage`
  (`src/storage.ts`): `loadTasks`/`saveTasks`/`clearTasks` serialize the full
  task list as a single JSON array under the `taskmanager.tasks` key.
  `loadTasks` defensively falls back to an empty array (rather than
  throwing) if the stored data is missing, not valid JSON, or doesn't look
  like an array of tasks, filtering out any malformed entries with a type
  guard.
- `src/taskStore.ts` adds a `TaskStore` class that holds the in-memory task
  list, keeps it synchronized with `localStorage` on every mutation, and
  exposes `getTasks` (most-recently-created first), `addTask`, `updateTask`,
  `toggleCompleted`, and `deleteTask`.
- `src/ui.ts` adds a framework-free DOM UI (`renderApp`): a form to add
  tasks (title + optional description) and a list where each task can have
  its title/description edited inline, be marked complete/incomplete via a
  checkbox, and be deleted via a button. The list re-renders after every
  mutation.
- The placeholder `src/app.ts` module and its test have been removed;
  `src/main.ts` now constructs a `TaskStore` and calls `renderApp` against
  the `#app` element.
- Unit tests were added under `test/` (`task.test.ts`, `storage.test.ts`,
  `taskStore.test.ts`, `ui.test.ts`) covering the task model, storage layer
  (including corrupt/invalid stored data), the `TaskStore` API, and basic
  DOM interactions (add, toggle, delete) — run via jsdom with
  `window.localStorage` used directly (no mocking needed since jsdom
  provides a real in-memory `localStorage`).
- `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` all
  pass. IndexedDB, export/import, the exit-prompt, and the version-check
  prompt are still not implemented (see Next Steps).

As of [issue #9](https://github.com/rydevops/taskmanager/issues/9) (part of
[issue #5](https://github.com/rydevops/taskmanager/issues/5)):

- Backup export/import has been implemented in `src/backup.ts`:
  `backupFileName` formats the local date as `TaskManager-<YYYY-MM-DD>.json`
  (zero-padded), `serializeBackup` pretty-prints a task list as JSON,
  `downloadBackup` triggers a browser download via a `Blob` +
  temporary `<a download>` element, `parseBackup`/`importBackup` validate an
  uploaded backup's raw JSON text and (only on success) wipe and restore the
  task list via the `TaskStore`, and `importBackupFile` wraps that around
  reading a `File`'s text content. The pure/data logic (filename, payload,
  parsing/validation) is kept separate from the DOM download/file-reading
  side-effects so it is directly unit-testable under jsdom.
- `storage.ts` now exports `isTask`/`isTaskArray` type guards (previously
  `isTask` was private) so `backup.ts` reuses the same `Task` shape
  validation rather than duplicating it; `isTaskArray` is strict/all-or-
  nothing (unlike `loadTasks`, which filters out bad entries), so an invalid
  import is rejected outright.
- `TaskStore` gained a `replaceAll(tasks)` method that wipes the in-memory
  list and persists the replacement — used by `importBackup` to restore a
  backup.
- `src/ui.ts`'s `renderApp` now renders an "Export"/"Import" control row
  above the add-task form: "Export" downloads the current task list as a
  backup; "Import" is a `.json` file picker that reads the selected file,
  validates/imports it, re-renders the task list on success, and shows an
  inline error message (`.backup-controls__error`, not a native `alert`) on
  invalid/corrupt files, leaving existing data untouched.
- Unit tests were added under `test/backup.test.ts` (filename
  formatting/zero-padding, payload serialization, import validation
  including rejecting invalid JSON/shape without wiping data, and the
  download side-effect with `URL.createObjectURL`/anchor-click stubbed) and
  extended `test/ui.test.ts` with backup-controls wiring tests (export
  click, successful import + re-render, failed import shows an error and
  preserves data).
- `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` all
  pass. The exit-prompt and version-check prompt are still not implemented
  (see Next Steps).

As of [issue #13](https://github.com/rydevops/taskmanager/issues/13) (part of
[issue #5](https://github.com/rydevops/taskmanager/issues/5)):

- A GitHub Actions workflow (`.github/workflows/deploy.yml`) builds the app
  and deploys the `build/` folder to GitHub Pages on every push to `main`
  (and via manual `workflow_dispatch`). See the new **Deployment** section
  above for details.
- `vite.config.ts` now sets `base: '/taskmanager/'` so built asset URLs
  resolve correctly when served from the GitHub Pages project site at
  <https://rydevops.github.io/taskmanager/>.
- **Note:** the repository's Settings → Pages "Source" must be set to
  **GitHub Actions** (a one-time, manual repo-settings change) before the
  workflow can successfully publish the site.

As of [issue #11](https://github.com/rydevops/taskmanager/issues/11) (part
of [issue #5](https://github.com/rydevops/taskmanager/issues/5)):

- PWA/service-worker support has been added via `vite-plugin-pwa`
  (`registerType: 'prompt'`), including a web app manifest and placeholder
  icons. See the new **PWA & Update Notifications** section above for full
  details.
- A version-check reload prompt has been implemented
  (`src/updatePrompt.ts`): on load/refresh, if a new service worker version
  is available, an in-page banner asks the user whether to reload; the page
  only reloads if the user accepts.
- `src/vite-env.d.ts` was added with a
  `/// <reference types="vite-plugin-pwa/client" />` directive so
  `tsc --noEmit` (strict mode) recognizes the `virtual:pwa-register` module
  used by `src/updatePrompt.ts`.
- `test/updatePrompt.test.ts` was added, mocking `virtual:pwa-register` to
  cover the banner UI and the reload/dismiss wiring.
- `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` all
  pass. Export/import and the exit-prompt are still not implemented (see
  Next Steps).

As of [issue #10](https://github.com/rydevops/taskmanager/issues/10) (part
of [issue #5](https://github.com/rydevops/taskmanager/issues/5)):

- The exit prompt has been implemented in `src/exitPrompt.ts`. **Design
  decision:** `beforeunload` does not let a page show a custom dialog or
  trigger a file download in response to user interaction — it can only
  show a generic, browser-controlled "leave site?" confirmation (via
  `event.preventDefault()`/`event.returnValue`), which cannot be wired up to
  actually export anything. Since AGENT.md requires that "the application
  should prompt the user to export a backup first" on exit, and a real
  custom prompt is not achievable, `initExitPrompt` instead **silently
  triggers a backup download automatically** on both `beforeunload` and
  `pagehide` (the latter fires more reliably on mobile/Safari), reusing the
  existing `downloadBackup` logic from `backup.ts`. This guarantees the
  user always leaves with an up-to-date backup on disk without needing to
  interact with anything, which is the only reliably actionable
  interpretation of that requirement within `beforeunload`'s restrictions.
  The export is skipped entirely if `TaskStore.getTasks()` returns an empty
  list, to avoid downloading a pointless empty backup file on every exit.
- `src/main.ts` now calls `initExitPrompt(store)` alongside
  `initUpdatePrompt()` on startup.
- `test/exitPrompt.test.ts` was added, covering: the `beforeunload`/
  `pagehide` listeners are registered on a given `EventTarget`, a backup is
  exported (via a mocked `downloadBackup`) when either event fires and
  tasks exist, and no export happens when the task list is empty (including
  after all tasks have been deleted).
- `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` all
  pass. This completes every item originally listed under "Next Steps" for
  [issue #5](https://github.com/rydevops/taskmanager/issues/5) except
  replacing the placeholder PWA icons with real branded artwork, which
  remains open pending design assets (see Next Steps).

As of [issue #20](https://github.com/rydevops/taskmanager/issues/20):

- Added **House Rule 5** (see **House Rules** above): no pull request may be
  auto-merged into `main`; merging into `main` is always a manual,
  maintainer-performed step. Related PRs may be auto-merged into a
  designated primary PR/branch tied to a primary tracking issue, but that
  primary PR must still be merged into `main` manually.
- No repository automation currently performs auto-merging (there is no
  auto-merge workflow, bot, or branch-protection auto-merge setting
  configured), so this change is documentation-only, establishing the rule
  for any future automation that might otherwise be added.

As a CI fix on [PR #21](https://github.com/rydevops/taskmanager/pull/21):

- The CI workflow's `Test` step (`npm test`) started failing on every test
  file with `TypeError: Cannot read properties of undefined (reading
  'bind')` while loading `undici`'s decompress interceptor. Root cause:
  `jsdom` (the Vitest test environment) now depends on `undici@^8.12.3`,
  which calls `createZstdDecompress.bind(...)` from `node:zlib` — an API
  only available on the Node versions `jsdom`'s own `engines` field
  requires (`^22.22.2 || ^24.15.0 || >=26.0.0`). CI pinned Node to the
  version in `.nvmrc`, which was `20`, so `createZstdDecompress` was
  `undefined` and `.bind` threw. Fixed by bumping `.nvmrc` and the
  `engines.node` field in `package.json` to `>=26` (see **Tooling** above),
  matching a Node version `jsdom`/`undici` actually support.

As part of [issue #23](https://github.com/rydevops/taskmanager/issues/23),
split across several parallel workstreams branched off the
`issue-23-modernize-task-manager` tracking branch (see **House Rules** above
re: no auto-merge to `main`):

**Styling/theme + due-date emphasis slice:**

- A modern global stylesheet (`src/style.css`) was added and wired up via
  `import './style.css'` in `src/main.ts`; see the new **Styling &
  Due-Date Emphasis** section above for full details.
- `src/ui/taskItem.ts` now adds a `task-item--due-soon`/`task-item--overdue`
  class to each task's `<li>` based on `getDueStatus` from the pre-existing
  `src/dueStatus.ts`, and those classes are styled to visually stand out
  (overdue more strongly than due-soon).

**Markdown rendering for title/description slice:**

- Added `src/markdown.ts`: a small, deliberately-limited, dependency-free
  Markdown-to-HTML converter (`renderMarkdown`). **Design decision:** rather
  than adding `marked`/`dompurify` (or similar) as dependencies, a
  purpose-built renderer was implemented because the supported syntax
  surface needed for short task titles/descriptions is small (headings,
  bold/italic, inline code, fenced code blocks, links, lists), and escaping
  all text up front (before substituting in any markdown-derived HTML)
  makes the output provably safe to assign via `innerHTML` without a
  separate sanitization pass — no raw HTML, `<script>` tags, or `on*`
  attributes can ever appear in the output, and link URLs are restricted to
  `http(s)`/`mailto` schemes. This keeps the dependency list unchanged.
- `src/ui/taskItem.ts` now renders each task's title and description as
  Markdown by default (`buildMarkdownField`, a reusable view/edit toggle):
  a rendered `<div>` (with `role="button"`, `tabindex="0"`, and an
  `aria-label` describing the field and how to edit it) is shown in place
  of a raw input/textarea. Clicking it, or activating it with Enter/Space
  while focused, swaps in a plain `<input>` (title) or `<textarea>`
  (description, preserving the existing multi-line editing support) showing
  the raw Markdown source; committing the edit (blur for both, or Enter for
  the single-line title field) calls `TaskStore.updateTask` and switches
  back to the rendered view. `src/ui/taskForm.ts` (the brand-new-task
  creation form) is unchanged — it still uses plain inputs while composing
  a new task.
- Unit tests were added: `test/markdown.test.ts` (renderer output for each
  supported construct, plus XSS-safety checks for raw `<img onerror>` and
  `<script>` input) and `test/taskItem.test.ts` (default view mode, click/
  keyboard activation switching to the editor with the raw source value,
  and committing an edit persisting via `TaskStore.updateTask` and
  re-rendering the view with the new content).

**Search and filter slice:**

- Search and filter has been implemented via a new `src/ui/searchFilter.ts`
  module and wiring into `src/ui.ts`/`src/ui/taskList.ts`/
  `src/ui/taskItem.ts`. See the new **Search and Filter** section above for
  full details, including how tree-aware visibility (parents of a matching
  sub-task stay visible) is computed.

**Settings page slice:**

- A dedicated **Settings page** has been added (`src/ui/settings.ts`,
  `buildSettingsControl`): a "Settings" button in `renderApp`'s header
  toggles a panel (a simple toggled `hidden` `<div>`, not a native
  `<dialog>`, for consistency with the in-page banner style used by
  `updatePrompt.ts` rather than native browser dialogs). The panel has its
  own "Close" button in addition to the toggle.
- The backup export/import controls previously rendered inline above the
  add-task form have been **moved into the Settings panel**. `src/ui.ts` no
  longer renders `buildBackupControls` directly; `settings.ts` imports and
  calls the existing `buildBackupControls` from `backupControls.ts`
  unchanged (same `.backup-controls__*` class names/structure), so no
  backup logic was duplicated.
- The Settings panel also adds a destructive **"Reset environment"**
  action that wipes the entire local "database" (everything under the
  `taskmanager.tasks` `localStorage` key): `TaskStore.resetAll()` clears
  the in-memory task list and calls `storage.ts`'s existing `clearTasks()`.
  Because this is irreversible, the UI requires two deliberate steps before
  anything is deleted, and never relies on a blocking native
  `window.confirm()`:
  1. A warning message states the action permanently deletes all tasks and
     cannot be undone; a "Reset environment…" button reveals the
     confirmation step (it does not delete anything by itself).
  2. A text input requires typing the exact phrase `DELETE`
     (`RESET_CONFIRMATION_PHRASE` in `settings.ts`) before the final
     "Permanently delete all tasks" button becomes enabled; only clicking
     that enabled button actually calls `resetAll()`.
  After a successful reset, the Settings panel closes and the host
  `renderApp` re-renders so the task list immediately reflects the
  now-empty state.
- `test/ui.test.ts`'s existing backup-controls tests were updated to open
  the Settings panel (click `.settings-control__toggle`) before querying
  `.backup-controls__*` elements, since those controls are no longer
  visible by default. A new `describe('renderApp settings panel', ...)`
  block covers: the panel being hidden by default and toggling open/closed
  via both the toggle and "Close" buttons; that clicking "Reset
  environment…" without completing the confirmation phrase does **not**
  delete any data; and that typing `DELETE` and clicking the confirm button
  clears tasks from both the `TaskStore` and `localStorage`, leaving the
  task list empty.
- `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` all
  pass.

As a follow-up fix on [issue #23](https://github.com/rydevops/taskmanager/issues/23)
(PR [#24](https://github.com/rydevops/taskmanager/pull/24)):

- The `issue-23-modernize-task-manager` tracking branch was originally built
  by `git merge --no-ff`-ing the 4 parallel feature branches in sequence,
  producing 4 merge commits with hand-resolved conflicts. `gh pr view`
  reported the PR as cleanly "Mergeable", but attempting to actually merge
  it failed with conflicts, because this repository only allows **"Rebase
  and merge"** (see new **House Rules** item above) — rebasing replays the
  branch's individual commits (including each feature branch's original,
  unresolved-against-each-other diffs) rather than reusing the merge
  commits' resolutions.
- Fixed by flattening the tracking branch: `git merge --squash` the full
  branch onto a fresh branch cut from `main`, producing one linear commit
  with an identical resulting tree (verified via an empty `git diff` against
  the prior merge-commit-based tip), then force-pushing it to replace
  `issue-23-modernize-task-manager`. `npm run lint`, `npm run typecheck`,
  `npm test`, and `npm run build` all still pass; the PR is now a single
  commit with `mergeable_state: clean` and merges via "Rebase and merge"
  with no conflicts.

As of [issue #35](https://github.com/rydevops/taskmanager/issues/35):

- The task list now defaults every task/sub-task to a **collapsed** view
  (title, completed checkbox, and an expand/collapse toggle only), with a
  per-task toggle to reveal/hide its full detail independently at every
  nesting level. See the new **Collapsed Task View** section above for the
  full implementation and the design decisions made for the open questions
  in the issue (no cross-reload persistence; shared-`Set` state threaded
  through `buildTaskList`/`buildTaskItem` so it survives the existing
  full-rebuild re-render pattern; in-place DOM toggling rather than a full
  re-render; and independence from the search/filter visibility logic).
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and
  `npm run format:check` all pass.

As a follow-up fix on [issue #34](https://github.com/rydevops/taskmanager/issues/34)
("Clarify sub-task form button label"):

- The "Add sub-task" toggle button in `src/ui/taskItem.ts`'s
  `buildSubtasksSection` only opens/closes the sub-task entry form and never
  changed its own text, so once the form was open it was ambiguous whether
  clicking the sub-task form's own submit button ("Add Sub-task", the
  `submitLabel` passed to `buildTaskForm`) would commit the in-progress
  sub-task or start composing yet another one.
- **Design decision:** fixed by changing only the sub-task form's
  `submitLabel` (passed from `buildSubtasksSection` to `buildTaskForm`) from
  `'Add Sub-task'` to `'Save Task'`, since that is the actual control the
  user clicks to commit the entry they are actively composing. The outer
  toggle button is left reading `'Add sub-task'` unconditionally — it only
  ever toggles the form's visibility (open or closed) and is never itself
  the commit action, so relabeling it based on open/closed state would not
  have resolved the ambiguity and risked implying the toggle itself saves
  data. The top-level "Add Task" form (`buildTaskForm` called without a
  `submitLabel`, used by `renderApp`/`buildTaskForm`'s own default) is
  unaffected — it still defaults to `'Add Task'`.
- `test/taskItem.test.ts` gained a `buildTaskItem sub-task form button
  label` suite covering: the toggle button still reads "Add sub-task" while
  the form is closed; the sub-task form's submit button reads "Save Task"
  once the form is opened (while the toggle button itself is unchanged);
  and that a top-level `buildTaskForm` call (no `parentId`/`submitLabel`)
  still defaults to "Add Task", proving the change is scoped to sub-tasks
  only.
- `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` all
  pass. `npm run format:check` reports pre-existing line-ending warnings
  across the whole repository on this Windows checkout (unrelated to this
  change — the same warnings appear on an unmodified checkout of this
  branch) and were not introduced or fixed by this change.

As of [issue #33](https://github.com/rydevops/taskmanager/issues/33):

- Tasks and sub-tasks can now have an ordered, append-only list of
  timestamped notes attached, separate from the single `description`
  field — see the new **Task Notes** section above for the full data
  model, persistence, UI, and design-decision details (notably: notes are
  append-only by design, with no edit/delete, to keep the feature simple
  per the issue).
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and
  `npm run format:check` all pass.

As a bug fix on [issue #39](https://github.com/rydevops/taskmanager/issues/39):

- The "new version available" reload banner wasn't reliably appearing when
  the app was reopened after a new version had been deployed. Root cause
  and fix are documented in the **PWA & Update Notifications** section
  above (under "Explicit update checks"): `initUpdatePrompt` previously
  never called `ServiceWorkerRegistration.update()`, so detection of a new
  version relied entirely on the browser's own internally-throttled
  automatic check (at most once every 24 hours), rather than happening on
  every app open as intended.
- `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` all
  pass.

As of [issue #41](https://github.com/rydevops/taskmanager/issues/41):

- A "Hide completed tasks" checkbox was added to the search/filter bar,
  checked by default, so completed tasks are hidden from the list until the
  user opts in (or explicitly selects the "Completed" status filter, which
  overrides the checkbox). See the updated **Search and Filter** section
  above for the full `FilterCriteria`/`DEFAULT_FILTER_CRITERIA` details.
- `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` all
  pass.

As of [issue #43](https://github.com/rydevops/taskmanager/issues/43):

- The automatic "download a backup on every exit" behavior (from
  [issue #10](https://github.com/rydevops/taskmanager/issues/10)) has been
  replaced with a conditional exit confirmation. **Context:** a user on a
  company-managed Chrome install reported that their task list disappeared
  after fully closing and reopening the browser (though it survived closing
  just the tab); investigation traced this to the `DefaultCookiesSetting`
  Chrome Enterprise policy being set to `4` ("session only, clear on
  browser close"), which clears the entire per-origin storage bucket —
  `localStorage`, IndexedDB, Cache Storage, and Service Worker
  registrations alike — on every full browser close. Since that is an
  IT-enforced policy outside the app's control (and switching storage
  mechanisms, e.g. to IndexedDB, would not help, as it's cleared by the
  same policy bucket), the user opted to keep manual export/import as the
  only true cross-restart backup mechanism, and asked instead for the
  disruptive automatic download on every exit to be removed, replaced with
  a prompt that only interrupts the user when they actually have
  unexported changes.
- See the reworked **Exit Prompt** section above for the full
  implementation: `TaskStore` now tracks a `dirty`/unsaved-changes flag,
  `src/exitPrompt.ts` only makes `beforeunload` cancelable (triggering the
  browser's native "leave site?" confirmation) when that flag is `true`,
  and the Settings panel's "Export" button clears it.
- `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` all
  pass.

## Next Steps (for the next agent)

The following have **not** been implemented yet and are good candidates for
follow-up issues/PRs:

- Replace the placeholder PWA icons in `public/icons/` with real branded
  icons once design assets are available.
- Add more unit tests and browser-based tests under `test/` as real
  functionality is implemented.
- Update this file and `README.md` as each of the above lands.
