/* The visitor's idea: typed in the hero, etched into the crystal and filled into the email.
   Also the ending: the crystal's pieces fly back together in the contact section. */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 60);

  let kept = '';
  try { kept = clean(sessionStorage.getItem('idea')); } catch { /* private mode */ }
  const form = $('[data-idea-form]'), input = form && $('input', form);
  const mails = [...document.querySelectorAll('a[href^="mailto:"][href*="subject="]')].map((a) => ({ a, href: a.getAttribute('href') }));
  const Idea = window.Idea = { text: form ? kept : '' };
  const show = () => {
    if (input && !input.value) input.value = Idea.text;
    mails.forEach(({ a, href }) => a.setAttribute('href', Idea.text ? `${href}&body=${encodeURIComponent(`Hi! My video is about: ${Idea.text}\n\n`)}` : href));
  };
  show();
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    Idea.text = clean(input.value);
    try { sessionStorage.setItem('idea', Idea.text); } catch { /* private mode */ }
    show();
    dispatchEvent(new CustomEvent('idea', { detail: { text: Idea.text } }));
    if (!Idea.text) input.focus();
    $('[data-idea-note]', form).textContent = Idea.text ? 'It’s in the crystal. Scroll to follow it in.' : '';
  });

  /* ---------- the crystal puts itself back together ---------- */
  const spot = $('[data-gem-end]');
  if (!spot || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let pieces, portrait, was = 1, active = false;
  const gather = () => {
    requestAnimationFrame(gather);
    const gem = window.Crystal;
    const r = spot.getBoundingClientRect();
    if (!gem || !gem.place().finale || r.top > innerHeight * 1.3 || r.bottom < -200) {
      if (active) { active = false; was = 1; gem.gather = 0; window.Shards.wipe(); }   // left mid-flight: take the pieces along
      return;
    }
    const amount = clamp((r.top + r.height * .5 - innerHeight * .68) / (innerHeight * .42), 0, 1);
    if (amount === was && !(amount > 0 && amount < 1)) return;
    if ((amount > 0 && was === 0) || !portrait) { portrait = gem.portrait(); pieces = window.Shards.solid(portrait, window.Shards.cells(640, 800, 34, 21)); }
    gem.gather = amount;
    if (amount > 0) {
      active = true;
      const at = gem.place(), k = at.r / 300;
      window.Shards.paint((c) => { c.save(); c.translate(at.x - 320 * k, at.y - 400 * k); c.scale(k, k); window.Shards.draw(c, portrait, pieces, amount * .97, { w: 640, h: 800, reach: 1.5, edge: '' }); c.restore(); });
    } else if (active) { active = false; window.Shards.wipe(); if (was > 0) { gem.cheer(); window.Sound?.play('rebuild', .35); } }
    was = amount;
  };
  requestAnimationFrame(gather);
})();
