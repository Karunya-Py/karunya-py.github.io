import { useEffect } from 'react';

/* When a white section sits under the menu, the menu bubbles turn black. Any section can register its white
   surface; one scroll listener checks them all. The bubbles sit in the top 72 px, so they flip as soon as a
   white edge gets there. */
const surfaces = new Set();
const check = () => {
  let on = false;
  surfaces.forEach(el => { const r = el.getBoundingClientRect(); if (r.top < 76 && r.bottom > 40) on = true; });
  document.documentElement.classList.toggle('on-light', on);
};

export function useOnLight(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!surfaces.size) { addEventListener('scroll', check, { passive: true }); addEventListener('resize', check); }
    surfaces.add(el); check();
    return () => {
      surfaces.delete(el); check();
      if (!surfaces.size) { removeEventListener('scroll', check); removeEventListener('resize', check); }
    };
  }, [ref]);
}
