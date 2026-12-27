/* The ending: the pieces fly back into a crystal, and it plays a trailer starring the visitor's idea,
   cut from the studio's clips and from this visit. Drawn, scored and recorded in the browser; nothing is sent. */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 60);

  /* ---------- the idea, shared by both forms ---------- */
  let kept = '';
  try { kept = clean(sessionStorage.getItem('idea')); } catch { /* private mode */ }
  const Idea = window.Idea = {
    text: kept,
    set(t) {
      Idea.text = clean(t);
      try { sessionStorage.setItem('idea', Idea.text); } catch { /* private mode */ }
      show();
      dispatchEvent(new CustomEvent('idea', { detail: { text: Idea.text } }));
    },
  };
  const mails = $$('a[href^="mailto:"][href*="subject="]').map((a) => ({ a, href: a.getAttribute('href') }));
  const show = () => {
    $$('[data-idea-form] input').forEach((i) => { if (document.activeElement !== i || !i.value) i.value = Idea.text; });
    mails.forEach(({ a, href }) => a.setAttribute('href', Idea.text ? `${href}&body=${encodeURIComponent(`Hi! My video is about: ${Idea.text}\n\n`)}` : href));
  };
  show();

  /* ---------- what the visit remembers, in memory only ---------- */
  const Visit = window.Visit = { path: [], seen: new Map(), since: Date.now() };
  let lastPoint = 0;
  addEventListener('pointermove', (e) => {
    if (e.timeStamp - lastPoint < 60) return; lastPoint = e.timeStamp;
    Visit.path.push([e.clientX / innerWidth, e.clientY / innerHeight]);
    if (Visit.path.length > 240) Visit.path.splice(0, 60);
  }, { passive: true });
  const note = (src, n) => { if (src) Visit.seen.set(src, (Visit.seen.get(src) || 0) + n); };
  $$('.thumb[data-preview]').forEach((t) => {
    let from = 0;
    t.addEventListener('pointerenter', () => { from = Date.now(); });
    t.addEventListener('pointerleave', () => { if (Date.now() - from > 500) note(t.dataset.preview, Date.now() - from); });
    t.addEventListener('click', () => note(t.dataset.preview, 9000));
  });

  const heroForm = $('.hero [data-idea-form]');
  heroForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = clean($('input', heroForm).value);
    if (!text) { $('input', heroForm).focus(); return; }
    Idea.set(text);
    $('[data-idea-note]', heroForm).textContent = 'It’s in the crystal. Scroll to follow it in.';
  });

  const end = $('[data-premiere]');
  if (!end) return;
  const screen = $('[data-screen]', end), canvas = $('[data-trailer]', end), ctx = canvas.getContext('2d');
  const form = $('[data-idea-form]', end), says = $('[data-trailer-note]', end), after = $('[data-after]', end);
  const save = $('[data-save]', end), again = $('[data-again]', end);
  const W = canvas.width, H = canvas.height, brand = end.dataset.brand;
  let clips = [];
  try { clips = JSON.parse(end.dataset.clips); } catch { /* none */ }

  /* ---------- the crystal puts itself back together ---------- */
  if (!still) {
    let pieces, portrait, was = 1, active = false;
    const gather = () => {
      requestAnimationFrame(gather);
      const gem = window.Crystal;
      if (!gem || !gem.place().finale) return;
      const r = screen.getBoundingClientRect();
      if (r.top > innerHeight * 1.3 || r.bottom < -200) return;
      const amount = clamp((r.top + r.height * .5 - innerHeight * .68) / (innerHeight * .42), 0, 1);
      if (amount === was && !(amount > 0 && amount < 1)) return;
      if (amount > 0 && was === 0 || !portrait) { portrait = gem.portrait(); pieces = window.Shards.solid(portrait, window.Shards.cells(640, 800, 34, 21)); }
      gem.gather = amount;
      if (amount > 0) {
        active = true;
        const at = gem.place(), k = at.r / 300;
        window.Shards.paint((c) => { c.save(); c.translate(at.x - 320 * k, at.y - 400 * k); c.scale(k, k); window.Shards.draw(c, portrait, pieces, amount * .97, { w: 640, h: 800, reach: 1.5, edge: '' }); c.restore(); });
      } else if (active) { active = false; window.Shards.wipe(); if (was > 0) gem.cheer(); }
      was = amount;
    };
    requestAnimationFrame(gather);
  }

  /* ---------- drawing helpers ---------- */
  const FONT = 'Anybody, sans-serif';
  const words = (text, y, height, colour, { x = W / 2, room = W * .88, max = 1.5, alpha = 1, on = ctx } = {}) => {
    on.save(); on.globalAlpha *= alpha; on.font = `800 ${height}px ${FONT}`; on.textAlign = 'center'; on.textBaseline = 'middle'; on.fillStyle = colour;
    const w = on.measureText(text).width || 1; let sx = clamp(room / w, .5, max), sy = 1;
    if (w * sx > room) sy = sx = room / w;               // very long: shrink instead of squash
    on.translate(x, y); on.scale(sx, sy); on.fillText(text, 0, 0); on.restore();
  };
  const lines = (text, limit = 16) => { const out = []; let l = ''; text.split(' ').forEach((w) => { if (l && (l + ' ' + w).length > limit) { out.push(l); l = w; } else l = l ? `${l} ${w}` : w; }); if (l) out.push(l); return out; };
  const small = (text, x, y, size, colour, align = 'left') => { ctx.font = `600 ${size}px "Hanken Grotesk", sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = colour; ctx.fillText(text, x, y); };
  const cover = (img, zoom = 1, dx = 0, dy = 0) => {
    const w = img?.videoWidth || img?.naturalWidth || img?.width, h = img?.videoHeight || img?.naturalHeight || img?.height;
    if (!w) return;
    const k = Math.max(W / w, H / h) * zoom; ctx.drawImage(img, (W - w * k) / 2 + dx, (H - h * k) / 2 + dy, w * k, h * k);
  };
  const outCubic = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;
  const night = () => { const g = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * .62); g.addColorStop(0, '#3A1A85'); g.addColorStop(1, '#12082B'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };

  /* ---------- the edit: 15 seconds at 120 bpm, a cut on every beat ---------- */
  const LENGTH = 15, BEAT = .5, SMASH = 6, GATHER = 11, HIT = 12.5;
  const kindOf = (t) => (/horror|scar|ghost|haunt|dark|creep|monster|nightmare/i.test(t) ? 'horror' : /minecraft|block|build|pixel|retro|craft/i.test(t) ? 'blocks' : 'fast');
  const tinyC = document.createElement('canvas'); tinyC.width = 80; tinyC.height = 45;

  const render = (t, s) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
    if (t < 2) {                                          // a spark in the dark
      night(); const k = outCubic(t / 1.6);
      ctx.globalAlpha = clamp(t / .5, 0, 1);
      if (s.gem) { const h = 250 + k * 50; ctx.drawImage(s.gem, W / 2 - h * .4, 250 - h / 2, h * .8, h); }
      words('It started with an idea.', 520, 74, '#FBF8FF', { room: W * (.5 + k * .22) });
      return;
    }
    if (t < 4.5) {                                        // the idea, one hit at a time, then whole
      night(); const span = 1.9 / s.chunks.length, i = Math.floor((t - 2) / span);
      if (i < s.chunks.length) { const u = ((t - 2) % span) / span; words(s.chunks[i], H / 2, 330, i % 2 ? '#F28BFF' : '#FFD36E', { max: 2.4, room: W * (.7 + outCubic(u * 2) * .22) }); }
      else { const l = s.lines, h = Math.min(230, 560 / l.length); l.forEach((x, n) => words(x, H / 2 + (n - (l.length - 1) / 2) * h, h * .92, '#FFD36E')); }
      return;
    }
    if (t < SMASH) {                                      // their own mouse, traced; the glass gives way
      const u = (t - 4.5) / (SMASH - 4.5);
      if (s.view) { ctx.globalAlpha = .35 + u * .65; cover(s.view, 1.25 - u * .22); ctx.globalAlpha = 1; } else night();
      const n = Math.max(2, Math.floor(s.path.length * outCubic(u * 1.15)));
      ctx.lineJoin = ctx.lineCap = 'round';
      [[16, 'rgba(242,139,255,.28)'], [4, '#FFD36E']].forEach(([w, c]) => { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); s.path.slice(0, n).forEach((p, i) => (i ? ctx.lineTo(p[0] * W, p[1] * H) : ctx.moveTo(p[0] * W, p[1] * H))); ctx.stroke(); });
      words('Then you came in.', H - 100, 74, '#FBF8FF', { room: W * .55 });
      if (u > .94 && !still) { ctx.fillStyle = `rgba(226,205,255,${((u - .94) / .06 * .5).toFixed(2)})`; ctx.fillRect(0, 0, W, H); }
      return;
    }
    if (t < GATHER) {                                     // the montage
      const cut = Math.floor((t - SMASH) / BEAT), u = ((t - SMASH) % BEAT) / BEAT, clip = s.reel[cut % s.reel.length];
      const img = clip && (clip.video?.readyState >= 2 ? clip.video : clip.still);
      const word = s.chunks[cut % s.chunks.length], punch = still ? 1.04 : 1.22 - outCubic(u) * .18;
      ctx.fillStyle = '#12082B'; ctx.fillRect(0, 0, W, H);
      if (s.kind === 'blocks' && u < .35 && img) { const c = tinyC.getContext('2d'); c.drawImage(img, 0, 0, 80, 45); ctx.imageSmoothingEnabled = false; cover(tinyC, punch); ctx.imageSmoothingEnabled = true; }
      else cover(img, punch, still ? 0 : (cut % 2 ? 1 : -1) * (1 - outCubic(u)) * 70);
      if (s.kind === 'horror') { ctx.fillStyle = `rgba(18,8,43,${.22 + Math.sin(t * 23) * .06})`; ctx.fillRect(0, 0, W, H); }
      const style = cut % 5;
      if (style === 1) { ctx.fillStyle = 'rgba(91,37,201,.55)'; ctx.fillRect(0, 0, W, H); words(word, H / 2, 300, '#FBF8FF', { max: 2.2, room: W * (.62 + outCubic(u) * .3) }); }
      if (style === 2) { ctx.fillStyle = '#12082B'; const b = 92 * outCubic(u * 2); ctx.fillRect(0, 0, W, b); ctx.fillRect(0, H - b, W, b); }
      if (style === 3 && img) [0, 1, 2].forEach((n) => { ctx.save(); ctx.beginPath(); ctx.rect(n * W / 3 + 6, 0, W / 3 - 12, H); ctx.clip(); cover(img, 1.12 + n * .28, (1 - n) * 120, still ? 0 : (n - 1) * (1 - outCubic(u)) * 220); ctx.restore(); });
      if (style === 4) { ctx.fillStyle = '#FFD36E'; const w = W * .62; ctx.fillRect(W / 2 - w / 2, H - 210, w, 128); words(word, H - 144, 104, '#1A0838', { room: w * .9 }); }
      if (clip?.liked && style !== 4) { ctx.fillStyle = 'rgba(18,8,43,.75)'; ctx.fillRect(36, H - 84, 60 + clip.title.length * 14 + 150, 48); small(`You stopped on ${clip.title}`, 56, H - 60, 25, '#FBF8FF'); }
      if (s.view && t < SMASH + 1.1 && !still) window.Shards.draw(ctx, s.view, s.glass, (t - SMASH) / 1.1, { w: W, h: H });
      return;
    }
    night();                                              // everything comes back together
    if (t < HIT) {
      const u = (t - GATHER) / (HIT - GATHER);
      if (s.gem) { ctx.save(); ctx.translate(W / 2 - 230, H / 2 - 288); ctx.scale(.72, .72); if (still) { ctx.globalAlpha = u; ctx.drawImage(s.gem, 0, 0); } else window.Shards.draw(ctx, s.gem, s.gemGlass, (1 - u) ** 1.6 * .96, { w: 640, h: 800, reach: 2.2, edge: '' }); ctx.restore(); }
      return;
    }
    const u = outCubic((t - HIT) / .7);
    if (s.gem) { const h = 576 - u * 60; ctx.drawImage(s.gem, W / 2 - h * .4 - u * 370, H / 2 - h / 2, h * .8, h); }
    ctx.globalAlpha = u; const x = W * .635, l = s.lines, h = Math.min(120, 290 / l.length);
    l.forEach((line, n) => words(line, 215 + (n - (l.length - 1) / 2) * h, h * .9, '#FFD36E', { x, room: W * .58, max: 1.25 }));
    words('Your idea. Made real.', 440, 66, '#FBF8FF', { x, room: W * .54 });
    small(`Edited by ${brand}`, x, 520, 32, '#D7C2FF', 'center');
    small(end.dataset.address, x, 566, 25, '#CFC2EE', 'center');
    small('Preview cut from earlier edits', x, 660, 22, '#CFC2EE', 'center');
    ctx.globalAlpha = 1;
    if (!still && t < HIT + .3) { ctx.fillStyle = `rgba(226,205,255,${(.5 * (1 - (t - HIT) / .3)).toFixed(2)})`; ctx.fillRect(0, 0, W, H); }
  };

  /* ---------- the score, also written on the spot ---------- */
  const score = (ac, out, t0) => {
    const tone = (type, f0, f1, at, len, vol, cutoff) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type;
      o.frequency.setValueAtTime(f0, t0 + at); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + at + len);
      g.gain.setValueAtTime(.0001, t0 + at); g.gain.exponentialRampToValueAtTime(vol, t0 + at + .008); g.gain.exponentialRampToValueAtTime(.0001, t0 + at + len);
      let node = o; if (cutoff) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; o.connect(f); node = f; }
      node.connect(g); g.connect(out); o.start(t0 + at); o.stop(t0 + at + len + .02);
    };
    const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
    const hiss = (at, len, vol, freq, rise) => {
      const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = buf; f.type = 'bandpass';
      f.frequency.setValueAtTime(freq, t0 + at); if (rise) f.frequency.exponentialRampToValueAtTime(rise, t0 + at + len);
      g.gain.setValueAtTime(rise ? .0001 : vol, t0 + at); g.gain.exponentialRampToValueAtTime(rise ? vol : .0001, t0 + at + len);
      n.connect(f); f.connect(g); g.connect(out); n.start(t0 + at); n.stop(t0 + at + len);
    };
    const boom = (at) => { tone('sine', 130, 34, at, 1.5, .8); hiss(at, .7, .35, 3200); };
    [220, 261.6, 329.6].forEach((f) => tone('triangle', f / 2, 0, 0, 3.4, .07, 900));
    for (let b = 4; b < 9; b += 1) tone('sine', 120, 42, b * BEAT, .26, .55);
    hiss(4.5, 1.5, .3, 300, 7000); boom(SMASH);
    for (let b = 0; b < 10; b += 1) {
      tone('sine', 150, 42, SMASH + b * BEAT, .24, .8); hiss(SMASH + b * BEAT + .25, .06, .16, 8000);
      if (b % 2) hiss(SMASH + b * BEAT, .16, .3, 1900);
      const f = [55, 55, 65.4, 49][Math.floor(b / 2) % 4]; [0, .25, .375].forEach((k) => tone('sawtooth', f, 0, SMASH + b * BEAT + k, .15, .3, 520));
    }
    hiss(GATHER, 1.5, .3, 400, 9000); boom(HIT);
    [110, 220, 277.2, 329.6, 440].forEach((f) => tone('triangle', f, 0, HIT, 2.4, .12, 2400));
  };

  /* ---------- play and record ---------- */
  let playing = null, blobUrl = '';
  const load = (c) => new Promise((done) => {
    if (c.still) { done(); return; }
    c.still = new Image(); c.still.onload = c.still.onerror = () => done(); c.still.src = c.poster || '';
    if (!c.poster) done();
    c.video = document.createElement('video'); c.video.muted = c.video.loop = c.video.playsInline = true; c.video.preload = 'auto'; c.video.src = c.src;
  });
  const setup = async () => {
    await Promise.race([Promise.all([...clips.map(load), document.fonts?.load(`800 40px ${FONT}`)]), new Promise((r) => { setTimeout(r, 4000); })]);
    const split = Idea.text.split(' ').reduce((all, w) => { if (all.length && all.at(-1).split(' ').at(-1).length < 4) all[all.length - 1] += ` ${w}`; else all.push(w); return all; }, []), per = Math.max(1, Math.ceil(split.length / 5)), chunks = [];
    for (let i = 0; i < split.length; i += per) chunks.push(split.slice(i, i + per).join(' '));
    const kind = kindOf(Idea.text);
    const reel = clips.map((c) => ({ ...c, liked: (Visit.seen.get(c.src) || 0) > 700, rank: (Visit.seen.get(c.src) || 0) + (kind === 'blocks' && /minecraft/i.test(c.title) ? 5000 : 0) })).sort((a, b) => b.rank - a.rank);
    let path = Visit.path.slice(-200);
    if (path.length < 12) path = Array.from({ length: 90 }, (_, i) => [.5 + Math.cos(i * .11) * (.05 + i * .0042), .46 + Math.sin(i * .145) * (.05 + i * .003)]);
    end.dataset.cutting = '1'; const gem = window.Crystal?.portrait?.() || null; delete end.dataset.cutting;
    return { chunks, lines: lines(Idea.text), kind, reel, path, gem, view: window.Dive?.frame || null, glass: window.Shards.cells(W, H, 40, 11), gemGlass: gem ? window.Shards.solid(gem, window.Shards.cells(640, 800, 34, 21)) : [] };
  };
  window.Trailer = { render, setup, score, LENGTH };

  const stop = () => { if (!playing) return; playing.over = true; cancelAnimationFrame(playing.raf); clips.forEach((c) => c.video?.pause()); playing = null; };
  const play = async () => {
    stop();
    const run = playing = { over: false };
    says.textContent = 'Cutting your trailer…'; after.hidden = true;
    document.querySelector('[data-radio] audio')?.pause();
    const Ctx = window.AudioContext || window.webkitAudioContext, ac = Ctx ? (play.ac = play.ac || new Ctx()) : null;
    ac?.resume().catch(() => {});                         // inside the click, so the browser allows it
    const s = await setup();
    if (run.over) return;
    clips.forEach((c) => c.video?.play().catch(() => {}));
    canvas.hidden = false; end.classList.add('is-showing');
    render(0, s);
    canvas.setAttribute('aria-label', `Trailer for “${Idea.text}”`);
    const master = ac?.createGain(), tape = ac?.createMediaStreamDestination?.();
    if (ac) { master.gain.value = .5; const speakers = ac.createGain(); speakers.gain.value = window.Sound && !window.Sound.on() ? 0 : 1; master.connect(speakers); speakers.connect(ac.destination); if (tape) master.connect(tape); }
    let recorder = null; const parts = [];
    const type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'].find((x) => window.MediaRecorder?.isTypeSupported?.(x));
    if (type && canvas.captureStream) {
      try {
        const stream = canvas.captureStream(30); tape?.stream.getAudioTracks().forEach((x) => stream.addTrack(x));
        recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6e6 });
        recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
        recorder.onstop = () => {
          if (run.cancelled) return;
          URL.revokeObjectURL(blobUrl); blobUrl = URL.createObjectURL(new Blob(parts, { type: type.split(';')[0] }));
          save.href = blobUrl; save.download = `my-idea-trailer.${type.includes('mp4') ? 'mp4' : 'webm'}`; save.hidden = false;
        };
        recorder.start(500);
      } catch { recorder = null; }
    }
    save.hidden = true;
    if (ac) score(ac, master, ac.currentTime + .05);
    says.textContent = 'Now playing.';
    const t0 = performance.now();
    const finish = () => {
      run.over = true; if (playing === run) playing = null;
      clips.forEach((c) => c.video?.pause());
      if (recorder?.state === 'recording') recorder.stop();
      after.hidden = false; says.textContent = recorder ? 'That’s your trailer. Save it, or start the real one.' : 'That’s your trailer. Ready to start the real one?';
    };
    const hidden = () => { if (document.hidden && !run.over) { run.cancelled = true; if (recorder?.state === 'recording') recorder.stop(); master?.disconnect(); stop(); after.hidden = false; save.hidden = true; says.textContent = 'Paused when you left the page. Play it again when you’re ready.'; } };
    document.addEventListener('visibilitychange', hidden);
    run.cancel = () => { run.cancelled = true; if (recorder?.state === 'recording') recorder.stop(); master?.disconnect(); };
    const frame = (now) => {
      if (run.over) { document.removeEventListener('visibilitychange', hidden); if (!run.cancelled && playing !== null && playing !== run) run.cancel(); return; }
      const t = (now - t0) / 1000;
      render(Math.min(t, LENGTH - .001), s);
      if (t >= LENGTH) { finish(); document.removeEventListener('visibilitychange', hidden); return; }
      run.raf = requestAnimationFrame(frame);
    };
    run.raf = requestAnimationFrame(frame);
  };
  const restart = () => { playing?.cancel?.(); play(); };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = clean($('input', form).value);
    if (!text) { says.textContent = 'Type what your video is about first.'; $('input', form).focus(); return; }
    Idea.set(text); $('input', form).blur();
    screen.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
    restart();
  });
  again.addEventListener('click', restart);
})();
