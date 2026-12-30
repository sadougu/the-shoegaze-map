# Agent & Contributor Guide

This repository holds the built static site for **The Shoegaze Map** (no bundler or build step). Verification uses built-in Node.js commands with zero external npm dependencies.

## Local CI Verification

Requires Node.js 22+ (no `npm install` needed).

Run all CI checks together:

```bash
npm run ci
```

This executes the exact checks run by `.github/workflows/ci.yml`:

1. **JavaScript syntax check** (`app.js`, `globe.js`, `i18n.js`, `map.js`, `search.js`, `view.js`):
   ```bash
   npm run check:syntax
   ```
2. **Unit tests** (`search.js` against `songs.js` / `artists.js`, and `i18n.js` key parity across `zh`, `en`, `ja`):
   ```bash
   npm test
   ```
3. **Static asset integrity check** (local scripts in `index.html`, `SAMPLES` IDs in `app.js`, 128 `similar/*.js` shards, and 56 `relief/*.webp` tiles):
   ```bash
   npm run check:assets
   ```

## Guardrails

- Do not introduce a bundler, build step, or external npm dependencies.
- Keep `index.html`, site scripts, and generated data files compatible with static GitHub Pages hosting.
