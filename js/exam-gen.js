/* 六级翻译出题与判分引擎 ExamGen
 * ---------------------------------------------------------------
 * L1 题库（exam-questions.js）+ L2 句式骨架库（exam-templates.js）统一出口。
 * 出题与判分全部本地完成，不依赖大模型；大模型只作为可选增强挂在这里。
 *
 *   ExamGen.next()            -> item   取一道题（题库 / 模板 / 混合）
 *   ExamGen.assemble()        -> item   只从模板库现场拼一道
 *   ExamGen.grade(text,item)  -> result 本地判分（采分点覆盖 + 五档折算）
 *   ExamGen.record(result)              记一笔历史，影响后续加权抽题
 *   ExamGen.stats()                     当前题库与历史概览
 */
(function () {
  'use strict';

  var MIN_LEN = 140;   // 六级段落翻译字数下限
  var MAX_LEN = 180;   // 上限
  var TARGET_LEN = 148;
  var RESERVE_CLOSE = 45;
  var RECENT_LIMIT = 8;
  var HISTORY_LIMIT = 200;

  var HISTORY_KEY = 'cet6-examgen-history';

  /* 主题族：拼装时优先同族补充，避免一段话里人文与社会民生乱跳 */
  var FAMILY = {
    '历史文化': '人文', '传统节俗': '人文', '地理旅游': '人文',
    '经济科技': '社会', '教育校园': '社会', '社会民生': '社会'
  };

  function familyOf(topic) {
    return FAMILY[topic] || '通用';
  }

  var history = [];
  var recentIds = [];

  /* ---------------- 小工具 ---------------- */

  function languageExam() {
    var pack = window.DormLanguage && window.DormLanguage.active
      ? window.DormLanguage.active()
      : null;
    return pack && pack.exam ? pack.exam : null;
  }

  var rulesAppliedFor = '';

  /* 从当前语言包读取题库与判分规则；切换语言后自动重载对应历史。 */
  function applyLanguageRules() {
    var exam = languageExam();
    var rules = exam && exam.rules;
    if (!rules) return;
    var key = (exam.code || '') + '|' + (rules.historyKey || '');
    if (key === rulesAppliedFor) return;
    rulesAppliedFor = key;
    MIN_LEN = Number(rules.minLen) || MIN_LEN;
    MAX_LEN = Number(rules.maxLen) || MAX_LEN;
    TARGET_LEN = Number(rules.targetLen) || TARGET_LEN;
    RESERVE_CLOSE = Number(rules.reserveClose) || RESERVE_CLOSE;
    if (rules.historyKey) HISTORY_KEY = rules.historyKey;
    if (rules.family) FAMILY = rules.family;
    loadHistory();
  }

  function bank() {
    var exam = languageExam();
    if (exam) {
      if (exam.enabled === false) return [];
      if (Array.isArray(exam.questions)) return exam.questions;
    }
    return Array.isArray(window.CET6_EXAM_QUESTIONS) ? window.CET6_EXAM_QUESTIONS : [];
  }

  function templates() {
    var exam = languageExam();
    if (exam) {
      if (exam.enabled === false) return [];
      if (Array.isArray(exam.templates)) return exam.templates;
    }
    return Array.isArray(window.CET6_EXAM_TEMPLATES) ? window.CET6_EXAM_TEMPLATES : [];
  }

  function cjkLen(text) {
    var m = String(text || '').match(/[\u4e00-\u9fff]/g);
    return m ? m.length : 0;
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  /* 题库源数据用的是 zh_len，这里统一成运行时字段并补算字数。
   * 对外 source 只有 'bank' / 'template' 两种；题库原始来源放在 provenance。 */
  function normalizeItem(item) {
    if (!item) return null;
    var copy = clone(item);
    copy.zhLen = copy.zhLen || copy.zh_len || cjkLen(copy.zh);
    delete copy.zh_len;
    copy.provenance = copy.source || 'simulated';
    copy.source = 'bank';
    return copy;
  }

  function shuffle(list) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function pickOne(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function fill(text, values) {
    return String(text || '').replace(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g, function (all, key) {
      return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : all;
    });
  }

  /* 把任意权重摊成合计正好 100 的整数（最大余数法，避免 99/101） */
  function normalizeWeights(points) {
    var raw = points.map(function (p) { return Math.max(1, Number(p.weight) || 10); });
    var sum = raw.reduce(function (a, b) { return a + b; }, 0) || 1;
    var scaled = raw.map(function (w) { return w * 100 / sum; });
    var floors = scaled.map(Math.floor);
    var rest = 100 - floors.reduce(function (a, b) { return a + b; }, 0);
    var order = scaled.map(function (v, i) { return { i: i, frac: v - Math.floor(v) }; })
      .sort(function (a, b) { return b.frac - a.frac; });
    for (var k = 0; k < rest; k++) floors[order[k % order.length].i] += 1;
    return points.map(function (p, i) {
      return { id: p.id, zh: p.zh, en: p.en.slice(), weight: floors[i] };
    });
  }

  /* ---------------- 历史与加权 ---------------- */

  function loadHistory() {
    try {
      var raw = JSON.parse(window.localStorage.getItem(HISTORY_KEY) || '[]');
      history = Array.isArray(raw) ? raw.slice(-HISTORY_LIMIT) : [];
    } catch (err) {
      history = [];
    }
  }

  function saveHistory() {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-HISTORY_LIMIT)));
    } catch (err) {
      /* 隐私模式下忽略 */
    }
  }

  /* 主题薄弱度：0 表示没练过给一个中等偏高的先验，越大越该练 */
  function topicWeights() {
    var map = {};
    history.forEach(function (row) {
      if (!row || !row.topic) return;
      var item = map[row.topic] || (map[row.topic] = { n: 0, cov: 0 });
      item.n += 1;
      item.cov += Number(row.coverage) || 0;
    });
    Object.keys(map).forEach(function (topic) {
      var row = map[topic];
      map[topic] = 1 - (row.cov / row.n);   // 0(全对) - 1(全错)
    });
    return map;
  }

  function weightFor(item, weakness, opts) {
    var w = 1 + (weakness[item.topic] || 0.35) * 2;
    if (opts && opts.topic) {
      w *= (item.topic === opts.topic) ? 3 : 0.15;
    }
    if (opts && opts.difficulty) {
      w *= (item.difficulty === opts.difficulty) ? 2.2 : 0.6;
    }
    if (recentIds.indexOf(item.id) !== -1) w *= 0.05;
    return w;
  }

  function weightedPick(list, weakness, opts) {
    if (!list.length) return null;
    var weights = list.map(function (item) { return Math.max(0.01, weightFor(item, weakness, opts)); });
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var r = Math.random() * total;
    for (var i = 0; i < list.length; i++) {
      r -= weights[i];
      if (r <= 0) return list[i];
    }
    return list[list.length - 1];
  }

  function remember(id) {
    recentIds.push(id);
    if (recentIds.length > RECENT_LIMIT) recentIds.shift();
  }

  /* ---------------- L2：模板拼装 ---------------- */

  function templateItem(parts, valuesList, chosen) {
    var points = [];
    var zhText = parts.zh.join('');

    chosen.forEach(function (tpl, index) {
      var values = valuesList[index];
      var enValues = {};
      Object.keys(tpl.slots).forEach(function (name) {
        var idx = values[name + '__idx'];
        enValues[name] = tpl.slots[name].en[idx];
      });

      /* 骨架固定采分点 */
      (tpl.fixed_points || []).forEach(function (fp) {
        points.push({ id: tpl.id + '-' + fp.zh, zh: fp.zh, en: fp.en.slice(), weight: fp.weight });
      });

      /* 被填入的槽位本身也是采分点 */
      Object.keys(tpl.slots).forEach(function (name) {
        var idx = values[name + '__idx'];
        points.push({
          id: tpl.id + '-' + name,
          zh: values[name],
          en: [enValues[name]],
          weight: Math.min(18, 8 + cjkLen(values[name]))
        });
      });
    });

    /* 同一句里可能出现重复采分点，按中文去重 */
    var seen = {};
    points = points.filter(function (p) {
      if (seen[p.zh]) return false;
      seen[p.zh] = true;
      return true;
    });

    var words = [];
    return {
      id: 'tpl-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000),
      source: 'template',
      topic: chosen[0].topic,
      difficulty: Math.max.apply(null, chosen.map(function (t) { return t.difficulty || 2; })),
      zh: zhText,
      zhLen: cjkLen(zhText),
      refEn: parts.en.join(' ').replace(/\s+/g, ' ').trim(),
      scoringPoints: normalizeWeights(points),
      words: words,
      meta: {
        templates: chosen.map(function (t) { return t.id; }),
        combinationCount: chosen.reduce(function (acc, t) { return acc * (t.combination_count || 1); }, 1)
      }
    };
  }

  /**
   * 用模板库现场拼一道段落翻译题。
   * 组装顺序：同主题 → 中性模板 → 其他主题；边拼边控字数，落在 140-180 之间。
   */
  /* 按位次取模板：开场句 -> 展开句 -> 收尾句 */
  function byRole(list, role) {
    var out = [];
    list.forEach(function (t) { if (t.role === role) out.push(t); });
    return out;
  }

  function renderTpl(tpl) {
    var values = {};
    var enValues = {};
    Object.keys(tpl.slots).forEach(function (name) {
      var idx = Math.floor(Math.random() * tpl.slots[name].zh.length);
      values[name] = tpl.slots[name].zh[idx];
      values[name + '__idx'] = idx;
      enValues[name] = tpl.slots[name].en[idx];
    });
    return {
      values: values,
      zh: fill(tpl.pattern_zh, values),
      en: fill(tpl.pattern_en, enValues)
    };
  }

  /* 两个模板的子话题能不能挨在一起 */
  function compatible(a, b) {
    if (a.sub === b.sub) return true;
    if (a.sub && a.near && a.near.indexOf(b.sub) !== -1) return true;
    if (b.sub && b.near && b.near.indexOf(a.sub) !== -1) return true;
    return false;
  }

  /* 相容的排前面，不相容的排后面（不删，兜底还能用） */
  function orderBySub(cands, last) {
    var good = [];
    var bad = [];
    cands.forEach(function (c) {
      if (compatible(last, c)) good.push(c);
      else bad.push(c);
    });
    return shuffle(good).concat(shuffle(bad));
  }

  /* 拼一段：开场句 + 若干展开句 + 收尾句；收尾放不下就整段作废重来 */
  function paragraph(pool) {
    var opens = byRole(pool, 'open');
    var bodies = byRole(pool, 'body');
    var closes = byRole(pool, 'close');
    if (!opens.length || !closes.length) return null;

    var opener = pickOne(opens);
    var closer = pickOne(closes);
    var ro = renderTpl(opener);
    var rc = renderTpl(closer);

    var chosen = [opener];
    var parts = [ro];
    var heads = [ro.zh.slice(0, 2)];
    var total = cjkLen(ro.zh);
    var budget = MAX_LEN - cjkLen(rc.zh);
    var pending = bodies.slice();

    while (pending.length && total < TARGET_LEN) {
      var picked = null;
      var queue = orderBySub(pending, chosen[chosen.length - 1]);
      for (var i = 0; i < queue.length; i++) {
        var r = renderTpl(queue[i]);
        if (heads.indexOf(r.zh.slice(0, 2)) !== -1) continue;
        if (total + cjkLen(r.zh) > budget) continue;
        picked = { tpl: queue[i], part: r };
        break;
      }
      if (!picked) break;
      pending.splice(pending.indexOf(picked.tpl), 1);
      chosen.push(picked.tpl);
      parts.push(picked.part);
      heads.push(picked.part.zh.slice(0, 2));
      total += cjkLen(picked.part.zh);
    }

    if (total + cjkLen(rc.zh) > MAX_LEN || heads.indexOf(rc.zh.slice(0, 2)) !== -1) return null;
    chosen.push(closer);
    parts.push(rc);
    total += cjkLen(rc.zh);

    if (total < MIN_LEN || total > MAX_LEN) return null;

    return {
      chosen: chosen,
      zh: parts.map(function (p) { return p.zh; }),
      en: parts.map(function (p) { return p.en; }),
      values: parts.map(function (p) { return p.values; }),
      len: total
    };
  }

  /**
   * 用模板库现场拼一道段落翻译题。
   * 位次规则：开场句 -> 展开句 -> 收尾句；先在本主题内反复重拼，实在凑不出才借其他主题。
   */
  function assemble(opts) {
    applyLanguageRules();
    var list = templates();
    if (!list.length) return null;
    var options = opts || {};

    var topics = [];
    list.forEach(function (t) { if (topics.indexOf(t.topic) === -1) topics.push(t.topic); });
    var topic = options.topic || pickOne(topics);

    var pool = list.filter(function (t) { return t.topic === topic; });

    for (var attempt = 0; attempt < 10; attempt++) {
      var single = paragraph(pool);
      if (single) {
        return templateItem({ zh: single.zh, en: single.en }, single.values, single.chosen);
      }
    }

    /* 兜底：本主题位次不够，才按 同族中性 -> 同族其余 -> 异族中性 -> 异族其余 借句 */
    var fam = familyOf(topic);
    var sameFam = function (t) { return familyOf(t.topic) === fam; };
    var rest = shuffle(list.filter(function (t) { return t.topic !== topic && sameFam(t) && t.neutral; }))
      .concat(shuffle(list.filter(function (t) { return t.topic !== topic && sameFam(t) && !t.neutral; })))
      .concat(shuffle(list.filter(function (t) { return !sameFam(t) && t.neutral; })))
      .concat(shuffle(list.filter(function (t) { return !sameFam(t) && !t.neutral; })));

    for (var k = 0; k < 10; k++) {
      var mixed = paragraph(pool.concat(rest));
      if (mixed) {
        return templateItem({ zh: mixed.zh, en: mixed.en }, mixed.values, mixed.chosen);
      }
    }

    var fallback = bank();
    if (fallback.length) return normalizeItem(pickOne(fallback));
    return null;
  }

  /* ---------------- L1：题库取题 ---------------- */

  function bankItem() {
    var pool = bank();
    if (!pool.length) return null;
    var item = clone(weightedPick(pool, topicWeights(), {}));
    return item;
  }

  /* ---------------- 统一出题 ---------------- */

  /**
   * @param {{topic?:string, difficulty?:number, source?:'auto'|'bank'|'template'}} opts
   */
  function next(opts) {
    applyLanguageRules();
    var options = opts || {};
    var weakness = topicWeights();
    var mode = options.source || 'auto';

    if (mode === 'template' || (mode === 'auto' && Math.random() < 0.55)) {
      var item = assemble(options);
      if (item) {
        remember(item.id);
        if (item.meta && item.meta.templates && item.meta.templates.length) {
          remember(item.meta.templates[0]);
        }
        return item;
      }
    }

    var pool = bank();
    if (pool.length) {
      var picked = weightedPick(pool, weakness, options);
      if (picked) {
        remember(picked.id);
        return normalizeItem(picked);
      }
    }

    var fallback = assemble(options);
    if (fallback) { remember(fallback.id); return fallback; }
    return null;
  }

  /* ---------------- 判分 ---------------- */

  function normalize(text) {
    return String(text || '')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201c\u201d]/g, '"')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function hitPhrase(normText, phrase) {
    var p = normalize(phrase);
    if (!p) return false;
    if (normText.indexOf(p) !== -1) return true;
    /* 连字符与空格视为等价：north-south ≈ north south */
    var loose = p.replace(/-/g, ' ');
    return loose !== p && normText.replace(/-/g, ' ').indexOf(loose) !== -1;
  }

  function bandOf(score) {
    if (score >= 13) return { band: 5, label: '较好（13-15 分档）' };
    if (score >= 10) return { band: 4, label: '良好（10-12 分档）' };
    if (score >= 7) return { band: 3, label: '及格（7-9 分档）' };
    if (score >= 4) return { band: 2, label: '偏弱（4-6 分档）' };
    return { band: 1, label: '较差（1-3 分档）' };
  }

  /**
   * 本地判分：按采分点权重算覆盖率，折算成六级 15 分制五档。
   * @param {string} text 学生译文
   * @param {object} item ExamGen.next() 的返回值
   */
  function grade(text, item) {
    var raw = String(text || '').trim();
    var norm = normalize(raw);
    var points = (item && item.scoringPoints) || [];

    var hit = 0, total = 0, hits = [], misses = [];
    points.forEach(function (p) {
      var w = Number(p.weight) || 0;
      total += w;
      var matched = (p.en || []).some(function (variant) { return hitPhrase(norm, variant); });
      var row = { id: p.id, zh: p.zh, en: p.en, weight: w, hit: matched };
      if (matched) { hit += w; hits.push(row); } else { misses.push(row); }
    });

    var coverage = total ? hit / total : 0;
    /* 覆盖率 85% 以上视为满档，避免过度惩罚合理意译 */
    var score = Math.round(Math.min(1, coverage / 0.85) * 15);
    if (!raw) {
      coverage = 0;
      score = 0;
    } else if (score === 0) {
      score = 1;                            // 写了就给最低档，不判 0
    }

    var info = bandOf(score);
    var wordCount = raw ? raw.split(/\s+/).filter(Boolean).length : 0;
    var notes = [];

    if (!raw) notes.push('还没有写内容。');
    if (wordCount && wordCount < 60) notes.push('英文词数偏少（' + wordCount + ' 词），六级段落翻译一般 120-150 词。');
    if (cjkLen(raw) > 15) notes.push('译文里还有大量中文，记得整段译成英文。');
    if ((item && item.words && item.words.length) && wordsHit(item, raw).length === 0) {
      notes.push('这道题的目标词一个都没用上。');
    }

    return {
      id: item ? item.id : '',
      topic: item ? item.topic : '',
      score: score,
      maxScore: 15,
      band: info.band,
      bandLabel: info.label,
      coverage: Math.round(coverage * 100) / 100,
      hits: hits,
      misses: misses,
      wordCount: wordCount,
      notes: notes,
      at: Date.now()
    };
  }

  function wordsHit(item, raw) {
    var list = (item && item.words) || [];
    var norm = normalize(raw);
    return list.filter(function (w) { return norm.indexOf(String(w).toLowerCase()) !== -1; });
  }

  /** 需要大模型细评时挂这里：async (result, item, text) => 覆盖后的 result */
  var llmGrader = null;

  function gradeAsync(text, item) {
    var local = grade(text, item);
    if (!llmGrader) return Promise.resolve(local);
    return Promise.resolve()
      .then(function () { return llmGrader(local, item, text); })
      .then(function (merged) { return merged || local; })
      .catch(function () { return local; });
  }

  function record(result) {
    applyLanguageRules();
    if (!result || !result.id) return;
    history.push({
      id: result.id,
      topic: result.topic,
      score: result.score,
      coverage: result.coverage,
      at: result.at || Date.now()
    });
    if (history.length > HISTORY_LIMIT) history = history.slice(-HISTORY_LIMIT);
    saveHistory();
  }

  function stats() {
    applyLanguageRules();
    var pool = bank();
    var tpls = templates();
    var byTopic = {};
    pool.forEach(function (item) {
      byTopic[item.topic] = (byTopic[item.topic] || 0) + 1;
    });
    return {
      bankCount: pool.length,
      templateCount: tpls.length,
      templateCombinations: tpls.reduce(function (acc, t) { return acc + (t.combination_count || 0); }, 0),
      byTopic: byTopic,
      practiced: history.length,
      weakness: topicWeights()
    };
  }

  function reset() {
    applyLanguageRules();
    history = [];
    recentIds = [];
    saveHistory();
  }

  loadHistory();

  window.ExamGen = {
    version: '1.0.0',
    MIN_LEN: MIN_LEN,
    MAX_LEN: MAX_LEN,
    next: next,
    assemble: assemble,
    grade: grade,
    gradeAsync: gradeAsync,
    record: record,
    stats: stats,
    history: function () { return history.slice(); },
    reset: reset,
    setLlmGrader: function (fn) { llmGrader = typeof fn === 'function' ? fn : null; },
    cjkLen: cjkLen
  };
})();
