const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const I18N = require('./i18n.js');
const { createSearch, createArtistSearch, createAlbumSearch, createPlaceSearch, fold } = require('./search.js');

const ctx = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'songs.js'), 'utf8') + '; this.LIBRARY = LIBRARY;', ctx);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'artists.js'), 'utf8') + '; this.ATLAS = ATLAS;', ctx);

const { songs, credits, releases } = ctx.LIBRARY;
const { artists, places } = ctx.ATLAS;

const searchSongs = createSearch(songs, credits);
const searchArtists = createArtistSearch(artists, I18N.tagTerms);
const searchAlbums = createAlbumSearch(releases, artists);
const searchPlaces = createPlaceSearch(places, artists);

test('typo-tolerant artist search finds intended band via bigram fallback', () => {
  const hits = searchArtists('slowdve');
  assert.ok(hits.length > 0, 'expected fuzzy artist hits for "slowdve"');
  assert.equal(artists[hits[0].artist].name, 'Slowdive');
  assert.equal(hits[0].likely, true, 'high-confidence typo should mark likely=true');

  const mbv = searchArtists('my blody valentine');
  assert.ok(mbv.some(h => artists[h.artist].name.toLowerCase() === 'my bloody valentine'));

  const cocteau = searchArtists('cocteu twins');
  assert.ok(cocteau.some(h => artists[h.artist].name === 'Cocteau Twins'));
});

test('artist search defaults to a cap of 6 artists', () => {
  const broad = searchArtists('shoegaze');
  assert.equal(broad.length, 6);

  const prefix = searchArtists('the');
  assert.equal(prefix.length, 6);
});

test('multilingual subgenre tags match across English, Chinese, and Japanese', () => {
  const en = searchArtists('blackgaze');
  const zh = searchArtists('黑金自赏');
  const ja = searchArtists('ブラックゲイズ');

  assert.ok(en.length > 0, 'expected matches for "blackgaze"');
  assert.ok(zh.length > 0, 'expected matches for "黑金自赏"');
  assert.ok(ja.length > 0, 'expected matches for "ブラックゲイズ"');

  for (const list of [en, zh, ja]) {
    assert.ok(list.every(h => artists[h.artist].tags.includes('黑金自赏')), 'all returned artists should carry the blackgaze tag');
  }
  assert.deepEqual(en.map(h => h.artist), zh.map(h => h.artist));
  assert.deepEqual(en.map(h => h.artist), ja.map(h => h.artist));
});

test('artist search matches formed year on exact 4-digit year queries', () => {
  const hits = searchArtists('1991');
  assert.ok(hits.length > 0, 'expected artists formed in 1991');
  assert.ok(hits.some(h => artists[h.artist].formed === 1991));
});

test('album search matches titles, fuzzy titles, artist+album, and release years', () => {
  const exact = searchAlbums('Souvlaki');
  assert.ok(exact.length > 0);
  assert.equal(releases[exact[0].release][0], 'Souvlaki');
  assert.equal(artists[exact[0].artist].name, 'Slowdive');

  const fuzzy = searchAlbums('souvlki');
  assert.ok(fuzzy.length > 0);
  assert.equal(releases[fuzzy[0].release][0], 'Souvlaki');

  const byArtistTypo = searchAlbums('slowdve');
  assert.ok(byArtistTypo.length > 0);
  assert.ok(byArtistTypo.some(h => artists[h.artist].name === 'Slowdive'));

  const byYear = searchAlbums('1991');
  assert.ok(byYear.length > 0 && byYear.length <= 4);
  assert.ok(byYear.some(h => releases[h.release][1] === 1991 && !releases[h.release][0].includes('1991')));
});

test('place search matches localized city names in zh, en, ja and supports fuzzy typos', () => {
  for (const q of ['Reading', '雷丁', 'レディング']) {
    const hits = searchPlaces(q);
    assert.ok(hits.length > 0, `expected Reading match for "${q}"`);
    assert.equal(places[hits[0]].name[1], 'Reading');
  }

  for (const q of ['Tokyo', '东京', '東京']) {
    const hits = searchPlaces(q);
    assert.ok(hits.length > 0, `expected Tokyo match for "${q}"`);
    assert.equal(places[hits[0]].name[1], 'Tokyo');
  }

  const fuzzyCity = searchPlaces('tokoy');
  assert.ok(fuzzyCity.length > 0);
  assert.equal(places[fuzzyCity[0]].name[1], 'Tokyo');
});

test('CJK and short (1-2 char) queries skip bigram fuzzy fallback', () => {
  // Nonsense 3-char CJK query should not produce noisy fuzzy matches
  assert.deepEqual(searchArtists('不存在乐队'), []);
  assert.deepEqual(searchAlbums('不存在唱片'), []);
  assert.deepEqual(searchPlaces('不存在城市'), []);
  assert.deepEqual(searchSongs('不存在歌曲'), []);

  // 2-char typo that is not a prefix/exact match should not trigger bigram fallback
  assert.deepEqual(searchArtists('zx'), []);
  assert.deepEqual(searchPlaces('zx'), []);
});

test('existing song search behavior remains intact', () => {
  const alison = searchSongs('Alison');
  assert.ok(alison.length > 0);
  assert.equal(fold(songs[alison[0]][1]), 'alison');

  const split = searchSongs('slowdive alison');
  assert.ok(split.length > 0);
  assert.equal(fold(songs[split[0]][1]), 'alison');
});
