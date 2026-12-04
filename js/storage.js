/* FootArch v2 — localStorage 래퍼. 기존 키 footarch.records.v1 은 절대 읽거나 쓰지 않는다. */
(function (FA) {
  'use strict';
  const KEYS = {
    app: 'footarch.app.v2',        // { schemaVersion, subjects[], sessions[] }
    device: 'footarch.device.v2',  // { deviceId, deviceName }
    draft: 'footarch.draft.v2',    // 진행 중인 측정(자동 임시 저장)
    guide: 'footarch.guide.v2'     // 가이드 설정(위치/높이 옵션, 자동 추천, guideRules)
  };
  let memoryFallback = {};          // 저장소를 쓸 수 없을 때(시크릿 모드 등) 임시로 사용

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return key in memoryFallback ? memoryFallback[key] : fallback;
    }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { memoryFallback[key] = value; return false; }
  }
  function remove(key) {
    try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
    delete memoryFallback[key];
  }
  function uid(prefix) {
    let r;
    if (window.crypto && crypto.randomUUID) r = crypto.randomUUID();
    else r = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    return prefix + '_' + r;
  }

  FA.Storage = { KEYS, read, write, remove, uid };
})(window.FA = window.FA || {});
