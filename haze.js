// 雾：把曲风地图的云铺成整页的天空，再给每支乐队、每首歌画一张“星座封面”。
// 颜色和形状都来自地图上的真实位置，不是随机的：天空是这支乐队周围的那片云，封面上的星是和它相似的乐队。
//   createHaze({ sky, cover, cloud, span, color, artists }) -> { at(艺人或 -1, 相关艺人) }，-1 是看整张地图
function createHaze({ sky, cover, cloud, span, color, artists }) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  sky.width = sky.height = 640;                              // 先放大一次，再由 CSS 放大到整页，免得看出格子
  const spread = () => { const above = sky.getContext('2d'); above.imageSmoothingQuality = 'high'; above.drawImage(cloud, 0, 0, 640, 640); };
  spread();
  sky.addEventListener('contextrestored', spread); cover.addEventListener('contextrestored', () => draw());      // 见 view.js
  cloud.addEventListener('contextrestored', () => { spread(); draw(); });                 // 云自己也会丢，它画好了再画一遍
  let centre = -1, others = [], over = null;

  // 离得最近的先连，连成一棵树：像星座，而不是一把放射线
  function strokes(ids) {
    const far = (a, b) => Math.hypot(artists[a].xy[0] - artists[b].xy[0], artists[a].xy[1] - artists[b].xy[1]);
    const tied = [ids[0]], loose = new Set(ids.slice(1)), out = [];
    while (loose.size) {
      let best = [Infinity];
      for (const a of tied) for (const b of loose) { const d = far(a, b); if (d < best[0]) best = [d, a, b]; }
      out.push(best.slice(1)); tied.push(best[2]); loose.delete(best[2]);
    }
    return out;
  }

  function draw() {
    const W = cover.clientWidth, H = cover.clientHeight, d = devicePixelRatio || 1;
    if (!W || !H || centre < 0) return;
    cover.width = Math.round(W * d); cover.height = Math.round(H * d);
    const ctx = cover.getContext('2d'), ids = [centre, ...others];
    ctx.scale(d, d);
    // 取景：星座放在右边，左边留给标题
    const xs = ids.map(i => artists[i].xy[0]), ys = ids.map(i => artists[i].xy[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), room = Math.min(W * .56, 520);
    const k = Math.min(room / Math.max(x1 - x0, .02), (H - 64) / Math.max(y1 - y0, .02), H / .13);
    const left = W - room / 2 - 34, sx = x => (x - (x0 + x1) / 2) * k + left, sy = y => (y - (y0 + y1) / 2) * k + H / 2;
    const hue = color[artists[centre].family];

    const base = ctx.createLinearGradient(0, 0, W, H);
    base.addColorStop(0, '#f6effa'); base.addColorStop(1, '#dcd8f0');
    ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingQuality = 'high';
    const corner = -(span - 1) / 2, wide = Math.max(k, W / .5);                 // 云放得比星座更开，颜色才会散
    for (let n = 0; n < 2; n++) ctx.drawImage(cloud, left - (artists[centre].xy[0] - corner) * wide, H / 2 - (artists[centre].xy[1] - corner) * wide, span * wide, span * wide);
    const glow = (x, y, r, ink, alpha) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, ink); g.addColorStop(1, ink.slice(0, 7) + '00'); ctx.globalAlpha = alpha; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.globalAlpha = 1; };
    const X = sx(artists[centre].xy[0]), Y = sy(artists[centre].xy[1]);
    glow(X, Y, H * .75, hue, .5); glow(X, Y, H * .5, '#ffffff', .8);

    ctx.fillStyle = '#ffffffa6';                             // 同一片天空里的其他乐队，淡淡的
    artists.forEach((a, i) => { const x = sx(a.xy[0]), y = sy(a.xy[1]); if (x > 0 && y > 0 && x < W && y < H && !ids.includes(i)) { ctx.beginPath(); ctx.arc(x, y, 1.1, 0, 7); ctx.fill(); } });
    ctx.strokeStyle = '#ffffffd9'; ctx.lineWidth = 1;
    for (const [a, b] of strokes(ids)) { ctx.beginPath(); ctx.moveTo(sx(artists[a].xy[0]), sy(artists[a].xy[1])); ctx.lineTo(sx(artists[b].xy[0]), sy(artists[b].xy[1])); ctx.stroke(); }
    for (const i of others) {
      const x = sx(artists[i].xy[0]), y = sy(artists[i].xy[1]);
      glow(x, y, 13, '#ffffff', .9); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = '#fff';                                // 这支乐队是最亮的一颗，带十字光芒
    for (const [dx, dy] of [[26, 0], [0, 26]]) { const g = ctx.createLinearGradient(X - dx, Y - dy, X + dx, Y + dy); g.addColorStop(0, '#ffffff00'); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, '#ffffff00'); ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(X - dx, Y - dy); ctx.lineTo(X + dx, Y + dy); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X, Y, 5, 0, 7); ctx.fill();
    ctx.fillStyle = hue; ctx.beginPath(); ctx.arc(X, Y, 2.6, 0, 7); ctx.fill();
  }
  new ResizeObserver(draw).observe(cover);

  return {
    at(i, related = [], spot = null) {                       // spot：分区页给的位置
      const next = [...new Set(related)].filter(x => x !== i), moved = i !== centre;
      if (!moved && next.length === others.length && next.every((x, n) => x === others[n]) && !spot && !over) return;      // 只是换了语言
      centre = i; others = next; over = spot;
      const [x, y] = spot || (i < 0 ? [.5, .5] : artists[i].xy);
      sky.style.transform = `translate(-50%,-50%) scale(${spot ? 1.7 : i < 0 ? 1 : 2.3}) translate(${(.5 - x) * 100}vmax,${(.5 - y) * 100}vmax)`;
      draw();
      if (moved && i >= 0 && !calm.matches) cover.animate([{ opacity: 0, filter: 'blur(18px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 900, easing: 'ease-out' });
    }
  };
}
