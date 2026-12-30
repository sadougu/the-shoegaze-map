// 网页的实时搜索。
//   createSearch(LIBRARY.songs, LIBRARY.credits) -> search(文字, 条数) -> 歌曲编号，最接近的在前
//   createArtistSearch(ATLAS.artists)            -> search(文字, 条数) -> [{ artist: 艺人编号, likely: 多半就是想找这支乐队 }]
//   createNameSearch([{ keys: [名字…], weight }], 最低分) -> search(文字, 条数) -> [{ n: 编号, exact: 完全一致 }]，唱片、城市、曲风用

// 归一：全角、大小写、重音、标点、空格都不计较，片假名按平假名比较
function fold(text) {
  const s = text.normalize('NFKC').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')
    .replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
  return s.replace(/[^\p{L}\p{N}]+/gu, '') || s.replace(/\s+/g, '');
}

function pairs(s) {
  const out = new Set();
  for (let i = 0; i < s.length - 1; i++) out.add((s.charCodeAt(i) << 16) | s.charCodeAt(i + 1));
  return out;
}

const artistScore = (keys, q) =>
  Math.max(...keys.map(k => k === q ? 1 : k.startsWith(q) ? .6 + .25 * q.length / k.length : k.includes(q) ? .55 : 0));

function createArtistSearch(artists) {
  const keys = artists.map(a => [...new Set([a.name, ...a.keys.split('\n')].map(fold))]);
  let grams;
  return function search(text, limit = 3) {
    const q = fold(text);
    if (!q) return [];
    const byFame = (x, y) => y[0] - x[0] || artists[y[1]].heard - artists[x[1]].heard;
    const hits = keys.map((k, n) => [artistScore(k, q), n]).filter(x => x[0] >= (q.length > 2 ? .55 : .6)).sort(byFame);
    if (hits.length || q.length < 4) return hits.slice(0, limit).map(([v, n]) => ({ artist: n, likely: v >= .75 }));    // 完全一致，或已输入名字开头的六成
    // 一支都没有：多半打错了，按字母对的重合度找最像的
    grams ??= keys.map(k => k.map(pairs));
    const mine = pairs(q), letters = x => [...x].sort().join('');
    return grams.map((list, n) => [Math.max(...list.map(g => { let same = 0; for (const p of mine) if (g.has(p)) same++; return 2 * same / (mine.size + g.size || 1); })), n])
      .filter(x => x[0] >= .55).sort(byFame).slice(0, limit).map(([v, n]) => ({ artist: n, likely: !keys[n].some(k => q.includes(k)) && keys[n].some(k => Math.abs(k.length - q.length) < 3 && (v >= .62 || letters(k) === letters(q))) }));      // 已经写对了名字、后面还有字的，是在搜“乐队 歌名”
  };
}

function createNameSearch(items, least) {
  let keys;                                   // 第一次搜索时才算
  return function search(text, limit = 3) {
    const q = fold(text);
    if (!q) return [];
    keys ??= items.map(x => [...new Set(x.keys.filter(Boolean).map(fold))]);
    return keys.map((k, n) => [artistScore(k, q), n]).filter(x => x[0] >= least)
      .sort((x, y) => y[0] - x[0] || items[y[1]].weight - items[x[1]].weight)
      .slice(0, limit).map(([v, n]) => ({ n, exact: v === 1 }));
  };
}

function createSearch(songs, credits) {
  const words = s => ' ' + s.normalize('NFKC').toLowerCase();
  const artistKeys = credits.map(c => [...new Set(c[1].split('\n').map(fold))]);
  const items = songs.map(s => {
    const titles = [s[1], ...s[9], ...s[11] ? [s[11]] : []];                  // 原名、其他写法、英文名
    return { titles: titles.map(fold), words: titles.map(words), artist: s[2], studio: !s[6], releases: s[8], year: s[4] || 9999 };
  });
  let index;                                  // 只在需要容错时才建

  function buildIndex() {
    const titleLists = new Map();
    const creditBuckets = Array.from({ length: credits.length }, () => []);
    const minTitleSize = new Uint16Array(items.length);
    for (let n = 0; n < items.length; n++) {
      const item = items[n];
      creditBuckets[item.artist].push(n);
      const titles = item.titles;
      if (titles.length === 1) {
        const t = titles[0], len = t.length;
        let uniq = 0;
        for (let i = 0; i < len - 1; i++) {
          const b = (t.charCodeAt(i) << 16) | t.charCodeAt(i + 1);
          let list = titleLists.get(b);
          if (!list) { titleLists.set(b, [n]); uniq++; }
          else if (list[list.length - 1] !== n) { list.push(n); uniq++; }
        }
        minTitleSize[n] = uniq;
      } else {
        let minSz = 65535;
        for (let k = 0; k < titles.length; k++) {
          const t = titles[k], len = t.length;
          const seen = new Set();
          for (let i = 0; i < len - 1; i++) {
            const b = (t.charCodeAt(i) << 16) | t.charCodeAt(i + 1);
            seen.add(b);
            let list = titleLists.get(b);
            if (!list) titleLists.set(b, [n]);
            else if (list[list.length - 1] !== n) list.push(n);
          }
          if (seen.size < minSz) minSz = seen.size;
        }
        minTitleSize[n] = minSz;
      }
    }
    const titleIndex = new Map();
    for (const [b, list] of titleLists) titleIndex.set(b, new Uint32Array(list));
    const creditSongs = creditBuckets.map(list => new Uint32Array(list));

    const artistGrams = artistKeys.map(ks => ks.map(pairs));
    const aliasLists = new Map();
    const firstLists = new Map();
    const lastLists = new Map();
    const aliasCreditList = [];
    const aliasStart = new Uint32Array(artistKeys.length);
    const minArtistSize = new Uint16Array(artistKeys.length);
    for (let c = 0; c < artistKeys.length; c++) {
      const ks = artistKeys[c], gs = artistGrams[c];
      aliasStart[c] = aliasCreditList.length;
      let minSz = 65535;
      for (let ai = 0; ai < ks.length; ai++) {
        const a = ks[ai], g = gs[ai];
        if (g.size < minSz) minSz = g.size;
        const id = aliasCreditList.length;
        aliasCreditList.push(c);
        for (const b of g) {
          let list = aliasLists.get(b);
          if (!list) aliasLists.set(b, [id]);
          else list.push(id);
        }
        if (a.length) {
          const f = a.charCodeAt(0), l = a.charCodeAt(a.length - 1);
          let fl = firstLists.get(f);
          if (!fl) firstLists.set(f, [c]);
          else if (fl[fl.length - 1] !== c) fl.push(c);
          let ll = lastLists.get(l);
          if (!ll) lastLists.set(l, [c]);
          else if (ll[ll.length - 1] !== c) ll.push(c);
        }
      }
      minArtistSize[c] = minSz === 65535 ? 0 : minSz;
    }
    const artistIndex = new Map();
    for (const [b, list] of aliasLists) artistIndex.set(b, new Uint32Array(list));
    const artistFirst = new Map();
    for (const [ch, list] of firstLists) artistFirst.set(ch, new Uint32Array(list));
    const artistLast = new Map();
    for (const [ch, list] of lastLists) artistLast.set(ch, new Uint32Array(list));
    return {
      titleIndex,
      minTitleSize,
      artistGrams,
      artistIndex,
      aliasCredit: new Uint32Array(aliasCreditList),
      aliasStart,
      minArtistSize,
      creditSongs,
      artistFirst,
      artistLast,
      titleHits: new Uint16Array(items.length),
      aliasHits: new Uint16Array(aliasCreditList.length),
      artistHits: new Uint16Array(credits.length),
      candMark: new Uint8Array(items.length),
      touchedSongs: new Uint32Array(items.length),
      touchedAliases: new Uint32Array(aliasCreditList.length),
      touchedCredits: new Uint32Array(credits.length),
      candidates: new Uint32Array(items.length),
      tgScratch: new Set(),
    };
  }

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

    if (q.length >= 3 && hits.length < 8) {   // 结果太少：按字母对的重合度容错
      index ??= buildIndex();
      const {
        titleIndex, minTitleSize, artistGrams, artistIndex, aliasCredit, aliasStart,
        minArtistSize, creditSongs, artistFirst, artistLast,
        titleHits, aliasHits, artistHits, candMark,
        touchedSongs, touchedAliases, touchedCredits, candidates, tgScratch,
      } = index;
      const mine = pairs(q), m = mine.size;
      const minSame = Math.ceil((Math.SQRT2 - 1) * m);
      const exactCount = hits.length;
      for (let i = 0; i < exactCount; i++) candMark[hits[i][1]] = 1;

      let touchedAliasCount = 0, touchedCreditCount = 0, touchedSongCount = 0;
      for (const p of mine) {
        const aliases = artistIndex.get(p);
        if (aliases) {
          for (let i = 0; i < aliases.length; i++) {
            const id = aliases[i];
            if (aliasHits[id] === 0) touchedAliases[touchedAliasCount++] = id;
            const h = ++aliasHits[id];
            const c = aliasCredit[id];
            if (h > artistHits[c]) {
              if (artistHits[c] === 0) touchedCredits[touchedCreditCount++] = c;
              artistHits[c] = h;
            }
          }
        }
        const postings = titleIndex.get(p);
        if (postings) {
          for (let i = 0; i < postings.length; i++) {
            const n = postings[i];
            if (titleHits[n] === 0) touchedSongs[touchedSongCount++] = n;
            titleHits[n]++;
          }
        }
      }

      let candCount = 0;
      for (let i = 0; i < touchedSongCount; i++) {
        const n = touchedSongs[i];
        if (candMark[n]) continue;
        const th = titleHits[n], c = items[n].artist, ah = artistHits[c];
        const tSz = minTitleSize[n];
        const st = th < m ? th : m;
        let ok = st >= minSame && (st / m + 2 * st / (m + tSz)) / 2 >= .5;
        if (!ok) {
          const sa = th + ah + 1 < m ? th + ah + 1 : m;
          const aSz = minArtistSize[c];
          const minU = tSz >= aSz ? tSz : aSz;
          ok = sa >= minSame && (sa / m + 2 * sa / (m + minU)) / 2 >= .5;
        }
        if (ok) {
          candMark[n] = 1;
          candidates[candCount++] = n;
        }
      }
      for (let i = 0; i < touchedCreditCount; i++) {
        const c = touchedCredits[i];
        const sa = artistHits[c] + 1 < m ? artistHits[c] + 1 : m;
        if (sa >= minSame && (sa / m + 2 * sa / (m + minArtistSize[c])) / 2 >= .5) {
          const list = creditSongs[c];
          const aSz = minArtistSize[c];
          for (let j = 0; j < list.length; j++) {
            const n = list[j];
            if (candMark[n]) continue;
            const tSz = minTitleSize[n];
            const minU = tSz >= aSz ? tSz : aSz;
            if ((sa / m + 2 * sa / (m + minU)) / 2 >= .5) {
              candMark[n] = 1;
              candidates[candCount++] = n;
            }
          }
        }
      }
      if (minSame === 1) {
        for (const p of mine) {
          const c0 = p >>> 16, c1 = p & 0xffff;
          const lastCredits = artistLast.get(c0);
          if (lastCredits) {
            for (let i = 0; i < lastCredits.length; i++) {
              const list = creditSongs[lastCredits[i]];
              for (let j = 0; j < list.length; j++) {
                const n = list[j];
                if (candMark[n]) continue;
                const titles = items[n].titles;
                for (let k = 0; k < titles.length; k++) {
                  if (titles[k] && titles[k].charCodeAt(0) === c1) {
                    candMark[n] = 1;
                    candidates[candCount++] = n;
                    break;
                  }
                }
              }
            }
          }
          const firstCredits = artistFirst.get(c1);
          if (firstCredits) {
            for (let i = 0; i < firstCredits.length; i++) {
              const list = creditSongs[firstCredits[i]];
              for (let j = 0; j < list.length; j++) {
                const n = list[j];
                if (candMark[n]) continue;
                const titles = items[n].titles;
                for (let k = 0; k < titles.length; k++) {
                  const t = titles[k];
                  if (t && t.charCodeAt(t.length - 1) === c0) {
                    candMark[n] = 1;
                    candidates[candCount++] = n;
                    break;
                  }
                }
              }
            }
          }
        }
      }

      for (let ci = 0; ci < candCount; ci++) {
        const n = candidates[ci];
        const item = items[n];
        const c = item.artist;
        const aKeys = artistKeys[c];
        const aGrams = artistGrams[c];
        const aBase = aliasStart[c];
        const singleTitle = item.titles.length === 1;
        let best = 0;
        for (let ti = 0; ti < item.titles.length; ti++) {
          const t = item.titles[ti];
          let tgBuilt = false, tgSize, tSame;
          if (singleTitle) {
            tgSize = minTitleSize[n];
            tSame = titleHits[n];
          } else {
            tgScratch.clear();
            for (let i = 0; i < t.length - 1; i++) tgScratch.add((t.charCodeAt(i) << 16) | t.charCodeAt(i + 1));
            tgBuilt = true;
            tgSize = tgScratch.size;
            tSame = 0;
            if (tgSize <= m) {
              for (const p of tgScratch) if (mine.has(p)) tSame++;
            } else {
              for (const p of mine) if (tgScratch.has(p)) tSame++;
            }
          }
          const tScore = (tSame / m + 2 * tSame / (m + tgSize)) / 2;
          if (tScore > best) best = tScore;
          const tFirst = t ? t.charCodeAt(0) : -1, tLast = t ? t.charCodeAt(t.length - 1) : -1;
          for (let ai = 0; ai < aKeys.length; ai++) {
            const ag = aGrams[ai];
            const aSame = aliasHits[aBase + ai];
            const baseS = tSame + aSame;
            const minSz = tgSize >= ag.size ? tgSize : ag.size;
            const hiS = baseS + 1 < m ? baseS + 1 : m;
            if (hiS < minSame || (hiS / m + 2 * hiS / (m + minSz)) / 2 < .5) continue;

            const a = aKeys[ai];
            let b1 = 0, b2 = 0, hasB = 0;
            if (a && t) {
              b1 = (a.charCodeAt(a.length - 1) << 16) | tFirst;
              b2 = (tLast << 16) | a.charCodeAt(0);
              if (mine.has(b1) || mine.has(b2)) hasB = 1;
            }
            const maxS = baseS + hasB < m ? baseS + hasB : m;
            if (maxS < minSame || (maxS / m + 2 * maxS / (m + minSz)) / 2 < .5) continue;

            if (!tgBuilt) {
              tgScratch.clear();
              for (let i = 0; i < t.length - 1; i++) tgScratch.add((t.charCodeAt(i) << 16) | t.charCodeAt(i + 1));
              tgBuilt = true;
            }
            let overlap = 0;
            if (tgSize <= ag.size) {
              for (const p of tgScratch) if (ag.has(p)) overlap++;
            } else {
              for (const p of ag) if (tgScratch.has(p)) overlap++;
            }
            const unionSize = tgSize + ag.size - overlap;
            let commonInMine = 0;
            if (tSame > 0 && aSame > 0) {
              for (const p of mine) if (tgScratch.has(p) && ag.has(p)) commonInMine++;
            }
            const unionSame = baseS - commonInMine;
            if (a && t) {
              const add1 = !tgScratch.has(b1) && !ag.has(b1);
              const s1 = unionSame + (add1 && mine.has(b1) ? 1 : 0);
              const sz1 = unionSize + (add1 ? 1 : 0);
              const v1 = (s1 / m + 2 * s1 / (m + sz1)) / 2;
              if (v1 > best) best = v1;

              const add2 = !tgScratch.has(b2) && !ag.has(b2);
              const s2 = unionSame + (add2 && mine.has(b2) ? 1 : 0);
              const sz2 = unionSize + (add2 ? 1 : 0);
              const v2 = (s2 / m + 2 * s2 / (m + sz2)) / 2;
              if (v2 > best) best = v2;
            } else {
              const v = (unionSame / m + 2 * unionSame / (m + unionSize)) / 2;
              if (v > best) best = v;
            }
          }
        }
        if (best >= .5) hits.push([.55 * best, n]);
      }

      for (let i = 0; i < touchedAliasCount; i++) aliasHits[touchedAliases[i]] = 0;
      for (let i = 0; i < touchedCreditCount; i++) artistHits[touchedCredits[i]] = 0;
      for (let i = 0; i < touchedSongCount; i++) titleHits[touchedSongs[i]] = 0;
      for (let i = 0; i < exactCount; i++) candMark[hits[i][1]] = 0;
      for (let i = 0; i < candCount; i++) candMark[candidates[i]] = 0;
    }
    const by = n => items[n];
    return hits.sort((x, y) => y[0] - x[0] || by(y[1]).studio - by(x[1]).studio
      || by(y[1]).releases - by(x[1]).releases || by(x[1]).year - by(y[1]).year || x[1] - y[1])
      .slice(0, limit).map(h => h[1]);
  };
}
if (typeof module !== 'undefined') module.exports = { createSearch, createArtistSearch, createNameSearch, fold };
