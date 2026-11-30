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

## Planned Features

- **Backup export** — export your data at any time as a
  `TaskManager-<YYYY-MM-DD>.json` file. You'll also be prompted to export a
  backup when you exit the application.
- **Backup import** — restore a previous backup by importing a
  `TaskManager-<YYYY-MM-DD>.json` file. Importing wipes current data and
  replaces it with the contents of the backup.
- **Update notifications** — whenever the app is opened or refreshed, it
  checks for a new version and asks if you'd like to reload to get it.

> **Status:** Local task storage and a basic task list UI are implemented
> (add/edit/delete/complete), per
> [issue #8](https://github.com/rydevops/taskmanager/issues/8). Backup
> export/import and update notifications are not yet implemented. See
> [AGENT.md](./AGENT.md) for the current status and planned next steps.

## Project Structure

- `src/` — Node.js application source code used to build the PWA.
- `test/` — unit tests and browser-based tests.
- `scripts/` — small Node.js helper scripts used by `package.json` scripts.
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
task in the list below can be:

- **Marked complete/incomplete** via its checkbox.
- **Edited** by changing its title or description text and leaving the
  field (`change`/blur).
- **Deleted** via its "Delete" button.

All tasks are saved to the browser's `localStorage` after every change, so
they persist across page reloads (but are specific to that browser/device —
no export/import yet, see Planned Features above).

## Contributing

This project follows a strict set of conventions for AI agents and
contributors — see [AGENT.md](./AGENT.md) for coding standards, folder
structure rules, and the branch/PR workflow used for every change.
