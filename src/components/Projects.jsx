import { Suspense, useEffect, useRef, useState } from 'react';
import { deferred } from '../lazy.js';
import { ProteinFigure, ICFigure, FlowList, PROTEIN_FLOW, IC_FLOW } from './Figures.jsx';
import SpineRun from './SpineRun.jsx';
import { openProject } from './ProjectPage.jsx';
const Folder = deferred(() => import('./bits/Folder.jsx'));

/* Three projects. Each one gets three things:
   - a glass folder (React Bits' Folder) holding its milestones, which opens the first time it comes into view
   - what it is, in two lines, with a link to the code where it is public
   - a short case study beside a figure drawn from the project itself
   Colour follows the hero's idea: white for what is built, opal for what is still being explored. */

const PROJECTS = [
  {
    id: 'spine', tab: 'spine', color: '#e9e8e4', done: true,
    kicker: 'Agent framework', status: 'v1.0 shipped',
    title: 'Spine',
    lead: 'A small Python runtime for AI agents, about 500 lines. An agent is a graph of nodes; runs can pause for a person and pick up later; models run locally through Ollama, with no API key.',
    chips: ['Python', 'Ollama', 'Graphs', 'JSON memory'],
    link: { href: 'https://github.com/Karunya-Py/spine', label: 'Read the code' },
    papers: [
      { title: 'v0.2 · Graphs', description: 'Agents wired together as nodes' },
      { title: 'v0.3 · Invoice agent', description: 'Extract, check, match to POs, CSV' },
      { title: 'v0.4 · Pause and resume', description: 'Stop mid-run, continue later' },
      { title: 'v1.0 · Shipped', description: 'December 2026' },
    ],
    figure: 'spine',
    caseStudy: [
      ['Why', 'Frameworks hide the loop. I wanted to see every call a model makes, so I wrote the loop myself.'],
      ['How', 'An agent is a dictionary of nodes, and each node names the next. Six node types: start, model, tool, decision, agent and pause.'],
      ['Hard part', 'Telling each model where a message came from. Passed along as a user message, one agent’s answer looked to the next like something the user had pasted in.'],
      ['Result', 'An invoice agent judged two real runs against their orders: one valid in 93 s, one invalid in 141 s, because 46 drums at 1,240 did not match an order for 40 at 1,180.'],
      ['Next', 'Check quantities and sums in plain Python instead of trusting the model, and let a paused run take a person’s answer.'],
    ],
    table: {
      caption: 'Two real runs with qwen3:4b',
      head: ['Invoice', 'Order', 'Verdict', 'Time'],
      rows: [['INV-2026-0417', 'PO-7731', 'Valid', '93 s'], ['ZP-26-0093', 'PO-7745', 'Invalid', '141 s']],
    },
  },
  {
    id: 'ic-manage', tab: 'ic-manage', color: '#d4d4d0', done: true,
    kicker: 'Club software', status: 'In use',
    title: 'IC Manage',
    lead: 'The system Innovation Center, the build club at GITAM Hyderabad, uses to run its inventory, members, events and projects. Members ask for parts, admins approve them, and the stock keeps itself right.',
    chips: ['FastAPI', 'Supabase', 'Postgres', 'React'],
    papers: [
      { title: 'Part 1 · Schema', description: 'Requests tied to people, parts and projects' },
      { title: 'Part 2 · Server', description: 'Every change checked for login and role' },
      { title: 'Part 3 · App', description: 'One place for members and admins' },
      { title: 'Now · In use', description: 'The club has moved over to it' },
    ],
    figure: 'ic',
    caseStudy: [
      ['Why', 'The club’s old app came from a template, and most of it went unused. I rebuilt it around what people do: borrow a part, bring it back, keep their own profile up to date.'],
      ['How', 'The app never touches the tables itself. Every change goes through one small server, which checks who is signed in and what they are allowed to do.'],
      ['Hard part', 'Two admins approving the last part at the same moment. An approval is one database transaction that only goes through if there is enough stock left.'],
      ['My part', 'The architecture, the design and the decisions. I used AI for this project.'],
      ['Next', 'Recording when a part actually came back, not only when it was due.'],
    ],
    table: {
      caption: 'Who can do what',
      head: ['Action', 'Member', 'Admin'],
      rows: [['Ask for a part', 'Yes', 'Yes'], ['Return a loan', 'Own only', 'Any'], ['Approve a request', 'No', 'Yes'], ['Change stock', 'No', 'Yes']],
    },
  },
  {
    id: 'protein', tab: 'protein-lm', color: '#e9e8e4', done: true,
    kicker: 'Research', status: 'v1 finished',
    title: 'A protein language model',
    lead: 'A transformer written from scratch, forward and backward, and trained on protein sequences. Hide some of the amino acids and it guesses what they were.',
    chips: ['NumPy', 'CuPy', 'PyTorch', 'Bioinformatics'],
    link: { href: 'https://github.com/Karunya-Py/protein-transformer-from-scratch', label: 'Read the code' },
    papers: [
      { title: 'Done · By hand', description: 'Forward and backward pass' },
      { title: 'Done · Trained', description: 'On 5,962 Ras proteins' },
      { title: 'Done · Compared', description: 'ESM-2, on the same test' },
      { title: 'Done · Checked', description: 'Same answers as PyTorch' },
    ],
    figure: 'protein',
    caseStudy: [
      ['Why', 'We know millions of protein sequences but not what most of them look like in 3D, and a protein’s shape largely decides what it does.'],
      ['How', 'A small encoder in NumPy, no ML libraries, trained to guess hidden amino acids. Then the same model in PyTorch, to check mine: outputs and gradients agree to within 0.000004.'],
      ['Hard part', 'The first run looked good, but it was memorising: 93% of its proteins had a near-copy in the data. I rebuilt the dataset without them and trained again.'],
      ['Result', 'On 518 proteins it never saw, it guesses 20.9 hidden letters out of 100. Always guessing the most common ones gets 9.5. ESM-2, at least 32 times bigger, gets 29.5 to 36.7.'],
      ['Left out', 'The question that started it: does its attention find real 3D contacts? I didn’t test that. Doing it properly is a project of its own, so v1 stops at what I can defend.'],
    ],
    table: {
      caption: 'Hidden letters guessed right, out of 100',
      head: ['Model', 'Weights', 'Right'],
      rows: [['Common letters', '–', '9.5'], ['This model', '235K', '20.9'], ['Same, in PyTorch', '235K', '22.8'], ['ESM-2 8M', '7.5M', '29.5'], ['ESM-2 35M', '33.5M', '36.7']],
    },
  },
];

/* one page in the folder: a small tag, a title, a line of detail, and grey rules standing in for the rest */
function Paper({ title, description }) {
  const [tag, name] = title.includes(' · ') ? title.split(' · ') : [null, title];
  return (
    <div className="pj-paper">
      {tag && <span className="pj-paper-tag">{tag}</span>}
      <strong>{name}</strong>
      <span className="pj-paper-d">{description}</span>
      <i style={{ width: '90%' }} /><i style={{ width: '76%' }} /><i style={{ width: '84%' }} /><i style={{ width: '58%' }} />
    </div>
  );
}

const useNarrow = () => {
  const q = '(max-width: 560px)';
  const [narrow, setNarrow] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches);
  useEffect(() => {
    const m = matchMedia(q), on = () => setNarrow(m.matches);
    m.addEventListener?.('change', on);
    return () => m.removeEventListener?.('change', on);
  }, []);
  return narrow;
};

function Project({ p, i }) {
  const stage = useRef(null);
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState(1.35);
  const narrow = useNarrow();

  useEffect(() => {
    const fit = () => setSize(innerWidth < 1100 ? 1.15 : 1.35);
    fit(); addEventListener('resize', fit);
    let t = 0;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { t = setTimeout(() => setOpen(true), 350); io.disconnect(); }
    }, { threshold: 0.55 });
    if (stage.current) io.observe(stage.current);
    return () => { removeEventListener('resize', fit); io.disconnect(); clearTimeout(t); };
  }, [narrow]);

  return (
    <article id={p.id} className={`pj${i % 2 ? ' pj-flip' : ''}${p.done ? ' is-built' : ' is-exploring'}`} aria-labelledby={`pj-${p.id}`}>
      {narrow ? (
        /* on a phone the folder would shrink its pages to unreadable sizes, so they become a plain list */
        <ol className="pj-steps" aria-label={`${p.title} milestones`}>
          {p.papers.map(d => {
            const [tag, name] = d.title.split(' · ');
            return <li key={d.title}><span>{tag}</span><strong>{name}</strong><em>{d.description}</em></li>;
          })}
        </ol>
      ) : (
        <div className="pj-stage" ref={stage} data-nosnap data-cursor="link">
          <Suspense fallback={null}>
            <Folder label={p.tab} items={p.papers.map(d => ({ content: <Paper {...d} /> }))} mode="flap" variant="glass" theme="dark"
              color={p.color} paperColor="#f4f4f2" size={size} layout="spread" open={open} onOpenChange={setOpen}
              draggable={false} closeOnOutsideClick={false} intro={false} tilt={0.35} frost={0.3} bounce={0.12} />
          </Suspense>
          <p className="pj-hint" aria-hidden="true">{open ? 'Click a page to bring it forward' : 'Click the folder to open it'}</p>
        </div>
      )}
      <div className="pj-text">
        <p className="pj-kicker">{p.kicker}<span className="pj-status">{p.status}</span></p>
        <h3 id={`pj-${p.id}`} data-cursor="lens">{p.title}</h3>
        <p className="pj-lead">{p.lead}</p>
        <ul className="pj-chips" aria-label="Built with">{p.chips.map(c => <li key={c}>{c}</li>)}</ul>
        <div className="pj-acts">
          <button type="button" className="btn-p pj-read" onClick={() => openProject(p.id)}>Read the write-up</button>
        {p.link && <a className="btn-s pj-link" href={p.link.href} target="_blank" rel="noopener noreferrer">{p.link.label} <span aria-hidden="true">↗</span></a>}
        </div>
      </div>

      <figure className="pj-fig">
        {p.figure === 'spine' ? <SpineRun narrow={narrow} />
          : p.figure === 'ic' ? (narrow ? <FlowList items={IC_FLOW} label="How IC Manage fits together" /> : <ICFigure />)
          : narrow ? <FlowList items={PROTEIN_FLOW} label="The protein model" /> : <ProteinFigure />}
        {p.table && (
          <table className="pj-table">
            <caption>{p.table.caption}</caption>
            <thead><tr>{p.table.head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{p.table.rows.map(r => <tr key={r[0]}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody>
          </table>
        )}
      </figure>
      <dl className="pj-case">
        {p.caseStudy.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
      </dl>
    </article>
  );
}

export default function Projects() {
  return (
    <section className="projects" id="projects" aria-labelledby="projects-h">
      <div className="pj-in">
        <p className="lbl pj-lbl">Projects</p>
        <h2 id="projects-h" data-cursor="lens">Three things I built</h2>
        <div className="pj-list">{PROJECTS.map((p, i) => <Project key={p.id} p={p} i={i} />)}</div>
      </div>
    </section>
  );
}
