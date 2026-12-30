// 乐队地图：一块可以拖动、缩放的画布。位置在 build_map.py 里算好，这里只负责画；镜头和点选在 view.js。
// createMap(...) -> { focus(艺人, 相关艺人, 只看这些), hint(艺人或 -1), filter(一组艺人或 null), zoom(倍数), whole(), wait() 先不显示, dawn() 逐颗亮起 }
// 分区名也能点：describe 和 onPick 收到的编号 >= artists.length 时，减去它就是第几个分区
function createMap({ box, canvas, tip, legend, artists, regions, regionName, describe, onPick }) {
  const COLOR = { shoegaze: '#c2487f', dream_pop: '#3f74d6', other: '#b07a12', '': '#8b8496' };
  const PLUM = '#5e4a80';
  const top = Math.log10(Math.max(...artists.map(a => a.heard)) + 10);
  const fame = artists.map(a => (Math.log10(a.heard + 10) - 1) / (top - 1));        // 0..1，听众数取对数
  const order = artists.map((_, i) => i).sort((a, b) => fame[b] - fame[a] || a - b);
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  let centre = -1, related = new Set(), hinted = -1, only = null;                    // only：亮着的乐队，null 是全部
  let asked = null, stage = null;                            // 读者的筛选、分区页的成员；两个都有时取交集

  // 云：每支乐队向周围晕开自己的颜色，按距离加权混色；乐队越密，云越浓。算在一张小图上，画的时候放大
  const SPAN = 1.3, R = 170, reach = .045 / SPAN * R, inverse = 1 / (reach * reach), edge = 3 * reach;
  const spots = artists.map(a => [...a.xy.map(v => (v + (SPAN - 1) / 2) / SPAN * R), ...[1, 3, 5].map(k => parseInt(COLOR[a.family].slice(k, k + 2), 16))]);
  function brew(some) {
    const cloud = document.createElement('canvas');
    cloud.width = cloud.height = R;
    const c = cloud.getContext('2d'), image = c.createImageData(R, R), data = image.data;
    const size = R * R, sums = new Float32Array(size), rs = new Float32Array(size), gs = new Float32Array(size), bs = new Float32Array(size);
    spots.forEach(([ax, ay, ar, ag, ab], i) => {
      if (some && !some.has(i)) return;
      const x0 = Math.max(0, Math.ceil(ax - edge)), x1 = Math.min(R - 1, Math.floor(ax + edge));
      const y0 = Math.max(0, Math.ceil(ay - edge)), y1 = Math.min(R - 1, Math.floor(ay + edge));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const d = ((ax - x) ** 2 + (ay - y) ** 2) * inverse;
        if (d > 9) continue;
        const w = Math.exp(-d), p = y * R + x;
        sums[p] += w; rs[p] += w * ar; gs[p] += w * ag; bs[p] += w * ab;
      }
    });
    for (let p = 0; p < size; p++) {
      const sum = sums[p], o = p * 4;
      if (!sum) continue;
      data[o] = rs[p] / sum; data[o + 1] = gs[p] / sum; data[o + 2] = bs[p] / sum; data[o + 3] = 135 * (1 - Math.exp(-sum * .55));
    }
    c.putImageData(image, 0, 0);
    cloud.addEventListener('contextrestored', () => { c.putImageData(image, 0, 0); v.redraw(); });      // 见 view.js
    return cloud;
  }
  const whole = brew();
  let cloud = whole, before = whole;

  // 首页第一次看到地图时，乐队从最有名的开始一颗颗亮起来；born 是开始的时刻，Infinity 是还没开始
  const rank = [];
  order.forEach((i, n) => { rank[i] = n; });
  let born = -1e9;
  const grown = (i, up) => up > 2000 ? 1 : 1 - (1 - Math.min(1, Math.max(0, (up - rank[i] * 3) / 700))) ** 3;

  // 渐变：筛选或换乐队后，云和每个点的深浅在 0.45 秒里过渡到新的样子
  let since = -1e9, from = artists.map(() => 1);
  const passed = () => calm.matches ? 1 : 1 - (1 - Math.min(1, (performance.now() - since) / 450)) ** 3;
  const settle = () => { only = asked && stage ? new Set([...asked].filter(i => stage.has(i))) : asked || stage; cloud = only ? brew(only) : whole; };
  const target = i => only ? (only.has(i) || i === centre ? 1 : .1) : centre < 0 || i === centre || related.has(i) ? 1 : .42;
  const shade = (i, t = passed()) => from[i] + (target(i) - from[i]) * t;
  const turn = change => { const now = artists.map((_, i) => shade(i)); before = cloud; change(); from = now; since = performance.now(); v.redraw(); };

  const px = i => v.sx(artists[i].xy[0]), py = i => v.sy(artists[i].xy[1]), points = list => list.map(i => artists[i].xy);
  const radius = i => (2.5 + 5 * fame[i]) * Math.min(1, Math.max(.6, v.home / 560)) * Math.min(1.7, Math.max(1, v.zoomed() ** .5));
  const lit = i => target(i) === 1;

  function draw(ctx) {
    const { W, H, cam, placed, free } = v, corner = -(SPAN - 1) / 2;
    ctx.imageSmoothingQuality = 'high';
    const up = performance.now() - born;
    if (up >= 0 && up < 2000) v.redraw();
    const t = passed(), dawn = Math.min(1, Math.max(0, up / 1600)), sky = (image, alpha) => { ctx.globalAlpha = alpha * dawn; ctx.drawImage(image, v.sx(corner), v.sy(corner), SPAN * cam.k, SPAN * cam.k); };
    if (t < 1) { v.redraw(); if (before !== cloud) sky(before, 1 - t); }
    sky(cloud, before !== cloud ? t : 1); ctx.globalAlpha = 1;

    if (centre >= 0) {                                     // 从中心乐队连到相关乐队
      const x = px(centre), y = py(centre);
      ctx.lineWidth = 1.6;
      for (const i of related) {                           // 弧线，从中心的紫色淡到对方的颜色
        const a = px(i), b = py(i), bend = i % 2 ? .13 : -.13, ink = ctx.createLinearGradient(x, y, a, b);
        ink.addColorStop(0, '#5e4a80cc'); ink.addColorStop(1, COLOR[artists[i].family] + '59');
        ctx.strokeStyle = ink; ctx.globalAlpha = shade(i, t); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo((x + a) / 2 - (b - y) * bend, (y + b) / 2 + (a - x) * bend, a, b); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    for (const i of [...order].reverse()) {
      const x = px(i), y = py(i), r = radius(i) * grown(i, up);
      if (!r || x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      ctx.globalAlpha = shade(i, t);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
      ctx.fillStyle = COLOR[artists[i].family]; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const i of new Set([centre, hinted, v.hover])) if (i >= 0 && i < artists.length) {
      ctx.beginPath(); ctx.arc(px(i), py(i), radius(i) + 4, 0, 7); ctx.strokeStyle = PLUM; ctx.lineWidth = 2.5; ctx.stroke();
    }

    const label = (i, size, weight, must) => grown(i, up) > .8 && v.label({ text: artists[i].name, x: px(i), y: py(i), r: radius(i), i, size, weight, must, faint: !lit(i) });
    if (centre >= 0) label(centre, 19, 700, true);
    if (hinted >= 0 && hinted !== centre) label(hinted, 16, 700, true);
    for (const i of related) if (i !== hinted && lit(i)) label(i, 15, 600, false);
    if (v.zoomed() < 2.4 && up > 500) {                                  // 看全图时写分区名，放大后让位给乐队
      ctx.font = `700 ${W < 500 ? 14 : 17}px ${v.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const [k, [zh, x, y]] of regions.entries()) {
        if (asked && artists.filter((a, i) => only.has(i) && Math.hypot(a.xy[0] - x, a.xy[1] - y) < .09).length < 2) continue;      // 筛选时，附近没有亮着的乐队就不写
        const name = regionName(zh);
        const w = ctx.measureText(name).width, h = 24, a = v.sx(x), b = v.sy(y);
        const dy = [0, -26, 26, -52, 52].find(t => free(a - w / 2 - 6, b + t - h / 2, w + 12, h));
        if (dy === undefined) continue;
        const over = v.hover === artists.length + k || stage && artists[[...stage][0]].region === k;      // 指着的、正在看的分区
        placed.push({ x: a - w / 2 - 6, y: b + dy - h / 2, w: w + 12, h, i: artists.length + k });
        ctx.fillStyle = over ? PLUM : 'rgba(253,251,253,.78)'; ctx.beginPath(); ctx.roundRect(a - w / 2 - 8, b + dy - h / 2 - 2, w + 16, h + 4, 14); ctx.fill();
        ctx.fillStyle = over ? '#fff' : PLUM; ctx.fillText(name, a, b + dy + 1);
      }
      ctx.textAlign = 'start';
    }
    for (const i of order) if (i !== centre && i !== hinted && !related.has(i) && (!only || lit(i))) label(i, 13 + Math.round(3 * fame[i]), 400, false);
  }

  function hit(x, y) {
    const name = v.placed.find(p => p.i >= 0 && x >= p.x - 3 && x <= p.x + p.w + 3 && y >= p.y - 4 && y <= p.y + p.h + 4);
    if (name) return name.i;
    let best = -1, near = 16;
    artists.forEach((_, i) => { if (only && !lit(i)) return; const d = Math.hypot(px(i) - x, py(i) - y); if (d < near) { near = d; best = i; } });
    return best;
  }
  const floats = () => document.body.matches('.home') && !box.matches('.full');
  const aim = () => centre < 0 ? stage ? v.fit(points([...stage]), 2.1) : v.whole() : v.fit(points([centre, ...related]), 3);
  const v = createView({
    box, canvas, tip, legend, describe, onPick, draw, hit, aim, deepest: 9, corner: () => { const seg = box.querySelector('.seg'); return seg?.offsetWidth ? seg.offsetWidth + 16 : 0; },
    area: { x0: 0, y0: 0, x1: 1, y1: 1 }, home: (W, H, keep) => Math.min(W - 24, H - 24 - keep - (floats() ? H * .16 : 0))      // 首页的地图上下边是淡出的，内容往里收
  });

  return {
    wait() { born = Infinity; }, dawn() { if (born === Infinity) { born = performance.now(); v.redraw(); } },
    focus(i, others, members = null) {
      if (i >= 0 || members) born = -1e9;
      const next = others.filter(x => x !== i), same = members === stage || members && stage && members.size === stage.size && [...members].every(x => stage.has(x));
      if (same && i === centre && next.length === related.size && next.every(x => related.has(x))) return v.redraw();   // 只是换了语言，别挪动视野
      turn(() => { centre = i; related = new Set(next); hinted = -1; if (!same) { stage = members; settle(); } }); v.goTo(aim);
    },
    hint(i) { if (hinted !== i) { hinted = i; v.redraw(); } },
    filter(some) { turn(() => { asked = some; settle(); }); },
    zoom: v.zoom, whole() { v.goTo(v.whole); },
    cloud: whole, span: SPAN, color: COLOR,                                              // 给 haze.js 用
  };
}
