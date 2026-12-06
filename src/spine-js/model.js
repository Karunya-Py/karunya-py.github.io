/* The model adapter: WebLLM on the visitor's own GPU (WebGPU), loaded on demand and cached by the browser. */
export const MODELS = [
  { key: 'Qwen3-1.7B-q4f16_1-MLC', name: 'Qwen3 1.7B', tag: '≈1 GB, quick' },
  { key: 'Qwen3-4B-q4f16_1-MLC', name: 'Qwen3 4B', tag: '≈2.3 GB, the size the repo ran' },
  { key: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC', name: 'Qwen2.5 1.5B', tag: '≈1 GB' },
];

export async function hasWebGPU() {
  try { return !!(navigator.gpu && (await navigator.gpu.requestAdapter())); } catch { return false; }
}

let engine = null, loadedKey = null;
export async function loadModel(key, onProgress) {
  const webllm = await import('@mlc-ai/web-llm');
  if (!engine) {
    engine = await webllm.CreateWebWorkerMLCEngine(
      new Worker(new URL('./llm-worker.js', import.meta.url), { type: 'module' }),
      key, { initProgressCallback: onProgress });
  } else if (loadedKey !== key) {
    engine.setInitProgressCallback?.(onProgress);
    await engine.reload(key);
  }
  loadedKey = key;
  return {
    key,
    async chat(messages, onToken, signal) {
      const stop = () => engine.interruptGenerate();
      signal?.addEventListener('abort', stop, { once: true });
      let text = '';
      try {
        const stream = await engine.chat.completions.create({
          messages, stream: true, temperature: 0.2, max_tokens: 900,
          ...(key.startsWith('Qwen3') ? { extra_body: { enable_thinking: false } } : {}),
        });
        for await (const chunk of stream) {
          const d = chunk.choices?.[0]?.delta?.content || '';
          if (d) { text += d; onToken(d); }
        }
      } finally { signal?.removeEventListener('abort', stop); }
      if (signal?.aborted) throw new DOMException('Stopped', 'AbortError');
      return text;
    },
  };
}
