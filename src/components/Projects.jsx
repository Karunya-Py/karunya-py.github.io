import { Suspense, useEffect, useRef, useState } from 'react';
import { deferred } from '../lazy.js';
import SpineRun from './SpineRun.jsx';
import { openProject } from './ProjectPage.jsx';
const Folder = deferred(() => import('./bits/Folder.jsx'));

/* Spine is the flagship and gets all three of these. The others get the first two; the rest is in their write-ups:
   - a glass folder (React Bits' Folder) holding its milestones, which opens the first time it comes into view
   - what it is, in two lines, with a link to the code where it is public
   - a short case study beside a figure drawn from the project itself
   Each folder takes one of the colours in the hero's swirl. Lilac is left out: in the figures it means "not built yet". */

const PROJECTS = [
  {
    id: 'spine', flagship: true, tab: 'spine', color: '#9ccbe8', done: true,
    kicker: 'Agent framework', status: 'v1.0 shipped',
    title: 'Spine',
    lead: 'A small Python runtime for AI agents, about 600 lines. An agent is a graph of nodes; runs can stop for a person and pick up later; models run locally through Ollama, with no API key.',
    chips: ['Python', 'Ollama', 'Graphs', 'MCP'],
    link: { href: 'https://github.com/Karunya-Py/spine', label: 'Read the code' },
    papers: [
      { title: 'v0.2 · Graphs', description: 'Agents wired together as nodes' },
      { title: 'v0.3 · Invoice agent', description: 'Reads a PDF, checks the order' },
      { title: 'v0.4 · Pause and resume', description: 'Stop mid-run, continue later' },
      { title: 'v1.0 · Shipped', description: 'December 2026' },
    ],
    caseStudy: [
      ['Why', 'Frameworks hide the loop. I wanted to see every call a model makes, so I wrote the loop myself.'],
      ['How', 'An agent is a dictionary of nodes, and each node names the next. Six node types: start, model, tool, decision, agent and pause.'],
      ['Hard part', 'Telling each model where a message came from. Passed along as a user message, one agent’s answer looked to the next like something the user had pasted in.'],
      ['Result', 'An invoice agent got all four test invoices right. It passed the good one, and caught a wrong quantity and price, a sum added up wrong and a missing order number. The model only reads and writes; Python checks every number, and a person has the last word.'],
      ['Next', 'Memory that summarises itself when it gets long, and a vector store to search it by meaning.'],
    ],
    table: {
      caption: 'Four real runs with qwen3:4b',
      head: ['Invoice', 'Check', 'Person', 'Time'],
      rows: [['INV-2026-0417', 'Valid', 'Approved', '86 s'], ['ZP-26-0093', 'Invalid', 'Rejected', '99 s'], ['RIG-4471', 'Invalid', 'Rejected', '82 s'], ['LS-1182', 'Invalid', 'Rejected', '86 s']],
    },
  },
  {
    id: 'ic-manage', tab: 'ic-manage', color: '#8fd1c0', done: true,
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
  },
  {
    id: 'protein', tab: 'protein-lm', color: '#e3b5cf', done: true,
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
    <article id={p.id} className={`pj${i % 2 ? ' pj-flip' : ''}${p.flagship ? '' : ' pj-lite'}${p.done ? ' is-built' : ' is-exploring'}`} aria-labelledby={`pj-${p.id}`}>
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

      {p.flagship && <>
      <figure className="pj-fig">
        <SpineRun narrow={narrow} />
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
      </>}
    </article>
  );
}

export default function Projects() {
  return (
    <section className="projects" id="projects" aria-labelledby="projects-h">
      <div className="pj-in">
        <p className="lbl pj-lbl">Projects</p>
        <h2 id="projects-h" data-cursor="lens">What I’ve built</h2>
        <div className="pj-list">{PROJECTS.map((p, i) => <Project key={p.id} p={p} i={i} />)}</div>
      </div>
    </section>
  );
}
