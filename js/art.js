/* FootArch v2 — SVG 아이콘/발 그림/그래프 (이미지 파일 없이 코드로 그림) */
(function (FA) {
  'use strict';
  const esc = function (t) { return String(t === null || t === undefined ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  let uidN = 0;
  const COLORS = { amber: '#f5a800', pink: '#ef4f8a', blue: '#1769e0' };

  const ICONS = {
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6"/><path d="M16 5.5a3 3 0 0 1 0 5.6M18 14.5c2 .8 3.2 2.6 3.2 5.5"/>',
    doc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 11h6M9 15h4"/>',
    foot: '<path d="M8 21c-2 0-3-1.5-3-3.5C5 14 8 12 8 8.5 8 5 10 3 12.5 3c2.3 0 3.5 1.8 3.5 4 0 2.5-1 3.7-1 6.5 0 3-.8 7.5-7 7.5z"/>',
    chart: '<path d="M4 20V4M4 20h16"/><rect x="7" y="11" width="3" height="6"/><rect x="12" y="7" width="3" height="10"/><rect x="17" y="13" width="3" height="4"/>',
    layers: '<path d="M12 3 3 8l9 5 9-5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    arrowR: '<path d="M4 12h16M14 6l6 6-6 6"/>',
    arrowL: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
    pencil: '<path d="M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3"/>',
    print: '<path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="7"/>',
    pdf: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 14h6M9 17h4"/>',
    save: '<path d="M5 3h12l2 2v16H5z"/><path d="M8 3v6h8V3M8 21v-6h8v6"/>',
    home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    box: '<rect x="4" y="5" width="16" height="14" rx="3"/><circle cx="12" cy="12" r="3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    span: '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
    arch: '<path d="M3 19c3-9 15-9 18 0"/><path d="M3 19h18"/>',
    arch2: '<path d="M3 19c3-6 15-6 18 0"/><path d="M3 19h18"/>',
    drop: '<path d="M12 4v13M7 12l5 5 5-5M5 20h14"/>',
    ai: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/>',
    press: '<path d="M4 20V10M10 20V5M16 20v-8M21 20H3"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'
  };
  function icon(name, cls) {
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  function badge(x, y, no, color, r) {
    r = r || 10;
    return '<g class="mk"><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + COLORS[color] + '" stroke="#fff" stroke-width="2"/>' +
      '<text x="' + x + '" y="' + (y + r * 0.38) + '" text-anchor="middle" font-size="' + (r * 1.15) + '" font-weight="800" fill="#fff">' + no + '</text></g>';
  }

  // 발 안쪽(내측) 옆모습. 왼발=발가락 오른쪽, 오른발=좌우 반전.
  // opts: side, mode(plain|length|span|height|guide|result), sit, stand, zoneOn, zoneSet
  function footSide(opts) {
    const o = opts || {}, id = 'fs' + (++uidN), right = o.side === 'right';
    const X = function (x) { return right ? 320 - x : x; };
    const FLOOR = 140, K = 1.7;
    const hs = function (h) { return Math.max(34, Math.min(130, FLOOR - h * K)); };
    const standY = hs(o.stand !== null && o.stand !== undefined ? o.stand : 26);
    const sitY = o.sit !== null && o.sit !== undefined ? hs(o.sit) : null;
    const mode = o.mode || 'plain';
    if (mode === 'result' || mode === 'guide') return '<img class="footsvg" src="images/ui/' + (mode === 'result' ? 'res_' : 's4') + (right ? 'r' : 'l') + '.png" alt="' + esc(o.label || '') + '">';
    if (mode === 'length') return '<img class="footsvg" src="images/ui/len_' + (right ? 'r' : 'l') + '.png" alt="' + esc(o.label || (right ? '오른발 길이 측정' : '왼발 길이 측정')) + '">';
    let s = '<svg class="footsvg" viewBox="0 0 320 ' + ((o.mode === 'length' || o.mode === 'span') ? 176 : 150) + '" role="img" aria-label="' + esc(o.label || (right ? '오른발 안쪽 옆모습' : '왼발 안쪽 옆모습')) + '"><defs>' +
      '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8dcc2"/><stop offset="1" stop-color="#eebb94"/></linearGradient></defs>';
    s += '<image href="images/ui/' + 's2' + (right ? 'r' : 'l') + '.png" x="0" y="0" width="320" height="150" preserveAspectRatio="none"/>';
    s += '<g transform="' + (right ? 'translate(320,0) scale(-1,1)' : '') + '" display="none">' +
      '<path d="M44 140C22 138 18 100 34 64L42 8H112L114 44C150 52 214 56 252 80C284 92 304 116 288 134C284 139 276 140 268 140L230 140Q160 96 96 140L44 140Z" fill="url(#' + id + 'g)" stroke="#cf9d74" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M262 104q12 6 16 22M248 96q12 8 14 26" fill="none" stroke="#d9a781" stroke-width="1.6" stroke-linecap="round"/>' +
      '<circle cx="78" cy="54" r="9" fill="none" stroke="#d9a781" stroke-width="1.8"/>';
    s += '</g>';
    const zoneSelected = o.zoneSet;
    s += '<g transform="' + (right ? 'translate(320,0) scale(-1,1)' : '') + '">';
    if (mode === 'guide' || mode === 'result' || o.zoneOn) {
      s += '<path d="M96 140Q160 96 230 140Z" fill="' + (zoneSelected || mode === 'result' ? 'rgba(245,168,0,.62)' : 'rgba(245,168,0,.28)') + '" stroke="#d98f00" stroke-width="2" stroke-dasharray="6 4"/>';
    }
    s += '</g>';
    // 측정선
    if (mode === 'length' || mode === 'span') {
      const x2 = mode === 'length' ? 300 : 236, y = 160;
      s += '<g stroke="#1769e0" stroke-width="3" fill="#1769e0">' +
        '<line x1="' + X(24) + '" y1="' + y + '" x2="' + X(x2) + '" y2="' + y + '"/>' +
        '<path d="M' + (X(24) + (right ? -10 : 10)) + ' ' + (y - 6) + 'L' + X(24) + ' ' + y + 'L' + (X(24) + (right ? -10 : 10)) + ' ' + (y + 6) + 'z"/>' +
        '<path d="M' + (X(x2) + (right ? 10 : -10)) + ' ' + (y - 6) + 'L' + X(x2) + ' ' + y + 'L' + (X(x2) + (right ? 10 : -10)) + ' ' + (y + 6) + 'z"/></g>' +
        '<g stroke="#8aa9d8" stroke-width="1.5" stroke-dasharray="4 3"><line x1="' + X(24) + '" y1="118" x2="' + X(24) + '" y2="' + y + '"/><line x1="' + X(x2) + '" y1="' + (mode === 'length' ? 124 : 128) + '" x2="' + X(x2) + '" y2="' + y + '"/></g>';
      s += badge(X(24), y, 1, 'amber', 10) + badge(X(x2), y, mode === 'length' ? 5 : 4, 'amber', 10);
    }
    if (mode === 'height') {
      s += '<g stroke="#1769e0" stroke-width="3" fill="#1769e0"><line x1="' + X(150) + '" y1="' + FLOOR + '" x2="' + X(150) + '" y2="' + (standY + 10) + '" />' +
        '<path d="M' + (X(150) - 6) + ' ' + (standY + 20) + 'L' + X(150) + ' ' + (standY + 8) + 'L' + (X(150) + 6) + ' ' + (standY + 20) + 'z"/></g>';
      s += badge(X(78), 54, 2, 'pink', 9);
      s += '<text x="' + X(78) + '" y="34" text-anchor="middle" font-size="11" fill="#c2306b" font-weight="700">길잡이</text>';
      s += badge(X(150), standY, 3, 'blue', 11);
    }
    if (mode === 'guide') {
      s += '<line x1="' + X(176) + '" y1="46" x2="' + X(158) + '" y2="' + (standY + 4) + '" stroke="#1769e0" stroke-width="2"/>';
      s += '<circle cx="' + X(150) + '" cy="' + standY + '" r="7" fill="#1769e0" stroke="#fff" stroke-width="2"/>';
      s += '<g transform="translate(' + (right ? 8 : 150) + ',4)"><rect width="162" height="42" rx="8" fill="#fff" stroke="#1769e0" stroke-width="1.6"/>' +
        '<text x="81" y="17" text-anchor="middle" font-size="13" font-weight="800" fill="#1257b8">가이드 부착 위치</text>' +
        '<text x="81" y="33" text-anchor="middle" font-size="11.5" fill="#1257b8">' + esc(o.zoneLabel || '위치 미선택') + '</text></g>';
    }
    if (mode === 'result') {
      // 앉은/선 높이를 mm 비례(대략)로 ③ 점에 표시: 속이 빈 점=앉은, 채운 점=선
      if (sitY !== null) s += '<circle cx="' + X(150) + '" cy="' + sitY + '" r="8" fill="#fff" stroke="#1769e0" stroke-width="2.5" stroke-dasharray="3 2"/>';
      if (sitY !== null && o.stand !== null && o.stand !== undefined) s += '<line x1="' + X(150) + '" y1="' + (sitY + 9) + '" x2="' + X(150) + '" y2="' + (standY - 9) + '" stroke="#d6336c" stroke-width="2.5"/>';
      s += badge(X(150), standY, 3, 'blue', 9);
    }
    s += '</svg>';
    return s;
  }

  // 측정 위치 ①~⑤ 안내용 발바닥/위에서 본 그림. active: 강조할 번호 배열
  function landmarkFoot(active, cls) {
    return '<img class=\"lmsvg ' + (cls || '') + '\" src=\"images/ui/lm.png\" alt=\"발 위에서 본 측정 위치 ①~⑤\">';
  }
  function landmarkFootSvg(active, cls) {
    active = active || [];
    const dim = function (n) { return active.length && active.indexOf(n) < 0 ? ' opacity=".38"' : ''; };
    const pts = { 1: [56, 196, 'amber'], 2: [96, 152, 'pink'], 3: [90, 116, 'blue'], 4: [94, 64, 'amber'], 5: [72, 6, 'amber'] };
    let s = '<svg class="lmsvg ' + (cls || '') + '" viewBox="-4 -10 128 226" role="img" aria-label="발 위에서 본 측정 위치 ①~⑤">' +
      '<defs><linearGradient id="lmg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9e0c8"/><stop offset="1" stop-color="#efc09a"/></linearGradient></defs>' +
      '<path d="M56 202C36 202 29 186 31 168C33 146 45 124 45 100C45 78 39 62 45 40C49 24 59 12 71 10C85 8 93 22 91 40C89 58 91 74 95 96C99 120 91 150 83 172C77 192 71 202 56 202Z" fill="url(#lmg)" stroke="#cf9d74" stroke-width="2"/>' +
      '<g fill="url(#lmg)" stroke="#cf9d74" stroke-width="1.6"><ellipse cx="73" cy="18" rx="12" ry="14"/><ellipse cx="52" cy="29" rx="7" ry="9"/><ellipse cx="41" cy="42" rx="6" ry="8"/><ellipse cx="35" cy="56" rx="5.5" ry="7"/></g>' +
      '<path d="M91 100C98 110 96 134 88 150" fill="none" stroke="#d9a781" stroke-width="1.6" stroke-dasharray="3 3"/>';
    [1, 2, 3, 4, 5].forEach(function (n) {
      const p = pts[n];
      s += '<g' + dim(n) + '>' + badge(p[0], p[1], n, p[2], active.indexOf(n) >= 0 ? 11 : 9) + '</g>';
    });
    return s + '</svg>';
  }

  function heroFoot() {
    return '<img class="herosvg" src="images/ui/hero.png" alt="" aria-hidden="true">';
  }

  function insole() {
    return '<img class="insole" src="images/ui/insole.png" alt="" aria-hidden="true">';
  }

  // 막대 그래프. groups:[{label,l,r}] — 값이 null이면 막대를 그리지 않는다.
  function barChart(o) {
    const W = 300, H = 134, x0 = 38, base = 92, top = 26, ph = base - top;
    const vals = [];
    o.groups.forEach(function (g) { if (g.l !== null) vals.push(g.l); if (g.r !== null) vals.push(g.r); });
    const mx = niceMax(Math.max.apply(null, vals.concat([o.min || 1])));
    let s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.title) + ' 좌우 비교 그래프">';
    s += '<text x="4" y="14" font-size="12.5" font-weight="800" fill="#14243b">' + esc(o.title) + '</text>';
    [0, 0.5, 1].forEach(function (r) {
      const y = base - ph * r;
      s += '<line x1="' + x0 + '" x2="' + (W - 6) + '" y1="' + y + '" y2="' + y + '" stroke="#dbe5f4"/><text x="' + (x0 - 5) + '" y="' + (y + 4) + '" font-size="10" text-anchor="end" fill="#5d6f88">' + trim(mx * r) + '</text>';
    });
    const gw = (W - x0 - 8) / o.groups.length, bw = Math.min(30, gw / 2 - 6);
    o.groups.forEach(function (g, i) {
      const cx = x0 + gw * i + gw / 2;
      [['l', '#2b8cf2', -bw - 2], ['r', '#b27be6', 2]].forEach(function (a) {
        const v = g[a[0]];
        if (v === null) return;
        const h = Math.max(1, Math.min(ph, ph * v / mx));
        s += '<rect x="' + (cx + a[2]) + '" y="' + (base - h) + '" width="' + bw + '" height="' + h + '" rx="2" fill="' + a[1] + '"/>' +
          '<text x="' + (cx + a[2] + bw / 2) + '" y="' + (base - h - 3) + '" font-size="10.5" font-weight="700" text-anchor="middle" fill="#14243b">' + Number(v).toFixed(o.digits) + '</text>';
      });
      s += '<text x="' + cx + '" y="' + (base + 15) + '" font-size="11" text-anchor="middle" fill="#14243b">' + esc(g.label) + '</text>';
    });
    s += '<g font-size="10" fill="#5d6f88"><rect x="' + (W - 112) + '" y="' + (H - 12) + '" width="8" height="8" fill="#2b8cf2"/><text x="' + (W - 100) + '" y="' + (H - 5) + '">왼발</text><rect x="' + (W - 62) + '" y="' + (H - 12) + '" width="8" height="8" fill="#b27be6"/><text x="' + (W - 50) + '" y="' + (H - 5) + '">오른발</text></g>';
    return s + '</svg>';
  }
  function niceMax(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 4 ? 4 : n <= 5 ? 5 : 10) * p;
  }
  function trim(n) { return Number.isInteger(n) ? String(n) : n.toFixed(1); }

  FA.Art = { esc, icon, footSide, landmarkFoot, heroFoot, insole, barChart, badge };
})(window.FA = window.FA || {});
