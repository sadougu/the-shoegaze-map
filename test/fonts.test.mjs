import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
const viewJs = fs.readFileSync(path.join(rootDir, 'view.js'), 'utf8');

const FONT_HREF =
  'https://fonts.googleapis.com/css2?family=Gelasio:ital,wght@0,400;0,600;1,400&family=Hanken+Grotesk:wght@400;600;700&display=swap';

test('index.html includes preconnect hints for Google Fonts before the stylesheet', () => {
  const preconnectApi = /<link\s+rel="preconnect"\s+href="https:\/\/fonts\.googleapis\.com"\s*\/?>/;
  const preconnectStatic =
    /<link\s+rel="preconnect"\s+href="https:\/\/fonts\.gstatic\.com"\s+crossorigin(?:="[^"]*")?\s*\/?>/;

  const apiMatch = indexHtml.match(preconnectApi);
  const staticMatch = indexHtml.match(preconnectStatic);
  const stylesheetIdx = indexHtml.indexOf(`href="${FONT_HREF}"`);

  assert.ok(apiMatch, 'Missing <link rel="preconnect" href="https://fonts.googleapis.com">');
  assert.ok(
    staticMatch,
    'Missing <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
  );
  assert.ok(stylesheetIdx !== -1, 'Missing Google Fonts stylesheet link');
  assert.ok(
    apiMatch.index < stylesheetIdx && staticMatch.index < stylesheetIdx,
    'Preconnect hints must appear before the Google Fonts stylesheet link',
  );
});

test('index.html loads Google Fonts stylesheet asynchronously with noscript fallback', () => {
  const htmlWithoutNoscript = indexHtml.replace(/<noscript>[\s\S]*?<\/noscript>/gi, '');
  const fontLinks = [
    ...htmlWithoutNoscript.matchAll(
      /<link\b[^>]*href="https:\/\/fonts\.googleapis\.com\/css2[^"]*"[^>]*>/gi,
    ),
  ];

  assert.equal(fontLinks.length, 1, 'Expected exactly one non-noscript Google Fonts <link>');
  const linkTag = fontLinks[0][0];

  assert.match(linkTag, /\brel="stylesheet"/i, 'Google Fonts link must have rel="stylesheet"');
  assert.match(
    linkTag,
    /\bmedia="print"/i,
    'Google Fonts link must use media="print" to avoid render-blocking',
  );
  assert.match(
    linkTag,
    /\bonload="this\.media='all'"/i,
    'Google Fonts link must switch media to all on load',
  );

  const noscriptPattern = new RegExp(
    `<noscript>\\s*<link\\s+rel="stylesheet"\\s+href="${FONT_HREF.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"\\s*\\/?>\\s*<\\/noscript>`,
  );
  assert.match(indexHtml, noscriptPattern, 'Missing <noscript> fallback for Google Fonts');
});

test('index.html preserves Gelasio fallback in Georgia,Gelasio serif stacks', () => {
  assert.ok(
    indexHtml.includes('family=Gelasio'),
    'Gelasio should remain in the non-blocking Google Fonts stylesheet',
  );
  assert.match(indexHtml, /--serif:Georgia,Gelasio,/);
  assert.match(indexHtml, /:lang\(ja\)\{[^}]*--serif:Georgia,Gelasio,/);
});

test('view.js guards font-ready and loadingdone canvas redraws on visible canvases', () => {
  assert.doesNotMatch(
    viewJs,
    /document\.fonts\?\.ready\.then\(v\.redraw\)/,
    'view.js must not unconditionally call v.redraw on document.fonts.ready',
  );
  assert.match(viewJs, /if\s*\(\s*v\.W\s*&&\s*v\.H\s*\)\s*v\.redraw\(\)/);
  assert.match(viewJs, /document\.fonts\?\.ready\.then\(/);
  assert.match(viewJs, /document\.fonts\?\.addEventListener\?\.\(\s*['"]loadingdone['"]/);
});
