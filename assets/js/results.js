/* Results 柱状图 (2026-11-23), 仿 FACT 的 charts.js: 纯 SVG, 分组柱, 每根柱子标数值, 进入视口时柱子长出来.
 * 数据取自 main.js 的 window.PF_RESULTS (论文表 2 / 表 3). 顶部开关切换 SR / Score. */
(function () {
  'use strict';
  const R = window.PF_RESULTS;
  if (!R) return;
  const NS = 'http://www.w3.org/2000/svg';
  const COL = {
    'Behavior cloning': '#CFC8BD', 'HG-DAgger': '#A79F93', 'AWR': '#93BAC7', 'RA-BC': '#418391',
    'TimeRewarder': '#93BAC7', 'SARM': '#418391', 'STEAM': '#469BD4', 'ours': '#D8913E'
  };
  const color = n => n.includes('ours') ? COL.ours : COL[n];
  const short = n => n.replace(' (ours)', '').replace('Behavior cloning', 'BC');
  function el(tag, a, p) { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (p) p.appendChild(n); return n; }
  const num = v => parseFloat(v);

  // rows: [[name, "v v v ..."]], groups: [[label, colIndex]] (colIndex = 列号, SR 为偶数列)
  const CHARTS = [
    { id: 'chartSim', rows: R.P, groups: [['Stack bowls', 0], ['Bottles', 2], ['Pour', 4], ['Classify', 6]], title: 'Simulation (RoboDojo) · QDW-BC with each PRM' },
    { id: 'chartReal', rows: R.P, groups: [['Whiskey sour', 8], ['Clear table', 10], ['Avg. (6 tasks)', 12]], title: 'Real world · QDW-BC with each PRM' },
    { id: 'chartExt', rows: R.X, groups: [['Whiskey sour', 0], ['Clear table', 2], ['Avg.', 4]], title: 'Real world · policy extraction with ProgressFlip' }
  ];
  let metric = 0;   // 0 = SR, 1 = Score

  function draw(c, animate) {
    const svg = document.getElementById(c.id); if (!svg) return;
    const W = c.groups.length > 3 ? 1000 : 470, H = 300, L = 38, Rm = 8, T = 30, B = 44;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = '';
    const pw = W - L - Rm, ph = H - T - B, sy = v => T + ph - v / 100 * ph;
    el('text', { x: L, y: 16, class: 'c-ptitle' }, svg).textContent = c.title;
    [0, 25, 50, 75, 100].forEach(t => {
      el('line', { x1: L, x2: W - Rm, y1: sy(t), y2: sy(t), class: t ? 'c-grid' : 'c-axis' }, svg);
      el('text', { x: L - 6, y: sy(t) + 4, 'text-anchor': 'end', class: 'c-ytick' }, svg).textContent = t;
    });
    const slot = pw / c.groups.length, m = c.rows.length, gap = 3;
    const bw = Math.min(c.groups.length > 3 ? 40 : 30, (slot * 0.8 - gap * (m - 1)) / m);
    c.groups.forEach(([lab, col], gi) => {
      const cx = L + slot * gi + slot / 2, tot = bw * m + gap * (m - 1);
      c.rows.forEach(([name, vals], bi) => {
        const raw = vals.split(' ')[col + metric], v = num(raw), best = raw.endsWith('b');
        const x = cx - tot / 2 + bi * (bw + gap), y = sy(v), hgt = T + ph - y;
        const r = el('rect', { x, y: animate ? T + ph : y, width: bw, height: animate ? 0 : hgt, rx: 2.5, fill: color(name), class: 'c-bar' + (name.includes('ours') ? ' c-hero' : '') }, svg);
        el('title', {}, r).textContent = `${short(name)} · ${lab}: ${v.toFixed(1)}`;
        const t = el('text', { x: x + bw / 2, y: y - 4, 'text-anchor': 'middle', class: 'c-vlab' + (best ? ' c-best' : '') }, svg);
        t.textContent = v.toFixed(v === 100 ? 0 : 1);
        if (animate) { t.style.opacity = 0; requestAnimationFrame(() => { r.style.transition = 'y .7s cubic-bezier(.2,.7,.2,1), height .7s cubic-bezier(.2,.7,.2,1)'; r.setAttribute('y', y); r.setAttribute('height', hgt); t.style.transition = 'opacity .4s .5s'; t.style.opacity = 1; }); }
      });
      el('text', { x: cx, y: H - B + 18, 'text-anchor': 'middle', class: 'c-xlab' }, svg).textContent = lab;
    });
    // 图例
    const lg = document.getElementById(c.id + 'Lg');
    if (lg && !lg.childElementCount) lg.innerHTML = c.rows.map(([n]) => `<span${n.includes('ours') ? ' class="ours"' : ''}><i style="background:${color(n)}"></i>${short(n)}</span>`).join('');
  }
  const drawAll = anim => CHARTS.forEach(c => draw(c, anim));
  const seg = document.getElementById('chartMetric');
  if (seg) seg.querySelectorAll('button').forEach((b, i) => b.onclick = () => {
    metric = i; seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); drawAll(true);
  });
  drawAll(false);
  const grid = document.querySelector('.chart-grid');
  if (grid && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); drawAll(true); } }, { threshold: 0.3 });
    io.observe(grid);
  }
})();
