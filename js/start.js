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
  const stepGender = document.getElementById('stepGender');

  const enterBtn = document.getElementById('enterBtn');
  const backBtn = document.getElementById('backBtn');
  const startGameBtn = document.getElementById('startGameBtn');
  const genderCards = Array.prototype.slice.call(document.querySelectorAll('.gender-card'));
  const slotCards = Array.prototype.slice.call(document.querySelectorAll('.slot-card'));
  const slotOptions = Array.prototype.slice.call(document.querySelectorAll('.slot-option'));
  const deleteBtns = Array.prototype.slice.call(document.querySelectorAll('.slot-del'));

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
    lastSaved: '',
    timer: 0
  };

  function genderLabel(gender) {
    return gender === 'female' ? '女生' : '男生';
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
    if (!record) return '空存档位';
    return genderLabel(record.gender) + ' · ' + formatTime(record.savedAt) + ' · ' + progressText(record);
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
    stepGender.hidden = step !== 'gender';
  }

  function selectGender(gender, preview) {
    ui.selectedGender = gender;
    genderCards.forEach(function (card) {
      card.classList.toggle('selected', card.getAttribute('data-gender') === gender);
    });
    startGameBtn.disabled = !gender;
    if (preview !== false) game.setGender(gender);
  }

  function selectSlot(slot) {
    ui.selectedSlot = slot;
    slotOptions.forEach(function (option) {
      option.classList.toggle('selected', Number(option.getAttribute('data-slot')) === slot);
    });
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
      card.disabled = !record || ui.loading;
      card.classList.toggle('is-active', slot === ui.activeSlot && !!record);
      if (meta) {
        if (ui.loading) meta.textContent = '读取中…';
        else if (record) meta.textContent = slotMetaText(record);
        else meta.textContent = '空存档位 · 点“开始游戏”新建';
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

  function renderSlotOptions() {
    for (let slot = 1; slot <= MAX_SLOTS; slot++) {
      const option = document.querySelector('.slot-option[data-slot="' + slot + '"]');
      const meta = document.getElementById('slotOptionMeta' + slot);
      const record = ui.slots[slot];
      if (option) option.classList.toggle('has-save', !!record);
      if (meta) meta.textContent = record ? slotMetaText(record) : '空 · 将新建';
    }
  }

  function renderSave() {
    renderSlotCards();
    renderSlotOptions();
  }

  /* ---------- 读取 / 写入 ---------- */
  async function loadSlots() {
    ui.loading = true;
    renderSave();

    ui.slots = await Store.loadAll();
    ui.loading = false;
    renderSave();

    backendNote.textContent = location.protocol === 'file:'
      ? '当前以本地文件打开，进度仅保存在浏览器。用 server.py 启动可启用后端存档。'
      : '每个存档位同时保存：对话模式进度 · 横版动作位置 · 单词本。进入游戏后不可切换存档。';
  }

  function buildRecord(slot) {
    const state = game.getState();
    const base = ui.slots[slot] || Store.emptyRecord(state.gender);
    return {
      version: 2,
      gender: state.gender,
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

  /* ---------- 开始游戏 ---------- */
  function begin(record, slot) {
    ui.started = true;
    ui.activeSlot = slot || ui.selectedSlot || 1;
    Store.setActiveSlot(ui.activeSlot);

    const action = record.action || {};
    const x = Number.isFinite(Number(action.x)) ? Number(action.x) : game.spawn.x;
    const y = Number.isFinite(Number(action.y)) ? Number(action.y) : game.spawn.y;

    game.applyState({ gender: record.gender, x: x, y: y });
    game.setPaused(false);

    stage.classList.remove('starting');
    screen.classList.add('leaving');
    setTimeout(function () { screen.hidden = true; }, 500);

    ui.slots[ui.activeSlot] = record;
    ui.lastSaved = JSON.stringify(game.getState());
    persist(false);

    if (!ui.timer) {
      ui.timer = window.setInterval(function () {
        if (!ui.started || game.isPaused()) return;
        const now = JSON.stringify(game.getState());
        if (now !== ui.lastSaved) persist(false);
      }, 4000);
    }
  }

  function showGenderStep() {
    showStep('gender');

    // 默认选中第一个空存档位；两个都满时默认存档位 1
    let target = 1;
    for (let slot = 1; slot <= MAX_SLOTS; slot++) {
      if (!ui.slots[slot]) { target = slot; break; }
    }
    selectSlot(target);
    renderSlotOptions();

    if (!ui.selectedGender) {
      const latest = ui.slots[1] && ui.slots[2]
        ? (ui.slots[1].savedAt >= ui.slots[2].savedAt ? ui.slots[1] : ui.slots[2])
        : (ui.slots[1] || ui.slots[2]);
      if (latest) selectGender(latest.gender);
    }
  }

  async function removeSlot(slot) {
    const record = ui.slots[slot];
    if (!record) return;
    const ok = window.confirm(
      '删除存档位 ' + slot + '？\n' +
      '这个存档里的横版位置、对话进度（' + progressText(record) + '）和单词本会一起清空，无法恢复。'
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
    enterBtn.addEventListener('click', showGenderStep);

    // 点击有存档的槽位卡片 → 继续该存档（并切换为当前存档）
    slotCards.forEach(function (card) {
      card.addEventListener('click', function () {
        if (ui.loading) return;
        const slot = Number(card.getAttribute('data-slot'));
        const record = ui.slots[slot];
        if (record) begin(record, slot);
      });
    });

    deleteBtns.forEach(function (btn) {
      btn.addEventListener('click', function (event) {
        event.stopPropagation();
        removeSlot(Number(btn.getAttribute('data-slot')));
      });
    });

    backBtn.addEventListener('click', function () {
      showStep('welcome');
      renderSave();
    });

    slotOptions.forEach(function (option) {
      option.addEventListener('click', function () {
        selectSlot(Number(option.getAttribute('data-slot')));
      });
    });

    genderCards.forEach(function (card) {
      card.addEventListener('click', function () {
        selectGender(card.getAttribute('data-gender'));
      });
    });

    startGameBtn.addEventListener('click', function () {
      if (!ui.selectedGender) return;
      const slot = ui.selectedSlot;
      const existing = ui.slots[slot];
      if (existing) {
        const ok = window.confirm('存档位 ' + slot + ' 已有存档（' + slotMetaText(existing) + '），新建会覆盖它，继续吗？');
        if (!ok) return;
      }

      const fresh = Store.emptyRecord(ui.selectedGender);
      fresh.action = { x: game.spawn.x, y: game.spawn.y, scene: 'dorm' };
      game.reset();
      game.setGender(ui.selectedGender);
      begin(fresh, slot);
    });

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
      if (!ui.started && event.key === 'Enter' && !stepGender.hidden && !startGameBtn.disabled) {
        startGameBtn.click();
      }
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
    bindEvents();
    renderSave();
    loadSlots().then(tryAutoPlay);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();