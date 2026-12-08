/* 应用层：把探索世界与六级对话、词汇、语音、大模型连接起来 */
(function () {
  const $ = function (id) { return document.getElementById(id); };

  const els = {
    shell: $('gameShell'),
    canvas: $('worldCanvas'),
    locKicker: document.querySelector('.loc-kicker'),
    chapterLabel: $('chapterLabel'),
    goalLabel: $('goalLabel'),
    interactPrompt: $('interactPrompt'),
    interactLabel: $('interactLabel'),
    drawer: $('dialogueDrawer'),
    drawerScrim: $('drawerScrim'),
    closeDrawer: $('closeDrawer'),
    messages: $('messages'),
    coachHint: $('coachHint'),
    wordChips: $('wordChips'),
    suggestions: $('suggestions'),
    composer: $('composer'),
    input: $('input'),
    micBtn: $('micBtn'),
    liveCaption: $('liveCaption'),
    engineBadge: $('engineBadge'),
    speakBtn: $('speakBtn'),
    settingsBtn: $('settingsBtn'),
    restartBtn: $('restartBtn'),
    settingsModal: $('settingsModal'),
    closeSettings: $('closeSettings'),
    llmEnabled: $('llmEnabled'),
    llmBase: $('llmBase'),
    llmKey: $('llmKey'),
    llmModel: $('llmModel'),
    saveLlm: $('saveLlm'),
    resetLlm: $('resetLlm'),
    campusOverlay: $('campusOverlay'),
    campusReturn: $('campusReturn'),
    wordBookBtn: $('wordBookBtn'),
    wordBookModal: $('wordBookModal'),
    closeWordBook: $('closeWordBook'),
    wordBookCount: $('wordBookCount'),
    wordBookCountLabel: $('wordBookCountLabel'),
    wordBookSub: $('wordBookSub'),
    wordBookSaveName: $('wordBookSaveName'),
    wordBookModes: $('wordBookModes'),
    wordBookViews: $('wordBookViews'),
    wordBookStats: $('wordBookStats'),
    wordBookProgress: $('wordBookProgress'),
    wordBookProgressBar: $('wordBookProgressBar'),
    wordBookProgressText: $('wordBookProgressText'),
    allWordList: $('allWordList'),
    wordBookList: $('wordBookList'),
    wordBookHint: $('wordBookHint'),
    clearWordBook: $('clearWordBook'),
    wordBookDone: $('wordBookDone'),
    saveTag: $('saveTag'),
    toast: $('toast')
  };

  const STORY = window.DORM.story;
  const CJK_RE = /[\u4e00-\u9fff]/;
  const Store = window.DormStore;

  const state = {
    beatIndex: 0,
    turns: 0,
    fallbackCursor: 0,
    busy: false,
    speakOn: true,
    history: [],
    started: false,
    drawerOpen: false,
    pausedByModal: false,
    collected: {},
    slot: 1,
    record: null,
    wordMode: 'none',
    wordView: 'collected'
  };

  let game = null;
  let recognition = null;
  let dictating = false;
  let sendAfterVoice = false;
  let toastTimer = 0;

  /* ---------- 工具 ---------- */
  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function toast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.remove('show'); }, 2500);
  }

  function scrollBottom() {
    els.messages.scrollTop = els.messages.scrollHeight;
  }

  function setBusy(busy) {
    state.busy = busy;
    els.input.disabled = busy;
    els.micBtn.disabled = busy || !recognition;
    const send = els.composer.querySelector('.send-btn');
    if (send) send.disabled = busy;
  }

  function setInitialHUD() {
    const beat = STORY[0];
    els.chapterLabel.textContent = 'CH ' + beat.chapter + ' · ' + beat.title;
    els.goalLabel.textContent = '先熟悉合租公寓，去敲 Emma 的房门';
  }

  function updateHUD() {
    const beat = STORY[state.beatIndex];
    els.chapterLabel.textContent = 'CH ' + beat.chapter + ' · ' + beat.title;
    els.goalLabel.textContent = beat.goal;
  }

  function refreshCoach() {
    const beat = STORY[state.beatIndex];
    const hints = beat.hints.map(function (hint) {
      const zh = window.CET6.words[hint] || '';
      return '<b>' + hint + '</b><em>' + zh + '</em>';
    }).join('<span class="hint-sep">·</span>');
    els.coachHint.innerHTML = '试着用上 ' + hints;
    els.suggestions.innerHTML = beat.suggestions.map(function (text) {
      return '<button type="button" class="sug-chip">' + window.CET6.escapeHtml(text) + '</button>';
    }).join('');
  }

  function updateWordStrip(words) {
    if (!words || !words.length) {
      els.wordChips.innerHTML = '<span class="word-empty">先和 Emma 聊两句…</span>';
      return;
    }
    els.wordChips.innerHTML = words.map(function (w) {
      return '<button type="button" class="word-chip" data-word="' + window.CET6.escapeHtml(w.word) + '" title="点击听发音">' +
        '<b>' + window.CET6.escapeHtml(w.word) + '</b>' + window.CET6.escapeHtml(w.zh) + '</button>';
    }).join('');
  }

  function appendChapterSeparator(beat) {
    const div = document.createElement('div');
    div.className = 'chapter-sep';
    const span = document.createElement('span');
    span.textContent = 'CH ' + beat.chapter + ' · ' + beat.title;
    div.appendChild(span);
    els.messages.appendChild(div);
    scrollBottom();
  }

  /* ---------- 词汇本：属于当前存档位，与 2D / 对话进度一起保存 ---------- */
  let saveTimer = 0;

  function scheduleSave() {
    if (!Store || !state.record) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(flushRecord, 600);
  }

  function flushRecord() {
    if (!Store || !state.record) return;
    state.record.words = state.collected;
    state.record.dialogue = {
      beatIndex: state.beatIndex,
      started: state.started,
      turns: state.turns
    };
    Store.save(state.slot, state.record);
  }

  function persistCollectedWords() {
    if (!state.record) return;
    state.record.words = state.collected;
    scheduleSave();
  }

  function collectWords(words) {
    if (!words || !words.length) return;
    let changed = false;
    words.forEach(function (w) {
      if (!w || !w.word) return;
      const key = String(w.word).toLowerCase();
      const existing = state.collected[key];
      if (existing) {
        existing.count += 1;
        if (w.zh && !existing.zh) existing.zh = w.zh;
      } else {
        state.collected[key] = { word: w.word, zh: w.zh || '', count: 1 };
      }
      changed = true;
    });
    if (changed) {
      persistCollectedWords();
      if (els.wordBookModal && !els.wordBookModal.hidden) renderWordBook();
    }
  }

  function sortedCollected() {
    return Object.keys(state.collected)
      .map(function (key) { return state.collected[key]; })
      .sort(function (a, b) {
        return (b.count - a.count) || a.word.localeCompare(b.word);
      });
  }

  function removeCollectedWord(word) {
    const key = String(word).toLowerCase();
    const entry = state.collected[key];
    if (!entry) return;
    delete state.collected[key];
    persistCollectedWords();
    renderWordBook();
    toast('已从存档位 ' + state.slot + ' 的单词本删去 ' + entry.word);
  }

  const AUDIO_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
    '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/>' +
    '<path d="M16.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
  '</svg>';

  function renderWordBook() {
    const isAll = state.wordView === 'all';
    els.wordBookSub.textContent = '单词本跟随当前存档位：与对话进度、横版位置一起写入同一个存档。';
    if (els.wordBookSaveName) els.wordBookSaveName.textContent = '存档位 ' + state.slot;

    Array.prototype.forEach.call(document.querySelectorAll('.wb-view'), function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-view') === state.wordView);
    });

    els.wordBookModes.hidden = isAll;
    if (els.wordBookStats) els.wordBookStats.hidden = isAll;
    els.wordBookProgress.hidden = !isAll;
    els.wordBookList.hidden = isAll;
    els.allWordList.hidden = !isAll;
    if (els.clearWordBook) els.clearWordBook.hidden = isAll;

    els.wordBookHint.textContent = isAll
      ? '需要背诵的全部六级词汇都在这里（按字母排序）：绿色标记的词已在对话中触发过，点击喇叭听发音。'
      : '遮英猜中：看中文想英文；遮中猜英：看英文想中文。点击卡片揭晓，点 × 删去不熟的词。';

    if (isAll) renderAllWords(); else renderCollectedList();
  }

  function renderCollectedList() {
    const list = sortedCollected();
    els.wordBookCount.textContent = String(list.length);
    els.wordBookCountLabel.textContent = '存档位 ' + state.slot + ' · 已触发单词';

    Array.prototype.forEach.call(document.querySelectorAll('.wb-mode'), function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-mode') === state.wordMode);
    });

    if (!list.length) {
      els.wordBookList.innerHTML = '<p class="wordbook-empty">存档位 ' + state.slot + ' 还没有触发任何六级词，和 Emma 用英文聊聊试试吧。</p>';
      return;
    }

    const modeClass = state.wordMode === 'none' ? '' : ' ' + state.wordMode;
    els.wordBookList.innerHTML = list.map(function (item) {
      const word = window.CET6.escapeHtml(item.word);
      const zh = window.CET6.escapeHtml(item.zh || '释义待补充');
      return '<div class="wordbook-item' + modeClass + '" data-word="' + word + '" role="button" tabindex="0" aria-label="' + word + '，点击揭晓">' +
        '<span class="wb-pair">' +
          '<b class="wb-word">' + word + '</b>' +
          '<em class="wb-zh">' + zh + '</em>' +
          '<span class="wb-cover wb-cover-word">英文 · 点按揭晓</span>' +
          '<span class="wb-cover wb-cover-zh">中文 · 点按揭晓</span>' +
        '</span>' +
        '<i class="wb-count">×' + item.count + '</i>' +
        '<button class="wb-audio" type="button" aria-label="朗读 ' + word + '">' + AUDIO_SVG + '</button>' +
        '<button class="wb-del" type="button" aria-label="删去 ' + word + '">×</button>' +
      '</div>';
    }).join('');
  }

  /* 全部六级词汇汇总：词库按字母排序，已触发的词绿色高亮并显示次数 */
  function renderAllWords() {
    const words = window.CET6.words;
    const keys = Object.keys(words).sort(function (a, b) { return a.localeCompare(b); });
    const hit = keys.filter(function (key) { return state.collected[key]; }).length;

    els.wordBookProgressText.textContent = '已触发 ' + hit + ' / 共 ' + keys.length + ' 词';
    els.wordBookProgressBar.style.width = keys.length ? ((hit / keys.length) * 100).toFixed(1) + '%' : '0%';

    if (!keys.length) {
      els.allWordList.innerHTML = '<p class="wordbook-empty">词库为空。</p>';
      return;
    }

    els.allWordList.innerHTML = keys.map(function (key) {
      const entry = state.collected[key];
      const word = window.CET6.escapeHtml(key);
      const zh = window.CET6.escapeHtml(words[key] || (entry && entry.zh) || '六级词汇');
      return '<div class="wordbook-item all' + (entry ? ' hit' : '') + '" data-word="' + word + '">' +
        '<span class="wb-pair">' +
          '<b class="wb-word">' + word + '</b>' +
          '<em class="wb-zh">' + zh + '</em>' +
        '</span>' +
        (entry ? '<i class="wb-count">×' + entry.count + '</i>' : '') +
        '<button class="wb-audio" type="button" aria-label="朗读 ' + word + '">' + AUDIO_SVG + '</button>' +
      '</div>';
    }).join('');
  }

  function openWordBook() {
    renderWordBook();
    els.wordBookModal.hidden = false;
    game.setPaused(true);
  }

  function closeWordBook() {
    els.wordBookModal.hidden = true;
    game.setPaused(false);
  }

  function showTyping(show) {
    let node = document.getElementById('typingRow');
    if (show) {
      if (node) return;
      node = document.createElement('div');
      node.className = 'msg npc typing';
      node.id = 'typingRow';
      node.innerHTML = '<div class="msg-avatar">E</div><div class="msg-body"><div class="bubble"><span></span><span></span><span></span></div></div>';
      els.messages.appendChild(node);
      scrollBottom();
    } else if (node) {
      node.remove();
    }
  }

  function addMessage(role, text, extraWords) {
    const result = window.CET6.analyze(text, extraWords || []);
    collectWords(result.words);
    const row = document.createElement('div');
    row.className = 'msg ' + role;

    if (role === 'npc') {
      const avatar = document.createElement('div');
      avatar.className = 'msg-avatar';
      avatar.textContent = 'E';
      row.appendChild(avatar);
    }

    const body = document.createElement('div');
    body.className = 'msg-body';

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.innerHTML = result.html;
    body.appendChild(bubble);

    if (role === 'npc') {
      const foot = document.createElement('div');
      foot.className = 'msg-foot';

      const replay = document.createElement('button');
      replay.type = 'button';
      replay.className = 'speak-mini';
      replay.textContent = '重听';
      replay.addEventListener('click', function () { speak(text, true); });
      foot.appendChild(replay);

      result.words.forEach(function (w) {
        const chip = document.createElement('span');
        chip.className = 'mini-word';
        chip.innerHTML = '<b>' + window.CET6.escapeHtml(w.word) + '</b> ' + window.CET6.escapeHtml(w.zh);
        foot.appendChild(chip);
      });

      body.appendChild(foot);
      if (result.words.length) updateWordStrip(result.words);
    } else if (result.words.length) {
      const meta = document.createElement('div');
      meta.className = 'msg-meta';
      meta.textContent = '用上了 ' + result.words.length + ' 个六级词';
      body.appendChild(meta);
    }

    row.appendChild(body);
    els.messages.appendChild(row);
    scrollBottom();
  }

  async function npcSay(text, extraWords) {
    showTyping(true);
    await wait(400 + Math.min(1000, text.length * 8));
    showTyping(false);
    addMessage('npc', text, extraWords);
    state.history.push({ role: 'npc', content: text });
    speak(text);
    await wait(230);
  }

  async function sayLines(lines) {
    setBusy(true);
    for (let i = 0; i < lines.length; i++) {
      await npcSay(lines[i]);
    }
    setBusy(false);
  }

  /* ---------- 朗读 ---------- */
  function speak(text, force) {
    if ((!state.speakOn && !force) || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(String(text).replace(/\s+/g, ' ').trim());
      utter.lang = 'en-US';
      utter.rate = 0.96;
      utter.pitch = 1.04;
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(function (v) {
        return /^en[-_]US/i.test(v.lang) && /female|samantha|ava|jenny|aria|zira/i.test(v.name);
      }) || voices.find(function (v) { return /^en/i.test(v.lang); });
      if (preferred) utter.voice = preferred;
      window.speechSynthesis.speak(utter);
    } catch (err) { /* 忽略合成异常 */ }
  }

  /* ---------- 对话流程 ---------- */
  function openDialogue() {
    if (state.drawerOpen) return;
    state.drawerOpen = true;
    els.drawer.classList.add('open');
    els.drawer.setAttribute('aria-hidden', 'false');
    els.drawerScrim.classList.add('show');
    els.shell.classList.add('drawer-open');
    els.interactPrompt.hidden = true;
    game.setMode('dialog');

    if (!state.started) {
      state.started = true;
      game.setNpcHint(false);
      enterBeat(Math.min(state.beatIndex || 0, STORY.length - 1));
    } else {
      refreshCoach();
      scrollBottom();
    }
  }

  function closeDialogue() {
    if (!state.drawerOpen) return;
    state.drawerOpen = false;
    els.drawer.classList.remove('open');
    els.drawer.setAttribute('aria-hidden', 'true');
    els.drawerScrim.classList.remove('show');
    els.shell.classList.remove('drawer-open');

    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (dictating && recognition) {
      try { recognition.stop(); } catch (err) { /* noop */ }
    }

    game.setMode('explore');
  }

  function enterBeat(index) {
    state.beatIndex = index;
    state.turns = 0;
    state.fallbackCursor = 0;
    const beat = STORY[index];
    updateHUD();
    refreshCoach();
    appendChapterSeparator(beat);
    scheduleSave();
    sayLines(beat.enter);
  }

  function keywordHit(text, key) {
    if (/^[a-zA-Z][a-zA-Z ]*$/.test(key)) {
      const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp('\\b' + escaped + '\\b', 'i').test(text);
    }
    return text.indexOf(key) !== -1;
  }

  function shouldAdvance(text) {
    if (state.beatIndex >= STORY.length - 1) return false;
    if (state.turns >= 2) return true;
    const beat = STORY[state.beatIndex];
    return beat.advance.some(function (key) { return keywordHit(text, key); });
  }

  async function advanceBeat() {
    state.beatIndex += 1;
    state.turns = 0;
    state.fallbackCursor = 0;
    const beat = STORY[state.beatIndex];
    updateHUD();
    refreshCoach();
    appendChapterSeparator(beat);
    scheduleSave();
    await sayLines(beat.enter);
    refreshCoach();
  }

  async function localReply(text) {
    const beat = STORY[state.beatIndex];
    let line = '';

    const matched = beat.replies.find(function (r) {
      return r.k.some(function (key) { return keywordHit(text, key); });
    });

    if (matched) {
      line = matched.t;
    } else {
      line = beat.fallback[state.fallbackCursor % beat.fallback.length];
      state.fallbackCursor += 1;
      if (state.turns >= 1 && beat.nudge) line = line + ' ' + beat.nudge;
    }

    await sayLines([line]);
  }

  async function llmReply() {
    const beat = STORY[state.beatIndex];
    setBusy(true);
    showTyping(true);

    try {
      const res = await window.LLM.chat({
        history: state.history,
        chapter: 'CH ' + beat.chapter + ' — ' + beat.title,
        hints: beat.hints.map(function (w) {
          return w + ' (' + (window.CET6.words[w] || '') + ')';
        }).join(', ')
      });
      showTyping(false);
      addMessage('npc', res.reply, res.words);
      state.history.push({ role: 'npc', content: res.reply });
      speak(res.reply);
      await wait(220);
    } catch (err) {
      showTyping(false);
      toast('大模型调用失败，已回退本地对话');
      const fallbackBeat = STORY[state.beatIndex];
      const last = state.history.length ? String(state.history[state.history.length - 1].content) : '';
      let line = fallbackBeat.fallback[state.fallbackCursor % fallbackBeat.fallback.length];
      state.fallbackCursor += 1;
      const matched = fallbackBeat.replies.find(function (r) {
        return r.k.some(function (key) { return keywordHit(last, key); });
      });
      if (matched) line = matched.t;
      await npcSay(line);
    } finally {
      setBusy(false);
    }
  }

  async function handleUser(text) {
    const content = String(text || '').trim();
    if (!content || state.busy || !state.drawerOpen) return;

    els.input.value = '';
    addMessage('user', content);
    state.history.push({ role: 'user', content: content });

    if (CJK_RE.test(content)) {
      await sayLines([window.DORM.chineseReply]);
      refreshCoach();
      return;
    }

    const beat = STORY[state.beatIndex];
    const hintWord = beat.hints[0];
    const usedWords = window.CET6.analyze(content).words;
    const usedHint = usedWords.some(function (w) { return w.word === hintWord; });

    if (shouldAdvance(content)) {
      await advanceBeat();
      if (usedHint) toast('用上了目标词 ' + hintWord + '，很自然！');
      return;
    }

    if (window.LLM.isReady()) {
      await llmReply();
    } else {
      await localReply(content);
    }

    state.turns += 1;
    refreshCoach();
    if (usedHint) toast('用上了目标词 ' + hintWord + '，很自然！');
  }

  /* ---------- 场景交互 ---------- */
  function onPrompt(target) {
    if (!target || state.drawerOpen) {
      els.interactPrompt.hidden = true;
      return;
    }
    els.interactLabel.textContent = target.label;
    els.interactPrompt.hidden = false;
  }

  function onInteract(target) {
    if (!target) return;
    if (target.type === 'npc') {
      openDialogue();
      return;
    }
    if (target.type === 'door') {
      els.interactPrompt.hidden = true;
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      const door = target.door;
      if (!door) return;

      if (door.kind !== 'exit' && game.isDoorOpen(door.id)) {
        game.closeDoorById(door.id);
        toast('已关上房门');
        return;
      }

      if (door.kind === 'roommate') {
        toast('咚咚咚…');
        game.knockDoor(door.id, function () {
          openDialogue();
          toast('Emma：请进，门没锁。');
        });
      } else if (door.kind === 'exit') {
        game.openDoor(door.id, showCampus);
      } else {
        game.openDoor(door.id);
      }
      return;
    }
    if (target.type === 'prop' && target.prop) {
      toast(target.prop.inspect);
    }
  }

  function showCampus() {
    game.setPaused(true);
    els.campusOverlay.hidden = false;
    requestAnimationFrame(function () {
      els.campusOverlay.classList.add('show');
    });
  }

  function returnToDorm() {
    els.campusOverlay.classList.remove('show');
    setTimeout(function () { els.campusOverlay.hidden = true; }, 320);
    game.closeAllDoors();
    game.teleportDoor();
    game.setPaused(false);
    game.setMode('explore');
    toast('回到合租公寓，继续和 Emma 聊聊吧');
  }

  /* ---------- 语音识别 ---------- */
  function setupRecognition() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      els.micBtn.disabled = true;
      els.micBtn.title = '当前浏览器不支持语音识别，请使用 Chrome 或 Edge';
      return;
    }

    recognition = new SR();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = function () {
      dictating = true;
      sendAfterVoice = false;
      els.micBtn.classList.add('recording');
      els.micBtn.setAttribute('aria-label', '停止录音');
      els.liveCaption.hidden = true;
    };

    recognition.onresult = function (event) {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += transcript;
        else interim += transcript;
      }
      const preview = (finalText || interim).trim();
      if (preview) {
        els.liveCaption.hidden = false;
        els.liveCaption.textContent = preview;
      }
      if (finalText.trim()) {
        els.input.value = finalText.trim();
        sendAfterVoice = true;
        try { recognition.stop(); } catch (err) { /* noop */ }
      }
    };

    recognition.onerror = function (event) {
      const map = {
        'not-allowed': '麦克风权限被拒绝，请在浏览器设置中允许访问',
        'service-not-allowed': '当前环境不允许使用语音识别',
        'no-speech': '没有听到声音，请再试一次',
        network: '语音识别服务网络异常，请检查网络',
        'audio-capture': '未检测到麦克风设备'
      };
      toast(map[event.error] || ('语音识别异常：' + event.error));
      els.liveCaption.hidden = true;
    };

    recognition.onend = function () {
      dictating = false;
      els.micBtn.classList.remove('recording');
      els.micBtn.setAttribute('aria-label', '语音输入');
      setTimeout(function () { els.liveCaption.hidden = true; }, 400);

      if (sendAfterVoice && els.input.value.trim() && !state.busy && state.drawerOpen) {
        sendAfterVoice = false;
        const text = els.input.value;
        els.input.value = '';
        handleUser(text);
      }
    };
  }

  function toggleMic() {
    if (!recognition) {
      toast('当前浏览器不支持语音识别，请使用 Chrome 或 Edge');
      return;
    }
    if (!state.drawerOpen) return;
    if (dictating) {
      try { recognition.stop(); } catch (err) { /* noop */ }
      return;
    }
    if (state.busy) return;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    try { recognition.start(); } catch (err) { toast('语音识别启动失败，请稍后再试'); }
  }

  /* ---------- 设置 ---------- */
  function updateEngineBadge() {
    const ready = window.LLM.isReady();
    els.engineBadge.textContent = ready ? '大模型已连接' : '本地引擎';
    els.engineBadge.classList.toggle('live', ready);
  }

  function fillSettings() {
    const cfg = window.LLM.getConfig();
    els.llmEnabled.checked = !!cfg.enabled;
    els.llmBase.value = cfg.baseUrl || '';
    els.llmKey.value = cfg.apiKey || '';
    els.llmModel.value = cfg.model || '';
  }

  function openSettings() {
    fillSettings();
    state.pausedByModal = true;
    game.setPaused(true);
    els.settingsModal.hidden = false;
  }

  function closeSettings() {
    els.settingsModal.hidden = true;
    state.pausedByModal = false;
    game.setPaused(false);
  }

  function saveSettings() {
    window.LLM.save({
      enabled: els.llmEnabled.checked,
      baseUrl: els.llmBase.value.trim() || window.LLM.defaults.baseUrl,
      apiKey: els.llmKey.value.trim(),
      model: els.llmModel.value.trim() || window.LLM.defaults.model
    });
    updateEngineBadge();
    closeSettings();
    toast(window.LLM.isReady() ? '大模型已启用，Emma 的回复将由 AI 生成' : '已切换回本地对话引擎');
  }

  /* ---------- 读取当前存档位：角色 / 单词本 / 对话进度同属一个存档 ---------- */
  async function loadActiveSave() {
    if (!Store) return;

    state.slot = Store.activeSlot();
    state.record = (await Store.loadSlot(state.slot)) || Store.emptyRecord('female');

    if (game && typeof game.setGender === 'function' && state.record.gender) {
      game.setGender(state.record.gender);
    }

    state.collected = state.record.words || {};

    if (els.saveTag) {
      els.saveTag.textContent = '存档位 ' + state.slot;
      els.saveTag.title = '切换存档请回到首页';
    }
    if (els.wordBookSaveName) els.wordBookSaveName.textContent = '存档位 ' + state.slot;
    if (els.wordBookCountLabel) els.wordBookCountLabel.textContent = '存档位 ' + state.slot + ' · 已触发单词';

    const savedBeat = state.record.dialogue ? Number(state.record.dialogue.beatIndex) : 0;
    if (Number.isFinite(savedBeat) && savedBeat > 0) {
      state.beatIndex = Math.min(savedBeat, STORY.length - 1);
      updateHUD();
      refreshCoach();
    }

    if (els.wordBookModal && !els.wordBookModal.hidden) renderWordBook();
  }

  /* ---------- 初始化 ---------- */
  function loadSpeakPreference() {
    try {
      const saved = localStorage.getItem('cet6-dorm-speak');
      state.speakOn = saved !== 'off';
    } catch (err) {
      state.speakOn = true;
    }
    els.speakBtn.textContent = '朗读：' + (state.speakOn ? '开' : '关');
    els.speakBtn.setAttribute('aria-pressed', String(state.speakOn));
    els.speakBtn.classList.toggle('active', state.speakOn);
  }

  function bindEvents() {
    els.composer.addEventListener('submit', function (event) {
      event.preventDefault();
      handleUser(els.input.value);
    });

    els.micBtn.addEventListener('click', toggleMic);
    els.closeDrawer.addEventListener('click', closeDialogue);
    els.drawerScrim.addEventListener('click', closeDialogue);

    els.interactPrompt.addEventListener('click', function () {
      game.triggerInteract();
    });

    els.speakBtn.addEventListener('click', function () {
      state.speakOn = !state.speakOn;
      els.speakBtn.textContent = '朗读：' + (state.speakOn ? '开' : '关');
      els.speakBtn.setAttribute('aria-pressed', String(state.speakOn));
      els.speakBtn.classList.toggle('active', state.speakOn);
      try { localStorage.setItem('cet6-dorm-speak', state.speakOn ? 'on' : 'off'); } catch (err) { /* noop */ }
      if (!state.speakOn && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    });

    els.settingsBtn.addEventListener('click', openSettings);
    els.closeSettings.addEventListener('click', closeSettings);
    els.drawerScrim.addEventListener('click', function () {
      if (state.drawerOpen) closeDialogue();
    });
    els.saveLlm.addEventListener('click', saveSettings);
    els.resetLlm.addEventListener('click', function () {
      const d = window.LLM.defaults;
      els.llmEnabled.checked = d.enabled;
      els.llmBase.value = d.baseUrl;
      els.llmKey.value = '';
      els.llmModel.value = d.model;
    });

    els.settingsModal.addEventListener('click', function (event) {
      if (event.target === els.settingsModal) closeSettings();
    });

    els.wordBookBtn.addEventListener('click', openWordBook);
    els.closeWordBook.addEventListener('click', closeWordBook);
    els.wordBookDone.addEventListener('click', closeWordBook);
    els.wordBookModal.addEventListener('click', function (event) {
      if (event.target === els.wordBookModal) closeWordBook();
    });
    els.wordBookModes.addEventListener('click', function (event) {
      const btn = event.target.closest('.wb-mode');
      if (!btn) return;
      const mode = btn.getAttribute('data-mode');
      if (mode === state.wordMode) return;
      state.wordMode = mode;
      renderWordBook();
    });
    els.wordBookViews.addEventListener('click', function (event) {
      const btn = event.target.closest('.wb-view');
      if (!btn) return;
      const view = btn.getAttribute('data-view');
      if (view === state.wordView) return;
      state.wordView = view;
      renderWordBook();
    });
    els.allWordList.addEventListener('click', function (event) {
      const item = event.target.closest('.wordbook-item');
      if (!item) return;
      speak(item.getAttribute('data-word'), true);
    });
    els.wordBookList.addEventListener('click', function (event) {
      const item = event.target.closest('.wordbook-item');
      if (!item) return;
      const word = item.getAttribute('data-word');
      if (event.target.closest('.wb-del')) {
        removeCollectedWord(word);
        return;
      }
      if (event.target.closest('.wb-audio')) {
        speak(word, true);
        return;
      }
      if (state.wordMode === 'none') {
        speak(word, true);
      } else {
        item.classList.toggle('revealed');
      }
    });
    els.wordBookList.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const item = event.target.closest('.wordbook-item');
      if (!item || event.target !== item) return;
      event.preventDefault();
      if (state.wordMode === 'none') {
        speak(item.getAttribute('data-word'), true);
      } else {
        item.classList.toggle('revealed');
      }
    });
    els.clearWordBook.addEventListener('click', function () {
      if (!window.confirm('清空存档位 ' + state.slot + ' 的单词本？对话进度和横版位置不受影响。')) return;
      state.collected = {};
      persistCollectedWords();
      renderWordBook();
      toast('存档位 ' + state.slot + ' 的单词本已清空');
    });

    els.campusReturn.addEventListener('click', returnToDorm);

    els.wordChips.addEventListener('click', function (event) {
      const chip = event.target.closest('.word-chip');
      if (chip) speak(chip.getAttribute('data-word'), true);
    });

    els.suggestions.addEventListener('click', function (event) {
      const chip = event.target.closest('.sug-chip');
      if (!chip || state.busy) return;
      els.input.value = chip.textContent;
      els.input.focus();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      if (!els.settingsModal.hidden) {
        closeSettings();
        return;
      }
      if (!els.wordBookModal.hidden) {
        closeWordBook();
        return;
      }
      if (!els.campusOverlay.hidden) return;
      if (state.drawerOpen) closeDialogue();
    });

    els.restartBtn.addEventListener('click', function () {
      if (state.busy) return;
      const ok = window.confirm('重新开始？当前对话记录会清空，角色回到卧室。');
      if (!ok) return;

      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (dictating && recognition) {
        try { recognition.stop(); } catch (err) { /* noop */ }
      }

      els.messages.innerHTML = '';
      state.beatIndex = 0;
      state.turns = 0;
      state.fallbackCursor = 0;
      state.history = [];
      state.started = false;
      state.busy = false;

      closeDialogue();
      game.closeAllDoors();
      game.teleportSpawn();
      game.setMode('explore');
      game.setNpcHint(true);
      game.setPaused(false);
      els.campusOverlay.classList.remove('show');
      els.campusOverlay.hidden = true;

      updateWordStrip([]);
      setInitialHUD();
      refreshCoach();
      setBusy(false);
      if (state.record) {
        state.record.dialogue = { beatIndex: 0, started: false, turns: 0 };
        flushRecord();
      }
      toast('已回到卧室，先去客厅或敲 Emma 的房门吧');
    });
  }

  function init() {
    window.LLM.load();
    loadSpeakPreference();
    if (Store) Store.ensurePlayer();

    game = new window.DormGame(els.canvas, {
      onPrompt: onPrompt,
      onInteract: onInteract,
      onRoom: function (room) {
        if (els.locKicker) els.locKicker.textContent = 'SHARED APARTMENT · ' + room.name;
      }
    });
    game.start();
    game.setNpcHint(true);
    if (els.locKicker) els.locKicker.textContent = 'SHARED APARTMENT · 卧室';
    loadActiveSave();

    buildChapterInitial();
    refreshCoach();
    setBusy(false);
    updateEngineBadge();
    setInitialHUD();

    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = function () {
        window.speechSynthesis.getVoices();
      };
    }

    setTimeout(function () {
      toast('用 WASD 逛逛合租公寓，去敲 Emma 的房门');
    }, 900);
  }

  function buildChapterInitial() {
    els.messages.innerHTML = '';
    updateWordStrip([]);
    setInitialHUD();
    refreshCoach();
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents();
    setupRecognition();

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') flushRecord();
    });
    window.addEventListener('pagehide', flushRecord);

    init();
  });
})();
