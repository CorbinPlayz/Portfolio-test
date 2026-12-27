/* The small crystal riding the timeline: it leans into the scroll, looks at what you point at,
   bounces to the radio and cheers when you start a project. */
(() => {
  'use strict';
  const gem = document.querySelector('[data-mascot]');
  if (!gem || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let angle = 0, speed = 0, lift = 0, up = 0, lastY = scrollY, last = performance.now(), look = 0, idle = performance.now() + 5000;
  const hop = (power) => { up += power; idle = performance.now() + 9000; };
  addEventListener('music:beat', (e) => hop(70 * e.detail));
  addEventListener('idea', () => { hop(190); speed += 900; });
  addEventListener('pointerover', (e) => {
    const t = e.target.closest?.('.thumb, .btn, .doors a');
    gem.classList.toggle('is-keen', Boolean(t));
    if (t && !gem.keen) hop(60);
    gem.keen = t;
  }, { passive: true });
  addEventListener('pointermove', (e) => { const r = gem.getBoundingClientRect(); look = clamp((e.clientX - r.left - r.width / 2) / innerWidth, -1, 1) * 22; }, { passive: true });
  document.addEventListener('click', (e) => { if (e.target.closest('.btn-primary, .btn-light')) { hop(230); speed += 1100; } });
  const step = (now) => {
    requestAnimationFrame(step);
    const dt = Math.min(.04, (now - last) / 1000); last = now;
    if (document.hidden) return;
    const v = scrollY - lastY; lastY = scrollY;
    if (now > idle) { hop(80); }
    speed += clamp(v, -80, 80) * 16; speed += ((look - angle) * 60 - speed * 6) * dt;
    angle += speed * dt; if (Math.abs(angle) > 360) angle %= 360;
    up -= 620 * dt; lift += up * dt; if (lift < 0) { lift = 0; up = up < -90 ? -up * .35 : 0; }
    gem.style.transform = `translateY(${(-lift).toFixed(1)}px) rotate(${angle.toFixed(1)}deg)`;
  };
  requestAnimationFrame(step);
})();
