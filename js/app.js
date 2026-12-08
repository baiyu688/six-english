/* 应用层：把探索世界与六级对话、词汇、语音、大模型连接起来 */
(function () {
  const $ = function (id) { return document.getElementById(id); };

  const els = {
    shell: $('gameShell'),
    canvas: $('worldCanvas'),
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
    toast: $('toast')
  };

  const STORY = window.DORM.story;
  const CJK_RE = /[\u4e00-\u9fff]/;

  const state = {
    beatIndex: 0,
    turns: 0,
    fallbackCursor: 0,
    busy: false,
    speakOn: true,
    history: [],
    started: false,
    drawerOpen: false,
    pausedByModal: false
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
    els.goalLabel.textContent = '走近 Emma，开始今天的对话';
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
      enterBeat(0);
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
      game.playDoorOpen(showCampus);
      return;
    }
    if (target.type === 'prop' && target.prop) {
      toast(target.prop.inspect);
    }
  }

  function showCampus() {
    els.campusOverlay.hidden = false;
    requestAnimationFrame(function () {
      els.campusOverlay.classList.add('show');
    });
  }

  function returnToDorm() {
    els.campusOverlay.classList.remove('show');
    setTimeout(function () { els.campusOverlay.hidden = true; }, 320);
    game.closeDoor();
    game.teleportDoor();
    game.setMode('explore');
    toast('回到宿舍 302，继续和 Emma 聊聊吧');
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
      if (!els.campusOverlay.hidden) return;
      if (state.drawerOpen) closeDialogue();
    });

    els.restartBtn.addEventListener('click', function () {
      if (state.busy) return;
      const ok = window.confirm('重新开始？当前对话记录会清空，角色回到宿舍门口。');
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
      game.closeDoor();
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
      toast('已回到初始状态，走近 Emma 开始对话');
    });
  }

  function init() {
    window.LLM.load();
    loadSpeakPreference();

    game = new window.DormGame(els.canvas, {
      onPrompt: onPrompt,
      onInteract: onInteract
    });
    game.start();
    game.setNpcHint(true);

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
      toast('用 WASD 走近 Emma，按 E 开始对话');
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
    init();
  });
})();
