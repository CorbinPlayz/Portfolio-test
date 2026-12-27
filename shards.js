/* Breaks a picture into glass and flies the pieces. amount 0 = whole, 1 = gone. Runs backwards just as well. */
(() => {
  'use strict';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const random = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  /* Voronoi cells: start from the whole rectangle and cut it halfway to every other point. */
  const cells = (w, h, n, seed = 7) => {
    const r = random(seed);
    const pts = Array.from({ length: n }, () => {                 // denser near the point of impact
      const a = r() * 6.283, d = r() ** .75 * .75;
      return [clamp(w * (.5 + Math.cos(a) * d), 2, w - 2), clamp(h * (.5 + Math.sin(a) * d), 2, h - 2)];
    });
    return pts.map((p, i) => {
      let poly = [[0, 0], [w, 0], [w, h], [0, h]];
      pts.forEach((q, j) => {
        if (i === j || !poly.length) return;
        const nx = q[0] - p[0], ny = q[1] - p[1], c = (q[0] ** 2 + q[1] ** 2 - p[0] ** 2 - p[1] ** 2) / 2;
        const side = (v) => v[0] * nx + v[1] * ny - c;
        const out = [];
        poly.forEach((v, k) => {
          const u = poly[(k + 1) % poly.length], a = side(v), b = side(u);
          if (a <= 0) out.push(v);
          if (a * b < 0) { const t = a / (a - b); out.push([v[0] + (u[0] - v[0]) * t, v[1] + (u[1] - v[1]) * t]); }
        });
        poly = out;
      });
      if (poly.length < 3) return null;
      const xs = poly.map((v) => v[0]), ys = poly.map((v) => v[1]);
      const x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys);
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const dx = (cx - w / 2) / w, dy = (cy - h / 2) / h, d = Math.hypot(dx, dy) || .01;
      return { poly, x0, y0, bw: x1 - x0, bh: y1 - y0, cx, cy, dx: dx / d, dy: dy / d, d, near: r(), spin: r() * 2 - 1, flip: r() * 2 - 1, far: .45 + r() * .75 };
    }).filter(Boolean).sort((a, b) => a.near - b.near);
  };

  /* keep only the pieces that have something in them */
  const solid = (img, list) => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 80; const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, 64, 80); const d = x.getImageData(0, 0, 64, 80).data;
    const w = Math.max(...list.map((s) => s.x0 + s.bw)), h = Math.max(...list.map((s) => s.y0 + s.bh));
    return list.filter((s) => [[s.cx, s.cy], ...s.poly.map((v) => [(v[0] + s.cx) / 2, (v[1] + s.cy) / 2])].some(([a, b]) => d[(Math.min(79, Math.floor(b / h * 80)) * 64 + Math.min(63, Math.floor(a / w * 64))) * 4 + 3] > 200));
  };

  const draw = (ctx, img, list, amount, { x = 0, y = 0, w, h, reach = 1, edge = 'rgba(235, 220, 255, .85)' }) => {
    const kx = img.width / w, ky = img.height / h;
    list.forEach((s) => {
      const wait = s.d * .22;                                     // the break travels outward from the impact
      const a = clamp((amount - wait) / (1 - wait), 0, 1);
      const alpha = 1 - clamp((a - .62) / .38, 0, 1);
      if (alpha <= 0) return;
      const out = 1 - (1 - a) ** 2.4;
      const size = 1 + out * s.near * 1.7 * reach;
      const px = x + s.cx + s.dx * s.far * out * w * .62 * reach;
      const py = y + s.cy + s.dy * s.far * out * h * .62 * reach + a * a * h * .16;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(px, py);
      ctx.rotate(s.spin * out * 2.1);
      ctx.scale(size * Math.cos(s.flip * out * 2.6), size);
      ctx.translate(-s.cx, -s.cy);
      ctx.beginPath();
      s.poly.forEach((v, i) => (i ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1])));
      ctx.closePath();
      ctx.save(); ctx.clip();
      ctx.drawImage(img, s.x0 * kx, s.y0 * ky, Math.max(1, s.bw * kx), Math.max(1, s.bh * ky), s.x0, s.y0, s.bw, s.bh);
      const shine = Math.max(0, Math.sin(s.flip * out * 5 + s.near * 6)) * Math.min(1, a * 6);
      if (shine > .05) { ctx.fillStyle = `rgba(225, 200, 255, ${(shine * .38).toFixed(2)})`; ctx.fillRect(s.x0, s.y0, s.bw, s.bh); }
      ctx.restore();
      if (a > 0 && edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1.4 / size; ctx.stroke(); }
      ctx.restore();
    });
  };

  /* one full-window canvas shared by the opening burst and the rebuild at the end */
  const canvas = document.querySelector('[data-shards]');
  const ctx = canvas?.getContext('2d');
  let W = 0, H = 0, dirty = false;
  const size = () => { if (!canvas) return; W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W; canvas.height = H; };
  size(); addEventListener('resize', size);
  const wipe = () => { if (dirty) { ctx.clearRect(0, 0, canvas.width, canvas.height); dirty = false; } };
  const paint = (fn) => { if (!ctx) return; ctx.clearRect(0, 0, canvas.width, canvas.height); dirty = true; fn(ctx, W, H); };

  /* breaking glass, made on the spot: a noise crack and a few falling pings */
  let ac;
  const smash = () => {
    if (!window.Sound?.on() || !navigator.userActivation?.hasBeenActive) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ac = ac || new Ctx(); ac.resume().catch(() => {});
    const t = ac.currentTime, out = ac.createGain(); out.gain.value = .22; out.connect(ac.destination);
    const noise = ac.createBufferSource(), buf = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 5;
    noise.buffer = buf;
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2400;
    noise.connect(hp); hp.connect(out); noise.start(t);
    for (let i = 0; i < 9; i += 1) {
      const o = ac.createOscillator(), g = ac.createGain(), s = t + .02 + Math.random() * .4;
      o.frequency.value = 2200 + Math.random() * 4200;
      g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(.16, s + .004); g.gain.exponentialRampToValueAtTime(.0001, s + .3);
      o.connect(g); g.connect(out); o.start(s); o.stop(s + .32);
    }
  };

  window.Shards = { cells, solid, draw, paint, wipe, smash };
})();
