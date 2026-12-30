// 网页的实时搜索。
//   createSearch(LIBRARY.songs, LIBRARY.credits)       -> search(文字, 条数) -> 歌曲编号，最接近的在前
//   createArtistSearch(ATLAS.artists, tagTerms?)       -> search(文字, 条数) -> [{ artist: 艺人编号, likely: 多半就是想找这支乐队 }]
//   createAlbumSearch(LIBRARY.releases, ATLAS.artists) -> search(文字, 条数) -> [{ release: 唱片编号, artist: 艺人编号 }]
//   createPlaceSearch(ATLAS.places, ATLAS.artists?)    -> search(文字, 条数) -> [地点编号]

// 归一：全角、大小写、重音、标点、空格都不计较，片假名按平假名比较
function fold(text) {
  const s = text.normalize('NFKC').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')
    .replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
  return s.replace(/[^\p{L}\p{N}]+/gu, '') || s.replace(/\s+/g, '');
}

const isCJK = s => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(s);
const bareTitle = t => t.replace(/\s*[([（［][^()[\]（）［］]*(?:re-?master|re-?issue|edition|digital|deluxe|expanded|anniversary|apple music|\blp\b|premiere|version|\bver\b)[^()[\]（）［］]*[)\]）］]/gi, '').trim() || t;

function pairs(s) {
  const out = new Set();
  for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2));
  return out;
}

function bigramBest(mine, options) {
  if (!mine.size) return 0;
  let best = 0;
  for (const g of options) {
    if (!g.size) continue;
    let same = 0;
    for (const p of mine) if (g.has(p)) same++;
    best = Math.max(best, (same / mine.size + 2 * same / (mine.size + g.size)) / 2);
  }
  return best;
}

const artistScore = (keys, q) =>
  Math.max(...keys.map(k => k === q ? 1 : k.startsWith(q) ? .6 + .25 * q.length / k.length : k.includes(q) ? .55 : 0));

function resolveTagTerms(tagTerms) {
  if (typeof tagTerms === 'function') return tagTerms;
  if (typeof I18N !== 'undefined' && typeof I18N.tagTerms === 'function') return I18N.tagTerms;
  if (typeof require === 'function') {
    try {
      const mod = require('./i18n.js');
      if (mod && typeof mod.tagTerms === 'function') return mod.tagTerms;
    } catch {}
  }
  return zh => [zh];
}

function createArtistSearch(artists, tagTerms) {
  const getTerms = resolveTagTerms(tagTerms);
  const keys = artists.map(a => [...new Set([a.name, ...a.keys.split('\n')].map(fold).filter(Boolean))]);
  const tagKeys = artists.map(a => {
    const set = new Set();
    for (const t of a.tags || []) {
      for (const term of getTerms(t)) {
        const f = fold(term);
        if (f) set.add(f);
        for (const part of term.split(/[/／]/)) {
          const fp = fold(part);
          if (fp) set.add(fp);
        }
      }
    }
    return [...set];
  });
  let grams;

  return function search(text, limit = 6) {
    const q = fold(text);
    if (!q) return [];
    const minScore = q.length > 2 ? .55 : .6;
    const isYear = /^\d{4}$/.test(q);
    const hits = [];

    for (let n = 0; n < artists.length; n++) {
      let v = artistScore(keys[n], q);
      let likely = v >= .75;
      if (v < minScore) v = 0;

      // 多语言曲风标签匹配（如 blackgaze / 黑金自赏 / ブラックゲイズ）
      let tv = 0, exactTag = false;
      for (const tk of tagKeys[n]) {
        if (tk === q) { tv = Math.max(tv, .68); exactTag = true; }
        else if ((q.length >= 3 || (isCJK(q) && q.length >= 2)) && tk.startsWith(q)) tv = Math.max(tv, .58 + .08 * q.length / tk.length);
      }
      if (tv > v) { v = tv; likely = exactTag; }

      // 成立年份精确匹配
      if (isYear && artists[n].formed && String(artists[n].formed) === q && .62 > v) {
        v = .62;
        likely = false;
      }

      if (v) hits.push([v, n, likely]);
    }

    // 拼写容错：非 CJK 且长度 >= 3、结果不足 limit 时启用字母对匹配
    if (q.length >= 3 && !isCJK(q) && hits.length < limit) {
      grams ??= keys.map(ks => ks.map(pairs));
      const mine = pairs(q), seen = new Set(hits.map(h => h[1]));
      for (let n = 0; n < artists.length; n++) {
        if (seen.has(n)) continue;
        const best = bigramBest(mine, grams[n]);
        if (best >= .5) hits.push([.55 * best, n, best >= .72]);
      }
    }

    return hits
      .sort((x, y) => y[0] - x[0] || artists[y[1]].heard - artists[x[1]].heard)
      .slice(0, limit)
      .map(([, n, likely]) => ({ artist: n, likely }));
  };
}

function createAlbumSearch(releases, artists) {
  const words = s => ' ' + s.normalize('NFKC').toLowerCase();
  const artistKeys = artists.map(a => [...new Set([a.name, ...a.keys.split('\n')].map(fold).filter(Boolean))]);
  const owner = new Map();
  artists.forEach((a, i) => {
    for (const r of a.albums || []) {
      const prev = owner.get(r);
      if (prev === undefined || artists[i].heard > artists[prev].heard) owner.set(r, i);
    }
  });
  const items = [];
  for (const [r, artist] of owner.entries()) {
    const [rawTitle, year, type] = releases[r];
    const clean = bareTitle(rawTitle);
    const rawList = clean === rawTitle ? [rawTitle] : [clean, rawTitle];
    items.push({
      release: r,
      artist,
      titles: [...new Set(rawList.map(fold).filter(Boolean))],
      words: rawList.map(words),
      year: year || 0,
      isAlbum: type === 'album' ? 1 : 0,
    });
  }
  let grams, artistGrams;

  function titleScore(item, q, raw) {
    let best = 0;
    item.titles.forEach((t, i) => {
      const share = q.length / t.length;
      best = Math.max(best, t === q ? 1 : t.startsWith(q) ? .9 + .05 * share
        : item.words[i] && item.words[i].includes(' ' + raw) ? .8 + .05 * share
        : q.length > 2 && t.includes(q) ? .6 + .1 * share : 0);
    });
    return best;
  }

  return function search(text, limit = 4) {
    const raw = text.normalize('NFKC').toLowerCase().trim(), q = fold(text);
    if (!q) return [];
    const isYear = /^\d{4}$/.test(q);
    const parts = raw.split(/\s+/).filter(p => fold(p) && !/^[-–—/|:]+$/.test(p)), splits = [];
    for (let i = 1; i < parts.length; i++) {
      const a = parts.slice(0, i).join(' '), b = parts.slice(i).join(' ');
      splits.push([fold(a), fold(b), b], [fold(b), fold(a), a]);
    }
    const minArtist = q.length > 2 ? .55 : .6;
    const whole = artistKeys.map(k => { const s = artistScore(k, q); return s >= minArtist ? .75 * s : 0; });
    const bySplit = splits.map(([a, t, r]) => [artistKeys.map(k => artistScore(k, a)), t, r]);

    const hits = [];
    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx];
      let v = Math.max(titleScore(item, q, raw), whole[item.artist]);
      for (const [artist, t, r] of bySplit) {
        if (!artist[item.artist]) continue;
        const ts = titleScore(item, t, r);
        if (ts) v = Math.max(v, .98 * (artist[item.artist] + ts) / 2);
      }
      if (isYear && item.year && String(item.year) === q) v = Math.max(v, .65);
      if (v) hits.push([v, idx]);
    }

    if (q.length >= 3 && !isCJK(q) && hits.length < limit) {
      grams ??= items.map(item => item.titles.map(pairs));
      artistGrams ??= artistKeys.map(ks => ks.map(pairs));
      const mine = pairs(q), seen = new Set(hits.map(h => h[1]));
      const fuzzyArtist = artistGrams.map(g => { const b = bigramBest(mine, g); return b >= .65 ? .48 * b : 0; });
      for (let idx = 0; idx < items.length; idx++) {
        if (seen.has(idx)) continue;
        const tb = bigramBest(mine, grams[idx]);
        const v = Math.max(tb >= .5 ? .55 * tb : 0, fuzzyArtist[items[idx].artist]);
        if (v) hits.push([v, idx]);
      }
    }

    return hits
      .sort((x, y) => {
        const a = items[x[1]], b = items[y[1]];
        return y[0] - x[0] || b.isAlbum - a.isAlbum || artists[b.artist].heard - artists[a.artist].heard || (b.year || 0) - (a.year || 0) || a.release - b.release;
      })
      .slice(0, limit)
      .map(([, idx]) => ({ release: items[idx].release, artist: items[idx].artist }));
  };
}

function createPlaceSearch(places, artists) {
  const counts = places.map(p => (p.bands ? p.bands.length : 0));
  if (artists && counts.every(c => c === 0)) {
    for (const a of artists) if (a.place >= 0 && a.place < counts.length) counts[a.place]++;
  }
  const regionNames = ['zh-CN', 'en', 'ja'].map(loc => {
    try { return new Intl.DisplayNames([loc], { type: 'region' }); } catch { return null; }
  }).filter(Boolean);

  const entries = places.map((p, i) => {
    const names = [...(p.name || [])].filter(Boolean);
    if (p.level === 'country' && p.iso) {
      for (const dn of regionNames) {
        try { const n = dn.of(p.iso); if (n) names.push(n); } catch {}
      }
    }
    return {
      index: i,
      keys: [...new Set(names.map(fold).filter(Boolean))],
      exact: p.level === 'city' ? 1 : 0,
      count: counts[i],
    };
  }).filter(e => e.count > 0 && e.keys.length > 0);
  let grams;

  return function search(text, limit = 3) {
    const q = fold(text);
    if (!q) return [];
    const hits = [];
    for (let idx = 0; idx < entries.length; idx++) {
      const e = entries[idx];
      let best = 0;
      for (const k of e.keys) {
        if (k === q) best = Math.max(best, 1);
        else if (k.startsWith(q)) best = Math.max(best, .7 + .2 * q.length / k.length);
        else if ((q.length > 2 || (isCJK(q) && q.length >= 2)) && k.includes(q)) best = Math.max(best, .55);
      }
      if (best) hits.push([best, idx]);
    }

    if (q.length >= 3 && !isCJK(q) && hits.length < limit) {
      grams ??= entries.map(e => e.keys.map(pairs));
      const mine = pairs(q), seen = new Set(hits.map(h => h[1]));
      for (let idx = 0; idx < entries.length; idx++) {
        if (seen.has(idx)) continue;
        const best = bigramBest(mine, grams[idx]);
        if (best >= .5) hits.push([.55 * best, idx]);
      }
    }

    return hits
      .sort((x, y) => {
        const a = entries[x[1]], b = entries[y[1]];
        return y[0] - x[0] || b.exact - a.exact || b.count - a.count || a.index - b.index;
      })
      .slice(0, limit)
      .map(([, idx]) => entries[idx].index);
  };
}

function createSearch(songs, credits) {
  const words = s => ' ' + s.normalize('NFKC').toLowerCase();
  const artistKeys = credits.map(c => [...new Set(c[1].split('\n').map(fold))]);
  const items = songs.map(s => {
    const titles = [s[1], ...s[9]];
    return { titles: titles.map(fold), words: titles.map(words), artist: s[2], studio: !s[6], releases: s[8], year: s[4] || 9999 };
  });
  let grams;                                  // 只在需要容错时才建

  function titleScore(item, q, raw) {
    let best = 0;
    item.titles.forEach((t, i) => {
      const share = q.length / t.length;
      best = Math.max(best, t === q ? 1 : t.startsWith(q) ? .9 + .05 * share
        : item.words[i].includes(' ' + raw) ? .8 + .05 * share      // 从某个单词开头匹配
        : t.includes(q) ? .6 + .1 * share : 0);
    });
    return best;
  }

  return function search(text, limit = 40) {
    const raw = text.normalize('NFKC').toLowerCase().trim(), q = fold(text);
    if (!q) return [];
    // “艺人 歌名”或“歌名 艺人”，连字符可有可无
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

    if (q.length >= 3 && !isCJK(q) && hits.length < 8) {   // 结果太少：按字母对的重合度容错
      grams ??= items.map(item => item.titles.flatMap(t =>
        [t, ...artistKeys[item.artist].flatMap(a => [a + t, t + a])]).map(pairs));
      const mine = pairs(q), seen = new Set(hits.map(h => h[1]));
      grams.forEach((options, n) => {
        if (seen.has(n)) return;
        const best = bigramBest(mine, options);
        if (best >= .5) hits.push([.55 * best, n]);
      });
    }
    const by = n => items[n];
    return hits.sort((x, y) => y[0] - x[0] || by(y[1]).studio - by(x[1]).studio
      || by(y[1]).releases - by(x[1]).releases || by(x[1]).year - by(y[1]).year || x[1] - y[1])
      .slice(0, limit).map(h => h[1]);
  };
}
if (typeof module !== 'undefined') module.exports = { createSearch, createArtistSearch, createAlbumSearch, createPlaceSearch, fold };
