import { Suspense, useEffect, useRef, useState } from 'react';
import { deferred } from '../lazy.js';
import { SpineFigure, FlowList, SPINE_FLOW } from './Figures.jsx';

/* A replay of one real Spine run (invoice ZP-26-0093) over the graph it ran on.
   Inputs and outputs are the ones in the repo (trial-case/invoice-register.csv and purchase-orders.json);
   the tool calls are the ones each agent is wired to make in trial-case/invoice-processing.py.
   Time is compressed: the real run took 70 s up to the pause and 29 s after it, on qwen3:4b. */
const STEPS = [
  { node: 'start', who: 'You', text: 'Check and validate the invoice with the number ZP-26-0093' },
  { node: 'extractor', who: 'tool · read_invoice', text: 'Zenith Packaging Co. · ZP-26-0093 · 27 Nov 2026 · PO-7745' },
  { node: 'extractor', who: 'extractor → JSON', code: true, text: '{ "vendor": "Zenith Packaging Co.", "invoice_no": "ZP-26-0093", "po_number": "PO-7745",\n  "lines": [ { "HDPE drum, 200 L", "qty": 46, "rate": 1240 }, …2 more ],\n  "total": 126425.2 }' },
  { node: 'check_fields', who: 'decision', code: true, text: '[decision] All required fields are present.' },
  { node: 'check_order', who: 'Python, not the model', code: true, text: '[check] ZP-26-0093 against PO-7745: INVALID\n  - HDPE drum: billed 46, ordered 40\n  - HDPE drum: billed at 1,240.00, ordered at 1,180.00' },
  { node: 'review', who: 'paused · a person', text: 'Rejected: “We ordered 40 drums at 1,180. Please send a corrected invoice.”' },
  { node: 'writer', who: 'tool · get_vendor_contact', text: 'Arjun Mehta, Zenith Packaging Co.' },
  { node: 'writer', who: 'writer → email', text: '“Hi Arjun Mehta, the invoice ZP-26-0093 for INR 126,425.20 has been rejected. We ordered 40 HDPE drums…”' },
  { node: 'record', who: 'Result', text: 'REJECTED, and written to the register. 99 s on a 4B model running locally, plus the wait for a person', last: true },
];
const STEP_MS = 1500;
/* the live version (WebLLM, PromptBar) only loads when someone asks for it */
const LiveSpine = deferred(() => import('./LiveSpine.jsx'), { prefetch: false });

export default function SpineRun({ narrow }) {
  const [i, setI] = useState(-1);          // -1: not started
  const [playing, setPlaying] = useState(false);
  const [live, setLive] = useState(false);
  const log = useRef(null), root = useRef(null);

  useEffect(() => {
    if (!playing) return undefined;
    if (i >= STEPS.length - 1) { setPlaying(false); return undefined; }
    const t = setTimeout(() => setI(v => v + 1), i < 0 ? 200 : STEP_MS);
    return () => clearTimeout(t);
  }, [playing, i]);
  useEffect(() => { const l = log.current; if (l) l.scrollTop = l.scrollHeight; }, [i]);
  /* the command palette can start it from anywhere */
  useEffect(() => {
    const go = () => { root.current?.scrollIntoView({ block: 'center' }); setI(-1); setPlaying(true); };
    const goLive = () => setLive(true);
    addEventListener('spine-replay', go); addEventListener('spine-live', goLive);
    return () => { removeEventListener('spine-replay', go); removeEventListener('spine-live', goLive); };
  }, []);

  const toggle = () => {
    if (playing) { setPlaying(false); return; }
    if (i >= STEPS.length - 1) setI(-1);
    setPlaying(true);
  };
  const active = i >= 0 ? STEPS[i].node : undefined;
  const done = i >= STEPS.length - 1;

  return (
    <div className="run" ref={root}>
      {narrow ? <FlowList items={SPINE_FLOW} active={active} label="The invoice agent's graph" /> : <SpineFigure active={active} />}
      <div className="run-bar">
        <button type="button" className="run-play" onClick={toggle} aria-label={playing ? 'Pause the replay' : done ? 'Replay the run again' : 'Replay a real run'}>
          <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>{playing ? 'Pause' : done ? 'Replay again' : 'Replay a real run'}
        </button>
        <input type="range" min={-1} max={STEPS.length - 1} step={1} value={i} aria-label="Step through the run"
          aria-valuetext={i < 0 ? 'Not started' : `Step ${i + 1} of ${STEPS.length}: ${STEPS[i].who}`}
          onChange={e => { setPlaying(false); setI(Number(e.target.value)); }} style={{ '--p': `${((i + 1) / STEPS.length) * 100}%` }} />
        <span className="run-n" aria-hidden="true">{Math.max(0, i + 1)}/{STEPS.length}</span>
      </div>
      <button type="button" className="run-live" onClick={() => { setPlaying(false); setLive(true); }}>
        Run it live in your browser <span aria-hidden="true">→</span>
      </button>
      {live && <Suspense fallback={null}><LiveSpine open={live} onClose={() => setLive(false)} /></Suspense>}
      <ol className="run-log" ref={log} aria-live="polite">
        {i < 0 && <li className="run-hint">Invoice ZP-26-0093 against its purchase order. Press play to watch the run step by step.</li>}
        {STEPS.slice(0, i + 1).map((s, k) => (
          <li key={k} className={`${k === i ? 'is-new' : ''}${s.last ? ' is-last' : ''}`}>
            <span className="run-who">{s.who}</span>
            {s.code ? <code>{s.text}</code> : <span className="run-t">{s.text}</span>}
          </li>
        ))}
      </ol>
      <p className="run-note">Inputs and outputs are from the run in the repo; time is compressed.</p>
    </div>
  );
}
