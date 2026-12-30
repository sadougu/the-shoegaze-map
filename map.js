// 乐队地图：一块可以拖动、缩放的画布。位置在 build_map.py 里算好，这里只负责画；镜头和点选在 view.js。
// createMap(...) -> { focus(艺人, 相关艺人), hint(艺人或 -1), filter(曲风), zoom(倍数), whole() }
function createMap({ box, canvas, tip, legend, artists, regions, regionName, describe, onPick }) {
  const COLOR = { shoegaze: '#c2487f', dream_pop: '#3f74d6', other: '#b07a12', '': '#8b8496' };
  const PLUM = '#5e4a80';
  const top = Math.log10(Math.max(...artists.map(a => a.heard)) + 10);
  const fame = artists.map(a => (Math.log10(a.heard + 10) - 1) / (top - 1));        // 0..1，听众数取对数
  const order = artists.map((_, i) => i).sort((a, b) => fame[b] - fame[a] || a - b);
  let centre = -1, related = new Set(), hinted = -1, only = '';

  // 云：每支乐队向周围晕开自己的颜色，按距离加权混色；乐队越密，云越浓。算在一张小图上，画的时候放大
  const cloud = document.createElement('canvas'), SPAN = 1.3, R = 170;
  cloud.width = cloud.height = R;
  {
    const c = cloud.getContext('2d'), image = c.createImageData(R, R), data = image.data;
    const reach = .045 / SPAN * R, invReach2 = 1 / (reach * reach), maxDist = 3 * reach, maxDist2 = 9 * reach * reach;
    const size = R * R, sum = new Float64Array(size), red = new Float64Array(size), green = new Float64Array(size), blue = new Float64Array(size);
    const ex = new Float64Array(Math.ceil(maxDist * 2) + 2);
    const spots = artists.map(a => [...a.xy.map(v => (v + (SPAN - 1) / 2) / SPAN * R), ...[1, 3, 5].map(k => parseInt(COLOR[a.family].slice(k, k + 2), 16))]);
    for (let s = 0; s < spots.length; s++) {
      const sp = spots[s], ax = sp[0], ay = sp[1], ar = sp[2], ag = sp[3], ab = sp[4];
      const y0 = Math.max(0, Math.ceil(ay - maxDist)), y1 = Math.min(R - 1, Math.floor(ay + maxDist));
      const xMin = Math.max(0, Math.ceil(ax - maxDist)), xMax = Math.min(R - 1, Math.floor(ax + maxDist));
      const nx = xMax - xMin + 1;
      for (let i = 0; i < nx; i++) {
        const dx = ax - (xMin + i);
        ex[i] = Math.exp(-dx * dx * invReach2);
      }
      for (let y = y0; y <= y1; y++) {
        const dy = ay - y, dy2 = dy * dy;
        if (dy2 > maxDist2) continue;
        const spanX = Math.sqrt(maxDist2 - dy2);
        const x0 = Math.max(xMin, Math.ceil(ax - spanX)), x1 = Math.min(xMax, Math.floor(ax + spanX));
        const ey = Math.exp(-dy2 * invReach2), row = y * R;
        for (let x = x0; x <= x1; x++) {
          const w = ey * ex[x - xMin], idx = row + x;
          sum[idx] += w; red[idx] += w * ar; green[idx] += w * ag; blue[idx] += w * ab;
        }
      }
    }
    for (let idx = 0; idx < size; idx++) {
      const s = sum[idx];
      if (!s) continue;
      const p = idx * 4;
      data[p] = red[idx] / s; data[p + 1] = green[idx] / s; data[p + 2] = blue[idx] / s;
      data[p + 3] = 135 * (1 - Math.exp(-s * .55));
    }
    c.putImageData(image, 0, 0);
  }

  const px = i => v.sx(artists[i].xy[0]), py = i => v.sy(artists[i].xy[1]), points = list => list.map(i => artists[i].xy);
  const radius = i => (2.5 + 5 * fame[i]) * Math.min(1, Math.max(.6, v.home / 560)) * Math.min(1.7, Math.max(1, v.zoomed() ** .5));
  const lit = i => (!only || artists[i].family === only) && (centre < 0 || only || i === centre || related.has(i));

  function draw(ctx) {
    const { W, H, cam, placed, free } = v, corner = -(SPAN - 1) / 2;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cloud, v.sx(corner), v.sy(corner), SPAN * cam.k, SPAN * cam.k);

    if (centre >= 0) {                                     // 从中心乐队连到相关乐队
      ctx.strokeStyle = 'rgba(94,74,128,.5)'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (const i of related) { ctx.moveTo(px(centre), py(centre)); ctx.lineTo(px(i), py(i)); }
      ctx.stroke();
    }
    for (const i of [...order].reverse()) {
      const x = px(i), y = py(i), r = radius(i);
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      ctx.globalAlpha = lit(i) ? 1 : .42;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
      ctx.fillStyle = COLOR[artists[i].family]; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const i of new Set([centre, hinted, v.hover])) if (i >= 0) {
      ctx.beginPath(); ctx.arc(px(i), py(i), radius(i) + 4, 0, 7); ctx.strokeStyle = PLUM; ctx.lineWidth = 2.5; ctx.stroke();
    }

    const label = (i, size, weight, must) => v.label({ text: artists[i].name, x: px(i), y: py(i), r: radius(i), i, size, weight, must, faint: !lit(i) });
    if (centre >= 0) label(centre, 19, 700, true);
    if (hinted >= 0 && hinted !== centre) label(hinted, 16, 700, true);
    for (const i of related) if (i !== hinted) label(i, 15, 600, false);
    if (v.zoomed() < 2.4) {                                  // 看全图时写分区名，放大后让位给乐队
      ctx.font = `600 ${W < 500 ? 15 : 19}px Georgia,Gelasio,"Songti SC","Hiragino Mincho ProN",serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const [zh, x, y] of regions) {
        const name = regionName(zh);
        const w = ctx.measureText(name).width, h = 24, a = v.sx(x), b = v.sy(y);
        const dy = [0, -26, 26, -52, 52].find(t => free(a - w / 2 - 6, b + t - h / 2, w + 12, h));
        if (dy === undefined) continue;
        placed.push({ x: a - w / 2 - 6, y: b + dy - h / 2, w: w + 12, h, i: -1 });
        ctx.fillStyle = 'rgba(253,251,253,.78)'; ctx.beginPath(); ctx.roundRect(a - w / 2 - 8, b + dy - h / 2 - 2, w + 16, h + 4, 14); ctx.fill();
        ctx.fillStyle = PLUM; ctx.fillText(name, a, b + dy + 1);
      }
      ctx.textAlign = 'start';
    }
    for (const i of order) if (i !== centre && i !== hinted && !related.has(i)) label(i, 13 + Math.round(3 * fame[i]), 400, false);
  }

  function hit(x, y) {
    const name = v.placed.find(p => p.i >= 0 && x >= p.x - 3 && x <= p.x + p.w + 3 && y >= p.y - 4 && y <= p.y + p.h + 4);
    if (name) return name.i;
    let best = -1, near = 16;
    artists.forEach((_, i) => { const d = Math.hypot(px(i) - x, py(i) - y); if (d < near) { near = d; best = i; } });
    return best;
  }
  const aim = () => centre < 0 ? v.whole() : v.fit(points([centre, ...related]), 3);
  const v = createView({
    box, canvas, tip, legend, describe, onPick, draw, hit, aim, deepest: 9,
    area: { x0: 0, y0: 0, x1: 1, y1: 1 }, home: (W, H, keep) => Math.min(W - 24, H - 24 - keep)
  });

  return {
    focus(i, others) {
      const next = others.filter(x => x !== i);
      if (i === centre && next.length === related.size && next.every(x => related.has(x))) return v.redraw();   // 只是换了语言，别挪动视野
      centre = i; related = new Set(next); hinted = -1; v.goTo(aim);
    },
    hint(i) { if (hinted !== i) { hinted = i; v.redraw(); } },
    filter(name) { only = name; v.redraw(); },
    zoom: v.zoom, whole() { v.goTo(v.whole); }
  };
}
