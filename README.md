# Task Manager

Task Manager is a Progressive Web Application (PWA) that helps you keep
track of things you're working on or need to do. It is hosted on
[GitHub Pages](https://pages.github.com/) at
**<https://rydevops.github.io/taskmanager/>** and stores all of your data
locally in your browser — no server or account required.

## Features

- **Local-first storage** — your tasks are saved directly in your browser
  using `localStorage`; nothing is sent to a server.
- **Basic task management** — add a task (title + optional description),
  edit its title/description inline, mark it complete/incomplete, and
  delete it.
- **Markdown titles/descriptions** — task titles and descriptions support a
  small set of Markdown syntax (headings, bold/italic, inline code, fenced
  code blocks, links, and lists). Each task defaults to a rendered
  (read-only) view; clicking (or pressing Enter/Space on) the rendered text
  switches it to a plain-text editor showing the raw Markdown source, and
  committing the edit (blur, or Enter for the title) switches back to the
  rendered view and saves the change.
- **Backup export** — open "Settings" and click "Export" at any time to
  download your current data as a `TaskManager-<YYYY-MM-DD>.json` file.
- **Backup import** — open "Settings", click "Import", and pick a
  previously exported `TaskManager-<YYYY-MM-DD>.json` file to restore it;
  importing **wipes** current data and replaces it with the contents of the
  backup. Invalid or corrupt files are rejected (with an on-screen error)
  and existing data is left untouched.
- **Settings page** — a "Settings" button opens a panel containing the
  backup export/import controls plus a destructive "Reset environment"
  action that permanently deletes all stored tasks (see below).
- **Installable PWA with update notifications** — the app registers a
  service worker (via `vite-plugin-pwa`) and can be installed to your
  device/desktop. Whenever a new version is deployed, the next time you
  load or refresh the app a small banner asks whether you'd like to reload
  to get the update — nothing is ever applied silently.
- **Exit confirmation for unsaved changes** — if you have task changes that
  haven't been exported yet, closing the tab or navigating away shows the
  browser's native "leave site?" confirmation so you get a chance to cancel
  and export first; if your most recent action was already an export (or
  nothing has changed), you can leave without any interruption. See
  [AGENT.md](./AGENT.md#exit-prompt) for the full design history.
- **Modern styling & due-date emphasis** — the app ships with a cohesive
  light/dark theme (`src/style.css`), and tasks due within 3 days are
  highlighted with a warm accent, with overdue (incomplete) tasks
  highlighted even more strongly — see
  [AGENT.md](./AGENT.md#styling--due-date-emphasis) for details.
- **Collapsed-by-default task list** — every task and sub-task renders
  collapsed by default (title, completed checkbox, and an expand/collapse
  toggle only), so the list stays easy to scan; click the toggle (▸/▾) on
  any task to reveal its full detail (description, dates, references,
  priority, delete button, and sub-tasks) or hide it again. Each task's
  expand/collapse state is independent and works at every nesting level —
  see [AGENT.md](./AGENT.md#collapsed-task-view) for details.
- **Search and filter** — a search/filter bar above the task list lets you
  search by title/description text (live, as you type) and filter by
  priority, status (active/completed), and due-date urgency (overdue, due
  soon, upcoming, no due date). A parent task stays visible if any of its
  sub-tasks match, so you can always find a matching sub-task; "Clear
  filters" resets the bar and restores the full list.
- **Hide completed tasks by default** — the search/filter bar includes a
  "Hide completed tasks" checkbox, checked by default, so completed tasks
  stay out of the way until you want to see them. Unchecking it (or
  explicitly picking the "Completed" status filter) shows them again;
  "Clear filters" re-checks it along with resetting the other filters.
- **Responsive mobile/desktop layout** — the app renders as a header (title
  + Settings) with the add-task form, search/filter bar, and task list each
  shown as clearly separated cards. On narrow/mobile screens these stack
  into a single simple column; on wider desktop screens (900px and up) the
  add-task form and search/filter bar move into a sticky sidebar alongside
  the scrolling task list — see
  [AGENT.md](./AGENT.md#responsive-app-shell-mobiledesktop-layout) for
  details.
- **Task notes** — any task or sub-task can have an ordered, timestamped
  list of free-form notes attached (distinct from its single description
  field) — a running log you can add to over time (e.g. "called the
  vendor, waiting on a quote"). Notes are append-only: once added, a note
  cannot be edited or deleted, by design — see
  [AGENT.md](./AGENT.md#task-notes) for details.

> **Status:** Local task storage, a basic task list UI
> (add/edit/delete/complete, per
> [issue #8](https://github.com/rydevops/taskmanager/issues/8)), backup
> export/import (per
> [issue #9](https://github.com/rydevops/taskmanager/issues/9)),
> PWA/service worker support with an update-notification prompt (per
> [issue #11](https://github.com/rydevops/taskmanager/issues/11)), and an
> exit confirmation for unsaved changes (per
> [issue #10](https://github.com/rydevops/taskmanager/issues/10) and
> [issue #43](https://github.com/rydevops/taskmanager/issues/43)), and a
> modern visual style with due-date emphasis, and a dedicated Settings page
> hosting backup export/import plus a destructive "Reset environment"
> action (all part of
> [issue #23](https://github.com/rydevops/taskmanager/issues/23)), and a
> responsive header/sidebar layout that adapts between mobile and desktop
> screen sizes (per
> [issue #29](https://github.com/rydevops/taskmanager/issues/29)), and
> per-task notes (per
> [issue #33](https://github.com/rydevops/taskmanager/issues/33)) are all
> implemented. See [AGENT.md](./AGENT.md) for the current status and
> planned next steps.

## Project Structure

- `src/` — Node.js application source code used to build the PWA.
- `test/` — unit tests and browser-based tests.
- `scripts/` — small Node.js helper scripts used by `package.json` scripts.
- `public/` — static assets copied as-is into the build (currently the PWA
  manifest icons).
- `build/` — the deployable application, served via GitHub Pages.

See [AGENT.md](./AGENT.md) for full details on the folder structure and
project conventions.

## Development

This project is built with [Vite](https://vite.dev/) and TypeScript.
Requires Node.js `>=20` (see `.nvmrc`).

```sh
npm install        # install dependencies
npm run dev        # start the local dev server
npm run build      # type-checked production build, output copied to build/
npm test           # run unit tests once
npm run test:watch # run unit tests in watch mode
npm run lint       # lint with ESLint
npm run format     # format with Prettier
npm run typecheck  # type-check without emitting output
```

See [AGENT.md](./AGENT.md) for the full list of tooling choices.

## Deployment

The app is automatically built and deployed to GitHub Pages at
<https://rydevops.github.io/taskmanager/> whenever changes are pushed to
`main`, via the `.github/workflows/deploy.yml` GitHub Actions workflow
(`npm ci` → `npm run build` → publish `build/` using
`actions/upload-pages-artifact` + `actions/deploy-pages`). See
[AGENT.md](./AGENT.md#deployment) for full details.

## Usage

Run `npm run dev` and open the printed local URL in your browser. Use the
form at the top to add a task (title required, description optional). Each
task in the list starts out **collapsed**, showing only its title, a
completed checkbox, and an expand/collapse toggle (▸). Click the toggle (or
press Enter/Space while it's focused) to expand a task and reveal its full
detail, where it can be:

- **Marked complete/incomplete** via its checkbox.
- **Edited** by clicking its rendered title/description (or pressing
  Enter/Space when focused) to reveal a plain-text editor with the raw
  Markdown source, typing the change, then leaving the field (blur, or
  Enter for the title) to save it and switch back to the rendered view.
- **Deleted** via its "Delete" button.

Click the toggle again (now ▾) to collapse the task back down. Each task
and sub-task's expand/collapse state is independent of every other task's,
and sub-tasks (once revealed by expanding their parent) default to
collapsed themselves until explicitly expanded too. Expand/collapse state
is purely visual and resets to fully collapsed on every page load/refresh
— see [AGENT.md](./AGENT.md#collapsed-task-view) for why.

All tasks are saved to the browser's `localStorage` after every change, so
they persist across page reloads (but are specific to that browser/device).

Use the backup controls in the **Settings** panel (click the "Settings"
button near the top of the page) to move data between browsers/devices:

- **Export** — click "Export" to immediately download a
  `TaskManager-<YYYY-MM-DD>.json` file containing all current tasks.
- **Import** — click "Import" and choose a `.json` backup file. If the file
  is valid, your current tasks are replaced with its contents and the list
  re-renders. If the file is missing, corrupt, or not a valid backup, an
  error message is shown and your existing data is left untouched.

You don't need to manually export before every single visit — tasks are
saved to `localStorage` automatically as you work. If you do have changes
that haven't been exported yet when you close the tab, refresh, or navigate
away, the browser shows its native "leave site? changes may not be saved"
confirmation so you have a chance to cancel and export first; if your most
recent action was already an export, you leave without any interruption.

### Search and filter

Use the search/filter bar between the add-task form and the task list to
narrow down what's shown:

- **Search** — type in the text box to match tasks whose title or
  description contains your search term (case-insensitive, substring
  match); results update as you type.
- **Priority / Status / Due date** — use the dropdowns to filter to a
  specific priority, active-only or completed-only tasks, or a due-date
  urgency bucket (overdue, due soon, upcoming, or no due date).
- All active criteria must match simultaneously (e.g. a priority filter and
  a search term combine).
- Sub-tasks are filtered the same way, and a parent task is kept visible
  whenever one of its (possibly nested) sub-tasks matches, so filtering
  never hides a matching sub-task inside a collapsed-looking parent.
  Collapse/expand state is independent of search/filter: a matching task
  still renders collapsed by default even while a filter is active — click
  its toggle to see why it matched.
- **Clear filters** resets the bar and restores the full, unfiltered list.
- If no task matches the current search/filters, a "No tasks match your
  search/filters" message is shown in place of the list.

### Task notes

Each task (and each sub-task) has its own notes log, separate from its
description field. Scroll to the "Add a note…" box below a task's
references to use it:

- Type free-form text and click "Add note" (or submit the form) to append
  it to the task's notes list; each note is shown with the date/time it was
  added, oldest first.
- Notes are **append-only** — there is no way to edit or delete a note once
  added. This is a deliberate design choice (see
  [AGENT.md](./AGENT.md#task-notes)) so notes stay a reliable, immutable
  running log rather than another editable field.
- Notes are stored with the rest of the task data, so they persist across
  reloads and survive export/import backups just like everything else.

### Resetting your environment

The Settings panel also has a **"Reset environment"** action that
permanently deletes every task stored on this device — it is the
equivalent of wiping the entire local "database". Because this is
irreversible, it requires two deliberate steps before anything is deleted:

1. Click "Reset environment…" to reveal the confirmation step and a clear
   warning that the action cannot be undone.
2. Type `DELETE` into the confirmation field to enable the "Permanently
   delete all tasks" button, then click it.

Only after typing the exact confirmation phrase and clicking the button are
all tasks removed from both the in-memory task list and `localStorage`; the
task list immediately reflects the now-empty state and the Settings panel
closes. Export a backup first if you might want this data again later.

### PWA & update notifications

The app is built as an installable Progressive Web App using
[`vite-plugin-pwa`](https://vite-pwa-org.netlify.app/): a service worker is
registered on load, and the web app manifest (name, icons, theme color)
lets browsers offer an "Install" option. The placeholder icons shipped in
`public/icons/` are simple solid-color squares — swap them for real branded
artwork whenever design assets are available.

Updates are never applied silently: the service worker is registered with
`registerType: 'prompt'`, so when a newly-deployed version is detected (on
load or refresh), a small banner appears asking whether you'd like to
reload to get it. Choosing "Reload" activates the new version and reloads
the page; choosing "Dismiss" keeps you on the current version until your
next full reload.

### Markdown rendering

Task titles and descriptions accept Markdown. The conversion to HTML is done
by a small, purpose-built renderer in `src/markdown.ts` (no external
dependency): it supports `#`-`######` headings, `**bold**`/`__bold__`,
`*italic*`/`_italic_`, `` `inline code` ``, fenced ``` code blocks ```,
`[label](url)` links (restricted to `http(s)`/`mailto` URLs), and
bulleted/numbered lists. All other text is HTML-escaped, so pasting raw HTML
or script tags into a title/description is always rendered as inert text,
never executed.

## Contributing

This project follows a strict set of conventions for AI agents and
contributors — see [AGENT.md](./AGENT.md) for coding standards, folder
structure rules, and the branch/PR workflow used for every change.
