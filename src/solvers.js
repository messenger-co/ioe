export const TYPE = { trueFalse: 1, fillBlank: 2, rewrite: 3, order: 5, matching: 7, choice: 10 };
const CONTENT = { image: 1, audio: 2 };
const KIND = { 1: 'true_false', 2: 'fill_blank', 3: 'rewrite', 5: 'order', 10: 'choice' };
// joins the ordered fragments of a sentence inside this app; IOE gets another format
const PIECE = '¦';

// Measured on live grade 8 games on 2026-12-31.
// gameId = the id IOE's round list uses; apiKey = the key that game sends with its requests.
// submit 'bulk' sends everything with finishgame, 'check' also calls AnswerCheck per question.
export const GAMES = {
  // round 17: these answer formats were accepted by IOE
  'chim-hai-tao': { gameId: 63, apiKey: 'gameioe', submit: 'bulk', types: [1, 2, 10] },
  'hanh-tinh-tim': { gameId: 61, apiKey: 'gameioe', submit: 'check', types: [3] },
  // its pictures are only links: the exam already pairs them with their words
  'ghep-cap': { gameId: 59, apiKey: 'gameioe', submit: 'check', types: [7], anyContent: true },
  'don-rac-bai-bien': { gameId: 51, apiKey: 'gameioe', submit: 'check', types: [1, 2, 10] },
  // rounds 18 and 19: exams load over the api; submit formats read from the game code
  'tai-tao-san-ho': { gameId: 52, apiKey: 'SAN_HO', submit: 'check', types: [1, 2, 10] },
  'chinh-phuc-fansipan': { gameId: 50, apiKey: 'gameioe', submit: 'check', types: [1, 2, 10], pictures: true },
  'cuon-giay-bi-an': { gameId: 93, apiKey: 'string', style: 'v3', submit: 'bulk', types: [3], cloze: true },
  'thuy-thu': { gameId: 91, apiKey: 'string', style: 'v3', submit: 'bulk', types: [3], cloze: true },
  'tham-hiem-dai-duong': { gameId: 58, apiKey: 'ioe_game_16', submit: 'bulk', types: [3], cloze: true, capitalPoint: true },
  'bach-tuoc-thu-ngoc': { gameId: 60, apiKey: 'gameioe', submit: 'check', types: [5], capitalPoint: true },
  'le-nghinh-ong': { gameId: 98, apiKey: 'string', style: 'v3', submit: 'check', types: [1] },
  // its two buttons send true and false themselves, not the words
  'ltv': { gameId: 92, apiKey: 'string', style: 'v3', submit: 'check', types: [1], boolean: true },
  'luyen-nghe-cung-caradoc': { gameId: 62, apiKey: 'gameioe', submit: 'bulk', types: [10] },
  'thanh-pho-xanh': { gameId: 89, apiKey: 'string', style: 'v3', submit: 'check', types: [10] },
  // either one passage (type 3) or ten sentences sharing a word list (type 2)
  'chien-binh-heo-hong': { gameId: 56, apiKey: 'gameioe', submit: 'bulk', types: [2, 3], cloze: true, wordBank: true, capitalPoint: true },
  // listening: the one recording sits on one question, and each question offers its own words
  'nghe-ghep-cap': { gameId: 57, apiKey: 'gameioe', submit: 'bulk', types: [7], sharedClip: true },
  // a reading passage and its questions, sent together at the end
  'an-khe-tra-vang': { gameId: 64, apiKey: 'gameioe', submit: 'bulk', types: [10] },
  // a passage with a choice for each numbered gap; the "question" is just the number
  'lau-dai-tren-may': { gameId: 55, apiKey: 'gameioe', submit: 'bulk', types: [10], capitalPoint: true },
};

export class Unsupported extends Error {}

// Errors that another try cannot get past.
const final = (error) => error.name === 'Stopped' || error.name === 'RateLimited';

export const blankLengths = (template) => (String(template).match(/\*+/g) ?? []).map((run) => run.length);

// The gaps of a passage: "(1) ___" or partial words like "(1) envi*********".
export function passageGaps(passage) {
  const lines = String(passage).match(/_{2,}/g);
  if (lines) return { count: lines.length };
  const lengths = blankLengths(passage);
  return { count: lengths.length, lengths: lengths.length ? lengths : undefined };
}

// Given "co***" and "coral", the letters the player types are "ral". null if the word does not fit.
export function hiddenLetters(template, word) {
  const match = /([\p{L}'-]*)(\*+)([\p{L}'-]*)/u.exec(String(template));
  if (!match) return null;
  const [, before, stars, after] = match;
  const text = String(word);
  const fits = text.length === before.length + stars.length + after.length
    && text.toLowerCase().startsWith(before.toLowerCase())
    && text.toLowerCase().endsWith(after.toLowerCase());
  return fits ? text.slice(before.length, before.length + stars.length) : null;
}

// The model sometimes adds one side of the shown letters: "ffering" for "o******g".
function withoutShown(template, text) {
  const [, before, stars, after] = /([\p{L}'-]*)(\*+)([\p{L}'-]*)/u.exec(String(template)) ?? [];
  if (!stars) return null;
  const low = text.toLowerCase();
  if (after && text.length === stars.length + after.length && low.endsWith(after.toLowerCase())) {
    return text.slice(0, stars.length);
  }
  if (before && text.length === before.length + stars.length && low.startsWith(before.toLowerCase())) {
    return text.slice(before.length);
  }
  return null;
}

const squash = (text) => String(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

// Puts the fragments in the order that spells the given sentence, or null if none does.
export function orderFragments(fragments, sentence) {
  const target = squash(sentence);
  const words = fragments.filter((piece) => squash(piece));
  const marks = fragments.filter((piece) => !squash(piece)); // punctuation on its own goes last
  const used = new Array(words.length).fill(false);
  const picked = [];
  const walk = (at) => {
    if (picked.length === words.length) return at === target.length;
    for (let i = 0; i < words.length; i += 1) {
      const piece = squash(words[i]);
      if (used[i] || !target.startsWith(piece, at)) continue;
      used[i] = true;
      picked.push(words[i]);
      if (walk(at + piece.length)) return true;
      used[i] = false;
      picked.pop();
    }
    return false;
  };
  return walk(0) ? [...picked, ...marks].join(PIECE) : null;
}

function permutations(list) {
  if (list.length <= 1) return [list];
  return list.flatMap((head, i) =>
    permutations([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [head, ...rest]));
}

// The exam payload lists the missing words and every '*' is one letter. Only a single
// possible arrangement counts as solved.
export function fitWordsToBlanks(template, words) {
  const lengths = blankLengths(template);
  if (!lengths.length || lengths.length !== words.length || words.length > 7) return null;
  const hits = new Set(permutations(words)
    .filter((order) => order.every((word, i) => word.length === lengths[i]))
    .map((order) => order.join('|')));
  return hits.size === 1 ? [...hits][0] : null;
}

// A sentence usually starts on its only capitalised fragment and ends on its only
// fragment with a full stop or question mark. Used to ask again, never to refuse.
export function looksLikeSentence(q, answer) {
  const parts = answer.split(PIECE);
  const only = (pattern) => {
    const hits = q.options.filter((piece) => pattern.test(piece));
    return hits.length === 1 ? hits[0] : null;
  };
  const first = only(/^\s*\p{Lu}/u);
  const last = only(/[.?!]["'”’]?\s*$/);
  return (!first || parts[0] === first) && (!last || parts.at(-1) === last);
}

export function solveFromPayload(q) {
  if (q.blanks) return q.gapLengths ? fitWordsToBlanks(q.passage, q.options) : null;
  if (q.type === TYPE.matching) {
    return q.text && q.options.length === 1 && q.options[0] ? `${q.text}|${q.options[0]}` : null;
  }
  if (q.type === TYPE.rewrite) return fitWordsToBlanks(q.desc, q.options.filter(Boolean));
  return null;
}

export function isValidAnswer(q, answer) {
  if (typeof answer !== 'string' || !answer) return false;
  if (q.shared) return q.options.includes(answer);
  if (q.blanks) {
    const words = answer.split('|');
    return words.length === q.blanks && new Set(words).size === words.length
      && words.every((word, i) => q.options.includes(word) && (!q.gapLengths || word.length === q.gapLengths[i]));
  }
  switch (q.type) {
    case TYPE.trueFalse:
      return answer === 'True' || answer === 'False';
    case TYPE.choice:
      return q.options.includes(answer);
    case TYPE.matching:
      return Boolean(q.text) && q.options.some((option) => option && answer === `${q.text}|${option}`);
    case TYPE.order: {
      const sorted = (list) => JSON.stringify([...list].sort());
      return sorted(answer.split(PIECE)) === sorted(q.options);
    }
    case TYPE.fillBlank: {
      const lengths = blankLengths(q.text);
      return lengths.length === 1 && answer.length === lengths[0] && !answer.includes('|');
    }
    case TYPE.rewrite: {
      const lengths = blankLengths(q.desc);
      const words = answer.split('|');
      return lengths.length > 0 && words.length === lengths.length
        && words.every((word, i) => word.length === lengths[i]);
    }
    default:
      return false;
  }
}

const tokens = (sentence) => String(sentence)
  .replace(/[’‘]/g, "'")
  .split(/\s+/)
  .map((word) => word.replace(/^[^\p{L}\p{N}*]+|[^\p{L}\p{N}*]+$/gu, ''))
  .filter(Boolean);

// Finds the word in a transcript that sits where the blank is, using the words around it.
export function extractFromTranscript(template, transcript) {
  if (blankLengths(template).length !== 1) return null;
  const expected = tokens(template);
  const heard = tokens(transcript);
  const at = expected.findIndex((word) => word.includes('*'));
  let best = null;
  let tie = false;
  heard.forEach((word, i) => {
    const letters = hiddenLetters(expected[at], word);
    if (letters === null) return;
    const score = expected.filter((other, j) =>
      j !== at && heard[i + j - at]?.toLowerCase() === other.toLowerCase()).length;
    if (!best || score > best.score) {
      best = { letters, score };
      tie = false;
    } else if (score === best.score && letters.toLowerCase() !== best.letters.toLowerCase()) {
      tie = true;
    }
  });
  return best && !tie && best.score >= Math.min(2, expected.length - 1) ? best.letters : null;
}

export function fromBank(bank, q) {
  const hit = bank[q.id];
  return hit && hit.text === q.text && isValidAnswer(q, hit.ans) ? hit.ans : null;
}

// The exact item each game sends. Some spell it "Point", others "point".
export function toSubmitItem(q, ans) {
  // The ordering game sends the finished sentence one character at a time.
  if (q.type === TYPE.order) {
    return { questId: q.id, ans: ans.split(PIECE).join(' ').split('').join('|'), Point: q.point };
  }
  if (q.type === TYPE.matching || q.capitalPoint) return { questId: q.id, ans, Point: q.point };
  // the newer engine also says where the question is
  if (q.positioned) return { ans: q.boolean ? ans === 'True' : ans, point: q.point, questId: q.id, position: q.position };
  return { questId: q.id, point: q.point, ans };
}

const sameAs = (options, text) =>
  options.find((option) => option.trim().toLowerCase() === text.trim().toLowerCase()) ?? text.trim();

export function normalise(q, raw) {
  if (typeof raw !== 'string') return '';
  const text = raw.trim();
  if (q.blanks) return text.split('|').map((word) => sameAs(q.options, word)).join('|');
  if (q.shared) return sameAs(q.options, text);
  if (q.type === TYPE.trueFalse) {
    return /^true$/i.test(text) ? 'True' : /^false$/i.test(text) ? 'False' : text;
  }
  if (q.type === TYPE.choice) return sameAs(q.options, text);
  if (q.type === TYPE.matching) return `${q.text}|${sameAs(q.options, text.slice(text.lastIndexOf('|') + 1))}`;
  if (q.type === TYPE.order) return orderFragments(q.options, text) ?? text;
  if (q.type === TYPE.rewrite) return text.split('|').map((word) => word.trim()).join('|');
  if (q.type === TYPE.fillBlank && text.length !== blankLengths(q.text)[0]) {
    return hiddenLetters(q.text, text) ?? withoutShown(q.text, text) ?? text;
  }
  return text;
}

const SYSTEM = [
  'You solve IOE English practice questions for Vietnamese school students.',
  'Reply with JSON only: {"answers":{"<id>":"<answer>"}}.',
  'true_false: exactly True or False, judged from the passage.',
  'choice: copy one option exactly.',
  'If a sentence is only a number such as "3.", choose the option that fills gap (3) of the passage.',
  'fill_blank: only the characters hidden by the * signs, so the length equals blank_letters.',
  'If the signs finish a word (co*** is coral), answer only the hidden letters ("ral").',
  'Never repeat a letter that is already shown ("o******g" is offering, so answer "fferin").',
  'rewrite: the words for the blanks in second_sentence, in order, joined with |.',
  'Each * is one letter, so every word must match its count in blank_letters.',
  'order: arrange the fragments into one correct English sentence and answer with that sentence,',
  'using every fragment exactly once and changing nothing.',
  'cloze: the passage has numbered gaps. Give one option per gap, in gap order, joined with |.',
  'Use each option at most once. With blank_letters, an option is the missing end of a word and must',
  'have that many letters (envi********* takes "ronmental").',
  'word_bank: the option that fills the ______ gap. These sentences share the options, one each.',
  'An attached picture shows what the sentence is about.',
].join('\n');

export function buildMessages(passage, questions, heard, rejected, picture) {
  const items = questions.map((q) => ({
    id: String(q.id),
    kind: q.blanks ? 'cloze' : q.shared ? 'word_bank' : q.type === TYPE.matching ? 'choice' : KIND[q.type],
    sentence: q.blanks || q.type === TYPE.order || q.textType === CONTENT.audio ? undefined : q.text,
    second_sentence: q.type === TYPE.rewrite && !q.blanks ? q.desc : undefined,
    prompt: q.type === TYPE.choice && !q.descType ? q.desc || undefined : undefined,
    options: q.type === TYPE.choice || q.type === TYPE.matching || q.blanks || q.shared ? q.options : undefined,
    fragments: q.type === TYPE.order ? q.options.map((piece) => piece.trim()) : undefined,
    gaps: q.blanks,
    hint_words: q.type === TYPE.rewrite && !q.blanks ? q.options : undefined,
    blank_letters: q.blanks ? q.gapLengths
      : q.shared ? undefined
      : q.type === TYPE.fillBlank ? blankLengths(q.text)
        : q.type === TYPE.rewrite ? blankLengths(q.desc) : undefined,
    heard: heard.get(q.id),
    your_rejected_answer: rejected[q.id],
  }));
  const text = JSON.stringify({ passage: passage || undefined, questions: items });
  return [
    { role: 'system', content: SYSTEM },
    {
      role: 'user',
      content: picture ? [{ type: 'text', text }, { type: 'image_url', image_url: { url: picture } }] : text,
    },
  ];
}

function httpsUrl(link, what) {
  const url = String(link).trim().replace(/\.MP3$/, '.mp3');
  if (!url.startsWith('https://')) throw new Unsupported(`${what} is not an https link: ${url.slice(0, 80)}`);
  return url;
}

const plain = (html) => String(html).replace(/<[^>]+>/g, ' ');

// Returns one { q, ans, source } per question, or throws. Runs before startgame, so a
// failure never leaves a test half done.
export async function solveExam(exam, { bank, groq }) {
  const game = GAMES[exam.slug];
  if (!game) throw new Unsupported(`game "${exam.slug}" is not mapped yet`);
  if (exam.passage.type === CONTENT.image) throw new Unsupported('picture passages are not handled');
  for (const q of exam.questions) {
    // A question that carries its own one match needs no looking at pictures.
    const paired = q.type === TYPE.matching && q.options.length === 1;
    const image = !game.anyContent && !paired
      && (q.textType === CONTENT.image || (q.descType === CONTENT.image && !game.pictures)
        || q.optionTypes.includes(CONTENT.image));
    if (!game.types.includes(q.type) || image) {
      throw new Unsupported(`question ${q.id}: type ${q.type}${image ? ' with images' : ''} is not handled in ${exam.slug}`);
    }
  }

  let questions = exam.questions.map((q) => ({ ...q, capitalPoint: game.capitalPoint, positioned: game.style === 'v3', boolean: game.boolean }));
  const wordBank = game.wordBank && exam.questions.every((q) => q.type === TYPE.fillBlank);
  if (wordBank) {
    if (!exam.wordBank?.length) throw new Unsupported('the word list for these sentences is missing');
    // One word per sentence out of a shared list. Sorted, so its order says nothing.
    const words = [...exam.wordBank].sort();
    questions = questions.map((q) => ({ ...q, text: q.desc || q.text, options: words, shared: true }));
  } else if (game.cloze) {
    // Some games put the passage in the question itself.
    const passage = exam.passage.content || questions[0].text;
    const gaps = passageGaps(passage);
    if (questions.length !== 1 || !gaps.count) throw new Unsupported('this passage layout is not handled');
    questions = [{ ...questions[0], blanks: gaps.count, gapLengths: gaps.lengths, passage }];
  }

  const answers = new Map();
  const open = [];
  for (const q of questions) {
    const banked = fromBank(bank, q);
    const ans = banked ?? solveFromPayload(q);
    if (ans) answers.set(q.id, { q, ans, source: banked ? 'bank' : 'payload' });
    else open.push(q);
  }

  if (open.length) {
    if (!groq) throw new Error(`${open.length} question(s) need ai. add your groq key in settings`);
    const clipOf = (q) => (q.descType === CONTENT.audio ? q.desc : q.textType === CONTENT.audio ? q.text : '');
    // Some listening games hang the one recording on a single question; it is for all of them.
    const common = game.sharedClip ? questions.map(clipOf).find(Boolean) : '';
    const passage = exam.passage.type === CONTENT.audio
      ? await groq.transcribe(httpsUrl(exam.passage.content, 'audio'))
      : [
        plain(questions[0].passage ?? exam.passage.content),
        common ? `Recording: ${await groq.transcribe(httpsUrl(common, 'audio'))}` : '',
      ].filter(Boolean).join('\n');
    const heard = new Map();
    let pending = [];
    for (const q of open) {
      const clip = common ? '' : clipOf(q);
      if (clip) {
        const transcript = await groq.transcribe(httpsUrl(clip, 'audio'));
        heard.set(q.id, transcript);
        const word = q.type === TYPE.fillBlank ? extractFromTranscript(q.text, transcript) : null;
        if (word) {
          answers.set(q.id, { q, ans: word, source: 'audio' });
          continue;
        }
      }
      pending.push(q);
    }

    const rejected = {};
    const pictured = (q) => q.descType === CONTENT.image;
    // Text questions go in one request. Each picture question goes alone, to the vision model.
    const ask = async (group) => {
      if (!pictured(group[0])) return groq.chat(buildMessages(passage, group, heard, rejected));
      try {
        const picture = httpsUrl(group[0].desc, 'picture');
        return await groq.chat(buildMessages(passage, group, heard, rejected, picture), { vision: true });
      } catch (error) {
        if (error.name === 'Stopped') throw error;
        return groq.chat(buildMessages(passage, group, heard, rejected));
      }
    };

    let failure = '';
    for (let attempt = 0; attempt < 3 && pending.length; attempt += 1) {
      const text = pending.filter((q) => !pictured(q));
      // A whole test in one request: Groq's free plan counts requests per day. Sentences sharing
      // a word list always go together, so no word is given out twice.
      const groups = [];
      const size = wordBank ? text.length : 10;
      for (let i = 0; i < text.length; i += size) groups.push(text.slice(i, i + size));
      groups.push(...pending.filter(pictured).map((q) => [q]));
      const replies = {};
      for (const group of groups) {
        try {
          Object.assign(replies, (await ask(group))?.answers);
        } catch (error) {
          if (final(error)) throw error;
          failure = error.message;
        }
      }
      // A shared word claimed by two sentences is wrong for at least one of them.
      const claims = new Map();
      if (wordBank) {
        const taken = [...answers.values()].map((entry) => entry.ans);
        for (const word of [...taken, ...pending.map((q) => normalise(q, replies[q.id]))]) {
          claims.set(word, (claims.get(word) ?? 0) + 1);
        }
      }
      pending = pending.filter((q) => {
        const ans = normalise(q, replies[q.id]);
        const doubtful = attempt < 2
          && (claims.get(ans) > 1 || (q.type === TYPE.order && !looksLikeSentence(q, ans)));
        if (!doubtful && isValidAnswer(q, ans)) {
          answers.set(q.id, { q, ans, source: 'ai' });
          return false;
        }
        rejected[q.id] = String(replies[q.id]);
        return true;
      });
    }
    if (pending.length) {
      const which = pending.slice(0, 3).map((q) => `${q.id} (type ${q.type}, got "${String(rejected[q.id]).slice(0, 40)}")`);
      throw new Error(`no valid answer for question(s) ${which.join(', ')}. test not started${failure && `. ${failure}`}`);
    }
  }
  return questions.map((q) => answers.get(q.id));
}
