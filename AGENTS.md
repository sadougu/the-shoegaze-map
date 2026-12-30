# AGENTS.md

## Repository Overview

The Shoegaze Map is a static site served directly without a runtime bundler, transpiler, or build step.

- **Hand-written files** (linted and formatted):
  - `i18n.js`
  - `search.js`
  - `view.js`
  - `map.js`
  - `globe.js`
  - `app.js`
  - `index.html`
- **Generated data and static assets** (excluded from linting and formatting):
  - `songs.js`, `artists.js`, `world.js`, `relief.js`, `similar/**`
  - `assets/**`, `relief/**`

The six hand-written scripts are loaded as classic `<script>` tags in `index.html` and share explicit cross-file globals declared in `eslint.config.mjs`.

## Local Setup

Install dev-only tooling and activate the Husky pre-commit hook:

```bash
npm ci
```

(Use `npm install` if updating dependencies.)

## Verification Commands

Run all strict checks before committing or opening a pull request:

```bash
npm run check
```

Individual commands:

- `npm run lint` — Runs ESLint (`eslint --max-warnings=0 .`) across the six hand-written scripts and `eslint.config.mjs`.
- `npm run format:check` — Runs Prettier (`prettier --check .`) across hand-written scripts, `index.html`, and config files while skipping generated data and static assets.
- `npm run format` — Formats supported files in place with Prettier (`prettier --write .`).
- `npm run check` — Runs `npm run lint && npm run format:check` and exits non-zero on any violation.

## Pre-commit Hooks

Husky runs `lint-staged` on `git commit` via `.husky/pre-commit`, enforcing strict ESLint (`--max-warnings=0`) and Prettier (`--check`) validation on staged files. Do not bypass hooks or disable lint rules to make checks pass.
