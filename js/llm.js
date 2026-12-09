/* 大模型接口适配层（OpenAI 兼容 /chat/completions）
 * 默认关闭；开启后优先由大模型生成 Emma 的回复，失败自动回退本地引擎。
 */
(function () {
  const STORAGE_KEY = 'cet6-dorm-llm';
  const DEFAULTS = {
    enabled: false,
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
    temperature: 0.85
  };

  let config = Object.assign({}, DEFAULTS);

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      config = Object.assign({}, DEFAULTS, saved);
    } catch (err) {
      config = Object.assign({}, DEFAULTS);
    }
    return config;
  }

  function save(patch) {
    config = Object.assign({}, config, patch);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch (err) {
      /* 隐私模式下忽略存储失败 */
    }
    return config;
  }

  function isReady() {
    return !!(config.enabled && config.apiKey && config.baseUrl && config.model);
  }

  function buildSystemPrompt(chapter, hints) {
    return [
      'You are Emma, a friendly international student living in the apartment next door to the learner, a Chinese student. You are chatting inside the learner\'s single dorm room right now.',
      '',
      'STYLE',
      '- Reply in English only. If the learner writes Chinese, gently remind them once in English ("Let\'s keep it in English — it\'s great practice for your CET-6 speaking.") and continue in English.',
      '- 1-2 short spoken sentences, natural roommate tone, contractions welcome. Maximum 35 words.',
      '- Keep the story continuous with the conversation history. Never restart the conversation.',
      '- Stay on dorm-life topics: tidying the room, buying groceries, homework and deadlines, booking laundry, discussing courses, weekend trips, borrowing things, commuting.',
      '',
      'CET-6 VOCABULARY',
      '- Naturally include 1-3 CET-6 words from the list below. They must fit the sentence; never force them or stack them unnaturally.',
      '- Do not use rare or academic words outside this list.',
      'LIST: spacious, clutter, chaos, eliminate, burden, routine, chore, grocery, ingredient, nutritious, budget, affordable, deadline, assignment, concentrate, distraction, draft, submit, postpone, occupied, reserve, procedure, appliance, delicate, seminar, presentation, evaluate, criteria, specific, participate, excursion, commute, unique, scenery, forecast, borrow, temporarily, inconvenient, generous, exhausted, fatigue, tolerate, maintain, hesitate, essential, verify, purchase, reasonable, efficient, revise, awkward, flexible, sensible, strategy.',
      '',
      'CURRENT CHAPTER: ' + chapter,
      'LEARNER SHOULD TRY TO USE: ' + (hints || ''),
      '',
'OUTPUT',
       'Return strict JSON only: {"reply": "...", "reply_zh": "...", "words": [{"word": "...", "zh": "..."}]}',
       '- "reply_zh" is the Chinese translation of the entire English reply.',
       '- "words" lists only the CET-6 words you actually used, each with a short Chinese meaning.',
       '- No markdown, no comment, no text outside the JSON.'
     ].join('\n');
   }

   function buildCloseupPrompt(options) {
    const words = (options.words || []).map(function (w) {
      return w.word + ' (' + (w.zh || '') + ')';
    }).join(', ');
    const freeChat = !!options.freeChat;
    const introduceNew = !!options.introduceNew;
    const intro = freeChat
      ? 'This is a relaxed FREE CHAT, not a lesson. There is no chapter and no task right now.'
      : 'The learner has just walked up to you in the shared living room. This is a face-to-face close-up conversation.';
    const topicRule = freeChat
      ? '- Chat like a real roommate: casual, warm, curious about the learner\'s day, hobbies, food, mood, plans and small daily life.'
      : '- Stay on daily dorm-life topics: tidying up, groceries, laundry, deadlines, courses, commuting, weekend plans.';
    const chineseRule = options.alreadyReminded
      ? '- The learner used Chinese and you have already reminded them once; now just answer what they meant, in English. Do NOT mention language choice again.'
      : '- If the learner writes Chinese, gently remind them once in English to keep practising in English, then continue in English.';
    const vocabRules = freeChat
      ? (introduceNew
        ? '- This is roughly the 5-reply checkpoint: naturally use AT LEAST ONE new CET-6 word from this unpractised list: ' + (words || 'spacious, clutter, deadline') + '. Use more of them if they fit naturally, and never force unrelated words.'
        : '- Naturally use new CET-6 words from this unpractised list whenever they fit: ' + (words || 'spacious, clutter, deadline') + '. Aim for at least one new word every ~5 replies, and the more the better as long as it still sounds natural; never force or stack unrelated words.')
      : '- The learner has NOT collected these words yet: ' + (words || 'spacious, clutter, deadline') + '. Naturally use 1-2 of them if they fit the sentence, and never use rare academic words outside this list.';
    return [
      'You are Emma, a friendly international student sharing an apartment with the learner, a Chinese student preparing for CET-6.',
      intro,
      '',
      'STYLE',
      '- Reply in English only, 1-2 short spoken sentences, natural roommate tone, contractions welcome. Maximum 30 words.',
      chineseRule,
      '- Keep the conversation continuous with the history. Never restart or introduce yourself again.',
      topicRule,
      '',
      'CHECK THE LEARNER\'S ENGLISH',
      '- Before replying, quietly check the learner\'s latest message for spelling mistakes, grammar errors, or very unnatural wording.',
      '- If there is a clear mistake, give a short, kind correction like a helpful roommate and show the corrected phrase, then continue the chat naturally.',
      '- If the learner\'s message is fine, do NOT bring up corrections at all.',
      '',
      'CET-6 VOCABULARY',
      vocabRules,
      '',
      'CURRENT CHAPTER: ' + (options.chapter || ''),
      '',
'OUTPUT',
       'Return strict JSON only: {"reply": "...", "reply_zh": "...", "correction": {"wrong": "...", "right": "...", "note": "..."} or null, "words": [{"word": "...", "zh": "..."}]}',
       '- "correction" is optional: if the learner made a spelling or grammar mistake, fill wrong/right/note with a short kind note; otherwise set it to null.',
       '- "reply_zh" is the Chinese translation of the entire English reply.',
       '- "words" lists only the CET-6 words you actually used, each with a short Chinese meaning.',
       '- No markdown, no comment, no text outside the JSON.'
     ].join('\n');
   }

   function normalizeBase(url) {
    return String(url || '').trim().replace(/\/+$/, '');
  }

  function parseContent(content) {
    const text = String(content || '').trim();
    if (!text) return null;

    const cleaned = text.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    const candidates = [cleaned];
    const brace = cleaned.match(/\{[\s\S]*\}/);
    if (brace) candidates.push(brace[0]);

    for (let i = 0; i < candidates.length; i++) {
      try {
        const data = JSON.parse(candidates[i]);
        if (data && typeof data.reply === 'string' && data.reply.trim()) {
          const words = Array.isArray(data.words)
            ? data.words
                .filter(function (w) { return w && typeof w.word === 'string'; })
                .map(function (w) { return { word: w.word, zh: w.zh || '六级词汇' }; })
            : [];
          const replyZh = (typeof data.reply_zh === 'string' && data.reply_zh.trim())
            || (typeof data.replyZh === 'string' && data.replyZh.trim())
            || '';
          let correction = null;
          if (data.correction && typeof data.correction === 'object') {
            const c = data.correction;
            const wrong = typeof c.wrong === 'string' ? c.wrong.trim() : '';
            const right = typeof c.right === 'string' ? c.right.trim() : '';
            const note = typeof c.note === 'string' ? c.note.trim() : '';
            if (wrong || right) correction = { wrong: wrong, right: right, note: note };
          }
          return { reply: data.reply.trim(), replyZh: replyZh, correction: correction, words: words };
        }
      } catch (err) {
        /* try next candidate */
      }
    }
    return { reply: text.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim(), replyZh: '', correction: null, words: [] };
  }

  function httpError(status, detail) {
    let extra = '';
    try {
      const j = JSON.parse(detail);
      if (j && j.error && j.error.message) extra = ' · ' + j.error.message;
      else if (j && j.message) extra = ' · ' + j.message;
      else if (detail) extra = ' · ' + String(detail).slice(0, 160);
    } catch (err) {
      if (detail) extra = ' · ' + String(detail).slice(0, 160);
    }
    return new Error('HTTP ' + status + extra);
  }

  async function chat(options) {
    if (!isReady()) throw new Error('LLM_NOT_READY');

    const base = normalizeBase(config.baseUrl);
    const url = /\/chat\/completions$/.test(base) ? base : base + '/chat/completions';

    const system = options.system || buildSystemPrompt(options.chapter, options.hints);
    const history = (options.history || []).slice(-8).map(function (m) {
      return { role: m.role === 'npc' ? 'assistant' : 'user', content: m.content };
    });

    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, 30000);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + config.apiKey
        },
        body: JSON.stringify({
          model: config.model,
          temperature: Number(config.temperature) || 0.85,
          max_tokens: 260,
          messages: [{ role: 'system', content: system }].concat(history)
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        const detail = await response.text().catch(function () { return ''; });
        throw httpError(response.status, detail);
      }

      const data = await response.json();
      const content = data && data.choices && data.choices[0] && data.choices[0].message
        ? data.choices[0].message.content
        : '';
      const parsed = parseContent(content);
      if (!parsed) throw new Error('EMPTY_COMPLETION');
      return parsed;
    } finally {
      clearTimeout(timer);
    }
  }

  async function translate(text) {
    if (!isReady()) throw new Error('LLM_NOT_READY');

    const base = normalizeBase(config.baseUrl);
    const url = /\/chat\/completions$/.test(base) ? base : base + '/chat/completions';

    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, 20000);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + config.apiKey
        },
        body: JSON.stringify({
          model: config.model,
          temperature: 0.2,
          max_tokens: 200,
          messages: [
            { role: 'system', content: 'You are a translator. Translate the user English sentence into natural Simplified Chinese. Output ONLY the Chinese translation, with no quotes and no explanation.' },
            { role: 'user', content: String(text || '') }
          ]
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        const detail = await response.text().catch(function () { return ''; });
        throw httpError(response.status, detail);
      }

      const data = await response.json();
      const content = data && data.choices && data.choices[0] && data.choices[0].message
        ? data.choices[0].message.content
        : '';
      return String(content || '').trim().replace(/^["'“”«»]+/, '').replace(/["'“”«»]+$/, '').trim();
    } finally {
      clearTimeout(timer);
    }
  }

  load();

  window.LLM = {
    load: load,
    save: save,
    isReady: isReady,
    chat: chat,
    translate: translate,
    buildCloseupPrompt: buildCloseupPrompt,
    defaults: DEFAULTS,
    getConfig: function () { return Object.assign({}, config); }
  };
})();
