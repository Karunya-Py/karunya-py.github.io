/* One switch for every animation that runs on its own (the swirl, the light rays, the build sequence, smooth
   scrolling and the magnetic sections). It starts from the system's reduced-motion setting, the reader can
   flip it from the page, and the choice is remembered. Things the reader drives directly, like dragging
   the carousel or opening a folder, keep working either way. */
const KEY = 'k-motion';
const sysReduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let still = (() => {
  try { const v = localStorage.getItem(KEY); if (v) return v === 'off'; } catch { /* private mode */ }
  return sysReduced();
})();
const subs = new Set();
const apply = () => document.documentElement.classList.toggle('still', still);
if (typeof document !== 'undefined') apply();

export const isStill = () => still;
export function setStill(v) {
  still = !!v; apply();
  try { localStorage.setItem(KEY, still ? 'off' : 'on'); } catch { /* private mode */ }
  subs.forEach(f => f(still));
}
export function onMotion(f) { subs.add(f); return () => subs.delete(f); }

import { useEffect, useState } from 'react';
export function useStill() {
  const [s, set] = useState(still);
  useEffect(() => onMotion(set), []);
  return s;
}

export function MotionToggle({ className = '' }) {
  const s = useStill();
  return (
    /* a switch, so the visible state and the announced state agree: "Motion, switch, on" */
    <button type="button" role="switch" aria-checked={!s} className={`motion-toggle ${className}`} onClick={() => setStill(!s)}>
      Motion <span className="mt-track" aria-hidden="true"><span className="mt-knob" /></span>
    </button>
  );
}
