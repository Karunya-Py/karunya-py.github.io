import { useEffect, useRef, useState } from 'react';
import { useLenis } from 'lenis/react';
import { ProteinFigure, ICFigure } from './Figures.jsx';
import ProteinCurves from './ProteinCurves.jsx';

/* A long-form write-up per project, opened at #/spine, #/ic-manage or #/protein (so it has its own address, works with the
   back button and can be shared). Everything here comes from the projects' own READMEs and code. */

const SPINE = {
  id: 'spine', kicker: 'Agent framework · v1.0 · December 2026', title: 'Spine',
  lead: 'A small AI agent runtime in plain Python, written to learn how agents work. It has an agent loop, tools, saved memory, custom graphs, multiple agents, runs you can pause and tools from MCP servers, in about 600 lines. No agent framework and no API key: models run locally through Ollama.',
  facts: [['Size', 'About 600 lines'], ['Built in', 'Five days, from an empty folder'], ['Models', 'Local, through Ollama'], ['Tests', '28, no model needed']],
  code: 'https://github.com/Karunya-Py/spine',
  sections: [
    { h: 'The loop', body: ['A model can’t run anything. It can only ask for a tool, and the program around it decides what to do. This is one real run with qwen3:4b and two made-up tools.', 'The model remembers nothing between calls. Every call sends the recent messages again, up to the last 20 memory entries, with the newest tool result at the end.'],
      img: ['projects/spine/context-dark.svg', 'Three calls to the model in one run. Call 1 gets the question and asks for get_weather. Call 2 also gets that call and its result, and asks for to_farenheit. Call 3 gets all five messages and answers: 77 degrees Fahrenheit.'] },
    { h: 'Graphs', body: ['An agent is a dictionary of nodes. Each node does its work, then names the node that runs next. next can be a node’s name, a function that picks one from the state, or None to stop.'],
      img: ['projects/spine/graph-dark.svg', 'Each line of a nodes dictionary beside the node it creates. start goes to llm, llm goes to check. check goes to tools, or stops. tools goes back to llm.'] },
    { h: 'Several agents, and the hard part', body: ['An AgentNode runs another Spine as a single step, with its own tools, memory and system prompt.', 'The hard part is telling each model where a message came from. In this real run, the same text is the researcher’s answer, the lead’s tool result and the summarizer’s user message. At first I sent it to the lead as a user message too, and the model thought the user had pasted it in.'],
      img: ['projects/spine/agents-dark.svg', 'Three agents over 43 seconds. At 21 seconds the researcher’s answer reaches the lead as a tool result and the summarizer as a user message. At 43 seconds the lead answers.'] },
    { h: 'Pause and resume', body: ['A PauseNode stops a run so a person can look before it goes on. The state, the memory and the next node are saved to a file; resume picks up from there, even in another process. A pause inside an inner agent pauses the outer run too.', 'A person can answer the pause. Their decision and their note go into the run before it carries on.'] },
    { h: 'Tools from MCP servers', body: ['Spine can start an MCP server and use its tools as if they were its own. You can pick which ones an agent gets. If a tool fails, the model is told what went wrong and the run goes on.'] },
    { h: 'The invoice agent', body: ['The real agent built on the runtime, and it uses every part of it. It reads an invoice PDF, checks it against the purchase order, waits for a person, writes to the vendor and records the result. The invoices, companies, people and tax IDs are made up.', 'The model never decides whether an invoice is right. It reads the PDF and writes the email. The check is plain Python and the decision is a person’s.'],
      steps: ['extractor (agent) finds the PDF, reads it and replies with JSON.', 'check_fields (decision, plain Python) looks for missing fields. If any are missing it sends the run back to extractor, up to three tries, then on to a person.', 'check_order (plain Python) gets the purchase order from the ERP’s MCP server and checks every quantity, rate and sum.', 'review (pause) stops the run until someone approves or rejects it, with a note.', 'writer (agent) looks up the vendor’s contact and writes them a short email about the decision.', 'record (plain Python) writes the row to the register, through the same MCP server.'],
      table: { head: ['Invoice', 'Check', 'What it found', 'Person', 'Time'], rows: [['INV-2026-0417', 'VALID', 'every line matches the order', 'approved', '64 + 22 s'], ['ZP-26-0093', 'INVALID', '46 drums at 1,240, but the order says 40 at 1,180', 'rejected', '70 + 29 s'], ['RIG-4471', 'INVALID', '31 × 2,800 is 86,800, not 96,800', 'rejected', '54 + 28 s'], ['LS-1182', 'INVALID', 'no PO number on it', 'rejected', '62 + 24 s']] },
      after: ['All four ran with qwen3:4b. The times are the run up to the pause, then the rest after it.'],
      actions: true },
    { h: 'Learned the hard way', list: ['A step limit has an off-by-one waiting in it. My first loop lost the answer if the run finished on its last step.', 'Without a schema, the model isn’t told what arguments a tool takes.', 'qwen3 drops messages with a role it doesn’t know, and nothing warns you.', 'python file.py and python -m package.module put different folders on the import path.', 'A model that reads numbers off an invoice will sometimes fix them for you. Ask it to copy them as printed, and check the maths in code.'] },
    { h: 'What I’d do next', list: ['Summarise old memory instead of dropping it, and search it by meaning.', 'Keep a trace of every step, with a viewer for it.', 'Check the types of tool arguments, not just missing ones.', 'Keep a tool call and its result together at the edge of the 20-entry memory window.'] },
  ],
};

const IC = {
  id: 'ic-manage', kicker: 'Club software · in use · December 2026', title: 'IC Manage',
  lead: 'The management system of Innovation Center, the build club at GITAM Hyderabad. Members borrow parts and keep their own profile up to date. Admins look after the inventory, members, events and projects, and what they change shows up on the club’s website.',
  facts: [['Status', 'In use by the club'], ['Built in', '2 to 3 days'], ['Server', 'About 400 lines of Python'], ['Code', 'Private, since it belongs to the club']],
  sections: [
    { h: 'Why', body: ['The club’s old app came from a template, and most of it went unused. I rebuilt it around what people do: borrow a part, bring it back, keep their own profile up to date.'] },
    { h: 'How it fits together', body: ['There are two apps and one database. The management app sends every change to a small server, and only the server holds the key that can write. The club’s public website reads the same database and can’t change anything, so a problem on the website can’t damage the records.'],
      figure: 'ic' },
    { h: 'Borrowing a part', body: ['A request ties together a person, a part and, if there is one, a project. So the club can always answer who has what, and what for.'],
      steps: ['A member asks for a part and says why. Asking for more than there is gets refused straight away.', 'An admin approves it, rejects it, or lends it with a date to bring it back.', 'When it is returned, the stock goes back up.'] },
    { h: 'The hard part: the last one on the shelf', body: ['Say one motor is left and two admins approve two requests at the same moment. If the server reads the stock, checks it and then writes it, both can see a 1, and the club has promised a motor it doesn’t have.', 'So the check and the change are a single step inside the database: take the part only if there is enough left, otherwise refuse. The request changes status in the same transaction, so the stock and the request can’t disagree.'] },
    { h: 'Who can do what', body: ['There is no public sign-up. An admin adds a person, and they get an email to set a password. The server reads the role from the database on every request.'],
      table: { head: ['Action', 'Member', 'Admin'], rows: [['Edit a profile', 'Own only', 'Any'], ['Ask for a part', 'Yes', 'Yes'], ['Return a loan', 'Own only', 'Any'], ['Approve a request', 'No', 'Yes'], ['Change stock, events or projects', 'No', 'Yes']] } },
    { h: 'What I left out', list: ['Refresh token rotation. For a club this size it adds work and solves nothing.', 'Logins on the public website. It only ever reads.', 'Full-size photos. Storage is 1 GB, so every upload is shrunk to 150 KB or less, and its location data is removed.'] },
    { h: 'What I’d do next', list: ['Record when a part came back, so late returns are easy to find.', 'Remove the old columns that repeat what the new tables already say.', 'Store every time with its time zone.'] },
    { h: 'My part', body: ['The architecture and the decisions are mine; I used AI for this project.'] },
  ],
};

const PROTEIN = {
  id: 'protein', kicker: 'Research · v1 finished · December 2026', title: 'A protein language model',
  lead: 'A transformer encoder built from scratch in NumPy, trained on protein sequences. Hide some of the amino acids and it guesses what they were. Every backward pass was derived by hand, then checked against PyTorch.',
  facts: [['Status', 'v1 finished; contacts not tested'], ['Size', 'About 235,000 weights'], ['Trained on', '5,962 proteins, 48 minutes on my laptop'], ['Biology', 'Learning it from zero']],
  code: 'https://github.com/Karunya-Py/protein-transformer-from-scratch',
  sections: [
    { h: 'Why proteins', body: ['We know the sequence of millions of proteins, but not what most of them look like in 3D, and a protein’s shape largely decides what it does. Finding shapes by experiment (X-ray crystallography, cryo-EM, NMR) is slow and expensive, which is why predicting structure from sequence matters so much.', 'Small changes matter: in the HBB gene, one DNA letter turns glutamate into valine in haemoglobin, and that single swap causes sickle cell disease.'] },
    { h: 'The question that started it', body: ['To get good at filling in blanks, a model has to learn which positions depend on each other, and in a protein the positions that depend on each other most are usually the ones touching in 3D.', 'So: do the attention maps of a small transformer, trained only on sequences, recover real 3D contacts? And how does that compare with the classical method, which lines up the same protein from many species and looks for positions that mutate together?', 'v1 does not answer this. The plan was to compare three methods.'],
      table: { head: ['Method', 'What it is'], rows: [['Evolution statistics (DCA)', 'Classical, no neural network'], ['My small transformer', 'Trained on the Ras superfamily only'], ['ESM-2 (35M)', 'A large model trained on millions of proteins']] },
      after: ['All three would be scored against 2FN4, a crystal structure of a Ras protein from the PDB. Ras proteins are switches inside cells that help control growth and division.'] },
    { h: 'How the model works', body: ['Only the encoder half of the original transformer: nothing needs generating, and the encoder lets every position look at every other in both directions, which matters for contacts. It is trained as a masked language model: hide some amino acids and guess them from the rest.'],
      figure: true,
      table: { head: ['', ''], rows: [['Architecture', 'Transformer encoder, pre-norm'], ['Vocabulary', '23 tokens: 20 amino acids, [PAD], [MASK], [UNK]'], ['Max length', '512'], ['Vector size', '64'], ['Heads', '4, of 16 each'], ['Feed-forward', '64 → 256 → 64, GELU'], ['Blocks', '4']] } },
    { h: 'The first run was memorising', body: ['I trained first on one Pfam family, PF00071. It reached 20.8% on unseen proteins, but 38.3% on the ones it was training on. The data was the problem: 93% of those proteins had a near-copy in the dataset, so remembering them paid off more than learning general patterns.', 'So I rebuilt the dataset from seven subfamilies of the Ras superfamily and dropped any protein too similar to one already kept. That left 6,480: 5,962 to train on and 518 to test on. The second run learned more slowly, but its two lines stay together.'],
      curves: true,
      after: ['Both runs got about 21% on their own unseen proteins. On 464 proteins that neither had trained on, or on anything similar, the first got 12.6% and the second 21.2%. That test favours the second model, which trained on all seven subfamilies and for longer.'] },
    { h: 'Checked against PyTorch', body: ['I built the same model in PyTorch, loaded my weights into it and gave both the same protein. The outputs, the attention maps and every gradient agree to within 0.000004, which is rounding. So the backward pass I derived by hand is right.', 'Then I trained the PyTorch one from the start, with the same settings. It got 22.8 right out of 100, against 20.9 for mine. One run of each isn’t enough to call that a real difference.'] },
    { h: 'Against ESM-2', body: ['The model plays fill in the blank: 15% of the letters in a protein are hidden and it has to guess them. I gave ESM-2, Meta’s protein language model, the same 518 proteins with the same letters hidden. Right is how many it guessed out of 100; the first row always guesses the most common letters.'],
      table: { num: true, head: ['Model', 'Weights', 'Loss', 'Right'], rows: [['Common letters', '–', '2.90', '9.5'], ['This model', '235K', '2.55', '20.9'], ['Same, in PyTorch', '235K', '2.50', '22.8'], ['ESM-2 8M', '7.5M', '2.29', '29.5'], ['ESM-2 35M', '33.5M', '2.04', '36.7']] },
      after: ['ESM-2 is clearly better. The smaller one is also 32 times bigger than mine, and it was trained on tens of millions of proteins.'] },
    { h: 'What I don’t know', list: ['Whether the attention finds contacts. I didn’t test it.', 'What kind of patterns it learned. It could be mostly using the letters right next to the hidden one.', 'How many of the 518 test proteins ESM-2 had already seen in training. Probably some.', 'Anything about other proteins. It only knows the Ras superfamily.'] },
    { h: 'What is in v1', checks: [[true, 'The encoder in NumPy: embeddings, four-head attention, layer norm, feed-forward, four blocks'], [true, 'The backward pass by hand for every layer, checked against finite differences'], [true, 'A training loop with Adam written by hand, checked against PyTorch’s'], [true, 'Training on a GPU, through CuPy'], [true, 'A dataset without near-copies, and a second training run'], [true, 'Comparison with ESM-2 8M and 35M'], [true, 'The same architecture in PyTorch, with the same settings'], [false, 'A baseline that guesses from neighbouring letters, and DCA'], [false, 'Scoring the attention maps against real 3D contacts']] },
    { h: 'Why it stops here', body: ['Finding contacts in the attention maps is a different project. It means learning how contacts are measured from a crystal structure, how to line a structure up with my sequences, and how contact prediction is scored. Done badly, it makes a plot that looks fine and says nothing.', 'So I stopped at the part I can defend.'] },
    { h: 'References', list: ['Vaswani et al. (2017). Attention Is All You Need.', 'Rao et al. (2020). Transformer protein language models are unsupervised structure learners.', 'Lin et al. (2023). Evolutionary-scale prediction of atomic-level protein structure with a language model (ESM-2, ESMFold).', 'Jumper et al. (2021). Highly accurate protein structure prediction with AlphaFold.'] },
  ],
};
const PAGES = { spine: SPINE, 'ic-manage': IC, protein: PROTEIN };
const ORDER = Object.keys(PAGES);
const fromHash = () => { const m = /^#\/(spine|ic-manage|protein)$/.exec(location.hash); return m ? m[1] : null; };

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
  const after = ORDER[(ORDER.indexOf(id) + 1) % ORDER.length];
  const act = ev => { close(); setTimeout(() => dispatchEvent(new Event(ev)), 200); };

  /* data-lenis-prevent: while this is open the page's smooth scroll is stopped, and a stopped Lenis cancels
     every wheel and touch move it sees, including the ones meant for this page */
  return (
    <div className="pp" ref={box} data-lenis-prevent role="dialog" aria-modal="true" aria-labelledby="pp-h">
      <div className="pp-bar">
        <button type="button" className="pp-back" onClick={close}><span aria-hidden="true">←</span> Back to the site</button>
        {p.code && <a className="btn-s" href={p.code} target="_blank" rel="noopener noreferrer">Code on GitHub <span aria-hidden="true">↗</span></a>}
      </div>
      <article className="pp-in">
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
            {s.figure && <figure className="pp-fig pp-fig-svg">{s.figure === 'ic' ? <ICFigure /> : <ProteinFigure />}</figure>}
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
            {s.checks && <ul className="pp-checks">{s.checks.map(([d, t]) => <li key={t} className={d ? 'done' : 'next'}><span aria-hidden="true">{d ? '✓' : '○'}</span>{t}<span className="sr">{d ? ' (done)' : ' (not done)'}</span></li>)}</ul>}
          </section>
        ))}
        <footer className="pp-foot">
          <button type="button" className="pp-back" onClick={close}><span aria-hidden="true">←</span> Back to the site</button>
          <button type="button" className="btn-s" onClick={() => openProject(after)}>Next: {PAGES[after].title} <span aria-hidden="true">→</span></button>
        </footer>
      </article>
    </div>
  );
}
