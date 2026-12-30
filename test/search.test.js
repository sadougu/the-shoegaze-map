'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { performance } = require('node:perf_hooks');

const repoDir = path.resolve(__dirname, '..');
const { createSearch, createArtistSearch, fold } = require(path.join(repoDir, 'search.js'));

const LIBRARY = vm.runInNewContext(fs.readFileSync(path.join(repoDir, 'songs.js'), 'utf8') + '\nLIBRARY;');
const ATLAS = vm.runInNewContext(fs.readFileSync(path.join(repoDir, 'artists.js'), 'utf8') + '\nATLAS;');
const { songs, credits } = LIBRARY;
const { artists } = ATLAS;

// Verbatim reference implementation of the original search.js algorithm for exact parity testing.
function createReferenceSearch(songList, creditList) {
  const refPairs = s => {
    const out = new Set();
    for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2));
    return out;
  };
  const artistScore = (keys, q) =>
    Math.max(...keys.map(k => k === q ? 1 : k.startsWith(q) ? .6 + .25 * q.length / k.length : k.includes(q) ? .55 : 0));
  const words = s => ' ' + s.normalize('NFKC').toLowerCase();
  const artistKeys = creditList.map(c => [...new Set(c[1].split('\n').map(fold))]);
  const items = songList.map(s => {
    const titles = [s[1], ...s[9]];
    return { titles: titles.map(fold), words: titles.map(words), artist: s[2], studio: !s[6], releases: s[8], year: s[4] || 9999 };
  });
  let grams;

  function titleScore(item, q, raw) {
    let best = 0;
    item.titles.forEach((t, i) => {
      const share = q.length / t.length;
      best = Math.max(best, t === q ? 1 : t.startsWith(q) ? .9 + .05 * share
        : item.words[i].includes(' ' + raw) ? .8 + .05 * share
        : t.includes(q) ? .6 + .1 * share : 0);
    });
    return best;
  }

  return function search(text, limit = 40) {
    const raw = text.normalize('NFKC').toLowerCase().trim(), q = fold(text);
    if (!q) return [];
    const parts = raw.split(/\s+/).filter(p => fold(p) && !/^[-–—/|:]+$/.test(p)), splits = [];
    for (let i = 1; i < parts.length; i++) {
      const a = parts.slice(0, i).join(' '), b = parts.slice(i).join(' ');
      splits.push([fold(a), fold(b), b], [fold(b), fold(a), a]);
    }
    const whole = artistKeys.map(k => .88 * artistScore(k, q));
    const bySplit = splits.map(([a, t, r]) => [artistKeys.map(k => artistScore(k, a)), t, r]);

    let hits = [];
    items.forEach((item, n) => {
      let v = Math.max(titleScore(item, q, raw), whole[item.artist]);
      for (const [artist, t, r] of bySplit) {
        if (!artist[item.artist]) continue;
        const ts = titleScore(item, t, r);
        if (ts) v = Math.max(v, .99 * (artist[item.artist] + ts) / 2);
      }
      if (v) hits.push([v, n]);
    });

    if (q.length >= 3 && hits.length < 8) {
      grams ??= items.map(item => item.titles.flatMap(t =>
        [t, ...artistKeys[item.artist].flatMap(a => [a + t, t + a])]).map(refPairs));
      const mine = refPairs(q), seen = new Set(hits.map(h => h[1]));
      grams.forEach((options, n) => {
        if (seen.has(n)) return;
        let best = 0;
        for (const g of options) {
          let same = 0;
          for (const p of mine) if (g.has(p)) same++;
          best = Math.max(best, (same / mine.size + 2 * same / (mine.size + g.size)) / 2);
        }
        if (best >= .5) hits.push([.55 * best, n]);
      });
    }
    const by = n => items[n];
    return hits.sort((x, y) => y[0] - x[0] || by(y[1]).studio - by(x[1]).studio
      || by(y[1]).releases - by(x[1]).releases || by(x[1]).year - by(y[1]).year || x[1] - y[1])
      .slice(0, limit).map(h => h[1]);
  };
}

test('exact parity across prefix, typo, CJK/Kana, multi-word, and boundary-bigram queries on full catalog', () => {
  const actualSearch = createSearch(songs, credits);
  const expectedSearch = createReferenceSearch(songs, credits);

  const queries = [
    // Empty / short / prefix
    '',
    '   ',
    's',
    'sl',
    'slow',
    'al',
    'cocteau',
    // Required typo & fuzzy queries
    'slowdvie',
    'loveles',
    'aliosn',
    'mazystar',
    'qzxj',
    'my blody valntine',
    'coctue twins',
    'souvlki',
    'when u slep',
    'heavn or las vegas',
    'chery coloured funk',
    // Multi-word & reversed & separator queries
    'slowdive alison',
    'alison slowdive',
    'slowdive - alison',
    'slowdive / alison',
    'mazzy star fade into you',
    'fade into you mazzy star',
    'my bloody valentine when you sleep',
    'when you sleep my bloody valentine',
    // CJK / Kana / full-width / diacritic
    '羊文学',
    'きのこ帝国',
    'キノコ帝国',
    'きのこていこく',
    '東京',
    'ＳＬＯＷＤＩＶＥ',
    'café',
    // Single-bigram & 2-bigram (minSame === 1) and boundary-bigram edge cases
    'aaa',
    'eee',
    'zzz',
    'e a',
    'qzx',
    'xyz',
    'slowdivealison',
    'alisonslowdive',
  ];

  for (const query of queries) {
    const actual = actualSearch(query);
    const expected = expectedSearch(query);
    assert.deepStrictEqual(actual, expected, `Mismatch for query ${JSON.stringify(query)}`);
  }
});

test('exact parity on synthetic boundary-bigram, multi-title, and tie-breaking edge cases', () => {
  const synthCredits = [
    [[0], 'ab'],
    [[1], 'xy\npq'],
    [[2], 'z'],
  ];
  // Song tuple: [id, title, creditIdx, releaseIdx, year, dur, versionKind, hasSound, releasesCount, altTitles, appleId]
  const synthSongs = [
    ['s0', 'cd', 0, 0, 1991, '3:00', 0, 1, 2, ['ef'], ''],
    ['s1', 'bc', 0, 0, 1992, '3:00', 0, 1, 1, [], ''],
    ['s2', 'q', 1, 0, 1993, '3:00', 0, 1, 3, ['r'], ''],
    ['s3', 'z', 2, 0, 1994, '3:00', 0, 1, 1, [], ''],
    ['s4', 'w', 2, 0, 1990, '3:00', 1, 1, 5, [], ''],
    ['s5', 'cd', 0, 0, 1991, '3:00', 0, 1, 2, [], ''],
  ];

  const actualSearch = createSearch(synthSongs, synthCredits);
  const expectedSearch = createReferenceSearch(synthSongs, synthCredits);

  const synthQueries = ['bcd', 'z z', 'zzz', 'zwz', 'yqr', 'pxy', 'cda', 'eaf', 'qzxj'];
  for (const query of synthQueries) {
    assert.deepStrictEqual(
      actualSearch(query),
      expectedSearch(query),
      `Synthetic mismatch for query ${JSON.stringify(query)}`
    );
  }
});

test('public API exports fold and createArtistSearch remain functional', () => {
  assert.equal(fold('ＳＬＯＷＤＩＶＥ'), 'slowdive');
  assert.equal(fold('キノコ帝国'), 'きのこ帝国');
  const searchArtists = createArtistSearch(artists);
  const res = searchArtists('slowdive');
  assert.ok(res.length > 0);
  assert.equal(artists[res[0].artist].name.toLowerCase(), 'slowdive');
  assert.equal(res[0].likely, true);
});

test('fuzzy index heap allocation and warm query latency stay within budget', () => {
  const median = arr => {
    const s = [...arr].sort((a, b) => a - b);
    const mid = s.length >> 1;
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  };

  if (global.gc) global.gc();
  const search = createSearch(songs, credits);
  if (global.gc) global.gc();
  const heapBefore = process.memoryUsage().heapUsed;

  const t0 = performance.now();
  search('qzxj');
  const coldMs = performance.now() - t0;

  if (global.gc) global.gc();
  const heapAfter = process.memoryUsage().heapUsed;
  const heapDeltaMB = (heapAfter - heapBefore) / (1024 * 1024);

  if (global.gc) {
    assert.ok(heapDeltaMB < 5, `Expected retained heap delta < 5 MB, got ${heapDeltaMB.toFixed(2)} MB`);
  }
  assert.ok(coldMs < 150, `Expected cold build < 150 ms, got ${coldMs.toFixed(2)} ms`);

  // Warm up JIT then measure median latency across fuzzy and multi-word queries
  const warmQueries = [
    'slowdvie',
    'loveles',
    'aliosn',
    'mazystar',
    'slowdive alison',
    'mazzy star fade into you',
    'my bloody valentine when you sleep',
    'qzxj',
  ];
  for (const q of warmQueries) {
    for (let i = 0; i < 3; i++) search(q);
  }
  for (const q of warmQueries) {
    const samples = [];
    for (let i = 0; i < 10; i++) {
      const s0 = performance.now();
      search(q);
      samples.push(performance.now() - s0);
    }
    const med = median(samples);
    assert.ok(med < 15, `Expected warm median < 15 ms for "${q}", got ${med.toFixed(2)} ms`);
  }
});
