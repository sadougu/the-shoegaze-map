// 两张地图共用的画布：取景、拖动、缩放、点选、提示框，以及不互相遮挡的文字。
//   options.draw(ctx, view)   画一帧；options.hit(x, y) -> 编号或 -1；options.onPick(编号)
//   options.area              内容的范围 { x0, y0, x1, y1 }；options.home(W, H) -> 看全图时的比例；options.deepest 最多放大几倍
//   options.aim() -> 镜头     自动取景；读者自己拖动或缩放后不再自动
function createView(options) {
  const { box, canvas, tip, legend, area, deepest } = options;
  const ctx = canvas.getContext('2d'),
    calm = matchMedia('(prefers-reduced-motion:reduce)');
  const v = {
    W: 0,
    H: 0,
    keep: 56,
    home: 500,
    cam: { x: 0.5, y: 0.5, k: 500 },
    hover: -1,
    placed: [],
  };
  let pending = 0,
    flight = 0,
    goal = null;

  v.sx = (x) => (x - v.cam.x) * v.cam.k + v.W / 2;
  v.sy = (y) => (y - v.cam.y) * v.cam.k + v.H / 2;
  v.zoomed = () => v.cam.k / v.home;
  v.redraw = () => {
    pending ||= requestAnimationFrame(frame);
  };

  // ── 文字：先占先得，按钮和图例占的地方不写字 ──
  v.free = (x, y, w, h) =>
    x > 4 &&
    y > 4 &&
    x + w < v.W - 4 &&
    y + h < v.H - 4 &&
    v.placed.every((p) => x > p.x + p.w + 5 || x + w + 5 < p.x || y > p.y + p.h || y + h < p.y);
  // 在圆点的右、左、上、下找空位写名字；must 表示没有空位也要写
  v.label = ({ text, x, y, r, i, size, weight, must, faint }) => {
    ctx.font = `${weight} ${size}px "Hanken Grotesk","Hiragino Sans","PingFang SC",sans-serif`;
    const w = ctx.measureText(text).width,
      h = size * 1.25,
      gap = r + 5;
    let spot = [
      [x + gap, y - h / 2],
      [x - gap - w, y - h / 2],
      [x - w / 2, y - gap - h],
      [x - w / 2, y + gap],
    ].find(([a, b]) => v.free(a, b, w, h));
    if (!spot && must && x > 0 && y > 0 && x < v.W && y < v.H)
      spot = [
        Math.min(Math.max(x + gap, 4), v.W - w - 4),
        Math.min(Math.max(y - h / 2, 4), v.H - v.keep - h),
      ];
    if (!spot) return;
    v.placed.push({ x: spot[0], y: spot[1], w, h, i });
    ctx.globalAlpha = faint && !must ? 0.78 : 1;
    ctx.lineJoin = 'round';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#f3f1fbe6';
    ctx.lineWidth = 4;
    ctx.strokeText(text, spot[0], spot[1] + h / 2);
    ctx.fillStyle = '#373247';
    ctx.fillText(text, spot[0], spot[1] + h / 2);
    ctx.globalAlpha = 1;
  };
  function frame() {
    pending = 0;
    const d = devicePixelRatio || 1;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, v.W, v.H); // 底图是 CSS 里的水面
    v.placed = [
      { x: v.W - 62, y: 0, w: 62, h: 215, i: -1 },
      { x: 0, y: v.H - v.keep, w: v.W, h: v.keep, i: -1 },
    ];
    options.draw(ctx, v);
  }

  // ── 镜头 ──
  const between = (x, low, high) => Math.min(high, Math.max(low, x));
  const clamp = (c) => ({
    x: between(c.x, area.x0, area.x1),
    y: between(c.y, area.y0, area.y1),
    k: between(c.k, v.home * 0.7, v.home * deepest),
  });
  function zoom(f, x = v.W / 2, y = v.H / 2) {
    // 以指针所在处为中心
    const { cam } = v,
      k = between(cam.k * f, v.home * 0.7, v.home * deepest);
    return clamp({
      x: cam.x + (x - v.W / 2) * (1 / cam.k - 1 / k),
      y: cam.y + (y - v.H / 2) * (1 / cam.k - 1 / k),
      k,
    });
  }
  function fly(to) {
    cancelAnimationFrame(flight);
    if (calm.matches || document.hidden) {
      v.cam = to;
      return v.redraw();
    }
    const from = { ...v.cam },
      t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / 450),
        e = 1 - (1 - t) ** 3;
      v.cam = {
        x: from.x + (to.x - from.x) * e,
        y: from.y + (to.y - from.y) * e,
        k: from.k * (to.k / from.k) ** e,
      };
      v.redraw();
      if (t < 1) flight = requestAnimationFrame(step);
    };
    flight = requestAnimationFrame(step);
  }
  // 让这些点都进画面，左右留出写名字的地方
  v.fit = (points, limit) => {
    const xs = points.map((p) => p[0]),
      ys = points.map((p) => p[1]),
      { W, H, keep, home } = v;
    const w = Math.max(...xs) - Math.min(...xs),
      h = Math.max(...ys) - Math.min(...ys);
    const k = Math.max(
      home * 0.8,
      Math.min(
        (W - Math.min(190, W * 0.4)) / Math.max(w, 1e-6),
        (H - 130 - keep) / Math.max(h, 1e-6),
        home * limit
      )
    );
    return {
      x: (Math.max(...xs) + Math.min(...xs)) / 2,
      y: (Math.max(...ys) + Math.min(...ys)) / 2 + keep / 2 / k,
      k,
    };
  };
  v.whole = () => ({
    x: (area.x0 + area.x1) / 2,
    y: (area.y0 + area.y1) / 2 + v.keep / 2 / v.home,
    k: v.home,
  });
  v.goTo = (next) => {
    goal = next;
    if (v.W) fly(next());
  }; // next 是函数：窗口大小变了会重新取景
  v.zoom = (f) => {
    goal = null;
    fly(zoom(f));
  };

  // ── 指针 ──
  const at = (e) => {
    const b = canvas.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };
  function point(i, x = 0, y = 0) {
    if (i !== v.hover) {
      v.hover = i;
      canvas.style.cursor = i >= 0 ? 'pointer' : '';
      v.redraw();
    }
    tip.hidden = i < 0;
    if (i < 0) return;
    options.describe(i).forEach((text, k) => {
      tip.children[k].textContent = text;
    });
    tip.style.left = Math.max(8, Math.min(x + 14, v.W - tip.offsetWidth - 8)) + 'px';
    tip.style.top = (y + 20 + tip.offsetHeight > v.H ? y - tip.offsetHeight - 12 : y + 20) + 'px';
  }
  const fingers = new Map();
  let travel = 0;
  canvas.addEventListener('pointerdown', (e) => {
    fingers.set(e.pointerId, at(e));
    travel = 0;
    canvas.setPointerCapture(e.pointerId);
    cancelAnimationFrame(flight);
  });
  canvas.addEventListener('pointermove', (e) => {
    const now = at(e),
      was = fingers.get(e.pointerId);
    if (!was) {
      if (e.pointerType !== 'touch') point(options.hit(...now), ...now);
      return;
    }
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
    if (other)
      v.cam = zoom(
        Math.hypot(now[0] - other[0], now[1] - other[1]) /
          Math.max(1, Math.hypot(was[0] - other[0], was[1] - other[1])),
        ...other
      );
    else
      v.cam = clamp({
        ...v.cam,
        x: v.cam.x - (now[0] - was[0]) / v.cam.k,
        y: v.cam.y - (now[1] - was[1]) / v.cam.k,
      });
    travel += Math.hypot(now[0] - was[0], now[1] - was[1]);
    fingers.set(e.pointerId, now);
    if (travel > 5) {
      goal = null;
      point(-1);
    }
    v.redraw();
  });
  const lift = (e) => {
    if (!fingers.delete(e.pointerId)) return;
    if (e.type === 'pointerup' && travel < 6 && !fingers.size) {
      const i = options.hit(...at(e));
      if (i >= 0) {
        point(-1);
        options.onPick(i);
      }
    }
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('pointerleave', () => point(-1));
  canvas.addEventListener(
    'wheel',
    (e) => {
      // 夹在页面中间时不抢滚轮，按住 Ctrl / ⌘ 才缩放
      if (
        !box.matches('.full') &&
        !(matchMedia('(min-width:1000px)').matches && !document.body.matches('.home')) &&
        !e.ctrlKey &&
        !e.metaKey
      )
        return;
      e.preventDefault();
      cancelAnimationFrame(flight);
      goal = null;
      v.cam = zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), ...at(e));
      point(-1);
      v.redraw();
    },
    { passive: false }
  );
  canvas.addEventListener('keydown', (e) => {
    const s = 60 / v.cam.k,
      step = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (step) v.cam = clamp({ ...v.cam, x: v.cam.x + step[0], y: v.cam.y + step[1] });
    else if (e.key === '+' || e.key === '=') v.cam = zoom(1.4);
    else if (e.key === '-') v.cam = zoom(1 / 1.4);
    else return;
    e.preventDefault();
    goal = null;
    v.redraw();
  });

  const watch = new ResizeObserver(() => {
    const wide = v.zoomed();
    if (!v.W) goal ||= options.aim;
    v.W = canvas.clientWidth;
    v.H = canvas.clientHeight;
    if (!v.W || !v.H) return; // 所在的页面没有显示
    v.keep = legend.offsetHeight + 20;
    const d = devicePixelRatio || 1;
    canvas.width = Math.round(v.W * d);
    canvas.height = Math.round(v.H * d);
    v.home = options.home(v.W, v.H, v.keep);
    cancelAnimationFrame(flight);
    v.cam = goal ? goal() : { ...v.cam, k: v.home * wide };
    frame();
  });
  watch.observe(canvas);
  watch.observe(legend);
  document.fonts?.ready.then(v.redraw);
  return v;
}
