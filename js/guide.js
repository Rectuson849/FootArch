/* FootArch v2 — 가이드 설정과 (아직 비어 있는) 자동 추천 규칙 구조.
 * 검증된 적용 기준이 등록되기 전에는 어떤 높이도 자동으로 계산·추천하지 않는다.
 * 아래 기본 높이 목록은 "선택 가능한 제품 규격 예시"일 뿐 처방 기준이 아니다. */
(function (FA) {
  'use strict';
  const S = FA.Storage;

  const DEFAULTS = {
    schemaVersion: 2,
    zones: [
      { id: 'medial-arch', label: '내측 아치 영역', enabled: true },
      { id: 'heel', label: '뒤꿈치', enabled: true },
      { id: 'metatarsal', label: '중족골 부근', enabled: true }
    ],
    heightsMm: [0, 2, 3, 4, 5, 6, 7],
    autoRecommend: false,   // 기본 OFF. 검증된 규칙이 없으면 켤 수 없다.
    guideRules: []          // 예: { ruleId, ruleVersion, verified:true, source, appliesTo:'navicularDropMm', table:[{min,max,heightMm,zone}] }
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function load() {
    const g = Object.assign(clone(DEFAULTS), S.read(S.KEYS.guide, {}));
    if (!Array.isArray(g.zones) || !g.zones.length) g.zones = clone(DEFAULTS.zones);
    if (!Array.isArray(g.heightsMm)) g.heightsMm = clone(DEFAULTS.heightsMm);
    if (!Array.isArray(g.guideRules)) g.guideRules = [];
    if (!hasVerifiedRule(g)) g.autoRecommend = false;
    return g;
  }
  function save(g) { return S.write(S.KEYS.guide, g); }
  function hasVerifiedRule(g) {
    return (g.guideRules || []).some(function (r) { return r && r.verified === true && r.ruleId && r.ruleVersion; });
  }
  function enabledZones(g) { return g.zones.filter(function (z) { return z.enabled; }); }
  function zoneLabel(g, id) {
    const z = g.zones.filter(function (x) { return x.id === id; })[0];
    return z ? z.label : null;
  }
  function setAutoRecommend(g, on) {
    if (on && !hasVerifiedRule(g)) return { ok: false, reason: '검증된 적용 기준(guideRules)이 등록되어 있지 않아 자동 추천을 켤 수 없어요.' };
    g.autoRecommend = !!on;
    return { ok: true };
  }
  // 자동 추천: 설정이 켜져 있고 검증된 규칙이 있을 때만 값을 돌려준다. 그 외에는 항상 null.
  function recommend(g, dropMm) {
    if (!g.autoRecommend || dropMm === null || dropMm === undefined) return null;
    const rule = g.guideRules.filter(function (r) { return r.verified === true && r.appliesTo === 'navicularDropMm' && Array.isArray(r.table); })[0];
    if (!rule) return null;
    const row = rule.table.filter(function (t) { return dropMm >= t.min && dropMm < t.max; })[0];
    return row ? { zone: row.zone || null, heightMm: row.heightMm, ruleId: rule.ruleId, ruleVersion: rule.ruleVersion } : null;
  }
  function applyRecommendation(guideFoot, rec) {
    if (!rec) return false;
    guideFoot.mode = 'auto'; guideFoot.zone = rec.zone; guideFoot.heightMm = rec.heightMm;
    guideFoot.ruleId = rec.ruleId; guideFoot.ruleVersion = rec.ruleVersion;
    return true;
  }

  FA.Guide = { DEFAULTS, load, save, hasVerifiedRule, enabledZones, zoneLabel, setAutoRecommend, recommend, applyRecommendation };
})(window.FA = window.FA || {});
