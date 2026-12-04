/* FootArch v2 — 장비 설정, 대상자(subject), 측정 세션(session) 저장/조회.
 * 이름·생년월일은 대상자 레코드의 "속성"일 뿐이고 키로 쓰지 않는다(subjectId / sessionId 사용). */
(function (FA) {
  'use strict';
  const S = FA.Storage, C = FA.Calc, M = FA.Measure;

  /* ---------- 장비 ---------- */
  const DEVICE_DEFAULT = { deviceId: 'DB-001', deviceName: 'Dynamic Balance 01' };
  const Device = {
    load: function () { return Object.assign({}, DEVICE_DEFAULT, S.read(S.KEYS.device, {})); },
    save: function (d) { return S.write(S.KEYS.device, { deviceId: d.deviceId, deviceName: d.deviceName }); },
    // DB-001 → DB01
    code: function (deviceId) {
      const raw = String(deviceId || 'DEV').replace(/[^A-Za-z0-9]/g, '');
      const m = raw.match(/^([A-Za-z]*)(\d*)$/);
      if (m && m[2]) return m[1].toUpperCase() + String(parseInt(m[2], 10)).padStart(2, '0');
      return raw.toUpperCase() || 'DEV';
    }
  };

  /* ---------- 저장소 ---------- */
  function loadApp() {
    const d = S.read(S.KEYS.app, null) || {};
    return { schemaVersion: 2, subjects: Array.isArray(d.subjects) ? d.subjects : [], sessions: Array.isArray(d.sessions) ? d.sessions : [] };
  }
  function saveApp(app) { return S.write(S.KEYS.app, app); }

  function pad(n, w) { return String(n).padStart(w, '0'); }
  function dateStamp(iso) {
    const d = iso ? new Date(iso) : new Date();
    return d.getFullYear() + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2);
  }
  // DB01-20261101-001 : 장비 + 측정일 + 같은 날 일련번호(이미 있는 번호의 다음 값)
  function nextDisplayId(deviceId, iso) {
    const prefix = Device.code(deviceId) + '-' + dateStamp(iso) + '-';
    let max = 0;
    loadApp().sessions.forEach(function (s) {
      if (s.displayMeasurementId && s.displayMeasurementId.indexOf(prefix) === 0) {
        max = Math.max(max, parseInt(s.displayMeasurementId.slice(prefix.length), 10) || 0);
      }
    });
    return prefix + pad(max + 1, 3);
  }

  function norm(s) { return String(s || '').trim().replace(/\s+/g, ' '); }
  // 같은 이름+생년월일+성별이면 같은 사람으로 연결(키로 쓰지는 않고, 연결용 조회에만 사용)
  function findSubject(app, f) {
    return app.subjects.filter(function (s) {
      return norm(s.name) === norm(f.name) && s.birth === f.birth && s.sex === f.sex;
    })[0] || null;
  }
  function subjectHistoryCount(f) {
    const app = loadApp(), s = findSubject(app, f);
    return s ? app.sessions.filter(function (x) { return x.subjectId === s.subjectId; }).length : 0;
  }

  function results(session) {
    return { left: C.footResult(session.feet.left), right: C.footResult(session.feet.right) };
  }

  // 세션 저장(새로 추가 또는 같은 sessionId 갱신). 반환: 저장된 세션 복사본
  function saveSession(session) {
    const app = loadApp();
    let subj = findSubject(app, session.subject);
    if (!subj) {
      subj = { subjectId: S.uid('p'), name: norm(session.subject.name), birth: session.subject.birth,
        sex: session.subject.sex, memo: session.subject.memo || '', createdAt: new Date().toISOString() };
      app.subjects.push(subj);
    } else if (session.subject.memo) {
      subj.memo = session.subject.memo;
    }
    const rec = JSON.parse(JSON.stringify(session));
    rec.subjectId = subj.subjectId;
    rec.measuredAt = rec.measuredAt || new Date().toISOString();
    rec.savedAt = new Date().toISOString();
    rec.results = results(rec);
    // 표시 ID가 다른 세션과 겹치면(다른 탭 저장 등) 새 번호로 교체
    const clash = app.sessions.some(function (s) { return s.sessionId !== rec.sessionId && s.displayMeasurementId === rec.displayMeasurementId; });
    if (clash) rec.displayMeasurementId = nextDisplayId(rec.device.deviceId, rec.startedAt);
    const i = app.sessions.findIndex(function (s) { return s.sessionId === rec.sessionId; });
    if (i >= 0) app.sessions[i] = rec; else app.sessions.unshift(rec);
    const ok = saveApp(app);
    return ok ? rec : null;
  }
  function getSession(id) { return loadApp().sessions.filter(function (s) { return s.sessionId === id; })[0] || null; }
  function removeSession(id) {
    const app = loadApp();
    app.sessions = app.sessions.filter(function (s) { return s.sessionId !== id; });
    return saveApp(app);
  }
  // 검색: 측정 ID/이름 부분 일치, 날짜(YYYY-MM-DD) 일치
  function list(filter) {
    filter = filter || {};
    const q = norm(filter.q).toLowerCase();
    return loadApp().sessions.filter(function (s) {
      if (q && (s.displayMeasurementId || '').toLowerCase().indexOf(q) < 0 && norm(s.subject.name).toLowerCase().indexOf(q) < 0) return false;
      if (filter.date && (s.measuredAt || '').slice(0, 10) !== filter.date && localDate(s.measuredAt) !== filter.date) return false;
      return true;
    }).sort(function (a, b) { return (b.measuredAt || '').localeCompare(a.measuredAt || ''); });
  }
  function localDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2);
  }
  // 같은 대상자의 과거 측정(오래된 순) — 향후 변화 비교용
  function subjectSessions(subjectId) {
    return loadApp().sessions.filter(function (s) { return s.subjectId === subjectId; })
      .sort(function (a, b) { return (a.measuredAt || '').localeCompare(b.measuredAt || ''); });
  }

  /* ---------- CSV (발마다 1행) ---------- */
  function csvEsc(v) {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function toCsv(sessions) {
    const head = ['측정ID', 'sessionId', 'subjectId', '측정일시', '장비ID', '장비이름', '이름', '생년월일', '성별', '체중(kg)', '발',
      '발길이(mm)', '스팬(mm)', '앉은높이(mm)', '선높이(mm)', '주상골하강(mm)', '아치인덱스', '최대족저압(kPa)',
      '가이드모드', '가이드위치', '가이드높이(mm)'];
    const lines = [head.map(csvEsc).join(',')];
    sessions.forEach(function (s) {
      M.FEET.forEach(function (f) {
        if (!M.footHasData(s, f)) return;
        const r = C.footResult(s.feet[f]), g = s.guide[f];
        lines.push([s.displayMeasurementId, s.sessionId, s.subjectId, s.measuredAt, s.device.deviceId, s.device.deviceName,
          s.subject.name, s.subject.birth, s.subject.sex, s.weightKg, M.FOOT_CODE[f],
          r.footLengthMm, r.spanMm, r.sitHeightMm, r.standHeightMm, r.navicularDropMm, r.archIndex, r.peakPressureKpa,
          g.mode, g.zone, g.heightMm].map(csvEsc).join(','));
      });
    });
    return '﻿' + lines.join('\r\n');
  }

  /* ---------- 임시 저장(draft) ---------- */
  const Draft = {
    save: function (state) { return S.write(S.KEYS.draft, state); },
    load: function () { return S.read(S.KEYS.draft, null); },
    clear: function () { S.remove(S.KEYS.draft); }
  };

  FA.Device = Device;
  FA.Records = { loadApp, nextDisplayId, findSubject, subjectHistoryCount, saveSession, getSession, removeSession, list, subjectSessions, toCsv, localDate };
  FA.Draft = Draft;
})(window.FA = window.FA || {});
