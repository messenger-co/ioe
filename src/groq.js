const BASE = 'https://api.groq.com/openai/v1';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function reasoningFor(model) {
  if (model.startsWith('openai/gpt-oss')) return { reasoning_effort: 'medium', include_reasoning: false };
  if (model.startsWith('qwen/')) return { reasoning_effort: 'none' };
  return {};
}

export function createGroq({ key, chatModel, visionModel, sttModel }) {
  async function call(path, init, tries = 3) {
    const res = await fetch(BASE + path, {
      ...init,
      headers: { ...init.headers, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(90_000),
    });
    if (res.status === 429 && tries > 1) {
      await sleep(Math.min(Number(res.headers.get('retry-after')) || 10, 60) * 1000);
      return call(path, init, tries - 1);
    }
    const body = await res.text();
    if (!res.ok) throw new Error(`groq ${res.status}: ${body.slice(0, 200)}`);
    return JSON.parse(body);
  }

  return {
    async chat(messages, { vision = false } = {}) {
      const model = vision ? visionModel : chatModel;
      const out = await call('/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0,
          response_format: { type: 'json_object' },
          ...reasoningFor(model),
        }),
      });
      return JSON.parse(out.choices[0].message.content);
    },

    async transcribe(url) {
      const form = new FormData();
      form.set('model', sttModel);
      form.set('url', url);
      form.set('language', 'en');
      form.set('response_format', 'json');
      return (await call('/audio/transcriptions', { method: 'POST', body: form })).text;
    },

    async models() {
      return (await call('/models', { method: 'GET' })).data.map((model) => model.id);
    },
  };
}
