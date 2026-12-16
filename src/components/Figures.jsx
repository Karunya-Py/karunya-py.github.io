/* Figures drawn from the projects themselves, in the site's one colour rule:
   white is what is built (logic), opal is what is still being explored (imagination). */

const W = '#f4f4f2', DIM = 'rgba(244,244,242,.55)', LINE = 'rgba(244,244,242,.35)', OPAL = '#bab3ec';

function Box({ x, y, w, h = 44, label, tag, next, r = 10, on }) {
  return (
    <g className={on ? 'fig-on' : undefined}>
      <rect x={x} y={y} width={w} height={h} rx={r} fill={on ? 'rgba(244,244,242,.16)' : next ? 'none' : 'rgba(244,244,242,.06)'}
        stroke={on ? W : next ? OPAL : 'rgba(244,244,242,.4)'} strokeWidth={on ? 1.75 : 1} strokeDasharray={next ? '5 4' : undefined} />
      <text x={x + 14} y={y + (tag ? 19 : h / 2 + 5)} fill={next ? OPAL : W} fontSize="14" fontWeight="500">{label}</text>
      {tag && <text x={x + 14} y={y + 35} fill={next ? OPAL : DIM} fontSize="11.5" className="fig-mono">{tag}</text>}
    </g>
  );
}
const Arrow = ({ d, next }) => (
  <path d={d} fill="none" stroke={next ? OPAL : LINE} strokeWidth="1.25" strokeDasharray={next ? '4 4' : undefined}
    markerEnd={next ? 'url(#ah-o)' : 'url(#ah)'} />
);
const Defs = () => (
  <defs>
    <marker id="ah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0 8 4 0 8z" fill={LINE} />
    </marker>
    <marker id="ah-o" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0 8 4 0 8z" fill={OPAL} />
    </marker>
  </defs>
);
const Legend = ({ y, x = 24, next = 'next' }) => (
  <g fontSize="12" transform={`translate(${x - 24} 0)`}>
    <rect x="24" y={y} width="16" height="10" rx="3" fill="rgba(244,244,242,.06)" stroke="rgba(244,244,242,.4)" />
    <text x="48" y={y + 9} fill={DIM}>built</text>
    <rect x="104" y={y} width="16" height="10" rx="3" fill="none" stroke={OPAL} strokeDasharray="3 3" />
    <text x="128" y={y + 9} fill={OPAL}>{next}</text>
  </g>
);

/* Spine's invoice agent, as it is wired in trial-case/invoice-processing.py */
export function SpineFigure({ active } = {}) {
  return (
    <svg className="fig" viewBox="-44 0 484 470" role="img"
      aria-labelledby="fig-spine-t">
      <title id="fig-spine-t">The invoice agent's graph. extractor reads the PDF and replies with JSON. check_fields, plain Python, sends the run back to extractor when fields are missing, up to three tries, then stops with Needs review. validator compares the invoice with its purchase order and writes a CSV row. Checking quantities and sums in Python is the next step.</title>
      <Defs />
      <Box x={140} y={16} w={160} h={36} label="start" on={active === 'start'} r={18} />
      <Arrow d="M220 52 V78" />
      <Box x={110} y={80} w={220} label="extractor" on={active === 'extractor'} tag="agent · reads the PDF → JSON" />
      <Arrow d="M220 124 V158" />
      <Box x={110} y={160} w={220} label="check_fields" on={active === 'check_fields'} tag="decision · plain Python" />
      {/* back to extractor when fields are missing */}
      <Arrow d="M110 182 C 72 182, 72 102, 106 102" />
      <text x="-40" y="140" fill={DIM} fontSize="11.5">missing fields</text>
      <text x="-40" y="155" fill={DIM} fontSize="11.5">up to 3 tries</text>
      {/* gives up */}
      <Arrow d="M330 182 H 360" />
      <Box x={362} y={166} w={70} h={34} label="review" on={active === 'review'} r={8} />
      <Arrow d="M220 204 V238" />
      <Box x={110} y={240} w={220} label="validator" on={active === 'validator'} tag="agent · matches the PO" />
      <Arrow d="M220 284 V318" />
      <Box x={110} y={320} w={220} label="validated-invoices.csv" on={active === 'csv'} tag="one row per verdict" />
      {/* what comes next */}
      <Arrow d="M330 262 C 372 262, 378 320, 378 368" next />
      <Box x={296} y={372} w={136} h={44} label="sums in Python" tag="not the model" next />
      <Legend y={444} />
    </svg>
  );
}

/* The protein model, as configured in model.py: trained end to end; scoring its attention was left out of v1 */
export function ProteinFigure() {
  return (
    <svg className="fig" viewBox="0 0 440 520" role="img" aria-labelledby="fig-protein-t">
      <title id="fig-protein-t">The protein model. A sequence becomes 512 token IDs, then embeddings of size 64 with learned positions. Four encoder blocks follow, each with layer norm, attention with 4 heads of 16, and a 64 to 256 to 64 feed-forward. A linear layer then guesses the hidden amino acid. Comparing the attention maps with real 3D contacts was not tested.</title>
      <Defs />
      <Box x={110} y={14} w={220} h={36} label="MKTAYIAK…" r={18} />
      <Arrow d="M220 50 V72" />
      <Box x={110} y={74} w={220} label="encode" tag="→ 512 token IDs" />
      <Arrow d="M220 118 V140" />
      <Box x={110} y={142} w={220} label="embedding + position" tag="23 × 64 and 512 × 64" />
      <Arrow d="M220 186 V208" />
      {/* the other three blocks, stacked behind the first */}
      <rect x={100} y={202} width={244} height={168} rx={14} fill="none" stroke="rgba(244,244,242,.25)" transform="translate(10 -8)" />
      <text x={364} y={214} fill={W} fontSize="13" fontWeight="500">× 4</text>
      <rect x={100} y={210} width={240} height={168} rx={14} fill="rgba(244,244,242,.03)" stroke="rgba(244,244,242,.4)" />
      <text x={116} y={232} fill={DIM} fontSize="11.5" className="fig-mono">encoder block</text>
      <Box x={116} y={242} w={208} h={34} label="layer norm" r={8} />
      <Box x={116} y={284} w={208} h={40} label="attention" tag="4 heads × 16, padding mask" r={8} />
      <Box x={116} y={332} w={208} h={36} label="feed-forward 64→256→64" r={8} />
      <Arrow d="M220 378 V402" />
      <Box x={110} y={404} w={220} label="linear 64 → 23" tag="guess the hidden amino acid" />
      {/* attention maps out to the real structures */}
      <Arrow d="M324 304 C 396 304, 410 340, 410 396" next />
      <text x={432} y={420} fill={OPAL} fontSize="11.5" textAnchor="end">contacts</text>
      <text x={432} y={435} fill={OPAL} fontSize="11.5" textAnchor="end">in real 3D</text>
      <Legend next="not tested" y={490} />
    </svg>
  );
}

/* IC Manage: how a change travels from the app to the database, and how the club's website reads it back */
export function ICFigure() {
  return (
    <svg className="fig" viewBox="0 0 440 384" role="img" aria-labelledby="fig-ic-t">
      <title id="fig-ic-t">How IC Manage fits together. The app, used by members and admins, sends every change to ic-api, a FastAPI server that checks login and role. Approving a request runs as one transaction in the Supabase Postgres database. The club's public website reads the same database and cannot change it.</title>
      <Defs />
      <Box x={90} y={16} w={260} label="IC Manage" tag="React app · members and admins" />
      <Arrow d="M220 60 V94" />
      <Box x={90} y={96} w={260} label="ic-api" tag="FastAPI · checks login and role" />
      <Arrow d="M220 140 V174" />
      <Box x={90} y={176} w={260} label="approve" tag="one transaction · checks stock" />
      <Arrow d="M220 220 V254" />
      <Box x={90} y={256} w={260} label="Supabase" tag="Postgres · stock, members, events" />
      <Arrow d="M220 300 V334" />
      <Box x={90} y={336} w={260} label="public website" tag="reads only" />
    </svg>
  );
}

/* ---- phones: the same diagrams as readable lists, at full text size ---- */
export const SPINE_FLOW = [
  { id: 'start', label: 'start' },
  { id: 'extractor', label: 'extractor', tag: 'agent · reads the PDF → JSON' },
  { id: 'check_fields', label: 'check_fields', tag: 'decision · plain Python', note: 'Missing fields go back to extractor, up to 3 tries, then stop for review' },
  { id: 'validator', label: 'validator', tag: 'agent · matches the PO' },
  { id: 'csv', label: 'validated-invoices.csv', tag: 'one row per verdict' },
  { id: 'next', label: 'sums in Python', tag: 'next · not the model', next: true },
];
export const IC_FLOW = [
  { id: 'app', label: 'IC Manage', tag: 'React app · members and admins' },
  { id: 'api', label: 'ic-api', tag: 'FastAPI · checks login and role' },
  { id: 'fn', label: 'approve', tag: 'one transaction · checks stock' },
  { id: 'db', label: 'Supabase', tag: 'Postgres · stock, members, events' },
  { id: 'web', label: 'public website', tag: 'reads only' },
];
export const PROTEIN_FLOW = [
  { id: 'in', label: 'MKTAYIAK…', tag: 'a protein sequence' },
  { id: 'enc', label: 'encode', tag: '→ 512 token IDs' },
  { id: 'emb', label: 'embedding + position', tag: '23 × 64 and 512 × 64' },
  { id: 'blk', label: 'encoder block', tag: 'layer norm · attention 4 × 16 · feed-forward 64→256→64' },
  { id: 'x4', label: '× 4 blocks', tag: 'the same block, stacked' },
  { id: 'out', label: 'linear 64 → 23', tag: 'guess the hidden amino acid' },
  { id: 'cmp', label: 'contacts in real 3D', tag: 'not tested · do the attention maps find them?', next: true },
];
export function FlowList({ items, active, label }) {
  return (
    <ol className="flow" aria-label={label}>
      {items.map(it => (
        <li key={it.id} className={`${it.next ? 'is-next' : ''}${active === it.id ? ' is-on' : ''}`}>
          <strong>{it.label}</strong>
          {it.tag && <span>{it.tag}</span>}
          {it.note && <em>{it.note}</em>}
        </li>
      ))}
    </ol>
  );
}
