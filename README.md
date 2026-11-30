# Task Manager

Task Manager is a Progressive Web Application (PWA) that helps you keep
track of things you're working on or need to do. It is hosted on
[GitHub Pages](https://pages.github.com/) and stores all of your data
locally in your browser — no server or account required.

## Planned Features

- **Local-first storage** — your tasks are saved directly in your browser.
- **Backup export** — export your data at any time as a
  `TaskManager-<YYYY-MM-DD>.json` file. You'll also be prompted to export a
  backup when you exit the application.
- **Backup import** — restore a previous backup by importing a
  `TaskManager-<YYYY-MM-DD>.json` file. Importing wipes current data and
  replaces it with the contents of the backup.
- **Update notifications** — whenever the app is opened or refreshed, it
  checks for a new version and asks if you'd like to reload to get it.

> **Status:** This project has just been initialized. The features above
> describe the application's intended behavior; implementation is in
> progress. See [AGENT.md](./AGENT.md) for the current status and planned
> next steps.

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

## Usage

Usage instructions will be added here as the application is built out.

## Contributing

This project follows a strict set of conventions for AI agents and
contributors — see [AGENT.md](./AGENT.md) for coding standards, folder
structure rules, and the branch/PR workflow used for every change.
