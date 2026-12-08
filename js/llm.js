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
      'Return strict JSON only: {"reply": "...", "words": [{"word": "...", "zh": "..."}]}',
      '- "words" lists only the CET-6 words you actually used, each with a short Chinese meaning.',
      '- No markdown, no comment, no text outside the JSON.'
    ].join('\n');
  }

  function buildCloseupPrompt(options) {
    const words = (options.words || []).map(function (w) {
      return w.word + ' (' + (w.zh || '') + ')';
    }).join(', ');
    return [
      'You are Emma, a friendly international student sharing an apartment with the learner, a Chinese student preparing for CET-6.',
      'The learner has just walked up to you in the shared living room. This is a face-to-face close-up conversation.',
      '',
      'STYLE',
      '- Reply in English only, 1-2 short spoken sentences, natural roommate tone, contractions welcome. Maximum 30 words.',
      '- If the learner writes Chinese, gently remind them once in English to keep practising in English, then continue in English.',
      '- Keep the conversation continuous with the history. Never restart or introduce yourself again.',
      '- Stay on daily dorm-life topics: tidying up, groceries, laundry, deadlines, courses, commuting, weekend plans.',
      '',
      'CET-6 VOCABULARY',
      '- The learner has NOT collected these words yet: ' + (words || 'spacious, clutter, deadline') + '.',
      '- Naturally use 1-2 of them if they fit the sentence. Never force a word or stack them unnaturally.',
      '- Do not use rare academic words outside this list.',
      '',
      'CURRENT CHAPTER: ' + (options.chapter || ''),
      '',
      'OUTPUT',
      'Return strict JSON only: {"reply": "...", "words": [{"word": "...", "zh": "..."}]}',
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
          return { reply: data.reply.trim(), words: words };
        }
      } catch (err) {
        /* try next candidate */
      }
    }
    return { reply: text.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim(), words: [] };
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
        throw new Error('HTTP ' + response.status + ' ' + detail.slice(0, 160));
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

  load();

  window.LLM = {
    load: load,
    save: save,
    isReady: isReady,
    chat: chat,
    buildCloseupPrompt: buildCloseupPrompt,
    defaults: DEFAULTS,
    getConfig: function () { return Object.assign({}, config); }
  };
})();
