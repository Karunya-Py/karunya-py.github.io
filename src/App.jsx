import { useEffect, useRef } from 'react';
import { prefetchDeferred } from './lazy.js';
import { ReactLenis, useLenis } from 'lenis/react';
import { isStill, onMotion } from './motion.jsx';
import Nav from './components/Nav.jsx';
import Loader from './components/Loader.jsx';
import Hero from './components/Hero.jsx';
import Sections from './components/Sections.jsx';
import Cursor from './components/Cursor.jsx';
import Magnet from './components/Magnet.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import ProjectPage from './components/ProjectPage.jsx';

const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = typeof matchMedia !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches;
const withLoader = typeof document !== 'undefined' && document.documentElement.classList.contains('loading');

export default function App() {
  const engine = useRef(null);
  useEffect(() => { prefetchDeferred(); }, []);
  /* the motion switch reaches the hall's swirl here */
  useEffect(() => {
    const set = s => engine.current?.setPaused?.(s);
    const id = setTimeout(() => set(isStill()), 0);
    const off = onMotion(set);
    return () => { clearTimeout(id); off(); };
  }, []);
  const page = (
    <>
      <a className="skip" href="#about">Skip to content</a>
      {withLoader && <Loader engine={engine} reduced={reduced} />}
      {fine && <Cursor />}
      <Nav />
      <CommandPalette />
      <ProjectPage />
      <main>
        <Hero engine={engine} />
        <Sections />
      </main>
    </>
  );
  if (reduced) return page;
  return (
    <ReactLenis root options={{ lerp: 0.075, wheelMultiplier: 0.9, smoothWheel: true, anchors: true, autoRaf: true }}>
      <Magnet />
      <StillScroll />
      {page}
    </ReactLenis>
  );
}

/* with motion off, the wheel scrolls natively instead of gliding */
function StillScroll() {
  const lenis = useLenis();
  useEffect(() => {
    if (!lenis) return undefined;
    const set = s => { lenis.options.smoothWheel = !s; };
    set(isStill());
    return onMotion(set);
  }, [lenis]);
  return null;
}
