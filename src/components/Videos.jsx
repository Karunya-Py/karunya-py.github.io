import { Suspense, useEffect, useRef, useState, useCallback } from 'react';
import { useLenis } from 'lenis/react';

import { deferred } from '../lazy.js';
const FlexCarousel = deferred(() => import('./bits/FlexCarousel.jsx'));

/* YouTube series on React Bits' FlexCarousel: a row of thumbnails bent through invisible glass.
   Clicking a side card brings it to the centre; clicking the centred card (or Enter) lifts it out into a
   player (FLIP) that plays the video inline. The page's vertical scroll is never captured by the row. */

const CHANNEL = 'https://www.youtube.com/@KarunyaMuddana';
/* id: null = link not known yet, the card opens the channel instead */
const VIDS = [
  { id: 'SE5nOJ7FUew', img: 'yt/quadratic.webp', t: 'The Quadratic Formula: nobody shows you where it comes from', topic: 'Quadratics' },
  { id: 'BSjIySw9FkU', img: 'yt/derivative.webp', t: 'The Derivative: A Machine for Measuring Change', topic: 'Calculus' },
  { id: null, img: 'yt/delta.webp', t: 'What Happens When Δ Is Negative', topic: 'Quadratics · Short', short: true },
  { id: 'BqkoKuJMu1M', img: 'yt/sine.webp', t: 'Where Did Sine Come From? Part 1', topic: 'Trigonometry' },
  { id: '9HWuemvpVfc', img: 'yt/triangle.webp', t: 'The Triangle Was Secretly a Circle. Part 2', topic: 'Trigonometry' },
  { id: 'pI2AghHwSmQ', img: 'yt/e.webp', t: 'The Strange Number Hiding Inside Growth', topic: 'Exponentials' },
  { id: 'Mw9adpXBDt4', img: 'yt/euler.webp', t: 'The Formula That Turns e Into Rotation', topic: 'Complex numbers' },
  { id: 'GGmJSG5RtxQ', img: 'yt/dsa.webp', t: 'WTF is Data Structures? DSA Ch.0', topic: 'Data structures' },
];
const ITEMS = VIDS.map(v => ({ src: v.img, alt: v.t, title: v.t, subtitle: v.topic }));
const href = v => (v.id ? `https://www.youtube.com/watch?v=${v.id}` : CHANNEL);
const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Videos() {
  const wrap = useRef(null);
  const [open, setOpen] = useState(null); // { i, rect }

  /* the centred card's on-screen box (cards are 16:9 and sit in the middle), so the player grows out of it */
  const CARD_H = 0.56;
  const cardRect = () => {
    const r = wrap.current.getBoundingClientRect(), h = r.height * CARD_H, w = h * 16 / 9;
    return new DOMRect(r.left + (r.width - w) / 2, r.top + (r.height - h) / 2, w, h);
  };
  const close = useCallback(() => setOpen(null), []);

  return (
    <section className="videos" id="videos" aria-labelledby="videos-h">
      <div className="vc-head">
        <p className="lbl">On YouTube</p>
        <h2 id="videos-h" data-cursor="lens">Nobody shows you where it comes from</h2>
      </div>
      <div className="vc-ring-wrap" ref={wrap}>
        <Suspense fallback={null}>
        <FlexCarousel items={ITEMS} preset="liquid" intro="rise" cardHeight={CARD_H} gap={18} radius={20} squeeze={0.18}
          focusOnClick={false} captureWheel={false} captions onSelect={i => setOpen({ i, rect: cardRect() })} />
        </Suspense>
      </div>
      <div className="vc-foot">
        <p>A maths series that derives each idea from the ground up, animated in Manim.</p>
        <a className="btn-s" href={CHANNEL} target="_blank" rel="noopener noreferrer">Visit the channel <span aria-hidden="true">↗</span></a>
      </div>
      {open && <Player vid={VIDS[open.i]} from={open.rect} onClose={close} onGone={() => wrap.current.querySelector('.flex-carousel')?.focus({ preventScroll: true })} />}
    </section>
  );
}

/* the card grows out of its place in the ring into a player, and shrinks back on close */
function Player({ vid, from, onClose, onGone }) {
  const panel = useRef(null), closeBtn = useRef(null);
  const [state, setState] = useState('enter'); // enter -> open -> leave
  const [play, setPlay] = useState(false);
  const lenis = useLenis();

  const invert = () => {
    const p = panel.current.getBoundingClientRect();
    const sx = from.width / p.width, sy = from.height / p.height;
    return `translate(${from.left + from.width / 2 - (p.left + p.width / 2)}px,${from.top + from.height / 2 - (p.top + p.height / 2)}px) scale(${sx},${sy})`;
  };
  useEffect(() => {
    lenis && lenis.stop();
    const el = panel.current;
    el.style.transition = 'none'; el.style.transform = reduced ? 'none' : invert();
    el.getBoundingClientRect();
    requestAnimationFrame(() => { el.style.transition = ''; el.style.transform = 'none'; setState('open'); });
    closeBtn.current.focus({ preventScroll: true });
    const t = setTimeout(() => setPlay(true), reduced ? 0 : 620);
    const key = e => { if (e.key === 'Escape') leave(); };
    addEventListener('keydown', key);
    return () => { clearTimeout(t); removeEventListener('keydown', key); lenis && lenis.start(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const leave = () => {
    setPlay(false); setState('leave');
    const el = panel.current;
    el.style.transform = reduced ? 'none' : invert();
    setTimeout(() => { onClose(); onGone(); }, reduced ? 0 : 520);
  };

  return (
    <div className={`vp vp-${state}`} role="dialog" aria-modal="true" aria-label={vid.t}>
      <button className="vp-scrim" tabIndex={-1} aria-hidden="true" onClick={leave} />
      <div className="vp-panel" ref={panel}>
        <img src={vid.img} alt="" />
        {play && vid.id && (
          <iframe src={`https://www.youtube-nocookie.com/embed/${vid.id}?autoplay=1&rel=0&modestbranding=1`} title={vid.t}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        )}
        {!vid.id && <a className="vp-go btn-p" href={href(vid)} target="_blank" rel="noopener noreferrer">Watch on YouTube</a>}
      </div>
      <div className="vp-bar">
        <p>{vid.t}</p>
        <a className="btn-s" href={href(vid)} target="_blank" rel="noopener noreferrer">Open on YouTube <span aria-hidden="true">↗</span></a>
        <button className="vp-x" ref={closeBtn} onClick={leave} aria-label="Close video">×</button>
      </div>
    </div>
  );
}
