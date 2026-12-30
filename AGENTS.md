# Agent & Contributor Guide

This repository hosts the built static site for **The Shoegaze Map** (`https://sadougu.github.io/the-shoegaze-map/`).

## Repository Layout Rules

- Keep all static site files (`index.html`, the 10 root `*.js` files, `assets/`, `relief/`, `similar/`, and `.nojekyll`) at the repository root. External data generators (`build_web.py` and `build_world.py`) write directly to the repository root, and runtime scripts load `relief/` and `similar/` via relative paths.
- Deployment to GitHub Pages is handled by `.github/workflows/pages.yml`, which runs verification checks and stages only the allowlisted site files into `_site/`. Repository metadata and tooling (`README.md`, `AGENTS.md`, `.github/`, etc.) are excluded from the published artifact.
- Do not commit `_site/` or `checksums.sha256` to the repository.

## Local Verification Commands

Run these commands from the repository root before opening a pull request. They match the `verify` job in `.github/workflows/pages.yml`:

### 1. Check root JavaScript syntax

```bash
set -euo pipefail
shopt -s nullglob
js_files=(*.js)
if [ "${#js_files[@]}" -eq 0 ]; then
  echo "No root JavaScript files found" >&2
  exit 1
fi
for f in "${js_files[@]}"; do
  node --check "$f"
done
echo "Syntax check passed for ${#js_files[@]} root JavaScript files"
```

### 2. Validate `index.html` script references

```bash
node <<'EOF'
const fs = require("fs");
const html = fs.readFileSync("index.html", "utf8");
const srcs = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(m => m[1]);
if (srcs.length === 0) {
  throw new Error("No <script src=...> tags found in index.html");
}
for (const src of srcs) {
  if (/^https?:\/\//i.test(src)) continue;
  if (!fs.existsSync(src)) {
    throw new Error(`Missing script referenced by index.html: ${src}`);
  }
}
console.log(`Verified ${srcs.length} script references in index.html`);
EOF
```

### 3. Verify `relief/` tiles (56), `similar/` shards (128), and static assets

```bash
node <<'EOF'
const fs = require("fs");
const path = require("path");
const vm = require("vm");

for (const asset of ["assets/sky.webp", "assets/water.webp"]) {
  if (!fs.existsSync(asset)) {
    throw new Error(`Missing required asset: ${asset}`);
  }
}

const reliefCode = fs.readFileSync("relief.js", "utf8");
const relief = vm.runInNewContext(`${reliefCode}\nRELIEF;`);
const expectedRelief = [
  "0.webp",
  ...relief.tiles.flatMap((list, idx) => list.map(id => `${idx + 1}-${id}.webp`)),
];
if (expectedRelief.length !== 56) {
  throw new Error(`Expected 56 relief tiles in relief.js, found ${expectedRelief.length}`);
}
for (const file of expectedRelief) {
  const fullPath = path.join("relief", file);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing relief tile: ${fullPath}`);
  }
}
const actualRelief = fs.readdirSync("relief").filter(f => f.endsWith(".webp"));
if (actualRelief.length !== 56) {
  throw new Error(`Expected 56 .webp files in relief/, found ${actualRelief.length}`);
}

for (let i = 0; i < 128; i++) {
  const shard = path.join("similar", `${String(i).padStart(3, "0")}.js`);
  if (!fs.existsSync(shard)) {
    throw new Error(`Missing similar shard: ${shard}`);
  }
}
const actualShards = fs.readdirSync("similar").filter(f => f.endsWith(".js"));
if (actualShards.length !== 128) {
  throw new Error(`Expected 128 .js files in similar/, found ${actualShards.length}`);
}

console.log("Verified 56 relief tiles, 128 similar shards, and required assets");
EOF
```

## Local Allowlisted Staging & Checksum Verification

To test the exact staging and SHA-256 manifest steps from the `deploy` job locally:

```bash
set -euo pipefail
rm -rf _site checksums.sha256
mkdir -p _site
cp \
  index.html \
  app.js \
  artists.js \
  globe.js \
  i18n.js \
  map.js \
  relief.js \
  search.js \
  songs.js \
  view.js \
  world.js \
  .nojekyll \
  _site/
cp -R assets relief similar _site/

(
  cd _site
  find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sed 's|  \./|  |'
) > checksums.sha256

(cd _site && sha256sum -c ../checksums.sha256 --quiet)
echo "Staged $(wc -l < checksums.sha256) files into _site/ and verified checksums.sha256"
```

Clean up temporary staging files before committing:

```bash
rm -rf _site checksums.sha256
```

## GitHub Pages Repository Setting

For `.github/workflows/pages.yml` to publish to GitHub Pages, the repository's GitHub Pages source must be configured to **GitHub Actions** (`build_type: "workflow"`):

- **GitHub UI**: Settings → Pages → Build and deployment → Source → **GitHub Actions**
- **GitHub CLI**:
  ```bash
  gh api -X PUT repos/sadougu/the-shoegaze-map/pages -f build_type=workflow
  ```
