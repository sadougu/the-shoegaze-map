'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const errors = [];

function checkFile(relPath, label) {
  const fullPath = path.join(ROOT, relPath);
  if (!fs.existsSync(fullPath)) {
    errors.push(`Missing ${label}: ${relPath}`);
    return false;
  }
  const stat = fs.statSync(fullPath);
  if (!stat.isFile() || stat.size === 0) {
    errors.push(`Empty or non-file ${label}: ${relPath}`);
    return false;
  }
  return true;
}

function loadGlobal(relPath, globalName) {
  const code = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  return vm.runInNewContext(`${code}\n${globalName};`, Object.create(null), {
    filename: relPath,
  });
}

// 1. Verify all local <script src="..."> references in index.html
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const scriptSrcRegex = /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi;
const localScripts = [];
for (const match of indexHtml.matchAll(scriptSrcRegex)) {
  const src = match[1].trim();
  if (/^(?:https?:)?\/\//i.test(src)) continue;
  localScripts.push(src);
}

if (localScripts.length === 0) {
  errors.push('No local <script src="..."> tags found in index.html');
} else {
  for (const src of localScripts) {
    checkFile(src, 'index.html script');
  }
}

// 2. Verify all SAMPLES song IDs in app.js exist in LIBRARY.songs
const LIBRARY = loadGlobal('songs.js', 'LIBRARY');
const songIds = new Set(LIBRARY.songs.map(s => s[0]));

const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const samplesMatch = appJs.match(/const\s+SAMPLES\s*=\s*(\[[^\]]*\])/);
let sampleIds = [];
if (!samplesMatch) {
  errors.push('Could not find const SAMPLES = [...] in app.js');
} else {
  sampleIds = vm.runInNewContext(samplesMatch[1], Object.create(null));
  if (!Array.isArray(sampleIds) || sampleIds.length === 0) {
    errors.push('SAMPLES in app.js must be a non-empty array');
  } else {
    for (const id of sampleIds) {
      if (!songIds.has(id)) {
        errors.push(`SAMPLES song ID not found in songs.js: ${id}`);
      }
    }
  }
}

// 3. Verify all similarity shards referenced by LIBRARY.shards exist under similar/
const shardCount = LIBRARY.shards;
if (!Number.isInteger(shardCount) || shardCount <= 0) {
  errors.push(`Invalid LIBRARY.shards value in songs.js: ${shardCount}`);
} else {
  for (let k = 0; k < shardCount; k++) {
    const relPath = `similar/${String(k).padStart(3, '0')}.js`;
    checkFile(relPath, 'similarity shard');
  }
}

// 4. Verify all relief/*.webp terrain tiles declared in relief.js (plus base 0.webp)
const RELIEF = loadGlobal('relief.js', 'RELIEF');
const reliefTiles = ['relief/0.webp'];
if (!RELIEF || !Array.isArray(RELIEF.tiles)) {
  errors.push('Invalid RELIEF.tiles structure in relief.js');
} else {
  RELIEF.tiles.forEach((levelTiles, idx) => {
    const level = idx + 1;
    for (const id of levelTiles) {
      reliefTiles.push(`relief/${level}-${id}.webp`);
    }
  });
  for (const relPath of reliefTiles) {
    checkFile(relPath, 'relief tile');
  }
}

if (errors.length > 0) {
  console.error(`Asset integrity check failed with ${errors.length} error(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `Asset integrity check passed: ${localScripts.length} scripts, ` +
    `${sampleIds.length} sample songs, ${shardCount} similarity shards, ` +
    `${reliefTiles.length} relief tiles.`,
);
