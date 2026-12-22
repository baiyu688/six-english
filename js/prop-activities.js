/* 屋内互动：床/浴缸/冰箱/台面/餐桌/电视/书架/沙发/洗衣机/绿植浇水/衣柜入口
 * 由 app.js 在俯视角交互时调用 window.PropActivities.handle(propId)。
 */
(function () {
  function activeWords() {
    const pack = window.DormLanguage && window.DormLanguage.active
      ? window.DormLanguage.active()
      : null;
    return (pack && pack.words) || (window.CET6 && window.CET6.words) || {};
  }

  const ACTIVITIES = {    bed: {
      title: '床铺 · 休息',
      sub: '床垫有点软，先躺下歇一会儿？',
      kind: 'choice',
      vocab: ['nap', 'drowsy', 'refresh'],
      options: [
        { label: '小睡 20 分钟', sleep: 'nap' },
        { label: '睡到第二天', sleep: 'night' }
      ]
    },
    bathtub: {
      title: '浴缸 · 泡澡',
      sub: '热水正好，泡个澡放松一下？',
      kind: 'choice',
      vocab: ['unwind', 'steam', 'soak'],
      options: [
        { label: '泡 15 分钟', result: '浑身轻松，练口语的紧张感都随着蒸汽蒸发了。' },
        { label: '泡半小时', result: '泡到指尖都发皱了——不过明天要背的词好像记牢了。' }
      ]
    },
    fridge: {
      title: '冰箱 · 早餐',
      sub: '冰箱里还剩这些，挑两样做早餐：',
      kind: 'fridge',
      stock: ['milk', 'egg', 'bread', 'yogurt', 'tomato', 'cheese', 'ham'],
      vocab: ['nutritious', 'ingredient', 'protein'],
      items: ['牛奶 milk', '鸡蛋 eggs', '意大利面 pasta', '酸奶 yogurt'],
      valid: [['牛奶', '鸡蛋'], ['牛奶', '酸奶'], ['鸡蛋', '牛奶'], ['酸奶', '牛奶']],
      goodText: '一份 nutritious 的早餐做好了，蛋白质管够！',
      badText: '这个组合有点黑暗料理……换两样试试？'
    },
    counter: {
      title: '厨房台面 · 洗碗',
      sub: '水槽里泡着一只杯子，搓几下就干净了。',
      kind: 'clicks',
      vocab: ['chore', 'utensil', 'rinse'],
      clicks: 3,
      labels: ['搓一下…', '再搓一下…', '冲干净！'],
      doneText: '杯子锃亮。做家务用的都是实用词，顺手记住了。'
    },
    'kitchen-table': {
      title: '厨房 · 做饭',
      sub: '用物品栏里的食材，做点吃的吧。',
      kind: 'cook'
    },
    dining: {
      title: '餐桌 · 晚饭',
      sub: '今晚吃什么好？',
      kind: 'choice',
      vocab: ['delivery', 'nutritious', 'dining'],
      /* 点外卖跟读：目标台词 + 提示，识别后按词比对比分 */
      order: {
        target: "Hi, I'd like to order one large pizza and a Coke, please.",
        hint: '对着麦克风把整句点单读出来，看看 Emma 能不能听懂。'
      },
      options: [
        { label: '点外卖', order: true, result: '外卖 30 分钟送达——等餐的时间把 delivery 和 order 都练了一遍。' },
        { label: '自己做', hint: '请去冰箱拿食材做吃的' }
      ]
    },
    tv: {
      title: '电视 · 英语频道',
      sub: '随机抽取三段校园新闻，回答 3 个问题。',
      kind: 'quiz',
      vocab: ['broadcast', 'headline', 'current'],
      questions: [
        {
          news: 'Students living on campus will soon have a completely new laundry room. The university announced that the old machines in Building Three will be replaced with forty energy-saving washers and dryers. The project is expected to be finished next month, and all services will remain free for the first two weeks. University staff say the new room will open from seven in the morning until eleven at night.',
          q: 'When will the new laundry room open?',
          options: ['This week', 'Next month', 'Next semester', 'At the end of the year'],
          answer: 1
        },
        {
          news: 'Starting from this Monday, the university canteen will serve breakfast until ten in the morning, one hour later than before. The change was introduced after a survey showed that many students skip breakfast because of early classes. The canteen will also add two extra breakfast sets, including fresh fruit and yogurt. Staff say the new opening hours will last at least until the end of this semester.',
          q: 'Until when is breakfast served now?',
          options: ['Until 8:00', 'Until 9:00', 'Until 10:00', 'Until 11:00'],
          answer: 2
        },
        {
          news: 'The student union is inviting all students to a language exchange evening this Friday. The event will begin at six in the evening in the library hall and last for about two hours. Students from more than ten countries have signed up to share their culture and language. Organizers say no registration is needed, and everyone who takes part will receive a small gift. Last week a similar event attracted more than two hundred students.',
          q: 'When is the language exchange?',
          options: ['Friday evening', 'Friday noon', 'Saturday evening', 'Sunday afternoon'],
          answer: 0
        },
        {
          news: 'The university library will extend its opening hours during the exam weeks. From next Monday, the main reading rooms will stay open until two in the morning, and the coffee corner will operate around the clock. Library staff say the change comes after hundreds of students asked for more study space. Students will need their campus cards to enter after midnight, and group rooms must be booked two days in advance.',
          q: 'How long will the main reading rooms stay open during exam weeks?',
          options: ['Until midnight', 'Until one in the morning', 'Until two in the morning', 'All day and night'],
          answer: 2
        },
        {
          news: 'More than sixty companies will take part in the campus job fair next Thursday. The event will be held in the gymnasium from nine in the morning to four in the afternoon. Most positions are open to students from all majors, and some companies offer summer internships as well. Students are advised to bring twenty copies of their resumes and to dress formally. A free training session on interview skills will be given on Wednesday evening.',
          q: 'How many copies of resumes are students advised to bring?',
          options: ['Ten', 'Fifteen', 'Twenty', 'Thirty'],
          answer: 2
        },
        {
          news: 'A new sports center will open on campus at the beginning of next semester. It will include a swimming pool, four badminton courts and a fitness room. Students can use the facilities for free during the first month, after which a small fee will be charged for the pool. The center will open from six in the morning until ten at night. Online booking will be available one week before the opening.',
          q: 'When can students book the sports center online?',
          options: ['One week before the opening', 'On the opening day', 'One month after the opening', 'At the end of the semester'],
          answer: 0
        },
        {
          news: 'The university is looking for volunteers for a weekend program at the city library. Volunteers will help children read English picture books and organize small games. The program runs every Saturday afternoon for eight weeks. No teaching experience is required, but volunteers must attend a short training session on Friday. Each volunteer will receive a certificate and a free lunch. Applications close at the end of this week.',
          q: 'What will each volunteer receive?',
          options: ['A certificate and a free lunch', 'Some pocket money', 'A free ticket', 'A new book'],
          answer: 0
        },
        {
          news: 'The campus Wi-Fi system will be upgraded during the winter break. The new system is said to be three times faster and will cover every dormitory building. Technicians will work mainly at night to avoid disturbing students. During the upgrade, the network may be unavailable for about two hours each night. Students are advised to download necessary materials in advance. The university expects the project to be completed by the end of January.',
          q: 'When may the network be unavailable during the upgrade?',
          options: ['For about two hours each night', 'For the whole afternoon', 'For a whole week', 'For the entire winter break'],
          answer: 0
        },
        {
          news: 'A campus recycling campaign will start this month. Students are encouraged to bring old books, clothes and electronic devices to collection points in each dormitory. The collected items will be sorted and either reused or sold, and the money will be donated to a local hospital. Volunteers will be on duty every evening from seven to nine. The campaign will last for four weeks, and the dormitory that collects the most items will win a free trip.',
          q: 'Where will the money from the collected items go?',
          options: ['To a local hospital', 'To the university library', 'To a sports club', 'To a student travel fund'],
          answer: 0
        }
      ]
    },
    bookshelf: {
      title: '书架 · 复习',
      sub: '抽三张词卡，看看还记得多少。',
      kind: 'wordcards',
      vocab: []
    },
    sofa: {
      title: '沙发 · 选词填空',
      sub: '六级选词填空：读一段短文，从备选词中选出合适的词补全 5 个空。',
      kind: 'cloze',
      vocab: [],
      passages: [
        {
          passage: 'Time management is one of the most important skills for college students. Many freshmen soon discover that freedom without a plan leads to {{1}}. They stay up late, miss deadlines, and finally feel {{2}} about their studies. Experts suggest that students should set clear goals and treat study as their top {{3}}. It is also helpful to break a big task into small steps, because doing everything at once often produces poor {{4}}. Moreover, students should learn to say no to unnecessary activities; being {{5}} to refuse is not rude but wise. With good habits, they can enjoy both learning and life.',
          bank: ['confusion', 'anxious', 'priority', 'results', 'willing', 'absolute', 'reluctant', 'benefit', 'consequence', 'gradual'],
          answers: ['confusion', 'anxious', 'priority', 'results', 'willing'],
          vocab: ['confusion', 'anxious', 'priority', 'consequence', 'gradual']
        },
        {
          passage: 'Environmental protection is no longer a distant topic; it has become an {{1}} part of our daily life. On campus, students can take simple actions to reduce waste. For example, using a reusable water bottle is a small but {{2}} step. Many students are {{3}} to change their old habits at first, but they soon find the change easy. Universities should also take {{4}} measures, such as placing more recycling bins. The {{5}} of these efforts will be seen in the cleaner and greener campus we share.',
          bank: ['essential', 'meaningful', 'reluctant', 'practical', 'benefits', 'harmful', 'instant', 'evidence', 'capable', 'decline'],
          answers: ['essential', 'meaningful', 'reluctant', 'practical', 'benefits'],
          vocab: ['essential', 'meaningful', 'reluctant', 'practical', 'benefits']
        },
        {
          passage: 'Reading widely is often recommended to college students, yet many of them are {{1}} to spend time on books outside their major. They argue that professional courses are more {{2}} to their future careers. However, reading broadens the mind and improves the ability to think {{3}}. A good book can also offer comfort when a student feels {{4}} about exams. Therefore, it is wise to keep a balanced reading list as part of a {{5}} study plan.',
          bank: ['reluctant', 'relevant', 'critically', 'anxious', 'balanced', 'evidence', 'roughly', 'curious', 'beneficial', 'instantly'],
          answers: ['reluctant', 'relevant', 'critically', 'anxious', 'balanced'],
          vocab: ['reluctant', 'relevant', 'anxious', 'beneficial', 'curious']
        }
      ]
    },
    washer: {
      title: '洗衣机 · 洗衣服',
      sub: '把脏衣服放进去，转一会儿就好。',
      kind: 'countdown',
      vocab: ['laundry', 'spin', 'detergent'],
      seconds: 5,
      doneText: '衣服洗好了！记得挂起来。',
      after: 'wardrobe'
    }
  };

  /* 电视听力：随机抽题 + 已做记录（localStorage） */
  const TV_DONE_KEY = 'cet6-tv-done';

  function loadTvDone() {
    try {
      const raw = localStorage.getItem(TV_DONE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.filter(function (i) { return typeof i === 'number'; }) : [];
    } catch (e) {
      return [];
    }
  }

  let tvDone = loadTvDone();

  function saveTvDone() {
    try { localStorage.setItem(TV_DONE_KEY, JSON.stringify(tvDone)); } catch (e) {}
  }

  function markTvDone(index, total) {
    if (tvDone.indexOf(index) === -1) tvDone.push(index);
    if (total && tvDone.length >= total) tvDone = [];
    saveTvDone();
  }

  function pickTvQuestions(questions, count) {
    const pool = questions.map(function (_, i) { return i; });
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = pool[i];
      pool[i] = pool[j];
      pool[j] = t;
    }
    return pool.slice(0, Math.min(count, pool.length));
  }

  function swapTvQuestion(questions) {
    if (!state.group) return false;
    const current = state.group[state.qIndex];
    const other = state.group.filter(function (_, i) { return i !== state.qIndex; });
    let candidates = [];
    for (let i = 0; i < questions.length; i++) {
      if (other.indexOf(i) === -1 && i !== current && tvDone.indexOf(i) === -1) candidates.push(i);
    }
    if (!candidates.length) {
      for (let i = 0; i < questions.length; i++) {
        if (other.indexOf(i) === -1 && i !== current) candidates.push(i);
      }
    }
    if (!candidates.length) return false;
    state.group[state.qIndex] = candidates[Math.floor(Math.random() * candidates.length)];
    state.pickedThis = false;
    return true;
  }

  function activePack() {
    return window.DormLanguage && window.DormLanguage.active
      ? window.DormLanguage.active()
      : null;
  }

  function activeActivities() {
    const pack = activePack();
    return (pack && pack.activities) || {};
  }

  function activeUi() {
    const pack = activePack();
    return (pack && pack.ui) || {};
  }

  /* 语言包可按互动 id 覆盖文案；未覆盖时使用英语默认互动 */
  function activityFor(id) {
    const base = ACTIVITIES[id];
    if (!base) return null;
    const override = activeActivities()[id];
    return override ? Object.assign({}, base, override) : base;
  }

  const els = {};
  let ctx = null;
  let currentId = null;
  let current = null;
  let state = {};
  let timer = 0;
  let hasKettle = false;
  let orderRec = null;
  let orderTimer = 0;

  function $(id) { return document.getElementById(id); }

  function ensureEls() {
    if (els.modal) return;
    els.modal = $('propActivityModal');
    els.title = $('propActTitle');
    els.sub = $('propActSub');
    els.body = $('propActBody');
    els.done = $('propActDone');
    els.close = $('closePropAct');
  }

  function collect(words) {
    const list = (words || []).filter(function (w) {
      return w && activeWords()[w];
    });
    if (!list.length) return;
    if (window.DormTalk && window.DormTalk.collect) window.DormTalk.collect(list);
    else if (ctx && ctx.collectWords) ctx.collectWords(list);
  }

  function speak(text) {
    if (window.DormTalk && window.DormTalk.speak) {
      window.DormTalk.speak(String(text), true);
      return;
    }
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(String(text));
      const pack = activePack();
      const speech = (pack && pack.speech) || {};
      utter.lang = speech.tts || 'en-US';
      utter.rate = 0.95;
      const voices = window.speechSynthesis.getVoices();
      const voiceRe = speech.voice || /^en[-_]US/i;
      const fallbackRe = speech.fallbackVoice || /^en/i;
      const voice = voices.find(function (v) { return voiceRe.test(v.lang); })
        || voices.find(function (v) { return fallbackRe.test(v.lang); });
      if (voice) utter.voice = voice;
      window.speechSynthesis.speak(utter);
    } catch (err) { /* noop */ }
  }

  /* 朗读并在播报结束时回调；ok=false 表示无法播放/超时，调用方可降级显示文字 */
  function speakWithEnd(text, onDone) {
    if (!('speechSynthesis' in window)) {
      if (onDone) onDone(false);
      return;
    }
    let finished = false;
    let timerId = 0;
    const finish = function (ok) {
      if (finished) return;
      finished = true;
      if (timerId) clearTimeout(timerId);
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      if (onDone) onDone(ok);
    };
    try {
      window.speechSynthesis.cancel();
      const clean = String(text).replace(/\s+/g, ' ').trim();
      const utter = new SpeechSynthesisUtterance(clean);
      const pack = activePack();
      const speech = (pack && pack.speech) || {};
      utter.lang = speech.tts || 'en-US';
      utter.rate = 0.9;
      const voices = window.speechSynthesis.getVoices();
      const voiceRe = speech.voice || /^en[-_]US/i;
      const fallbackRe = speech.fallbackVoice || /^en/i;
      const voice = voices.find(function (v) { return voiceRe.test(v.lang); })
        || voices.find(function (v) { return fallbackRe.test(v.lang); });
      if (voice) utter.voice = voice;
      utter.onend = function () { finish(true); };
      utter.onerror = function () { finish(false); };
      const words = clean.split(/\s+/).filter(Boolean).length;
      timerId = setTimeout(function () { finish(false); }, Math.max(8000, words * 800 + 5000));
      window.speechSynthesis.speak(utter);
    } catch (err) {
      if (onDone) onDone(false);
    }
  }

  /* ---------- 打开 / 关闭 ---------- */
  function openActivity(id) {
    ensureEls();
    stopOrderVoice();
    if (id === 'plant') {
      currentId = id;
      current = { title: '绿植 · 浇水', sub: '', kind: 'plant', vocab: [] };
      state = { done: false };
      clearInterval(timer);
      els.title.textContent = '绿植 · 浇水';
      els.sub.textContent = '清清的水流进土里，叶子慢慢舒展开。';
      els.body.innerHTML = '';
      els.done.hidden = false;
      els.done.textContent = '完成';
      els.modal.hidden = false;
      if (ctx && ctx.game) ctx.game.setPaused(true);
      renderPlant();
      return;
    }
    const act = activityFor(id);
    if (!act || !els.modal) return;
    currentId = id;
    current = act;
    state = { done: false };
    clearInterval(timer);

    els.title.textContent = act.title;
    els.sub.textContent = act.sub;
    els.body.innerHTML = '';
    els.done.hidden = false;
    els.done.textContent = '完成';
    els.modal.hidden = false;
    if (ctx && ctx.game) ctx.game.setPaused(true);

    if (act.kind === 'unsupported') {
      els.body.innerHTML = '<p class="activity-note">' +
        (act.unsupportedText || activeUi().unsupportedActivity || '当前语言暂未开放这个互动。') + '</p>';
      return;
    }
    // 做好的菜：端到餐桌后在这里放下，再选自吃还是等 Emma 一起
    if (id === 'dining' && window.DormTalk && window.DormTalk.getDish) {
      const dish = window.DormTalk.getDish();
      if (dish && dish.id && (dish.stage === 'carried' || dish.stage === 'dining')) {
        if (dish.stage === 'carried' && window.DormTalk.setDish) {
          window.DormTalk.setDish('dining', dish.id);
          if (ctx && ctx.toast) ctx.toast('把「' + dish.meta.name + '」放到了餐桌上');
        }
        renderDishChoice(act, dish);
        return;
      }
    }
    // 外卖已送达：餐桌改为「自己吃 / 和室友一起吃」
    if (id === 'dining' && window.DormTalk && window.DormTalk.deliveryReady && window.DormTalk.deliveryReady()) {
      try { renderDiningArrived(act); }
      catch (err) { els.body.innerHTML = '<p class="activity-note bad">这个互动出了点问题，稍后再试。</p>'; }
      return;
    }
    // 渲染异常时自动收起弹框并恢复游戏，避免「点不动」卡死
    try {
      if (act.kind === 'choice') renderChoice(act);
      else if (act.kind === 'pick2') renderPick2(act);
      else if (act.kind === 'fridge') renderFridge(act);
      else if (act.kind === 'cook') renderCook(act);
      else if (act.kind === 'clicks') renderClicks(act);
      else if (act.kind === 'quiz') renderQuiz(act, act.questions);
      else if (act.kind === 'cloze') renderCloze(act, act.passages);
      else if (act.kind === 'wordcards') renderWordCards(act);
      else if (act.kind === 'fill') renderFill(act);
      else if (act.kind === 'countdown') renderCountdown(act);
    } catch (err) {
      els.body.innerHTML = '<p class="activity-note bad">这个互动出了点问题，稍后再试。</p>';
      els.modal.hidden = true;
      if (ctx && ctx.game) ctx.game.setPaused(false);
    }
  }

  function closeActivity() {
    ensureEls();
    if (!els.modal || els.modal.hidden) return;
    els.modal.hidden = true;
    els.modal.classList.remove('cook-full');
    clearInterval(timer);
    stopOrderVoice();
    if (els.body) els.body.classList.remove('activity-body-speak');
    if (els.body) els.body.classList.remove('activity-body-order');
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    currentId = null;
    current = null;
    if (ctx && ctx.game) ctx.game.setPaused(false);
  }

  function showResult(text, good, vocab) {
    const note = document.createElement('p');
    note.className = 'activity-note ' + (good === false ? 'bad' : 'good');
    note.textContent = text;
    els.body.appendChild(note);
    if (good !== false) {
      state.done = true;
      collect(vocab || (current && current.vocab));
    }
  }

  /* ---------- 餐桌点外卖：跟读 + 识别匹配度（不改动其他互动） ---------- */
  const ORDER_DEFAULT = {
    target: "Hi, I'd like to order one large pizza and a Coke, please.",
    hint: '对着麦克风把整句点单读出来，看看 Emma 能不能听懂。'
  };

  /* 手机点外卖：几家店 + 各自的要买的东西（通话里逐句跟读） */
  const ORDER_SHOPS = [
    {
      name: 'Pizza Palace', cuisine: 'Italian · Pizza', rating: '4.8',
      items: [
        { en: "Hi, I'd like to order one large pizza, please.", zh: '你好，我想点一个大披萨。' },
        { en: 'And a Coke with no ice, please.', zh: '再来一杯不加冰的可乐。' }
      ]
    },
    {
      name: 'Green Bowl', cuisine: 'Salad · Pasta', rating: '4.7',
      items: [
        { en: "Hi, I'd like a chicken salad and a pasta, please.", zh: '你好，我想要一份鸡肉沙拉和一份意面。' },
        { en: 'Could I have an orange juice too?', zh: '再要一杯橙汁可以吗？' }
      ]
    },
    {
      name: 'Noodle House', cuisine: 'Chinese · Noodles', rating: '4.9',
      items: [
        { en: "I'd like one beef noodle soup, please.", zh: '我想要一碗牛肉面。' },
        { en: 'And one green tea, thanks.', zh: '再加一杯绿茶，谢谢。' }
      ]
    }
  ];

  function orderConfig(act) {
    const conf = (act && act.order) || {};
    return {
      target: String(conf.target || ORDER_DEFAULT.target),
      hint: String(conf.hint || ORDER_DEFAULT.hint)
    };
  }

  /* 拉丁语按空格切词，中日韩按字切分，便于逐词比对 */
  function orderTokens(text, cjk) {
    const clean = String(text || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}'\u2019 ]+/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return [];
    if (cjk) return clean.replace(/ /g, '').split('');
    return clean.split(' ');
  }

  /* 最长公共子序列：返回目标句里被说对的下标 */
  function orderMatch(target, said) {
    const n = target.length;
    const m = said.length;
    if (!n || !m) return [];
    const dp = [];
    for (let i = 0; i <= n; i += 1) dp.push(new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i -= 1) {
      for (let j = m - 1; j >= 0; j -= 1) {
        dp[i][j] = target[i] === said[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const hit = [];
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (target[i] === said[j]) { hit.push(i); i += 1; j += 1; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) i += 1;
      else j += 1;
    }
    return hit;
  }

  function orderGrade(score) {
    if (score >= 90) return { stars: '★★★', affinity: 5, label: 'Emma 一下就听懂了' };
    if (score >= 70) return { stars: '★★☆', affinity: 3, label: '能听懂，再清楚一点更好' };
    if (score >= 40) return { stars: '★☆☆', affinity: 1, label: '有点含糊，Emma 让你再说一遍' };
    return { stars: '☆☆☆', affinity: 1, label: '这次没太听懂，跟着示范再读一次' };
  }

  function stopOrderVoice() {
    if (orderTimer) { clearTimeout(orderTimer); orderTimer = 0; }
    if (!orderRec) return;
    const rec = orderRec;
    orderRec = null;
    try {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      rec.stop();
    } catch (err) { /* noop */ }
  }

  /* 独立识别实例：不碰聊天输入框的那套逻辑 */
  function listenOrder(opts) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { if (opts.onUnsupported) opts.onUnsupported('unsupported'); return; }
    stopOrderVoice();
    let rec = null;
    try { rec = new SR(); } catch (err) { rec = null; }
    if (!rec) { if (opts.onUnsupported) opts.onUnsupported('unsupported'); return; }
    orderRec = rec;
    rec.lang = opts.lang || 'en-US';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    let finalText = '';
    let closed = false;
    let errorCode = '';

    function close(fn, arg) {
      if (closed) return;
      closed = true;
      if (orderTimer) { clearTimeout(orderTimer); orderTimer = 0; }
      if (orderRec === rec) orderRec = null;
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.stop();
      } catch (err) { /* noop */ }
      if (fn) fn(arg);
    }

    rec.onresult = function (event) {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const alt = event.results[i][0];
        const text = (alt && alt.transcript) || '';
        if (event.results[i].isFinal) finalText += text;
        else interim += text;
      }
      if (opts.onInterim) opts.onInterim((finalText + interim).trim());
    };

    rec.onerror = function (event) {
      errorCode = (event && event.error) || 'error';
      if (errorCode === 'aborted') return;
      try { rec.stop(); } catch (err) { /* noop */ }
    };

    rec.onend = function () {
      const text = finalText.trim();
      if (text) { close(opts.onDone, text); return; }
      if (errorCode === 'not-allowed' || errorCode === 'service-not-allowed') {
        close(opts.onUnsupported, 'denied');
        return;
      }
      close(opts.onEmpty, errorCode || 'empty');
    };

    try { rec.start(); } catch (err) { close(opts.onUnsupported, 'unsupported'); return; }
    orderTimer = setTimeout(function () {
      try { rec.stop(); } catch (err) { /* noop */ }
    }, 15000);
  }

  function renderOrderSpeak(act, opt) {
    const conf = orderConfig(act);
    const pack = activePack() || {};
    const speech = pack.speech || {};
    const asrLang = speech.asr || 'en-US';
    const cjk = /^(zh|ja|yue|ko)/i.test(asrLang);
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

    stopOrderVoice();
    els.body.innerHTML = '';
    els.body.classList.add('activity-body-speak');
    state.orderDone = false;
    state.orderAwarded = false;

    const tag = document.createElement('p');
    tag.className = 'activity-news-label';
    tag.textContent = '点单台词 · ' + (speech.tts || asrLang);
    els.body.appendChild(tag);

    const targetEl = document.createElement('p');
    targetEl.className = 'activity-speak-target';
    targetEl.textContent = conf.target;
    els.body.appendChild(targetEl);

    const hint = document.createElement('p');
    hint.className = 'activity-note';
    hint.textContent = conf.hint;
    els.body.appendChild(hint);

    const heardTag = document.createElement('p');
    heardTag.className = 'activity-news-label';
    heardTag.textContent = '你说的';
    els.body.appendChild(heardTag);

    const heard = document.createElement('p');
    heard.className = 'activity-speak-heard empty';
    heard.textContent = '还没开始录音。';
    els.body.appendChild(heard);

    const status = document.createElement('p');
    status.className = 'activity-note';
    status.textContent = SR
      ? '点「开始跟读」，读完自动判断能不能听懂。'
      : '当前浏览器不支持语音识别，可以用下面的打字输入。';
    els.body.appendChild(status);

    const result = document.createElement('div');
    result.className = 'activity-speak-result';
    els.body.appendChild(result);

    /* 结算文案单独放在结果区之外，重说时不会被清掉 */
    const reward = document.createElement('div');
    reward.className = 'activity-speak-result';
    els.body.appendChild(reward);

    const actions = document.createElement('div');
    actions.className = 'activity-actions';

    const mic = document.createElement('button');
    mic.type = 'button';
    mic.className = 'activity-btn primary';
    mic.textContent = '🎤 开始跟读';
    mic.disabled = !SR;
    actions.appendChild(mic);

    const demo = document.createElement('button');
    demo.type = 'button';
    demo.className = 'activity-btn';
    demo.textContent = '🔊 听示范';
    demo.addEventListener('click', function () {
      if (orderRec) {
        stopOrderVoice();
        resetMic('🎤 再读一次');
      }
      speak(conf.target);
    });
    actions.appendChild(demo);

    const typeBtn = document.createElement('button');
    typeBtn.type = 'button';
    typeBtn.className = 'activity-btn';
    typeBtn.textContent = '⌨️ 打字输入';
    actions.appendChild(typeBtn);

    els.body.appendChild(actions);

    const input = document.createElement('textarea');
    input.className = 'activity-speak-input';
    input.rows = 2;
    input.placeholder = '把你要说的点单写成文字，同样会给出匹配度…';
    input.hidden = !!SR;
    els.body.appendChild(input);

    const inputRow = document.createElement('div');
    inputRow.className = 'activity-actions';
    inputRow.hidden = !!SR;
    const submit = document.createElement('button');
    submit.type = 'button';
    submit.className = 'activity-btn';
    submit.textContent = '提交这句';
    inputRow.appendChild(submit);
    els.body.appendChild(inputRow);

    function paint(text) {
      heard.textContent = text || '（正在听…）';
      heard.classList.toggle('empty', !text);
    }

    function resetMic(label) {
      mic.classList.remove('recording');
      mic.textContent = label || '🎤 再说一次';
      mic.disabled = false;
    }

    function showScore(said) {
      const targetToks = orderTokens(conf.target, cjk);
      const saidToks = orderTokens(said, cjk);
      const hit = orderMatch(targetToks, saidToks);
      const score = targetToks.length
        ? Math.round(hit.length / targetToks.length * 100)
        : 0;
      const grade = orderGrade(score);
      const missed = targetToks.filter(function (_, i) { return hit.indexOf(i) === -1; });

      result.innerHTML = '';
      const head = document.createElement('p');
      head.className = 'activity-speak-score';
      head.textContent = grade.stars + ' 识别匹配度 ' + score + ' / 100 · ' + grade.label;
      result.appendChild(head);

      const miss = document.createElement('p');
      miss.className = 'activity-note ' + (missed.length ? 'bad' : 'good');
      miss.textContent = missed.length
        ? '这几个没听清：' + missed.join(cjk ? '' : ' ')
        : '整句都听清楚了。';
      result.appendChild(miss);

      if (!state.orderDone) {
        state.orderDone = true;
        state.done = true;
        collect(act.vocab);
        if (opt && opt.result) {
          const note = document.createElement('p');
          note.className = 'activity-note good';
          note.textContent = opt.result;
          reward.appendChild(note);
        }
        if (!state.orderAwarded && window.DormTalk && window.DormTalk.addAffinity) {
          state.orderAwarded = true;
          window.DormTalk.addAffinity(grade.affinity);
        }
      }
      els.body.scrollTop = els.body.scrollHeight;
    }

    mic.addEventListener('click', function () {
      if (!SR) return;
      if (orderRec) {
        stopOrderVoice();
        resetMic('🎤 继续跟读');
        status.textContent = '已停止录音。';
        return;
      }
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      paint('');
      status.textContent = '正在听…把整句点单读出来。';
      mic.textContent = '\u23f9 停止';
      mic.classList.add('recording');
      listenOrder({
        lang: asrLang,
        onInterim: paint,
        onDone: function (text) {
          resetMic('🎤 再说一次');
          paint(text);
          status.textContent = '识别完成，下面是判分。';
          showScore(text);
        },
        onEmpty: function (code) {
          resetMic('🎤 重新跟读');
          status.textContent = code === 'no-speech'
            ? '没听到声音，靠近麦克风再试一次。'
            : '这次没录到有效内容，再试一次。';
        },
        onUnsupported: function (reason) {
          resetMic('🎤 语音不可用');
          mic.disabled = true;
          input.hidden = false;
          inputRow.hidden = false;
          status.textContent = reason === 'denied'
            ? '麦克风权限被拒绝了，可以改用打字输入。'
            : '当前环境用不了语音识别（Firefox 或缺少识别服务的网络常见），改用打字输入吧。';
        }
      });
    });

    submit.addEventListener('click', function () {
      const text = input.value.trim();
      if (!text) { status.textContent = '先写一句再提交。'; return; }
      paint(text);
      status.textContent = '已按文字判分。';
      showScore(text);
    });

    typeBtn.addEventListener('click', function () {
      input.hidden = false;
      inputRow.hidden = false;
      input.focus();
    });
  }

  /* ---------- 手机点外卖：店铺列表 → 店铺详情 → 通话逐句跟读 ---------- */
  function renderPhoneOrder(act, opt) {
    stopOrderVoice();
    els.body.innerHTML = '';
    els.body.classList.add('activity-body-order');

    const pack = activePack() || {};
    const speech = pack.speech || {};
    const asrLang = speech.asr || 'en-US';
    const cjk = /^(zh|ja|yue|ko)/i.test(asrLang);
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

    const phone = document.createElement('div');
    phone.className = 'order-phone';
    els.body.appendChild(phone);
    const screen = document.createElement('div');
    screen.className = 'order-screen';
    phone.appendChild(screen);

    let step = 'shops';
    let shop = null;
    let itemIndex = 0;
    let itemDone = [];
    let statusEl = null;
    let callSeconds = 0;
    let callTimerId = null;
    let monitorEl = null;

    function fmtDur(sec) {
      const m = String(Math.floor(sec / 60)).padStart(2, '0');
      const s = String(sec % 60).padStart(2, '0');
      return m + ':' + s;
    }

    function startCallTimer() {
      stopCallTimer();
      callSeconds = 0;
      callTimerId = setInterval(function () {
        callSeconds += 1;
        const el = document.getElementById('orderCallTimer');
        if (el) el.textContent = fmtDur(callSeconds);
      }, 1000);
    }

    function stopCallTimer() {
      if (callTimerId) {
        clearInterval(callTimerId);
        callTimerId = null;
      }
    }

    function statusBar() {
      const bar = document.createElement('div');
      bar.className = 'order-statusbar';
      const now = new Date();
      const time = document.createElement('span');
      time.className = 'order-statusbar-time';
      time.textContent = String(now.getHours()).padStart(2, '0') + ':' +
        String(now.getMinutes()).padStart(2, '0');
      const ico = document.createElement('span');
      ico.className = 'order-statusbar-ico';
      ico.textContent = '📶 🔋';
      bar.appendChild(time);
      bar.appendChild(ico);
      return bar;
    }

    function chip(text, cls, onClick) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'order-chip ' + (cls || '');
      b.textContent = text;
      if (onClick) b.addEventListener('click', onClick);
      return b;
    }

    function header(title, back) {
      const h = document.createElement('div');
      h.className = 'order-bar';
      if (back) h.appendChild(chip('←', 'order-back', back));
      const t = document.createElement('strong');
      t.className = 'order-bar-title';
      t.textContent = title;
      h.appendChild(t);
      screen.appendChild(h);
    }

    function renderShops() {
      header('🍔 外卖 App');
      const lead = document.createElement('p');
      lead.className = 'order-lead';
      lead.textContent = '附近有这几家店，点一家看看，然后打电话点单。';
      screen.appendChild(lead);
      ORDER_SHOPS.forEach(function (s) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'order-shop';
        const main = document.createElement('span');
        main.className = 'order-shop-name';
        main.textContent = s.name;
        const meta = document.createElement('span');
        meta.className = 'order-shop-meta';
        meta.textContent = s.cuisine + ' · ⭐ ' + s.rating;
        const go = document.createElement('span');
        go.className = 'order-shop-go';
        go.textContent = '›';
        card.appendChild(main);
        card.appendChild(meta);
        card.appendChild(go);
        card.addEventListener('click', function () { shop = s; step = 'shop'; render(); });
        screen.appendChild(card);
      });
    }

    function renderShop() {
      header(shop.name, function () { shop = null; step = 'shops'; render(); });
      const meta = document.createElement('p');
      meta.className = 'order-shop-meta';
      meta.textContent = shop.cuisine + ' · ⭐ ' + shop.rating;
      screen.appendChild(meta);
      const menu = document.createElement('div');
      menu.className = 'order-menu';
      shop.items.forEach(function (it) {
        const row = document.createElement('div');
        row.className = 'order-menu-item';
        const en = document.createElement('span');
        en.textContent = it.en;
        const zh = document.createElement('em');
        zh.textContent = it.zh;
        row.appendChild(en);
        row.appendChild(zh);
        menu.appendChild(row);
      });
      screen.appendChild(menu);
      const call = document.createElement('button');
      call.type = 'button';
      call.className = 'order-call-btn';
      call.textContent = '📞 电话订购';
      call.addEventListener('click', function () {
        step = 'call';
        itemIndex = 0;
        itemDone = shop.items.map(function () { return false; });
        startCallTimer();
        render();
      });
      screen.appendChild(call);
    }

    function repeatItem(item) {
      if (!SR || !statusEl) return;
      if (orderRec) { stopOrderVoice(); if (monitorEl) monitorEl.dataset.state = 'idle'; statusEl.textContent = '已停止录音。'; return; }
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (monitorEl) monitorEl.dataset.state = 'listening';
      statusEl.textContent = '正在听…请跟读整句。';
      listenOrder({
        lang: asrLang,
        onInterim: function (t) {
          if (monitorEl) monitorEl.dataset.state = t ? 'sound' : 'quiet';
          statusEl.textContent = t ? ('听到：' + t) : '正在听…';
        },
        onDone: function (text) {
          const targetToks = orderTokens(item.en, cjk);
          const saidToks = orderTokens(text, cjk);
          const hit = orderMatch(targetToks, saidToks);
          const score = targetToks.length ? Math.round(hit.length / targetToks.length * 100) : 0;
          const grade = orderGrade(score);
          if (monitorEl) monitorEl.dataset.state = 'idle';
          if (score >= 60) {
            statusEl.textContent = grade.stars + ' 匹配 ' + score + ' / 100 · ' + grade.label;
            markDone();
          } else {
            statusEl.textContent = grade.stars + ' 匹配 ' + score + ' / 100 · 再读一次，或点「读完了继续」。';
          }
        },
        onEmpty: function () { if (monitorEl) monitorEl.dataset.state = 'idle'; statusEl.textContent = '没听清，再读一次。'; },
        onUnsupported: function () { if (monitorEl) monitorEl.dataset.state = 'idle'; statusEl.textContent = '语音不可用，点「读完了继续」。'; }
      });
    }

    function markDone() {
      stopOrderVoice();
      if (itemDone[itemIndex]) { render(); return; }
      itemDone[itemIndex] = true;
      if (itemIndex + 1 < shop.items.length) itemIndex += 1;
      render();
    }

    function finishOrder() {
      stopOrderVoice();
      stopCallTimer();
      if (window.DormTalk && window.DormTalk.addAffinity) window.DormTalk.addAffinity(3);
      // 下单后开始配送倒计时（头像旁的时钟），到点在餐桌取餐
      if (window.DormTalk && window.DormTalk.startDelivery) window.DormTalk.startDelivery(20);
      collect(act.vocab);
      closeActivity();
      if (window.DormTalk && window.DormTalk.toast) {
        window.DormTalk.toast('下单成功！约 20 秒后送到，留意头像旁的倒计时。');
      }
    }

    function renderCall() {
      const allDone = itemDone.every(Boolean);
      monitorEl = null;

      // 通话界面头部：商家头像 / 名称 / 状态 / 计时
      const head = document.createElement('div');
      head.className = 'order-call-head';
      const avatar = document.createElement('div');
      avatar.className = 'order-call-avatar';
      avatar.textContent = (shop.name || '店').trim().charAt(0);
      const nm = document.createElement('div');
      nm.className = 'order-call-name';
      nm.textContent = shop.name;
      const stateEl = document.createElement('div');
      stateEl.className = 'order-call-state';
      stateEl.textContent = allDone ? '订单已确认' : '正在通话';
      const timerEl = document.createElement('div');
      timerEl.className = 'order-call-timer';
      timerEl.id = 'orderCallTimer';
      timerEl.textContent = fmtDur(callSeconds);
      head.appendChild(avatar);
      head.appendChild(nm);
      head.appendChild(stateEl);
      head.appendChild(timerEl);
      screen.appendChild(head);

      const status = document.createElement('p');
      status.className = 'order-call-status';
      status.textContent = allDone
        ? '店家说马上做，外卖很快送到。'
        : ('要点 ' + shop.items.length + ' 样，已确认 ' + itemDone.filter(Boolean).length + ' 样，请逐句读给店家听。');
      screen.appendChild(status);

      const list = document.createElement('div');
      list.className = 'order-call-list';
      shop.items.forEach(function (it, i) {
        const row = document.createElement('div');
        row.className = 'order-call-item' + (itemDone[i] ? ' done' : '') + (i === itemIndex && !allDone ? ' current' : '');
        const idx = document.createElement('span');
        idx.className = 'order-call-idx';
        idx.textContent = itemDone[i] ? '✓' : String(i + 1);
        const body = document.createElement('div');
        body.className = 'order-call-body';
        const en = document.createElement('span');
        en.className = 'order-call-en';
        en.textContent = it.en;
        const zh = document.createElement('em');
        zh.className = 'order-call-zh';
        zh.textContent = it.zh;
        body.appendChild(en);
        body.appendChild(zh);
        row.appendChild(idx);
        row.appendChild(body);
        list.appendChild(row);
      });
      screen.appendChild(list);

      statusEl = null;
      if (!allDone) {
        const it = shop.items[itemIndex];
        const controls = document.createElement('div');
        controls.className = 'order-call-controls';
        controls.appendChild(chip('🔊 听一下', 'order-listen', function () {
          if (orderRec) stopOrderVoice();
          speak(it.en);
        }));
        const mic = chip('🎤 跟读', 'order-mic', function () { repeatItem(it); });
        mic.disabled = !SR;
        controls.appendChild(mic);
        controls.appendChild(chip('✔ 读完了', 'order-skip', function () { markDone(); }));
        screen.appendChild(controls);

        const hint = document.createElement('p');
        hint.className = 'order-hint';
        hint.textContent = SR ? '把这一句读给店家听，读对会打勾。' : '当前浏览器不支持语音识别，可以点「读完了」。';
        screen.appendChild(hint);

        const monitor = document.createElement('div');
        monitor.className = 'voice-monitor order-call-monitor';
        monitor.dataset.state = 'idle';
        const dot = document.createElement('span');
        dot.className = 'voice-dot';
        dot.setAttribute('aria-hidden', 'true');
        const vstatus = document.createElement('span');
        vstatus.className = 'voice-status';
        vstatus.textContent = SR ? '点「跟读」开始录音' : '当前浏览器不支持语音识别';
        monitor.appendChild(dot);
        monitor.appendChild(vstatus);
        screen.appendChild(monitor);
        monitorEl = monitor;
        statusEl = vstatus;
      } else {
        const hang = document.createElement('button');
        hang.type = 'button';
        hang.className = 'order-hangup';
        const circle = document.createElement('span');
        circle.className = 'order-hangup-btn';
        circle.textContent = '📴';
        const txt = document.createElement('span');
        txt.className = 'order-hangup-label';
        txt.textContent = '结束通话 · 下单';
        hang.appendChild(circle);
        hang.appendChild(txt);
        hang.addEventListener('click', finishOrder);
        screen.appendChild(hang);
      }
    }

    function render() {
      screen.innerHTML = '';
      statusEl = null;
      screen.appendChild(statusBar());
      if (step === 'shops') renderShops();
      else if (step === 'shop') renderShop();
      else if (step === 'call') renderCall();
    }

    render();
  }

  /* ---------- 各类互动渲染 ---------- */
  /* ---------- 外卖送达后的餐桌：自己吃 / 和室友一起吃 ---------- */
  function renderDiningArrived(act) {
    els.title.textContent = '餐桌 · 外卖到了';
    els.sub.textContent = '热腾腾的外卖已经放在桌上，开动吧！';
    els.body.innerHTML = '';
    const note = document.createElement('p');
    note.className = 'activity-note';
    note.textContent = '餐品在桌上。要自己吃，还是叫上 Emma 一起吃？';
    els.body.appendChild(note);
    renderChoice({
      vocab: act.vocab,
      options: [
        { label: '自己吃', delivery: true, solo: true, result: '一个人干掉整份外卖，边吃边把 delivery 记牢了。' },
        { label: '和室友一起吃', delivery: true, together: true, result: '' }
      ]
    });
  }

  function renderFridge(act) {
    els.title.textContent = '冰箱 · 特写';
    els.sub.textContent = '拉开冰箱门，抽屉也能拉开；食材一个一个拿，牛奶酸奶可以直接喝。';
    els.body.innerHTML = '';

    const meta = function (id) {
      return (window.DormTalk && window.DormTalk.foodMeta)
        ? window.DormTalk.foodMeta(id) : { name: id, emoji: '🍽️' };
    };
    const getStock = function () {
      return (window.DormTalk && window.DormTalk.getFridge) ? window.DormTalk.getFridge() : {};
    };
    let stock = getStock();
    let drawerOpen = false;

    function el(tag, cls) {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      return n;
    }

    // 立体开门舞台
    const stage = el('div', 'fridge-stage');
    const body = el('div', 'fridge-body');

    const freezer = el('div', 'fridge-freezer');
    const fzLabel = el('span', 'fridge-fz-label');
    fzLabel.textContent = '❄ 冷冻室';
    freezer.appendChild(fzLabel);
    body.appendChild(freezer);

    const interior = el('div', 'fridge-interior');
    const light = el('div', 'fridge-light');
    interior.appendChild(light);
    const shelves = el('div', 'fridge-shelves');
    interior.appendChild(shelves);
    const drawerZone = el('div', 'fridge-drawer-zone');
    interior.appendChild(drawerZone);
    body.appendChild(interior);

    const door = el('div', 'fridge-door');
    const doorPanel = el('div', 'fridge-door-panel');
    const doorHandle = el('div', 'fridge-door-handle');
    const doorTag = el('div', 'fridge-door-tag');
    doorTag.textContent = 'OPEN';
    doorPanel.appendChild(doorHandle);
    doorPanel.appendChild(doorTag);
    door.appendChild(doorPanel);

    stage.appendChild(body);
    stage.appendChild(door);
    els.body.appendChild(stage);

    function showCup(emoji, name) {
      const cup = el('div', 'fridge-cup');
      cup.textContent = emoji;
      stage.appendChild(cup);
      setTimeout(function () {
        if (cup.parentNode) cup.parentNode.removeChild(cup);
      }, 1300);
      if (window.DormTalk && window.DormTalk.toast) {
        window.DormTalk.toast('倒了一杯' + name + '，咕嘟咕嘟喝掉了');
      }
    }

    function itemEl(id) {
      const m = meta(id);
      const n = stock[id] || 0;
      const box = el('div', 'fridge-item' + (n <= 0 ? ' empty' : ''));
      const em = el('span', 'fridge-emoji');
      em.textContent = m.emoji;
      const nm = el('span', 'fridge-name');
      nm.textContent = m.name;
      const ct = el('span', 'fridge-count');
      ct.textContent = '×' + n;
      box.appendChild(em);
      box.appendChild(nm);
      box.appendChild(ct);

      if (n > 0) {
        box.addEventListener('click', function (event) {
          if (event.target.closest && event.target.closest('.fridge-drink')) return;
          if (window.DormTalk && window.DormTalk.takeFridge && window.DormTalk.takeFridge(id)) {
            stock = getStock();
            paint();
            if (window.DormTalk.toast) window.DormTalk.toast('拿了 1 个' + m.name + '，放进物品栏');
          }
        });
      }

      if (id === 'milk' || id === 'yogurt') {
        const drink = el('button', 'fridge-drink');
        drink.type = 'button';
        drink.textContent = '喝一杯';
        drink.disabled = n <= 0;
        drink.addEventListener('click', function (event) {
          event.stopPropagation();
          if (!(window.DormTalk && window.DormTalk.drinkFridge)) return;
          if (window.DormTalk.drinkFridge(id)) {
            stock = getStock();
            paint();
            showCup(m.emoji, m.name);
          }
        });
        box.appendChild(drink);
      }
      return box;
    }

    function paint() {
      shelves.innerHTML = '';
      [['milk', 'yogurt', 'egg'], ['bread', 'cheese', 'pasta', 'ham']].forEach(function (ids) {
        const shelf = el('div', 'fridge-shelf');
        ids.forEach(function (id) { shelf.appendChild(itemEl(id)); });
        shelves.appendChild(shelf);
      });

      drawerZone.innerHTML = '';
      const drawer = el('button', 'fridge-drawer' + (drawerOpen ? ' open' : ''));
      drawer.type = 'button';
      const lbl = el('span', 'drawer-label');
      lbl.textContent = '🥬 果蔬抽屉';
      const arrow = el('span', 'drawer-arrow');
      arrow.textContent = drawerOpen ? '▾' : '▸';
      drawer.appendChild(lbl);
      drawer.appendChild(arrow);
      drawer.addEventListener('click', function () {
        drawerOpen = !drawerOpen;
        paint();
      });
      drawerZone.appendChild(drawer);

      if (drawerOpen) {
        const content = el('div', 'fridge-drawer-content');
        ['tomato', 'lettuce'].forEach(function (id) {
          content.appendChild(itemEl(id));
        });
        drawerZone.appendChild(content);
      }
    }

    paint();

    const restock = document.createElement('button');
    restock.type = 'button';
    restock.className = 'activity-btn restock-btn';
    restock.textContent = '补充食材';
    restock.addEventListener('click', function () {
      if (window.DormTalk && window.DormTalk.restockFridge) {
        window.DormTalk.restockFridge();
        stock = getStock();
        paint();
        if (window.DormTalk.toast) window.DormTalk.toast('冰箱补满了！');
      }
    });
    els.body.appendChild(restock);

    const note = el('p', 'activity-note');
    note.textContent = '点食材拿 1 个到物品栏；牛奶和酸奶可以点「喝一杯」直接喝。之后去厨房岛台做饭。';
    els.body.appendChild(note);
  }

  function renderCook(act) {
    els.title.textContent = '厨房 · 做菜';
    els.sub.textContent = '底部是物品栏，中间是用具；按步骤把食材或用具移到目标用具上。';
    els.body.innerHTML = '';
    if (els.modal) els.modal.classList.add('cook-full');

    const meta = function (id) {
      return (window.DormTalk && window.DormTalk.foodMeta)
        ? window.DormTalk.foodMeta(id) : { name: id, emoji: '🍽️' };
    };
    const el = function (tag, cls) {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      return n;
    };
    const toast = function (msg) {
      if (window.DormTalk && window.DormTalk.toast) window.DormTalk.toast(msg);
    };
    const getCounts = function () {
      return (window.DormTalk && window.DormTalk.getInventoryCounts)
        ? window.DormTalk.getInventoryCounts() : {};
    };

    /* 用具在台面上的摆放位置（x/y 为百分比），模拟真实厨房台面 */
    const TOOLS = {
      board: { emoji: '🟫', name: '菜板', x: 11, y: 63, scale: 1.15 },
      knife: { emoji: '🔪', name: '刀', x: 20, y: 83, scale: .95 },
      bowl: { emoji: '🥣', name: '碗', x: 31, y: 57, scale: 1.05 },
      chopsticks: { emoji: '🥢', name: '筷子', x: 43, y: 77, scale: .95 },
      cup: { emoji: '🥛', name: '杯子', x: 54, y: 50, scale: .95 },
      pot: { emoji: '🍳', name: '锅', x: 67, y: 63, scale: 1.4 },
      plate: { emoji: '🍽️', name: '盘子', x: 86, y: 77, scale: 1.1 }
    };

    const RECIPES = [
      {
        id: 'cooked-egg',
        name: '西红柿炒蛋', emoji: '🍳', needs: ['egg', 'tomato'],
        steps: [
          { src: { item: 'egg' }, dst: 'bowl', text: '把鸡蛋打进碗里', put: 'egg-liquid' },
          { src: { tool: 'chopsticks' }, dst: 'bowl', text: '用筷子把蛋液搅匀', auto: 'stir' },
          { src: { item: 'tomato' }, dst: 'board', text: '把番茄放到菜板上' },
          { src: { tool: 'knife' }, dst: 'board', text: '用刀把番茄切成块', auto: 'chop', chopInto: 'tomato-chunks' },
          { src: { tool: 'bowl' }, dst: 'pot', text: '把蛋液倒进锅里煎', put: 'fried-egg', fly: '🍳' },
          { src: { tool: 'board' }, dst: 'pot', text: '把番茄块倒进锅里一起炒', put: 'tomato-chunks', fly: '🍅' },
          { src: { tool: 'pot' }, dst: 'plate', text: '把番茄和蛋一起盛到盘子里', takeAll: true }
        ]
      },
      {
        id: 'cooked-sandwich',
        name: '三明治', emoji: '🥪', needs: ['bread', 'ham', 'lettuce'],
        steps: [
          { src: { item: 'bread' }, dst: 'board', text: '把面包放到菜板上' },
          { src: { tool: 'knife' }, dst: 'board', text: '用刀把面包切成两片', auto: 'chop', chopInto: 'bread-slices' },
          { src: { item: 'ham' }, dst: 'board', text: '把火腿铺到面包上' },
          { src: { tool: 'knife' }, dst: 'board', text: '用刀把火腿切成片', auto: 'chop', chopInto: 'ham-slices' },
          { src: { item: 'lettuce' }, dst: 'board', text: '再铺上一层生菜' },
          { src: { tool: 'board' }, dst: 'plate', text: '把三明治移到盘子里' }
        ]
      },
      {
        id: 'cooked-pasta',
        name: '芝士意面', emoji: '🍝', needs: ['pasta', 'cheese'],
        steps: [
          { src: { item: 'pasta' }, dst: 'pot', text: '把意面放进锅里' },
          { src: { item: 'cheese' }, dst: 'pot', text: '往锅里撒芝士' },
          { src: { tool: 'chopsticks' }, dst: 'pot', text: '用筷子把意面拌匀', auto: 'stir' },
          { src: { tool: 'pot' }, dst: 'plate', text: '把芝士意面装盘' }
        ]
      }
    ];

    // 顶部步骤提示
    const head = el('div', 'cook-head');
    const instr = el('div', 'cook-instruction');
    instr.textContent = '先在桌面上选一道菜谱';
    const hint = el('div', 'cook-hint');
    hint.textContent = '按住食材或餐具，拖到目标上松手';
    head.appendChild(instr);
    head.appendChild(hint);
    els.body.appendChild(head);

    // 桌面场景：后墙 + 台面，所有用具都摆在台面上
    const desk = el('div', 'cook-desk');
    const wall = el('div', 'desk-wall');
    wall.appendChild(el('span', 'desk-window'));
    wall.appendChild(el('span', 'desk-tile'));
    const surface = el('div', 'desk-surface');
    const rim = el('div', 'desk-rim');
    desk.appendChild(wall);
    desk.appendChild(surface);
    desk.appendChild(rim);
    els.body.appendChild(desk);

    const toolEls = {};
    ['board', 'knife', 'bowl', 'chopsticks', 'cup', 'pot', 'plate'].forEach(function (id) {
      const t = TOOLS[id];
      const b = el('button', 'cook-tool');
      b.type = 'button';
      b.dataset.tool = id;
      b.style.setProperty('--tool-x-base', t.x + '%');
      b.style.setProperty('--tool-y-base', t.y + '%');
      b.style.setProperty('--tool-scale', t.scale);
      const art = el('span', 'tool-art');
      if (id === 'board') {
        // 菜板用 CSS 画，别用木头 emoji
        art.appendChild(el('span', 'tool-board'));
      } else if (id === 'pot') {
        // 锅也用 CSS 画，一开始是空锅，等食材下锅才显示内容
        art.appendChild(el('span', 'tool-pot'));
      } else if (id === 'cup') {
        // 空玻璃杯：牛奶、酸奶直接拖进来
        art.appendChild(el('span', 'tool-cup'));
      } else {
        const ico = el('span', 'tool-ico');
        ico.textContent = t.emoji;
        art.appendChild(ico);
      }
      const hold = el('span', 'tool-hold');
      art.appendChild(hold);
      const nm = el('span', 'tool-name');
      nm.textContent = t.name;
      b.appendChild(art);
      b.appendChild(nm);
      if (id !== 'cup') {
        b.addEventListener('pointerdown', function (event) {
          beginDrag(event, 'tool', id, b);
        });
      }
      toolEls[id] = b;
      desk.appendChild(b);
    });

    // 菜谱浮层：选完即隐藏，不占版面
    const menu = el('div', 'cook-menu');
    const menuTitle = el('div', 'menu-title');
    menuTitle.textContent = '今天做什么菜？';
    const menuList = el('div', 'cook-menu-list');
    menu.appendChild(menuTitle);
    menu.appendChild(menuList);
    desk.appendChild(menu);

    // 底部物品栏
    const invBar = el('div', 'cook-inventory');
    const invTag = el('span', 'inv-tag');
    invTag.textContent = '物品栏';
    const invList = el('div', 'inv-list');
    invBar.appendChild(invTag);
    invBar.appendChild(invList);
    els.body.appendChild(invBar);

    let recipe = null;
    let step = 0;
    let busy = false;
    let drag = null;

    function clearHints() {
      desk.querySelectorAll('.cook-tool').forEach(function (t) {
        t.classList.remove('drop-ok', 'drop-bad', 'drop-target');
      });
      invList.querySelectorAll('.inv-chip').forEach(function (c) {
        c.classList.remove('dragging');
      });
    }

    function refreshInstruction() {
      if (!recipe) {
        instr.textContent = '先在桌面上选一道菜谱';
        return;
      }
      if (step >= recipe.steps.length) {
        instr.textContent = '做好了！';
        return;
      }
      const st = recipe.steps[step];
      instr.innerHTML = '<b>第 ' + (step + 1) + '</b> / ' + recipe.steps.length + '：' + st.text;
    }

    function renderInventory() {
      invList.innerHTML = '';
      const counts = getCounts();
      const ids = Object.keys(counts);
      if (!ids.length) {
        const empty = el('span', 'inv-empty');
        empty.textContent = '物品栏是空的，先去冰箱拿食材';
        invList.appendChild(empty);
        return;
      }
      ids.forEach(function (id) {
        const m = meta(id);
        const chip = el('button', 'inv-chip');
        chip.type = 'button';
        chip.dataset.item = id;
        const em = el('span', 'chip-emoji');
        em.textContent = m.emoji;
        const nm = el('span', 'chip-name');
        nm.textContent = m.name;
        const ct = el('span', 'chip-count');
        ct.textContent = '×' + counts[id];
        chip.appendChild(em);
        chip.appendChild(nm);
        chip.appendChild(ct);
        chip.addEventListener('pointerdown', function (event) {
          beginDrag(event, 'item', id, chip);
        });
        invList.appendChild(chip);
      });
    }

    function fly(fromEl, toEl, icon) {
      if (!fromEl || !toEl) return;
      const a = fromEl.getBoundingClientRect();
      const b = toEl.getBoundingClientRect();
      const f = el('div', 'cook-fly');
      f.textContent = icon;
      f.style.left = (a.left + a.width / 2) + 'px';
      f.style.top = (a.top + a.height / 2) + 'px';
      document.body.appendChild(f);
      requestAnimationFrame(function () {
        f.style.transform = 'translate(' +
          (b.left + b.width / 2 - a.left - a.width / 2) + 'px,' +
          (b.top + b.height / 2 - a.top - a.height / 2) + 'px) scale(1.3)';
        f.style.opacity = '0.2';
      });
      setTimeout(function () {
        if (f.parentNode) f.parentNode.removeChild(f);
      }, 520);
    }

    /* 用具里显示的东西：煎蛋、番茄块、蛋液用 CSS 画，其余用 emoji */
    function makeHold(kind) {
      const span = el('span', 'hold-item');
      if (kind === 'egg-liquid') {
        span.classList.add('hold-egg-liquid');
      } else if (kind === 'fried-egg') {
        span.classList.add('hold-fried-egg');
      } else if (kind === 'tomato-chunks') {
        span.classList.add('hold-tomato-chunks');
        span.appendChild(el('i'));
        span.appendChild(el('i'));
        span.appendChild(el('i'));
        span.appendChild(el('i'));
      } else if (kind === 'bread-slices') {
        span.classList.add('hold-bread-slices');
        span.appendChild(el('i'));
        span.appendChild(el('i'));
      } else if (kind === 'ham-slices') {
        span.classList.add('hold-ham-slices');
        span.appendChild(el('i'));
        span.appendChild(el('i'));
        span.appendChild(el('i'));
      } else {
        span.textContent = kind;
      }
      return span;
    }

    /* 装盘后的成品：番茄炒蛋把蛋和番茄块一起摆出来 */
    function makeDish() {
      if (recipe && recipe.id === 'cooked-egg') {
        const dish = el('span', 'hold-dish hold-dish-egg');
        dish.appendChild(el('i', 'df-egg'));
        dish.appendChild(el('i', 'df-t1'));
        dish.appendChild(el('i', 'df-t2'));
        dish.appendChild(el('i', 'df-t3'));
        return dish;
      }
      const dish = el('span', 'hold-dish');
      dish.textContent = recipe ? recipe.emoji : '🍽️';
      return dish;
    }

    function perform(st, fromEl, toEl, instant) {
      busy = true;
      const src = st.src;
      const icon = src.item ? meta(src.item).emoji : TOOLS[src.tool].emoji;
      if (!instant) fly(fromEl, toEl, st.fly || icon);

      setTimeout(function () {
        const hold = toEl.querySelector('.tool-hold');
        // 搅拌 / 切这类动作只播动画，不往用具里塞东西
        if (hold && !st.auto) {
          hold.appendChild(makeHold(st.put || icon));
        }
        // 切：只把菜板上最后放的那样东西切成小块
        if (st.auto === 'chop' && st.chopInto && hold) {
          const last = hold.querySelector('.hold-item:last-child');
          const cut = makeHold(st.chopInto);
          if (last && last.parentNode) last.parentNode.replaceChild(cut, last);
          else hold.appendChild(cut);
        }
        // 从来源用具上把东西拿走（碗里的蛋液、菜板上的番茄块）
        if (src.tool && !st.auto && fromEl && fromEl !== toEl) {
          const srcHold = fromEl.querySelector('.tool-hold');
          if (st.takeAll) {
            if (srcHold) srcHold.innerHTML = '';
          } else {
            const last = srcHold ? srcHold.querySelector('.hold-item:last-child') : null;
            if (last && last.parentNode) last.parentNode.removeChild(last);
          }
        }

        if (src.item && window.DormTalk && window.DormTalk.removeInventory) {
          window.DormTalk.removeInventory([src.item]);
          renderInventory();
        }

        if (st.auto === 'stir') {
          toEl.classList.add('stir');
          setTimeout(function () { toEl.classList.remove('stir'); }, 700);
        }

        step += 1;

        if (step >= recipe.steps.length) {
          // 出锅：锅里的蛋和番茄一起盛到盘子里
          const potHold = toolEls.pot ? toolEls.pot.querySelector('.tool-hold') : null;
          if (potHold) potHold.innerHTML = '';
          const plateEl = toolEls.plate;
          const hold = plateEl.querySelector('.tool-hold');
          if (hold) {
            hold.innerHTML = '';
            hold.appendChild(makeDish());
          }
          // 做好的菜先摆在厨房岛台上，等玩家端到餐桌
          if (window.DormTalk && window.DormTalk.setDish) {
            window.DormTalk.setDish('kitchen', recipe.id);
          }
          instr.innerHTML = '<b>完成</b>：' + recipe.emoji + ' ' + recipe.name +
            ' 已经放在厨房桌上了，去把它端到外面的餐桌。';
          toast(recipe.name + '做好了，已经摆在厨房桌上');
        } else {
          refreshInstruction();
        }
        busy = false;
      }, instant ? 120 : 460);
    }

    /* 把牛奶 / 酸奶拖进杯子：倒一杯喝掉 */
    function drinkFromCup(id) {
      const counts = getCounts();
      if (!(counts[id] > 0)) {
        toast('物品栏里没有' + meta(id).name + '了');
        return;
      }
      if (window.DormTalk && window.DormTalk.removeInventory) {
        window.DormTalk.removeInventory([id]);
        renderInventory();
      }
      const cup = toolEls.cup;
      const hold = cup ? cup.querySelector('.tool-hold') : null;
      if (hold) {
        hold.innerHTML = '';
        const liquid = el('span', 'hold-liquid' + (id === 'yogurt' ? ' liquid-yogurt' : ' liquid-milk'));
        hold.appendChild(liquid);
        setTimeout(function () {
          if (hold.parentNode) hold.innerHTML = '';
        }, 1400);
      }
      cup.classList.add('stir');
      setTimeout(function () { cup.classList.remove('stir'); }, 700);
      toast('倒了一杯' + meta(id).name + '，咕嘟咕嘟喝掉了');
    }

    function moveGhost(x, y) {
      if (!drag) return;
      drag.el.style.left = x + 'px';
      drag.el.style.top = y + 'px';
    }

    function endDrag() {
      if (drag && drag.el && drag.el.parentNode) drag.el.parentNode.removeChild(drag.el);
      clearHints();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      drag = null;
    }

    function onPointerMove(event) {
      if (!drag) return;
      moveGhost(event.clientX, event.clientY);
      desk.querySelectorAll('.cook-tool').forEach(function (t) {
        t.classList.remove('drop-ok', 'drop-bad');
      });
      drag.tool = null;
      const under = document.elementFromPoint(event.clientX, event.clientY);
      const tool = under && under.closest ? under.closest('.cook-tool') : null;
      if (!tool) return;
      // 牛奶 / 酸奶可以直接拖进杯子
      if (drag.kind === 'item' && (drag.id === 'milk' || drag.id === 'yogurt') &&
          tool.dataset.tool === 'cup') {
        tool.classList.add('drop-ok');
        drag.tool = tool;
        return;
      }
      if (!recipe) return;
      const st = recipe.steps[step];
      if (!st) return;
      if (tool.dataset.tool === st.dst) {
        tool.classList.add('drop-ok');
        drag.tool = tool;
      } else {
        tool.classList.add('drop-bad');
      }
    }

    function onPointerCancel() {
      endDrag();
    }

    function onPointerUp(event) {
      if (!drag) return;
      moveGhost(event.clientX, event.clientY);
      const info = drag;
      const target = info.tool;
      endDrag();
      if (!target) return;
      if (info.kind === 'item' && (info.id === 'milk' || info.id === 'yogurt') &&
          target.dataset.tool === 'cup') {
        drinkFromCup(info.id);
        return;
      }
      if (!recipe) return;
      const st = recipe.steps[step];
      if (!st) return;
      const match = info.kind === 'item'
        ? st.src.item === info.id
        : st.src.tool === info.id;
      if (!match) {
        const label = info.kind === 'item' ? meta(info.id).name : TOOLS[info.id].name;
        toast('这一步用不到「' + label + '」');
        return;
      }
      perform(st, info.source, target, true);
    }

    /* 拖拽：按住食材或餐具，拖到目标用具上松手 */
    function beginDrag(event, kind, id, sourceEl) {
      if (busy || drag) return;
      if (event.button != null && event.button !== 0) return;
      const cupDrink = kind === 'item' && (id === 'milk' || id === 'yogurt');
      const st = recipe ? recipe.steps[step] : null;
      if (!cupDrink && !st) { toast('先在桌面上选一道菜谱'); return; }
      event.preventDefault();

      const icon = kind === 'item' ? meta(id).emoji : TOOLS[id].emoji;
      const ghost = el('div', 'cook-drag');
      ghost.textContent = icon;
      document.body.appendChild(ghost);
      drag = { kind: kind, id: id, el: ghost, source: sourceEl, tool: null };
      moveGhost(event.clientX, event.clientY);
      sourceEl.classList.add('dragging');
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerCancel);

      if (cupDrink) {
        if (toolEls.cup) toolEls.cup.classList.add('drop-target');
        return;
      }
      const isSource = kind === 'item' ? st.src.item === id : st.src.tool === id;
      if (isSource && toolEls[st.dst]) toolEls[st.dst].classList.add('drop-target');
    }
    RECIPES.forEach(function (r) {
      const counts = getCounts();
      const needCount = {};
      r.needs.forEach(function (id) { needCount[id] = (needCount[id] || 0) + 1; });
      const can = Object.keys(needCount).every(function (id) {
        return (counts[id] || 0) >= needCount[id];
      });
      const card = el('button', 'menu-item' + (can ? '' : ' locked'));
      card.type = 'button';
      card.disabled = !can;

      const em = el('span', 'mi-emoji');
      em.textContent = r.emoji;
      const nm = el('span', 'mi-name');
      nm.textContent = r.name;
      card.appendChild(em);
      card.appendChild(nm);

      const need = el('span', 'mi-need');
      need.textContent = Object.keys(needCount).map(function (id) {
        const m = meta(id);
        const have = counts[id] || 0;
        return m.name + ' ' + Math.min(have, needCount[id]) + '/' + needCount[id];
      }).join(' · ');
      card.appendChild(need);

      card.addEventListener('click', function () {
        if (recipe || !can) return;
        recipe = r;
        step = 0;
        menu.querySelectorAll('.menu-item').forEach(function (c) {
          c.disabled = true;
          c.classList.remove('active');
        });
        card.classList.add('active');
        menu.style.display = 'none';
        Object.keys(toolEls).forEach(function (tid) {
          const h = toolEls[tid].querySelector('.tool-hold');
          if (h) h.innerHTML = '';
        });
        refreshInstruction();
        renderInventory();
        toast('开始做「' + r.name + '」');
      });

      menuList.appendChild(card);
    });

    renderInventory();
    refreshInstruction();
  }

  function renderDishChoice(act, dish) {
    els.title.textContent = '餐桌 · 开饭';
    els.sub.textContent = dish.meta.emoji + ' ' + dish.meta.name + ' 已经摆在桌上了。';
    els.body.innerHTML = '';
    const note = document.createElement('p');
    note.className = 'activity-note';
    note.textContent = '菜已经上桌。要自己吃，还是叫上 Emma 一起吃？';
    els.body.appendChild(note);
    renderChoice({
      vocab: act.vocab,
      options: [
        {
          label: '自己吃', solo: true, clearDish: true,
          result: '一个人把' + dish.meta.name + '吃完了，味道还不错。'
        },
        { label: '和室友一起吃', together: true, clearDish: true, result: '' }
      ]
    });
  }

  function renderChoice(act) {
    act.options.forEach(function (opt) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'activity-btn';
      btn.textContent = opt.label;
      btn.addEventListener('click', function () {
        els.body.querySelectorAll('.activity-btn').forEach(function (b) { b.disabled = true; });
        // 取餐后清掉外卖倒计时
        if (opt.delivery && window.DormTalk && window.DormTalk.consumeDelivery) window.DormTalk.consumeDelivery();

        // 点外卖：手机点餐 → 店铺详情 → 电话订购 → 通话逐句跟读
        if (opt.order) {
          renderPhoneOrder(act, opt);
          return;
        }

        // 自己做：引导去冰箱拿食材
        if (opt.hint) {
          if (window.DormTalk && window.DormTalk.toast) window.DormTalk.toast(opt.hint);
          closeActivity();
          return;
        }

        // 自己吃：进横版单人吃饭特写
        if (opt.solo) {
          if (opt.clearDish && window.DormTalk && window.DormTalk.setDish) window.DormTalk.setDish('none');
          collect(act.vocab);
          if (!(window.Cinema && window.Cinema.openDining)) {
            showResult(opt.result || '一个人把外卖吃完了。', true);
            return;
          }
          closeActivity();
          window.Cinema.openDining(function () {}, true);
          return;
        }

        // 和室友一起吃：让 Emma 走过来 → 横版特写两个人吃饭 → 渐黑 → Emma 回房间
        if (opt.together) {
          collect(act.vocab);
          const game = ctx && ctx.game;
          // 点选即加好感：即使后面的横版演出被打断或寻路失败，好感也一定加上
          if (window.DormTalk && window.DormTalk.addAffinity) window.DormTalk.addAffinity(6);
          if (!(window.Cinema && window.Cinema.openDining)) {
            showResult(opt.result || '两个人一起吃了顿热闹的晚饭。', true);
            return;
          }
          closeActivity();
          let opened = false;
          const openDining = function () {
            if (opened) return;
            opened = true;
            // 等 Emma 走到桌前，桌上的菜才收走
            if (opt.clearDish && window.DormTalk && window.DormTalk.setDish) window.DormTalk.setDish('none');
            window.Cinema.openDining(function () {
              if (game && game.resetEmmaHome) game.resetEmmaHome();
            });
          };
          if (game && game.walkEmmaTo) {
            if (ctx && ctx.toast) ctx.toast('Emma 正从房间走过来…');
            // 等 Emma 真正走到餐桌前，再切换到横版共餐
            game.walkEmmaTo(1440, 1600, function () {
              openDining();
            });
          } else {
            openDining();
          }
          return;
        }

        // 睡觉：关弹框 → 进横版睡觉特写（时间流逝动画）
        if (opt.sleep) {
          collect(act.vocab);
          closeActivity();
          setTimeout(function () {
            if (window.Cinema && window.Cinema.openSleep) window.Cinema.openSleep(opt.sleep);
          }, 80);
          return;
        }

        showResult(opt.result, true);
      });
      els.body.appendChild(btn);
    });
  }

  function renderPick2(act) {
    const note = document.createElement('p');
    note.className = 'activity-note';
    note.textContent = '已选 0 / 2';
    state.picked = [];
    state.note = note;

    act.items.forEach(function (item) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'activity-btn';
      btn.textContent = item;
      btn.addEventListener('click', function () {
        const at = state.picked.indexOf(item);
        if (at !== -1) {
          state.picked.splice(at, 1);
          btn.classList.remove('active');
        } else if (state.picked.length < 2) {
          state.picked.push(item);
          btn.classList.add('active');
        }
        note.textContent = '已选 ' + state.picked.length + ' / 2';
        if (state.picked.length === 2) {
          const names = state.picked.map(function (s) { return s.split(' ')[0]; });
          const joined = names.join('|');
          const ok = act.valid.some(function (pair) {
            return pair.length === 2 &&
              joined.indexOf(pair[0]) !== -1 && joined.indexOf(pair[1]) !== -1;
          });
          showResult(ok ? act.goodText : act.badText, ok);
        }
      });
      els.body.appendChild(btn);
    });
    els.body.appendChild(note);
  }

  function renderClicks(act) {
    const progress = document.createElement('div');
    progress.className = 'activity-progress';
    const bar = document.createElement('i');
    progress.appendChild(bar);
    const note = document.createElement('p');
    note.className = 'activity-note';
    note.textContent = act.labels[0];
    state.clickCount = 0;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'activity-btn';
    btn.textContent = '搓洗';
    btn.addEventListener('click', function () {
      if (state.done) return;
      state.clickCount += 1;
      bar.style.width = Math.min(100, (state.clickCount / act.clicks) * 100) + '%';
      if (state.clickCount >= act.clicks) {
        note.textContent = act.doneText;
        showResult(act.doneText, true);
        btn.disabled = true;
      } else {
        note.textContent = act.labels[state.clickCount] || '再搓一下…';
      }
    });
    els.body.appendChild(progress);
    els.body.appendChild(btn);
    els.body.appendChild(note);
  }

  function renderQuiz(act, questions) {
    state.qIndex = 0;
    state.qRight = 0;
    state.pickedThis = false;
    state.group = pickTvQuestions(questions, 3);
    renderQuizStep(act, questions);
  }

  function renderQuizStep(act, questions) {
    els.body.innerHTML = '';
    const total = state.group.length;
    if (state.qIndex >= total) {
      renderQuizSummary(act, questions);
      return;
    }
    const questionIndex = state.group[state.qIndex];
    const item = questions[questionIndex];

    const head = document.createElement('p');
    head.className = 'activity-quiz-q';
    head.textContent = '第 ' + (state.qIndex + 1) + ' / ' + total + ' 题';
    els.body.appendChild(head);

    if (tvDone.indexOf(questionIndex) !== -1) {
      const doneHint = document.createElement('p');
      doneHint.className = 'activity-note activity-tv-done';
      doneHint.textContent = '这道题你之前做过，可以点「换一题」换掉。';
      els.body.appendChild(doneHint);
    }

    const status = document.createElement('p');
    status.className = 'activity-note';
    status.textContent = '点「听新闻」开始播放新闻。';
    els.body.appendChild(status);

    const buttons = [];
    item.options.forEach(function (opt, index) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'activity-btn';
      btn.textContent = opt;
      btn.disabled = true;
      btn.addEventListener('click', function () {
        if (state.pickedThis) return;
        state.pickedThis = true;
        markTvDone(questionIndex, questions.length);
        buttons.forEach(function (b) { b.disabled = true; });
        const right = index === item.answer;
        const answerLabel = item.options[item.answer];
        const note = document.createElement('p');
        note.className = 'activity-note ' + (right ? 'good' : 'bad');
        note.textContent = right ? '回答正确！' : '回答错误。';
        els.body.insertBefore(note, tools);

        const reveal = document.createElement('div');
        reveal.className = 'activity-news-block';
        const label = document.createElement('p');
        label.className = 'activity-news-label';
        label.textContent = '新闻原文';
        const newsEl = document.createElement('p');
        newsEl.className = 'activity-quiz-text';
        newsEl.textContent = item.news || item.text;
        const qEl = document.createElement('p');
        qEl.className = 'activity-quiz-q';
        qEl.textContent = '题目：' + item.q;
        const ansEl = document.createElement('p');
        ansEl.className = 'activity-note good';
        ansEl.textContent = '正确答案：' + answerLabel;
        reveal.appendChild(label);
        reveal.appendChild(newsEl);
        reveal.appendChild(qEl);
        reveal.appendChild(ansEl);
        els.body.insertBefore(reveal, tools);

        if (right) state.qRight += 1;
        const next = document.createElement('button');
        next.type = 'button';
        next.className = 'activity-btn';
        next.textContent = (state.qIndex + 1 >= total) ? '查看全文' : '下一题';
        next.addEventListener('click', function () {
          state.qIndex += 1;
          state.pickedThis = false;
          if (state.qIndex < total) renderQuizStep(act, questions);
          else renderQuizSummary(act, questions);
        });
        els.body.insertBefore(next, tools);
      });
      els.body.appendChild(btn);
      buttons.push(btn);
    });

    const tools = document.createElement('div');
    tools.className = 'activity-actions';
    const replay = document.createElement('button');
    replay.type = 'button';
    replay.className = 'activity-btn';
    replay.textContent = '🔊 听新闻';
    replay.addEventListener('click', function () { playNews(); });
    tools.appendChild(replay);
    const swap = document.createElement('button');
    swap.type = 'button';
    swap.className = 'activity-btn';
    swap.textContent = '换一题';
    swap.addEventListener('click', function () {
      if (state.pickedThis) return;
      if (!swapTvQuestion(questions)) return;
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      renderQuizStep(act, questions);
    });
    tools.appendChild(swap);
    const showText = document.createElement('button');
    showText.type = 'button';
    showText.className = 'activity-btn';
    showText.textContent = '显示新闻文字';
    showText.hidden = true;
    showText.addEventListener('click', function () {
      const newsEl = document.createElement('p');
      newsEl.className = 'activity-quiz-text';
      newsEl.textContent = item.news || item.text;
      const qEl = document.createElement('p');
      qEl.className = 'activity-quiz-q';
      qEl.textContent = '第 ' + (state.qIndex + 1) + ' 题题目：' + item.q;
      els.body.insertBefore(newsEl, tools);
      els.body.insertBefore(qEl, tools);
      showText.hidden = true;
      status.textContent = '阅读新闻和问题后选出正确答案。';
      buttons.forEach(function (b) { b.disabled = false; });
    });
    tools.appendChild(showText);
    els.body.appendChild(tools);

    function playNews() {
      if (state.pickedThis) return;
      replay.textContent = '🔊 再听一次';
      replay.disabled = true;
      buttons.forEach(function (b) { b.disabled = true; });
      status.textContent = '正在播放新闻，请先只用耳朵听。';
      speakWithEnd(item.news || item.text, function (ok) {
        if (!ok) {
          replay.disabled = false;
          showText.hidden = false;
          status.textContent = '当前环境无法播放音频，可点「显示新闻文字」阅读后作答。';
          buttons.forEach(function (b) { b.disabled = false; });
          return;
        }
        status.textContent = '新闻播报结束，请听问题。';
        setTimeout(function () {
          status.textContent = '第 ' + (state.qIndex + 1) + ' 题，请听题目。';
          speakWithEnd('Question ' + (state.qIndex + 1) + '. ' + item.q, function (qOk) {
            replay.disabled = false;
            if (!qOk) {
              status.textContent = '第 ' + (state.qIndex + 1) + ' 题，音频不可用，可点「显示新闻文字」查看题目后作答。';
              showText.hidden = false;
            } else {
              status.textContent = '听完了，请选出正确答案。';
            }
            buttons.forEach(function (b) { b.disabled = false; });
          });
        }, 600);
      });
    }

  }

  function renderQuizSummary(act, questions) {
    els.body.innerHTML = '';
    const head = document.createElement('p');
    head.className = 'activity-quiz-q';
    head.textContent = '全部新闻与问题';
    els.body.appendChild(head);
    state.group.forEach(function (qi, i) {
      const item = questions[qi];
      const block = document.createElement('div');
      block.className = 'activity-news-block';
      const label = document.createElement('p');
      label.className = 'activity-news-label';
      label.textContent = '新闻 ' + (i + 1);
      const news = document.createElement('p');
      news.className = 'activity-quiz-text';
      news.textContent = item.news || item.text;
      const q = document.createElement('p');
      q.className = 'activity-quiz-q';
      q.textContent = (i + 1) + '. ' + item.q;
      const ans = document.createElement('p');
      ans.className = 'activity-note good';
      ans.textContent = '正确答案：' + item.options[item.answer];
      block.appendChild(label);
      block.appendChild(news);
      block.appendChild(q);
      block.appendChild(ans);
      els.body.appendChild(block);
    });
    showResult('全部完成！答对 ' + state.qRight + ' / ' + state.group.length + ' 题。', true);
  }

  function renderWordCards(act) {
    const pool = Object.keys(activeWords());
    if (!pool.length) {
      showResult('词库尚未加载，稍后再来复习吧。', false);
      return;
    }
    const picked = [];
    while (picked.length < 3) {
      const w = pool[Math.floor(Math.random() * pool.length)];
      if (picked.indexOf(w) === -1) picked.push(w);
    }
    state.cards = picked;
    act.vocab = picked.slice();
    state.cardIndex = 0;
    state.cardRight = 0;
    renderCardStep(act);
  }

  function renderCardStep(act) {
    els.body.innerHTML = '';
    if (state.cardIndex >= state.cards.length) {
      showResult('复习完成！答对 ' + state.cardRight + ' / ' + state.cards.length + ' 张词卡。', true);
      return;
    }
    const word = state.cards[state.cardIndex];
    const zh = activeWords()[word];
    const card = document.createElement('p');
    card.className = 'activity-quiz-q';
    card.textContent = (state.cardIndex + 1) + '. ' + word + ' 的意思是？';
    els.body.appendChild(card);

    const options = [zh];
    while (options.length < 4) {
      const w = Object.keys(activeWords())[Math.floor(Math.random() * Object.keys(activeWords()).length)];
      const other = activeWords()[w];
      if (other && options.indexOf(other) === -1) options.push(other);
    }
    const shuffled = options.slice().sort(function () { return Math.random() - 0.5; });
    shuffled.forEach(function (opt) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'activity-btn';
      btn.textContent = opt;
      btn.addEventListener('click', function () {
        els.body.querySelectorAll('.activity-btn').forEach(function (b) { b.disabled = true; });
        const right = opt === zh;
        const note = document.createElement('p');
        note.className = 'activity-note ' + (right ? 'good' : 'bad');
        note.textContent = right ? '正确！' + word + '：' + zh : word + ' 的意思是：' + zh;
        els.body.appendChild(note);
        if (right) state.cardRight += 1;
        setTimeout(function () {
          state.cardIndex += 1;
          renderCardStep(act);
        }, 1100);
      });
      els.body.appendChild(btn);
    });
    speak(word);
  }

  function renderFill(act) {
    const text = document.createElement('p');
    text.className = 'activity-quiz-text';
    text.textContent = act.text;
    els.body.appendChild(text);

    act.options.forEach(function (opt, index) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'activity-btn';
      btn.textContent = opt;
      btn.addEventListener('click', function () {
        els.body.querySelectorAll('.activity-btn').forEach(function (b) { b.disabled = true; });
        showResult(act.doneText, index === act.answer);
      });
      els.body.appendChild(btn);
    });
  }

  /* ---------- 沙发 · 六级选词填空（banked cloze，5 空，先点空再选词，可修改，提交后给答案） ---------- */
  function renderCloze(act, passages) {
    const list = passages && passages.length ? passages : [];
    if (!list.length) {
      showResult('题库未加载，稍后再来试吧。', false);
      return;
    }
    state.clozePassage = list[Math.floor(Math.random() * list.length)];
    state.filled = [];
    state.activeBlank = null;
    renderClozeStep(act, state.clozePassage);
  }

  function buildClozeText(p, activeBlank, onPick) {
    const para = document.createElement('p');
    para.className = 'activity-quiz-text activity-cloze-text';
    p.passage.split(/(\{\{\d+\}\})/).forEach(function (chunk) {
      const m = chunk.match(/^\{\{(\d+)\}\}$/);
      if (!m) {
        if (chunk) para.appendChild(document.createTextNode(chunk));
        return;
      }
      const n = Number(m[1]);
      const filled = state.filled[n - 1];
      const span = document.createElement('span');
      span.className = 'cloze-blank';
      if (filled) {
        span.className += ' filled';
        if (activeBlank === n - 1) span.className += ' current';
        span.textContent = filled.word;
      } else {
        span.textContent = '(' + n + ')';
        if (activeBlank === n - 1) span.className += ' current';
      }
      span.addEventListener('click', function () { onPick(n - 1); });
      para.appendChild(span);
    });
    return para;
  }

  function renderClozeStep(act, p) {
    els.body.innerHTML = '';
    const total = p.answers.length;
    const filledCount = state.filled.filter(function (f) { return !!f; }).length;

    const head = document.createElement('p');
    head.className = 'activity-quiz-q';
    head.textContent = '选词填空 · 已填 ' + filledCount + ' / ' + total + ' 空';
    els.body.appendChild(head);

    const status = document.createElement('p');
    status.className = 'activity-note';
    if (state.activeBlank !== null) {
      status.textContent = '已选中第 ' + (state.activeBlank + 1) + ' 空，请从下方选择要填的词。';
    } else if (filledCount >= total) {
      status.textContent = '全部填好了，还可以点空回来修改；确认无误后点「提交」查看正确答案。';
    } else {
      status.textContent = '点击段落中的一个空（已填的也可以点回来修改），再从下方选择要填的词。';
    }
    els.body.appendChild(status);

    els.body.appendChild(buildClozeText(p, state.activeBlank, function (idx) {
      state.activeBlank = idx;
      renderClozeStep(act, p);
    }));

    const submit = document.createElement('button');
    submit.type = 'button';
    submit.className = 'activity-btn activity-cloze-submit';
    submit.textContent = '提交';
    submit.addEventListener('click', function () {
      const missing = total - state.filled.filter(function (f) { return !!f; }).length;
      if (missing > 0) {
        status.textContent = '还有 ' + missing + ' 个空没填，全部填好后再提交。';
        return;
      }
      renderClozeSummary(act, p);
    });
    els.body.appendChild(submit);

    p.bank.forEach(function (word) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'activity-btn';
      btn.textContent = word;
      btn.addEventListener('click', function () {
        if (state.activeBlank === null) {
          status.textContent = '先点击段落中的一个空，再选词填入。';
          return;
        }
        state.filled[state.activeBlank] = { word: word };
        state.activeBlank = null;
        renderClozeStep(act, p);
      });
      els.body.appendChild(btn);
    });
  }

  function renderClozeSummary(act, p) {
    els.body.innerHTML = '';
    let right = 0;
    p.answers.forEach(function (ans, i) {
      const f = state.filled[i];
      if (f && f.word === ans) right += 1;
    });

    const head = document.createElement('p');
    head.className = 'activity-quiz-q';
    head.textContent = '提交结果';
    els.body.appendChild(head);

    const para = document.createElement('p');
    para.className = 'activity-quiz-text activity-cloze-text';
    p.passage.split(/(\{\{\d+\}\})/).forEach(function (chunk) {
      const m = chunk.match(/^\{\{(\d+)\}\}$/);
      if (!m) {
        if (chunk) para.appendChild(document.createTextNode(chunk));
        return;
      }
      const n = Number(m[1]);
      const ans = p.answers[n - 1];
      const f = state.filled[n - 1];
      const userWord = f ? f.word : '';
      const ok = userWord === ans;
      const span = document.createElement('span');
      if (ok) {
        span.className = 'cloze-blank ok';
        span.textContent = ans;
        para.appendChild(span);
      } else {
        span.className = 'cloze-blank err';
        span.textContent = userWord || '(未填)';
        para.appendChild(span);
        const ansSpan = document.createElement('span');
        ansSpan.className = 'cloze-answer';
        ansSpan.textContent = ans;
        para.appendChild(ansSpan);
      }
    });
    els.body.appendChild(para);

    const note = document.createElement('p');
    note.className = 'activity-note ' + (right === p.answers.length ? 'good' : '');
    note.textContent = '答对 ' + right + ' / ' + p.answers.length + ' 空。' +
      (right === p.answers.length ? ' 全对！' : ' 绿色为正确答案。');
    els.body.appendChild(note);

    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'activity-btn';
    again.textContent = '再来一段';
    again.addEventListener('click', function () { renderCloze(act, act.passages); });
    els.body.appendChild(again);

    showResult('选词填空完成！答对 ' + right + ' / ' + p.answers.length + ' 空。', true, p.vocab);
  }

  function renderCountdown(act) {
    const progress = document.createElement('div');
    progress.className = 'activity-progress';
    const bar = document.createElement('i');
    progress.appendChild(bar);
    const note = document.createElement('p');
    note.className = 'activity-note';
    note.textContent = '洗衣机运转中…';
    els.body.appendChild(progress);
    els.body.appendChild(note);

    state.left = act.seconds;
    timer = setInterval(function () {
      state.left -= 1;
      bar.style.width = ((act.seconds - state.left) / act.seconds) * 100 + '%';
      if (state.left <= 0) {
        clearInterval(timer);
        note.textContent = act.doneText;
        showResult(act.doneText, true);
        els.done.textContent = '去晾衣服';
        if (act.after) state.after = act.after;
      }
    }, 1000);
  }

  /* ---------- 绿植浇水（两步） ---------- */
  function handleKettle() {
    if (hasKettle) {
      if (ctx && ctx.toast) ctx.toast('水壶已经拿在手里了，去给绿植浇水吧。');
      return true;
    }
    hasKettle = true;
    if (ctx && ctx.toast) ctx.toast('你拿起了浇水壶，去给客厅的绿植浇浇水吧。');
    return true;
  }

  function handlePlant() {
    ensureEls();
    if (!hasKettle) {
      if (ctx && ctx.toast) ctx.toast('叶子有点发黄发蔫了……先去客厅茶几上拿浇水壶吧。');
      return true;
    }
    if (window.Cinema && window.Cinema.openPlant) {
      window.Cinema.openPlant();
      return true;
    }
    hasKettle = false;
    openActivity('plant');
    return true;
  }


  function renderPlant() {
    els.body.innerHTML = '';
    const custom = activeActivities().plant || {};
    const note = document.createElement('p');
    note.className = 'activity-note good';
    note.textContent = custom.doneText
      || '浇好了！清清的水流进土里，叶子舒展开来——你顺手记住了 moisture 和 flourish。';
    els.body.appendChild(note);
    state.done = true;
    collect(custom.vocab || ['moisture', 'flourish', 'sprinkle']);
  }

  /* ---------- 对外接口 ---------- */
  function handle(propId) {
    ensureEls();
    if (!els.modal) return false;
    if (propId === 'kettle') return handleKettle();
    if (/^plant/.test(propId)) return handlePlant();
    if (propId === 'wardrobe') {
      if (window.Cinema && window.Cinema.openWardrobe) {
        window.Cinema.openWardrobe();
        return true;
      }
      return false;
    }
    if (propId === 'counter') {
      if (window.Cinema && window.Cinema.openDishes) {
        window.Cinema.openDishes();
        return true;
      }
      return false;
    }
    if (!activityFor(propId)) return false;
    // 厨房桌上摆着做好的菜：先端起来，再去餐桌放下
    if (propId === 'kitchen-table' && window.DormTalk && window.DormTalk.getDish) {
      const dish = window.DormTalk.getDish();
      if (dish && dish.id && dish.stage === 'kitchen') {
        if (window.DormTalk.setDish) window.DormTalk.setDish('carried', dish.id);
        if (ctx && ctx.toast) ctx.toast('端起了「' + dish.meta.name + '」，去客厅餐桌放下');
        return true;
      }
    }
    openActivity(propId);
    return true;
  }

  function init(context) {
    ctx = context || {};
    ensureEls();
    if (!els.modal) return;

    els.close.addEventListener('click', closeActivity);
    els.done.addEventListener('click', function () {
      const after = state.after;
      closeActivity();
      if (after === 'wardrobe' && window.Cinema && window.Cinema.openWardrobe) {
        window.Cinema.openWardrobe();
      }
    });
    els.modal.addEventListener('click', function (event) {
      if (event.target === els.modal) closeActivity();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || !els.modal || els.modal.hidden) return;
      event.stopPropagation();
      closeActivity();
    }, true);
  }


  window.PropActivities = {
    init: init,
    handle: handle,
    hasKettle: function () { return !!hasKettle; },
    finishPlant: function () { hasKettle = false; },
    isBusy: function () {
      ensureEls();
      return !!(els.modal && !els.modal.hidden);
    }
  };
})();