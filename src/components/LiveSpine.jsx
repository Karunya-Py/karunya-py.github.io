import { useEffect, useRef, useState } from 'react';
import { File02Icon } from '@hugeicons/core-free-icons';
import { useLenis } from 'lenis/react';
import PromptBar from './bits/PromptBar.jsx';
import { INVOICES } from '../spine-js/data.js';
import { runInvoiceSpine } from '../spine-js/spine.js';
import { MODELS, hasWebGPU, loadModel } from '../spine-js/model.js';

/* Spine, running for real in the visitor's browser: a port of its loop drives the invoice graph, and a small
   Qwen model runs on their GPU through WebLLM. Nothing is sent anywhere. React Bits' PromptBar is the input:
   @ picks an invoice, the model menu picks the model. */

const vendorOf = k => INVOICES[k].split('\n')[0];
const SOURCES = Object.keys(INVOICES).map(k => ({ key: k, name: k, description: vendorOf(k), icon: File02Icon }));
const NODES = ['extractor', 'check_fields', 'check_order', 'review', 'writer', 'record'];
const SUGGEST = [
  ['ZP-26-0093', 'the drums don’t match the order'],
  ['INV-2026-0417', 'everything matches'],
  ['LS-1182', 'no purchase order on it'],
  ['RIG-4471', 'one line’s amount is wrong'],
];
const prompt = id => `Check and validate the invoice with the number ${id}`;

export default function LiveSpine({ open, onClose }) {
  const [gpu, setGpu] = useState(null);           // null: checking
  const [phase, setPhase] = useState('idle');     // idle | loading | running | review | done
  const [progress, setProgress] = useState(null);
  const [rows, setRows] = useState([]);
  const [node, setNode] = useState(null);
  const [csv, setCsv] = useState([]);
  const [ask, setAsk] = useState(null);           // the paused run, waiting for a person
  const [modelKey, setModelKey] = useState(MODELS[0].key);
  const abort = useRef(null), list = useRef(null), dialog = useRef(null), back = useRef(null);
  const lenis = useLenis();

  useEffect(() => { if (open && gpu === null) hasWebGPU().then(setGpu); }, [open, gpu]);
  useEffect(() => {
    if (!open) return undefined;
    back.current = document.activeElement;
    lenis?.stop();
    document.documentElement.classList.add('live-open');
    requestAnimationFrame(() => dialog.current?.querySelector('textarea, button')?.focus());
    const key = e => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', key);
    return () => {
      removeEventListener('keydown', key);
      lenis?.start();
      document.documentElement.classList.remove('live-open');
      back.current?.focus?.();
    };
  }, [open, lenis, onClose]);
  useEffect(() => { const l = list.current; if (l) l.scrollTop = l.scrollHeight; }, [rows]);

  const send = async (text, opts = {}) => {
    if (!text || phase === 'loading' || phase === 'running' || phase === 'review') return;
    const chosen = MODELS.find(m => m.name === opts.model?.name || m.key === opts.model?.key)?.key || modelKey;
    setModelKey(chosen);
    const ctrl = new AbortController(); abort.current = ctrl;
    setRows(r => [...r, { kind: 'user', text }]);
    let model;
    try {
      setPhase('loading');
      model = await loadModel(chosen, p => setProgress(p));
      setProgress(null);
    } catch (e) {
      setPhase('idle');
      setRows(r => [...r, { kind: 'error', text: `The model could not load here: ${e.message || e}. This needs desktop Chrome or Edge with WebGPU, and the site must be allowed to download from huggingface.co.` }]);
      return;
    }
    setPhase('running');
    const sheet = [];
    let n = 0;
    /* the pause: the run waits here until the visitor approves, rejects or stops it */
    const review = state => new Promise((resolve, reject) => {
      const stopped = () => { setAsk(null); reject(new DOMException('Stopped', 'AbortError')); };
      if (ctrl.signal.aborted) { stopped(); return; }
      ctrl.signal.addEventListener('abort', stopped, { once: true });
      setPhase('review');
      setAsk({ check: state.check, answer: (approved, note) => {
        ctrl.signal.removeEventListener('abort', stopped);
        setAsk(null); setPhase('running');
        setRows(r => [...r, { kind: 'user', text: `${approved ? 'Approved' : 'Rejected'}${note ? `: ${note}` : ''}` }]);
        resolve({ approved, note });
      } });
    });
    const emit = ev => {
      if (ev.type === 'node') { setNode(ev.node); return null; }
      if (ev.type === 'model') { const id = `m${n++}`; setRows(r => [...r, { kind: 'model', id, node: ev.node, text: '' }]); return id; }
      if (ev.type === 'delta') { setRows(r => r.map(x => (x.id === ev.id ? { ...x, text: x.text + ev.delta } : x))); return null; }
      if (ev.type === 'model-done') { setRows(r => r.map(x => (x.id === ev.id ? { ...x, text: ev.text, done: true } : x))); return null; }
      if (ev.type === 'tool') { setRows(r => [...r, { kind: 'tool', ...ev }]); return null; }
      if (ev.type === 'decision') { setRows(r => [...r, { kind: 'decision', node: ev.node, text: ev.text }]); return null; }
      return null;
    };
    try {
      const t0 = performance.now();
      const result = await runInvoiceSpine({ model, input: text, emit, signal: ctrl.signal, review, register: sheet });
      const secs = Math.round((performance.now() - t0) / 1000);
      setCsv(c => [...c, ...sheet]);
      setRows(r => [...r, { kind: 'result', text: String(result || 'No answer'), secs, model: MODELS.find(m => m.key === chosen)?.name }]);
    } catch (e) {
      setRows(r => [...r, { kind: 'error', text: e.name === 'AbortError' ? 'Stopped.' : `The run failed: ${e.message || e}` }]);
    }
    setNode(null);
    setPhase('done');
  };
  const stop = () => abort.current?.abort();

  if (!open) return null;
  const pct = progress ? Math.round((progress.progress || 0) * 100) : 0;
  const busy = phase === 'loading' || phase === 'running' || phase === 'review';

  return (
    <div className="live" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="live-box" role="dialog" aria-modal="true" aria-labelledby="live-h" ref={dialog}>
        <header className="live-head">
          <div>
            <h2 id="live-h">Run Spine live</h2>
            <ol className="live-nodes" aria-label="Where the run is">
              {NODES.map(k => <li key={k} className={node === k ? 'on' : ''} aria-current={node === k ? 'step' : undefined}>{k}</li>)}
            </ol>
          </div>
          <button type="button" className="live-x" onClick={onClose} aria-label="Close">×</button>
        </header>

        <div className="live-body" data-lenis-prevent ref={list} aria-live="polite">
          {rows.length === 0 && (
            <div className="live-intro">
              <p>This is the invoice agent from Spine, running in your browser. The Spine on GitHub is Python, so this is a small JavaScript port of it: the model reads the invoice, code checks every number, you approve or reject it, and the model writes to the vendor. The model runs on your own GPU, and nothing you type leaves this page.</p>
              <p className="live-dim">The first run downloads the model (about 1 GB for Qwen3 1.7B), then your browser keeps it. Small models make mistakes; that is part of what this shows.</p>
              {gpu === false && <p className="live-warn">Your browser doesn’t offer WebGPU, so the model can’t run here. Desktop Chrome or Edge can. The replay on the page shows a recorded run.</p>}
              <ul className="live-sugg">
                {SUGGEST.map(([id, why]) => (
                  <li key={id}><button type="button" disabled={gpu === false} onClick={() => send(prompt(id))}><strong>{id}</strong><span>{why}</span></button></li>
                ))}
              </ul>
            </div>
          )}
          {rows.map((r, i) => <Row key={r.id || i} r={r} />)}
          {ask && <Review ask={ask} />}
          {phase === 'loading' && (
            <div className="live-load" role="status">
              <span>{progress?.text ? progress.text.replace(/\[.*?\]\s*/, '') : 'Starting the model…'}</span>
              <i style={{ '--p': `${pct}%` }} />
            </div>
          )}
          {csv.length > 0 && phase === 'done' && (
            <div className="live-csv">
              <p>invoice-register.csv</p>
              <code>{csv.map(r => r.join(', ')).join('\n')}</code>
            </div>
          )}
        </div>

        <div className="live-input">
          <PromptBar placeholder="Check and validate the invoice with the number @…" sources={SOURCES} commands={[]}
            models={MODELS} defaultModel={MODELS[0].key} efforts={[]} busy={busy} onSend={send} onStop={stop}
            background="#1c1c1f" color="#f4f4f2" menuBackground="#26262a" sparkColor="#bab3ec" width={560} radius={18} />
        </div>
      </div>
    </div>
  );
}

/* the person's turn. The field and buttons answer the paused run */
function Review({ ask }) {
  const [note, setNote] = useState('');
  const box = useRef(null);
  useEffect(() => { box.current?.scrollIntoView({ block: 'nearest' }); box.current?.querySelector('input')?.focus({ preventScroll: true }); }, []);
  return (
    <form className="live-review" ref={box} onSubmit={e => e.preventDefault()}>
      <p><strong>The run is paused for you.</strong> The check says {ask.check}. What should happen to this invoice?</p>
      <label htmlFor="live-note">Note to the vendor (optional)</label>
      <input id="live-note" name="note" type="text" value={note} onChange={e => setNote(e.target.value)} autoComplete="off" placeholder="We ordered 40 drums at 1,180…" />
      <div>
        <button type="button" className="btn-p" onClick={() => ask.answer(true, note.trim())}>Approve</button>
        <button type="button" className="live-no" onClick={() => ask.answer(false, note.trim())}>Reject</button>
      </div>
    </form>
  );
}

function Row({ r }) {
  if (r.kind === 'user') return <div className="lr lr-user">{r.text}</div>;
  if (r.kind === 'decision') return <div className="lr lr-dec"><span className="lr-who">{r.node}</span><code>{r.text}</code></div>;
  if (r.kind === 'tool') {
    const res = r.result.length > 600 ? `${r.result.slice(0, 600)}…` : r.result;
    return (
      <div className="lr lr-tool">
        <span className="lr-who">{r.node} · tool · {r.name}</span>
        <details><summary>{Object.keys(r.args || {}).length ? JSON.stringify(r.args) : 'no arguments'}</summary><code>{res}</code></details>
      </div>
    );
  }
  if (r.kind === 'model') {
    const call = /^\s*CALL\s/i.test(r.text);
    return (
      <div className={`lr lr-model${r.done ? '' : ' is-live'}`}>
        <span className="lr-who">{r.node}{call ? ' · asks for a tool' : ''}</span>
        <code>{r.text || '…'}</code>
      </div>
    );
  }
  if (r.kind === 'result') {
    const ok = r.text === 'APPROVED', bad = r.text === 'REJECTED';
    return (
      <div className={`lr lr-result${bad ? ' bad' : ok ? ' ok' : ''}`}>
        <span className="lr-who">Result · {r.model} · {r.secs} s</span>
        <strong>{r.text.length > 240 ? `${r.text.slice(0, 240)}…` : r.text}</strong>
      </div>
    );
  }
  return <div className="lr lr-err">{r.text}</div>;
}
