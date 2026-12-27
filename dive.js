/* The opening scene, driven by the scroll and fully reversible:
   the crystal comes to you, you fall in, it cracks, it bursts, and the pieces land as the video cards.
   crystal.js starts it, so without WebGL (or with reduced motion) the page simply scrolls. */
(() => {
  'use strict';
  const root = document.documentElement;
  const BURST = .58;
  const Dive = window.Dive = { p: 0, on: false, BURST, frame: null };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const hero = document.querySelector('.hero'), stage = document.querySelector('.hero-stage');

  /* where each card starts when the crystal bursts, as a share of the window */
  const POSE = [
    { x: .34, y: .52, s: .74, z: -24, rx: 22, ry: -34, cut: [[14, 6], [52, 0], [96, 12], [100, 58], [84, 96], [46, 100], [8, 84], [0, 40]] },
    { x: .66, y: .34, s: .92, z: 24, rx: -24, ry: 30, cut: [[4, 22], [46, 4], [88, 0], [94, 46], [100, 88], [56, 94], [18, 100], [10, 60]] },
    { x: .60, y: .74, s: .86, z: 17, rx: 28, ry: 26, cut: [[20, 0], [60, 10], [100, 4], [90, 50], [96, 100], [50, 88], [0, 96], [12, 44]] },
    { x: .30, y: .24, s: .66, z: -38, rx: -20, ry: -30, cut: [[8, 14], [50, 0], [92, 8], [100, 52], [88, 92], [48, 100], [6, 90], [0, 50]] },
  ];
  const SQUARE = [[0, 0], [50, 0], [100, 0], [100, 50], [100, 100], [50, 100], [0, 100], [0, 50]];

  Dive.start = (api) => {
    if (!hero || !stage || root.hasAttribute('data-preview')) return;
    const shell = stage.querySelector('.shell');
    const dock = document.querySelector('[data-dock]');
    const cards = [...document.querySelectorAll('[data-shard]')].slice(0, POSE.length);
    let pin = 0, len = 1, sp = 0, view = 0, width = 0, spots = [], pieces = [], last = 0, seenY = -1, tidy = true, drew = false;

    const layout = () => {
      view = innerHeight - (dock?.offsetHeight || 0);
      const tall = stage.offsetHeight;
      pin = Math.max(0, tall - view);
      len = innerHeight * (innerWidth > 900 ? 2.3 : 1.7);
      stage.style.top = `${-pin}px`;
      hero.style.height = `${tall + len}px`;
      hero.style.marginBottom = `${-(tall - pin)}px`;
      pieces = window.Shards.cells(innerWidth, innerHeight, innerWidth > 900 ? 46 : 22);
      cards.forEach((c) => { c.style.transform = ''; });
      spots = cards.map((c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, w: r.width }; });
      seenY = -1;
    };

    const land = () => {
      if (sp >= .999) {
        if (!tidy) cards.forEach((c) => { c.style.transform = c.style.clipPath = c.style.opacity = ''; c.classList.remove('is-flying'); });
        tidy = true; return;
      }
      tidy = false;
      cards.forEach((c, i) => {
        const pose = POSE[i], spot = spots[i];
        c.classList.add('is-flying');
        if (sp < BURST) { c.style.opacity = '0'; return; }
        const start = BURST + .03 + [0, .035, .055, .07][i];
        const t = clamp((sp - start) / (.985 - start - (3 - i) * .012), 0, 1);
        const e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
        const drift = clamp((sp - BURST) / .2, 0, 1);              // keeps tumbling outward before it turns for home
        const k = 1 - e;
        const x = lerp(innerWidth * (.5 + (pose.x - .5) * (.35 + drift * .65)), spot.x, e) - spot.x;
        const y = lerp(innerHeight * (.5 + (pose.y - .5) * (.35 + drift * .65)), spot.y - scrollY, e) - (spot.y - scrollY);
        const s = lerp(pose.s * (.55 + drift * .45), 1, e) + Math.sin(e * Math.PI) * .12;
        c.style.opacity = clamp((sp - BURST) / .025, 0, 1).toFixed(3);
        c.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) perspective(1100px) rotateX(${(pose.rx * k * (1.3 - drift * .3)).toFixed(1)}deg) rotateY(${(pose.ry * k * (1.5 - drift * .5)).toFixed(1)}deg) rotateZ(${(pose.z * k).toFixed(1)}deg) scale(${s.toFixed(3)})`;
        const q = clamp((e - .35) / .6, 0, 1);
        c.style.clipPath = q >= 1 ? '' : `polygon(${pose.cut.map((v, n) => `${lerp(v[0], SQUARE[n][0], q).toFixed(1)}% ${lerp(v[1], SQUARE[n][1], q).toFixed(1)}%`).join(', ')})`;
      });
    };

    const tick = (now) => {
      requestAnimationFrame(tick);
      const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
      const raw = clamp((scrollY - pin) / (len - 60), 0, 1);
      const before = sp;
      sp += (raw - sp) * (1 - Math.exp(-dt * 13));
      if (Math.abs(raw - sp) < .0006) sp = raw;
      if (sp === before && scrollY === seenY) return;
      seenY = scrollY; Dive.p = sp;

      const gone = clamp(sp / .17, 0, 1);
      shell.style.opacity = (1 - gone).toFixed(3);
      shell.style.transform = gone ? `scale(${(1 + gone * gone * .35).toFixed(3)})` : '';
      shell.style.visibility = gone >= 1 ? 'hidden' : '';
      hero.classList.toggle('is-burst', sp >= BURST);
      root.classList.toggle('is-inside', sp > .24 && sp < BURST);
      window.Music?.muffle?.(sp > .2 && sp < BURST ? clamp((sp - .2) / .12, 0, 1) : 0);

      const crossed = (before < BURST) !== (sp < BURST);
      if (sp >= BURST && sp < 1 && (!Dive.frame || crossed)) Dive.frame = api.snap(BURST - .001);
      if (crossed && sp >= BURST && sp - before < .3) window.Sound?.play('shatter', .5);
      if (before < .27 && sp >= .27 && sp - before < .3) window.Sound?.play('dive', .45);
      const a = (sp - BURST) / .36;
      const flash = sp < BURST ? clamp((sp - BURST + .022) / .022, 0, 1) * .5 : clamp(1 - a / .16, 0, 1) * .5;
      if (Dive.frame && a >= 0 && a < 1) window.Shards.paint((ctx, w, h) => {
        drew = true;
        window.Shards.draw(ctx, Dive.frame, pieces, a, { w, h });
        if (flash) { ctx.fillStyle = `rgba(226, 205, 255, ${flash.toFixed(3)})`; ctx.fillRect(0, 0, w, h); }
      });
      else if (flash > 0 && sp < BURST && sp > .5) window.Shards.paint((ctx, w, h) => { drew = true; ctx.fillStyle = `rgba(226, 205, 255, ${flash.toFixed(3)})`; ctx.fillRect(0, 0, w, h); });
      else if (drew) { window.Shards.wipe(); drew = false; }
      land();
    };

    Dive.on = true;
    root.classList.add('dive');
    layout(); width = innerWidth;
    let timer;
    const again = () => { clearTimeout(timer); timer = setTimeout(() => { if (innerWidth !== width || innerWidth > 900) { width = innerWidth; layout(); } }, 160); };
    addEventListener('resize', again);
    new ResizeObserver(again).observe(stage);
    document.querySelectorAll('[data-shard] img').forEach((i) => i.addEventListener('load', again));
    requestAnimationFrame(tick);
    Dive.centre = () => ({ y: pin + view / 2, view });
  };
})();
