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
      kind: 'pick2',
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
    dining: {
      title: '餐桌 · 晚饭',
      sub: '今晚吃什么好？',
      kind: 'choice',
      vocab: ['delivery', 'nutritious', 'dining'],
      options: [
        { label: '点外卖', result: '外卖 30 分钟送达——等餐的时间把 delivery 和 order 都练了一遍。' },
        { label: '自己做 pasta', result: '厨房飘香，Emma 出来蹭饭，还夸你煮的意面 nutritious。' },
        { label: '和室友一起吃', together: true, result: '' }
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
    // 渲染异常时自动收起弹框并恢复游戏，避免「点不动」卡死
    try {
      if (act.kind === 'choice') renderChoice(act);
      else if (act.kind === 'pick2') renderPick2(act);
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
    clearInterval(timer);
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

  /* ---------- 各类互动渲染 ---------- */
  function renderChoice(act) {
    act.options.forEach(function (opt) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'activity-btn';
      btn.textContent = opt.label;
      btn.addEventListener('click', function () {
        els.body.querySelectorAll('.activity-btn').forEach(function (b) { b.disabled = true; });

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