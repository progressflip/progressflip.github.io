/* ProgressFlip project page. 无依赖, 数据来自 data.js (window.RP / window.DEMO) */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const SVGNS = "http://www.w3.org/2000/svg";
  const svg = (tag, attrs) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = t => { t = Math.max(0, t || 0); return Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0"); };
  const ICON_PLAY = '<svg viewBox="0 0 16 16"><path d="M4 2.5v11l9-5.5z"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 16 16"><path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"/></svg>';
  const TITLE = { whiskey: "Make a whiskey sour", table: "Clear a table", bowls: "Stack bowls",
    bottles: "Put bottles into dustbin", pour: "Pour liquid into cup", cls: "Classify objects" };

  /* ---------------- nav ---------------- */
  const topbar = $("#topbar");
  const onScroll = () => topbar.classList.toggle("scrolled", window.scrollY > 10);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const navLinks = $$("#navlinks a");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
    }), { rootMargin: "-45% 0px -50% 0px" });
    navLinks.forEach(a => { const s = $(a.getAttribute("href")); if (s) io.observe(s); });
  }

  /* ---------------- Part 1: hero 背景视频轮播 (仿 CARD: 5 段依次播放, 交叉淡入) ---------------- */
  (function hero() {
    const CLIPS = [
      { src: "cover1", tag: "Make a whiskey sour · measure whiskey" },
      { src: "cover2", tag: "Clear a table · hand over the blue plate" },
      { src: "cover3", tag: "Make a whiskey sour · scoop ice" },
      { src: "cover4", tag: "Clear a table · throw away tissues" },
      { src: "cover5", tag: "Make a whiskey sour · shake and serve" },
    ];
    const stage = $("#heroStage"), dots = $("#heroDots"), tag = $("#heroTag"), btn = $("#heroToggle"), hero = $("#top");
    const reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cur = 0, userPaused = reduced, visible = true, raf = 0;
    const vids = CLIPS.map((c, i) => {
      const v = el("video");
      v.muted = true; v.playsInline = true; v.preload = i === 0 ? "auto" : "none";
      v.poster = `assets/media/hero/${c.src}.jpg`; v.src = `assets/media/hero/${c.src}.mp4`;
      v.addEventListener("ended", () => show(cur + 1));
      stage.appendChild(v); return v;
    });
    const bars = CLIPS.map((c, i) => {
      const b = el("button", null, "<i></i>"); b.type = "button"; b.setAttribute("aria-label", c.tag);
      b.addEventListener("click", () => show(i)); dots.appendChild(b); return b.firstChild;
    });
    const sync = () => {
      const v = vids[cur];
      if (!userPaused && visible && !document.hidden) v.play().catch(() => {}); else v.pause();
      btn.innerHTML = userPaused ? ICON_PLAY : ICON_PAUSE;
      btn.setAttribute("aria-label", userPaused ? "Play background video" : "Pause background video");
    };
    function show(i) {
      i = (i + CLIPS.length) % CLIPS.length;
      vids[cur].pause();
      cur = i; const v = vids[i];
      try { v.currentTime = 0; } catch (e) {}
      vids.forEach((x, k) => x.classList.toggle("on", k === i));
      vids[(i + 1) % vids.length].preload = "auto";          // 预取下一段
      tag.textContent = CLIPS[i].tag;
      bars.forEach((b, k) => { b.style.width = k < i ? "100%" : "0"; });
      sync();
    }
    const tick = () => {
      const v = vids[cur];
      if (v.duration) bars[cur].style.width = (100 * v.currentTime / v.duration).toFixed(2) + "%";
      raf = requestAnimationFrame(tick);
    };
    btn.addEventListener("click", () => { userPaused = !userPaused; sync(); });
    if ("IntersectionObserver" in window)
      new IntersectionObserver(es => { visible = es[0].intersectionRatio >= 0.1; sync(); }, { threshold: [0, 0.1] }).observe(hero);
    document.addEventListener("visibilitychange", sync);
    show(0); tick();
  })();

  /* ---------------- Part 3: 真机长程任务 (第三视角 + 同步的头部/腕部, 阶段跳转) ---------------- */
  (function demo() {
    const RD = window.REAL.demos;
    const TABS = [
      { k: "whiskey25", label: "Make a whiskey sour", side: "real/25", note: "" },
      { k: "table37", label: "Clear a table", side: "real/37", note: "" },
    ];
    const main = $("#demoMain"), side = [$("#demoHead"), $("#demoLeft"), $("#demoRight")], box = $("#demoBox");
    const tr = $("#demoTransport"), pp = $(".pp", tr), scrub = $(".scrub", tr), fill = $(".fill", tr),
      knob = $(".knob", tr), ticks = $(".ticks", tr), clock = $(".clock", tr), speeds = $(".speeds", tr);
    const phasesBox = $("#demoPhases"), tabs = $("#demoTabs"), note = $("#demoNote");
    let cur = null, raf = 0, userPaused = false, hasSide = true;
    const live = () => hasSide ? side : [];

    [1, 2, 4].forEach(r => {
      const b = el("button", "", r + "×"); b.setAttribute("aria-pressed", r === 1);
      b.onclick = () => { [main, ...live()].forEach(v => v.playbackRate = r); $$("button", speeds).forEach(x => x.setAttribute("aria-pressed", x === b)); };
      speeds.appendChild(b);
    });
    TABS.forEach(T => { const b = el("button", "tab", T.label); b.dataset.k = T.k; b.onclick = () => pick(T.k); tabs.appendChild(b); });

    function pick(k) {
      const T = TABS.find(x => x.k === k), m = RD[k];
      cur = k; hasSide = !!T.side;
      $$(".tab", tabs).forEach(b => b.setAttribute("aria-pressed", b.dataset.k === k));
      box.classList.toggle("no-side", !hasSide); note.textContent = T.note;
      main.src = "assets/media/" + m.video;
      if (hasSide) { side[0].src = `assets/media/${T.side}_face.mp4`; side[1].src = `assets/media/${T.side}_left.mp4`; side[2].src = `assets/media/${T.side}_right.mp4`; }
      else side.forEach(v => { v.pause(); v.removeAttribute("src"); v.load(); });
      const rate = +($('button[aria-pressed="true"]', speeds) || {}).textContent?.replace("×", "") || 1;
      [main, ...live()].forEach(v => { v.load(); v.playbackRate = rate; });
      phasesBox.innerHTML = ""; ticks.innerHTML = ""; phasesBox.style.setProperty("--n", m.phases.length);
      m.phases.forEach((p, i) => {
        const b = el("button", "phase", `<img src="assets/media/${p.thumb}" alt="" loading="lazy"><b>${i + 1}. ${p.name}</b><small>${fmt(p.t)}</small>`);
        b.dataset.t = p.t; b.onclick = () => { seek(p.t + 0.05); main.play(); };
        phasesBox.appendChild(b);
      });
      main.addEventListener("loadedmetadata", drawTicks, { once: true });
      render();
    }
    function drawTicks() {
      ticks.innerHTML = ""; const d = main.duration; if (!d) return;
      RD[cur].phases.forEach(p => { const tk = el("span", "tick"); tk.style.left = (p.t / d * 100) + "%"; ticks.appendChild(tk); });
    }
    function seek(t) { main.currentTime = clamp(t, 0, (main.duration || 1) - 0.05); syncSide(true); render(); }
    function syncSide(force) {
      live().forEach(v => { if (force || Math.abs(v.currentTime - main.currentTime) > 0.3) { try { v.currentTime = main.currentTime; } catch (e) {} } });
    }
    function render() {
      const dur = main.duration || 0, t = main.currentTime || 0, f = dur ? clamp(t / dur, 0, 1) : 0;
      fill.style.width = f * 100 + "%"; knob.style.left = f * 100 + "%";
      clock.textContent = fmt(t) + " / " + fmt(dur);
      pp.innerHTML = main.paused ? ICON_PLAY : ICON_PAUSE;
      const ph = $$(".phase", phasesBox); let on = -1;
      ph.forEach((b, i) => { if (+b.dataset.t <= t + 0.01) on = i; });
      ph.forEach((b, i) => b.classList.toggle("on", i === on));
    }
    function loop() { render(); syncSide(false); raf = requestAnimationFrame(loop); }
    main.addEventListener("play", () => { live().forEach(v => { v.playbackRate = main.playbackRate; v.play().catch(() => {}); }); cancelAnimationFrame(raf); loop(); });
    main.addEventListener("pause", () => { live().forEach(v => v.pause()); cancelAnimationFrame(raf); syncSide(true); render(); });
    main.addEventListener("seeked", () => { syncSide(true); render(); });
    main.addEventListener("loadedmetadata", render);
    main.addEventListener("ended", render);
    pp.onclick = () => { if (main.paused) { userPaused = false; main.play(); } else { userPaused = true; main.pause(); } };
    let drag = false;
    const posT = e => { const r = scrub.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * (main.duration || 0); };
    scrub.addEventListener("pointerdown", e => { drag = true; try { scrub.setPointerCapture(e.pointerId); } catch (_) {} seek(posT(e)); });
    scrub.addEventListener("pointermove", e => { if (drag) seek(posT(e)); });
    scrub.addEventListener("pointerup", () => { drag = false; });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(es => es.forEach(e => {
        if (e.intersectionRatio > 0.5 && main.paused && !userPaused) main.play().catch(() => {});
        else if (e.intersectionRatio < 0.15 && !main.paused) main.pause();
      }), { threshold: [0, 0.15, 0.5, 1] }).observe(box);
    }
    pick(TABS[0].k);
  })();

  /* ---------------- Part 4: vs. baselines (三路视频同一时钟; 以 ours 为主时钟, 先结束的定格) ---------------- */
  (function compare() {
    const CMP = {
      whiskey: [
        { m: "BC", f: "whiskey_bc", ok: false, out: "Syrup is never poured out." },
        { m: "STEAM", f: "whiskey_steam", ok: false, out: "Ice falls on the table and the glass is never picked up." },
        { m: "ProgressFlip", f: "whiskey_ours", ok: true, ours: true, out: "Completes the drink, spilling only a little whiskey." },
      ],
      table: [
        { m: "BC", f: "table_bc", ok: false, out: "The pink plate is dropped during the hand-over." },
        { m: "STEAM", f: "table_steam", ok: false, out: "Clears the blue plate and gray bowl out of order, then drops the blue plate in the hand-over." },
        { m: "ProgressFlip", f: "table_ours", ok: true, ours: true, out: "Clears the whole table." },
      ],
    };
    const grid = $("#cmpGrid"), tabs = $("#cmpTabs"), tr = $("#cmpTransport");
    const pp = $(".pp", tr), scrub = $(".scrub", tr), fill = $(".fill", tr), knob = $(".knob", tr),
      ticks = $(".ticks", tr), clock = $(".clock", tr), speeds = $(".speeds", tr);
    let items = [], master = null, raf = 0, userPaused = false, rate = 2;
    [1, 2, 4].forEach(r => {
      const b = el("button", "", r + "×"); b.setAttribute("aria-pressed", r === rate);
      b.onclick = () => { rate = r; items.forEach(it => it.v.playbackRate = r); $$("button", speeds).forEach(x => x.setAttribute("aria-pressed", x === b)); };
      speeds.appendChild(b);
    });
    Object.keys(CMP).forEach(k => { const b = el("button", "tab", TITLE[k]); b.dataset.k = k; b.onclick = () => pick(k); tabs.appendChild(b); });
    const dur = it => it.v.duration || 0;
    const T = () => master ? master.v.currentTime : 0;
    const total = () => Math.max(0, ...items.map(dur));

    function pick(k) {
      $$(".tab", tabs).forEach(b => b.setAttribute("aria-pressed", b.dataset.k === k));
      items.forEach(it => { it.v.pause(); it.v.removeAttribute("src"); it.v.load(); });   // 中止旧视频的下载, 释放连接
      grid.innerHTML = ""; ticks.innerHTML = "";
      items = CMP[k].map(c => {
        const fig = el("figure", "cmp-card" + (c.ours ? " ours" : ""),
          `<header><b>${c.m}${c.ours ? " (ours)" : ""}</b><small></small></header>
           <div class="media-card"><video muted playsinline preload="metadata" poster="assets/media/cmp/${c.f}.jpg" src="assets/media/cmp/${c.f}.mp4"></video>
           <div class="cmp-end">${c.ok ? "Task complete" : "Run ended · task failed"}</div></div>
           <p class="cmp-out"><i class="${c.ok ? "ok" : "no"}">${c.ok ? "SUCCESS" : "FAIL"}</i><span>${c.out}</span></p>`);
        grid.appendChild(fig);
        const it = { c, fig, v: $("video", fig), small: $("small", fig) };
        it.v.playbackRate = rate;
        it.v.addEventListener("loadedmetadata", () => {
          it.small.textContent = fmt(dur(it));
          master = items.reduce((a, b) => (dur(b) > dur(a) ? b : a), items[0]);
          drawTicks(); render();
        });
        return it;
      });
      master = items.find(it => it.c.ours) || items[0];
      render();
      if (!userPaused && visible) play();
    }
    function drawTicks() {   // 每条失败 run 的结束时刻
      ticks.innerHTML = ""; const tt = total(); if (!tt) return;
      items.forEach(it => { if (!it.c.ok && dur(it) && dur(it) < tt - 0.5) { const tk = el("span", "tick"); tk.style.left = (dur(it) / tt * 100) + "%"; tk.title = it.c.m + " ends"; ticks.appendChild(tk); } });
    }
    function syncAll(force) {
      const t = T();
      items.forEach(it => {
        if (it === master) return;
        const end = dur(it) && t >= dur(it) - 0.05;
        if (end) { if (!it.v.paused) it.v.pause(); if (force || Math.abs(it.v.currentTime - dur(it)) > 0.2) { try { it.v.currentTime = Math.max(0, dur(it) - 0.04); } catch (e) {} } }
        else {
          if (force || Math.abs(it.v.currentTime - t) > 0.3) { try { it.v.currentTime = t; } catch (e) {} }
          if (!master.v.paused && it.v.paused) it.v.play().catch(() => {});
          if (master.v.paused && !it.v.paused) it.v.pause();
        }
      });
    }
    function render() {
      const tt = total() || 1, t = T(), f = clamp(t / tt, 0, 1);
      fill.style.width = f * 100 + "%"; knob.style.left = f * 100 + "%";
      clock.textContent = fmt(t) + " / " + fmt(total());
      pp.innerHTML = master && !master.v.paused ? ICON_PAUSE : ICON_PLAY;
      items.forEach(it => it.fig.classList.toggle("done", !!dur(it) && t >= dur(it) - 0.1));
    }
    function loop() { syncAll(false); render(); raf = requestAnimationFrame(loop); }
    function play() {
      if (!master) return;
      if (master.v.ended || T() >= total() - 0.1) seek(0);
      master.v.play().then(() => { cancelAnimationFrame(raf); loop(); }).catch(() => {});
    }
    function pause() { items.forEach(it => it.v.pause()); cancelAnimationFrame(raf); render(); }
    function seek(t) { if (!master) return; try { master.v.currentTime = clamp(t, 0, total() - 0.05); } catch (e) {} syncAll(true); render(); }
    pp.onclick = () => { if (master && master.v.paused) { userPaused = false; play(); } else { userPaused = true; pause(); } };
    grid.addEventListener("ended", () => { syncAll(true); render(); }, true);
    let drag = false;
    const posT = e => { const r = scrub.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * total(); };
    scrub.addEventListener("pointerdown", e => { drag = true; try { scrub.setPointerCapture(e.pointerId); } catch (_) {} seek(posT(e)); });
    scrub.addEventListener("pointermove", e => { if (drag) seek(posT(e)); });
    scrub.addEventListener("pointerup", () => { drag = false; });
    let visible = false;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(es => es.forEach(e => {
        visible = e.intersectionRatio > 0.4;
        if (visible && master && master.v.paused && !userPaused) play();
        else if (e.intersectionRatio < 0.15 && master && !master.v.paused) pause();
      }), { threshold: [0, 0.15, 0.4, 1] }).observe(grid);
    }
    pick("whiskey");
  })();

  /* ---------------- Part 5: relative progress charts (仿 RARM 拖动对比) ---------------- */
  const W = 640, H = 270, M = { l: 46, r: 14, t: 26, b: 36 }, PW = W - M.l - M.r, PH = H - M.t - M.b;
  function niceStep(T) { for (const s of [5, 10, 15, 20, 30, 60, 120]) if (T / s <= 7) return s; return 300; }
  function spriteStyle(div, sp, k) {
    const rows = Math.ceil(sp.n / sp.cols), c = k % sp.cols, r = Math.floor(k / sp.cols);
    div.style.backgroundSize = `${sp.cols * 100}% ${rows * 100}%`;
    div.style.backgroundPosition = `${sp.cols > 1 ? c / (sp.cols - 1) * 100 : 0}% ${rows > 1 ? r / (rows - 1) * 100 : 0}%`;
  }
  function buildRP(box, key) {
    const m = RP[key], fps = m.fps, S = m.dagger, F = m.rollout;
    const dS = S.n / fps, dF = F.n / fps, T = Math.max(dS, dF);
    const X = t => M.l + t / T * PW, Y = v => M.t + (1.08 - clamp(v, -1.08, 1.08)) / 2.16 * PH;
    box.innerHTML = "";
    const head = el("div", "rp-head", `<h4>${TITLE[key]}</h4>`);
    const play = el("button", "rp-play", "▶ Play"); head.appendChild(play); box.appendChild(head);
    const chart = el("div", "rp-chart"); box.appendChild(chart);
    const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Relative progress over time" });
    chart.appendChild(s);
    // 横轴网格 + 刻度
    [-1, 0, 1].forEach(v => {
      s.appendChild(svg("line", { x1: M.l, x2: W - M.r, y1: Y(v), y2: Y(v), stroke: v === 0 ? "#cfc6ba" : "#eee7de", "stroke-dasharray": v === 0 ? "4 4" : "" }));
      const tx = svg("text", { x: M.l - 8, y: Y(v) + 4, "text-anchor": "end", "font-size": 11, fill: "#897f73", "font-family": "Space Mono" }); tx.textContent = v; s.appendChild(tx);
    });
    const st = niceStep(T);
    for (let t = 0; t <= T + 1e-6; t += st) {
      const tx = svg("text", { x: X(t), y: H - M.b + 16, "text-anchor": "middle", "font-size": 11, fill: "#897f73", "font-family": "Space Mono" }); tx.textContent = t + "s"; s.appendChild(tx);
    }
    const yl = svg("text", { x: 12, y: M.t + PH / 2, transform: `rotate(-90 12 ${M.t + PH / 2})`, "text-anchor": "middle", "font-size": 11.5, fill: "#4a443d" }); yl.textContent = "Relative progress"; s.appendChild(yl);
    // 区间: 接管 (成功条) 与 失败后停滞 (失败条)
    (S.takeovers || []).forEach(([a, b]) => {
      s.appendChild(svg("rect", { x: X(a / fps), y: M.t, width: Math.max(1.5, X(b / fps) - X(a / fps)), height: PH, fill: "rgba(63,154,91,.14)" }));
      s.appendChild(svg("line", { x1: X(a / fps), x2: X(a / fps), y1: M.t, y2: M.t + PH, stroke: "#3f9a5b", "stroke-width": 1, "stroke-dasharray": "3 3" }));
    });
    if (F.onset != null) s.appendChild(svg("rect", { x: X(F.onset / fps), y: M.t, width: X(dF) - X(F.onset / fps), height: PH, fill: "rgba(95,111,130,.13)" }));
    // 曲线
    const path = (rec, color) => {
      let d = ""; const step = Math.max(1, Math.floor(rec.n / 1600));
      for (let i = 0; i < rec.n; i += step) d += (i ? "L" : "M") + X(i / fps).toFixed(1) + " " + Y(rec.delta[i]).toFixed(1);
      s.appendChild(svg("path", { d, fill: "none", stroke: color, "stroke-width": 1.8, "stroke-linejoin": "round" }));
    };
    path(F, "#5f6f82"); path(S, "#D8913E");
    // 光标
    const guide = svg("line", { y1: M.t - 6, y2: M.t + PH, stroke: "#1a1714", "stroke-width": 1, opacity: .55 });
    const tlabel = svg("text", { y: M.t - 10, "text-anchor": "middle", "font-size": 11, fill: "#1a1714", "font-family": "Space Mono" });
    const dot = c => { const g = svg("g", {}); g.appendChild(svg("circle", { r: 8, fill: c, opacity: .18 })); g.appendChild(svg("circle", { r: 4.5, fill: c, stroke: "#fff", "stroke-width": 1.5 })); return g; };
    const dS_ = dot("#D8913E"), dF_ = dot("#5f6f82");
    [guide, tlabel, dF_, dS_].forEach(e => s.appendChild(e));
    const cap = svg("rect", { x: M.l, y: M.t, width: PW, height: PH, fill: "transparent", style: "cursor:crosshair" }); s.appendChild(cap);
    // 图例
    const lg = el("div", "rp-legend", `<span><i style="background:#D8913E"></i>Intervention episode (success)</span><span><i style="background:#5f6f82"></i>Autonomous rollout (failure)</span>` +
      `<span><i class="band" style="background:rgba(63,154,91,.25)"></i>Human takeover</span><span><i class="band" style="background:rgba(95,111,130,.22)"></i>Stalled after failure</span>`);
    chart.appendChild(lg);
    // 帧
    const frame = (cls, name) => { const f = el("figure", "rp-frame " + cls, `<div class="img"></div><figcaption><b>${name}</b><span></span></figcaption>`); box.appendChild(f); return f; };
    const fS = frame("succ", "Success"), fF = frame("fail", "Failure");
    [[fS, S], [fF, F]].forEach(([f, rec]) => { $(".img", f).style.backgroundImage = `url(assets/media/rp/${rec.sprite.file})`; });
    let tNow = 0;
    function setT(t) {
      tNow = t = clamp(t, 0, T);
      guide.setAttribute("x1", X(t)); guide.setAttribute("x2", X(t));
      tlabel.setAttribute("x", clamp(X(t), M.l + 20, W - M.r - 20)); tlabel.textContent = t.toFixed(1) + " s";
      [[S, dS, dS_, fS], [F, dF, dF_, fF]].forEach(([rec, d, g, f]) => {
        const tt = Math.min(t, d), i = clamp(Math.round(tt * fps), 0, rec.n - 1);
        g.setAttribute("transform", `translate(${X(tt)},${Y(rec.delta[i])})`); g.style.opacity = t > d ? .45 : 1;
        const sp = rec.sprite, img = $(".img", f);
        spriteStyle(img, sp, clamp(Math.floor(tt * sp.rate), 0, sp.n - 1));
        img.classList.toggle("ended", t > d + 0.05);
        $("span", f).textContent = (rec.delta[i] >= 0 ? "+" : "") + rec.delta[i].toFixed(2);
      });
    }
    const tFromEvt = e => { const r = s.getBoundingClientRect(); return ((e.clientX - r.left) / r.width * W - M.l) / PW * T; };
    let anim = 0;
    const stop = () => { cancelAnimationFrame(anim); anim = 0; play.textContent = "▶ Play"; };
    cap.addEventListener("pointerdown", e => { stop(); try { cap.setPointerCapture(e.pointerId); } catch (_) {} setT(tFromEvt(e)); });
    cap.addEventListener("pointermove", e => { if (!anim) setT(tFromEvt(e)); });
    play.onclick = () => {
      if (anim) return stop();
      if (tNow >= T - 0.05) setT(0);
      const speed = Math.max(1, T / 24); let last = performance.now();
      play.textContent = "❚❚ Pause";
      const stepF = now => { setT(tNow + (now - last) / 1000 * speed); last = now; if (tNow >= T) return stop(); anim = requestAnimationFrame(stepF); };
      anim = requestAnimationFrame(stepF);
    };
    // 初始停在第一次接管前 1 秒, 一眼能看到翻转
    const tk = (S.takeovers || [])[0];
    setT(tk ? Math.max(0, tk[0] / fps - 1) : (F.onset != null ? F.onset / fps : T / 2));
    return { stop };
  }
  /* 真机: episode 浏览器 (第三视角 + 头部/腕部 + 进度曲线, 全部在相机时间轴上同步) */
  const BASES = [["steam", "STEAM"], ["trw", "TimeRewarder"], ["sarm", "SARM"]],
    BCOL = { steam: "#4C8FD6", trw: "#9A7BC4", sarm: "#2E9C8F" };
  function buildEP(box) {
    const R = window.REAL.eps, task = box.dataset.task, ids = box.dataset.eps.split(",");
    box.innerHTML = `<div class="ep-head"><h4>${TITLE[task]}</h4><span class="muted" style="font-size:13px">${ids.length} episodes</span></div>
      <div class="ep-chips"></div>
      <div class="ep-stage">
        <div class="media-card ep-cam"><video muted playsinline preload="metadata"></video><span class="tag">Third-person camera</span></div>
        <div class="ep-side">${["Head", "Left wrist", "Right wrist"].map(n => `<div class="media-card"><video muted playsinline preload="metadata"></video><span class="tag">${n}</span></div>`).join("")}</div>
      </div>
      <div class="ep-chart"></div>
      <div class="ep-base"><span class="muted">Compare with</span>${BASES.map(([k, nm]) => `<button class="ep-bt" data-k="${k}" aria-pressed="false"><i style="background:${BCOL[k]}"></i>${nm}</button>`).join("")}</div>
      <div class="ep-foot"><button class="pp" aria-label="Play or pause"></button><span class="clock">0:00 / 0:00</span><p class="ep-desc"></p></div>`;
    const chips = $(".ep-chips", box), cam = $(".ep-cam video", box), sides = $$(".ep-side video", box),
      chartBox = $(".ep-chart", box), pp = $(".pp", box), clock = $(".clock", box), desc = $(".ep-desc", box);
    const W = 1000, H = 210, P = { l: 44, r: 12, t: 12, b: 26 }, iw = W - P.l - P.r, ih = H - P.t - P.b;
    let ep = null, n = null, raf = 0, userPaused = false, curve, head, dot, val, X, Y;
    const shown = new Set(), bpath = {};          /* 基线开关: 切换 episode 时保留 */
    $$(".ep-bt", box).forEach(b => b.onclick = () => {
      const k = b.dataset.k; shown.has(k) ? shown.delete(k) : shown.add(k);
      b.setAttribute("aria-pressed", shown.has(k)); if (bpath[k]) bpath[k].style.display = shown.has(k) ? "" : "none";
    });
    ids.forEach(i => {
      const e = R[i], b = el("button", "ep-chip" + (e.success ? " ok" : ""), `<i></i>${e.short}`);
      b.dataset.n = i; b.title = e.long; b.onclick = () => pick(i); chips.appendChild(b);
    });
    function drawChart() {
      chartBox.innerHTML = ""; const s = svg("svg", { viewBox: `0 0 ${W} ${H}` }); chartBox.appendChild(s);
      X = t => P.l + t / ep.dur * iw; Y = v => P.t + (1.05 - v) / 2.1 * ih;
      ep.takeovers.forEach(([a, b]) => s.appendChild(svg("rect", { x: X(Math.max(0, a)), y: P.t, width: Math.max(6, X(Math.min(b, ep.dur)) - X(Math.max(0, a))), height: ih, fill: "var(--recover-soft)" })));
      [-1, 0, 1].forEach(v => {
        s.appendChild(svg("line", { x1: P.l, x2: W - P.r, y1: Y(v), y2: Y(v), stroke: v ? "var(--rule)" : "var(--rule-strong)", "stroke-dasharray": v ? "3 4" : "" }));
        const t = svg("text", { x: P.l - 8, y: Y(v) + 4, "text-anchor": "end", "font-size": 12, fill: "var(--muted)", "font-family": "Space Mono, monospace" }); t.textContent = (v > 0 ? "+" : "") + v; s.appendChild(t);
      });
      const step = ep.dur > 120 ? 30 : ep.dur > 40 ? 10 : 2;
      for (let t = 0; t <= ep.dur; t += step) { const x = svg("text", { x: X(t), y: H - 6, "text-anchor": "middle", "font-size": 12, fill: "var(--muted)", "font-family": "Space Mono, monospace" }); x.textContent = fmt(t); s.appendChild(x); }
      let d = "", pen = false;
      ep.delta.forEach((v, i) => { if (v == null) { pen = false; return; } d += (pen ? "L" : "M") + X(i * ep.dt).toFixed(1) + " " + Y(v).toFixed(1); pen = true; });
      const RB = (window.REAL_BASE || {})[n] || {};
      BASES.forEach(([k]) => {             /* 基线曲线画在 ProgressFlip 下面, 超出纵轴范围的部分截在边上 */
        let bd = "", bp = false;
        (RB[k] || []).forEach((v, i) => { if (v == null) { bp = false; return; } bd += (bp ? "L" : "M") + X(i * ep.dt).toFixed(1) + " " + Y(clamp(v, -1.05, 1.05)).toFixed(1); bp = true; });
        bpath[k] = svg("path", { d: bd, fill: "none", stroke: BCOL[k], "stroke-width": 1.6, "stroke-linejoin": "round", opacity: .9 });
        bpath[k].style.display = shown.has(k) ? "" : "none"; s.appendChild(bpath[k]);
      });
      curve = svg("path", { d, fill: "none", stroke: ep.success ? "var(--pf)" : "var(--fail)", "stroke-width": 2, "stroke-linejoin": "round" }); s.appendChild(curve);
      head = svg("line", { y1: P.t, y2: P.t + ih, stroke: "var(--ink)", "stroke-width": 1.2 }); s.appendChild(head);
      dot = svg("circle", { r: 5, fill: "#fff", stroke: ep.success ? "var(--pf)" : "var(--fail)", "stroke-width": 2.5 }); s.appendChild(dot);
      val = svg("text", { "font-size": 13, "font-weight": 600, fill: "var(--ink)", "font-family": "Space Mono, monospace" }); s.appendChild(val);
      let drag = false;
      const tOf = e => { const r = s.getBoundingClientRect(); return clamp(((e.clientX - r.left) / r.width * W - P.l) / iw, 0, 1) * ep.dur; };
      s.addEventListener("pointerdown", e => { drag = true; try { s.setPointerCapture(e.pointerId); } catch (_) {} seek(tOf(e)); });
      s.addEventListener("pointermove", e => { if (drag) seek(tOf(e)); });
      s.addEventListener("pointerup", () => { drag = false; });
    }
    function pick(i) {
      n = i; ep = R[i];
      $$(".ep-chip", chips).forEach(b => b.setAttribute("aria-pressed", b.dataset.n === i));
      [cam, ...sides].forEach(v => v.pause());
      cam.poster = `assets/media/real/${i}_cam.jpg`; cam.src = `assets/media/real/${i}_cam.mp4`;
      ["face", "left", "right"].forEach((c, k) => { sides[k].src = `assets/media/real/${i}_${c}.mp4`; });
      [cam, ...sides].forEach(v => v.load());
      desc.innerHTML = `<b>${ep.success ? "Success" : "Failure"}.</b> ${ep.long}${ep.takeovers.length ? ' <span class="muted">Green bands mark human takeovers.</span>' : ""}`;
      drawChart(); render();
      if (visible && !userPaused) cam.play().catch(() => {});
    }
    function seek(t) { try { cam.currentTime = clamp(t, 0, ep.dur - 0.05); } catch (e) {} syncSide(true); render(); }
    function syncSide(force) { sides.forEach(v => { if (force || Math.abs(v.currentTime - cam.currentTime) > 0.3) { try { v.currentTime = cam.currentTime; } catch (e) {} } }); }
    function render() {
      const t = cam.currentTime || 0, k = Math.round(t / ep.dt), v = ep.delta[Math.min(k, ep.delta.length - 1)];
      head.setAttribute("x1", X(t)); head.setAttribute("x2", X(t));
      if (v == null) { dot.setAttribute("visibility", "hidden"); val.textContent = ""; }
      else {
        dot.setAttribute("visibility", "visible"); dot.setAttribute("cx", X(t)); dot.setAttribute("cy", Y(v));
        val.textContent = "Δ " + (v >= 0 ? "+" : "") + v.toFixed(2);
        const right = X(t) > W - 120; val.setAttribute("x", X(t) + (right ? -10 : 10)); val.setAttribute("text-anchor", right ? "end" : "start"); val.setAttribute("y", P.t + 14);
      }
      clock.textContent = fmt(t) + " / " + fmt(ep.dur);
      pp.innerHTML = cam.paused ? ICON_PLAY : ICON_PAUSE;
    }
    function loop() { render(); syncSide(false); raf = requestAnimationFrame(loop); }
    cam.addEventListener("play", () => { sides.forEach(v => v.play().catch(() => {})); cancelAnimationFrame(raf); loop(); });
    cam.addEventListener("pause", () => { sides.forEach(v => v.pause()); cancelAnimationFrame(raf); syncSide(true); render(); });
    cam.addEventListener("seeked", () => { syncSide(true); render(); });
    cam.addEventListener("ended", render);
    pp.onclick = () => { if (cam.paused) { userPaused = false; if (cam.ended) seek(0); cam.play(); } else { userPaused = true; cam.pause(); } };
    let visible = false;
    if ("IntersectionObserver" in window)
      new IntersectionObserver(es => es.forEach(e => {
        visible = e.intersectionRatio > 0.45;
        if (visible && cam.paused && !userPaused && !cam.ended) cam.play().catch(() => {});
        else if (e.intersectionRatio < 0.15 && !cam.paused) cam.pause();
      }), { threshold: [0, 0.15, 0.45, 1] }).observe(box);
    pick(ids[0]);
  }
  $$(".ep-browser").forEach(buildEP);
  (function simTabs() {
    const box = $("#simTabs"), row = $("#rp-sim"); let cur = null;
    ["bowls", "bottles", "pour", "cls"].forEach(k => {
      const b = el("button", "task-icon", `<span class="ic"></span>${TITLE[k]}`); b.dataset.k = k;
      const sp = RP[k].dagger.sprite, ic = $(".ic", b);
      ic.style.backgroundImage = `url(assets/media/rp/${sp.file})`; spriteStyle(ic, sp, 0);
      b.onclick = () => { if (cur) cur.stop(); $$(".task-icon", box).forEach(x => x.setAttribute("aria-pressed", x === b)); cur = buildRP(row, k); };
      box.appendChild(b);
    });
    $(".task-icon", box).click();
  })();

  /* ---------------- Part 6: results (2026-11-23 按论文表 1-3 更新; 柱状图见 results.js) ---------------- */
  // 表 1 (论文 Table quality). b = 最优, s = 次优 (对应论文里的深/浅底色)
  const Q = [
    ["Simulation", [["RynnValue", "zs", "80.1 63.8 50.0 50.2 51.9 46.5"], ["VLAC", "zs", "53.2 53.5 50.0 40.5 51.9 51.5"],
                    ["RECAP", "", "99.5s 32.1 56.0s 52.8s 51.4 52.9s"], ["TimeRewarder", "", "97.3 84.3s 51.7 50.0 51.6 52.0"], ["SARM", "", "93.8 73.9 45.7 47.9 52.6s 42.5"],
                    ["STEAM", "", "99.7b 82.7 51.8 48.7 51.4 48.8"], ["ProgressFlip (ours)", "", "99.7b 89.2b 65.3b 73.3b 67.7b 61.1b"]]],
    ["Real world", [["RynnValue", "zs", "6.2 60.4 51.1 51.0 49.5 43.8"], ["VLAC", "zs", "74.3 37.7 48.8 41.1 51.8 45.1"],
                    ["RECAP", "", "99.7 37.7 51.7 54.7 52.1 55.2"], ["TimeRewarder", "", "99.8s 79.7s 49.2 48.5 40.7 41.7"], ["SARM", "", "99.7 21.9 56.4s 50.6 56.8 58.3"],
                    ["STEAM", "", "99.6 75.9 55.4 66.7s 68.2s 60.4s"], ["ProgressFlip (ours)", "", "99.9b 85.0b 69.8b 85.4b 69.3b 80.2b"]]]];
  const cell = (v, cls) => { const m = v.match(/^([\d.]+)([bs]?)$/); return `<td class="${[m[2], cls].filter(Boolean).join(" ")}">${m[1]}</td>`; };
  let h = `<thead><tr><th class="left" rowspan="2">Platform</th><th class="left" rowspan="2">Progress reward model</th><th colspan="2" class="vl">Global</th><th colspan="4" class="vl">Local</th></tr>
    <tr class="sub"><th class="vl">VOC ↑</th><th>CA ↑</th><th class="vl">I-AUROC ↑</th><th>Drop Prob. ↑</th><th>Pre &gt; Fail ↑</th><th>Post &gt; Fail ↑</th></tr></thead><tbody>`;
  Q.forEach(([plat, rows]) => rows.forEach(([name, zs, vals], i) => {
    const v = vals.split(" ");
    h += `<tr class="${name.includes("ours") ? "ours" : ""}${zs && rows[i + 1] && !rows[i + 1][1] ? " zs-last" : ""}">${i === 0 ? `<td class="plat left" rowspan="${rows.length}">${plat}</td>` : ""}<td class="left">${name}${zs ? ' <span class="zs">zero-shot</span>' : ""}</td>` +
      v.map((x, j) => cell(x, j === 0 || j === 2 ? "vl" : "")).join("") + "</tr>";
  }));
  $("#tabQuality").innerHTML = h + "</tbody>";

  // 表 2 (论文 Table main): 每行 14 个数, 顺序 bowls/bottles/pour/objects/whiskey/table/avg 各 (SR, Score); 全部用 QDW-BC 训练
  const P = [["Behavior cloning", "38.0 43.4 10.0 28.0 20.0 20.0 12.0 25.0 0.0 40.0 6.7 18.4 14.4 29.1"],
             ["TimeRewarder", "64.0 68.2 62.0s 73.9s 46.0 46.0 42.0 53.1 23.3 61.8 43.3 61.4 46.8 60.7"],
             ["SARM", "72.0 75.3 62.0s 71.1 48.0s 48.0s 42.0 55.2 30.0 73.9 46.7 61.0 50.1 64.1"],
             ["STEAM", "74.0s 76.7s 60.0 71.4 52.0b 52.0b 46.0s 59.0s 60.0s 83.9s 63.3s 75.6s 59.2s 69.8s"],
             ["ProgressFlip (ours)", "80.0b 82.7b 72.0b 79.3b 52.0b 52.0b 54.0b 66.5b 76.7b 90.8b 90.0b 93.0b 70.8b 77.4b"]];
  const COLS = ["Stack bowls", "Bottles", "Pour", "Classify", "Whiskey", "Table", "Avg."];
  h = `<thead><tr><th class="left" rowspan="3">Progress reward model</th><th colspan="8" class="vl">Simulation (RoboDojo)</th><th colspan="4" class="vl">Real world</th><th colspan="2" class="vl" rowspan="2">Avg.</th></tr><tr>` +
    COLS.slice(0, 6).map(c => `<th colspan="2" class="vl">${c}</th>`).join("") + `</tr><tr class="sub">` + COLS.map(() => `<th class="vl">SR</th><th>Score</th>`).join("") + `</tr></thead><tbody>`;
  P.forEach(([name, vals]) => {
    h += `<tr class="${name.includes("ours") ? "ours" : ""}"><td class="left">${name}</td>` + vals.split(" ").map((x, j) => cell(x, j % 2 === 0 ? "vl" : "")).join("") + "</tr>";
  });
  $("#tabMain").innerHTML = h + "</tbody>";

  // 表 3 (论文 Table policy-extraction): 真机, 同一套 ProgressFlip 分数
  const X = [["Behavior cloning", "0.0 40.0 6.7 18.4 3.3 29.2"], ["HG-DAgger", "30.0 64.7 46.7 64.8 38.3 64.8"],
             ["AWR", "26.7 60.4 60.0 87.9s 43.3 74.2"], ["RA-BC", "46.7s 78.0s 66.7s 80.6 56.7s 79.3s"], ["QDW-BC (ours)", "76.7b 90.8b 90.0b 93.0b 83.3b 91.9b"]];
  h = `<thead><tr><th class="left" rowspan="2">Policy extraction</th>` + ["Whiskey", "Table", "Avg."].map(c => `<th colspan="2" class="vl">${c}</th>`).join("") +
      `</tr><tr class="sub">` + [0, 1, 2].map(() => `<th class="vl">SR</th><th>Score</th>`).join("") + `</tr></thead><tbody>`;
  X.forEach(([name, vals]) => { h += `<tr class="${name.includes("ours") ? "ours" : ""}"><td class="left">${name}</td>` + vals.split(" ").map((x, j) => cell(x, j % 2 === 0 ? "vl" : "")).join("") + "</tr>"; });
  $("#tabExtract").innerHTML = h + "</tbody>";
  window.PF_RESULTS = { P, X };

  /* ---------------- reveal ---------------- */
  const rv = $$(".section-title, .lede, .demo, .cmp, .ep-browser, .rp-row, .chart-card, .table-wrap, .placeholder, .task-icons, .tabs");
  if ("IntersectionObserver" in window) {
    rv.forEach(e => e.classList.add("reveal"));
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    rv.forEach(e => io.observe(e));
  }
})();
