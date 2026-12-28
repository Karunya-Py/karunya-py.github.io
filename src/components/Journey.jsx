import { Suspense, useEffect, useRef, useState } from 'react';
import { useLenis } from 'lenis/react';

import { deferred } from '../lazy.js';
import { useStill } from '../motion.jsx';
import TataChart from './TataChart.jsx';
const SideRays = deferred(() => import('./bits/SideRays.jsx'));

/* How K got here, told as a pinned horizontal sequence: scrolling down moves you sideways through time.
   React Bits' SideRays lights the room from the top-left (the same light as the hall in the hero), a rail at
   the bottom marks each stop and fills as you travel, and every panel drifts a little against the track.
   Phones and reduced motion get the same panels stacked vertically, with no pinning. */

const AGENTS = [
  ['Research', 'Pipelines that search, read and cite before they write'],
  ['Coding', 'Agents that plan, write and test code'],
  ['Memory', 'Agents that remember across conversations'],
  ['WhatsApp', 'An agent that manages a WhatsApp account'],
  ['Clones', 'Commercial agents, rebuilt to see how they work'],
  ['Voice', 'Live voice agents on real phone calls, with ElevenLabs and Twilio'],
];

/* what comes next, dated so it stays honest; update the date when the plan moves */
const NEXT_UPDATED = 'December 2026';
const NEXT = [
  { when: 'Now', title: 'MyDBMS', line: 'A small database in Rust, with its own query language', state: 'now' },
  { when: 'From 15 Jan', title: 'A whole month of open source', line: 'Already started: the fixes so far are further up this page', state: 'next' },
];

const STOPS = [
  {
    tick: 'Year 1 · Sem 1', era: 'Year 1, first semester', title: 'K_LIB',
    body: 'A library management system for Indian schools, and where I learned SQL: I designed every table myself, from books and copies to members, borrowing and fines. Scan an ISBN and the book fills itself in. Overdue fines work themselves out every night.',
    chips: ['SQL', 'MySQL', 'FastAPI', 'Python'], media: 'klib',
  },
  {
    tick: 'Year 1 · Sem 2', era: 'Year 1, second semester', title: 'Tata Motors stock prediction',
    body: 'Five years of daily prices, a dozen technical indicators, XGBoost. Shuffled, the model looked clever. Tested forward in time it scored 49%, a coin flip, and buy-and-hold beat it. The code is gone. The lesson stayed: test it the way the world will use it.',
    chips: ['Python', 'XGBoost', 'Time series'], media: 'tata',
  },
  {
    tick: 'Year 1 → 2', era: 'In between', title: 'Then, a lot of agents',
    body: 'Somewhere along the way I stopped counting. Each one taught me something the last one did not.',
    media: 'agents',
  },
  {
    tick: 'Next', era: 'Year 2', title: 'What comes next',
    body: 'Spine took five days from an empty folder to v1.0. The protein model is done too. Next is a database in Rust, learning the language as I go, with a first release by 15 January. I’ve already started on open source, and from then it gets a whole month.',
    media: 'now',
  },
];

/* how much you scroll for each pixel travelled sideways: under 1, the journey moves faster than the wheel */
const PACE = 0.55;

const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Journey() {
  const root = useRef(null), pin = useRef(null), track = useRef(null), fill = useRef(null);
  const [active, setActive] = useState(0);
  const lenis = useLenis();
  const still = useStill();
  const geo = useRef({ horizontal: false, travel: 0, span: 1 });

  useEffect(() => {
    const el = root.current, tr = track.current;
    const panels = [...tr.querySelectorAll('.jr-panel')];
    const mq = matchMedia('(min-width: 761px)');
    let raf = 0, lastActive = -1;

    const layout = () => {
      const horizontal = mq.matches && !reducedMotion();
      el.classList.toggle('jr-h', horizontal);
      if (!horizontal) { el.style.height = ''; tr.style.transform = ''; geo.current = { horizontal: false, travel: 0, span: 1 }; return; }
      const travel = Math.max(0, tr.scrollWidth - innerWidth);
      const span = travel * PACE;
      el.style.height = `${span + innerHeight}px`;
      geo.current = { horizontal: true, travel, span: Math.max(1, span) };
    };
    const draw = () => {
      raf = 0;
      const g = geo.current;
      let p = 0;
      if (g.horizontal) {
        p = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / g.span));
        tr.style.transform = `translate3d(${-p * g.travel}px,0,0)`;
      } else {
        const r = el.getBoundingClientRect();
        p = Math.min(1, Math.max(0, (innerHeight * 0.5 - r.top) / r.height));
      }
      fill.current.style.transform = `scaleX(${p})`;
      /* each panel knows how far it is from the middle of the screen: content eases in, media drifts */
      let best = 0, bestD = 9;
      panels.forEach((pn, i) => {
        const r = pn.getBoundingClientRect();
        const d = g.horizontal ? (r.left + r.width / 2 - innerWidth / 2) / innerWidth : (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        pn.style.setProperty('--d', Math.max(-1.5, Math.min(1.5, d)).toFixed(3));
        if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
        const v = pn.querySelector('video');
        if (v) { if (Math.abs(d) < 0.7) v.play().catch(() => {}); else v.pause(); }
      });
      if (best !== lastActive) { lastActive = best; setActive(best); }
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const relayout = () => { layout(); kick(); };

    const ro = new ResizeObserver(relayout); ro.observe(tr);
    addEventListener('resize', relayout); addEventListener('scroll', kick, { passive: true });
    mq.addEventListener?.('change', relayout);
    relayout();
    return () => { ro.disconnect(); removeEventListener('resize', relayout); removeEventListener('scroll', kick); mq.removeEventListener?.('change', relayout); cancelAnimationFrame(raf); };
  }, []);

  /* clicking a stop on the rail travels there */
  const go = i => {
    const el = root.current, g = geo.current;
    let y;
    if (g.horizontal) y = el.offsetTop + (i / (STOPS.length - 1)) * g.span;
    else y = el.querySelectorAll('.jr-panel')[i].getBoundingClientRect().top + scrollY - innerHeight * 0.15;
    if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else scrollTo({ top: y, behavior: reducedMotion() ? 'auto' : 'smooth' });
  };

  return (
    <section className="journey" id="journey" aria-labelledby="journey-h" ref={root}>
      <div className="jr-pin" ref={pin}>
        <div className="jr-rays" aria-hidden="true">
          <Suspense fallback={null}>
          <SideRays rayColor1="#f4f4f2" rayColor2="#9ccbe8" blend={0.45} origin="top-left" speed={still ? 0 : 1.4} intensity={1.35}
            spread={2.3} density={6} sharpness={0.55} falloff={1.35} glow={0.7} saturation={0.55} dust={0.35}
            followMouse mouseInfluence={0.35} opacity={0.9} maxDevicePixelRatio={1.5} />
          </Suspense>
        </div>
        <header className="jr-head">
          <p className="lbl">Journey</p>
          <h2 id="journey-h" data-cursor="lens">How I got here</h2>
        </header>

        <ol className="jr-track" ref={track}>
          {STOPS.map((s, i) => (
            <li className={`jr-panel jr-p-${s.media}`} key={s.title}>
              <div className="jr-text">
                <span className="jr-idx" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <p className="jr-era">{s.era}</p>
                <h3 data-cursor="lens">{s.title}</h3>
                <p className="jr-body">{s.body}</p>
                {s.chips && <ul className="jr-chips" aria-label="Built with">{s.chips.map(c => <li key={c}>{c}</li>)}</ul>}
                {s.media === 'tata' && <a className="btn-s jr-link" href="journey/tata-motors-report.pdf" target="_blank" rel="noopener noreferrer">Read the report (PDF) <span aria-hidden="true">↗</span></a>}
              </div>
              <div className="jr-media">
                {s.media === 'klib' && (
                  <figure className="jr-frame">
                    <video src="journey/klib.mp4" poster="journey/klib-poster.webp" muted loop playsInline preload="metadata" aria-label="K_LIB walkthrough" />
                  </figure>
                )}
                {s.media === 'tata' && (
                  <figure className="jr-frame jr-fig">
                    <TataChart />
                    <figcaption>The model against buy-and-hold over 2024, redrawn from the original chart. Buy-and-hold won.</figcaption>
                  </figure>
                )}
                {s.media === 'agents' && (
                  <ul className="jr-agents">
                    {AGENTS.map(([k, d], j) => (
                      <li key={k} style={{ '--j': j }}><i aria-hidden="true" /><strong>{k}</strong><span>{d}</span></li>
                    ))}
                  </ul>
                )}
                {s.media === 'now' && (
                  <div className="jr-next">
                    <ol>
                      {NEXT.map(n => (
                        <li key={n.title} className={n.state === 'now' ? 'is-now' : ''}>
                          <span className="jr-next-w">{n.when}</span>
                          <strong>{n.title}</strong>
                          <span className="jr-next-d">{n.line}</span>
                        </li>
                      ))}
                    </ol>
                    <p className="jr-next-u">Updated {NEXT_UPDATED}</p>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>

        <nav className="jr-rail" aria-label="Journey stops">
          <i className="jr-rail-line" aria-hidden="true"><b ref={fill} /></i>
          <ol>
            {STOPS.map((s, i) => (
              <li key={s.tick}>
                <button type="button" className={i === active ? 'on' : ''} aria-current={i === active ? 'step' : undefined} onClick={() => go(i)}>
                  <i aria-hidden="true" />{s.tick}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </section>
  );
}
