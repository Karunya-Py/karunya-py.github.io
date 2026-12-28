/* A small JavaScript port of Spine's loop (runtime/spine.py and nodes.py), enough to run the invoice trial case
   in the browser: the same graph (extractor → check_fields → check_order → review → writer → record), the same
   checks and the same retry rule. The sample invoices, purchase orders and vendor contacts come from memory;
   in the Python version the last two come from a small ERP, through its MCP server.
   The model is anything with a chat(messages, onToken) method; here it is WebLLM running on the visitor's GPU.

   Small models in the browser don't do native tool calling, so tools use a plain text protocol:
   a reply that is a single line `CALL tool_name {json}` runs the tool; anything else is the agent's answer. */
import { INVOICES, PURCHASE_ORDERS, VENDORS } from './data.js';
import { checkAgainstOrder, money } from './check.js';

export const REQUIRED = ['vendor', 'invoice_no', 'date', 'lines', 'subtotal', 'cgst', 'sgst', 'total'];
const DIR = 'trial-case/agents';

export function makeTools() {
  return {
    list_files: {
      description: 'Lists all the files in the agent directory. Use this to find the exact file path of the invoice PDF.',
      args: {},
      run: () => Object.keys(INVOICES).map(k => `${DIR}/sample_invoice_${k}.pdf`),
    },
    read_invoice: {
      description: 'Reads the text of an invoice PDF, given its file path.',
      args: { filepath: 'string' },
      run: ({ filepath = '' }) => {
        const k = Object.keys(INVOICES).find(id => String(filepath).includes(id));
        if (!k) throw new Error(`No such file: ${filepath}`);
        return INVOICES[k];
      },
    },
    erp_get_vendor_contact: {
      description: 'Get the accounts contact (name and email) for a vendor.',
      args: { vendor: 'string' },
      run: ({ vendor = '' }) => {
        const v = String(vendor).toLowerCase();
        const name = v && Object.keys(VENDORS).find(k => v.includes(k.toLowerCase()) || k.toLowerCase().includes(v));
        return name ? JSON.stringify({ vendor: name, ...VENDORS[name] }) : `No contact found for ${vendor}.`;
      },
    },
  };
}

const toolPrompt = (tools, names) => names.map(n => `- ${n}${JSON.stringify(tools[n].args)}: ${tools[n].description}`).join('\n');
const PROTOCOL = 'To use a tool, reply with exactly one line and nothing else: CALL tool_name {"arg": "value"}\n'
  + 'After a tool result arrives, continue. When you are finished, reply with your final answer and no CALL line.';
const parseCall = text => {
  const m = /CALL\s+([a-z_]+)\s*(\{[\s\S]*\})?/i.exec(text);
  if (!m) return null;
  let args = {};
  try { args = m[2] ? JSON.parse(m[2]) : {}; } catch { args = { _raw: m[2] }; }
  return { name: m[1], args };
};
export const stripThink = t => t.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trim();

/* One agent: a model with a system prompt and some tools, looping model → tool → model until it answers
   (the default graph a Spine builds when given no nodes). */
async function runAgent({ name, system, toolNames, tools, model, input, emit, signal, maxSteps = 6 }) {
  const messages = [
    { role: 'system', content: `${system}\n\nTools:\n${toolPrompt(tools, toolNames)}\n\n${PROTOCOL}` },
    { role: 'user', content: input },
  ];
  for (let step = 0; step < maxSteps; step++) {
    if (signal?.aborted) throw new DOMException('Stopped', 'AbortError');
    const id = emit({ type: 'model', node: name, text: '' });
    const raw = await model.chat(messages, delta => emit({ type: 'delta', id, delta }), signal);
    const reply = stripThink(raw);
    emit({ type: 'model-done', id, text: reply });
    messages.push({ role: 'assistant', content: reply });
    const call = parseCall(reply);
    if (!call) return reply;
    let result;
    if (!toolNames.includes(call.name)) result = `Error: no tool named ${call.name}`;
    else {
      try { result = await tools[call.name].run(call.args); } catch (e) { result = `Error: ${e.message}`; }
    }
    const shown = typeof result === 'string' ? result : JSON.stringify(result, null, 1);
    emit({ type: 'tool', node: name, name: call.name, args: call.args, result: shown });
    messages.push({ role: 'user', content: `Tool result for ${call.name}:\n${shown}` });
  }
  return 'Step limit reached';
}

function parseInvoice(reply = '') {
  const a = reply.indexOf('{'), b = reply.lastIndexOf('}');
  try {
    const d = a !== -1 && b !== -1 ? JSON.parse(reply.slice(a, b + 1)) : {};
    return d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  } catch { return {}; }
}

/* the decision node: are all the fields there, and where does the run go next? */
export function allFieldsPresent(state) {
  const invoice = parseInvoice(state.invoice_data);
  const missing = REQUIRED.filter(f => invoice[f] === null || invoice[f] === undefined || invoice[f] === '' || (Array.isArray(invoice[f]) && !invoice[f].length));
  if (missing.length) {
    state.retries = (state.retries || 0) + 1;
    if (state.retries > 2) {
      state.invoice = invoice;
      state.check = 'NEEDS REVIEW';
      state.problems = [`could not read ${missing.join(', ')} from the invoice`];
      return { next: 'review', say: `[decision] Giving up, still missing: ${missing.join(', ')}` };
    }
    return { next: 'extractor', say: `[decision] Missing fields: ${missing.join(', ')}` };
  }
  state.invoice = invoice;
  return { next: 'check_order', say: '[decision] All required fields are present.' };
}

const EXTRACTOR = 'You are an invoice extractor. Your task is to extract the text from a PDF invoice file. '
  + "You can use the 'list_files' tool to find the exact file path of the invoice PDF, "
  + "and then use the 'read_invoice' tool to read the text from that PDF file. "
  + `After reading it, reply with ONLY a JSON object and no other text, with these keys: ${[...REQUIRED, 'po_number'].join(', ')}. `
  + "'lines' is a list of objects with description, qty, rate and amount. "
  + 'Numbers must be plain numbers with no commas or currency. '
  + 'Copy every number exactly as printed, even if it looks wrong. '
  + 'If a value is not on the invoice, use null. Never guess.';
const WRITER = 'You write short emails to vendors about their invoices. '
  + "First use the 'erp_get_vendor_contact' tool to find who to write to. "
  + "Then reply with only the email: a greeting with the contact's name, "
  + 'what was decided about the invoice and why, in at most five sentences. '
  + 'Use only the facts you are given and never change the decision.';

const brief = s => [
  `Vendor: ${s.invoice.vendor}`,
  `Invoice: ${s.invoice.invoice_no} for INR ${money(s.invoice.total ?? 0)}`,
  `Decision: ${s.approved ? 'APPROVED for payment' : 'REJECTED'}`,
  `Problems found:\n${s.problems.map(p => `- ${p}`).join('\n') || '- none'}`,
  `Reviewer's note: ${s.note || 'none'}`,
].join('\n');

/* the graph, walked the way Spine walks it. review(state) is the pause: it resolves with the person's
   { approved, note }, or rejects if they stop the run. */
export async function runInvoiceSpine({ model, input, emit, signal, review, register }) {
  const tools = makeTools();
  const state = { input, retries: 0 };
  let current = 'start';
  for (let steps = 0; steps < 20 && current; steps++) {
    emit({ type: 'node', node: current });
    if (current === 'start') { current = 'extractor'; continue; }
    if (current === 'extractor') {
      state.invoice_data = await runAgent({ name: 'extractor', system: EXTRACTOR, toolNames: ['read_invoice', 'list_files'], tools, model, input: state.input, emit, signal });
      current = 'check_fields'; continue;
    }
    if (current === 'check_fields') {
      const d = allFieldsPresent(state);
      emit({ type: 'decision', node: 'check_fields', text: d.say });
      current = d.next; continue;
    }
    if (current === 'check_order') {
      const c = checkAgainstOrder(state.invoice, PURCHASE_ORDERS);
      Object.assign(state, { check: c.check, problems: c.problems });
      emit({ type: 'decision', node: 'check_order', text: [`[check] ${state.invoice.invoice_no} against ${c.po || 'no PO'}: ${c.check}`, ...c.problems.map(p => `  - ${p}`)].join('\n') });
      current = 'review'; continue;
    }
    if (current === 'review') { Object.assign(state, await review(state)); current = 'writer'; continue; }
    if (current === 'writer') {
      state.message = await runAgent({ name: 'writer', system: WRITER, toolNames: ['erp_get_vendor_contact'], tools, model, input: brief(state), emit, signal });
      current = 'record'; continue;
    }
    if (current === 'record') {
      state.result = state.approved ? 'APPROVED' : 'REJECTED';
      register.push([state.invoice.invoice_no || '–', state.check, state.result]);
      current = null; continue;
    }
  }
  emit({ type: 'node', node: null });
  return state.result;
}
