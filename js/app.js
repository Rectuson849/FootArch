/* FootArch v2 — 화면(UI) 흐름: STEP 1~4, 측정 기록, 장비 설정, 가이드 설정 */
(function (FA) {
  'use strict';
  const A = FA.Art, C = FA.Calc, M = FA.Measure, R = FA.Records, G = FA.Guide, D = FA.Device, Dr = FA.Draft;
  const APP_VERSION = 'Ver.0.0.16';
  const esc = A.esc, ic = A.icon;
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  const st = {
    view: 'flow', step: 1, maxStep: 1, sub: 1, session: null,
    saved: false, viewing: false, guide: null, device: null,
    rf: { q: '', date: '' }, openLm: null, manualOpen: { left: false, right: false }
  };
  const SEXES = ['남성', '여성', '기타'];
  const SEX_MARK = { '남성': '♂', '여성': '♀', '기타': '○' };

  /* ---------- 공통 도우미 ---------- */
  function feetList() { return st.session.viewMode === 'both' ? ['left', 'right'] : [st.session.viewMode]; }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fmtDT(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function ageText(birth) { const a = C.ageOf(birth); return a === null ? '' : ' (' + a + '세)'; }
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 3200);
  }
  let draftTimer = null;
  function saveDraftNow() {
    draftTimer = null;
    if (st.viewing || st.saved) return;           // 기록을 열람 중이거나 이미 저장된 세션은 임시 저장하지 않음
    if (!M.isDirty(st.session) && st.step === 1) return;
    Dr.save({ v: 2, step: st.step, maxStep: st.maxStep, sub: st.sub, savedAt: new Date().toISOString(), session: st.session });
  }
  function scheduleDraft() {
    if (st.viewing) return;
    clearTimeout(draftTimer);
    draftTimer = setTimeout(saveDraftNow, 150);
  }
  function flushDraft() { if (draftTimer !== null) { clearTimeout(draftTimer); saveDraftNow(); } }
  function touched() { st.saved = false; scheduleDraft(); }
  function newFlow() {
    st.device = D.load();
    st.session = M.newSession(st.device);
    st.session.displayMeasurementId = R.nextDisplayId(st.device.deviceId, st.session.startedAt);
    st.step = 1; st.maxStep = 1; st.sub = 1; st.saved = false; st.viewing = false; st.view = 'flow';
    st.openLm = null; st.manualOpen = { left: false, right: false };
    render();
  }
  function step1Missing() {
    const s = st.session, m = [];
    if (!s.device.deviceId.trim()) m.push('장비 ID');
    if (!s.device.deviceName.trim()) m.push('장비 이름');
    if (!s.subject.name.trim()) m.push('이름');
    if (!s.subject.birth) m.push('생년월일');
    if (!s.subject.sex) m.push('성별');
    return m;
  }
  function canReach(n) {
    if (n === 1) return true;
    if (step1Missing().length) return false;
    if (n === 2) return true;
    return M.missing(st.session).length === 0;
  }

  /* ---------- 대화상자 ---------- */
  let dlgOpener = null, dlgNoEsc = false;
  function openDlg(html, opts) {
    opts = opts || {};
    dlgOpener = document.activeElement; dlgNoEsc = !!opts.noEsc;
    $('#dlgRoot').innerHTML = '<div class="mask"><div class="dlg' + (opts.wide ? ' wide' : '') + '" role="dialog" aria-modal="true" aria-labelledby="dlgT">' + html + '</div></div>';
    const f = $('#dlgRoot .dlg [data-first]') || $('#dlgRoot .dlg button, #dlgRoot .dlg input');
    if (f) f.focus();
  }
  function closeDlg() {
    $('#dlgRoot').innerHTML = '';
    if (dlgOpener && dlgOpener.focus && document.contains(dlgOpener)) dlgOpener.focus();
    dlgOpener = null;
  }
  function resumeDialog(draft) {
    const s = draft && draft.session;
    openDlg('<h2 id="dlgT">진행 중인 측정이 있습니다.</h2><p>' + (s && s.subject.name ? esc(s.subject.name) + ' · ' : '') + esc(s ? s.displayMeasurementId : '') +
      '<br><span class="hint">임시 저장: ' + esc(fmtDT(draft && draft.savedAt)) + '</span></p><div class="acts">' +
      '<button class="btn" data-act="dlg-new">새 측정</button><button class="btn pri" data-act="dlg-continue" data-first>계속하기</button></div>', { noEsc: true });
  }

  /* ---------- 새 측정 / 이어하기 ---------- */
  function requestNew() {
    const draft = Dr.load();
    if (st.viewing) {
      if (draft && draft.session && M.isDirty(draft.session)) { resumeDialog(draft); return; }
      newFlow(); return;
    }
    if (M.isDirty(st.session) && !st.saved) { resumeDialog({ session: st.session, savedAt: new Date().toISOString() }); st._inMemory = true; return; }
    Dr.clear(); newFlow();
  }
  function continueDraft() {
    if (st._inMemory) { st._inMemory = false; closeDlg(); st.view = 'flow'; render(); return; }
    const d = Dr.load(); closeDlg();
    if (d && d.session) {
      st.session = d.session; st.step = d.step || 1; st.maxStep = d.maxStep || st.step; st.sub = d.sub || 1;
      st.saved = false; st.viewing = false; st.view = 'flow'; st.device = D.load();
      render();
    } else newFlow();
  }

  /* ---------- 헤더 / 단계 표시 ---------- */
  function drawHeader() {
    const v = st.view, cur = function (k) { return v === k ? ' aria-current="page"' : ''; };
    $('#hdr').innerHTML = '<div class="brand"><span class="o2">O2Lab</span><span class="fa">FootArch</span><span class="sys">발 아치 분석 시스템</span></div>' +
      '<nav class="nav" aria-label="주 메뉴">' +
      '<button type="button" data-act="nav-new" aria-label="새 측정">' + ic('users') + '<span class="t">새 측정</span></button>' +
      '<button type="button" data-act="nav-records" aria-label="측정 기록"' + cur('records') + '>' + ic('doc') + '<span class="t">측정 기록</span></button>' +
      '<button type="button" data-act="nav-device" aria-label="장비 설정"' + cur('device') + '>' + ic('gear') + '<span class="t">장비 설정</span></button>' +
      '<button type="button" data-act="nav-guide" aria-label="가이드 설정"' + cur('guide') + '>' + ic('sliders') + '<span class="t">가이드 설정</span></button>' +
      '<span class="ver">' + APP_VERSION + '</span></nav>';
  }
  function drawStepper() {
    const names = ['측정 준비', '발 측정', '측정 결과', '가이드 적용'];
    $('#stepper').innerHTML = '<ol>' + names.map(function (t, i) {
      const n = i + 1, cur = n === st.step, done = !cur && (n < st.step || n < st.maxStep);
      const ok = canReach(n);
      return '<li class="' + (cur ? 'cur' : done ? 'done' : '') + '"><button type="button" data-act="goto-step" data-n="' + n + '" aria-label="' + n + '단계 ' + t + (done ? ' 완료' : '') + '"' + (cur && st.view === 'flow' ? ' aria-current="step"' : '') + (ok ? '' : ' disabled') + '>' +
        '<span class="n">' + n + '</span><span class="t">' + t + '</span>' + (done ? '<span class="tick" aria-hidden="true">✓</span>' : '') + '</button></li>';
    }).join('') + '</ol>';
  }
  function titleBlock(icon, no, title, sub) {
    return '<div><div class="ttl"><span class="ticon">' + ic(icon) + '</span><div><div class="stp">STEP ' + no + '</div><h1>' + title + '</h1></div></div>' + (sub ? '<p class="subtxt">' + sub + '</p>' : '') + '</div>';
  }

  /* ---------- STEP 1 ---------- */
  function view1() {
    const S = st.session, d = S.device, u = S.subject;
    $('#view').innerHTML = '<section class="s1" aria-label="STEP 1 측정 준비">' +
      '<div class="hero">' + titleBlock('clip', 1, '측정 준비', '장비와 측정 대상자의<br>정보를 확인해 주세요.') + A.heroFoot() + '</div>' +
      '<div class="card c-dev"><h2 class="chd"><span class="bi">' + ic('box') + '</span>장비 정보</h2><div class="cbody">' +
      '<label class="lb" for="fDevId">장비 ID <em>*</em></label><input class="inp" id="fDevId" data-in="dev" data-k="deviceId" autocomplete="off" value="' + esc(d.deviceId) + '">' +
      '<label class="lb" for="fDevName">장비 이름 <em>*</em></label><input class="inp" id="fDevName" data-in="dev" data-k="deviceName" autocomplete="off" value="' + esc(d.deviceName) + '">' +
      '<div style="text-align:right"><button type="button" class="btn devbtn" data-act="nav-device">' + ic('gear') + ' 장비 설정</button></div></div></div>' +
      '<div class="card c-usr"><h2 class="chd"><span class="bi">' + ic('user') + '</span>사용자 정보</h2><div class="cbody">' +
      '<label class="lb" for="fName">이름 <em>*</em></label><input class="inp" id="fName" data-in="subj" data-k="name" autocomplete="off" value="' + esc(u.name) + '">' +
      '<label class="lb" for="fBirth">생년월일 <em>*</em></label><input class="inp" type="date" id="fBirth" data-in="subj" data-k="birth" max="' + new Date().toISOString().slice(0, 10) + '" value="' + esc(u.birth) + '">' +
      '<div class="lb" id="lSex">성별 <em>*</em></div><div class="seg" role="radiogroup" aria-labelledby="lSex">' +
      SEXES.map(function (x) { return '<button type="button" role="radio" aria-checked="' + (u.sex === x) + '" data-act="sex" data-v="' + esc(x) + '">' + SEX_MARK[x] + ' ' + x + '</button>'; }).join('') + '</div>' +
      '<label class="lb" for="fMemo">메모 (선택)</label><input class="inp" id="fMemo" data-in="subj" data-k="memo" autocomplete="off" placeholder="예) 재검사, 특이사항 등" value="' + esc(u.memo) + '">' +
      '<p class="note" id="subjNote"></p></div></div>' +
      '<div class="idbar"><span class="ticon">' + ic('clip') + '</span><div class="lab">측정자 ID <small>(자동생성)</small></div><div><div class="big" id="midv"></div><div class="hint" id="idHint"></div></div></div>' +
      '<div class="go"><button type="button" class="btn-big" id="startBtn" data-act="start">발 측정 시작 ' + ic('arrowR') + '</button><div class="err" id="err1" role="alert"></div></div></section>';
    refresh1();
  }
  function refresh1() {
    const S = st.session, miss = step1Missing(), n = R.subjectHistoryCount(S.subject);
    $('#midv').textContent = S.displayMeasurementId;
    const code = D.code(S.device.deviceId), ds = S.displayMeasurementId.split('-')[1], seq = S.displayMeasurementId.split('-')[2];
    $('#idHint').innerHTML = ic('info') + ' 장비(' + esc(code) + ') + 측정일(' + esc(ds) + ') + 일련번호(' + esc(seq) + ')';
    $('#startBtn').disabled = miss.length > 0;
    $('#err1').textContent = miss.length ? '필수 입력: ' + miss.join(', ') : '';
    $('#subjNote').textContent = (S.subject.name && S.subject.birth && S.subject.sex && n) ? '이전 측정 ' + n + '건이 있는 대상자와 연결돼요.' : '';
  }

  /* ---------- STEP 2 ---------- */
  function artFor(step, f) {
    const S = st.session, foot = S.feet[f], side = f;
    const label = M.FOOT_LABEL[f] + ' ' + step.title;
    if (step.id === 'length') return A.footSide({ side: side, mode: 'length', label: label });
    if (step.id === 'span') return A.footSide({ side: side, mode: 'span', label: label });
    if (step.id === 'sit') return A.footSide({ side: side, mode: 'height', stand: foot.sitHeightMm, label: label });
    if (step.id === 'stand') return A.footSide({ side: side, mode: 'height', stand: foot.standHeightMm, label: label });
    return A.footSide({ side: side, mode: 'plain', label: label });
  }
  function legendFor(step) {
    const ch = function (n, t) { return '<span class="chip"><i>' + n + '</i>' + t + '</span>'; };
    if (step.id === 'length') return ch('①', '뒤꿈치 끝') + '→' + ch('⑤', '가장 긴 발가락 끝');
    if (step.id === 'span') return ch('①', '뒤꿈치 끝') + '→' + ch('④', '엄지발가락 아래 볼록한 뼈');
    if (step.id === 'sit' || step.id === 'stand') return '<span class="chip" style="border-color:#9cc2f7"><i style="background:#1769e0">③</i>주상골 결절에서 바닥까지</span>';
    return '';
  }
  function inputHTML(step, f) {
    const r = C.RANGES[step.key], S = st.session;
    const v = step.common ? S.weightKg : S.feet[f][step.key];
    const label = step.common ? '체중 (좌우 공통)' : M.FOOT_LABEL[f] + ' ' + step.title.replace('아치 높이 - ', '아치 높이 ');
    const id = step.common ? 'in_weight' : 'in_' + f;
    return '<div class="inbox"><label class="l" for="' + id + '">' + esc(label) + '</label><div class="inrow">' + ic('pencil') +
      '<input id="' + id + '" type="number" inputmode="decimal" data-in="meas" data-step="' + step.id + '" data-foot="' + (f || '') + '" min="' + r.min + '" max="' + r.max + '" step="' + r.step + '" value="' + (v === null ? '' : v) + '" aria-label="' + esc(label) + ' (' + (r.unit || '단위 없음') + ')">' +
      '<span class="u">' + r.unit + '</span></div></div>';
  }
  function lmPanel(step) {
    const act = step.lms;
    const items = M.LANDMARKS.map(function (l) {
      const on = act.indexOf(l.no) >= 0, dim = act.length && !on;
      const open = st.openLm === l.no;
      return '<li class="' + (on ? 'act' : '') + (dim ? ' dim' : '') + '"><button type="button" data-act="lm" data-n="' + l.no + '" aria-expanded="' + open + '" aria-label="' + l.no + '번 ' + esc(l.title) + (l.tag ? ', ' + esc(l.tag) : '') + '">' +
        '<span class="mkn ' + l.color + '">' + l.no + '</span><span>' + esc(l.title) + (l.tag ? '<span class="tg ' + l.color + '">(' + esc(l.tag) + ')</span>' : '') +
        (open ? '<span class="lmdetail">' + esc(l.where) + ' ' + esc(l.how) + '</span>' : '') + '</span></button></li>';
    }).join('');
    return '<div class="card lmcard"><h2 class="chd blue"><span style="display:inline-grid;place-items:center;width:1.5em;height:1.5em;border-radius:50%;background:#fff;color:#1769e0">' + ic('foot') + '</span>측정 위치 (5개)</h2><div class="cbody">' +
      A.landmarkFoot(act) + '<ul class="lmlist">' + items + '</ul></div></div>';
  }
  function view2() {
    const S = st.session, step = M.STEPS[st.sub - 1], feet = feetList();
    const tabs = [['left', '왼발 (L)'], ['right', '오른발 (R)'], ['both', '양발 (L+R)']].map(function (t) {
      return '<button type="button" role="tab" id="tab_' + t[0] + '" data-act="feet-mode" data-v="' + t[0] + '" aria-selected="' + (S.viewMode === t[0]) + '" tabindex="' + (S.viewMode === t[0] ? 0 : -1) + '">' + ic('foot') + t[1] + '</button>';
    }).join('');
    const subs = M.STEPS.map(function (s) {
      const done = M.stepDone(S, s.id, feet);
      return '<li><button type="button" data-act="sub" data-n="' + s.no + '"' + (s.no === st.sub ? ' aria-current="step"' : '') + '><span class="n">' + s.no + '</span><span>' + esc(s.title) + ' <span class="sb">' + esc(s.sub) + '</span></span>' +
        (done ? '<span class="ck" aria-label="입력 완료">✓</span>' : '') + '</button></li>';
    }).join('');
    let center;
    if (step.common) {
      center = '<div class="fcard commonbox"><span class="fbadge">좌우 공통</span><div class="art" style="text-align:center;color:#1769e0;font-size:4rem;line-height:1.2">' + ic('user') + '</div>' + inputHTML(step, null) + '</div>';
    } else {
      center = '<div class="feetrow' + (feet.length === 1 ? ' one' : '') + '">' + feet.map(function (f) {
        return '<div class="fcard" data-fcard="' + f + '"><span class="fbadge">' + M.FOOT_LABEL[f] + ' (' + M.FOOT_CODE[f] + ')</span><div class="art">' + artFor(step, f) + '</div>' + inputHTML(step, f) + '</div>';
      }).join('') + '</div>';
    }
    $('#view').innerHTML = '<section class="s2" aria-label="STEP 2 발 측정">' +
      '<div class="col-l">' + titleBlock('foot', 2, '발 측정', '안내에 따라 왼발과 오른발을<br>측정해 주세요.') + '<ol class="subs" aria-label="측정 순서">' + subs + '</ol></div>' +
      '<div class="col-c"><div class="tabs" role="tablist" aria-label="측정할 발 선택">' + tabs + '</div>' +
      '<div class="panel" role="tabpanel" aria-labelledby="tab_' + S.viewMode + '"><div class="ph"><h2>' + esc(step.head) + '</h2>' + legendFor(step) + '</div>' +
      '<p class="hint" style="margin:0 0 .3rem">' + esc(step.desc) + '</p>' + (step.note ? '<p class="stepnote">' + esc(step.note) + '</p>' : '') + center +
      '<div class="err" id="err2" role="alert"></div>' +
      '<div class="navrow"><button type="button" class="btn" data-act="prev2">' + ic('arrowL') + ' 이전 단계</button>' +
      '<span class="dots" aria-hidden="true">' + [0, 1, 2, 3].map(function (i) { return '<i class="' + (i === [0, 0, 1, 1, 2, 2, 3, 3][st.sub] ? 'on' : '') + '"></i>'; }).join('') + '</span>' +
      '<button type="button" class="btn pri" data-act="next2">' + (st.sub < 7 ? '다음 단계' : '측정 결과 보기') + ' ' + ic('arrowR') + '</button></div></div></div>' +
      '<div class="col-r">' + lmPanel(step) + '</div></section>';
  }
  function onMeasInput(el) {
    const step = M.STEP_BY_ID[el.dataset.step], f = el.dataset.foot || null, S = st.session;
    const val = M.setValue(S, step.id, f, el.value);
    el.classList.toggle('bad', el.value !== '' && !C.inRange(step.key, val));
    const feet = feetList();
    $$('.subs li').forEach(function (li, i) {
      const done = M.stepDone(S, M.STEPS[i].id, feet), b = $('button', li), ck = $('.ck', b);
      if (done && !ck) b.insertAdjacentHTML('beforeend', '<span class="ck" aria-label="입력 완료">✓</span>');
      if (!done && ck) ck.remove();
    });
    if (f && (step.id === 'sit' || step.id === 'stand')) { const a = $('[data-fcard="' + f + '"] .art'); if (a) a.innerHTML = artFor(step, f); }
    $('#err2').textContent = '';
    touched();
  }
  function next2() {
    const S = st.session, step = M.STEPS[st.sub - 1], feet = feetList(), err = $('#err2');
    const bad = (step.common ? [null] : feet).some(function (f) {
      const v = M.getValue(S, step.id, f);
      return v !== null && !C.inRange(step.key, v);
    });
    if (bad) { err.textContent = step.title + ' 값이 입력 범위(' + C.RANGES[step.key].min + '~' + C.RANGES[step.key].max + ' ' + C.RANGES[step.key].unit + ')를 벗어났어요.'; return; }
    if (st.sub < 7) { st.sub++; view2(); scheduleDraft(); focusMain(); return; }
    const miss = M.missing(S);
    if (miss.length) {
      const m = miss[0], s2 = M.STEP_BY_ID[m.stepId];
      st.sub = s2.no;
      if (m.foot && S.viewMode !== 'both') S.viewMode = m.foot;
      view2();
      $('#err2').textContent = '"' + s2.title + '"' + (m.foot ? ' (' + M.FOOT_LABEL[m.foot] + ')' : '') + ' 값을 확인해 주세요.';
      return;
    }
    go(3);
  }

  /* ---------- STEP 3 ---------- */
  function vizHTML(f, S) {
    const r = C.footResult(S.feet[f]), has = M.footHasData(S, f);
    return '<div class="vz"><span class="fbadge">' + M.FOOT_LABEL[f] + ' (' + M.FOOT_CODE[f] + ')</span>' +
      A.footSide({ side: f, mode: 'result', sit: r.sitHeightMm, stand: r.standHeightMm, label: M.FOOT_LABEL[f] + ' 아치 시각화' }) +
      (has ? '<table><tbody><tr><td>앉은 높이</td><td>' + C.fmt(r.sitHeightMm, 1) + ' mm</td></tr><tr><td>선 높이</td><td>' + C.fmt(r.standHeightMm, 1) + ' mm</td></tr>' +
        '<tr class="hl"><td>하강</td><td>' + C.fmt(r.navicularDropMm, 1) + ' mm</td></tr></tbody></table>' : '<p class="hint" style="text-align:center">측정하지 않았어요</p>') + '</div>';
  }
  function compareTable(S) {
    const rows = C.compare(S).filter(function (x) { return !x.row.optional || x.left !== null || x.right !== null; });
    return '<div class="tblwrap"><table class="cmp"><thead><tr><th scope="col">항목</th><th scope="col">왼발 (L)</th><th scope="col">오른발 (R)</th><th scope="col">차이 (R-L)</th></tr></thead><tbody>' +
      rows.map(function (x) {
        return '<tr class="' + (x.row.hl ? 'hl' : '') + '"><td>' + ic(x.row.icon) + x.row.label + (x.row.unit ? '' : '') + '</td><td class="n">' + C.fmt(x.left, x.row.digits) + '</td><td class="n">' + C.fmt(x.right, x.row.digits) + '</td><td class="n">' + C.fmtSigned(x.diff, x.row.digits) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function chartsHTML(S) {
    const L = C.footResult(S.feet.left), Rr = C.footResult(S.feet.right);
    return A.barChart({ title: '아치 높이 (mm)', digits: 1, groups: [{ label: '앉은 높이', l: L.sitHeightMm, r: Rr.sitHeightMm }, { label: '선 높이', l: L.standHeightMm, r: Rr.standHeightMm }] }) +
      A.barChart({ title: '주상골 하강 (mm)', digits: 1, groups: [{ label: '하강', l: L.navicularDropMm, r: Rr.navicularDropMm }] });
  }
  function summaryItems(S) {
    const L = C.footResult(S.feet.left), Rr = C.footResult(S.feet.right), out = [];
    const pair = function (a, b, d, u) { return (a !== null ? '좌 ' + C.fmt(a, d) + u : '') + (a !== null && b !== null ? ' / ' : '') + (b !== null ? '우 ' + C.fmt(b, d) + u : ''); };
    if (L.navicularDropMm !== null || Rr.navicularDropMm !== null) out.push(['', '주상골 하강: ' + pair(L.navicularDropMm, Rr.navicularDropMm, 1, ' mm')]);
    if (L.archIndex !== null || Rr.archIndex !== null) out.push(['', '아치 인덱스: ' + pair(L.archIndex, Rr.archIndex, 3, '')]);
    if (L.peakPressureKpa !== null || Rr.peakPressureKpa !== null) out.push(['', '최대 족저압: ' + pair(L.peakPressureKpa, Rr.peakPressureKpa, 0, ' kPa')]);
    [['left', L], ['right', Rr]].forEach(function (p) {
      if (p[1].navicularDropMm !== null && p[1].navicularDropMm <= 0) out.push(['w', M.FOOT_LABEL[p[0]] + ' 주상골 하강이 0 이하예요. 앉은·선 자세 측정값을 다시 확인해 주세요.']);
    });
    return out;
  }
  function infoBar(S) {
    const cells = [['측정 ID', S.displayMeasurementId], ['이름', S.subject.name], ['생년월일', S.subject.birth + ageText(S.subject.birth)], ['성별', S.subject.sex],
      ['체중', S.weightKg === null ? '—' : S.weightKg + ' kg'], ['측정일시', fmtDT(S.measuredAt || S.startedAt)], ['장비', S.device.deviceId, S.device.deviceName]];
    return '<div class="infobar" role="group" aria-label="측정 정보"><div class="lab">' + ic('doc') + '측정 정보</div><dl>' +
      cells.map(function (c) { return '<div class="cell"><dt>' + c[0] + '</dt><dd>' + esc(c[1]) + (c[2] ? '<small>' + esc(c[2]) + '</small>' : '') + '</dd></div>'; }).join('') + '</dl></div>';
  }
  function view3() {
    const S = st.session;
    $('#view').innerHTML = '<section class="s3" aria-label="STEP 3 측정 결과">' +
      '<div class="s3top">' + titleBlock('chart', 3, '측정 결과', '') + infoBar(S) + '</div>' +
      '<div class="card"><h2 class="chd blue">' + ic('chart') + ' 주요 측정값 비교 (mm)</h2>' + compareTable(S) + '</div>' +
      '<div class="card"><h2 class="chd blue">' + ic('foot') + ' 발 아치 시각화 (측정 결과)</h2><div class="vizrow">' + vizHTML('left', S) + vizHTML('right', S) + '</div></div>' +
      '<div class="s3bot"><div class="card"><h2 class="chd"><span class="bi">' + ic('chart') + '</span>비교 그래프</h2><div class="charts">' + chartsHTML(S) + '</div></div>' +
      '<div class="card"><h2 class="chd"><span class="bi">' + ic('check') + '</span>측정 요약</h2><ul class="sumlist">' +
      summaryItems(S).map(function (i) { return '<li class="' + i[0] + '">' + ic(i[0] === 'w' ? 'info' : 'check') + '<span>' + esc(i[1]) + '</span></li>'; }).join('') + '</ul></div></div>' +
      '<div class="actions"><button type="button" class="btn" data-act="prev3">' + ic('arrowL') + ' 이전 단계</button><div class="grp">' +
      '<button type="button" class="btn" data-act="preview">' + ic('doc') + ' 결과지 보기</button><button type="button" class="btn" data-act="pdf">' + ic('pdf') + ' PDF 저장</button>' +
      '<button type="button" class="btn" data-act="print">' + ic('print') + ' 인쇄</button></div>' +
      '<button type="button" class="btn pri" data-act="next3">가이드 적용 ' + ic('arrowR') + '</button></div></section>';
  }

  /* ---------- STEP 4 ---------- */
  function gcard(f) {
    const S = st.session, g = S.guide[f], has = M.footHasData(S, f), r = C.footResult(S.feet[f]);
    const head = '<h2 class="chd blue">' + M.FOOT_LABEL[f] + ' (' + M.FOOT_CODE[f] + ')</h2>';
    if (!has) return '<div class="card gcard" data-g="' + f + '">' + head + '<div class="cbody"><p class="empty">이 발은 측정하지 않았어요.</p></div></div>';
    const zl = g.zone ? G.zoneLabel(st.guide, g.zone) || g.zone : null;
    const rec = G.recommend(st.guide, r.navicularDropMm);
    const hv = g.heightMm === null ? '미선택' : '<span>' + g.heightMm + '</span> <small>mm</small>';
    const desc = g.heightMm === null ? '(아래에서 높이를 선택해 주세요)' :
      (g.mode === 'auto' ? '자동 추천 · 규칙 ' + esc(g.ruleId) + ' v' + esc(g.ruleVersion) : '(전문가가 직접 선택한 값)');
    const zones = st.guide.zones.filter(function (z) { return z.enabled || z.id === g.zone; });
    return '<div class="card gcard" data-g="' + f + '">' + head + '<div class="cbody">' +
      A.footSide({ side: f, mode: 'guide', stand: r.standHeightMm, zoneSet: !!g.zone, zoneLabel: zl, label: M.FOOT_LABEL[f] + ' 가이드 적용 위치' }) +
      '<div class="gbig" aria-live="polite"><div class="l">' + ic('layers') + ' 권장 가이드 높이</div><div class="v" data-gv="' + f + '">' + hv + '</div><div class="d" data-gd="' + f + '">' + desc + '</div></div>' +
      '<div class="gctl"><div class="row"><label class="lb2" for="z_' + f + '">위치</label><select class="inp" id="z_' + f + '" data-in="zone" data-f="' + f + '" style="flex:1"><option value="">위치 선택</option>' +
      zones.map(function (z) { return '<option value="' + esc(z.id) + '"' + (g.zone === z.id ? ' selected' : '') + '>' + esc(z.label) + '</option>'; }).join('') + '</select></div>' +
      '<div class="row"><span class="lb2" id="hl_' + f + '">높이(mm)</span><div class="hchips" role="group" aria-labelledby="hl_' + f + '">' +
      st.guide.heightsMm.map(function (h) { return '<button type="button" data-act="h-chip" data-f="' + f + '" data-h="' + h + '" aria-pressed="' + (g.heightMm === h) + '">' + h + '</button>'; }).join('') + '</div></div>' +
      '<div class="row"><button type="button" class="btn" data-act="manual-toggle" data-f="' + f + '" aria-expanded="' + st.manualOpen[f] + '">' + ic('pencil') + ' 수동 입력</button>' +
      (rec ? '<button type="button" class="btn pri" data-act="apply-rec" data-f="' + f + '">추천 적용 (' + rec.heightMm + ' mm)</button>' : '') +
      (g.heightMm !== null ? '<button type="button" class="btn" data-act="h-clear" data-f="' + f + '">선택 해제</button>' : '') + '</div>' +
      (st.manualOpen[f] ? '<div class="mrow"><label class="lb2" for="m_' + f + '">직접 입력</label><input class="inp" id="m_' + f + '" type="number" inputmode="decimal" min="0" max="' + C.RANGES.guideHeightMm.max + '" step="0.5" data-in="manual" data-f="' + f + '" value="' + (g.heightMm === null ? '' : g.heightMm) + '"><span>mm</span></div>' : '') +
      '</div></div></div>';
  }
  function view4() {
    $('#view').innerHTML = '<section class="s4" aria-label="STEP 4 아치 가이드 적용">' +
      '<div class="col-l">' + titleBlock('layers', 4, '아치 가이드 적용', '측정 결과를 바탕으로 가이드 부착<br>위치와 높이를 정해 주세요.') + A.insole() +
      '<div class="infocard"><h2>' + ic('info') + ' 가이드 안내</h2><ul>' +
      '<li>' + ic('check') + '<span>가이드는 발 안쪽 아치(③ 주상골 결절 하방) 영역에 부착해요.</span></li>' +
      '<li>' + ic('check') + '<span>높이는 전문가가 제품 규격 중에서 선택해요. 검증된 적용 기준이 등록되기 전에는 자동으로 계산하지 않아요.</span></li>' +
      '<li>' + ic('check') + '<span>부착 후 보행해 보고 편안함과 지지감을 확인해 주세요.</span></li></ul></div></div>' +
      gcard('left') + gcard('right') +
      '<div class="actions"><button type="button" class="btn" data-act="prev4">' + ic('arrowL') + ' 이전 단계</button><div class="grp">' +
      '<button type="button" class="btn" data-act="print-guide">' + ic('print') + ' 적용 가이드 출력 (PDF)</button>' +
      '<button type="button" class="btn" id="saveBtn" data-act="save">' + ic('save') + ' <span>' + (st.saved ? '저장됨 ✓' : '측정 기록 저장') + '</span></button></div>' +
      '<button type="button" class="btn pri" data-act="newm">' + ic('home') + ' 새 측정 시작</button></div></section>';
  }
  function setGuide(f, patch) {
    const g = st.session.guide[f];
    Object.assign(g, patch);
    if (!patch.ruleId) { g.ruleId = patch.ruleId === undefined ? null : patch.ruleId; }
    touched();
  }
  function refreshSaveBtn() { const b = $('#saveBtn span'); if (b) b.textContent = st.saved ? '저장됨 ✓' : '측정 기록 저장'; }
  function rerender4(focusSel) { view4(); if (focusSel) { const e = $(focusSel); if (e) e.focus(); } }
  function saveRecord() {
    const S = st.session;
    if (!S.measuredAt) S.measuredAt = new Date().toISOString();
    const rec = R.saveSession(S);
    if (!rec) { toast('브라우저 저장소에 저장하지 못했어요. 저장 공간 설정을 확인해 주세요.'); return; }
    S.subjectId = rec.subjectId; S.displayMeasurementId = rec.displayMeasurementId; S.measuredAt = rec.measuredAt;
    st.saved = true; Dr.clear(); clearTimeout(draftTimer); refreshSaveBtn(); toast('측정 기록을 저장했어요: ' + S.displayMeasurementId);
  }

  /* ---------- 결과지 / 인쇄 ---------- */
  function reportHTML(S, withGuide) {
    const L = C.footResult(S.feet.left), Rr = C.footResult(S.feet.right);
    const gRow = function (f) {
      const g = S.guide[f];
      return '<tr><td>' + M.FOOT_LABEL[f] + '</td><td>' + (g.zone ? esc(G.zoneLabel(st.guide, g.zone) || g.zone) : '미선택') + '</td><td>' + (g.heightMm === null ? '미선택' : g.heightMm + ' mm') + '</td><td>' + (g.mode === 'auto' ? '자동 추천(' + esc(g.ruleId) + ')' : '전문가 선택') + '</td></tr>';
    };
    return '<div class="sheet"><h1>O2Lab FootArch 발 아치 분석 결과</h1><div class="meta">' +
      [['측정 ID', S.displayMeasurementId], ['이름', S.subject.name], ['생년월일', S.subject.birth + ageText(S.subject.birth)], ['성별', S.subject.sex], ['체중', S.weightKg === null ? '—' : S.weightKg + ' kg'],
        ['측정일시', fmtDT(S.measuredAt || S.startedAt)], ['장비', S.device.deviceId + ' ' + S.device.deviceName]].map(function (c) { return '<div><b>' + c[0] + '</b>' + esc(c[1]) + '</div>'; }).join('') + '</div>' +
      '<h2>주요 측정값 비교</h2>' + compareTable(S).replace('class="tblwrap"', '') +
      '<h2>발 아치 시각화</h2><div class="two">' + vizHTML('left', S) + vizHTML('right', S) + '</div>' +
      '<h2>비교 그래프</h2><div class="two">' + chartsHTML(S) + '</div>' +
      '<h2>측정 요약</h2><ul>' + summaryItems(S).map(function (i) { return '<li>' + esc(i[1]) + '</li>'; }).join('') + '</ul>' +
      (withGuide ? '<h2>가이드 적용</h2><table><thead><tr><th>발</th><th>부착 위치</th><th>가이드 높이</th><th>결정 방식</th></tr></thead><tbody>' + gRow('left') + gRow('right') + '</tbody></table>' : '') +
      '<p class="foot">출력일시 ' + esc(fmtDT(new Date().toISOString())) + ' · 참고용 측정값이며 의학적 진단·처방이 아닙니다. 가이드 높이는 전문가가 선택한 값입니다.</p></div>';
  }
  function printNow(withGuide) {
    $('#printRoot').innerHTML = reportHTML(st.session, withGuide);
    window.print();
  }
  function previewReport() {
    openDlg('<h2 id="dlgT">결과지 보기 (A4)</h2><div class="sheetbox">' + reportHTML(st.session, true) + '</div><div class="acts"><button class="btn" data-act="dlg-close" data-first>닫기</button><button class="btn pri" data-act="print-guide">' + ic('print') + ' 인쇄 / PDF 저장</button></div>', { wide: true });
  }

  /* ---------- 측정 기록 ---------- */
  function viewRecords() {
    $('#view').innerHTML = '<section class="page" aria-label="측정 기록"><div class="pagehead">' + titleBlock('doc', '', '측정 기록', '').replace('<div class="stp">STEP </div>', '') +
      '<button type="button" class="btn" data-act="back">' + ic('arrowL') + ' 측정으로 돌아가기</button></div>' +
      '<div class="card"><div class="cbody"><div class="filters" role="search">' +
      '<div><label class="lb" for="rq">검색 (측정 ID · 이름)</label><input class="inp" id="rq" type="search" data-in="rf" data-k="q" autocomplete="off" value="' + esc(st.rf.q) + '"></div>' +
      '<div><label class="lb" for="rd">측정 날짜</label><input class="inp" id="rd" type="date" data-in="rf" data-k="date" value="' + esc(st.rf.date) + '"></div>' +
      '<button type="button" class="btn" data-act="rf-clear">초기화</button><button type="button" class="btn" data-act="csv">CSV 내려받기</button></div>' +
      '<div class="recwrap" id="recRows"></div></div></div></section>';
    drawRecRows();
  }
  function drawRecRows() {
    const rows = R.list(st.rf);
    $('#recRows').innerHTML = rows.length ? '<table class="rec"><thead><tr><th>측정 ID</th><th>이름</th><th>생년월일</th><th>성별</th><th>측정일</th><th>장비</th><th>결과 보기</th></tr></thead><tbody>' +
      rows.map(function (s) {
        return '<tr><td>' + esc(s.displayMeasurementId) + '</td><td>' + esc(s.subject.name) + '</td><td>' + esc(s.subject.birth) + '</td><td>' + esc(s.subject.sex) + '</td><td>' + esc(fmtDT(s.measuredAt)) + '</td><td>' + esc(s.device.deviceId) + '</td>' +
          '<td><button class="btn pri" data-act="rec-open" data-id="' + esc(s.sessionId) + '" style="min-height:44px">' + ic('eye') + ' 보기</button> <button class="btn danger" data-act="rec-del" data-id="' + esc(s.sessionId) + '" aria-label="' + esc(s.displayMeasurementId) + ' 삭제">' + ic('trash') + '</button></td></tr>';
      }).join('') + '</tbody></table>' : '<p class="empty">' + (st.rf.q || st.rf.date ? '조건에 맞는 기록이 없어요.' : '저장된 측정 기록이 없어요.') + '</p>';
  }
  function openRecord(id) {
    const rec = R.getSession(id);
    if (!rec) return;
    flushDraft();                                 // 진행 중이던 측정은 임시 저장에 남겨 둔다
    const s = JSON.parse(JSON.stringify(rec));
    M.FEET.forEach(function (f) { s.feet[f] = Object.assign(M.emptyFoot(), s.feet[f]); s.guide[f] = Object.assign(M.emptyGuide(), s.guide[f]); });
    st.session = s; st.viewing = true; st.saved = true; st.step = 3; st.maxStep = 4; st.sub = 1; st.view = 'flow'; st.device = D.load();
    render();
  }

  /* ---------- 장비 / 가이드 설정 ---------- */
  function viewDevice() {
    const d = st.device;
    $('#view').innerHTML = '<section class="page" aria-label="장비 설정"><div class="pagehead">' + titleBlock('gear', '', '장비 설정', '').replace('<div class="stp">STEP </div>', '') +
      '<button type="button" class="btn" data-act="back">' + ic('arrowL') + ' 측정으로 돌아가기</button></div>' +
      '<div class="card"><div class="cbody"><label class="lb" for="dId">장비 ID <em>*</em></label><input class="inp" id="dId" value="' + esc(d.deviceId) + '" autocomplete="off">' +
      '<label class="lb" for="dNm">장비 이름 <em>*</em></label><input class="inp" id="dNm" value="' + esc(d.deviceName) + '" autocomplete="off">' +
      '<p class="note">저장한 장비 설정은 다음 측정에서도 자동으로 불러와요. 측정 ID는 장비 ID·측정일·일련번호로 만들어져요 (예: ' + esc(R.nextDisplayId(d.deviceId)) + ').</p>' +
      '<div class="err" id="derr" role="alert"></div><div class="acts" style="display:flex;justify-content:flex-end"><button type="button" class="btn pri" data-act="dev-save">' + ic('save') + ' 저장</button></div></div></div></section>';
  }
  function viewGuide() {
    const g = st.guide;
    $('#view').innerHTML = '<section class="page gs" aria-label="가이드 설정"><div class="pagehead full">' + titleBlock('sliders', '', '가이드 설정', '').replace('<div class="stp">STEP </div>', '') +
      '<button type="button" class="btn" data-act="back">' + ic('arrowL') + ' 측정으로 돌아가기</button></div>' +
      '<div class="card"><h2 class="chd">사용 가능한 가이드 위치</h2><div class="cbody"><div class="tagrow">' +
      g.zones.map(function (z, i) { return '<span class="tag">' + esc(z.label) + '<button type="button" data-act="zone-del" data-i="' + i + '" aria-label="' + esc(z.label) + ' 삭제">' + ic('x') + '</button></span>'; }).join('') + '</div>' +
      '<div class="optrow" style="margin-top:.5rem"><input class="inp" id="zNew" placeholder="새 위치 이름" aria-label="새 가이드 위치 이름"><button type="button" class="btn" data-act="zone-add">' + ic('plus') + ' 추가</button></div></div></div>' +
      '<div class="card"><h2 class="chd">사용 가능한 가이드 높이 (mm)</h2><div class="cbody"><div class="callout">아래 값은 자동 처방 기준이 아니라 선택할 수 있는 제품 규격 예시입니다.</div><div class="tagrow" style="margin-top:.5rem">' +
      g.heightsMm.map(function (h, i) { return '<span class="tag">' + h + ' mm<button type="button" data-act="h-del" data-i="' + i + '" aria-label="' + h + ' mm 삭제">' + ic('x') + '</button></span>'; }).join('') + '</div>' +
      '<div class="optrow" style="margin-top:.5rem"><input class="inp" id="hNew" type="number" min="0" max="30" step="0.5" placeholder="높이 (mm)" aria-label="새 가이드 높이 mm"><button type="button" class="btn" data-act="h-add">' + ic('plus') + ' 추가</button></div></div></div>' +
      '<div class="card full"><h2 class="chd">자동 추천</h2><div class="cbody"><label class="switch"><input type="checkbox" id="auto" data-in="auto"' + (g.autoRecommend ? ' checked' : '') + '> 자동 추천 사용</label>' +
      '<p class="note">등록된 검증 규칙(guideRules): <b>' + g.guideRules.length + '개</b>. 검증된 규칙이 없는 상태에서는 켤 수 없고, 기본값은 꺼짐이에요. 지금은 전문가가 직접 선택하는 manual 방식만 사용해요.</p>' +
      '<div class="err" id="gerr" role="alert"></div></div></div></section>';
  }

  /* ---------- 라우팅 ---------- */
  function focusMain() { /* 단계 이동 뒤 화면 맨 위로 */ window.scrollTo(0, 0); }
  function go(n) {
    st.step = n; st.maxStep = Math.max(st.maxStep, n); st.view = 'flow'; render(); scheduleDraft(); focusMain();
  }
  function render() {
    drawHeader(); drawStepper();
    if (st.view === 'records') viewRecords();
    else if (st.view === 'device') viewDevice();
    else if (st.view === 'guide') viewGuide();
    else [null, view1, view2, view3, view4][st.step]();
  }
  function showView(v) { st.view = v; render(); focusMain(); }

  /* ---------- 이벤트 ---------- */
  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const a = el.dataset.act, S = st.session;
    switch (a) {
      case 'nav-new': requestNew(); break;
      case 'nav-records': showView('records'); break;
      case 'nav-device': showView('device'); break;
      case 'nav-guide': showView('guide'); break;
      case 'back': showView('flow'); break;
      case 'goto-step': { const n = +el.dataset.n; if (canReach(n)) go(n); break; }
      case 'sex': S.subject.sex = el.dataset.v; $$('[data-act="sex"]').forEach(function (b) { b.setAttribute('aria-checked', b === el); }); refresh1(); touched(); break;
      case 'start': {
        if (step1Missing().length) { refresh1(); break; }
        S.subject.name = S.subject.name.trim();
        st.device = { deviceId: S.device.deviceId.trim(), deviceName: S.device.deviceName.trim() };
        S.device = Object.assign({}, st.device); D.save(st.device);
        if (!st.viewing) S.displayMeasurementId = R.nextDisplayId(S.device.deviceId, S.startedAt);
        go(2); break;
      }
      case 'feet-mode': S.viewMode = el.dataset.v; touched(); view2(); { const t = $('#tab_' + S.viewMode); if (t) t.focus(); } break;
      case 'sub': st.sub = +el.dataset.n; scheduleDraft(); view2(); { const b = $('.subs [aria-current="step"]'); if (b) b.focus(); } break;
      case 'lm': st.openLm = st.openLm === +el.dataset.n ? null : +el.dataset.n; { const k = el.dataset.n; view2(); const b = $('.lmlist [data-n="' + k + '"]'); if (b) b.focus(); } break;
      case 'prev2': if (st.sub > 1) { st.sub--; view2(); scheduleDraft(); } else go(1); break;
      case 'next2': next2(); break;
      case 'prev3': go(2); break;
      case 'next3': go(4); break;
      case 'prev4': go(3); break;
      case 'preview': previewReport(); break;
      case 'pdf': toast('인쇄 창에서 대상을 "PDF로 저장"으로 선택하세요.'); setTimeout(function () { printNow(false); }, 400); break;
      case 'print': printNow(false); break;
      case 'print-guide': if ($('#dlgRoot .dlg')) closeDlg(); printNow(true); break;
      case 'h-chip': { const f = el.dataset.f, h = +el.dataset.h; setGuide(f, { mode: 'manual', heightMm: h, ruleId: null, ruleVersion: null }); rerender4('[data-act="h-chip"][data-f="' + f + '"][data-h="' + h + '"]'); break; }
      case 'h-clear': { const f = el.dataset.f; setGuide(f, { mode: 'manual', heightMm: null, ruleId: null, ruleVersion: null }); rerender4('[data-act="manual-toggle"][data-f="' + f + '"]'); break; }
      case 'manual-toggle': { const f = el.dataset.f; st.manualOpen[f] = !st.manualOpen[f]; rerender4(st.manualOpen[f] ? '#m_' + f : '[data-act="manual-toggle"][data-f="' + f + '"]'); break; }
      case 'apply-rec': { const f = el.dataset.f, rec = G.recommend(st.guide, C.footResult(S.feet[f]).navicularDropMm); if (rec) { G.applyRecommendation(S.guide[f], rec); touched(); rerender4(); } break; }
      case 'save': saveRecord(); break;
      case 'newm': requestNew(); break;
      case 'dlg-close': closeDlg(); break;
      case 'dlg-continue': continueDraft(); break;
      case 'dlg-new': closeDlg(); Dr.clear(); st._inMemory = false; newFlow(); break;
      case 'rf-clear': st.rf = { q: '', date: '' }; viewRecords(); break;
      case 'csv': {
        const rows = R.list(st.rf);
        if (!rows.length) { toast('내려받을 기록이 없어요.'); break; }
        const url = URL.createObjectURL(new Blob([R.toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
        const link = document.createElement('a'); link.href = url; link.download = 'footarch-records.csv';
        document.body.appendChild(link); link.click(); link.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        break;
      }
      case 'rec-open': openRecord(el.dataset.id); break;
      case 'rec-del': {
        if (el.dataset.armed) { R.removeSession(el.dataset.id); drawRecRows(); toast('기록을 삭제했어요.'); break; }
        el.dataset.armed = '1'; el.lastChild.textContent = ' 한 번 더 누르면 삭제';
        setTimeout(function () { if (el.isConnected) { delete el.dataset.armed; el.lastChild.textContent = ''; } }, 3000);
        break;
      }
      case 'dev-save': {
        const id = $('#dId').value.trim(), nm = $('#dNm').value.trim();
        if (!id || !nm) { $('#derr').textContent = '장비 ID와 장비 이름을 모두 입력해 주세요.'; break; }
        st.device = { deviceId: id, deviceName: nm }; D.save(st.device);
        if (st.step === 1 && !st.viewing && !M.isDirty(S)) { S.device = Object.assign({}, st.device); S.displayMeasurementId = R.nextDisplayId(id, S.startedAt); }
        else if (st.step === 1 && !st.viewing) { S.device = Object.assign({}, st.device); S.displayMeasurementId = R.nextDisplayId(id, S.startedAt); }
        viewDevice(); toast('장비 설정을 저장했어요. 다음 측정에도 자동으로 불러와요.'); scheduleDraft();
        break;
      }
      case 'zone-add': { const v = $('#zNew').value.trim(); if (!v) break; st.guide.zones.push({ id: 'z' + Date.now().toString(36), label: v, enabled: true }); G.save(st.guide); viewGuide(); $('#zNew').focus(); break; }
      case 'zone-del': { if (st.guide.zones.length <= 1) { $('#gerr').textContent = '가이드 위치는 최소 1개가 필요해요.'; break; } st.guide.zones.splice(+el.dataset.i, 1); G.save(st.guide); viewGuide(); break; }
      case 'h-add': { const v = C.toNum($('#hNew').value); if (v === null || !C.inRange('guideHeightMm', v) || st.guide.heightsMm.indexOf(v) >= 0) { $('#gerr').textContent = '0~30 mm 사이의 새 높이 값을 입력해 주세요.'; break; } st.guide.heightsMm.push(v); st.guide.heightsMm.sort(function (x, y) { return x - y; }); G.save(st.guide); viewGuide(); $('#hNew').focus(); break; }
      case 'h-del': { st.guide.heightsMm.splice(+el.dataset.i, 1); G.save(st.guide); viewGuide(); break; }
    }
  });
  document.addEventListener('input', function (e) {
    const el = e.target.closest('[data-in]');
    if (!el) return;
    const S = st.session, k = el.dataset.in;
    if (k === 'meas') onMeasInput(el);
    else if (k === 'subj') { S.subject[el.dataset.k] = el.value; refresh1(); touched(); }
    else if (k === 'dev') {
      S.device[el.dataset.k] = el.value;
      if (el.dataset.k === 'deviceId' && !st.viewing) S.displayMeasurementId = R.nextDisplayId(el.value, S.startedAt);
      refresh1(); touched();
    } else if (k === 'manual') {
      const f = el.dataset.f, v = C.toNum(el.value), ok = v === null || C.inRange('guideHeightMm', v);
      el.classList.toggle('bad', !ok);
      if (ok) {
        S.guide[f] = Object.assign(S.guide[f], { mode: 'manual', heightMm: v, ruleId: null, ruleVersion: null }); touched();
        const gv = $('[data-gv="' + f + '"]'); if (gv) gv.innerHTML = v === null ? '미선택' : '<span>' + v + '</span> <small>mm</small>';
        $$('[data-act="h-chip"][data-f="' + f + '"]').forEach(function (b) { b.setAttribute('aria-pressed', v !== null && +b.dataset.h === v); });
        const gd = $('[data-gd="' + f + '"]'); if (gd) gd.textContent = v === null ? '(아래에서 높이를 선택해 주세요)' : '(전문가가 직접 선택한 값)';
      }
    } else if (k === 'rf') { st.rf[el.dataset.k] = el.value; drawRecRows(); }
  });
  document.addEventListener('change', function (e) {
    const el = e.target.closest('[data-in]');
    if (!el) return;
    if (el.dataset.in === 'zone') {
      const f = el.dataset.f; st.session.guide[f].zone = el.value || null; touched();
      const keep = '#z_' + f; view4(); const n = $(keep); if (n) n.focus();
    } else if (el.dataset.in === 'auto') {
      const r = G.setAutoRecommend(st.guide, el.checked);
      if (!r.ok) { el.checked = false; $('#gerr').textContent = r.reason; } else { $('#gerr').textContent = ''; G.save(st.guide); toast('저장했어요.'); }
    }
  });
  document.addEventListener('keydown', function (e) {
    const dlg = $('#dlgRoot .dlg');
    if (dlg) {
      if (e.key === 'Escape' && !dlgNoEsc) { e.preventDefault(); closeDlg(); return; }
      if (e.key === 'Tab') {
        const f = $$('button, input, select, [href]', dlg).filter(function (x) { return !x.disabled; });
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (!dlg.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      }
      return;
    }
    // 왼발/오른발/양발 탭: 좌우 화살표
    const tab = e.target.closest && e.target.closest('[role="tab"]');
    if (tab && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      const order = ['left', 'right', 'both'], i = order.indexOf(tab.dataset.v), n = order[(i + (e.key === 'ArrowRight' ? 1 : 2)) % 3];
      e.preventDefault(); st.session.viewMode = n; touched(); view2(); $('#tab_' + n).focus();
    }
    if (e.key === 'Enter' && e.target.matches && e.target.matches('input[data-in="meas"]')) { e.preventDefault(); next2(); }
  });
  window.addEventListener('beforeunload', function () { clearTimeout(draftTimer); saveDraftNow(); });

  /* ---------- 시작 ---------- */
  function init() {
    st.guide = G.load(); st.device = D.load();
    const draft = Dr.load();
    newFlow();
    if (draft && draft.session && (M.isDirty(draft.session) || draft.step > 1)) resumeDialog(draft);
  }
  FA.App = { st: st, render: render };   // 테스트/센서 연동용으로 노출
  document.addEventListener('DOMContentLoaded', init);
})(window.FA = window.FA || {});
