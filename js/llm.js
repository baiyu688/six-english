/* 大模型接口适配层（OpenAI 兼容 /chat/completions）
 * 默认关闭；开启后优先由大模型生成 Emma 的回复，失败自动回退本地引擎。
 * 提示词由当前语言包的 prompts 提供（见 js/content/en.js）。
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

  function languagePrompts() {
    const pack = window.DormLanguage && window.DormLanguage.active
      ? window.DormLanguage.active()
      : null;
    return (pack && pack.prompts) || null;
  }

  /* 通用兜底提示词：没有语言包时也能工作 */
  function fallbackSystemPrompt() {
    return 'You are a friendly conversation partner. Reply in the language the learner is practising. ' +
      'Return strict JSON only: {"reply": "...", "reply_zh": "...", "words": [{"word": "...", "zh": "..."}]}.';
  }

  function buildSystemPrompt(options) {
    const prompts = languagePrompts();
    if (prompts && typeof prompts.chat === 'function') {
      return prompts.chat(options || {});
    }
    return fallbackSystemPrompt();
  }

  function buildCloseupPrompt(options) {
    const prompts = languagePrompts();
    if (prompts && typeof prompts.closeup === 'function') {
      return prompts.closeup(options || {});
    }
    return buildSystemPrompt(options);
  }

  function translatePrompt() {
    const prompts = languagePrompts();
    if (prompts && typeof prompts.translate === 'function') return prompts.translate();
    if (prompts && typeof prompts.translate === 'string') return prompts.translate;
    return 'You are a translator. Translate the user sentence into natural Simplified Chinese. Output ONLY the translation, with no quotes and no explanation.';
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

    const system = options.system || buildSystemPrompt(options);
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
            { role: 'system', content: translatePrompt() },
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
    buildSystemPrompt: buildSystemPrompt,
    buildCloseupPrompt: buildCloseupPrompt,
    defaults: DEFAULTS,
    getConfig: function () { return Object.assign({}, config); }
  };
})();
