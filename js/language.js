/* 语言注册表：引擎通过这里读取当前语言的内容、语音与评测配置
 * window.DormLanguage
 *
 * 用法：
 *   DormLanguage.register('en', { name, nativeName, speech, story, words, ... });
 *   DormLanguage.active();      // 当前语言包
 *   DormLanguage.setActive('ja');
 *
 * 说明：没有注册任何语言包时，active() 返回 null，调用方需自行回退默认内容。
 */
(function () {
  'use strict';

  const DEFAULT_CODE = 'en';
  const CODE_RE = /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/i;
  const packs = Object.create(null);
  const listeners = [];
  let activeCode = DEFAULT_CODE;

  function normalizeCode(code) {
    const value = String(code || '').trim().replace(/_/g, '-').toLowerCase();
    return CODE_RE.test(value) ? value : DEFAULT_CODE;
  }

  function register(code, pack) {
    if (!pack || typeof pack !== 'object') return null;
    const key = normalizeCode(code);
    if (!pack.code) pack.code = key;
    packs[key] = pack;
    if (!packs[activeCode]) activeCode = key;
    return pack;
  }

  function get(code) {
    return packs[normalizeCode(code)] || null;
  }

  function active() {
    return packs[activeCode] || packs[DEFAULT_CODE] || null;
  }

  function getActiveCode() {
    return activeCode;
  }

  function setActive(code) {
    const key = normalizeCode(code);
    if (!packs[key]) return false;
    if (key === activeCode) return true;
    activeCode = key;
    listeners.forEach(function (fn) {
      try { fn(key, packs[key]); } catch (err) { /* 单个监听器失败不影响切换 */ }
    });
    return true;
  }

  function list() {
    return Object.keys(packs).map(function (key) { return packs[key]; });
  }

  function onChange(fn) {
    if (typeof fn !== 'function') return function () {};
    listeners.push(fn);
    return function () {
      const index = listeners.indexOf(fn);
      if (index >= 0) listeners.splice(index, 1);
    };
  }

  window.DormLanguage = {
    DEFAULT_CODE: DEFAULT_CODE,
    normalizeCode: normalizeCode,
    register: register,
    get: get,
    active: active,
    activeCode: getActiveCode,
    setActive: setActive,
    list: list,
    onChange: onChange
  };
})();
