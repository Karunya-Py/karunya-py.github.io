/* Agent swarm: a crew of named cursors builds the About section in front of the visitor.

   The idea and its vocabulary come from cursor-swarm.js by Zheng Lin Lei
   (https://github.com/ZhengLinLei/cursor-swarm.js, itself inspired by the "Swarm" site): agents with roles,
   a marquee that measures a box before its border is drawn, text typed behind a caret, media revealed by a
   scan line, and a HUD naming the current job. This is not a generic page scanner: it is one choreographed
   sequence written for this section, so every move means something:

     layout  draws each tile (measure, draw the border, fill) and resizes the statement tile to its width
     media   drops the uncropped photo in, crops it with Photos-style handles, then re-renders it as 1-bit pixels
     type    types the statement (and fixes a typo), then writes the rest word by word
     color   selects 'why' in the tagline and tries colours on it until it settles on the opal one

   Everything moves with transform/opacity on an overlay layer. Escape or the Skip button ends it at once
   (Apple HIG, Agency: "When a guided flow is necessary, make it easy to skip or escape"). With reduced
   motion the section is simply shown. */

const E = {
  io: t => (t < 0.5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2),
  out: t => 1 - Math.pow(1 - t, 3),
  back: t => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  lin: t => t,
};
const RATE = 1.25; // global tempo
const clamp01 = x => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;

export const AGENTS = {
  layout: { name: 'layout', color: '#8fd1c0' },
  media: { name: 'media', color: '#9ccbe8' },
  type: { name: 'type', color: '#bab3ec' },
  color: { name: 'color', color: '#e3b5cf' },
};

/* source photo geometry (px of the original upload): the final crop and the wider frame the agent starts from */
const SRC = { full: { w: 1610, h: 2400 }, crop: { x: 240, y: 360, w: 1300, h: 1625 } };

export function runSwarm(section, { onDone } = {}) {
  const layer = section.querySelector('.sw-layer');
  const hud = section.querySelector('.sw-hud'), hudDot = hud.querySelector('i'), hudTxt = hud.querySelector('.sw-st'), hudN = hud.querySelector('.sw-n');
  const q = s => section.querySelector(s);
  const tiles = { photo: q('[data-sw="photo"]'), statement: q('[data-sw="statement"]'), fit: q('[data-sw="fit"]') };
  const nums = [...section.querySelectorAll('[data-sw-num]')];
  let dead = false, raf = 0, last = 0;
  const tweens = new Set();
  const signals = {};
  const signal = k => { (signals[k] ||= mk()).res(); };
  const when = k => (signals[k] ||= mk()).p;
  function mk() { let res; const p = new Promise(r => (res = r)); return { p, res }; }

  /* ---- clock ---- */
  const loop = now => {
    const dt = Math.min(0.05, (now - last) / 1000) * RATE; last = now;
    for (const tw of [...tweens]) {
      tw.t += dt; const p = Math.min(1, tw.t / tw.d);
      tw.fn && tw.fn(tw.e(p));
      if (p >= 1) { tweens.delete(tw); tw.res(); }
    }
    raf = tweens.size && !dead ? requestAnimationFrame(loop) : 0;
  };
  const tween = (d, e, fn) => new Promise(res => {
    if (dead) return; // never resolves: the script that awaited it simply stops
    fn && fn(e(0)); tweens.add({ t: 0, d, e, fn, res });
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  });
  const wait = s => tween(s, E.lin, null);

  /* ---- geometry: everything is relative to the section, so scrolling never needs compensating ---- */
  const rel = el => {
    const s = section.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
  };
  const div = (cls, parent = layer, html = '') => { const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; parent.appendChild(d); return d; };
  const T = (el, x, y, extra = '') => { el.style.transform = `translate3d(${x}px,${y}px,0) ${extra}`; };

  /* ---- agents ---- */
  const arrow = c => `<svg width="18" height="20" viewBox="0 0 18 20" aria-hidden="true"><path d="M2 1.5v15.2l4.1-3.7 2.9 6.3 2.6-1.2-2.9-6.2h5.6z" fill="${c}" stroke="#0a0a0a" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
  const agents = {};
  const totalJobs = 11; let jobs = 0;
  const say = (a, verb, what) => { hudDot.style.background = a.color; hudTxt.textContent = `${a.name} › ${verb}${what ? ` <${what}/>` : ''}`; };
  const tick = () => { jobs++; hudN.textContent = `${Math.min(jobs, totalJobs)}/${totalJobs}`; };

  const W0 = section.clientWidth, H0 = section.clientHeight;
  const spawnAt = { layout: [-120, H0 * 0.3], media: [-120, H0 * 0.55], type: [W0 + 60, H0 * 0.2], color: [W0 + 60, H0 * 0.6] };
  for (const k in AGENTS) {
    const a = { ...AGENTS[k], x: spawnAt[k][0], y: spawnAt[k][1] };
    a.el = div('sw-cur', layer, `${arrow(a.color)}<span style="background:${a.color}">${a.name}</span>`);
    T(a.el, a.x, a.y); agents[k] = a;
  }
  const place = (a, x, y) => { a.x = x; a.y = y; T(a.el, x, y); };
  const travel = (a, to, d = 0.55) => { const sx = a.x, sy = a.y; return tween(d, E.io, p => { const t = to(); place(a, lerp(sx, t.x, p), lerp(sy, t.y, p)); }); };
  const press = async a => { a.el.classList.add('down'); await wait(0.12); a.el.classList.remove('down'); };

  /* ---- layout: measure, draw, fill ---- */
  async function frame(a, tile, label, { partial = 1 } = {}) {
    say(a, 'measuring', label);
    await travel(a, () => { const r = rel(tile); return { x: r.x, y: r.y }; }, 0.45);
    const mq = div('sw-mq'), sz = div('sw-sz', mq);
    mq.style.setProperty('--c', a.color);
    const draw = (w, h) => { const r = rel(tile); T(mq, r.x, r.y); mq.style.width = w + 'px'; mq.style.height = h + 'px'; sz.textContent = `${Math.round(w)} × ${Math.round(h)}`; place(a, r.x + w, r.y + h); };
    await tween(0.5, E.out, p => { const r = rel(tile); draw(r.w * partial * p, r.h * p); });
    if (partial < 1) {
      /* sizing: grab the right edge and drag the box out to its real width */
      say(a, 'resizing', label);
      mq.classList.add('handles');
      await travel(a, () => { const r = rel(tile); return { x: r.x + r.w * partial, y: r.y + r.h / 2 }; }, 0.3);
      await press(a);
      await tween(0.62, E.io, p => { const r = rel(tile), w = r.w * lerp(partial, 1, p); draw(w, r.h); place(a, r.x + w, r.y + r.h / 2); });
      mq.classList.remove('handles');
    }
    say(a, 'drawing', label);
    mq.classList.add('lines');
    await wait(0.3);
    tile.classList.add('sw-on');
    await wait(0.12);
    mq.classList.add('gone');
    setTimeout(() => mq.remove(), 500);
    tick();
  }

  /* ---- type: typed text with a caret, and word-by-word text ---- */
  async function typeInto(a, el, typo) {
    const full = el.dataset.full;
    el.classList.add('sw-typing');
    const live = el.querySelector('.sw-live'), caret = document.createElement('i');
    caret.className = 'sw-caret'; caret.style.background = a.color;
    const show = s => { live.textContent = s; live.appendChild(caret); };
    const at = () => { const r = caret.getBoundingClientRect(), s = section.getBoundingClientRect(); return { x: r.left - s.left + 2, y: r.top - s.top + r.height * 0.75 }; };
    show('');
    say(a, 'typing', 'h2');
    await travel(a, at, 0.5);
    const cut = typo ? full.indexOf(typo.at) : -1;
    const step = async (from, to) => { const n = to.length - from.length; let k = 0; await tween(Math.max(0.2, n * 0.034), E.lin, p => { const m = Math.round(p * n); if (m !== k) { k = m; show(to.slice(0, from.length + m)); place(a, at().x, at().y); } }); };
    if (cut > 0) {
      const wrong = full.slice(0, cut) + typo.wrong;
      await step('', wrong);
      await wait(0.38);
      say(a, 'editing', 'h2');
      for (let i = 0; i < typo.wrong.length; i++) { show(wrong.slice(0, wrong.length - i - 1)); place(a, at().x, at().y); await wait(0.07); }
      await wait(0.16);
      await step(full.slice(0, cut), full);
    } else await step('', full);
    await wait(0.3);
    el.classList.remove('sw-typing'); el.classList.add('sw-done'); live.textContent = '';
    tick();
  }
  async function words(a, root, what) {
    const ws = [...root.querySelectorAll('.sw-w')];
    if (!ws.length) return;
    say(a, 'writing', what);
    await travel(a, () => { const r = rel(ws[0]); return { x: r.x, y: r.y + r.h * 0.8 }; }, 0.45);
    let k = 0;
    await tween(Math.min(1.6, ws.length * 0.045), E.lin, p => {
      const m = Math.ceil(p * ws.length);
      while (k < m) { ws[k].classList.add('in'); k++; }
      const r = rel(ws[Math.max(0, k - 1)]); place(a, r.x + r.w, r.y + r.h * 0.8);
    });
    tick();
  }

  /* ---- scripts ---- */
  const L = agents.layout, M = agents.media, Y = agents.type, C = agents.color;

  async function layoutScript() {
    await frame(L, tiles.photo, 'figure'); signal('photo');
    await frame(L, tiles.statement, 'article', { partial: 0.56 }); signal('statement');
    await frame(L, tiles.fit, 'section'); signal('fit');
    say(L, 'done', '');
  }

  async function mediaScript() {
    await when('photo');
    const tile = tiles.photo, R = () => rel(tile);
    /* where the full photo must sit so the crop rect lands exactly on the tile (cover-fit, centred) */
    const geo = () => {
      const r = R(), c = SRC.crop, k = Math.max(r.w / c.w, r.h / c.h), vw = r.w / k, vh = r.h / k;
      const vx = c.x + (c.w - vw) / 2, vy = c.y + (c.h - vh) / 2;
      return { r, k, img: { x: r.x - vx * k, y: r.y - vy * k, w: SRC.full.w * k, h: SRC.full.h * k } };
    };
    say(M, 'placing', 'img');
    const g0 = geo();
    await travel(M, () => ({ x: g0.img.x + g0.img.w * 0.5, y: g0.img.y + g0.img.h * 0.5 }), 0.5);
    const wrap = div('sw-photo');
    const dim = document.createElement('img'), lit = document.createElement('img');
    for (const im of [dim, lit]) { im.src = 'portrait-full.webp'; im.alt = ''; im.decoding = 'async'; wrap.appendChild(im); }
    dim.className = 'dim'; lit.className = 'lit';
    const crop = div('sw-crop', layer, '<b class="tl"></b><b class="tr"></b><b class="bl"></b><b class="br"></b>');
    const set = (box, pop = 1) => {
      const g = geo(), i = g.img;
      Object.assign(wrap.style, { width: i.w + 'px', height: i.h + 'px' });
      T(wrap, i.x, i.y, `scale(${pop})`);
      const ins = `inset(${box.y - i.y}px ${i.x + i.w - box.x - box.w}px ${i.y + i.h - box.y - box.h}px ${box.x - i.x}px round ${box.r || 0}px)`;
      lit.style.clipPath = ins;
      T(crop, box.x, box.y); crop.style.width = box.w + 'px'; crop.style.height = box.h + 'px';
    };
    const fullBox = () => { const i = geo().img; return { x: i.x, y: i.y, w: i.w, h: i.h }; };
    await tween(0.45, E.back, p => { set(fullBox(), lerp(0.94, 1, p)); wrap.style.opacity = clamp01(p * 1.6); crop.style.opacity = clamp01(p * 1.6); });
    await press(M);
    /* crop 1: bottom-right handle in to the tile's corner */
    say(M, 'cropping', 'img');
    let box = fullBox();
    await travel(M, () => ({ x: box.x + box.w, y: box.y + box.h }), 0.4);
    await press(M);
    const b0 = { ...box };
    await tween(0.85, E.io, p => { const r = R(); box = { x: b0.x, y: b0.y, w: lerp(b0.w, r.x + r.w - b0.x, p), h: lerp(b0.h, r.y + r.h - b0.y, p) }; set(box); place(M, box.x + box.w, box.y + box.h); });
    /* crop 2: top-left handle */
    await travel(M, () => ({ x: box.x, y: box.y }), 0.4);
    await press(M);
    const b1 = { ...box };
    await tween(0.75, E.io, p => { const r = R(); box = { x: lerp(b1.x, r.x, p), y: lerp(b1.y, r.y, p), w: lerp(b1.w, r.w, p), h: lerp(b1.h, r.h, p) }; set(box); place(M, box.x, box.y); });
    const radius = parseFloat(getComputedStyle(tile).borderTopLeftRadius) || 0;
    await tween(0.35, E.out, p => { box = { ...R(), r: radius * p }; set(box); dim.style.opacity = String(0.3 * (1 - p)); crop.style.opacity = String(1 - p); });
    crop.remove(); tick();
    /* edit: re-render as 1-bit pixels, top to bottom, behind a scan line */
    say(M, 'dithering', 'img · atkinson 1-bit');
    tile.classList.add('sw-media');
    const scan = div('sw-scan'); scan.style.background = M.color;
    await travel(M, () => ({ x: R().x + R().w * 0.92, y: R().y + 6 }), 0.35);
    await tween(1.15, E.io, p => {
      const r = R(), y = r.h * p;
      box = { ...r, r: radius };
      const i = geo().img;
      lit.style.clipPath = `inset(${r.y - i.y + y}px ${i.x + i.w - r.x - r.w}px ${i.y + i.h - r.y - r.h}px ${r.x - i.x}px round ${radius}px)`;
      T(scan, r.x, r.y + y - 1); scan.style.width = r.w + 'px'; scan.style.opacity = p < 0.97 ? 1 : 0;
      place(M, r.x + r.w * 0.92, r.y + y + 6);
    });
    wrap.remove(); scan.remove(); tick();
    signal('media');
    await words(M, tiles.photo.querySelector('.ab-cap'), 'figcaption');
    say(M, 'done', '');
  }

  async function typeScript() {
    await when('statement');
    await typeInto(Y, tiles.statement.querySelector('[data-sw-type]'), { at: 'building', wrong: 'bulding' });
    signal('typed');
    await words(Y, tiles.statement, 'p');
    await when('fit');
    await words(Y, tiles.fit, 'p');
    say(Y, 'placing', 'a');
    const cta = tiles.fit.querySelector('.ab-cta');
    await travel(Y, () => { const r = rel(cta.firstElementChild); return { x: r.x + r.w * 0.6, y: r.y + r.h * 0.6 }; }, 0.4);
    await press(Y);
    cta.classList.add('in');
    await wait(0.3);
    tick();
    say(Y, 'done', '');
  }

  async function colorScript() {
    /* color waits for the tagline, selects the word "why" and tries colours on it until it lands on opal */
    await when('typed');
    const why = nums[0];
    say(C, 'selecting', 'em');
    await travel(C, () => { const r = rel(why); return { x: r.x - 2, y: r.y + r.h * 0.75 }; }, 0.5);
    await press(C);
    const sel = div('sw-sel'); sel.style.background = C.color;
    await tween(0.3, E.out, p => { const r = rel(why); T(sel, r.x - 3, r.y + r.h * 0.1); sel.style.width = (r.w + 6) * p + 'px'; sel.style.height = r.h * 0.86 + 'px'; place(C, r.x + r.w * p, r.y + r.h * 0.75); });
    say(C, 'choosing colour', 'em');
    const pop = div('sw-pop', layer, ['#f4f4f2', '#8fd1c0', '#bab3ec', 'opal'].map(c => `<b data-c="${c}" style="background:${c === 'opal' ? '#9ccbe8' : c}"></b>`).join(''));
    const pr = () => { const r = rel(why); return { x: Math.min(r.x, section.clientWidth - 200), y: r.y - 50 }; };
    T(pop, pr().x, pr().y);
    await tween(0.28, E.out, p => { pop.style.opacity = p; T(pop, pr().x, pr().y + (1 - p) * 8); });
    const sw = [...pop.children];
    /* try every swatch after the first, landing on the last one (opal); the count follows the swatches */
    for (let i = 1; i < sw.length; i++) {
      const s0 = sw[i];
      await travel(C, () => { const r = rel(s0); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }, 0.3);
      sw.forEach(s => s.classList.toggle('on', s === s0));
      const c = s0.dataset.c;
      why.classList.toggle('opal', c === 'opal'); why.style.color = c === 'opal' ? '' : c;
      if (i < sw.length - 1) await wait(0.22);
    }
    await press(C);
    await wait(0.2);
    await tween(0.3, E.lin, p => { pop.style.opacity = 1 - p; sel.style.opacity = String(0.28 * (1 - p)); });
    pop.remove(); sel.remove(); tick();
    say(C, 'done', '');
  }

  /* ---- run ---- */
  section.classList.add('sw-run');
  hud.hidden = false;
  requestAnimationFrame(() => hud.classList.add('in'));
  hudN.textContent = `0/${totalJobs}`;
  const all = Promise.all([layoutScript(), mediaScript(), typeScript(), colorScript()]);
  const onKey = e => { if (e.key === 'Escape') finish(); };
  addEventListener('keydown', onKey);
  hud.querySelector('button').onclick = () => finish();

  all.then(async () => {
    if (dead) return;
    hudTxt.textContent = 'Build complete'; hudDot.style.background = '#f4f4f2'; hudN.textContent = `${totalJobs}/${totalJobs}`;
    await tween(0.6, E.io, p => { for (const k in agents) { const a = agents[k]; a.el.style.opacity = String(1 - p); } });
    await wait(1.1);
    finish();
  });

  function finish() {
    if (dead) return;
    dead = true; tweens.clear(); cancelAnimationFrame(raf);
    removeEventListener('keydown', onKey);
    /* show the finished section exactly as it is without the animation */
    section.querySelectorAll('[data-sw-type]').forEach(el => { el.classList.remove('sw-typing'); el.classList.add('sw-done'); const l = el.querySelector('.sw-live'); if (l) l.textContent = ''; });
    section.querySelectorAll('.sw-w').forEach(w => w.classList.add('in'));
    Object.values(tiles).forEach(t => t.classList.add('sw-on'));
    tiles.photo.classList.add('sw-media');
    nums.forEach(n => { n.classList.add('in', 'opal'); n.style.color = ''; });
    section.querySelectorAll('.ab-cta').forEach(c => c.classList.add('in'));
    hud.classList.remove('in');
    layer.classList.add('gone');
    setTimeout(() => { layer.innerHTML = ''; layer.classList.remove('gone'); hud.hidden = true; section.classList.remove('sw-run', 'sw-pre'); }, 450);
    onDone && onDone();
  }
  return { finish, isDead: () => dead };
}
