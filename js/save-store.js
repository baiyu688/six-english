/* 统一存档层：一个存档位 = 2D 横版进度 + 对话模式进度 + 单词本
 * window.DormStore
 * 记录结构（v2）：
 * {
 *   version: 2, gender, language, createdAt, savedAt,
 *   x, y, scene,                       // 顶层兼容后端旧字段
 *   action:   { x, y, scene },         // 2D 横版
 *   dialogue: { beatIndex, started, turns }, // 对话 / 探索模式
 *   words:    { key: { word, zh, count } }   // 单词本
 * }
 */
(function () {
  const PID_KEY = 'dorm302-player-id';
  const ACTIVE_SLOT_KEY = 'dorm302-active-slot';
  const SAVE_KEY_PREFIX = 'dorm302-save-';
  const WORDS_KEY_PREFIX = 'dorm302-collected-words-s';
  const LEGACY_WORDS_KEY = 'dorm302-collected-words';
  const MAX_SLOTS = 2;
  const API = '/api/save';

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (err) { return null; }
  }

  function safeSet(key, value) {
    try { localStorage.setItem(key, value); } catch (err) { /* noop */ }
  }

  function safeRemove(key) {
    try { localStorage.removeItem(key); } catch (err) { /* noop */ }
  }

  function ensurePlayer() {
    let id = safeGet(PID_KEY) || '';
    if (!id) {
      if (window.crypto && typeof window.crypto.randomUUID === 'function') {
        id = window.crypto.randomUUID();
      } else {
        id = 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
      }
      safeSet(PID_KEY, id);
    }
    return id;
  }

  function activeSlot() {
    return parseInt(safeGet(ACTIVE_SLOT_KEY), 10) === 2 ? 2 : 1;
  }

  function setActiveSlot(slot) {
    const value = Number(slot) === 2 ? 2 : 1;
    safeSet(ACTIVE_SLOT_KEY, String(value));
    return value;
  }

  function slotId(slot) {
    return ensurePlayer() + '-s' + slot;
  }

  function localKey(slot) {
    return SAVE_KEY_PREFIX + slotId(slot);
  }

  function readLocal(slot) {
    try {
      const raw = safeGet(localKey(slot));
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function writeLocal(slot, record) {
    try {
      safeSet(localKey(slot), JSON.stringify(record));
    } catch (err) { /* noop */ }
  }

  function readLocalWords(slot) {
    try {
      const raw = safeGet(WORDS_KEY_PREFIX + slot);
      const data = raw ? JSON.parse(raw) : null;
      return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
    } catch (err) {
      return {};
    }
  }

  function writeLocalWords(slot, words) {
    try {
      safeSet(WORDS_KEY_PREFIX + slot, JSON.stringify(words || {}));
    } catch (err) { /* noop */ }
  }

  function normalizeAppearance(raw, gender) {
    if (window.DormAppearance && window.DormAppearance.normalize) {
      return window.DormAppearance.normalize(raw, gender);
    }
    return {
      hoodie: '#8fa99a', hair: '#5b4436', skin: '#f1c7a5',
      hairStyle: 'long', accessory: 'none'
    };
  }

  function normalizeLanguage(code) {
    if (window.DormLanguage && window.DormLanguage.normalizeCode) {
      return window.DormLanguage.normalizeCode(code);
    }
    return 'en';
  }

  function normalizeName(raw) {
    return String(raw == null ? '' : raw).trim().slice(0, 12);
  }

  function normalizeAvatar(raw) {
    const s = String(raw == null ? '' : raw);
    return /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(s) && s.length <= 400000 ? s : '';
  }

  function normalizeInventory(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    raw.forEach(function (id) {
      const s = String(id == null ? '' : id).trim().slice(0, 24);
      if (s && out.length < 40) out.push(s);
    });
    return out;
  }

  function normalizeFridge(raw) {
    const out = {};
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      Object.keys(raw).forEach(function (id) {
        const key = String(id == null ? '' : id).trim().slice(0, 24);
        if (!key) return;
        const n = parseInt(raw[id], 10) || 0;
        out[key] = Math.max(0, Math.min(20, n));
      });
    }
    return out;
  }

  function emptyRecord(gender, appearance, language) {
    const now = new Date().toISOString();
    const normalizedGender = gender === 'male' ? 'male' : 'female';
    return {
      version: 2,
      gender: normalizedGender,
      language: normalizeLanguage(language),
      name: '',
      avatar: '',
      affinity: 0,
      deliveryAt: 0,
      inventory: [],
      fridge: {},
      appearance: normalizeAppearance(appearance, normalizedGender),
      createdAt: now,
      savedAt: now,
      scene: 'dorm',
      action: { x: null, y: null, scene: 'dorm' },
      dialogue: { beatIndex: 0, started: false, turns: 0 },
      words: {}
    };
  }

  function normalizeWords(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out = {};
    Object.keys(raw).forEach(function (key) {
      const item = raw[key];
      if (!item || typeof item !== 'object') return;
      const word = String(item.word || key || '').trim();
      if (!word) return;
      out[String(key).toLowerCase()] = {
        word: word,
        zh: String(item.zh || ''),
        count: Math.max(1, Math.min(9999, parseInt(item.count, 10) || 1))
      };
    });
    return out;
  }

  function normalize(record, slot) {
    if (!record || typeof record !== 'object') return null;
    const prev = record.action && typeof record.action === 'object' ? record.action : {};
    const x = Number(record.x !== undefined ? record.x : prev.x);
    const y = Number(record.y !== undefined ? record.y : prev.y);

    let words = record.words;
    if (!words || typeof words !== 'object') {
      // 迁移：旧版单词本单独存在 localStorage
      const legacy = readLocalWords(slot);
      words = legacy;
    }

    const dialogue = record.dialogue && typeof record.dialogue === 'object' ? record.dialogue : {};
    const beatIndex = Math.max(0, Math.min(99, parseInt(dialogue.beatIndex, 10) || 0));
    const gender = record.gender === 'male' ? 'male' : 'female';

    return {
      version: 2,
      gender: gender,
      language: normalizeLanguage(record.language),
      name: normalizeName(record.name),
      avatar: normalizeAvatar(record.avatar),
      affinity: Math.max(0, Math.min(100, parseInt(record.affinity, 10) || 0)),
      deliveryAt: Math.max(0, Number(record.deliveryAt) || 0),
      inventory: normalizeInventory(record.inventory),
      fridge: normalizeFridge(record.fridge),
      appearance: normalizeAppearance(record.appearance, gender),
      createdAt: record.createdAt || record.savedAt || new Date().toISOString(),
      savedAt: record.savedAt || new Date().toISOString(),
      scene: record.scene || 'dorm',
      action: {
        x: Number.isFinite(x) ? x : null,
        y: Number.isFinite(y) ? y : null,
        scene: (record.action && record.action.scene) || record.scene || 'dorm'
      },
      dialogue: {
        beatIndex: beatIndex,
        started: !!dialogue.started,
        turns: Math.max(0, parseInt(dialogue.turns, 10) || 0)
      },
      words: normalizeWords(words)
    };
  }

  function wordCount(record) {
    if (!record || !record.words) return 0;
    return Object.keys(record.words).length;
  }

  function isStaticHost() {
    const host = String(location.hostname || '').toLowerCase();
    if (!host) return false;
    return /(^|\.)github\.io$/.test(host)
      || /(^|\.)githubpages\.io$/.test(host)
      || /(^|\.)pages\.dev$/.test(host)
      || /(^|\.)netlify\.app$/.test(host)
      || /(^|\.)vercel\.app$/.test(host)
      || /(^|\.)gitlab\.io$/.test(host)
      || /(^|\.)gitee\.io$/.test(host)
      || /(^|\.)surge\.sh$/.test(host);
  }

  function remoteAvailable() {
    return location.protocol !== 'file:' && !isStaticHost();
  }

  async function fetchRemote(slot) {
    const res = await fetch(API + '?id=' + encodeURIComponent(slotId(slot)), { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data || data.ok === false) throw new Error('bad payload');
    return data.save || null;
  }

  async function loadSlot(slot) {
    const index = Number(slot) === 2 ? 2 : 1;
    let record = null;

    if (remoteAvailable()) {
      try {
        record = await fetchRemote(index);
      } catch (err) {
        record = null;
      }
    }

    if (!record) record = readLocal(index);

    const normalized = normalize(record, index);
    if (normalized) {
      writeLocal(index, normalized);
      writeLocalWords(index, normalized.words);
    }
    return normalized;
  }

  async function loadAll() {
    const result = { 1: null, 2: null };
    await Promise.all([1, 2].map(async function (slot) {
      result[slot] = await loadSlot(slot);
    }));
    return result;
  }

  async function save(slot, record) {
    const index = Number(slot) === 2 ? 2 : 1;
    const normalized = normalize(record, index);
    if (!normalized) return null;
    normalized.savedAt = new Date().toISOString();

    writeLocal(index, normalized);
    writeLocalWords(index, normalized.words);

    if (!remoteAvailable()) return normalized;

    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: slotId(index),
          save: {
            gender: normalized.gender,
            language: normalized.language,
            name: normalized.name,
            avatar: normalized.avatar,
            affinity: normalized.affinity,
            deliveryAt: normalized.deliveryAt,
            inventory: normalized.inventory,
            fridge: normalized.fridge,
            appearance: normalized.appearance,
            x: normalized.action.x,
            y: normalized.action.y,
            scene: normalized.scene,
            action: normalized.action,
            dialogue: normalized.dialogue,
            words: normalized.words,
            createdAt: normalized.createdAt
          }
        })
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!data || data.ok === false) throw new Error('save failed');
      const stored = normalize(data.save || normalized, index);
      writeLocal(index, stored);
      writeLocalWords(index, stored.words);
      return stored;
    } catch (err) {
      return normalized;
    }
  }

  async function removeSlot(slot) {
    const index = Number(slot) === 2 ? 2 : 1;
    safeRemove(localKey(index));
    safeRemove(WORDS_KEY_PREFIX + index);

    if (!remoteAvailable()) return true;

    try {
      const res = await fetch(API + '?id=' + encodeURIComponent(slotId(index)), { method: 'DELETE' });
      if (!res.ok) return false;
      const data = await res.json();
      return !!(data && data.ok !== false);
    } catch (err) {
      return false;
    }
  }

  // 兼容旧版单词存储键
  function migrateLegacyWords() {
    try {
      if (safeGet(WORDS_KEY_PREFIX + 1) || safeGet(WORDS_KEY_PREFIX + 2)) return;
      const raw = safeGet(LEGACY_WORDS_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        safeSet(WORDS_KEY_PREFIX + 1, JSON.stringify(data));
      }
    } catch (err) { /* noop */ }
  }

  window.DormStore = {
    MAX_SLOTS: MAX_SLOTS,
    API: API,
    ensurePlayer: ensurePlayer,
    activeSlot: activeSlot,
    setActiveSlot: setActiveSlot,
    slotId: slotId,
    emptyRecord: emptyRecord,
    normalize: normalize,
    wordCount: wordCount,
    readLocal: readLocal,
    readLocalWords: readLocalWords,
    migrateLegacyWords: migrateLegacyWords,
    loadSlot: loadSlot,
    loadAll: loadAll,
    save: save,
    removeSlot: removeSlot
  };

  migrateLegacyWords();
})();