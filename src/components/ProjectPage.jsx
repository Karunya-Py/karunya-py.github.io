import { useEffect, useRef, useState } from 'react';
import { useLenis } from 'lenis/react';
import { ProteinFigure } from './Figures.jsx';
import ProteinCurves from './ProteinCurves.jsx';

/* A long-form write-up per project, opened at #/spine or #/protein (so it has its own address, works with the
   back button and can be shared). Everything here comes from the projects' own READMEs. */

const SPINE = {
  id: 'spine', kicker: 'Agent framework · v1.0 · December 2026', title: 'Spine',
  lead: 'A small AI agent runtime in plain Python, written to learn how agents work. It has an agent loop, tools, saved memory, custom graphs, multiple agents and runs you can pause, in about 500 lines. No agent framework and no API key: models run locally through Ollama.',
  facts: [['Size', 'About 500 lines'], ['Built in', 'Five days, from an empty folder'], ['Models', 'Local, through Ollama'], ['Tests', 'Loop and pause, about 2 s, no model needed']],
  code: 'https://github.com/Karunya-Py/spine',
  sections: [
    { h: 'The loop', body: ['A model can’t run anything. It can only ask for a tool, and the program around it decides what to do. This is one real run with qwen3:4b and two made-up tools.', 'The model remembers nothing between calls. Every call sends the recent messages again, up to the last 20 memory entries, with the newest tool result at the end.'],
      img: ['projects/spine/context-dark.svg', 'Three calls to the model in one run. Call 1 gets the question and asks for get_weather. Call 2 also gets that call and its result, and asks for to_farenheit. Call 3 gets all five messages and answers: 77 degrees Fahrenheit.'] },
    { h: 'Graphs', body: ['An agent is a dictionary of nodes. Each node does its work, then names the node that runs next. next can be a node’s name, a function that picks one from the state, or None to stop.'],
      img: ['projects/spine/graph-dark.svg', 'Each line of a nodes dictionary beside the node it creates. start goes to llm, llm goes to check. check goes to tools, or stops. tools goes back to llm.'] },
    { h: 'Several agents, and the hard part', body: ['An AgentNode runs another Spine as a single step, with its own tools, memory and system prompt.', 'The hard part is telling each model where a message came from. In this real run, the same text is the researcher’s answer, the lead’s tool result and the summarizer’s user message. At first I sent it to the lead as a user message too, and the model thought the user had pasted it in.'],
      img: ['projects/spine/agents-dark.svg', 'Three agents over 43 seconds. At 21 seconds the researcher’s answer reaches the lead as a tool result and the summarizer as a user message. At 43 seconds the lead answers.'] },
    { h: 'Pause and resume', body: ['A PauseNode stops a run so a person can look before it goes on. The state, the memory and the next node are saved to a file; resume picks up from there, even in another process. A pause inside an inner agent pauses the outer run too.'] },
    { h: 'The invoice agent', body: ['The first real agent on the runtime. It reads an invoice PDF, checks it against a purchase order and writes the verdict to a CSV file. The invoices, companies and tax IDs are made up.'],
      steps: ['extractor (agent) finds the PDF, reads it and replies with JSON.', 'check_fields (decision, plain Python) looks for missing fields. If any are missing it sends the run back to extractor, up to three tries, then stops with Needs review.', 'validator (agent) looks up the purchase order, compares the two and writes the CSV row.'],
      table: { head: ['Invoice', 'Order', 'Verdict', 'Time', 'Why'], rows: [['INV-2026-0417', 'PO-7731', 'VALID', '93 s', 'every line matches the order'], ['ZP-26-0093', 'PO-7745', 'INVALID', '141 s', '46 drums at 1,240, but the order says 40 at 1,180']] },
      after: ['The other two samples are harder. LS-1182 has no PO number. RIG-4471 matches its order, but one line is added up wrong: 31 × 2,800 is 86,800, not 96,800.', 'The verdict is the model’s own. No code checks the quantities, the prices or the sums yet, so don’t pay anyone based on it.'],
      actions: true },
    { h: 'Learned the hard way', list: ['A step limit has an off-by-one waiting in it. My first loop lost the answer if the run finished on its last step.', 'Without a schema, the model isn’t told what arguments a tool takes.', 'qwen3 drops messages with a role it doesn’t know, and nothing warns you.', 'python file.py and python -m package.module put different folders on the import path.'] },
    { h: 'What I’d do next', list: ['Check invoice quantities, prices and sums in Python instead of asking the model.', 'Let resume take an answer from a person.', 'Write a CSV row for invoices that need review.', 'Check the types of tool arguments, not just missing ones.', 'Keep a tool call and its result together at the edge of the 20-entry memory window.'] },
  ],
};

const PROTEIN = {
  id: 'protein', kicker: 'Research · in progress', title: 'A protein language model',
  lead: 'A transformer encoder built from scratch in NumPy, trained on protein sequences, to see whether its attention can pick up which amino acids touch each other in 3D, using nothing but the sequence.',
  facts: [['Status', 'Trained; contacts next'], ['Size', 'About 235,000 weights'], ['Trained on', '5,962 proteins, 48 minutes on my laptop'], ['Biology', 'Learning it from zero']],
  code: 'https://github.com/Karunya-Py/protein-transformer-from-scratch',
  sections: [
    { h: 'Why proteins', body: ['We know the sequence of millions of proteins, but not what most of them look like in 3D, and a protein’s shape largely decides what it does. Finding shapes by experiment (X-ray crystallography, cryo-EM, NMR) is slow and expensive, which is why predicting structure from sequence matters so much.', 'Small changes matter: in the HBB gene, one DNA letter turns glutamate into valine in haemoglobin, and that single swap causes sickle cell disease.'] },
    { h: 'The question', body: ['To get good at filling in blanks, a model has to learn which positions depend on each other, and in a protein the positions that depend on each other most are usually the ones touching in 3D.', 'So: do the attention maps of a small transformer, trained only on sequences, recover real 3D contacts? And how does that compare with the classical method, which lines up the same protein from many species and looks for positions that mutate together?'],
      table: { head: ['Method', 'What it is'], rows: [['Evolution statistics (DCA)', 'Classical, no neural network'], ['My small transformer', 'Trained on the Ras superfamily only'], ['ESM-2 (35M)', 'A large model trained on millions of proteins']] },
      after: ['All three will be scored against 2FN4, a crystal structure of a Ras protein from the PDB. Ras proteins are switches inside cells that help control growth and division.'] },
    { h: 'How the model works', body: ['Only the encoder half of the original transformer: nothing needs generating, and the encoder lets every position look at every other in both directions, which matters for contacts. It is trained as a masked language model: hide some amino acids and guess them from the rest.'],
      figure: true,
      table: { head: ['', ''], rows: [['Architecture', 'Transformer encoder, pre-norm'], ['Vocabulary', '23 tokens: 20 amino acids, [PAD], [MASK], [UNK]'], ['Max length', '512'], ['Vector size', '64'], ['Heads', '4, of 16 each'], ['Feed-forward', '64 → 256 → 64, GELU'], ['Blocks', '4']] } },
    { h: 'The first run was memorising', body: ['I trained first on one Pfam family, PF00071. It reached 20.8% on unseen proteins, but 38.3% on the ones it was training on. The data was the problem: 93% of those proteins had a near-copy in the dataset, so remembering them paid off more than learning general patterns.', 'So I rebuilt the dataset from seven subfamilies of the Ras superfamily and dropped any protein too similar to one already kept. That left 6,480: 5,962 to train on and 518 to test on. The second run learned more slowly, but its two lines stay together.'],
      curves: true,
      after: ['Both runs got about 21% on their own unseen proteins. On 464 proteins that neither had trained on, or on anything similar, the first got 12.6% and the second 21.2%. That test favours the second model, which trained on all seven subfamilies and for longer.'] },
    { h: 'Against ESM-2', body: ['The model plays fill in the blank: 15% of the letters in a protein are hidden and it has to guess them. I gave ESM-2, Meta’s protein language model, the same 518 proteins with the same letters hidden. Right is how many it guessed out of 100; the first row always guesses the most common letters.'],
      table: { num: true, head: ['Model', 'Weights', 'Loss', 'Right'], rows: [['Common letters', '–', '2.90', '9.5'], ['This model', '235K', '2.55', '20.9'], ['ESM-2 8M', '7.5M', '2.29', '29.5'], ['ESM-2 35M', '33.5M', '2.04', '36.7']] },
      after: ['ESM-2 is clearly better. The smaller one is also 32 times bigger than mine, and it was trained on tens of millions of proteins.'] },
    { h: 'What I don’t know yet', list: ['Whether the attention finds contacts. This is the actual question, and I haven’t tested it yet.', 'What kind of patterns it learned. It could be mostly using the letters right next to the hidden one.', 'How many of the 518 test proteins ESM-2 had already seen in training. Probably some.', 'Anything about other proteins. It only knows the Ras superfamily.'] },
    { h: 'Done so far', checks: [[true, 'The encoder in NumPy: embeddings, four-head attention, layer norm, feed-forward, four blocks'], [true, 'The backward pass by hand for every layer, checked against finite differences'], [true, 'A training loop with Adam written by hand, checked against PyTorch’s'], [true, 'Training on a GPU, through CuPy'], [true, 'A dataset without near-copies, and a second training run'], [true, 'Comparison with ESM-2 8M and 35M'], [false, 'The same architecture in PyTorch, with the same settings'], [false, 'A baseline that guesses from neighbouring letters, and DCA'], [false, 'Scoring the attention maps against real 3D contacts']] },
    { h: 'References', list: ['Vaswani et al. (2017). Attention Is All You Need.', 'Rao et al. (2020). Transformer protein language models are unsupervised structure learners.', 'Lin et al. (2023). Evolutionary-scale prediction of atomic-level protein structure with a language model (ESM-2, ESMFold).', 'Jumper et al. (2021). Highly accurate protein structure prediction with AlphaFold.'] },
  ],
};
const PAGES = { spine: SPINE, protein: PROTEIN };
const fromHash = () => { const m = /^#\/(spine|protein)$/.exec(location.hash); return m ? m[1] : null; };

export function openProject(id) { location.hash = `#/${id}`; }

export default function ProjectPage() {
  const [id, setId] = useState(fromHash);
  const lenis = useLenis();
  const box = useRef(null), back = useRef(null), title = useRef(document.title);

  useEffect(() => {
    const on = () => setId(fromHash());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  useEffect(() => {
    if (!id) return undefined;
    back.current = document.activeElement;
    lenis?.stop();
    document.documentElement.classList.add('page-open');
    document.title = `${PAGES[id].title} — Karunya Muddana`;
    box.current?.scrollTo(0, 0);
    requestAnimationFrame(() => box.current?.querySelector('h1')?.focus());
    const key = e => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', key);
    return () => {
      removeEventListener('keydown', key);
      lenis?.start();
      document.documentElement.classList.remove('page-open');
      document.title = title.current;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, lenis]);

  const close = () => {
    const was = id;
    history.pushState(null, '', `#${was || 'projects'}`);
    setId(null);
    requestAnimationFrame(() => document.getElementById(was)?.scrollIntoView({ block: 'start' }));
  };
  if (!id) return null;
  const p = PAGES[id];
  const act = ev => { close(); setTimeout(() => dispatchEvent(new Event(ev)), 200); };

  /* data-lenis-prevent: while this is open the page's smooth scroll is stopped, and a stopped Lenis cancels
     every wheel and touch move it sees, including the ones meant for this page */
  return (
    <div className="pp" ref={box} data-lenis-prevent role="dialog" aria-modal="true" aria-labelledby="pp-h">
      <div className="pp-bar">
        <button type="button" className="pp-back" onClick={close}><span aria-hidden="true">←</span> Back to the site</button>
        <a className="btn-s" href={p.code} target="_blank" rel="noopener noreferrer">Code on GitHub <span aria-hidden="true">↗</span></a>
      </div>
      <article className={`pp-in${id === 'protein' ? ' is-exploring' : ''}`}>
        <p className="pp-kicker">{p.kicker}</p>
        <h1 id="pp-h" tabIndex={-1}>{p.title}</h1>
        <p className="pp-lead">{p.lead}</p>
        <dl className="pp-facts">{p.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {p.sections.map(s => (
          <section key={s.h} className="pp-sec" aria-labelledby={`pp-${s.h}`}>
            <h2 id={`pp-${s.h}`}>{s.h}</h2>
            {s.body?.map((t, i) => <p key={i}>{t}</p>)}
            {s.steps && <ol className="pp-steps">{s.steps.map(t => <li key={t}>{t}</li>)}</ol>}
            {s.img && <figure className="pp-fig"><img src={s.img[0]} alt={s.img[1]} loading="lazy" /></figure>}
            {s.figure && <figure className="pp-fig pp-fig-svg"><ProteinFigure /></figure>}
            {s.table && (
              <div className={`pp-table${s.table.num ? ' is-num' : ''}`}><table>
                {s.table.head.some(Boolean) && <thead><tr>{s.table.head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>}
                <tbody>{s.table.rows.map(r => <tr key={r[0]}>{r.map((c, i) => (i === 0 && !s.table.head.some(Boolean) ? <th key={i} scope="row">{c}</th> : <td key={i}>{c}</td>))}</tr>)}</tbody>
              </table></div>
            )}
            {s.curves && <ProteinCurves />}
            {s.after?.map((t, i) => <p key={i}>{t}</p>)}
            {s.actions && (
              <div className="pp-actions">
                <button type="button" className="btn-p" onClick={() => act('spine-replay')}>Watch a recorded run</button>
                <button type="button" className="btn-s" onClick={() => act('spine-live')}>Run it live in your browser <span aria-hidden="true">→</span></button>
              </div>
            )}
            {s.list && <ul className="pp-list">{s.list.map(t => <li key={t}>{t}</li>)}</ul>}
            {s.checks && <ul className="pp-checks">{s.checks.map(([d, t]) => <li key={t} className={d ? 'done' : 'next'}><span aria-hidden="true">{d ? '✓' : '○'}</span>{t}<span className="sr">{d ? ' (done)' : ' (next)'}</span></li>)}</ul>}
          </section>
        ))}
        <footer className="pp-foot">
          <button type="button" className="pp-back" onClick={close}><span aria-hidden="true">←</span> Back to the site</button>
          <button type="button" className="btn-s" onClick={() => openProject(id === 'spine' ? 'protein' : 'spine')}>Next: {PAGES[id === 'spine' ? 'protein' : 'spine'].title} <span aria-hidden="true">→</span></button>
        </footer>
      </article>
    </div>
  );
}
