/* 开始页流程：双存档位（每个存档位统一保存 2D 进度 / 对话进度 / 单词本）
 * 只能在这里选择、继续、删除、切换存档；进入游戏后不再切换。 */
(function () {
  const Store = window.DormStore;
  if (!Store) return;

  const MAX_SLOTS = Store.MAX_SLOTS;
  const ACTIVE_SLOT_KEY = 'dorm302-active-slot';

  const stage = document.querySelector('.stage');
  const screen = document.getElementById('startScreen');
  const stepWelcome = document.getElementById('stepWelcome');
  const stepAppearance = document.getElementById('stepAppearance');
  const stepName = document.getElementById('stepName');
  const playerNameInput = document.getElementById('playerNameInput');
  const nameStartBtn = document.getElementById('nameStartBtn');
  const nameBackBtn = document.getElementById('nameBackBtn');

  const Appearance = window.DormAppearance;
  const appearanceGender = document.getElementById('appearanceGender');
  const appearanceBackBtn = document.getElementById('appearanceBackBtn');
  const appearanceStartBtn = document.getElementById('appearanceStartBtn');
  const avatarPreview = document.getElementById('avatarPreview');
  const hairOptions = document.getElementById('hairOptions');
  const accessoryOptions = document.getElementById('accessoryOptions');
  const rowHoodie = document.getElementById('rowHoodie');
  const labelBottom = document.getElementById('labelBottom');
  const colorInputs = {
    hoodie: document.getElementById('colorHoodie'),
    bottom: document.getElementById('colorBottom'),
    hair: document.getElementById('colorHair'),
    skin: document.getElementById('colorSkin')
  };
  const swatchRows = Array.prototype.slice.call(document.querySelectorAll('.swatches'));
  const genderButtons = Array.prototype.slice.call(document.querySelectorAll('.gender-pill'));
  const languageOptions = document.getElementById('languageOptions');
  const slotCards = Array.prototype.slice.call(document.querySelectorAll('.slot-card'));
  const deleteBtns = Array.prototype.slice.call(document.querySelectorAll('.slot-del'));
  const slotActions = document.getElementById('slotActions');
  const continueBtn = document.getElementById('continueBtn');
  const newGameBtn = document.getElementById('newGameBtn');

  const backendNote = document.getElementById('backendNote');
  const saveStatus = document.getElementById('saveStatus');
  const saveStatusText = saveStatus ? saveStatus.querySelector('span') : null;

  const game = window.__actionDemo;
  if (!game) return;

  Store.ensurePlayer();

  const ui = {
    started: false,
    saving: false,
    loading: true,
    slots: { 1: null, 2: null },
    activeSlot: Store.activeSlot(),
    selectedSlot: 1,
    selectedGender: '',
    language: (window.DormLanguage && window.DormLanguage.activeCode)
      ? window.DormLanguage.activeCode()
      : 'en',
    languageLocked: false,
    appearance: Appearance ? Appearance.defaults('female') : null,
    playerName: '',
    lastSaved: '',
    timer: 0
  };

  function genderLabel(gender) {
    return gender === 'female' ? '女生' : '男生';
  }

  function languagePacks() {
    const list = window.DormLanguage && window.DormLanguage.list ? window.DormLanguage.list() : [];
    return list.length ? list : [{ code: 'en', nativeName: '英语', name: 'English' }];
  }

  function languageLabel(code) {
    const pack = window.DormLanguage && window.DormLanguage.get ? window.DormLanguage.get(code) : null;
    return pack ? (pack.nativeName || pack.name || pack.code) : (code || 'en');
  }

  let voiceProbeAt = 0;

  /* 当前选择的语言是否有可用的系统朗读语音；没有则提示不要跟读 */
  function languageVoiceNoteText(pack) {
    if (!pack) return '';
    if (!('speechSynthesis' in window)) {
      return '当前浏览器不支持语音朗读，' + (pack.nativeName || '该语言') + '的发音无法播放，请不要跟读学习。';
    }
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) {
      if (!voiceProbeAt) voiceProbeAt = Date.now();
      if (Date.now() - voiceProbeAt < 1000) return '';
      return '当前设备没有可用的语音朗读，' + (pack.nativeName || '该语言') + '的发音无法播放，请不要跟读学习。';
    }
    const speech = pack.speech || {};
    const exactRe = speech.voice;
    if (!exactRe) return '';
    if (voices.some(function (v) { return exactRe.test(v.lang); })) return '';

    const name = pack.nativeName || pack.name || '该语言';
    const fallbackRe = speech.fallbackVoice;
    const hasFallback = fallbackRe
      ? voices.some(function (v) { return fallbackRe.test(v.lang); })
      : false;
    return hasFallback
      ? '当前系统没有' + name + '专用语音包，朗读会使用备用发音，可能不标准，请不要跟读学习。建议安装' + name + '语音包后刷新页面。'
      : '当前系统没有' + name + '语音包，朗读发音可能不标准，请不要跟读学习。建议安装' + name + '语音包后刷新页面。';
  }

  function updateLanguageVoiceNote() {
    const note = document.getElementById('languageVoiceNote');
    if (!note) return;
    const pack = window.DormLanguage && window.DormLanguage.get
      ? window.DormLanguage.get(ui.language)
      : null;
    const text = languageVoiceNoteText(pack);
    note.textContent = text;
    note.hidden = !text;
  }

  function renderLanguageOptions() {
    if (!languageOptions) return;
    const packs = languagePacks();
    languageOptions.innerHTML = '';
    packs.forEach(function (pack) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'language-pill' + (pack.code === ui.language ? ' selected' : '');
      btn.textContent = pack.nativeName || pack.name || pack.code;
      btn.setAttribute('data-language', pack.code);
      btn.addEventListener('click', function () {
        ui.language = pack.code;
        ui.languageLocked = true;
        if (window.DormLanguage && window.DormLanguage.setActive) {
          window.DormLanguage.setActive(pack.code);
        }
        renderLanguageOptions();
        renderSave();
      });
      languageOptions.appendChild(btn);
    });

    const current = window.DormLanguage && window.DormLanguage.get
      ? window.DormLanguage.get(ui.language)
      : null;
    const name = current ? (current.nativeName || current.name || ui.language) : '英语';
    const titleEl = document.getElementById('startLangName');
    const subtitleEl = document.getElementById('startSubtitle');
    if (titleEl) titleEl.textContent = name + '生活体验';
    if (subtitleEl) subtitleEl.textContent = '推开公寓大门，用' + name + '过完这平凡又鲜活的一天。';
    const noteEl = document.getElementById('startLangNote');
    if (noteEl) {
      const note = current && current.note ? current.note : '';
      if (note) {
        noteEl.textContent = note;
        noteEl.hidden = false;
      } else {
        noteEl.hidden = true;
        noteEl.textContent = '';
      }
    }
    updateLanguageVoiceNote();
  }

  function formatTime(iso) {
    const date = iso ? new Date(iso) : new Date();
    if (isNaN(date.getTime())) return '刚刚';
    const now = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    const clock = pad(date.getHours()) + ':' + pad(date.getMinutes());
    if (date.toDateString() === now.toDateString()) return '今天 ' + clock;
    return (date.getMonth() + 1) + '月' + date.getDate() + '日 ' + clock;
  }

  function progressText(record) {
    if (!record) return '';
    const beat = record.dialogue && record.dialogue.beatIndex ? record.dialogue.beatIndex + 1 : 1;
    const words = Store.wordCount(record);
    return 'CH ' + beat + ' · ' + words + ' 词';
  }

  function slotMetaText(record) {
    if (!record) return '【空存档】';
    const words = Store.wordCount(record);
    return '【' + languageLabel(record.language) + ' · ' + genderLabel(record.gender) +
      '，宿舍，已学习 ' + words + ' 个单词】';
  }

  function countFound() {
    let count = 0;
    for (let slot = 1; slot <= MAX_SLOTS; slot++) {
      if (ui.slots[slot]) count += 1;
    }
    return count;
  }

  function setStatus(mode, text) {
    if (!saveStatus) return;
    saveStatus.className = 'save-status' + (mode ? ' ' + mode : '');
    if (saveStatusText) saveStatusText.textContent = text;
  }

  function showStep(step) {
    stepWelcome.hidden = step !== 'welcome';
    stepAppearance.hidden = step !== 'appearance';
    if (stepName) stepName.hidden = step !== 'name';
  }

  function appearanceDefaults(gender) {
    return Appearance ? Appearance.defaults(gender) : {
      hoodie: '#8fa99a', bottom: '#8fa99a', hair: '#5b4436',
      skin: '#f1c7a5', hairStyle: 'long', accessory: 'none'
    };
  }

  /* 生成色板、发型、配饰按钮（只生成一次） */
  function buildAppearanceControls() {
    if (!Appearance) return;

    swatchRows.forEach(function (row) {
      const target = row.getAttribute('data-target');
      if (!target) return;
      row.innerHTML = '';
      Appearance.COLOR_PRESETS.forEach(function (color) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'swatch';
        btn.style.background = color;
        btn.title = color;
        btn.setAttribute('data-color', color);
        btn.addEventListener('click', function () {
          ui.appearance[target] = color;
          syncAppearance();
        });
        row.appendChild(btn);
      });
    });

    if (hairOptions) {
      hairOptions.innerHTML = '';
      Appearance.HAIR_STYLES.forEach(function (item) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option-btn';
        btn.textContent = item.label;
        btn.setAttribute('data-hair', item.id);
        btn.addEventListener('click', function () {
          ui.appearance.hairStyle = item.id;
          syncAppearance();
        });
        hairOptions.appendChild(btn);
      });
    }

    if (accessoryOptions) {
      accessoryOptions.innerHTML = '';
      Appearance.ACCESSORIES.forEach(function (item) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option-btn';
        btn.textContent = item.label;
        btn.setAttribute('data-accessory', item.id);
        btn.addEventListener('click', function () {
          ui.appearance.accessory = item.id;
          syncAppearance();
        });
        accessoryOptions.appendChild(btn);
      });
    }

    Object.keys(colorInputs).forEach(function (target) {
      const input = colorInputs[target];
      if (!input) return;
      input.addEventListener('input', function () {
        ui.appearance[target] = input.value;
        syncAppearance();
      });
    });
  }

  /* 把当前形象同步到控件、预览画布以及横版人物 */
  function syncAppearance() {
    if (!Appearance) return;
    const female = (ui.selectedGender || 'female') !== 'male';
    ui.appearance = Appearance.normalize(ui.appearance, ui.selectedGender || 'female');

    // 男生显示卫衣颜色；裙子 / 裤子共用下装颜色
    if (rowHoodie) rowHoodie.hidden = female;
    if (labelBottom) labelBottom.textContent = female ? '连衣裙颜色' : '裤子颜色';
    if (colorInputs.bottom) {
      colorInputs.bottom.setAttribute('aria-label', female ? '连衣裙颜色' : '裤子颜色');
    }

    Object.keys(colorInputs).forEach(function (target) {
      const input = colorInputs[target];
      if (input && input.value.toLowerCase() !== ui.appearance[target]) {
        input.value = ui.appearance[target];
      }
    });

    swatchRows.forEach(function (row) {
      const target = row.getAttribute('data-target');
      const buttons = row.querySelectorAll('.swatch');
      for (let i = 0; i < buttons.length; i++) {
        const color = buttons[i].getAttribute('data-color');
        buttons[i].classList.toggle('selected', color === ui.appearance[target]);
      }
    });

    if (hairOptions) {
      const hairBtns = hairOptions.querySelectorAll('[data-hair]');
      for (let i = 0; i < hairBtns.length; i++) {
        hairBtns[i].classList.toggle('selected', hairBtns[i].getAttribute('data-hair') === ui.appearance.hairStyle);
      }
    }

    if (accessoryOptions) {
      const accBtns = accessoryOptions.querySelectorAll('[data-accessory]');
      for (let i = 0; i < accBtns.length; i++) {
        accBtns[i].classList.toggle('selected', accBtns[i].getAttribute('data-accessory') === ui.appearance.accessory);
      }
    }

    if (ui.selectedGender && game.setAppearance) game.setAppearance(ui.appearance);
    if (avatarPreview) {
      Appearance.drawAvatar(avatarPreview, {
        gender: ui.selectedGender || 'female',
        appearance: ui.appearance
      });
    }
  }

  function selectGender(gender, preview) {
    ui.selectedGender = gender;
    ui.appearance = appearanceDefaults(gender);
    genderButtons.forEach(function (btn) {
      btn.classList.toggle('selected', btn.getAttribute('data-gender') === gender);
    });
    if (preview !== false) game.setGender(gender);
    syncAppearance();
  }

  function selectSlot(slot) {
    ui.selectedSlot = slot;
    slotCards.forEach(function (card) {
      card.classList.toggle('selected', Number(card.getAttribute('data-slot')) === slot);
    });
    if (slotActions) {
      slotActions.hidden = false;
      if (continueBtn) continueBtn.hidden = !ui.slots[slot];
    }

    const record = ui.slots[slot];
    if (!ui.languageLocked && record && record.language && record.language !== ui.language) {
      ui.language = record.language;
      if (window.DormLanguage && window.DormLanguage.setActive) {
        window.DormLanguage.setActive(record.language);
      }
      renderLanguageOptions();
    }
  }

  /* ---------- 渲染 ---------- */
  function renderSlotCards() {
    for (let slot = 1; slot <= MAX_SLOTS; slot++) {
      const card = document.getElementById('slotCard' + slot);
      const meta = document.getElementById('slotMeta' + slot);
      const badge = document.getElementById('slotBadge' + slot);
      const del = document.getElementById('slotDel' + slot);
      if (!card) continue;

      const record = ui.slots[slot];
      card.setAttribute('data-state', ui.loading ? 'loading' : (record ? 'found' : 'empty'));
      card.disabled = ui.loading;
      card.classList.toggle('is-active', slot === ui.activeSlot && !!record);
      card.classList.toggle('selected', !ui.loading && slot === ui.selectedSlot);
      if (meta) {
        if (ui.loading) meta.textContent = '读取中…';
        else meta.textContent = record ? slotMetaText(record) : '【空存档】';
      }
      if (badge) {
        if (ui.loading) badge.textContent = '读取中';
        else if (record) badge.textContent = slot === ui.activeSlot ? '当前' : 'SAVED';
        else badge.textContent = '空';
      }
      if (del) del.hidden = ui.loading || !record;
    }

    const found = ui.loading ? 0 : countFound();
    setStatus(found ? 'saved' : '', ui.loading ? '读取中' : (found ? '发现 ' + found + ' 个存档' : '等待进入'));
  }

  function renderSave() {
    renderSlotCards();
  }

  /* ---------- 读取 / 写入 ---------- */
  async function loadSlots() {
    ui.loading = true;
    renderSave();

    ui.slots = await Store.loadAll();
    ui.loading = false;

    const preferred = ui.slots[ui.activeSlot] || ui.slots[1] || ui.slots[2];
    if (!ui.languageLocked && preferred && preferred.language) {
      ui.language = preferred.language;
      if (window.DormLanguage && window.DormLanguage.setActive) {
        window.DormLanguage.setActive(ui.language);
      }
    }
    renderLanguageOptions();
    renderSave();

    backendNote.textContent = location.protocol === 'file:'
      ? '当前以本地文件打开，进度仅保存在浏览器。用 server.py 启动可启用后端存档。'
      : '每个存档位同时保存：公寓探索进度 · 对话进度 · 单词本。进入游戏后不可切换存档。';
  }

  function buildRecord(slot) {
    const state = game.getState();
    const base = ui.slots[slot] || Store.emptyRecord(state.gender);
    return {
      version: 2,
      gender: state.gender,
      language: ui.languageLocked ? ui.language : (base.language || ui.language),
      name: ui.playerName || base.name || '',
      appearance: Appearance ? Appearance.normalize(ui.appearance, state.gender) : ui.appearance,
      createdAt: base.createdAt,
      savedAt: new Date().toISOString(),
      scene: 'dorm',
      action: { x: state.x, y: state.y, scene: 'dorm' },
      dialogue: base.dialogue || { beatIndex: 0, started: false, turns: 0 },
      words: base.words || {}
    };
  }

  async function persist(manual) {
    if (!ui.started || ui.saving) return;
    ui.saving = true;

    const slot = ui.activeSlot;
    const record = buildRecord(slot);

    if (manual) setStatus('saving', '保存中…');
    const stored = await Store.save(slot, record);
    ui.slots[slot] = stored || record;

    const state = game.getState();
    ui.lastSaved = JSON.stringify(state);
    setStatus('saved', '存档位 ' + slot + ' · 已存档 · ' + formatTime(ui.slots[slot].savedAt));

    ui.saving = false;
  }

  /* ---------- 开始游戏：写入当前存档并进入公寓 ---------- */
  async function begin(record, slot, intro) {
    if (ui.navigating) return;
    ui.navigating = true;
    if (intro) document.documentElement.classList.add('leaving');
    ui.activeSlot = slot || ui.selectedSlot || 1;
    Store.setActiveSlot(ui.activeSlot);
    const lang = ui.languageLocked ? ui.language : ((record && record.language) || ui.language);
    if (lang && window.DormLanguage && window.DormLanguage.setActive) {
      window.DormLanguage.setActive(lang);
    }
    try {
      if (record) {
        record.language = lang;
        await Store.save(ui.activeSlot, record);
      }
    } catch (err) {
      /* 保存失败也继续进入，action.html 会使用当前存档位 */
    }
    if (intro) {
      try { localStorage.setItem('dorm302-intro', '1'); } catch (err) { /* noop */ }
    }
    location.href = 'action.html';
  }

  /* 开启新游戏：跳过独立性别页，直接进入形象定制（默认女生，可切换） */
  function openAppearanceStep() {
    if (window.DormLanguage && window.DormLanguage.setActive) {
      window.DormLanguage.setActive(ui.language);
    }
    selectGender('female');
    showStep('appearance');
  }

  async function removeSlot(slot) {
    const record = ui.slots[slot];
    if (!record) return;
    const ok = window.confirm(
      '删除存档位 ' + slot + '？\n' +
      '这个存档里的公寓位置、对话进度（' + progressText(record) + '）和单词本会一起清空，无法恢复。'
    );
    if (!ok) return;

    setStatus('saving', '删除中…');
    const removed = await Store.removeSlot(slot);
    ui.slots[slot] = null;
    if (ui.activeSlot === slot) {
      ui.activeSlot = 0;
      try { localStorage.removeItem(ACTIVE_SLOT_KEY); } catch (err) { /* noop */ }
    }
    if (ui.selectedSlot === slot) selectSlot(1);
    renderSave();
    setStatus('', removed ? '已删除存档位 ' + slot : '删除失败');
    backendNote.textContent = removed
      ? '存档位 ' + slot + ' 已删除，可以在这里重新开始。'
      : '删除失败：后端未响应，请确认 server.py 正在运行。';
  }

  function bindEvents() {
    // 选择存档位：选中后显示「继续游戏 / 开启新游戏」
    slotCards.forEach(function (card) {
      card.addEventListener('click', function () {
        if (ui.loading) return;
        selectSlot(Number(card.getAttribute('data-slot')));
      });
    });

    if (continueBtn) {
      continueBtn.addEventListener('click', function () {
        const record = ui.slots[ui.selectedSlot];
        if (record) begin(record, ui.selectedSlot);
      });
    }

    if (newGameBtn) {
      newGameBtn.addEventListener('click', function () {
        const slot = ui.selectedSlot;
        const existing = ui.slots[slot];
        if (existing) {
          const ok = window.confirm('存档位 ' + slot + ' 已有存档（' + slotMetaText(existing) + '），开启新游戏会覆盖它，继续吗？');
          if (!ok) return;
        }
        openAppearanceStep();
      });
    }

    deleteBtns.forEach(function (btn) {
      btn.addEventListener('click', function (event) {
        event.stopPropagation();
        removeSlot(Number(btn.getAttribute('data-slot')));
      });
    });

    genderButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectGender(btn.getAttribute('data-gender'));
      });
    });

    if (appearanceBackBtn) {
      appearanceBackBtn.addEventListener('click', function () {
        showStep('welcome');
        renderSave();
      });
    }

    if (appearanceStartBtn) {
      appearanceStartBtn.addEventListener('click', function () {
        if (!ui.selectedGender) return;
        if (playerNameInput) playerNameInput.value = ui.playerName || '';
        showStep('name');
        if (playerNameInput) setTimeout(function () { playerNameInput.focus(); }, 60);
      });
    }

    if (nameBackBtn) {
      nameBackBtn.addEventListener('click', function () {
        ui.playerName = playerNameInput ? playerNameInput.value.trim() : ui.playerName;
        showStep('appearance');
      });
    }

    if (nameStartBtn) {
      nameStartBtn.addEventListener('click', function () {
        if (!ui.selectedGender) return;
        ui.playerName = ((playerNameInput && playerNameInput.value) || '').trim().slice(0, 12) || '室友';
        const slot = ui.selectedSlot;
        const fresh = Store.emptyRecord(ui.selectedGender, ui.appearance, ui.language);
        fresh.name = ui.playerName;
        fresh.action = { x: game.spawn.x, y: game.spawn.y, scene: 'dorm' };
        game.reset();
        game.setGender(ui.selectedGender);
        if (game.setAppearance) game.setAppearance(ui.appearance);
        begin(fresh, slot, true);
      });
    }

    saveStatus.addEventListener('click', function () {
      if (ui.started) persist(true);
    });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden' && ui.started) {
        const record = buildRecord(ui.activeSlot);
        Store.save(ui.activeSlot, record);
      }
    });

    window.addEventListener('pagehide', function () {
      if (!ui.started) return;
      Store.save(ui.activeSlot, buildRecord(ui.activeSlot));
    });

    window.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter') return;
      if (stepName && !stepName.hidden && nameStartBtn) { nameStartBtn.click(); return; }
      if (!stepAppearance.hidden && appearanceStartBtn) appearanceStartBtn.click();
    });
  }

  /* ---------- 从其它页面直接进入 2D 横版（同一个存档，不涉及换存档） ---------- */
  function tryAutoPlay() {
    const params = new URLSearchParams(location.search);
    if (!params.get('play')) return;

    const slot = Store.activeSlot();
    const record = ui.slots[slot];
    if (record) begin(record, slot);
  }

  function init() {
    game.setPaused(true);
    stage.classList.add('starting');
    screen.hidden = false;
    showStep('welcome');
    buildAppearanceControls();
    selectGender('female');
    renderLanguageOptions();
    bindEvents();
    renderSave();

    /* 系统语音列表可能异步加载；加载后重新检查当前语言是否有专用语音 */
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = updateLanguageVoiceNote;
      setTimeout(updateLanguageVoiceNote, 800);
      setTimeout(updateLanguageVoiceNote, 2200);
    }

    loadSlots().then(tryAutoPlay);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();