import { Suspense, useEffect, useRef, useState } from 'react';
import { deferred } from '../lazy.js';
const DitherVeil = deferred(() => import('./bits/DitherVeil.jsx'));
const PixelTrail = deferred(() => import('./bits/PixelTrail.jsx'));
import { runSwarm } from '../swarm/swarm.js';
import { isStill, onMotion } from '../motion.jsx';

/* About, laid out the way Apple lays out its product tiles (HIG: order by importance from the top leading
   corner, group with negative space and containers, keep spacing consistent, say it in as few words as
   possible), and built on screen by the agent swarm the first time it scrolls into view. */

const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* every word gets its own span so an agent can write it; screen readers still read the sentence normally */
function Words({ text, as: Tag = 'span', className }) {
  const parts = text.split(/(\s+)/);
  return (
    <Tag className={className}>
      {parts.map((w, i) => (/^\s+$/.test(w) ? w : <span className="sw-w" key={i}>{w}</span>))}
    </Tag>
  );
}

const STATEMENT = 'Exploring the why before building the how';

export default function About() {
  const root = useRef(null);
  const [pre] = useState(() => !reduced && !isStill());

  useEffect(() => {
    if (reduced || isStill()) return;
    const section = root.current;
    let run = null;
    const io = new IntersectionObserver(([e]) => {
      if (!run && e.isIntersecting && e.intersectionRatio > 0.22) { run = runSwarm(section); return; }
      /* scrolled past before it finished: show the finished section instead of building off screen */
      if (run && !e.isIntersecting && e.boundingClientRect.bottom < 0) run.finish();
    }, { threshold: [0, 0.22, 0.4] });
    io.observe(section.querySelector('.ab-grid'));
    /* motion switched off mid-build: show the finished section */
    const off = onMotion(still => { if (!still) return; if (run) run.finish(); else { io.disconnect(); run = runSwarm(section); run.finish(); } });
    return () => { io.disconnect(); off(); run && run.finish(); };
  }, []);

  return (
    <section className={`about${pre ? ' sw-pre' : ''}`} id="about" aria-labelledby="about-h" ref={root}>
      <div className="ab-in">
        <p className="lbl ab-lbl" id="about-h">About</p>
        <div className="ab-grid">
          <figure className="t t-photo" data-sw="photo" data-cursor="hide">
            <div className="ab-media" aria-hidden="true">
              <Suspense fallback={null}>
              <DitherVeil src="portrait.webp" fit="cover" pattern="atkinson" pixelSize={3} levels={2} palette="duotone"
                inkColor="#0b0b0c" paperColor="#efeee9" contrast={1.04} brightness={0.1} revealRadius={0} clickBurst={false} />
              <PixelTrail imageSrc="portrait.webp" gridSize={44} trailSize={0.1} maxAge={650} interpolate={6}
                gooeyFilter={null} shape="square" gap={0.06} decay="dither" shine={0.25} glow={0.2} />
              </Suspense>
            </div>
            <figcaption className="ab-cap"><Words text="Hyderabad, India" /></figcaption>
            <span className="sr">Portrait of Karunya Muddana, rendered in 1-bit pixels.</span>
          </figure>

          {/* who you help and the outcome, then how the work gets done */}
          <article className="t t-statement" data-sw="statement">
            <h2 data-sw-type data-cursor="lens" data-cursor-scale="1.35" data-full={STATEMENT}>
              <span className="sw-ghost">Exploring the <em className="ab-why" data-sw-num>why</em> before building the how</span><span className="sw-live" aria-hidden="true" />
            </h2>
            <div className="ab-copy">
              <Words as="p" className="ab-value" text="I help founders and small teams turn the way they work into AI and web products they can rely on." />
              <Words as="p" className="sw-p" text="I start with the why: the workflow, the data, the maths underneath. Then I build the smallest version that works, put it in front of the people who will use it, and tighten it until it holds up." />
            </div>
          </article>

          {/* fit, a touch of personality, and one clear next step */}
          <section className="t t-fit" data-sw="fit" aria-label="Working together">
            <Words as="p" className="t-lbl" text="Working together" />
            <Words as="p" className="ab-fit" text="Open to internships and freelance work, alongside my B.Tech in computer science at GITAM, Hyderabad. Off the clock, I make maths videos on YouTube." />
            <div className="ab-cta">
              <a className="btn-p" href="#contact">Start a project</a>
              <a className="btn-s" href="#projects">See the work <span aria-hidden="true">→</span></a>
            </div>
          </section>
        </div>
      </div>

      <div className="sw-layer" aria-hidden="true" />
      <div className="sw-hud" hidden>
        <i aria-hidden="true" /><span className="sw-st" aria-hidden="true">Starting</span><span className="sw-n" aria-hidden="true" />
        <button type="button" aria-label="Skip the build animation">Skip <kbd>esc</kbd></button>
      </div>
    </section>
  );
}
