/* CET-6 word bank + highlighter
 * 词表聚焦"留学生宿舍日常"高频六级词汇，供高亮、释义与口语提示复用。
 */
(function () {
  const CORE_WORDS = {
    abundant: '丰富的；充足的',
    accommodate: '容纳；使适应',
    accommodating: '乐于助人的；随和的',
    accumulate: '积累；堆积',
    accurate: '准确的',
    acknowledge: '承认；致谢',
    adequate: '足够的；适当的',
    adjust: '调整；适应',
    admire: '欣赏；钦佩',
    affordable: '负担得起的',
    alternative: '替代方案；可替代的',
    appetite: '食欲；胃口',
    appliance: '家用电器；器具',
    appreciate: '感激；欣赏',
    assessment: '评估；考核',
    assignment: '作业；任务',
    assume: '假设；以为',
    atmosphere: '气氛；大气',
    awkward: '尴尬的；别扭的',
    balanced: '均衡的',
    bargain: '便宜货；讨价还价',
    beverage: '饮料',
    bother: '打扰；费心',
    budget: '预算',
    burden: '负担',
    chaos: '混乱',
    chore: '家务；杂事',
    circumstance: '情况；环境',
    clutter: '杂物；凌乱',
    commercial: '商业的',
    commitment: '承诺；投入',
    commute: '通勤',
    compact: '紧凑的；小巧的',
    complain: '抱怨',
    compile: '汇编；整理',
    concentrate: '集中注意力',
    concentration: '专注；浓度',
    consequence: '后果',
    considerable: '相当大的',
    consume: '消耗；消费',
    contribute: '贡献；促成',
    convenient: '方便的',
    cozy: '舒适的；温馨的',
    criteria: '标准；准则',
    crowded: '拥挤的',
    deadline: '截止日期',
    decent: '像样的；体面的',
    declare: '声明；宣布',
    decorate: '装饰',
    definitely: '肯定地',
    delicate: '精致的；易损的',
    demand: '要求；需求',
    demanding: '要求高的；费力的',
    deposit: '押金；存款',
    derive: '获得；源于',
    desperate: '绝望的；极度渴望的',
    deteriorate: '恶化；变质',
    diet: '饮食',
    digest: '消化',
    discipline: '自律；纪律',
    distraction: '分心之物',
    distribute: '分配；分发',
    diverse: '多样的',
    draft: '草稿；起草',
    efficient: '高效的',
    eliminate: '消除；排除',
    embarrass: '使尴尬',
    emphasize: '强调',
    endure: '忍受',
    essential: '必不可少的',
    evaluate: '评估',
    eventually: '最终',
    exhausted: '筋疲力尽的',
    expense: '花费；开支',
    extravagant: '奢侈的；过度的',
    facilitate: '促进；使便利',
    fatigue: '疲劳',
    flexible: '灵活的',
    forecast: '预报',
    frustrate: '使沮丧',
    fundamental: '基本的；根本的',
    generous: '慷慨的；大方的',
    grocery: '食品杂货',
    guarantee: '保证',
    hesitate: '犹豫',
    humid: '潮湿的',
    ignore: '忽视',
    illustrate: '说明；举例',
    immense: '巨大的',
    impose: '强加',
    inconvenient: '不方便的',
    ingredient: '食材；成分',
    initiative: '主动性',
    insist: '坚持',
    intense: '强烈的；紧张的',
    intimidating: '令人紧张的；吓人的',
    isolate: '隔离；孤立',
    justify: '证明……合理',
    laundry: '待洗衣物；洗衣',
    layout: '布局',
    maintain: '维持；保养',
    manual: '手册；手工的',
    mattress: '床垫',
    microwave: '微波炉',
    minimize: '最小化',
    modify: '修改',
    moisture: '湿气',
    motivate: '激励',
    negotiate: '协商',
    nostalgia: '怀旧；思乡',
    nutritious: '有营养的',
    nutrition: '营养',
    occupy: '占据；占用',
    omit: '省略',
    overwhelming: '令人不知所措的',
    participate: '参与',
    particular: '特定的',
    patience: '耐心',
    persist: '坚持',
    postpone: '推迟',
    precise: '精确的',
    priority: '优先事项',
    procedure: '程序；流程',
    purchase: '购买',
    quantity: '数量',
    reasonable: '合理的',
    rearrange: '重新整理',
    recognize: '认出；承认',
    recover: '恢复',
    relieve: '缓解',
    reluctant: '不情愿的',
    remind: '提醒',
    reminder: '提醒；提示',
    remove: '移除',
    rent: '租用；租金',
    replace: '替换',
    reserve: '预订；保留',
    resource: '资源',
    restore: '恢复；修复',
    retrieve: '取回',
    revise: '复习；修订',
    routine: '日常惯例',
    scenery: '风景',
    schedule: '日程；安排',
    seminar: '研讨会；专题课',
    sensible: '明智的',
    shift: '转移；班次',
    simplify: '简化',
    spacious: '宽敞的',
    specific: '具体的',
    stable: '稳定的',
    strategy: '策略',
    strict: '严格的',
    submit: '提交',
    sufficient: '充足的',
    supervise: '监督',
    sustain: '维持；支撑',
    switch: '转换；开关',
    temporary: '暂时的',
    tension: '紧张',
    terminate: '终止',
    thorough: '彻底的',
    tidy: '整洁的；整理',
    tolerate: '容忍',
    transfer: '转移；换乘',
    tremendous: '巨大的',
    unique: '独特的',
    urban: '城市的',
    utilize: '利用',
    vacuum: '吸尘器；吸尘',
    vague: '模糊的',
    various: '各种各样的',
    verify: '核实',
    virtual: '虚拟的',
    vital: '至关重要的',
    voluntary: '自愿的',
    wardrobe: '衣柜',
    warranty: '保修',
    workload: '工作量',
    yield: '让步；产量'
  };

  /* 完整词库 = 分片数据（wordbank-a/b/c.js）+ 场景核心词（重复词条以核心释义为准） */
  const WORDS = Object.assign(
    {},
    ...(window.CET6_BANK_PART || []),
    CORE_WORDS
  );

  const formToBase = new Map();

  function formsOf(word) {
    const set = new Set([word]);
    set.add(word + 's');
    set.add(word + 'ly');
    if (/[^aeiou]y$/.test(word)) {
      const stem = word.slice(0, -1);
      set.add(stem + 'ies');
      set.add(stem + 'ied');
      set.add(stem + 'ily');
    } else if (word.endsWith('e')) {
      set.add(word + 'd');
      set.add(word.slice(0, -1) + 'ing');
    } else {
      set.add(word + 'ed');
      set.add(word + 'ing');
      // submit -> submitted / submitting
      if (/[^aeiou][aeiou][bcdfgklmnprstvz]$/.test(word)) {
        set.add(word + word.slice(-1) + 'ed');
        set.add(word + word.slice(-1) + 'ing');
      }
    }
    return set;
  }

  Object.keys(WORDS).forEach(function (base) {
    formsOf(base).forEach(function (form) {
      if (!formToBase.has(form)) formToBase.set(form, base);
    });
  });

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /**
   * 将文本中的六级词汇包裹为高亮 span，并返回出现过的词与释义。
   * @param {string} text
   * @param {Array<{word:string, zh:string}>} extraWords 大模型额外报告的词汇
   */
  function analyze(text, extraWords) {
    const source = String(text || '');
    const extras = new Map();
    (extraWords || []).forEach(function (item) {
      if (item && item.word) extras.set(String(item.word).toLowerCase(), item.zh || '六级词汇');
    });

    const tokenRe = /[A-Za-z][A-Za-z'-]*/g;
    let html = '';
    let last = 0;
    let match;
    const used = [];
    const seen = new Set();

    while ((match = tokenRe.exec(source)) !== null) {
      html += escapeHtml(source.slice(last, match.index));
      const raw = match[0];
      const lower = raw.toLowerCase();
      let base = formToBase.get(lower);
      let zh = '';

      if (base) {
        zh = extras.get(base) || WORDS[base] || '六级词汇';
      } else if (extras.has(lower)) {
        base = lower;
        zh = extras.get(lower);
      }

      if (base) {
        html += '<span class="word" data-zh="' + escapeHtml(zh) + '" tabindex="0">' + escapeHtml(raw) + '</span>';
        if (!seen.has(base)) {
          seen.add(base);
          used.push({ word: base, zh: zh });
        }
      } else {
        html += escapeHtml(raw);
      }
      last = tokenRe.lastIndex;
    }
    html += escapeHtml(source.slice(last));

    return { html: html, words: used };
  }

  window.CET6 = {
    words: WORDS,
    analyze: analyze,
    escapeHtml: escapeHtml
  };
})();
