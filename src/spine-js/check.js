/* check_against_order from trial-case/invoice-processing.py, in JavaScript. The model only reads the invoice;
   every number is checked here, and the messages are worded the way the Python version words them. */

/* Python's float(): null, '' and words are errors, not 0 */
const num = v => {
  if (typeof v === 'number') return v;
  if (typeof v !== 'string' || !v.trim()) return NaN;
  return Number(v);
};
const close = (a, b) => Math.abs(num(a) - num(b)) < 0.01;
export const money = x => num(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const short = x => String(Number(num(x).toPrecision(6)));

/* difflib's ratio(): twice the matching characters over the total, where the matches are the longest common run,
   then the longest to the left of it and to the right of it, and so on */
function matching(a, b) {
  if (!a || !b) return 0;
  let best = 0, ia = 0, ib = 0, prev = new Array(b.length + 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    const row = new Array(b.length + 1).fill(0);
    for (let j = 0; j < b.length; j++) {
      if (a[i] !== b[j]) continue;
      row[j + 1] = prev[j] + 1;
      if (row[j + 1] > best) { best = row[j + 1]; ia = i + 1 - best; ib = j + 1 - best; }
    }
    prev = row;
  }
  if (!best) return 0;
  return best + matching(a.slice(0, ia), b.slice(0, ib)) + matching(a.slice(ia + best), b.slice(ib + best));
}
const closest = (word, names) => {
  let top = null, score = 0.6;
  for (const n of names) {
    const r = (2 * matching(n, word)) / (n.length + word.length);
    if (r >= score && (top === null || r > score)) { top = n; score = r; }
  }
  return top;
};

export function checkAgainstOrder(invoice, orders) {
  const problems = [], lines = [];
  for (const l of Array.isArray(invoice.lines) ? invoice.lines : []) {
    const line = { description: String(l?.description), qty: num(l?.qty), rate: num(l?.rate), amount: num(l?.amount) };
    if (l?.description === undefined || [line.qty, line.rate, line.amount].some(Number.isNaN)) problems.push(`could not read the line ${JSON.stringify(l)}`);
    else lines.push(line);
  }
  for (const l of lines) {
    if (!close(l.qty * l.rate, l.amount)) problems.push(`${l.description}: ${short(l.qty)} x ${money(l.rate)} is ${money(l.qty * l.rate)}, not ${money(l.amount)}`);
  }
  const subtotal = lines.reduce((t, l) => t + l.amount, 0);
  if (!close(subtotal, invoice.subtotal)) problems.push(`the lines add up to ${money(subtotal)}, not the subtotal ${money(invoice.subtotal)}`);
  const withTax = num(invoice.subtotal) + num(invoice.cgst) + num(invoice.sgst);
  if (!close(withTax, invoice.total)) problems.push(`subtotal plus tax is ${money(withTax)}, not the total ${money(invoice.total)}`);

  const po = invoice.po_number ? String(invoice.po_number).trim() : '';
  const order = orders[po];
  if (!po) problems.push('the invoice has no PO number');
  else if (!order) problems.push(`Purchase order ${po} not found.`);
  else {
    if (order.vendor.toLowerCase() !== String(invoice.vendor).toLowerCase()) problems.push(`the order is from ${order.vendor}, not ${invoice.vendor}`);
    for (const l of lines) {
      const name = closest(l.description, order.lines.map(o => o.item));
      if (!name) { problems.push(`${l.description} is not on ${po}`); continue; }
      const o = order.lines.find(x => x.item === name);
      if (!close(l.qty, o.qty)) problems.push(`${l.description}: billed ${short(l.qty)}, ordered ${o.qty}`);
      if (!close(l.rate, o.rate)) problems.push(`${l.description}: billed at ${money(l.rate)}, ordered at ${money(o.rate)}`);
    }
  }
  return { check: problems.length ? 'INVALID' : 'VALID', problems, po };
}
