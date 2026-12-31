const BASE = 'https://api.groq.com/openai/v1';
// a second speech model has its own request limit
const SPARE_STT = 'whisper-large-v3-turbo';
// a second chat model has its own limits: it answers when the main one is out for a while
const SPARE_CHAT = 'openai/gpt-oss-20b';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Which of Groq's limits was hit, without the account details its message also carries.
async function limitName(res) {
  try {
    const body = await res.text();
    const model = /model `([^`]+)`/.exec(body)?.[1];
    const kind = /on ([a-z ]+ per [a-z]+) \(/.exec(body)?.[1];
    return model && kind ? ` (${model}: ${kind})` : '';
  } catch {
    return '';
  }
}

function reasoningFor(model, effort = 'medium') {
  if (model.startsWith('openai/gpt-oss')) return { reasoning_effort: effort, include_reasoning: false };
  if (model.startsWith('qwen/')) return { reasoning_effort: 'none' };
  return {};
}

// The answer object, whether or not the model wrapped it in other text.
function readJson(content) {
  const text = String(content ?? '');
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
}

export function createGroq({ keys, chatModel, visionModel, sttModel, onWait = () => {}, onSpare = () => {}, patience = 180_000, pause = sleep }) {
  // Free keys allow few requests a minute (10 for audio). A limited key or model hands
  // over to the next one; when all are limited, wait as long as Groq asks.
  async function call(path, build, models = [''], budget = patience) {
    const choices = models.flatMap((model) => keys.map((key) => ({ model, key })));
    const deadline = Date.now() + budget;
    let soonest = Infinity; // the shortest wait asked for since the last one
    let limit = '';
    for (let turn = 0; ; turn += 1) {
      const { model, key } = choices[turn % choices.length];
      const init = build(model);
      const res = await fetch(BASE + path, {
        ...init,
        headers: { ...init.headers, Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(90_000),
      });
      if (res.status !== 429) {
        const body = await res.text();
        if (!res.ok) throw new Error(`groq ${res.status}: ${body.slice(0, 200)}`);
        return JSON.parse(body);
      }
      const asked = Number(res.headers.get('retry-after')) || 10;
      if (asked < soonest) {
        soonest = asked;
        limit = await limitName(res);
      }
      if ((turn + 1) % choices.length === 0) {
        // No use waiting for a reset that is further away than we are willing to wait.
        if (Date.now() + soonest * 1000 > deadline) {
          const message = `groq rate limit${limit}: it resets in about ${Math.ceil(soonest / 60)} min, start again then`;
          throw Object.assign(new Error(message), { name: 'RateLimited', seconds: soonest });
        }
        const wait = Math.min(soonest, 60);
        onWait(wait, limit);
        await pause(wait * 1000);
        soonest = Infinity;
      }
    }
  }

  const ask = async (model, messages, extra, budget) => {
    const out = await call('/chat/completions', () => ({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, temperature: 0, max_completion_tokens: 4096, ...extra }),
    }), [''], budget);
    return readJson(out.choices[0].message.content);
  };

  // Groq's json mode sometimes rejects the model's own output. Then think less, and
  // finally drop json mode and take the object out of the text.
  const answer = async (model, messages, budget) => {
    const json = { response_format: { type: 'json_object' } };
    const tries = [
      { ...json, ...reasoningFor(model) },
      { ...json, ...reasoningFor(model, 'low') },
      reasoningFor(model, 'low'),
    ];
    let failure;
    for (const extra of tries) {
      try {
        return await ask(model, messages, extra, budget);
      } catch (error) {
        if (!(error instanceof SyntaxError) && !/groq 400/.test(error.message)) throw error;
        failure = error;
      }
    }
    throw failure;
  };

  let spared = false; // said once

  return {
    async chat(messages, { vision = false } = {}) {
      // The free picture model allows very little. The text model can do those
      // questions from the sentence alone, so do not queue for long.
      if (vision) return answer(visionModel, messages, Math.min(patience, 25_000));
      if (chatModel === SPARE_CHAT) return answer(chatModel, messages, patience);
      try {
        // a short wait is worth it for the better model
        return await answer(chatModel, messages, Math.min(patience, 20_000));
      } catch (limit) {
        if (limit.name !== 'RateLimited') throw limit;
        if (!spared) {
          spared = true;
          onSpare(SPARE_CHAT);
        }
        try {
          return await answer(SPARE_CHAT, messages, patience);
        } catch (error) {
          // Stop, and a reply that cannot be read, are reported as they are. Otherwise report
          // whichever limit resets first, or the main one if the spare is not to be had.
          if (error.name === 'Stopped' || error instanceof SyntaxError || /groq 400/.test(error.message)) throw error;
          throw error.seconds < limit.seconds ? error : limit;
        }
      }
    },

    async transcribe(url) {
      const out = await call('/audio/transcriptions', (model) => {
        const form = new FormData();
        form.set('model', model);
        form.set('url', url);
        form.set('language', 'en');
        form.set('response_format', 'json');
        return { method: 'POST', body: form };
      }, [...new Set([sttModel, SPARE_STT])]);
      return out.text;
    },

    async models() {
      return (await call('/models', () => ({ method: 'GET' }))).data.map((model) => model.id);
    },
  };
}
