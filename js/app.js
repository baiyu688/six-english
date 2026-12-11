/* 应用层：把探索世界与六级对话、词汇、语音、大模型连接起来 */
(function () {
  const $ = function (id) { return document.getElementById(id); };
  const INTRO_KEY = 'dorm302-intro';

  const els = {
    canvas: $('worldCanvas'),
    locKicker: document.querySelector('.loc-kicker'),
    chapterLabel: $('chapterLabel'),
    goalLabel: $('goalLabel'),
    interactPrompt: $('interactPrompt'),
    interactLabel: $('interactLabel'),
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
    roommateModal: $('roommateModal'),
    closeRoommate: $('closeRoommate'),
    roommateDone: $('roommateDone'),
    introModal: $('introModal'),
    closeIntro: $('closeIntro'),
    introLine: $('introLine'),
    introZh: $('introZh'),
    introZhBtn: $('introZhBtn'),
    introEnter: $('introEnter'),
    cineVoiceWarning: $('cineVoiceWarning'),
    cineVoiceWarningText: $('cineVoiceWarningText'),
    voiceMonitor: $('voiceMonitor'),
    voiceStatus: $('voiceStatus'),
    voiceBars: $('voiceBars'),
    voiceTime: $('voiceTime'),
    voiceResult: $('voiceResult'),
    voiceResultIcon: $('voiceResultIcon'),
    voiceResultTitle: $('voiceResultTitle'),
    voiceResultHint: $('voiceResultHint'),
    voiceRetryBtn: $('voiceRetryBtn'),
    toast: $('toast')
  };

  /* ---------- 语言包 ---------- */
  const Language = window.DormLanguage;

  function languagePack() {
    return Language && Language.active ? Language.active() : null;
  }

  /* 引擎直接说出的固定句（开场 / 再次进入）由语言包提供 */
  function chatLine(key) {
    const pack = languagePack();
    const line = pack && pack.chat ? pack.chat[key] : null;
    return line && typeof line === 'object' ? line : null;
  }

  function currentStory() {
    const pack = languagePack();
    if (pack && pack.story && pack.story.length) return pack.story;
    return (window.DORM && window.DORM.story) || [];
  }

  function currentChineseReply() {
    const pack = languagePack();
    return (pack && pack.chineseReply) || (window.DORM && window.DORM.chineseReply) || { en: '', zh: '' };
  }

  function speechConfig() {
    const pack = languagePack();
    return (pack && pack.speech) || {
      asr: 'en-US',
      tts: 'en-US',
      voice: /^en[-_]US/i,
      fallbackVoice: /^en/i,
      voiceHints: /female|samantha|ava|jenny|aria|zira/i
    };
  }

  function activeDict() {
    const pack = languagePack();
    if (pack && pack.words) return pack.words;
    return (window.CET6 && window.CET6.words) || {};
  }

  function activeAnalyze(text, extraWords) {
    const pack = languagePack();
    if (pack && typeof pack.analyze === 'function') return pack.analyze(text, extraWords);
    if (window.CET6 && window.CET6.analyze) return window.CET6.analyze(text, extraWords);
    return { html: String(text || ''), words: [] };
  }

  function packUi() {
    const pack = languagePack();
    return (pack && pack.ui) || {};
  }

  function uiText(key, fallback) {
    const ui = packUi();
    return (ui && ui[key]) || fallback;
  }

  function inspectText(prop) {
    const map = packUi().inspect || {};
    return (prop && map[prop.id]) || (prop && prop.inspect) || '';
  }

  /* 把静态界面文案同步到当前语言包（词汇本、输入框、语音提示等） */
  function applyLanguageUi() {
    const ui = UI();
    const input = ui && ui.input;
    if (input) input.placeholder = uiText('inputPlaceholder', '用目标语言回一句…');
    const title = document.getElementById('wordBookTitle');
    if (title) title.textContent = uiText('wordBookTitle', '词汇本');
    const hint = document.getElementById('wordBookHint');
    if (hint) hint.textContent = uiText('wordBookHint', '点击卡片揭晓。');
    const coach = document.getElementById('cineCoachHint');
    if (coach) coach.textContent = uiText('coachHint', '试着用上本轮的目标词');
    const label = document.querySelector('.word-label');
    if (label) label.textContent = uiText('coachLabel', '本轮目标词');
    const modes = document.querySelectorAll('.wb-mode');
    if (modes[0]) modes[0].textContent = uiText('modeHideText', '遮原文猜中文');
    if (modes[1]) modes[1].textContent = uiText('modeHideMeaning', '遮中文猜原文');
    syncVoiceWarning();
  }

  /* 语言包统一用 text / gloss；兼容旧英语数据的 en / zh */
  function lineText(item) {
    if (item == null) return '';
    if (typeof item === 'string') return item;
    return item.text != null ? item.text : (item.en || '');
  }

  function lineGloss(item) {
    if (!item || typeof item === 'string') return '';
    return item.gloss != null ? item.gloss : (item.zh || '');
  }

  let STORY = currentStory();
  if (Language && Language.onChange) {
    Language.onChange(function () {
      STORY = currentStory();
      syncVoiceWarning();
    });
  }
  const CJK_RE = /[\u4e00-\u9fff]/;

  function isNativeChinese(text) {
    const value = String(text || '');
    if (!CJK_RE.test(value)) return false;
    // 日语假名、韩文谚文不算中文
    if (/[\u3040-\u30ff]/.test(value)) return false;
    if (/[\uac00-\ud7af]/.test(value)) return false;
    return true;
  }
  const Store = window.DormStore;

  const state = {
    beatIndex: 0,
    turns: 0,
    fallbackCursor: 0,
    busy: false,
    speakOn: true,
    history: [],
    started: false,
    freeTurns: 0,
    metEmma: false,
    lastUserRow: null,
    chatOpen: false,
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

  /* 语音录音可视化与结果反馈 */
  let voiceStream = null;
  let voiceCtx = null;
  let voiceAnalyser = null;
  let voiceBuf = null;
  let voiceRaf = 0;
  let voiceStartedAt = 0;
  let voiceMaxLevel = 0;
  let voiceStatusText = '';
  let voiceResultTimer = 0;
  let voiceStarting = false;
  let voiceFinished = false;
  let voiceHadError = null;
  let voiceEndFallback = 0;
  let voiceWatchdog = 0;
  let voiceStopFallback = 0;
  let voiceSession = false;
  let voiceTimedOut = false;
  const VOICE_MAX_MS = 30000;
  const VOICE_HINT_AFTER = 10;
  const VOICE_BAR_SHAPE = [0.35, 0.6, 0.9, 0.5, 1, 0.7, 0.45, 0.8, 0.55, 0.95, 0.65, 0.4, 0.85, 0.6, 0.45, 0.7];
  const VOICE_SILENT = 0.02;
  const VOICE_SOUND = 0.05;

  /* 对话界面宿主：只有横版特写这一套界面 */
  const chatUI = { active: null };

  function UI() {
    return chatUI.active || {};
  }

  function uiButton(name) {
    return UI()[name] || null;
  }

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
    const box = UI().messages;
    if (!box) return;
    box.scrollTop = box.scrollHeight;
  }

  function setBusy(busy) {
    state.busy = busy;
    const ui = UI();
    if (ui.input) ui.input.disabled = busy;
    if (ui.micBtn) ui.micBtn.disabled = busy;
    const form = ui.form;
    const send = form ? form.querySelector('.send-btn') : null;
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
      const zh = activeDict()[hint] || '';
      return '<b>' + hint + '</b><em>' + zh + '</em>';
    }).join('<span class="hint-sep">·</span>');
    const ui = UI();
    if (ui.coachHint) ui.coachHint.innerHTML = '试着用上 ' + hints;
    if (ui.suggestions) {
      ui.suggestions.innerHTML = beat.suggestions.map(function (item) {
        var en = lineText(item);
        var zh = lineGloss(item);
        return '<button type="button" class="sug-chip">' +
          '<span class="sug-en">' + window.CET6.escapeHtml(en) + '</span>' +
          (zh ? '<span class="sug-zh">' + window.CET6.escapeHtml(zh) + '</span>' : '') +
          '</button>';
      }).join('');
    }
  }

  function updateWordStrip(words) {
    const box = UI().wordChips;
    if (!box) return;
    if (!words || !words.length) {
      box.innerHTML = '<span class="word-empty">先和 Emma 聊两句…</span>';
      return;
    }
    box.innerHTML = words.map(function (w) {
      return '<button type="button" class="word-chip" data-word="' + window.CET6.escapeHtml(w.word) + '" title="点击听发音">' +
        '<b>' + window.CET6.escapeHtml(w.word) + '</b>' + window.CET6.escapeHtml(w.zh) + '</button>';
    }).join('');
  }

  function appendChapterSeparator(beat) {
    const box = UI().messages;
    if (!box) return;
    const div = document.createElement('div');
    div.className = 'chapter-sep';
    const span = document.createElement('span');
    span.textContent = 'CH ' + beat.chapter + ' · ' + beat.title;
    div.appendChild(span);
    box.appendChild(div);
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
      turns: state.turns,
      met: state.metEmma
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

  /* 还没触发过的六级词，供横版特写的对话与练习使用 */
  function untriggeredWords(limit) {
    const all = activeDict();
    const pool = Object.keys(all).filter(function (key) { return !state.collected[key]; });
    const picked = [];
    const copy = pool.slice();
    const max = limit || 6;
    while (copy.length && picked.length < max) {
      const i = Math.floor(Math.random() * copy.length);
      const word = copy.splice(i, 1)[0];
      picked.push({ word: word, zh: all[word] });
    }
    return picked;
  }

  const AUDIO_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
    '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/>' +
    '<path d="M16.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
  '</svg>';

  function renderWordBook() {
    const isAll = state.wordView === 'all';
    els.wordBookSub.textContent = '单词本跟随当前存档位：与对话进度、横版位置一起写入同一个存档。';
    if (els.wordBookSaveName) els.wordBookSaveName.textContent = '存档位 ' + state.slot;

    const modeButtons = document.querySelectorAll('.wb-mode');
    if (modeButtons[0]) modeButtons[0].textContent = uiText('modeHideText', '遮原文猜中文');
    if (modeButtons[1]) modeButtons[1].textContent = uiText('modeHideMeaning', '遮中文猜原文');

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
      ? uiText('allWordsHint', '需要背诵的全部目标词都在这里（按字母排序）：绿色标记的词已在对话中触发过，点击喇叭听发音。')
      : uiText('wordBookHint', '遮原文猜中文；遮中猜原文。点击卡片揭晓，点 × 删去不熟的词。');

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
      els.wordBookList.innerHTML = '<p class="wordbook-empty">' +
        (packUi().emptyWords || '这个存档位还没有触发任何目标词，和室友聊聊试试吧。') + '</p>';
      return;
    }

    const modeClass = state.wordMode === 'none' ? '' : ' ' + state.wordMode;
    els.wordBookList.innerHTML = list.map(function (item) {
      const word = window.CET6.escapeHtml(item.word);
      const zh = window.CET6.escapeHtml(item.zh || packUi().fallbackMeaning || '释义待补充');
      return '<div class="wordbook-item' + modeClass + '" data-word="' + word + '" role="button" tabindex="0" aria-label="' + word + '，点击揭晓">' +
        '<span class="wb-pair">' +
          '<b class="wb-word">' + word + '</b>' +
          '<em class="wb-zh">' + zh + '</em>' +
          '<span class="wb-cover wb-cover-word">' + (packUi().wordCover || '原文 · 点按揭晓') + '</span>' +
          '<span class="wb-cover wb-cover-zh">' + (packUi().wordCoverZh || '中文 · 点按揭晓') + '</span>' +
        '</span>' +
        '<i class="wb-count">×' + item.count + '</i>' +
        '<button class="wb-audio" type="button" aria-label="朗读 ' + word + '">' + AUDIO_SVG + '</button>' +
        '<button class="wb-del" type="button" aria-label="删去 ' + word + '">×</button>' +
      '</div>';
    }).join('');
  }

  /* 全部六级词汇汇总：词库按字母排序，已触发的词绿色高亮并显示次数 */
  function renderAllWords() {
    const words = activeDict();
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
      const zh = window.CET6.escapeHtml(words[key] || (entry && entry.zh) || packUi().fallbackMeaning || '释义');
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
    const box = UI().messages;
    if (!box) return;
    let node = box.querySelector('#typingRow');
    if (show) {
      if (node) return;
      node = document.createElement('div');
      node.className = 'msg npc typing';
      node.id = 'typingRow';
      node.innerHTML = '<div class="msg-avatar">E</div><div class="msg-body"><div class="bubble"><span></span><span></span><span></span></div></div>';
      box.appendChild(node);
      scrollBottom();
    } else if (node) {
      node.remove();
    }
  }

  function addMessage(role, text, extraWords, extraZh) {
    const box = UI().messages;
    if (!box) return;
    const result = activeAnalyze(text, extraWords || []);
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
      if (extraZh) {
        const zhDiv = document.createElement('div');
        zhDiv.className = 'msg-zh';
        zhDiv.textContent = extraZh;
        zhDiv.hidden = true;
        body.appendChild(zhDiv);
      }

      const foot = document.createElement('div');
      foot.className = 'msg-foot';

      const replay = document.createElement('button');
      replay.type = 'button';
      replay.className = 'speak-mini';
      replay.textContent = '重听';
      replay.addEventListener('click', function () { speak(text, true); });
      foot.appendChild(replay);

      const zhBtn = document.createElement('button');
      zhBtn.type = 'button';
      zhBtn.className = 'speak-mini zh-btn';
      zhBtn.textContent = '中文';
      zhBtn.addEventListener('click', async function () {
        let zhDiv = body.querySelector('.msg-zh');
        if (zhDiv) { zhDiv.hidden = !zhDiv.hidden; return; }
        if (!(window.LLM && window.LLM.isReady && window.LLM.isReady() && window.LLM.translate)) {
          toast('需先在「接口设置」启用大模型，才能翻译这句话');
          return;
        }
        zhBtn.disabled = true;
        zhBtn.textContent = '翻译中…';
        try {
          const zh = await window.LLM.translate(text);
          zhDiv = document.createElement('div');
          zhDiv.className = 'msg-zh';
          zhDiv.textContent = zh || '（暂无翻译）';
          body.appendChild(zhDiv);
        } catch (err) {
          toast('翻译失败：' + (err && err.message ? err.message : '请检查接口设置'));
        } finally {
          zhBtn.disabled = false;
          zhBtn.textContent = '中文';
        }
      });
      foot.appendChild(zhBtn);

      result.words.forEach(function (w) {
        const chip = document.createElement('span');
        chip.className = 'mini-word';
        chip.innerHTML = '<b>' + window.CET6.escapeHtml(w.word) + '</b> ' + window.CET6.escapeHtml(w.zh);
        foot.appendChild(chip);
      });

      body.appendChild(foot);
      if (result.words.length) updateWordStrip(result.words);
    } else {
      if (result.words.length) {
        const meta = document.createElement('div');
        meta.className = 'msg-meta';
        meta.textContent = uiText('usedWords', '用上了 {n} 个目标词').replace('{n}', result.words.length);
        body.appendChild(meta);
      }

      const foot = document.createElement('div');
      foot.className = 'msg-foot';

      const zhBtn = document.createElement('button');
      zhBtn.type = 'button';
      zhBtn.className = 'speak-mini zh-btn';
      zhBtn.textContent = '中文';
      zhBtn.addEventListener('click', async function () {
        let zhDiv = body.querySelector('.msg-zh');
        if (zhDiv) { zhDiv.hidden = !zhDiv.hidden; return; }
        if (!(window.LLM && window.LLM.isReady && window.LLM.isReady() && window.LLM.translate)) {
          toast('需先在「接口设置」启用大模型，才能翻译这句话');
          return;
        }
        zhBtn.disabled = true;
        zhBtn.textContent = '翻译中…';
        try {
          const zh = await window.LLM.translate(text);
          zhDiv = document.createElement('div');
          zhDiv.className = 'msg-zh';
          zhDiv.textContent = zh || '（暂无翻译）';
          body.appendChild(zhDiv);
        } catch (err) {
          toast('翻译失败：' + (err && err.message ? err.message : '请检查接口设置'));
        } finally {
          zhBtn.disabled = false;
          zhBtn.textContent = '中文';
        }
      });
      foot.appendChild(zhBtn);
      body.appendChild(foot);
    }

    row.appendChild(body);
    box.appendChild(row);
    scrollBottom();
    return row;
  }

  function showCorrection(row, corr) {
    if (!row || !corr) return;
    const body = row.querySelector('.msg-body');
    if (!body || body.querySelector('.fix-note')) return;
    const esc = window.CET6.escapeHtml;
    const parts = ['<span class="fix-label">小纠正</span>'];
    if (corr.wrong && corr.right) parts.push('<s>' + esc(corr.wrong) + '</s> → <b>' + esc(corr.right) + '</b>');
    else if (corr.right) parts.push('<b>' + esc(corr.right) + '</b>');
    if (corr.note) parts.push('<em>' + esc(corr.note) + '</em>');
    const note = document.createElement('div');
    note.className = 'fix-note';
    note.innerHTML = parts.join(' ');
    body.appendChild(note);
    scrollBottom();
  }

  async function npcSay(text, extraWords, extraZh) {
    showTyping(true);
    await wait(400 + Math.min(1000, text.length * 8));
    showTyping(false);
    addMessage('npc', text, extraWords, extraZh);
    state.history.push({ role: 'npc', content: text });
    speak(text);
    await wait(230);
  }

  async function sayLines(lines) {
    setBusy(true);
    for (let i = 0; i < lines.length; i++) {
      const item = lines[i];
      if (typeof item === 'string') {
        await npcSay(item);
      } else {
        await npcSay(lineText(item), item.words, lineGloss(item));
      }
    }
    setBusy(false);
  }

  /* ---------- 朗读 ---------- */
  const voiceWarned = {};
  let voiceProbeAt = 0;

  /* 检测当前语言是否有可用的系统语音；voices 尚未加载时返回 pending，避免误报 */
  function detectVoiceSupport() {
    if (!('speechSynthesis' in window)) {
      return { available: false, exact: false, fallback: false, pending: false };
    }
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) {
      if (!voiceProbeAt) voiceProbeAt = Date.now();
      if (Date.now() - voiceProbeAt > 1000) {
        return { available: false, exact: false, fallback: false, pending: false };
      }
      return { available: true, exact: false, fallback: false, pending: true };
    }
    const speech = speechConfig();
    const exactRe = speech.voice || /^en[-_]US/i;
    const fallbackRe = speech.fallbackVoice || /^en/i;
    const exact = voices.some(function (v) { return exactRe.test(v.lang); });
    const fallback = exact || voices.some(function (v) { return fallbackRe.test(v.lang); });
    return { available: true, exact: exact, fallback: fallback, pending: false };
  }

  /* 语音包缺失 / 只能用备用发音时，在对话面板持续提示：朗读不标准，不要跟读 */
  function syncVoiceWarning() {
    const box = els.cineVoiceWarning;
    const text = els.cineVoiceWarningText;
    if (!box || !text) return;

    const status = detectVoiceSupport();
    if (status.pending) {
      box.hidden = true;
      return;
    }

    const pack = languagePack();
    const name = (pack && pack.nativeName) || '该语言';
    let message = '';
    if (!status.available) {
      message = '当前设备没有可用的语音朗读，' + name + '的发音无法播放，请不要跟读学习。';
    } else if (!status.exact) {
      message = status.fallback
        ? '当前系统没有' + name + '专用语音包，朗读会使用备用发音，可能不标准，请不要跟读学习。建议安装' + name + '语音包后刷新页面。'
        : '当前系统没有' + name + '语音包，朗读发音可能不标准，请不要跟读学习。建议安装' + name + '语音包后刷新页面。';
    }

    if (message) {
      text.textContent = message;
      box.hidden = false;
    } else {
      text.textContent = '';
      box.hidden = true;
    }
  }

  function speak(text, force) {
    if (!force && !state.chatOpen && !chatUI.active) return;
    if ((!state.speakOn && !force) || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(String(text).replace(/\s+/g, ' ').trim());
      const speech = speechConfig();
      const lang = speech.tts || 'en-US';
      utter.lang = lang;
      utter.rate = 0.96;
      utter.pitch = 1.04;
      const voices = window.speechSynthesis.getVoices();
      const voiceRe = speech.voice || /^en[-_]US/i;
      const fallbackRe = speech.fallbackVoice || /^en/i;
      const hints = speech.voiceHints || /female|samantha|ava|jenny|aria|zira/i;
      const preferred = voices.find(function (v) {
        return voiceRe.test(v.lang) && hints.test(v.name);
      }) || voices.find(function (v) { return voiceRe.test(v.lang); })
        || voices.find(function (v) { return fallbackRe.test(v.lang); });
      if (preferred) utter.voice = preferred;

      /* 没有对应语言的标准语音时明确提示，避免误把备用发音当成该语言来跟读 */
      const status = detectVoiceSupport();
      if (status.available && !status.pending && !status.exact && !voiceWarned[lang]) {
        voiceWarned[lang] = true;
        syncVoiceWarning();
        const name = (languagePack() && languagePack().nativeName) || '该语言';
        toast('当前没有' + name + '标准语音，朗读可能不标准，请不要刻意跟读模仿。');
      }

      window.speechSynthesis.speak(utter);
    } catch (err) { /* 忽略合成异常 */ }
  }

  /* ---------- 对话流程 ---------- */
  /* 横版特写宿主：把对话消息、词条与输入区接到 cinema.js 的面板 */
  function attachCinemaChat(host) {
    if (!host || !host.messages) return;
    chatUI.active = host;
    state.chatOpen = true;
    syncVoiceWarning();
    els.interactPrompt.hidden = true;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    game.setPaused(true);
    if (host.micBtn && !recognition) {
      host.micBtn.title = '点击查看麦克风使用提示';
    }
    const freeMode = !!(window.LLM && window.LLM.isReady && window.LLM.isReady());
    if (!state.started) {
      state.started = true;
      game.setNpcHint(false);
      if (freeMode) {
        startFreeChat();
      } else {
        enterBeat(Math.min(state.beatIndex || 0, STORY.length - 1));
      }
    } else if (freeMode) {
      scrollBottom();
      if (!host.messages.children.length) startFreeChat();
    } else {
      refreshCoach();
      scrollBottom();
      if (!host.messages.children.length) {
        sayLines([chatLine('reenter') || { en: 'Hey, good to see you again. Shall we keep practising?', zh: '嘿，又见到你啦。我们继续练习吧？' }]);
      }
    }
  }

  function detachCinemaChat() {
    if (!chatUI.active) return;
    chatUI.active = null;
    state.chatOpen = false;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (dictating && recognition) {
      try { recognition.stop(); } catch (err) { /* noop */ }
    }
    clearTimeout(voiceEndFallback);
    clearTimeout(voiceStopFallback);
    voiceStopFallback = 0;
    voiceSession = false;
    dictating = false;
    const mic = uiButton('micBtn');
    if (mic) {
      mic.classList.remove('recording');
      mic.setAttribute('aria-label', '语音输入');
    }
    stopVoiceCapture();
    hideVoiceResult();
    game.setPaused(false);
    if (game.nearTarget) onPrompt(game.nearTarget);
  }

  function closeChat() {
    if (!chatUI.active) return;
    detachCinemaChat();
    if (window.Cinema && window.Cinema.forceClose) window.Cinema.forceClose();
  }

  function startFreeChat() {
    state.freeTurns = 0;
    els.chapterLabel.textContent = 'FREE TALK · 自由闲聊';
    els.goalLabel.textContent = '随便聊，Emma 每几句会自然带进一个新词';
    const ui = UI();
    if (ui.coachHint) ui.coachHint.innerHTML = '随便聊，Emma 每约 5 句会带进一个新词';
    if (ui.suggestions) ui.suggestions.innerHTML = '';
    sayLines([chatLine('open') || {
      en: "Hey, my dear roommate, nice to see you. How's your day going? Let's just chat, shall we?",
      zh: '嘿，亲爱的室友，很高兴见到你。今天过得怎么样？咱们随便聊聊天吧！'
    }]);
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
    if (chatUI.active && window.Cinema && window.Cinema.npcFallback) {
      const closeupLine = window.Cinema.npcFallback(text);
      if (closeupLine) {
        await sayLines([closeupLine]);
        return;
      }
    }

    const beat = STORY[state.beatIndex];
    let line = '';

    const matched = beat.replies.find(function (r) {
      return r.k.some(function (key) { return keywordHit(text, key); });
    });

    let zh = '';
    if (matched) {
      line = matched.t;
      zh = matched.gloss || matched.zh || '';
    } else {
      const fb = beat.fallback[state.fallbackCursor % beat.fallback.length];
      state.fallbackCursor += 1;
      line = lineText(fb);
      zh = lineGloss(fb);
      if (state.turns >= 1 && beat.nudge) {
        line = line + ' ' + lineText(beat.nudge);
      }
    }

    await sayLines([{ en: line, zh: zh }]);
  }

  async function llmReply(options) {
    const beat = STORY[state.beatIndex];
    const freeMode = !!(window.LLM && window.LLM.isReady && window.LLM.isReady());
    const introduceNew = freeMode && ((state.freeTurns + 1) % 5 === 0);
    const alreadyReminded = !!(options && options.alreadyReminded);
    setBusy(true);
    showTyping(true);

    try {
      const system = window.LLM.buildCloseupPrompt
        ? window.LLM.buildCloseupPrompt({
            words: untriggeredWords(freeMode ? 9 : 6),
            chapter: 'CH ' + beat.chapter + ' — ' + beat.title,
            freeChat: freeMode,
            introduceNew: introduceNew,
            alreadyReminded: alreadyReminded
          })
        : undefined;
      const res = await window.LLM.chat({
        history: state.history,
        chapter: 'CH ' + beat.chapter + ' — ' + beat.title,
        hints: beat.hints.map(function (w) {
          return w + ' (' + (activeDict()[w] || '') + ')';
        }).join(', '),
        system: system
      });
      showTyping(false);
      addMessage('npc', res.reply, res.words, res.replyZh);
      if (res.correction) showCorrection(state.lastUserRow, res.correction);
      state.history.push({ role: 'npc', content: res.reply });
      speak(res.reply);
      await wait(220);
    } catch (err) {
      showTyping(false);
      toast('大模型调用失败：' + (err && err.message ? err.message : '未知错误') + '，已回退本地对话');
      const fallbackBeat = STORY[state.beatIndex];
      const last = state.history.length ? String(state.history[state.history.length - 1].content) : '';
      const fb = fallbackBeat.fallback[state.fallbackCursor % fallbackBeat.fallback.length];
      state.fallbackCursor += 1;
      let line = lineText(fb);
      let zh = lineGloss(fb);
      const matched = fallbackBeat.replies.find(function (r) {
        return r.k.some(function (key) { return keywordHit(last, key); });
      });
      if (matched) {
        line = matched.t;
        zh = matched.gloss || matched.zh || '';
      }
      await npcSay(line, [], zh);
    } finally {
      setBusy(false);
    }
  }

  async function handleUser(text) {
    const content = String(text || '').trim();
    if (!content || state.busy || !state.chatOpen) return;

    const ui = UI();
    if (ui.input) ui.input.value = '';
    state.lastUserRow = addMessage('user', content);
    state.history.push({ role: 'user', content: content });

    const activePack = languagePack();
    const isChinese = !(activePack && activePack.allowCjk) && isNativeChinese(content);
    if (isChinese) {
      await sayLines([currentChineseReply()]);
    }

    if (window.LLM && window.LLM.isReady && window.LLM.isReady()) {
      await llmReply({ alreadyReminded: isChinese });
      state.freeTurns = (state.freeTurns || 0) + 1;
      return;
    }

    if (isChinese) {
      await localReply(content);
      return;
    }

    const beat = STORY[state.beatIndex];
    const hintWord = beat.hints[0];
    const usedWords = activeAnalyze(content).words;
    const usedHint = usedWords.some(function (w) { return w.word === hintWord; });

    if (shouldAdvance(content)) {
      await advanceBeat();
      if (usedHint) toast('用上了目标词 ' + hintWord + '，很自然！');
      return;
    }

    await localReply(content);

    state.turns += 1;
    refreshCoach();
    if (usedHint) toast('用上了目标词 ' + hintWord + '，很自然！');
  }

  /* ---------- 场景交互 ---------- */
  function onPrompt(target) {
    if (!target || state.chatOpen) {
      els.interactPrompt.hidden = true;
      return;
    }
    els.interactLabel.textContent = target.label;
    els.interactPrompt.hidden = false;
  }

  function onInteract(target) {
    if (!target) return;
    if (target.type === 'npc') {
      els.interactPrompt.hidden = true;
      const freeMode = !!(window.LLM && window.LLM.isReady && window.LLM.isReady());
      if (freeMode && !state.metEmma) {
        showIntroModal();
        return;
      }
      if (window.Cinema && window.Cinema.openDialog) {
        window.Cinema.openDialog();
      } else {
        toast('对话界面未加载');
      }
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
        const pos = game.player;
        const insidePt = door.insidePoint;
        const outsidePt = door.approaches ? door.approaches[0] : null;
        const inRoom = insidePt && outsidePt &&
          Math.hypot(pos.x - insidePt.x, pos.y - insidePt.y) <
          Math.hypot(pos.x - outsidePt.x, pos.y - outsidePt.y);

        if (inRoom) {
          // 主人公已在房间内：直接开门走出去，不再敲门
          const stepOut = function () {
            game.teleport(outsidePt.x, outsidePt.y);
            game.closeDoorById(door.id);
            toast('走出房间');
          };
          if (game.isDoorOpen(door.id)) {
            stepOut();
          } else {
            game.openDoor(door.id, stepOut);
          }
          return;
        }

        toast('咚咚咚…');
        game.knockDoor(door.id, showRoommateModal);
      } else if (door.kind === 'exit') {
        game.openDoor(door.id, showCampus);
      } else {
        game.openDoor(door.id);
      }
      return;
    }
    if (target.type === 'prop' && target.prop) {
      if (target.prop.id === 'desk' && window.Cinema && window.Cinema.openFocus) {
        els.interactLabel.textContent = '书桌 · 专注模式';
        els.interactPrompt.hidden = true;
        window.Cinema.openFocus();
        return;
      }
      if (window.PropActivities && window.PropActivities.handle(target.prop.id)) {
        els.interactPrompt.hidden = true;
        return;
      }
      toast(inspectText(target.prop));
    }
  }

  function showRoommateModal() {
    if (!els.roommateModal) {
      toast('Emma 在房间里，走近按 E 开始对话');
      return;
    }
    els.roommateModal.hidden = false;
    game.setPaused(true);
  }

  function closeRoommateModal() {
    if (!els.roommateModal || els.roommateModal.hidden) return;
    els.roommateModal.hidden = true;
    game.setPaused(false);
    game.setMode('explore');
    toast('Emma 在房间里，走近按 E 开始对话');
  }

  function showIntroModal() {
    if (!els.introModal) {
      if (window.Cinema && window.Cinema.openDialog) window.Cinema.openDialog();
      return;
    }
    if (els.introLine) {
      els.introLine.textContent = uiText('introText', "Hi! I'm Emma — your roommate next door.");
    }
    if (els.introZh) {
      els.introZh.textContent = uiText('introZh', '嗨！我是 Emma，你隔壁的室友。');
      els.introZh.hidden = true;
    }
    els.introModal.hidden = false;
    game.setPaused(true);
  }

  function closeIntroModal(enter) {
    if (!els.introModal || els.introModal.hidden) return;
    els.introModal.hidden = true;
    game.setPaused(false);
    if (!enter) return;
    state.metEmma = true;
    if (state.record) flushRecord();
    els.interactPrompt.hidden = true;
    if (window.Cinema && window.Cinema.openDialog) window.Cinema.openDialog();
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
    if (!SR) return;

    recognition = new SR();
    recognition.lang = speechConfig().asr || 'en-US';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = function () {
      dictating = true;
      sendAfterVoice = false;
      const btn = uiButton('micBtn');
      if (btn) {
        btn.classList.add('recording');
        btn.setAttribute('aria-label', '停止录音');
      }
      setVoiceStatus('listening', uiText('voiceListening', '正在录音…'));
    };

    recognition.onresult = function (event) {
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += transcript;
      }
      if (finalText.trim()) {
        const input = UI().input;
        if (input) input.value = finalText.trim();
        sendAfterVoice = true;
        try { recognition.stop(); } catch (err) { /* noop */ }
      }
    };

    recognition.onerror = function (event) {
      voiceHadError = event.error || 'error';
      setVoiceStatus('quiet', '遇到一点问题，正在结束录音…');
      clearTimeout(voiceEndFallback);
      voiceEndFallback = setTimeout(function () {
        if (voiceHadError) completeVoice();
      }, 900);
    };

    recognition.onend = function () {
      dictating = false;
      const btn = uiButton('micBtn');
      if (btn) {
        btn.classList.remove('recording');
        btn.setAttribute('aria-label', '语音输入');
      }

      clearTimeout(voiceEndFallback);
      if (!state.chatOpen) {
        voiceSession = false;
        stopVoiceCapture();
        return;
      }
      completeVoice();
    };
  }

  /* ---------- 语音录音可视化与结果反馈 ---------- */
  function formatVoiceTime(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    return Math.floor(total / 60) + ':' + ('0' + (total % 60)).slice(-2);
  }

  function ensureVoiceBars() {
    if (!els.voiceBars || els.voiceBars.children.length) return;
    for (let i = 0; i < VOICE_BAR_SHAPE.length; i++) {
      els.voiceBars.appendChild(document.createElement('i'));
    }
  }

  function setVoiceStatus(stateName, text) {
    if (els.voiceMonitor) els.voiceMonitor.dataset.state = stateName;
    if (els.voiceStatus && text && text !== voiceStatusText) {
      els.voiceStatus.textContent = text;
      voiceStatusText = text;
    }
  }

  function paintVoiceBars(level) {
    if (!els.voiceBars) return;
    const bars = els.voiceBars.children;
    const now = performance.now();
    for (let i = 0; i < bars.length; i++) {
      const shape = VOICE_BAR_SHAPE[i] || 0.6;
      const wobble = 0.55 + 0.45 * Math.abs(Math.sin(now / 160 + i * 0.8));
      const value = Math.max(0.08, Math.min(1, level * shape * wobble));
      bars[i].style.transform = 'scaleY(' + value.toFixed(2) + ')';
    }
  }

  function showVoiceMonitor() {
    ensureVoiceBars();
    voiceStatusText = '';
    if (els.voiceMonitor) {
      els.voiceMonitor.hidden = false;
      els.voiceMonitor.dataset.state = 'listening';
    }
    if (els.voiceTime) els.voiceTime.textContent = '0:00';
    setVoiceStatus('listening', '正在准备麦克风…');
  }

  function hideVoiceMonitor() {
    if (els.voiceMonitor) els.voiceMonitor.hidden = true;
  }

  function hideVoiceResult() {
    clearTimeout(voiceResultTimer);
    if (els.voiceResult) els.voiceResult.hidden = true;
  }

  function showVoiceResult(kind, title, hint) {
    if (!els.voiceResult) return;
    clearTimeout(voiceResultTimer);
    els.voiceResult.dataset.kind = kind;
    if (els.voiceResultIcon) els.voiceResultIcon.textContent = kind === 'ok' ? '✓' : '!';
    if (els.voiceResultTitle) els.voiceResultTitle.textContent = title;
    if (els.voiceResultHint) {
      els.voiceResultHint.textContent = hint || '';
      els.voiceResultHint.hidden = !hint;
    }
    if (els.voiceRetryBtn) els.voiceRetryBtn.hidden = !(kind === 'warn' && recognition);
    els.voiceResult.hidden = false;
    voiceResultTimer = setTimeout(hideVoiceResult, kind === 'ok' ? 4200 : 7000);
  }

  function stopVoiceCapture() {
    clearTimeout(voiceWatchdog);
    voiceWatchdog = 0;
    clearTimeout(voiceStopFallback);
    voiceStopFallback = 0;
    if (voiceRaf) {
      cancelAnimationFrame(voiceRaf);
      voiceRaf = 0;
    }
    if (voiceStream) {
      voiceStream.getTracks().forEach(function (track) { track.stop(); });
      voiceStream = null;
    }
    if (voiceCtx) {
      try { voiceCtx.close(); } catch (err) { /* noop */ }
      voiceCtx = null;
    }
    voiceAnalyser = null;
    voiceBuf = null;
    if (els.voiceBars) {
      const bars = els.voiceBars.children;
      for (let i = 0; i < bars.length; i++) bars[i].style.transform = 'scaleY(0.08)';
    }
    hideVoiceMonitor();
  }

  function voiceLoop() {
    if (!voiceAnalyser || !voiceBuf) return;
    voiceAnalyser.getByteTimeDomainData(voiceBuf);
    let sum = 0;
    for (let i = 0; i < voiceBuf.length; i++) {
      const d = (voiceBuf[i] - 128) / 128;
      sum += d * d;
    }
    const rms = Math.sqrt(sum / voiceBuf.length);
    if (rms > voiceMaxLevel) voiceMaxLevel = rms;
    paintVoiceBars(Math.min(1, rms * 8));

    const elapsed = (performance.now() - voiceStartedAt) / 1000;
    const clock = formatVoiceTime(elapsed);
    if (els.voiceTime && els.voiceTime.textContent !== clock) els.voiceTime.textContent = clock;

    if (elapsed > VOICE_HINT_AFTER && voiceMaxLevel >= VOICE_SILENT) {
      setVoiceStatus('sound', '说完了？再点一次麦克风结束');
    } else if (rms >= VOICE_SOUND) {
      setVoiceStatus('sound', '听到声音了，继续说吧…');
    } else if (elapsed > 2.2 && voiceMaxLevel < VOICE_SILENT) {
      setVoiceStatus('quiet', '还没听到声音，靠近麦克风再说一次');
    } else {
      setVoiceStatus('listening', uiText('voiceListening', '正在录音…'));
    }
    voiceRaf = requestAnimationFrame(voiceLoop);
  }

  function micFailure(type) {
    if (type === 'NotAllowedError' || type === 'PermissionDeniedError' || type === 'SecurityError') {
      return ['麦克风没有打开', '点浏览器地址栏的锁图标，把麦克风改成“允许”，再点麦克风重试。'];
    }
    if (type === 'NotFoundError' || type === 'DevicesNotFoundError') {
      return ['没有找到麦克风', '检查麦克风是否连接好，或在系统声音设置里确认设备已启用。'];
    }
    if (type === 'NotReadableError' || type === 'TrackStartError') {
      return ['麦克风正被其他程序占用', '关掉其他正在录音或开会的软件，再点麦克风重试。'];
    }
    return ['麦克风没能启动', '再点一次麦克风试试，也可以先直接输入文字。'];
  }

  function recognitionFailure(type) {
    if (type === 'not-allowed' || type === 'service-not-allowed') {
      return ['麦克风没有打开', '点浏览器地址栏的锁图标，把麦克风改成“允许”，再点麦克风重试。'];
    }
    if (type === 'audio-capture') {
      return ['没有找到麦克风', '检查麦克风是否连接好，或在系统声音设置里确认设备已启用。'];
    }
    if (type === 'network') {
      return ['当前环境无法完成语音输入', '可以换用电脑的 Edge 浏览器或苹果的 salari 浏览器，或先直接输入文字。'];
    }
    if (type === 'no-speech') {
      return ['没有听到声音', '确认麦克风没有被静音，靠近一点再说一次。'];
    }
    if (type === 'aborted') {
      return ['录音被中断了', '再点一次麦克风重试。'];
    }
    if (type === 'language-not-supported') {
      return [uiText('voiceUnsupported', '当前浏览器不支持该语言识别'), uiText('voiceUnsupportedHint', '可以先直接输入文字。')];
    }
    return ['这次没有录成功', '再点一次麦克风试试，也可以先直接输入文字。'];
  }

  function finishVoice(sent, errorType) {
    if (voiceFinished) return;
    voiceFinished = true;
    voiceSession = false;
    dictating = false;
    const hadSound = voiceMaxLevel >= VOICE_SILENT;
    const btn = uiButton('micBtn');
    if (btn) {
      btn.classList.remove('recording');
      btn.setAttribute('aria-label', '语音输入');
    }
    clearTimeout(voiceStopFallback);
    voiceStopFallback = 0;
    stopVoiceCapture();
    if (sent) {
      showVoiceResult('ok', '语音已发送到对话', 'Emma 正在回复你。');
      return;
    }
    if (errorType) {
      const info = recognitionFailure(errorType);
      showVoiceResult('warn', info[0], info[1]);
      return;
    }
    if (voiceTimedOut) {
      if (hadSound) {
        showVoiceResult('warn', '听到了声音，但没转成文字', '点“再试一次”，或换用电脑的 Edge 浏览器或苹果的 salari 浏览器试试。');
      } else {
        showVoiceResult('warn', '没有听到声音', '确认麦克风没有静音，靠近一点再点麦克风说一次。');
      }
      return;
    }
    if (!hadSound) {
      showVoiceResult('warn', '没有听到声音', '确认麦克风没有静音，靠近一点再点麦克风说一次。');
    } else {
      showVoiceResult('warn', uiText('voiceNoSpeech', '没有听清'), uiText('voiceNoSpeechHint', '再说一次，或直接输入文字。'));
    }
  }

  /* 结束本次录音：优先把已识别出的文字发出去，再统一收尾 */
  function completeVoice() {
    if (voiceFinished) return;
    if (!state.chatOpen) {
      voiceSession = false;
      dictating = false;
      stopVoiceCapture();
      return;
    }
    let sent = false;
    const input = UI().input;
    if (sendAfterVoice && input && input.value.trim() && !state.busy) {
      sendAfterVoice = false;
      const text = input.value;
      input.value = '';
      handleUser(text);
      sent = true;
    }
    finishVoice(sent, voiceHadError || null);
  }

  /* 停止录音但不等浏览器事件：onend 不来时也能正常收尾 */
  function stopVoiceNow() {
    if (!voiceSession || voiceFinished) return;
    clearTimeout(voiceWatchdog);
    voiceWatchdog = 0;
    try { if (recognition) recognition.stop(); } catch (err) { /* noop */ }
    clearTimeout(voiceStopFallback);
    voiceStopFallback = setTimeout(function () {
      voiceStopFallback = 0;
      try { if (recognition) recognition.abort(); } catch (err) { /* noop */ }
      completeVoice();
    }, 800);
  }

  async function startVoice() {
    if (voiceStarting || voiceSession) return;
    voiceStarting = true;
    voiceSession = true;
    voiceFinished = false;
    voiceHadError = null;
    voiceTimedOut = false;
    voiceMaxLevel = 0;
    clearTimeout(voiceEndFallback);
    clearTimeout(voiceStopFallback);
    clearTimeout(voiceWatchdog);
    voiceEndFallback = 0;
    voiceStopFallback = 0;
    voiceWatchdog = 0;
    hideVoiceResult();
    showVoiceMonitor();

    voiceWatchdog = setTimeout(function () {
      voiceWatchdog = 0;
      if (!voiceSession) return;
      voiceTimedOut = true;
      stopVoiceNow();
    }, VOICE_MAX_MS);

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          voiceStream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true }
          });
        } catch (err) {
          const info = micFailure(err && err.name);
          voiceSession = false;
          voiceFinished = true;
          stopVoiceCapture();
          showVoiceResult('warn', info[0], info[1]);
          return;
        }
        if (!voiceSession || !state.chatOpen) {
          stopVoiceCapture();
          return;
        }
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          try {
            voiceCtx = new AC();
            if (voiceCtx.state === 'suspended') await voiceCtx.resume();
            if (!voiceSession) {
              stopVoiceCapture();
              return;
            }
            const source = voiceCtx.createMediaStreamSource(voiceStream);
            voiceAnalyser = voiceCtx.createAnalyser();
            voiceAnalyser.fftSize = 512;
            voiceAnalyser.smoothingTimeConstant = 0.55;
            voiceBuf = new Uint8Array(voiceAnalyser.fftSize);
            source.connect(voiceAnalyser);
            voiceStartedAt = performance.now();
            voiceRaf = requestAnimationFrame(voiceLoop);
          } catch (err) { /* 无法显示音量时仍继续录音 */ }
        }
      }
      if (!voiceAnalyser) {
        voiceStartedAt = performance.now();
        setVoiceStatus('listening', uiText('voiceListening', '正在录音…'));
      }
      if (!voiceSession) {
        stopVoiceCapture();
        return;
      }
      try {
        recognition.start();
      } catch (err) {
        voiceSession = false;
        voiceFinished = true;
        stopVoiceCapture();
        showVoiceResult('warn', '录音没能启动', '再点一次麦克风试试，也可以先直接输入文字。');
      }
    } finally {
      voiceStarting = false;
    }
  }

  function toggleMic() {
    if (!recognition) {
      showVoiceResult('warn', '当前环境不支持麦克风录音', '请换成电脑的 Edge 浏览器或苹果的 salari 浏览器打开页面，也可以直接输入文字。');
      return;
    }
    if (!state.chatOpen) return;
    if (voiceSession) {
      stopVoiceNow();
      return;
    }
    if (state.busy || voiceStarting) return;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    startVoice().catch(function () {
      stopVoiceCapture();
      showVoiceResult('warn', '录音没能启动', '再点一次麦克风试试，也可以先直接输入文字。');
    });
  }

  function retryVoice() {
    if (state.busy || voiceStarting || voiceSession) return;
    hideVoiceResult();
    toggleMic();
  }

  /* ---------- 设置 ---------- */
  function updateEngineBadge() {
    const badge = UI().engineBadge;
    if (!badge) return;
    const ready = window.LLM.isReady();
    badge.textContent = ready ? '大模型已连接' : '本地引擎';
    badge.classList.toggle('live', ready);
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

  /* 同步恢复存档语言：避免后端存档较慢时先用英语开口 */
  function restoreLocalLanguage() {
    if (!Store || !Language || !Language.setActive) return;
    const local = Store.readLocal(Store.activeSlot());
    if (local && local.language) {
      Language.setActive(local.language);
      STORY = currentStory();
      applyLanguageUi();
    }
  }

  /* ---------- 读取当前存档位：角色 / 单词本 / 对话进度同属一个存档 ---------- */
  async function loadActiveSave() {
    if (!Store) return;

    state.slot = Store.activeSlot();
    state.record = (await Store.loadSlot(state.slot)) || Store.emptyRecord('female');

    if (state.record.language && window.DormLanguage && window.DormLanguage.setActive) {
      window.DormLanguage.setActive(state.record.language);
      STORY = currentStory();
    }
    applyLanguageUi();

    if (game && typeof game.setGender === 'function' && state.record.gender) {
      game.setGender(state.record.gender);
    }
    if (game && typeof game.setAppearance === 'function' && state.record.appearance) {
      game.setAppearance(state.record.appearance);
    }

    state.collected = state.record.words || {};
    state.metEmma = !!(state.record.dialogue && (state.record.dialogue.met || state.record.dialogue.started));

    if (els.saveTag) {
      els.saveTag.textContent = '存档位 ' + state.slot;
      els.saveTag.title = '切换存档请回到首页';
    }
    if (els.wordBookSaveName) els.wordBookSaveName.textContent = '存档位 ' + state.slot;
    if (els.wordBookCountLabel) els.wordBookCountLabel.textContent = '存档位 ' + state.slot + ' · 已触发单词';

    const savedBeat = state.record.dialogue ? Number(state.record.dialogue.beatIndex) : 0;
    state.beatIndex = Math.min(Number.isFinite(savedBeat) ? savedBeat : 0, STORY.length - 1);
    updateHUD();
    refreshCoach();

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

    if (els.voiceRetryBtn) {
      els.voiceRetryBtn.addEventListener('click', retryVoice);
    }

    els.settingsBtn.addEventListener('click', openSettings);
    els.closeSettings.addEventListener('click', closeSettings);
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

    els.closeRoommate.addEventListener('click', closeRoommateModal);
    els.roommateDone.addEventListener('click', closeRoommateModal);
    els.roommateModal.addEventListener('click', function (event) {
      if (event.target === els.roommateModal) closeRoommateModal();
    });

    if (els.closeIntro) els.closeIntro.addEventListener('click', function () { closeIntroModal(false); });
    if (els.introEnter) els.introEnter.addEventListener('click', function () { closeIntroModal(true); });
    if (els.introZhBtn) els.introZhBtn.addEventListener('click', function () {
      if (els.introZh) els.introZh.hidden = !els.introZh.hidden;
    });
    if (els.introModal) els.introModal.addEventListener('click', function (event) {
      if (event.target === els.introModal) closeIntroModal(false);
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
      if (!els.roommateModal.hidden) {
        closeRoommateModal();
        return;
      }
    });

    els.restartBtn.addEventListener('click', function () {
      if (state.busy) return;
      const ok = window.confirm('重新开始？当前对话记录会清空，角色回到卧室。');
      if (!ok) return;

      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (dictating && recognition) {
        try { recognition.stop(); } catch (err) { /* noop */ }
      }

      state.beatIndex = 0;
      state.turns = 0;
      state.fallbackCursor = 0;
      state.history = [];
      state.started = false;
      state.metEmma = false;
      state.busy = false;

      closeChat();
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
        state.record.dialogue = { beatIndex: 0, started: false, turns: 0, met: false };
        flushRecord();
      }
      toast('已回到卧室，先去客厅或敲 Emma 的房门吧');
    });
  }

  /* ---------- 供横版特写层调用的最小接口 ---------- */
  window.DormTalk = {
    attachChat: attachCinemaChat,
    detachChat: detachCinemaChat,
    send: handleUser,
    toggleMic: toggleMic,
    speak: speak,
    collect: collectWords,
    getUntriggered: untriggeredWords,
    getCollected: function () {
      return sortedCollected().map(function (entry) { return { word: entry.word, zh: entry.zh }; });
    },
    getGender: function () {
      return game && game.player && game.player.gender ? game.player.gender : 'male';
    },
    getAppearance: function () {
      if (game && game.player && game.player.appearance) return game.player.appearance;
      if (state.record && state.record.appearance) return state.record.appearance;
      return null;
    },
    setPaused: function (on) {
      if (game) game.setPaused(!!on);
    },
    isBusy: function () { return state.busy; },
    getSlot: function () { return state.slot; },
    toast: toast,
    refresh: refreshCoach
  };

  /* 新游戏开场：首帧即黑屏（head 内脚本加 intro-boot 类）→ 中文旁白 → 渐亮 */
  function playIntroVeil() {
    const veil = $('introVeil');
    if (!veil) return;
    let intro = false;
    try { intro = localStorage.getItem(INTRO_KEY) === '1'; } catch (err) { /* noop */ }
    if (!intro) return;
    try { localStorage.removeItem(INTRO_KEY); } catch (err) { /* noop */ }

    const text = $('introText');
    if (game && game.setPaused) game.setPaused(true);
    veil.hidden = false;
    setTimeout(function () {
      if (text) text.classList.add('visible');
    }, 950);
    setTimeout(function () {
      document.documentElement.classList.remove('intro-boot');
      if (text) text.classList.remove('visible');
      setTimeout(function () {
        veil.hidden = true;
        if (game && game.setPaused) game.setPaused(false);
      }, 1000);
    }, 3600);
  }

  function init() {
    window.LLM.load();
    loadSpeakPreference();
    if (Store) Store.ensurePlayer();
    restoreLocalLanguage();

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

    if (window.PropActivities) {
      window.PropActivities.init({
        game: game,
        toast: toast,
        collectWords: collectWords
      });
    }

    buildChapterInitial();
    refreshCoach();
    setBusy(false);
    updateEngineBadge();
    setInitialHUD();

    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = function () {
        window.speechSynthesis.getVoices();
        syncVoiceWarning();
      };
    }

    setTimeout(function () {
      toast('用 WASD 逛逛合租公寓，去敲 Emma 的房门');
    }, 900);

    /* 部分浏览器不会触发 voiceschanged，延时再检测一次语音包 */
    setTimeout(syncVoiceWarning, 800);
    setTimeout(syncVoiceWarning, 2200);

    playIntroVeil();
  }

  function buildChapterInitial() {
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
