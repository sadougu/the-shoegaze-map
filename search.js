// 网页的实时搜索。
//   createSearch(LIBRARY.songs, LIBRARY.credits) -> search(文字, 条数) -> 歌曲编号，最接近的在前
//   createArtistSearch(ATLAS.artists)            -> search(文字, 条数) -> [{ artist: 艺人编号, likely: 多半就是想找这支乐队 }]

// 归一：全角、大小写、重音、标点、空格都不计较，片假名按平假名比较
function fold(text) {
  const s = text
    .normalize('NFKC')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  return s.replace(/[^\p{L}\p{N}]+/gu, '') || s.replace(/\s+/g, '');
}

function pairs(s) {
  const out = new Set();
  for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2));
  return out;
}

const artistScore = (keys, q) =>
  Math.max(
    ...keys.map((k) =>
      k === q ? 1 : k.startsWith(q) ? 0.6 + (0.25 * q.length) / k.length : k.includes(q) ? 0.55 : 0
    )
  );

function createArtistSearch(artists) {
  const keys = artists.map((a) => [...new Set([a.name, ...a.keys.split('\n')].map(fold))]);
  return function search(text, limit = 3) {
    const q = fold(text);
    if (!q) return [];
    return keys
      .map((k, n) => [artistScore(k, q), n])
      .filter((x) => x[0] >= (q.length > 2 ? 0.55 : 0.6))
      .sort((x, y) => y[0] - x[0] || artists[y[1]].heard - artists[x[1]].heard)
      .slice(0, limit)
      .map(([v, n]) => ({ artist: n, likely: v >= 0.75 })); // 完全一致，或已输入名字开头的六成
  };
}

function createSearch(songs, credits) {
  const words = (s) => ' ' + s.normalize('NFKC').toLowerCase();
  const artistKeys = credits.map((c) => [...new Set(c[1].split('\n').map(fold))]);
  const items = songs.map((s) => {
    const titles = [s[1], ...s[9]];
    return {
      titles: titles.map(fold),
      words: titles.map(words),
      artist: s[2],
      studio: !s[6],
      releases: s[8],
      year: s[4] || 9999,
    };
  });
  let grams; // 只在需要容错时才建

  function titleScore(item, q, raw) {
    let best = 0;
    item.titles.forEach((t, i) => {
      const share = q.length / t.length;
      best = Math.max(
        best,
        t === q
          ? 1
          : t.startsWith(q)
            ? 0.9 + 0.05 * share
            : item.words[i].includes(' ' + raw)
              ? 0.8 + 0.05 * share // 从某个单词开头匹配
              : t.includes(q)
                ? 0.6 + 0.1 * share
                : 0
      );
    });
    return best;
  }

  return function search(text, limit = 40) {
    const raw = text.normalize('NFKC').toLowerCase().trim(),
      q = fold(text);
    if (!q) return [];
    // “艺人 歌名”或“歌名 艺人”，连字符可有可无
    const parts = raw.split(/\s+/).filter((p) => fold(p) && !/^[-–—/|:]+$/.test(p)),
      splits = [];
    for (let i = 1; i < parts.length; i++) {
      const a = parts.slice(0, i).join(' '),
        b = parts.slice(i).join(' ');
      splits.push([fold(a), fold(b), b], [fold(b), fold(a), a]);
    }
    const whole = artistKeys.map((k) => 0.88 * artistScore(k, q));
    const bySplit = splits.map(([a, t, r]) => [artistKeys.map((k) => artistScore(k, a)), t, r]);

    let hits = [];
    items.forEach((item, n) => {
      let v = Math.max(titleScore(item, q, raw), whole[item.artist]);
      for (const [artist, t, r] of bySplit) {
        if (!artist[item.artist]) continue;
        const ts = titleScore(item, t, r);
        if (ts) v = Math.max(v, (0.99 * (artist[item.artist] + ts)) / 2);
      }
      if (v) hits.push([v, n]);
    });

    if (q.length >= 3 && hits.length < 8) {
      // 结果太少：按字母对的重合度容错
      grams ??= items.map((item) =>
        item.titles
          .flatMap((t) => [t, ...artistKeys[item.artist].flatMap((a) => [a + t, t + a])])
          .map(pairs)
      );
      const mine = pairs(q),
        seen = new Set(hits.map((h) => h[1]));
      grams.forEach((options, n) => {
        if (seen.has(n)) return;
        let best = 0;
        for (const g of options) {
          let same = 0;
          for (const p of mine) if (g.has(p)) same++;
          best = Math.max(best, (same / mine.size + (2 * same) / (mine.size + g.size)) / 2);
        }
        if (best >= 0.5) hits.push([0.55 * best, n]);
      });
    }
    const by = (n) => items[n];
    return hits
      .sort(
        (x, y) =>
          y[0] - x[0] ||
          by(y[1]).studio - by(x[1]).studio ||
          by(y[1]).releases - by(x[1]).releases ||
          by(x[1]).year - by(y[1]).year ||
          x[1] - y[1]
      )
      .slice(0, limit)
      .map((h) => h[1]);
  };
}
if (typeof module !== 'undefined') module.exports = { createSearch, createArtistSearch, fold };
