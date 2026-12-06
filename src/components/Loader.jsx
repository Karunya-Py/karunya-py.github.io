import { useEffect, useRef, useState } from 'react';
import { useLenis } from 'lenis/react';

/* Desktop loader.
   1. "K/" and a zero-padded counter rise out of their masks; credits fade in at the corners.
   2. A 1px window opens between them, its width tracking real progress (scene bake + fonts).
   3. The type leaves through the top of its masks, the scene lights up inside the window,
      and the window grows to the edges of the screen while the hero copy rises.

   Everything that moves is a transform or an opacity on its own layer: four black panels around the hole,
   four 1px lines for the border, one black fill inside it. Nothing triggers layout or paint per frame,
   and the page width never changes on hand-off, so there is no frame where anything can jump. */
const io4 = x => 1 - Math.pow(1 - x, 4);
const io5 = x => (x < 0.5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2);
const ios = x => 0.5 - 0.5 * Math.cos(Math.PI * x);
const clamp01 = x => Math.min(1, Math.max(0, x));
const SLOT_H = 46, GAP = 20;
const ONES = Array.from({ length: 101 }, (_, i) => i % 10);
const TENS = Array.from({ length: 11 }, (_, i) => i % 10);
const HUND = [0, 1];
/* the whole sequence runs a little quicker than it was first drawn: jurors and recruiters both read a long loader as a slow site */
const S = 0.72;

export default function Loader({ engine, reduced }) {
  const [done, setDone] = useState(false);
  const lenis = useLenis();
  const root = useRef(null), mark = useRef(null), num = useRef(null), kWrap = useRef(null), nWrap = useRef(null), fill = useRef(null);
  const panels = [useRef(null), useRef(null), useRef(null), useRef(null)];
  const lines = [useRef(null), useRef(null), useRef(null), useRef(null)];
  const cols = [useRef(null), useRef(null), useRef(null)];

  useEffect(() => {
    if (!lenis) return;
    if (done) lenis.start(); else lenis.stop();
  }, [lenis, done]);

  useEffect(() => {
    const html = document.documentElement;
    const loader = root.current, masks = [mark.current, num.current];
    const metas = [...loader.querySelectorAll('.lmeta')];
    let raf = 0, alive = true;
    const progress = () => (engine.current ? engine.current.progress() : 0);
    const handOff = () => { html.classList.remove('loading'); setDone(true); try { localStorage.setItem('k-seen', '1'); } catch { /* private mode */ } };
    scrollTo(0, 0);

    if (reduced) {
      const wait = () => { if (!alive) return; if (progress() < 1) { raf = setTimeout(wait, 100); return; } html.classList.remove('intro'); handOff(); };
      wait();
      return () => { alive = false; clearTimeout(raf); };
    }

    const vw = () => html.clientWidth, vh = () => html.clientHeight;
    const T = (el, v) => { el.style.transform = v; };
    /* the window: x,y,w,h in CSS px (fractional on purpose, so motion is sub-pixel smooth) */
    const place = (x, y, w, h) => {
      const W = vw(), H = vh();
      T(panels[0].current, `translate3d(0,${y - H}px,0)`);
      T(panels[1].current, `translate3d(0,${y + h}px,0)`);
      T(panels[2].current, `translate3d(${x - W}px,0,0)`);
      T(panels[3].current, `translate3d(${x + w}px,0,0)`);
      T(fill.current, `translate3d(${x}px,${y}px,0) scale(${w / W},${h / H})`);
      T(lines[0].current, `translate3d(${x}px,${y - 0.5}px,0) scaleX(${w / W})`);
      T(lines[1].current, `translate3d(${x}px,${y + h - 0.5}px,0) scaleX(${w / W})`);
      T(lines[2].current, `translate3d(${x - 0.5}px,${y}px,0) scaleY(${h / H})`);
      T(lines[3].current, `translate3d(${x + w - 0.5}px,${y}px,0) scaleY(${h / H})`);
    };
    const centred = w => { const W = vw(), H = vh(); return [(W - w) / 2, (H - SLOT_H) / 2, w, SLOT_H]; };
    const sideBy = w => {
      T(kWrap.current, `translate3d(calc(-100% - ${w / 2 + GAP}px),-50%,0)`);
      T(nWrap.current, `translate3d(${w / 2 + GAP}px,-50%,0)`);
    };
    const maxW = () => Math.min(vw() * 0.34, 480);

    /* odometer: every column only ever rolls forward, so 99 -> 100 is one clean step on each wheel */
    const pos = [0, 0, 0];
    const roll = (n, dt) => {
      const goal = [Math.floor(n / 100), Math.floor(n / 10), n];
      let settled = true;
      for (let k = 0; k < 3; k++) {
        pos[k] += (goal[k] - pos[k]) * (1 - Math.exp(-dt * 16));
        if (Math.abs(goal[k] - pos[k]) < 0.002) pos[k] = goal[k]; else settled = false;
        T(cols[k].current, `translate3d(0,${-pos[k]}em,0)`);
      }
      return settled;
    };

    let fontsOk = false;
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { fontsOk = true; });
    const fontTimer = setTimeout(() => { fontsOk = true; }, 2200);

    let last = performance.now();
    const tIn = last;
    let tLoad = 0, shown = 0, wNow = 1, tDone = 0, tR = 0, went = false;
    place(...centred(1)); sideBy(1);

    const intro = now => {
      const dt = Math.min((now - last) / 1000, 1 / 20); last = now;
      masks.forEach((el, n) => { T(el, `translate3d(0,${(1 - io4(clamp01((now - tIn - n * 90 * S) / (800 * S)))) * 105}%,0)`); });
      metas.forEach(m => { m.style.opacity = String(0.7 * clamp01((now - tIn - 300 * S) / (600 * S))); });
      const a = clamp01((now - tIn - 500 * S) / (400 * S));
      lines.forEach(l => { l.current.style.opacity = String(a); });
      roll(0, dt);
      if (now - tIn < 900 * S) { raf = requestAnimationFrame(intro); return; }
      tLoad = now; raf = requestAnimationFrame(load);
    };

    const load = now => {
      const dt = Math.min((now - last) / 1000, 1 / 20); last = now;
      const target = Math.min(progress() * 0.9 + (fontsOk ? 0.1 : 0), 1);
      const goal = Math.min(target, (now - tLoad) / (1900 * S));
      /* never crawls: it keeps a minimum pace, so the last percent takes as long as any other */
      if (goal > shown) shown = Math.min(goal, shown + Math.max(0.32, (goal - shown) * 4.5) * dt);
      const n = Math.min(99, Math.floor(shown * 100));
      const settledN = roll(shown >= 1 ? 100 : n, dt);
      wNow += (Math.max(1, ios(shown) * maxW()) - wNow) * (1 - Math.exp(-dt * 12));
      place(...centred(wNow)); sideBy(wNow);
      const full = shown >= 1 && settledN && maxW() - wNow < 0.5;
      if (full && !tDone) tDone = now;
      if (!tDone || now - tDone < 140) { raf = requestAnimationFrame(load); return; }
      raf = requestAnimationFrame(reveal);
    };

    const reveal = now => {
      /* the window opening is the camera stepping through the door: the hall dollies in from the dark as it grows */
      if (!tR) { tR = now; engine.current?.intro?.(2600); }
      const el = (now - tR) / S, W = vw(), H = vh();
      masks.forEach((m, n) => { T(m, `translate3d(0,${-io4(clamp01((el - n * 70) / 650)) * 105}%,0)`); });
      metas.forEach(m => { m.style.opacity = String(0.7 * (1 - clamp01(el / 450))); });
      fill.current.style.opacity = String(1 - ios(clamp01((el - 200) / 650)));
      const k = clamp01((el - 480) / 1500), e = io5(k);
      const [x0, y0, w0, h0] = centred(maxW());
      place(x0 * (1 - e), y0 * (1 - e), w0 + (W - w0) * e, h0 + (H - h0) * e);
      const la = String(1 - clamp01((k - 0.7) / 0.3));
      lines.forEach(l => { l.current.style.opacity = la; });
      if (k > 0.6 && !went) { went = true; html.classList.add('go'); }
      if (k < 1) { raf = requestAnimationFrame(reveal); return; }
      loader.style.visibility = 'hidden';
      handOff();
    };

    raf = requestAnimationFrame(intro);
    return () => { alive = false; cancelAnimationFrame(raf); clearTimeout(fontTimer); };
  }, [engine, reduced]);

  if (done) return null;
  const strip = (ref, digits) => (
    <span className="col"><b ref={ref}>{digits.map((d, i) => <i key={i}>{d}</i>)}</b></span>
  );
  return (
    <div className="loader" ref={root} aria-hidden="true">
      {panels.map((r, i) => <i className="lp" ref={r} key={'p' + i} />)}
      <i className="lfill" ref={fill} />
      <i className="lin h" ref={lines[0]} /><i className="lin h" ref={lines[1]} />
      <i className="lin v" ref={lines[2]} /><i className="lin v" ref={lines[3]} />
      <span className="lm lmk" ref={kWrap}><span className="lk" ref={mark}>K/</span></span>
      <span className="lm lmn" ref={nWrap}>
        <span className="lnum" ref={num}>{strip(cols[0], HUND)}{strip(cols[1], TENS)}{strip(cols[2], ONES)}</span>
      </span>
      <span className="lmeta l">Karunya Muddana</span>
      <span className="lmeta r">Portfolio — 2026</span>
    </div>
  );
}
