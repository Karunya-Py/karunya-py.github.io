/* Training and validation loss for both runs of the protein model, drawn from results/*.csv in its repo.
   Each row is [step, training loss, validation loss]. The gap between the two lines is the point. */
const RUN1 = [[100,2.89,2.859],[200,2.787,2.828],[300,2.696,2.809],[400,2.619,2.795],[500,2.588,2.759],[600,2.549,2.77],[700,2.488,2.73],[800,2.485,2.716],[900,2.446,2.713],[1000,2.398,2.692],[1100,2.354,2.69],[1200,2.313,2.706],[1300,2.289,2.692],[1400,2.263,2.672],[1500,2.263,2.651],[1600,2.211,2.655],[1700,2.216,2.656],[1800,2.185,2.652],[1900,2.128,2.651],[2000,2.117,2.644],[2100,2.098,2.638],[2200,2.094,2.642],[2300,2.101,2.631],[2400,2.081,2.623],[2500,2.034,2.65],[2600,2.071,2.624],[2700,1.998,2.609],[2800,2.026,2.611],[2900,1.977,2.629],[3000,1.936,2.641]];
const RUN2 = [[200,2.894,2.868],[400,2.859,2.853],[600,2.852,2.847],[800,2.838,2.843],[1000,2.831,2.838],[1200,2.824,2.837],[1800,2.786,2.792],[2000,2.776,2.779],[2400,2.753,2.757],[2600,2.746,2.754],[2800,2.735,2.735],[3000,2.714,2.72],[3200,2.695,2.715],[3400,2.688,2.7],[3600,2.674,2.689],[3800,2.668,2.677],[4000,2.659,2.669],[4200,2.648,2.671],[4400,2.636,2.669],[4600,2.633,2.64],[4800,2.634,2.638],[5000,2.62,2.627],[5200,2.607,2.623],[5400,2.598,2.609],[5600,2.598,2.607],[5800,2.594,2.609],[6000,2.594,2.604],[6200,2.572,2.609],[6400,2.577,2.587],[6600,2.572,2.579],[6800,2.554,2.586],[7000,2.546,2.568],[7200,2.541,2.572],[7400,2.545,2.574],[7600,2.54,2.556],[7800,2.535,2.558],[8000,2.53,2.554]];

const W = 360, H = 270, L = 40, R = 48, TOP = 16, B = 34, LO = 1.9, HI = 3;
const y = v => TOP + ((HI - v) / (HI - LO)) * (H - TOP - B);
const GUESS = 2.9; // always guessing by letter frequency

function Run({ data, id, title, note, ticks }) {
  const last = data[data.length - 1];
  const x = s => L + (s / last[0]) * (W - L - R);
  const path = k => data.map((r, i) => `${i ? 'L' : 'M'}${x(r[0]).toFixed(1)} ${y(r[k]).toFixed(1)}`).join('');
  const close = last[2] - last[1] < 0.1;
  return (
    <div className="pc-run">
      <p className="pc-t">{title}</p>
      <p className="pc-n">{note}</p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={id}>
        <title id={id}>{`${title}. After ${last[0].toLocaleString('en')} steps, training loss is ${last[1].toFixed(2)} and validation loss is ${last[2].toFixed(2)}.`}</title>
        {[3, 2.5, 2].map(v => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="rgba(244,244,242,.08)" />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" className="pc-ax">{v.toFixed(1)}</text>
          </g>
        ))}
        {ticks.map(s => <text key={s} x={x(s)} y={H - 10} textAnchor="middle" className="pc-ax">{s.toLocaleString('en')}</text>)}
        <line x1={L} x2={W - R} y1={y(GUESS)} y2={y(GUESS)} stroke="rgba(244,244,242,.4)" strokeDasharray="2 4" />
        <path d={path(1)} fill="none" stroke="rgba(244,244,242,.6)" strokeWidth="1.5" strokeDasharray="5 4" />
        <path d={path(2)} fill="none" stroke="#f4f4f2" strokeWidth="2" strokeLinejoin="round" />
        <text x={x(last[0]) + 8} y={y(last[2]) + (close ? -3 : 4)} className="pc-v">{last[2].toFixed(2)}</text>
        <text x={x(last[0]) + 8} y={y(last[1]) + (close ? 13 : 4)} className="pc-v dim">{last[1].toFixed(2)}</text>
      </svg>
    </div>
  );
}

const Key = ({ dash, w = 2, o = 1, children }) => (
  <span><svg width="24" height="8" aria-hidden="true"><line x1="0" x2="24" y1="4" y2="4" stroke={`rgba(244,244,242,${o})`} strokeWidth={w} strokeDasharray={dash} /></svg>{children}</span>
);

export default function ProteinCurves() {
  return (
    <figure className="pp-fig pc">
      <div className="pc-grid">
        <Run id="pc-1" data={RUN1} title="First run" note="Full of near-copies: the lines split" ticks={[1000, 2000, 3000]} />
        <Run id="pc-2" data={RUN2} title="Second run" note="Near-copies removed: they stay together" ticks={[2000, 4000, 6000, 8000]} />
      </div>
      <div className="pc-key"><Key>Unseen proteins</Key><Key dash="5 4" w={1.5} o={0.6}>Training</Key><Key dash="2 4" w={1} o={0.5}>Guessing common letters, 2.90</Key></div>
      <figcaption>Loss by training step; lower is better. The runs use different unseen proteins, so compare the shapes, not the heights.</figcaption>
    </figure>
  );
}
