/* At a glance (2026-11-23): 论文 Fig.1 左半部分的交互版.
 * 三条路 (Stall / Detour / Regression), 小人在路上走; 共用一条时间轴, 可播放、拖时间条, 也可直接拖小人.
 * 每条路: 策略正常前进 -> 进入失败 (原地踱步 / 走偏 / 倒退) -> 人接管 (sign flip) -> 人纠正回来走到终点.
 * 纯 SVG, 无依赖. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const box = document.getElementById('glance-box');
  if (!box) return;
  const C = { ink: '#2B2B2B', mute: '#897f73', road: '#E4DED5', roadEdge: '#CFC7BB', dash: '#FFFFFF',
              ok: '#6F6A62', fail: '#D0534A', rec: '#4E9A6B', take: '#4472C4', goal: '#4E9A6B' };
  const T_FAIL = 0.30, T_TAKE = 0.62, DUR = 10;           // 归一化时间节点, 一轮秒数
  const W = 1000, H = 170, Y = 98, X0 = 70, XF = 455, XG = 905;

  function el(tag, a, p) { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (p) p.appendChild(n); return n; }
  const lerp = (a, b, u) => a + (b - a) * u;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = u => u * u * (3 - 2 * u);
  function bez(p0, p1, p2, u) { const v = 1 - u; return [v * v * p0[0] + 2 * v * u * p1[0] + u * u * p2[0], v * v * p0[1] + 2 * v * u * p1[1] + u * u * p2[1]]; }

  // 每种失败的轨迹: 返回 {x, y, mode, face, step}; mode: ok / fail / rec; step 用来驱动迈腿
  const S = {
    stall: {
      name: 'Stall', desc: 'The policy stays in place.', delta: 'Δ = 0',
      pos(t) {
        if (t < T_FAIL) { const u = t / T_FAIL; return { x: lerp(X0, XF, u), y: Y, mode: 'ok', face: 1, step: u * 9 }; }
        if (t < T_TAKE) { const u = (t - T_FAIL) / (T_TAKE - T_FAIL), s = Math.sin(u * Math.PI * 6);
          return { x: XF + 16 * s, y: Y, mode: 'fail', face: Math.cos(u * Math.PI * 6) >= 0 ? 1 : -1, step: 9 + u * 10 }; }
        const u = (t - T_TAKE) / (1 - T_TAKE); return { x: lerp(XF, XG, ease(u)), y: Y, mode: 'rec', face: 1, step: 19 + u * 11 };
      },
      dval(t) { return t < T_FAIL ? 0.5 : t < T_TAKE ? 0 : 0.5; }
    },
    detour: {
      name: 'Detour', desc: 'The policy takes a road away from the goal.', delta: 'Δ < 0',
      pos(t) {
        const A = [XF, Y], B = [XF + 90, Y], Cc = [XF + 165, 38];
        if (t < T_FAIL) { const u = t / T_FAIL; return { x: lerp(X0, XF, u), y: Y, mode: 'ok', face: 1, step: u * 9 }; }
        if (t < T_TAKE) { const u = (t - T_FAIL) / (T_TAKE - T_FAIL), p = bez(A, B, Cc, u); return { x: p[0], y: p[1], mode: 'fail', face: 1, step: 9 + u * 6 }; }
        const u = (t - T_TAKE) / (1 - T_TAKE);
        if (u < 0.45) { const v = u / 0.45, p = bez(Cc, [XF + 175, Y], [XF + 245, Y], v); return { x: p[0], y: p[1], mode: 'rec', face: 1, step: 15 + v * 4 }; }
        const v = (u - 0.45) / 0.55; return { x: lerp(XF + 245, XG, v), y: Y, mode: 'rec', face: 1, step: 19 + v * 7 };
      },
      dval(t) { return t < T_FAIL ? 0.5 : t < T_TAKE ? -0.45 : 0.5; }
    },
    regress: {
      name: 'Regression', desc: 'The policy walks back along the route.', delta: 'Δ = −Δ',
      pos(t) {
        const XB = XF - 170;
        if (t < T_FAIL) { const u = t / T_FAIL; return { x: lerp(X0, XF, u), y: Y, mode: 'ok', face: 1, step: u * 9 }; }
        if (t < T_TAKE) { const u = (t - T_FAIL) / (T_TAKE - T_FAIL); return { x: lerp(XF, XB, u), y: Y, mode: 'fail', face: -1, step: 9 + u * 4 }; }
        const u = (t - T_TAKE) / (1 - T_TAKE); return { x: lerp(XB, XG, ease(u)), y: Y, mode: 'rec', face: 1, step: 13 + u * 15 };
      },
      dval(t) { return t < T_FAIL ? 0.5 : t < T_TAKE ? -0.9 : 0.5; }
    }
  };
  const ORDER = ['stall', 'detour', 'regress'];

  /* ---------- 骨架 ---------- */
  const lanes = [];
  let T = 0, playing = true, last = null, dragLane = null;

  ORDER.forEach((key, i) => {
    const sc = S[key];
    const row = document.createElement('div'); row.className = 'gl-row';
    row.innerHTML = `<div class="gl-head"><span class="gl-num">${i + 1}</span><div><b>${sc.name}</b><span>${sc.desc}</span></div></div>`;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'gl-svg', role: 'img', 'aria-label': sc.name + ' failure, then a human takeover and recovery' });
    row.appendChild(svg);
    const side = document.createElement('div'); side.className = 'gl-side';
    side.innerHTML = `<div class="gl-delta"><span class="gl-dlab">relative progress</span><span class="gl-dval"></span></div>`;
    const spark = el('svg', { viewBox: '0 0 200 70', class: 'gl-spark' }); side.appendChild(spark);
    row.appendChild(side);
    box.appendChild(row);

    // 路
    let road = `M ${X0 - 30} ${Y} L ${XG + 10} ${Y}`;
    el('path', { d: road, stroke: C.roadEdge, 'stroke-width': 34, 'stroke-linecap': 'round', fill: 'none' }, svg);
    el('path', { d: road, stroke: C.road, 'stroke-width': 30, 'stroke-linecap': 'round', fill: 'none' }, svg);
    if (key === 'detour') {   // 岔路
      const br = `M ${XF + 40} ${Y} Q ${XF + 120} ${Y - 4} ${XF + 175} 30`;
      el('path', { d: br, stroke: C.roadEdge, 'stroke-width': 28, 'stroke-linecap': 'round', fill: 'none' }, svg);
      el('path', { d: br, stroke: C.road, 'stroke-width': 24, 'stroke-linecap': 'round', fill: 'none' }, svg);
    }
    el('path', { d: road, stroke: C.dash, 'stroke-width': 2, 'stroke-dasharray': '10 9', fill: 'none' }, svg);
    // 终点旗
    const g = el('g', { transform: `translate(${XG + 28},${Y - 4})` }, svg);
    el('line', { x1: 0, y1: 14, x2: 0, y2: -44, stroke: C.goal, 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
    el('path', { d: 'M 0 -44 L 28 -35 L 0 -26 Z', fill: C.goal }, g);
    const gl = el('text', { x: 0, y: -52, 'text-anchor': 'middle', class: 'gl-goal' }, g); gl.textContent = 'Goal';
    // 足迹 (三段颜色)
    const trail = { ok: el('polyline', { class: 'gl-trail', stroke: C.ok }, svg), fail: el('polyline', { class: 'gl-trail', stroke: C.fail }, svg), rec: el('polyline', { class: 'gl-trail', stroke: C.rec }, svg) };
    // 接管标记
    const tp = sc.pos(T_TAKE);
    const tk = el('g', { class: 'gl-take', transform: `translate(${tp.x},${Y + 44})` }, svg);
    el('line', { x1: 0, y1: -40, x2: 0, y2: -14, stroke: C.take, 'stroke-width': 2.5, 'stroke-dasharray': '4 3' }, tk);
    el('rect', { x: -40, y: -13, width: 80, height: 22, rx: 11, fill: C.take }, tk);
    const tkt = el('text', { x: 0, y: 3, 'text-anchor': 'middle' }, tk); tkt.textContent = 'Takeover';
    // 停滞的回旋箭头
    let loop = null;
    if (key === 'stall') { loop = el('g', { class: 'gl-loop-g' }, svg);
      el('path', { d: `M ${XF - 34} ${Y - 78} A 36 18 0 1 1 ${XF + 34} ${Y - 78}`, class: 'gl-loop', stroke: C.fail }, loop);
      el('path', { d: `M ${XF + 34} ${Y - 78} l -10 -3 M ${XF + 34} ${Y - 78} l -1 -10`, class: 'gl-loop', stroke: C.fail }, loop); }
    // 小人
    const man = el('g', { class: 'gl-man' }, svg);
    const body = el('g', {}, man);
    el('circle', { cx: 0, cy: -46, r: 7.5, class: 'gl-limb gl-headc' }, body);
    el('line', { x1: 0, y1: -38, x2: 0, y2: -16, class: 'gl-limb' }, body);
    const armA = el('line', { class: 'gl-limb' }, body), armB = el('line', { class: 'gl-limb' }, body);
    const legA = el('line', { class: 'gl-limb' }, body), legB = el('line', { class: 'gl-limb' }, body);
    el('circle', { cx: 0, cy: -30, r: 26, fill: 'transparent', class: 'gl-hit' }, man);   // 拖动热区
    // 迷你曲线
    const sx = t => 8 + t * 186, sy = v => 35 - v * 26;
    el('line', { x1: 8, y1: sy(0), x2: 194, y2: sy(0), class: 'gl-zero' }, spark);
    el('rect', { x: sx(T_FAIL), y: 4, width: sx(T_TAKE) - sx(T_FAIL), height: 62, fill: 'rgba(208,83,74,.08)' }, spark);
    el('rect', { x: sx(T_TAKE), y: 4, width: sx(1) - sx(T_TAKE), height: 62, fill: 'rgba(78,154,107,.08)' }, spark);
    let d = '';
    for (let k = 0; k <= 200; k++) { const t = k / 200; d += (k ? ' L ' : 'M ') + sx(t).toFixed(1) + ' ' + sy(sc.dval(t)).toFixed(1); }
    el('path', { d, class: 'gl-sline' }, spark);
    el('line', { x1: sx(T_TAKE), y1: 4, x2: sx(T_TAKE), y2: 66, class: 'gl-tline' }, spark);
    const cur = el('circle', { r: 4.5, class: 'gl-cur' }, spark);

    const L = { key, sc, svg, man, body, armA, armB, legA, legB, trail, tk, loop, cur, sx, sy, dval: side.querySelector('.gl-dval'), row };
    lanes.push(L);

    // 拖小人: 在当前时间附近找离指针最近的轨迹点, 避免倒退那条路上前后重叠时跳变
    man.addEventListener('pointerdown', e => { dragLane = L; playing = false; syncPP(); man.setPointerCapture(e.pointerId); e.preventDefault(); });
    man.addEventListener('pointermove', e => {
      if (dragLane !== L) return;
      const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const q = pt.matrixTransform(svg.getScreenCTM().inverse());
      let best = T, bd = 1e9;
      for (let k = -60; k <= 60; k++) { const t = clamp(T + k / 600, 0, 1), p = sc.pos(t), dd = (p.x - q.x) ** 2 + (p.y - q.y) ** 2; if (dd < bd) { bd = dd; best = t; } }
      setT(best);
    });
    man.addEventListener('pointerup', () => { dragLane = null; });
  });

  /* ---------- 时间条 ---------- */
  const tr = document.createElement('div'); tr.className = 'transport gl-transport';
  tr.innerHTML = `<button class="pp" aria-label="Play or pause"></button>
    <div class="scrub" role="slider" aria-label="Time"><div class="track"><div class="fill"></div></div>
      <div class="ticks"><i style="left:${T_FAIL * 100}%" class="t-fail"></i><i style="left:${T_TAKE * 100}%" class="t-take"></i></div><span class="knob"></span></div>
    <span class="gl-phase"></span>`;
  box.appendChild(tr);
  const pp = tr.querySelector('.pp'), scrub = tr.querySelector('.scrub'), fill = tr.querySelector('.fill'), knob = tr.querySelector('.knob'), phase = tr.querySelector('.gl-phase');
  const PLAY = '<svg viewBox="0 0 16 16"><path d="M4 2l10 6-10 6z"/></svg>', PAUSE = '<svg viewBox="0 0 16 16"><path d="M3 2h4v12H3zM9 2h4v12H9z"/></svg>';
  function syncPP() { pp.innerHTML = playing ? PAUSE : PLAY; }
  pp.onclick = () => { if (!playing && T >= 1) T = 0; playing = !playing; last = null; syncPP(); };
  let scrubbing = false;
  const fromX = x => { const r = scrub.getBoundingClientRect(); return clamp((x - r.left) / r.width, 0, 1); };
  scrub.addEventListener('pointerdown', e => { scrubbing = true; playing = false; syncPP(); scrub.setPointerCapture(e.pointerId); setT(fromX(e.clientX)); });
  scrub.addEventListener('pointermove', e => { if (scrubbing) setT(fromX(e.clientX)); });
  scrub.addEventListener('pointerup', () => { scrubbing = false; });

  /* ---------- 渲染 ---------- */
  function limbs(L, p) {
    const sw = Math.sin(p.step * Math.PI), f = p.face;
    const leg = (n, s) => { n.setAttribute('x1', 0); n.setAttribute('y1', -16); n.setAttribute('x2', 9 * s * f); n.setAttribute('y2', 0); };
    const arm = (n, s) => { n.setAttribute('x1', 0); n.setAttribute('y1', -33); n.setAttribute('x2', 8 * s * f); n.setAttribute('y2', -20); };
    leg(L.legA, sw); leg(L.legB, -sw); arm(L.armA, -sw * 0.9); arm(L.armB, sw * 0.9);
  }
  function setT(t) { T = clamp(t, 0, 1); render(); }
  function render() {
    const col = { ok: C.ok, fail: C.fail, rec: C.rec };
    lanes.forEach(L => {
      const p = L.sc.pos(T);
      L.man.setAttribute('transform', `translate(${p.x.toFixed(1)},${(p.y + 12).toFixed(1)}) scale(1.55)`);
      [L.armA, L.armB, L.legA, L.legB, ...L.body.querySelectorAll('.gl-limb')].forEach(n => n.setAttribute('stroke', col[p.mode]));
      limbs(L, p);
      // 足迹
      const pts = { ok: [], fail: [], rec: [] };
      for (let k = 0; k <= 240; k++) { const t = k / 240 * T, q = L.sc.pos(t); pts[q.mode].push(q.x.toFixed(1) + ',' + (q.y + 12).toFixed(1)); }
      ['ok', 'fail', 'rec'].forEach(m => L.trail[m].setAttribute('points', pts[m].join(' ')));
      L.tk.style.opacity = T >= T_TAKE ? 1 : 0.18;
      if (L.loop) L.loop.style.opacity = p.mode === 'fail' ? 1 : 0;
      const v = L.sc.dval(T);
      L.cur.setAttribute('cx', L.sx(T)); L.cur.setAttribute('cy', L.sy(v)); L.cur.style.fill = col[p.mode];
      L.dval.textContent = p.mode === 'fail' ? L.sc.delta : 'Δ > 0';
      L.dval.style.color = col[p.mode];
      L.row.dataset.mode = p.mode;
    });
    fill.style.width = (T * 100) + '%'; knob.style.left = (T * 100) + '%';
    phase.textContent = T < T_FAIL ? 'Policy progresses' : T < T_TAKE ? 'Policy failure' : 'Human takeover · recovery';
    phase.style.color = T < T_FAIL ? C.ok : T < T_TAKE ? C.fail : C.rec;
  }
  let hold = 0;
  function tick(ts) {
    if (playing) {
      if (last != null) {
        const dt = (ts - last) / 1000;
        if (T >= 1) { hold += dt; if (hold > 1.4) { hold = 0; T = 0; } } else T = Math.min(1, T + dt / DUR);
        render();
      }
      last = ts;
    } else last = null;
    requestAnimationFrame(tick);
  }
  // 进入视口才开始播
  syncPP(); render();
  if ('IntersectionObserver' in window) {
    playing = false; syncPP();
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { playing = true; syncPP(); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(box);
  }
  window.PFGlance = { pause(t) { playing = false; syncPP(); if (t != null) setT(t); } };   // 调试与截图用
  requestAnimationFrame(tick);
})();
