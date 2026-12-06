import { useEffect } from 'react';
import { useLenis } from 'lenis/react';
import { isStill } from '../motion.jsx';

/* Magnetic sections. When you stop scrolling close to a good resting point, the page eases the last few
   hundred pixels for you. Resting points are the top of every section, the bottom of sections taller than
   the screen (so long sections can still be read to the end), and each stop of the sideways journey.
   It only acts after your own wheel, touch or key scroll, never fights a scroll that is still moving,
   and stays out of the way while the menu or the video player is open. */
const IDLE = 160;          // ms without scroll events before the page counts as resting
const EASE = t => 1 - Math.pow(1 - t, 3);

export default function Magnet() {
  const lenis = useLenis();

  useEffect(() => {
    if (!lenis) return undefined;
    const html = document.documentElement;
    let timer = 0, lastInput = 0, snapping = false, pointerDown = false;

    const points = () => {
      const vh = innerHeight, y0 = scrollY, out = [0];
      document.querySelectorAll('main > section').forEach(sec => {
        const r = sec.getBoundingClientRect(), top = r.top + y0, h = r.height;
        if (sec.id === 'journey' && sec.classList.contains('jr-h')) {
          // the pinned journey: one resting point per stop, each panel centred
          const span = h - vh, n = sec.querySelectorAll('.jr-panel').length;
          for (let i = 0; i < n; i++) out.push(top + (span * i) / Math.max(1, n - 1));
          out.push(top + h); // the next section's start, if it is the stack
          return;
        }
        out.push(top);
        if (h > vh * 1.1) out.push(top + h - vh);
      });
      return out;
    };

    const settle = () => {
      timer = 0;
      if (snapping || pointerDown || isStill()) return;
      if (performance.now() - lastInput > 1600) return;            // only after the reader's own scrolling
      if (html.classList.contains('loading') || html.classList.contains('menu-open') || lenis.isStopped) return;
      if (document.querySelector('.vp')) return;                    // video player open
      const y = lenis.scroll, vh = innerHeight;
      const reach = Math.min(vh * (matchMedia('(pointer: coarse)').matches ? 0.16 : 0.22), 240);
      let best = null, bd = Infinity;
      for (const p of points()) {
        const d = Math.abs(p - y);
        if (d < bd) { bd = d; best = p; }
      }
      if (best === null || bd < 2 || bd > reach) return;
      snapping = true;
      lenis.scrollTo(best, {
        duration: 0.45 + Math.min(0.5, bd / 600), easing: EASE,
        onComplete: () => { snapping = false; },
      });
      // if something interrupts the tween, release the flag anyway
      setTimeout(() => { snapping = false; }, 1200);
    };

    const onScroll = () => {
      if (snapping) return;
      clearTimeout(timer);
      timer = setTimeout(settle, IDLE);
    };
    const input = () => { lastInput = performance.now(); if (snapping) snapping = false; };
    const keys = e => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key)) input(); };
    const down = () => { pointerDown = true; };
    const up = () => { pointerDown = false; input(); };

    lenis.on('scroll', onScroll);
    addEventListener('wheel', input, { passive: true });
    addEventListener('touchstart', down, { passive: true });
    addEventListener('touchend', up, { passive: true });
    addEventListener('keydown', keys);
    return () => {
      lenis.off('scroll', onScroll); clearTimeout(timer);
      removeEventListener('wheel', input); removeEventListener('touchstart', down);
      removeEventListener('touchend', up); removeEventListener('keydown', keys);
    };
  }, [lenis]);

  return null;
}
