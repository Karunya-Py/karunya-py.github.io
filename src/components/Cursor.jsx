import { useEffect, useRef } from 'react';

/* Inverting blob cursor (fine pointers only).
   A white shape drawn with mix-blend-mode: difference, so whatever sits under it flips: white type turns black,
   the black page turns white, the grey hall turns its negative.
   - head: a stiff spring that stays on the pointer and stretches along its velocity (area is preserved)
   - tail: a softer spring that trails it; an SVG goo filter melts the two into one liquid shape
   - size: springs between rest, links, and big type ("lens": it grows to the letters' height and inverts them)
   - snap: over buttons, pills and menu bubbles the blob pours itself into the control's own shape (its size,
     corner radius and rotation) and inverts it, the way the iPad pointer becomes the button it is over
   Elements opt in with data-cursor="lens" | "snap" | "hide" (data-nosnap opts a subtree out of snapping).
   Updates stop once everything settles, so an idle cursor costs nothing. */
const SIZE = { rest: 22, link: 64, name: 168, hide: 0, snap: 0, down: 0.82 };
const SNAP = 'button,[role="button"],[data-cursor="snap"],.btn-p,.btn-s,.pill-link,.bubble-menu .bubble';

export default function Cursor() {
  const box = useRef(null), head = useRef(null), tail = useRef(null), plate = useRef(null);

  useEffect(() => {
    const html = document.documentElement;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const C = 160; // half the container: the blob is drawn around its centre
    let px = innerWidth / 2, py = innerHeight / 2, seen = false, inside = true, down = false, mode = 'rest';
    let lens = 120, target = null;
    const h = { x: px, y: py, vx: 0, vy: 0 }, t = { x: px, y: py, vx: 0, vy: 0 };
    const s = { v: 0, dv: 0 }, o = { v: 0 };
    /* the snap plate: centre, size, rotation, radius and visibility, all on springs */
    const pl = { x: px, y: py, vx: 0, vy: 0 }, pw = { x: 0, y: 0, vx: 0, vy: 0 }, pv = { v: 0 };
    let pa = 0, pr = 0, plRest = true;
    let raf = 0, last = performance.now(), name = null;

    /* exact critically damped spring step: stable at any frame time, never overshoots */
    const axis = (x, v, to, w, dt) => {
      const x0 = x - to, e = Math.exp(-w * dt), q = v + w * x0;
      return [to + (x0 + q * dt) * e, (v - w * q * dt) * e];
    };
    const spring = (p, tx, ty, k, dt) => {
      const w = Math.sqrt(k);
      [p.x, p.vx] = axis(p.x, p.vx, tx, w, dt); [p.y, p.vy] = axis(p.y, p.vy, ty, w, dt);
    };
    const overName = () => {
      name = name || document.querySelector('.name');
      if (!name) return false;
      const r = name.getBoundingClientRect();
      return getComputedStyle(name).opacity * getComputedStyle(name.parentElement).opacity > 0.4 && px > r.left && px < r.right && py > r.top && py < r.bottom;
    };
    const pick = el => {
      target = null;
      if (!el || !el.closest) return overName() ? 'name' : 'rest';
      if (el.closest('[data-cursor="hide"]')) return 'hide'; // the portrait has its own pixel cursor
      const sn = el.closest(SNAP);
      if (sn && !sn.closest('[data-nosnap]') && !sn.disabled) { target = sn; return 'snap'; }
      if (el.closest('a,[data-cursor="link"]')) return 'link';
      const ln = el.closest('[data-cursor="lens"]');
      if (ln) {
        // the blob grows to cover a capital letter or two, so the line reads in negative as you pass over it
        const fs = parseFloat(getComputedStyle(ln).fontSize) || 40;
        lens = Math.max(64, Math.min(210, fs * (Number(ln.dataset.cursorScale) || 1.25)));
        return 'lens';
      }
      return overName() ? 'name' : 'rest';
    };
    /* the target's untransformed box, centre, rotation and scale (pills in the menu are tilted) */
    const measure = el => {
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      let ang = 0, sc = 1;
      if (cs.transform && cs.transform !== 'none') {
        const m = new DOMMatrixReadOnly(cs.transform);
        ang = Math.atan2(m.b, m.a); sc = Math.hypot(m.a, m.b);
      }
      let w = el.offsetWidth * sc, hh = el.offsetHeight * sc, rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, 999) * sc;
      // square text links get a pill with a little air around the words
      if (rad < 1) { w += 28; hh = Math.max(hh, 40); rad = 999; }
      return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w, h: hh, ang, rad: Math.min(rad, Math.min(w, hh) / 2) };
    };

    const frame = now => {
      const dt = Math.min((now - last) / 1000, 1 / 30); last = now;
      const calm = reduced || html.classList.contains('still');
      if (calm) { h.x = t.x = px; h.y = t.y = py; h.vx = h.vy = 0; }
      else { spring(h, px, py, 1100, dt); spring(t, h.x, h.y, 210, dt); }
      // size: slightly under-damped so it lands with a soft settle
      const base = mode === 'lens' ? lens : SIZE[mode];
      const goal = base * (down ? SIZE.down : 1), k = 260;
      for (let n = 0, sub = Math.ceil(dt * 240), hs = dt / sub; n < sub; n++) {
        s.dv += (k * (goal - s.v) - 2 * Math.sqrt(k) * 0.72 * s.dv) * hs; s.v += s.dv * hs;
      }
      const vis = seen && inside ? 1 : 0;
      o.v += (vis - o.v) * Math.min(1, dt * 14);

      /* snap plate: follows the control, leans a little toward the pointer (magnetic), presses in on click */
      let moving = false;
      const snapped = mode === 'snap' && target && target.isConnected;
      if (snapped) {
        const m = measure(target);
        const lean = calm ? 0 : 0.12, press = down ? 0.96 : 1;
        const tx = m.cx + (px - m.cx) * lean, ty = m.cy + (py - m.cy) * lean;
        if (plRest) { pl.x = h.x; pl.y = h.y; pw.x = pw.y = s.v; plRest = false; }
        if (calm) { pl.x = tx; pl.y = ty; pw.x = m.w * press; pw.y = m.h * press; }
        else { spring(pl, tx, ty, 900, dt); spring(pw, m.w * press, m.h * press, 700, dt); }
        pa = m.ang; pr = m.rad;
        moving = Math.abs(pl.x - tx) + Math.abs(pl.y - ty) + Math.abs(pw.x - m.w * press) + Math.abs(pw.y - m.h * press) > 0.3;
      } else if (!plRest) {
        // let go: the plate shrinks back into the blob at the pointer
        spring(pl, h.x, h.y, 900, dt); spring(pw, 0, 0, 900, dt);
        if (pw.x < 0.5 && pw.y < 0.5) { plRest = true; }
        moving = true;
      }
      pv.v += ((snapped ? 1 : 0) - pv.v) * Math.min(1, dt * 22);

      const sp = Math.hypot(h.vx, h.vy), st = reduced ? 0 : Math.min(0.5, sp / 2600);
      const ang = Math.atan2(h.vy, h.vx), d = s.v / 100;
      const tx = t.x - h.x, ty = t.y - h.y, td = d * 0.62 * (1 - Math.min(1, Math.hypot(tx, ty) / 220) * 0.35);
      box.current.style.transform = `translate3d(${h.x - C}px,${h.y - C}px,0)`;
      box.current.style.opacity = o.v.toFixed(3);
      head.current.style.transform = `translate(-50%,-50%) rotate(${ang}rad) scale(${d * (1 + st)},${d / (1 + st)})`;
      tail.current.style.transform = `translate(-50%,-50%) translate(${Math.max(-C + 30, Math.min(C - 30, tx))}px,${Math.max(-C + 30, Math.min(C - 30, ty))}px) scale(${td})`;

      const p = plate.current;
      if (plRest) { if (p.style.opacity !== '0') p.style.opacity = '0'; }
      else {
        const w = Math.max(0, pw.x), hh = Math.max(0, pw.y);
        p.style.width = `${w.toFixed(1)}px`; p.style.height = `${hh.toFixed(1)}px`;
        p.style.borderRadius = `${Math.min(snapped ? pr : 999, w / 2, hh / 2).toFixed(1)}px`;
        p.style.transform = `translate3d(${(pl.x - w / 2).toFixed(1)}px,${(pl.y - hh / 2).toFixed(1)}px,0) rotate(${pa}rad)`;
        p.style.opacity = (o.v * Math.max(pv.v, Math.min(1, w / 30))).toFixed(3);
      }

      const busy = Math.abs(px - h.x) + Math.abs(py - h.y) + Math.abs(tx) + Math.abs(ty) > 0.3 || sp > 2 ||
        Math.abs(goal - s.v) > 0.2 || Math.abs(s.dv) > 0.2 || Math.abs(vis - o.v) > 0.01 ||
        moving || Math.abs((snapped ? 1 : 0) - pv.v) > 0.01 || snapped; // a snapped control may itself be moving (scroll, menu intro)
      raf = busy ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    const AC = new AbortController(), on = { signal: AC.signal, passive: true };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      px = e.clientX; py = e.clientY; inside = true;
      if (!seen) { seen = true; h.x = t.x = px; h.y = t.y = py; s.v = SIZE.rest; }
      mode = pick(e.target); wake();
    }, on);
    addEventListener('scroll', () => { mode = pick(document.elementFromPoint(px, py)); wake(); }, on);
    addEventListener('pointerdown', () => { down = true; wake(); }, on);
    addEventListener('pointerup', () => { down = false; mode = pick(document.elementFromPoint(px, py)); wake(); }, on);
    /* things open and close under a still pointer (the menu, the video player): look again */
    addEventListener('click', () => setTimeout(() => { mode = pick(document.elementFromPoint(px, py)); wake(); }, 60), on);
    document.addEventListener('pointerleave', () => { inside = false; wake(); }, on);
    document.addEventListener('pointerenter', () => { inside = true; wake(); }, on);
    addEventListener('blur', () => { inside = false; wake(); }, on);

    html.classList.add('has-cursor');
    return () => { AC.abort(); cancelAnimationFrame(raf); html.classList.remove('has-cursor'); };
  }, []);

  return (
    <>
      <div className="cur-plate" ref={plate} aria-hidden="true" />
      <div className="cur" ref={box} aria-hidden="true">
        <svg width="0" height="0" style={{ position: 'absolute' }} focusable="false">
          <filter id="cur-goo" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="5" />
            <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -8" />
          </filter>
        </svg>
        <i className="cur-t" ref={tail} />
        <i className="cur-h" ref={head} />
      </div>
    </>
  );
}
