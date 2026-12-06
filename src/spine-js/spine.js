/* A small JavaScript port of Spine's loop (runtime/spine.py and nodes.py), enough to run the invoice trial case
   in the browser: the same graph (start → extractor → check_fields → validator), the same decision node and the
   same retry rule, with tools that read the sample invoices and purchase orders from memory instead of disk.
   The model is anything with a chat(messages, onToken) method; here it is WebLLM running on the visitor's GPU.

   Small models in the browser don't do native tool calling, so tools use a plain text protocol:
   a reply that is a single line `CALL tool_name {json}` runs the tool; anything else is the agent's answer. */
import { INVOICES, PURCHASE_ORDERS } from './data.js';

export const REQUIRED = ['vendor', 'invoice_no', 'date', 'po_number', 'lines', 'subtotal', 'cgst', 'sgst', 'total'];
const DIR = 'trial-case/agents';

export function makeTools(csv) {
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
    get_po_details: {
      description: 'Fetches the details of a purchase order when given the PO number.',
      args: { po_number: 'string' },
      run: ({ po_number = '' }) => PURCHASE_ORDERS[String(po_number).trim()] || `No purchase order ${po_number}`,
    },
    write_validated_invoice: {
      description: 'Writes the validated invoice details to a CSV file.',
      args: { po_number: 'string', invoice_text: 'string', validation_result: 'string' },
      run: ({ po_number, invoice_text, validation_result }) => {
        const row = [po_number, invoice_text, new Date().toISOString().slice(0, 10), validation_result];
        csv.push(row);
        return 'Row written to validated-invoices.csv';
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

/* the decision node from trial-case/invoice-processing.py, line for line */
export function allFieldsPresent(state) {
  const reply = state.invoice_data || '';
  const a = reply.indexOf('{'), b = reply.lastIndexOf('}');
  let data = {};
  try { data = a !== -1 && b !== -1 ? JSON.parse(reply.slice(a, b + 1)) : {}; } catch { data = {}; }
  if (!data || typeof data !== 'object' || Array.isArray(data)) data = {};
  const missing = REQUIRED.filter(f => data[f] === null || data[f] === undefined || data[f] === '' || (Array.isArray(data[f]) && !data[f].length));
  if (missing.length) {
    state.retries = (state.retries || 0) + 1;
    if (state.retries > 2) {
      state.validation_result = `Needs review: missing ${missing.join(', ')}`;
      return { next: null, say: `[decision] Giving up, still missing: ${missing.join(', ')}` };
    }
    return { next: 'extractor', say: `[decision] Missing fields: ${missing.join(', ')}` };
  }
  return { next: 'validator', say: '[decision] All required fields are present.' };
}

const EXTRACTOR = 'You are an invoice extractor. Your task is to extract the text from a PDF invoice file. '
  + "You can use the 'list_files' tool to find the exact file path of the invoice PDF, "
  + "and then use the 'read_invoice' tool to read the text from that PDF file. "
  + `After reading it, reply with ONLY a JSON object and no other text, with these keys: ${REQUIRED.join(', ')}. `
  + "'lines' is a list of objects with description, qty, rate and amount. "
  + 'Numbers must be plain numbers with no commas or currency. '
  + 'If a value is not on the invoice, use null. Never guess.';
const VALIDATOR = 'You are an invoice validator. Your task is to validate the extracted invoice details against the purchase order information. '
  + "You can use the 'get_po_details' tool to fetch the purchase order details, "
  + "and then use the 'write_validated_invoice' tool to write the validated invoice details to a CSV file. "
  + "Set validation_result to exactly 'INVALID' or 'VALID'";

/* the graph, walked the way Spine._walk does it */
export async function runInvoiceSpine({ model, input, emit, signal, csv }) {
  const tools = makeTools(csv);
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
    if (current === 'validator') {
      state.validation_result = await runAgent({ name: 'validator', system: VALIDATOR, toolNames: ['get_po_details', 'write_validated_invoice'], tools, model, input: state.invoice_data, emit, signal });
      current = null; continue;
    }
  }
  emit({ type: 'node', node: null });
  return state.validation_result;
}
