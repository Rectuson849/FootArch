/* FootArch v2 — 순수 계산/검증 함수 (화면과 저장소를 모르는 코드) */
(function (FA) {
  'use strict';

  // 입력 허용 범위(오입력 방지용). 정상/비정상 판정 기준이 아니다.
  const RANGES = {
    weightKg:        { min: 10,  max: 250,  step: 0.1,   unit: 'kg',  digits: 1 },
    footLengthMm:    { min: 100, max: 400,  step: 1,     unit: 'mm',  digits: 0 },
    spanMm:          { min: 50,  max: 250,  step: 1,     unit: 'mm',  digits: 0 },
    sitHeightMm:     { min: 0,   max: 100,  step: 0.1,   unit: 'mm',  digits: 1 },
    standHeightMm:   { min: 0,   max: 100,  step: 0.1,   unit: 'mm',  digits: 1 },
    archIndex:       { min: 0,   max: 1,    step: 0.001, unit: '',    digits: 3 },
    peakPressureKpa: { min: 0,   max: 2000, step: 1,     unit: 'kPa', digits: 0 },
    guideHeightMm:   { min: 0,   max: 30,   step: 0.5,   unit: 'mm',  digits: 1 }
  };

  function toNum(v) {
    if (v === '' || v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  function inRange(key, v) {
    const r = RANGES[key], n = toNum(v);
    return n !== null && n >= r.min && n <= r.max;
  }
  function round(v, d) {
    if (v === null || v === undefined) return null;
    const p = Math.pow(10, d);
    return Math.round((v + Number.EPSILON) * p) / p;
  }

  // 주상골 하강 = 앉은 아치 높이 − 선 아치 높이 (mm, 0.1 단위)
  function navicularDrop(sit, stand) {
    const a = toNum(sit), b = toNum(stand);
    if (a === null || b === null) return null;
    return round(a - b, 1);
  }
  // 좌우 차이 = 오른발 − 왼발 (둘 다 있을 때만)
  function diffRL(left, right, digits) {
    const l = toNum(left), r = toNum(right);
    if (l === null || r === null) return null;
    return round(r - l, digits === undefined ? 1 : digits);
  }

  function footResult(foot) {
    foot = foot || {};
    return {
      footLengthMm: toNum(foot.footLengthMm),
      spanMm: toNum(foot.spanMm),
      sitHeightMm: toNum(foot.sitHeightMm),
      standHeightMm: toNum(foot.standHeightMm),
      navicularDropMm: navicularDrop(foot.sitHeightMm, foot.standHeightMm),
      archIndex: toNum(foot.archIndex),
      peakPressureKpa: toNum(foot.peakPressureKpa)
    };
  }

  // 표에 쓰는 행 목록(왼발/오른발/차이)
  const ROWS = [
    { key: 'footLengthMm',    label: '발 길이',       unit: 'mm',  digits: 0, icon: 'foot' },
    { key: 'spanMm',          label: '스팬',          unit: 'mm',  digits: 0, icon: 'span' },
    { key: 'sitHeightMm',     label: '앉은 아치 높이', unit: 'mm',  digits: 1, icon: 'arch' },
    { key: 'standHeightMm',   label: '선 아치 높이',   unit: 'mm',  digits: 1, icon: 'arch2' },
    { key: 'navicularDropMm', label: '주상골 하강',    unit: 'mm',  digits: 1, icon: 'drop', hl: true },
    { key: 'archIndex',       label: '아치 인덱스',    unit: '',    digits: 3, icon: 'ai' },
    { key: 'peakPressureKpa', label: '최대 족저압',    unit: 'kPa', digits: 0, icon: 'press', optional: true }
  ];

  function compare(session) {
    const L = footResult(session.feet.left), R = footResult(session.feet.right);
    return ROWS.map(function (row) {
      const l = L[row.key], r = R[row.key];
      return { row: row, left: l, right: r, diff: diffRL(l, r, row.digits === 0 ? 0 : row.digits) };
    });
  }

  function fmt(v, d) { return v === null || v === undefined ? '—' : Number(v).toFixed(d); }
  function fmtSigned(v, d) { return v === null || v === undefined ? '—' : (v > 0 ? '+' : '') + Number(v).toFixed(d); }

  function ageOf(birth, now) {
    if (!birth) return null;
    const b = new Date(birth), t = now || new Date();
    if (isNaN(b)) return null;
    let a = t.getFullYear() - b.getFullYear();
    if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) a--;
    return a;
  }

  FA.Calc = { RANGES, ROWS, toNum, inRange, round, navicularDrop, diffRL, footResult, compare, fmt, fmtSigned, ageOf };
})(window.FA = window.FA || {});
