/* FootArch v2 — 측정 데이터 모델과 단계 정의. UI를 모르므로 나중에 센서가 같은 함수로 값을 넣을 수 있다. */
(function (FA) {
  'use strict';
  const C = FA.Calc;

  // 측정 위치 ①~⑤ 정의 (② 는 길잡이, ③ 이 실제 아치 높이 측정점)
  const LANDMARKS = [
    { no: 1, title: '뒤꿈치 끝', tag: '', color: 'amber',
      where: '발 뒤쪽 맨 끝(뒤꿈치 가장 뒤쪽 점)이에요.', how: '발 길이와 스팬을 잴 때 시작하는 점이에요.' },
    { no: 2, title: '안쪽 복사뼈', tag: '길잡이, 측정하지 않음', color: 'pink',
      where: '발목 안쪽에 튀어나온 둥근 뼈예요.', how: '주상골 결절(③)을 찾기 위한 길잡이일 뿐, 여기서는 높이를 재지 않아요.' },
    { no: 3, title: '주상골 결절', tag: '아치 높이 측정점', color: 'blue',
      where: '안쪽 복사뼈에서 발 안쪽을 따라 앞쪽·아래쪽으로 천천히 만지면 느껴지는 볼록한 뼈예요.', how: '앉은 자세와 선 자세 모두 바로 이 점에서 바닥까지의 높이를 재요.' },
    { no: 4, title: '엄지발가락 아래 볼록한 뼈', tag: '스팬 기준점', color: 'amber',
      where: '엄지발가락 뿌리 쪽의 볼록한 뼈(제1중족골두 부근)예요.', how: '뒤꿈치 끝(①)에서 이 점까지가 스팬이에요.' },
    { no: 5, title: '가장 긴 발가락 끝', tag: '', color: 'amber',
      where: '가장 길게 뻗은 발가락의 맨 끝이에요.', how: '뒤꿈치 끝(①)에서 이 점까지가 발 길이예요.' }
  ];

  // 측정 순서 1~7. key 는 feet.left / feet.right 안의 필드명(체중만 세션 공통 weightKg)
  const STEPS = [
    { id: 'weight', no: 1, title: '체중', sub: '(공통)', common: true, key: 'weightKg', required: true,
      head: '체중 측정', lms: [], desc: '체중을 재서 입력해요. 왼발·오른발에 공통으로 쓰이는 값이에요.' },
    { id: 'length', no: 2, title: '발 길이', sub: '(①~⑤)', key: 'footLengthMm', required: true,
      head: '발 길이 측정', lms: [1, 5], desc: '뒤꿈치 끝(①)에서 가장 긴 발가락 끝(⑤)까지의 거리를 재요.' },
    { id: 'span', no: 3, title: '스팬', sub: '(①~④)', key: 'spanMm', required: true,
      head: '스팬 측정', lms: [1, 4], desc: '뒤꿈치 끝(①)에서 엄지발가락 아래 볼록한 뼈(④)까지의 거리를 재요.' },
    { id: 'sit', no: 4, title: '아치 높이 - 앉은 자세', sub: '(③)', key: 'sitHeightMm', required: true,
      head: '아치 높이 측정 · 앉은 자세', lms: [3, 2], desc: '앉은 자세(무하중)에서 ③ 주상골 결절의 바닥 높이를 재요.',
      note: '높이를 재는 곳은 ③ 주상골 결절이에요. ② 안쪽 복사뼈는 ③을 찾기 위한 길잡이일 뿐, 측정점이 아니에요.' },
    { id: 'stand', no: 5, title: '아치 높이 - 선 자세', sub: '(③)', key: 'standHeightMm', required: true,
      head: '아치 높이 측정 · 선 자세', lms: [3, 2], desc: '선 자세(하중)에서, 앉았을 때와 정확히 같은 ③ 주상골 결절 점의 높이를 재요.',
      note: '앉은 자세에서 쟀던 같은 ③ 점에서 재요. ② 안쪽 복사뼈는 길잡이일 뿐 측정점이 아니에요.' },
    { id: 'ai', no: 6, title: '아치 인덱스', sub: '(선택)', key: 'archIndex', required: false,
      head: '아치 인덱스 입력', lms: [], desc: '아치 인덱스 = 중간 면적 ÷ 전체 면적. 알고 있을 때만 입력해요.' },
    { id: 'pressure', no: 7, title: '족저압', sub: '(선택)', key: 'peakPressureKpa', required: false,
      head: '족저압 입력', lms: [], desc: '최대 족저압을 알고 있을 때만 입력해요. 센서 연결 시 자동 입력될 자리예요.' }
  ];
  const STEP_BY_ID = {};
  STEPS.forEach(function (s) { STEP_BY_ID[s.id] = s; });

  const FOOT_KEYS = ['footLengthMm', 'spanMm', 'sitHeightMm', 'standHeightMm', 'archIndex', 'peakPressureKpa'];
  const FEET = ['left', 'right'];
  const FOOT_LABEL = { left: '왼발', right: '오른발' };
  const FOOT_CODE = { left: 'L', right: 'R' };

  function emptyFoot() {
    const o = {};
    FOOT_KEYS.forEach(function (k) { o[k] = null; });
    return o;
  }
  function emptyGuide() {
    return { mode: 'manual', zone: null, heightMm: null, ruleId: null, ruleVersion: null };
  }
  function newSession(device) {
    return {
      schemaVersion: 2,
      sessionId: FA.Storage.uid('s'),
      subjectId: null,                       // 저장 시 대상자와 연결
      displayMeasurementId: null,            // 시작 시 부여(예: DB01-20261101-001)
      startedAt: new Date().toISOString(),
      measuredAt: null,
      device: { deviceId: device.deviceId, deviceName: device.deviceName },
      subject: { name: '', birth: '', sex: '', memo: '' },
      weightKg: null,                        // 좌우 공통 — 발마다 중복 저장하지 않음
      feet: { left: emptyFoot(), right: emptyFoot() },   // 양발 모드도 항상 이 두 곳에 저장
      guide: { left: emptyGuide(), right: emptyGuide() },
      viewMode: 'both'
    };
  }

  // 값 입력의 단일 진입점: 화면 입력도, 이후 센서 어댑터도 이 함수를 쓴다.
  const listeners = [];
  function onChange(fn) { listeners.push(fn); }
  function setValue(session, stepId, foot, value) {
    const st = STEP_BY_ID[stepId];
    const n = C.toNum(value);
    if (st.common) session.weightKg = n;
    else session.feet[foot][st.key] = n;
    listeners.forEach(function (fn) { fn(session, stepId, foot, n); });
    return n;
  }
  function getValue(session, stepId, foot) {
    const st = STEP_BY_ID[stepId];
    return st.common ? session.weightKg : session.feet[foot][st.key];
  }

  function stepDone(session, stepId, feetList) {
    const st = STEP_BY_ID[stepId];
    if (st.common) return C.inRange('weightKg', session.weightKg);
    return feetList.every(function (f) {
      const v = session.feet[f][st.key];
      return st.required ? C.inRange(st.key, v) : (v === null || C.inRange(st.key, v));
    }) && (st.required || feetList.some(function (f) { return session.feet[f][st.key] !== null; }));
  }
  function footHasData(session, f) {
    return FOOT_KEYS.some(function (k) { return session.feet[f][k] !== null; });
  }
  function footComplete(session, f) {
    return STEPS.every(function (s) {
      return s.common || !s.required || C.inRange(s.key, session.feet[f][s.key]);
    });
  }
  // 결과 화면으로 넘어가기 위한 부족 항목: [{stepId, foot}]
  function missing(session) {
    const out = [];
    if (!C.inRange('weightKg', session.weightKg)) out.push({ stepId: 'weight', foot: null });
    const active = FEET.filter(function (f) { return footHasData(session, f); });
    if (!active.length) {
      out.push({ stepId: 'length', foot: 'left' });
      return out;
    }
    active.forEach(function (f) {
      STEPS.forEach(function (s) {
        if (!s.common && s.required && !C.inRange(s.key, session.feet[f][s.key])) out.push({ stepId: s.id, foot: f });
        if (!s.common && !s.required && session.feet[f][s.key] !== null && !C.inRange(s.key, session.feet[f][s.key])) out.push({ stepId: s.id, foot: f });
      });
    });
    return out;
  }
  function measuredFeet(session) {
    return FEET.filter(function (f) { return footHasData(session, f) && footComplete(session, f); });
  }
  function isDirty(session) {
    return !!(session.subject.name || session.weightKg !== null || FEET.some(function (f) { return footHasData(session, f); }));
  }

  FA.Measure = { LANDMARKS, STEPS, STEP_BY_ID, FEET, FOOT_LABEL, FOOT_CODE, FOOT_KEYS,
    emptyFoot, emptyGuide, newSession, onChange, setValue, getValue,
    stepDone, footHasData, footComplete, missing, measuredFeet, isDirty };
})(window.FA = window.FA || {});
