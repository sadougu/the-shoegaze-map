// 世界地图：地形图上按城市放乐队。海岸线和国界在 world.js（build_world.py 生成），地形是 relief/ 里的图片，
// 目录在 relief.js（build_relief.py 生成），城市坐标在 ATLAS.places。
// 圆越大乐队越多；离得太近、画不下的城市先合成一个圆，放大后自动分开。空心圆表示只知道国家或州省。
// createGlobe(...) -> { show(地点编号数组), hint(地点编号或 -1), zoom(倍数), whole() }
function createGlobe({ box, canvas, tip, legend, world, relief, places, name, describe, onPick }) {
  const PLUM = '#5e4a80', ROSE = '#b0467c';
  const size = n => (4 + 2.7 * Math.sqrt(n)) * Math.min(1, Math.max(.72, v.W / 760));      // 窄屏上小一点
  const order = places.map((_, i) => i).filter(i => places[i].bands.length)
    .sort((a, b) => (places[a].level !== 'city') - (places[b].level !== 'city') || places[b].bands.length - places[a].bands.length || a - b);
  let chosen = new Set(), hinted = -1, groups = [];

  // gap 是保留的点之间至少隔多远；看全图时用粗略的一份，画得快
  const trace = (lines, close, gap) => {
    const full = new Path2D(), list = [];
    let gx0 = world.scale, gy0 = world.scale, gx1 = 0, gy1 = 0;
    for (const line of lines) {
      let x = line[0], y = line[1], px = x, py = y;
      const kept = [[x, y]];
      for (let i = 2; i < line.length; i += 2) {
        x += line[i]; y += line[i + 1];
        if (Math.abs(x - px) + Math.abs(y - py) >= gap || !close && i === line.length - 2) kept.push([px = x, py = y]);
      }
      if (close && kept.length < 3) continue;
      const path = new Path2D();
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      kept.forEach(([a, b], i) => {
        i ? path.lineTo(a, b) : path.moveTo(a, b);
        if (a < x0) x0 = a; if (a > x1) x1 = a;
        if (b < y0) y0 = b; if (b > y1) y1 = b;
      });
      if (close) path.closePath();
      full.addPath(path);
      list.push({ path, x0, y0, x1, y1 });
      if (x0 < gx0) gx0 = x0; if (x1 > gx1) gx1 = x1;
      if (y0 < gy0) gy0 = y0; if (y1 > gy1) gy1 = y1;
    }
    return { full, list, x0: Math.max(0, gx0), y0: Math.max(0, gy0), x1: Math.min(world.scale, gx1), y1: Math.min(world.scale, gy1) };
  };
  const outline = gap => ({ land: trace(world.land, true, gap), borders: trace(world.borders, false, gap) });
  const rough = outline(6), exact = outline(0);

  // ── 地形：先铺全图，放大后再盖上载入好的细图 ──
  const pictures = new Map();
  function picture(file) {                                 // 载入好了才返回；没有就去载入，好了重画
    let image = pictures.get(file);
    if (!image) {
      pictures.set(file, image = new Image());
      image.src = `relief/${file}.webp`;
      image.decode().then(() => { image.ready = true; back.stale = true; v.redraw(); }, () => pictures.delete(file));      // 没载入成功的，下次重画时再试
    }
    return image.ready ? image : null;
  }
  const tiles = relief.tiles.map(list => list.map(id => id.split('-').map(Number)));
  function terrain(ctx, d) {
    const { W, H, cam } = v, sx = x => v.sx(x) + EDGE, sy = y => v.sy(y) + EDGE, place = (image, x0, y0, x1, y1, bleed) => {
      const x = sx(x0), y = sy(y0);
      ctx.drawImage(image, x, y, sx(x1) - x + bleed, sy(y1) - y + bleed);                      // 多画一点，块之间不留缝
    };
    ctx.imageSmoothingQuality = 'high';
    const all = picture('0');
    if (all) place(all, 0, relief.top, 1, relief.bottom, 0);
    const pixels = cam.k * d, best = pixels > relief.widths[1] * 1.2 ? 2 : pixels > relief.widths[0] * 1.3 ? 1 : 0;
    for (let level = 1; level <= best; level++) {
      const side = relief.tile / relief.widths[level];
      for (const [i, j] of tiles[level - 1]) {
        if (sx((i + 1) * side) < 0 || sy((j + 1) * side) < 0 || sx(i * side) > W + 2 * EDGE || sy(j * side) > H + 2 * EDGE) continue;
        const file = `${level}-${i}-${j}`, image = level === best || pictures.has(file) ? picture(file) : null;
        if (image) place(image, i * side, j * side, (i + 1) * side, (j + 1) * side, .7);
      }
    }
  }

  function gather() {                                      // 从乐队最多的城市开始，把圆会叠在一起的并进来
    groups = [];
    for (const i of order) {
      const p = places[i], x = v.sx(p.x), y = v.sy(p.y), n = p.bands.length;
      const near = groups.find(g => Math.hypot(g.x - x, g.y - y) < Math.max(17, g.reach + size(n) * .7));
      if (near) { near.all.push(i); near.n += n; } else groups.push({ x, y, n, all: [i], reach: size(n) * .9 });      // reach 不随合并变大，免得滚雪球
    }
  }
  // 底图先画在 back 上，四周多画 EDGE 宽。拖动和缩放时直接挪动、拉伸它，停下来再按新的位置重画
  const EDGE = 140, back = { canvas: document.createElement('canvas'), cam: null, stale: true }, still = { timer: 0, now: true };
  function ground(ctx) {
    const { W, H, cam } = v, d = devicePixelRatio || 1, wide = Math.round((W + 2 * EDGE) * d), high = Math.round((H + 2 * EDGE) * d);
    if (back.canvas.width !== wide || back.canvas.height !== high) { back.canvas.width = wide; back.canvas.height = high; back.stale = true; }
    let r = back.cam ? cam.k / back.cam.k : 1, x = 0, y = 0;
    const locate = () => { x = v.sx(back.cam.x) - (W / 2 + EDGE) * r; y = v.sy(back.cam.y) - (H / 2 + EDGE) * r; };
    if (back.cam) locate();
    const same = back.cam && r === 1 && cam.x === back.cam.x && cam.y === back.cam.y;
    const covers = back.cam && r > .5 && r < 2.5 && x <= 0 && y <= 0 && x + (W + 2 * EDGE) * r >= W && y + (H + 2 * EDGE) * r >= H;
    if (back.stale || !same && (still.now || !covers)) {
      paint(back.canvas.getContext('2d'), d); back.cam = { ...cam }; back.stale = false; r = 1; locate();
    } else if (!same) {
      clearTimeout(still.timer);
      still.timer = setTimeout(() => { still.now = true; v.redraw(); }, 130);
    }
    still.now = false;
    ctx.drawImage(back.canvas, x, y, (W + 2 * EDGE) * r, (H + 2 * EDGE) * r);
  }
  const visible = (group, x0, y0, x1, y1) => {
    if (!group.list.length) return null;
    if (x0 <= group.x0 && y0 <= group.y0 && x1 >= group.x1 && y1 >= group.y1) return group.full;
    let first = null, out = null;
    for (const item of group.list) {
      if (item.x1 < x0 || item.x0 > x1 || item.y1 < y0 || item.y0 > y1) continue;
      if (!first) first = item.path;
      else {
        if (!out) { out = new Path2D(); out.addPath(first); }
        out.addPath(item.path);
      }
    }
    return out || first;
  };
  function paint(ctx, d) {
    const { W, H, cam } = v, k = cam.k / world.scale, { land, borders } = cam.k * d < 3600 ? rough : exact;
    const pad = 7 / k, x0 = -(v.sx(0) + EDGE) / k - pad, y0 = -(v.sy(0) + EDGE) / k - pad;
    const x1 = (W + EDGE - v.sx(0)) / k + pad, y1 = (H + EDGE - v.sy(0)) / k + pad;
    const seenLand = visible(land, x0, y0, x1, y1), seenBorders = visible(borders, x0, y0, x1, y1);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, back.canvas.width, back.canvas.height);
    ctx.save();
    if (seenLand || seenBorders) {
      ctx.setTransform(d * k, 0, 0, d * k, d * (v.sx(0) + EDGE), d * (v.sy(0) + EDGE));
      ctx.beginPath(); ctx.rect(0, 0, world.scale, world.scale); ctx.clip();
      if (seenLand) {
        ctx.lineJoin = 'round'; ctx.lineWidth = 7 / k; ctx.strokeStyle = '#ffffff4d'; ctx.stroke(seenLand);          // 近岸的浅水
        ctx.fillStyle = '#eceae6'; ctx.fill(seenLand, 'evenodd');
        ctx.save(); ctx.clip(seenLand, 'evenodd'); ctx.setTransform(d, 0, 0, d, 0, 0); terrain(ctx, d); ctx.restore();
        const far = v.zoomed() < 2.5;                          // 看全图时线画细一点，免得群岛糊成一片
        ctx.lineWidth = (far ? .5 : .9) / k; ctx.strokeStyle = far ? '#8f82a8' : '#85759f'; ctx.stroke(seenLand);
      }
      if (seenBorders) {
        ctx.lineWidth = .8 / k; ctx.strokeStyle = '#7564928c'; ctx.stroke(seenBorders);
      }
    }
    ctx.restore();
  }
  function draw(ctx) {
    const { W, H } = v;
    ground(ctx);

    gather();
    const on = g => g.all.some(i => chosen.has(i)), seen = groups.map((g, i) => ({ ...g, i })).filter(g => g.x > -40 && g.y > -40 && g.x < W + 40 && g.y < H + 40);
    for (const g of [...seen].reverse()) {
      const r = size(g.n), solid = places[g.all[0]].level === 'city', bright = !chosen.size || on(g);
      ctx.globalAlpha = bright ? 1 : .45;
      ctx.beginPath(); ctx.arc(g.x, g.y, r, 0, 7);
      ctx.fillStyle = solid ? ROSE : '#fdfbfde6'; ctx.strokeStyle = solid ? '#fff' : ROSE; ctx.lineWidth = 2; ctx.fill(); ctx.stroke();
      if (g.n > 1) {
        ctx.fillStyle = solid ? '#fff' : ROSE; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `700 ${Math.min(17, 9.5 + r * .28)}px "Hanken Grotesk",sans-serif`; ctx.fillText(g.n, g.x, g.y + .5); ctx.textAlign = 'start';
      }
      if (on(g) || g.i === v.hover || g.all.includes(hinted)) { ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(g.x, g.y, r + 4, 0, 7); ctx.strokeStyle = PLUM; ctx.lineWidth = 2.5; ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    const taken = g => { const r = size(g.n); v.placed.push({ x: g.x - r, y: g.y - r, w: 2 * r, h: 2 * r, i: -1 }); };        // 名字不压在圆上
    const write = (g, must) => v.label({ text: title(g), x: g.x, y: g.y, r: size(g.n), i: g.i, size: 13 + Math.min(4, Math.sqrt(g.n) * .6), weight: on(g) ? 700 : g.n > 5 ? 600 : 400, must, faint: chosen.size && !on(g) });
    // 选中的和最大的几个先写，可以压到旁边的小圆；其余的等小圆占好位置再写
    const first = seen.filter(g => on(g) || g.all.includes(hinted) || !chosen.size && g.n >= 20), rest = seen.filter(g => !first.includes(g));
    first.forEach(taken); first.sort((a, b) => b.n - a.n).forEach(g => write(g, on(g) || g.all.includes(hinted)));
    rest.forEach(taken); rest.sort((a, b) => b.n - a.n).forEach(g => write(g, false));
  }
  const title = g => name(g.all[0]) + (g.all.length > 1 ? ` +${g.all.length - 1}` : '');

  function hit(x, y) {
    const over = groups.findIndex(g => Math.hypot(g.x - x, g.y - y) < Math.max(14, size(g.n) + 3));
    if (over >= 0) return over;
    return v.placed.find(p => p.i >= 0 && x >= p.x - 3 && x <= p.x + p.w + 3 && y >= p.y - 4 && y <= p.y + p.h + 4)?.i ?? -1;
  }
  const points = list => [...list].map(i => [places[i].x, places[i].y]);
  // 选中的地点：放大到看得清周围，但不至于只剩一片空白；太近分不开的一组继续放大
  const aim = () => chosen.size ? v.fit(points(chosen), chosen.size > 1 ? 60 : places[[...chosen][0]].level === 'city' ? 16 : 4) : v.whole();
  const v = createView({
    box, canvas, tip, legend, draw, hit, aim, deepest: 70,
    describe: i => describe(groups[i].all, title(groups[i])), onPick: i => onPick([...groups[i].all]),
    area: { x0: 0, y0: world.top, x1: 1, y1: world.bottom }, home: (W, H) => Math.max(W, Math.min(H * 1.15, (W - 44) / .72))      // 窄屏放大一点，但洛杉矶到东京都要看得见
  });
  v.whole = () => ({ x: v.home > v.W ? .53 : .5, y: .335, k: v.home });          // 乐队多在北半球，取景偏北一点

  return {
    show(list) {
      const next = new Set(list), same = next.size === chosen.size && [...next].every(i => chosen.has(i));
      chosen = next; hinted = -1;
      if (same) v.redraw(); else v.goTo(aim);
    },
    hint(i) { if (hinted !== i) { hinted = i; v.redraw(); } },
    zoom: v.zoom, whole() { v.goTo(v.whole); }
  };
}
