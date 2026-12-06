import { useEffect, useRef } from 'react';
import { createHall } from '../engine/hall.js';

export default function Hero({ engine }) {
  const canvas = useRef(null), stage = useRef(null), copy = useRef(null), live = useRef(null);

  useEffect(() => {
    const hall = createHall({ canvas: canvas.current, stageEl: stage.current, copyEl: copy.current, live: live.current });
    engine.current = hall;
    /* on a repeat visit there is no loader, so the entrance plays on its own, a little shorter */
    if (!document.documentElement.classList.contains('loading')) hall.intro?.(1900);
    return () => { hall.destroy(); engine.current = null; };
  }, [engine]);

  return (
    <div className="stage" id="stage" ref={stage}>
      <section className="hero" id="top" aria-label="Introduction">
        <canvas ref={canvas} tabIndex={0} role="application"
          aria-label="A swirl of white and coloured particles in a dark hall. Move across it to stir the swirl. Keyboard: arrow keys stir, Space pulses." />
        <div className="copy" ref={copy}>
          <p className="lbl">Between logic and imagination</p>
          <h1 className="name">Karunya Muddana</h1>
          <p className="sub">I design and build AI systems, from the agents you talk to down to the models underneath. Working from Hyderabad.</p>
        </div>
        <p className="sr" aria-live="polite" ref={live} />
      </section>
    </div>
  );
}
