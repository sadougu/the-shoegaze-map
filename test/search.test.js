'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const { createSearch, createArtistSearch, fold } = require('../search.js');

const ROOT = path.resolve(__dirname, '..');

function loadGlobal(filename, globalName) {
  const code = fs.readFileSync(path.join(ROOT, filename), 'utf8');
  return vm.runInNewContext(`${code}\n${globalName};`, Object.create(null), {
    filename,
  });
}

const LIBRARY = loadGlobal('songs.js', 'LIBRARY');
const ATLAS = loadGlobal('artists.js', 'ATLAS');

const searchSongs = createSearch(LIBRARY.songs, LIBRARY.credits);
const searchArtists = createArtistSearch(ATLAS.artists);

test('fold normalizes case, accents, fullwidth, punctuation, and katakana', () => {
  assert.equal(fold('My Bloody Valentine!'), 'mybloodyvalentine');
  assert.equal(fold('  Café   Tacvba  '), 'cafetacvba');
  assert.equal(fold('Ｓｌｏｗｄｉｖｅ'), 'slowdive');
  assert.equal(fold('シューゲイザー'), 'しゅーげいざー');
  assert.equal(fold('---'), '---');
  assert.equal(fold('   '), '');
});

test('createArtistSearch returns empty array for blank queries', () => {
  assert.deepEqual(searchArtists(''), []);
  assert.deepEqual(searchArtists('   '), []);
});

test('createArtistSearch finds exact artists and marks them as likely', () => {
  for (const name of ['Slowdive', 'my bloody valentine', '羊文学']) {
    const results = searchArtists(name);
    assert.ok(results.length > 0, `expected results for ${name}`);
    const top = ATLAS.artists[results[0].artist];
    assert.equal(fold(top.name), fold(name));
    assert.equal(results[0].likely, true);
  }
});

test('createArtistSearch matches alternate keys and respects limit', () => {
  const results = searchArtists('Yuragi', 2);
  assert.ok(results.length >= 1 && results.length <= 2);
  const matchedNames = results.map(r => ATLAS.artists[r.artist].name);
  assert.ok(matchedNames.includes('揺らぎ'));
});

test('createSearch returns empty array for blank queries', () => {
  assert.deepEqual(searchSongs(''), []);
  assert.deepEqual(searchSongs('   '), []);
});

test('createSearch finds songs by title and by artist + title', () => {
  const byTitle = searchSongs('Alison', 10);
  assert.ok(byTitle.length > 0 && byTitle.length <= 10);
  assert.ok(
    byTitle.some(idx => fold(LIBRARY.songs[idx][1]) === 'alison'),
    'expected an exact title match for Alison',
  );

  const byArtistAndTitle = searchSongs('Slowdive Alison', 5);
  assert.ok(byArtistAndTitle.length > 0);
  const topSong = LIBRARY.songs[byArtistAndTitle[0]];
  assert.equal(fold(topSong[1]), 'alison');
  const artistIndices = LIBRARY.credits[topSong[2]][0];
  assert.ok(
    artistIndices.some(i => fold(ATLAS.artists[i].name) === 'slowdive'),
    'expected top result for "Slowdive Alison" to be by Slowdive',
  );
});

test('createSearch falls back to bigram fuzzy matching on minor typos', () => {
  const results = searchSongs('When the Sun Htis', 10);
  assert.ok(results.length > 0, 'expected fuzzy matches for minor typo');
  assert.ok(
    results.some(idx => fold(LIBRARY.songs[idx][1]).includes('whenthesunhits')),
    'expected "When the Sun Hits" in fuzzy results',
  );
});
