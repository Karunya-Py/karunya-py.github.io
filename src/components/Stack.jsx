import { useRef } from 'react';
import VariableProximity from './bits/VariableProximity.jsx';

/* The stack as four quiet groups. No logos, no skill bars: each tool says where it was actually used,
   so the list doubles as proof. React Bits: VariableProximity thickens the heading's letters near the pointer
   (Bodoni Moda's weight axis). */

const GROUPS = [
  {
    k: 'AI and agents', n: '01', items: [
      ['Python', 'Spine, every agent, K_LIB'],
      ['MCP', 'Tool servers agents can call'],
      ['Ollama', 'Local models under Spine'],
      ['LangGraph', 'The invoice agent, built both ways'],
      ['ElevenLabs + Twilio', 'Voice agents on real phone calls'],
    ],
  },
  {
    k: 'Machine learning', n: '02', items: [
      ['NumPy', 'A transformer and its backward pass, by hand'],
      ['CuPy', 'Training it on a GPU'],
      ['PyTorch', 'Checking the protein model, then training it again'],
      ['Transformers', 'Attention, from the maths up'],
      ['XGBoost', 'Tata Motors prediction'],
    ],
  },
  {
    k: 'Backend and data', n: '03', items: [
      ['FastAPI', 'IC Manage, K_LIB and agent APIs'],
      ['SQL / MySQL / Postgres', 'Every table in K_LIB and IC Manage'],
      ['Supabase', 'Logins and data in IC Manage'],
      ['Docker', 'Packaging agents to share'],
    ],
  },
  {
    k: 'Frontend', n: '04', items: [
      ['React + Vite', 'This site'],
      ['WebGL / GLSL', 'The hall at the top of this page'],
      ['Three.js', 'A racing game in the browser'],
      ['JavaScript', 'Client websites'],
    ],
  },
];

export default function Stack() {
  const head = useRef(null);
  return (
    <section className="stack" id="stack" aria-labelledby="stack-h">
      <div className="st-in">
        <p className="lbl st-lbl">Stack</p>
        <h2 id="stack-h" ref={head} aria-label="What I build with">
          <VariableProximity srLabel={false} label="What I build with" containerRef={head} radius={140} falloff="gaussian" smoothing={0.18}
            fromFontVariationSettings="'wght' 400, 'opsz' 16" toFontVariationSettings="'wght' 600, 'opsz' 96" />
        </h2>
        <div className="st-grid">
          {GROUPS.map(g => (
            <section key={g.k} className="st-group" aria-labelledby={`st-${g.n}`}>
              <header><span aria-hidden="true">{g.n}</span><h3 id={`st-${g.n}`}>{g.k}</h3></header>
              <dl>
                {g.items.map(([name, where]) => (
                  <div className="st-row" key={name}>
                    <dt data-cursor="lens">{name}</dt>
                    <dd>{where}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
        <p className="st-lang">Languages: Python, Java, C, C++ and SQL. <span className="st-next">Learning Rust, by building a database.</span></p>
      </div>
    </section>
  );
}
