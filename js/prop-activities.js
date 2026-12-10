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
      sub: '看一段校园新闻，回答 3 个问题。',
      kind: 'quiz',
      vocab: ['broadcast', 'headline', 'current'],
      questions: [
        {
          text: 'Campus residents will get a new laundry room next month.',
          q: 'When will the new laundry room open?',
          options: ['This week', 'Next month', 'Next semester'],
          answer: 1
        },
        {
          text: 'The canteen now serves breakfast until ten in the morning.',
          q: 'Until when is breakfast served?',
          options: ['Until 8:00', 'Until 9:00', 'Until 10:00'],
          answer: 2
        },
        {
          text: 'Students are invited to join the language exchange on Friday evening.',
          q: 'When is the language exchange?',
          options: ['Friday evening', 'Friday noon', 'Saturday evening'],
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
      title: '沙发 · 放松',
      sub: '窝在沙发刷剧，把这句台词补全：',
      kind: 'fill',
      vocab: ['lounge', 'leisure', 'couch'],
      text: 'After a long week, I just want to ____ on the couch and watch a series.',
      options: ['lounge', 'sprint', 'negotiate'],
      answer: 0,
      doneText: 'lounge——懒洋洋地待着，正合适这个周末。'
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
          if (!(window.Cinema && window.Cinema.openDining)) {
            showResult(opt.result || '两个人一起吃了顿热闹的晚饭。', true);
            return;
          }
          closeActivity();
          if (game && game.walkEmmaTo) {
            if (ctx && ctx.toast) ctx.toast('Emma 正从房间走过来…');
            game.walkEmmaTo(1440, 1600, function () {
              window.Cinema.openDining(function () {
                if (game.resetEmmaHome) game.resetEmmaHome();
              });
            });
          } else {
            window.Cinema.openDining(null);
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
    renderQuizStep(act, questions);
  }

  function renderQuizStep(act, questions) {
    els.body.innerHTML = '';
    if (state.qIndex >= questions.length) {
      showResult('完成！答对 ' + state.qRight + ' / ' + questions.length + ' 题，新闻关键词也记住了。', true);
      return;
    }
    const item = questions[state.qIndex];
    const text = document.createElement('p');
    text.className = 'activity-quiz-text';
    text.textContent = item.text;
    els.body.appendChild(text);

    const q = document.createElement('p');
    q.className = 'activity-quiz-q';
    q.textContent = (state.qIndex + 1) + '. ' + item.q;
    els.body.appendChild(q);

    item.options.forEach(function (opt, index) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'activity-btn';
      btn.textContent = opt;
      btn.addEventListener('click', function () {
        els.body.querySelectorAll('.activity-btn').forEach(function (b) { b.disabled = true; });
        const right = index === item.answer;
        const note = document.createElement('p');
        note.className = 'activity-note ' + (right ? 'good' : 'bad');
        note.textContent = right ? '正确！' : ('不对哦，答案是：' + item.options[item.answer]);
        els.body.appendChild(note);
        if (right) state.qRight += 1;
        setTimeout(function () {
          state.qIndex += 1;
          renderQuizStep(act, questions);
        }, 1100);
      });
      els.body.appendChild(btn);
    });

    const listen = document.createElement('button');
    listen.type = 'button';
    listen.className = 'activity-btn';
    listen.textContent = '🔊 重听播报';
    listen.addEventListener('click', function () { speak(item.text); });
    els.body.appendChild(listen);
    speak(item.text);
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