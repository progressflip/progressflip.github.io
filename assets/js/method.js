/* Method 动画 (2026-11-23), 仿 FACT 的 method_anim:
 * 帧是 overview_1114.pptx 第 7 页 (论文 Fig.2) 逐步叠加渲染出来的 13 张图 (../build_method_frames.py),
 * 前后两帧交叉淡入, 只有新加的元素会"长出来". 每步配一句说明; 底部圆点可跳到任意一步, 播完可重播. */
(function () {
  'use strict';
  const stage = document.getElementById('methodStage');
  if (!stage) return;
  const DIR = 'assets/media/method/';
  const N = 13;
  // [到这一帧的时刻(ms), 说明]; 说明为 null 时沿用上一句
  const STEPS = [
    [300,  '<b>① Mixed-quality data.</b> Expert demonstrations and human intervention episodes are collected for each task.'],
    [1500, '<b>①</b> An agent splits every episode into <b>subtask stages</b>; each takeover further splits its stage.'],
    [2700, '<b>①</b> Expert stages give frame pairs with an <b>exact temporal offset</b> j − i.'],
    [3900, '<b>①</b> In an intervention, the frames <b>before the takeover</b> form a failure segment and the frames <b>after</b> it form a recovery segment.'],
    [5100, null],
    [5900, '<b>② Relative progress model.</b> Two frames and the instruction go into one model.'],
    [7300, '<b>②</b> It predicts a distribution over signed offsets, whose normalized mean is the <b>relative progress Δ</b>.'],
    [8700, '<b>②</b> Expert and recovery pairs use <b>cross-entropy</b> on the exact offset; failure pairs use a <b>hinge</b> on the sign only.'],
    [10300, '<b>③ QDW-BC.</b> Takeover statistics give each stage a conditional failure rate <b>d̂<sub>s</sub></b>.'],
    [11700, '<b>③</b> Relative progress turns into a per-frame <b>quality</b> q<sub>i</sub> = exp(Δ<sub>i</sub>/β).'],
    [13100, '<b>③</b> Failure rates turn into a per-stage <b>difficulty</b> u<sub>s</sub> = 1 + d̂<sub>s</sub>/d̄.'],
    [14500, '<b>③</b> Each frame is weighted by <b>w<sub>i</sub> = u<sub>s</sub> · q<sub>i</sub></b> in the behavior cloning loss.'],
    [15900, '<b>③</b> The weighted loss <b>fine-tunes the policy</b>, moving capacity toward short, failure-prone stages.']
  ];
  const FADE = 650;
  const cap = document.getElementById('methodCap');
  const dots = document.getElementById('methodDots');
  const replay = document.getElementById('methodReplay');
  const base = stage.querySelector('img');
  const frames = Array.from({ length: N }, (_, i) => DIR + 'frame_' + String(i).padStart(2, '0') + '.webp');
  let cur = -1, token = 0, ready = false;

  // 两层叠放: under 显示当前帧, over 淡入下一帧
  const under = document.createElement('img'), over = document.createElement('img');
  under.className = 'm-layer'; over.className = 'm-layer'; under.alt = over.alt = '';
  stage.appendChild(under); stage.appendChild(over);
  over.style.opacity = 0;

  for (let i = 0; i < N; i++) {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Step ' + (i + 1));
    b.onclick = () => { token++; show(i, true); replay.hidden = false; };
    dots.appendChild(b);
  }
  function caption(i) { let k = i; while (k > 0 && !STEPS[k][1]) k--; cap.innerHTML = STEPS[k][1]; }
  function mark(i) { Array.from(dots.children).forEach((b, k) => { b.classList.toggle('done', k <= i); b.classList.toggle('now', k === i); }); }
  function show(i, instant) {
    if (i === cur) return;
    caption(i); mark(i);
    if (instant || cur < 0) { under.src = frames[i]; over.style.transition = 'none'; over.style.opacity = 0; cur = i; return; }
    over.src = frames[i]; over.style.transition = 'none'; over.style.opacity = 0;
    void over.offsetWidth;
    over.style.transition = `opacity ${FADE}ms ease`; over.style.opacity = 1;
    const t = token;
    setTimeout(() => { if (t !== token) return; under.src = frames[i]; over.style.transition = 'none'; over.style.opacity = 0; }, FADE + 30);
    cur = i;
  }
  function play() {
    const t = ++token; replay.hidden = true; cur = -1;
    show(0, true);
    STEPS.forEach(([ms], i) => { if (i) setTimeout(() => { if (t === token) show(i); }, ms); });
    setTimeout(() => { if (t === token) replay.hidden = false; }, STEPS[N - 1][0] + 800);
  }
  replay.onclick = play;

  function preload() { return Promise.all(frames.map(src => new Promise(res => { const im = new Image(); im.onload = im.onerror = res; im.src = src; }))); }
  // 不支持动画偏好: 直接显示完整图
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { show(N - 1, true); replay.hidden = true; return; }
  show(N - 1, true);   // 加载前先显示完整图
  preload().then(() => {
    ready = true;
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: 0.45 });
      io.observe(stage);
    } else play();
  });
  if (base) base.remove();
  window.PFMethod = { show: i => { token++; show(i, true); } };   // 调试与截图用
})();
