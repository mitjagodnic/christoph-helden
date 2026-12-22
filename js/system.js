/* The design system page: every sample runs on the same code as the site. */
(function () {
  "use strict";
  const { clamp } = window.StackMath;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const status = $("[data-status]");

  /* one of a group is chosen */
  const choose = (list, one) => list.forEach((b) => b.setAttribute("aria-pressed", b === one));

  /* colour: the band under the hand opens */
  const bands = $$(".papers li");
  const open = (li) => bands.forEach((b) => b.classList.toggle("open", b === li));
  const papers = $(".papers");
  papers.addEventListener("pointermove", (e) => { // each band answers to its own eighth of the pile, so nothing jumps under the pointer
    const r = papers.getBoundingClientRect();
    open(bands[clamp(Math.floor(((e.clientY - r.top) / r.height) * bands.length), 0, bands.length - 1)]);
  });
  bands.forEach((li) => { li.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) open(li); }); li.addEventListener("click", () => open(li)); });

  /* copy */
  $$("[data-copy]").forEach((b) => {
    const place = b.querySelector(".band-hex") || b, was = place.textContent;
    let timer;
    b.addEventListener("click", async () => {
      let said = b.dataset.said || "Copied " + was;
      try { await navigator.clipboard.writeText(b.dataset.copy); } catch (_) { said = b.dataset.said ? "Copying is blocked here" : was; }
      place.textContent = said; status.textContent = said;
      clearTimeout(timer); timer = setTimeout(() => { place.textContent = was; status.textContent = ""; }, 1400);
    });
  });

  /* type: the weight follows the size */
  const RULE = [[15, 320, 1.4, 0], [18, 320, 1.55, 0], [34, 230, 1.27, -0.015], [118, 170, 0.98, -0.04], [202, 130, 0.95, -0.045], [320, 100, 0.92, -0.05]];
  const at = (size) => {
    const i = clamp(RULE.findIndex((r) => r[0] >= size), 1, RULE.length - 1), a = RULE[i - 1], b = RULE[i];
    const k = clamp(Math.log(size / a[0]) / Math.log(b[0] / a[0]), 0, 1);
    return [1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * k);
  };
  const range = $("[data-size-range]"), sample = $("[data-sample]"), steps = $$("[data-size]");
  let shown = +range.value, raf = 0;
  function set(size) {
    const [w, l, t] = at(size);
    Object.assign(sample.style, { fontSize: size + "px", fontWeight: Math.round(w), lineHeight: l, letterSpacing: t + "em", marginLeft: size > 60 ? "-0.03em" : 0 });
    $("[data-readout]").textContent = `${Math.round(size)} px, weight ${Math.round(w)}, line height ${l.toFixed(2)}, tracking ${t.toFixed(3)} em`;
    choose(steps, steps.find((b) => Math.abs(+b.dataset.size - size) < 0.6));
    shown = size;
  }
  range.addEventListener("input", () => { cancelAnimationFrame(raf); set(+range.value); });
  steps.forEach((b) => b.addEventListener("click", () => {
    const from = shown, to = +b.dataset.size, t0 = performance.now();
    cancelAnimationFrame(raf);
    const step = (t) => {
      const k = still ? 1 : clamp((t - t0) / 280, 0, 1), e = 1 - Math.pow(1 - k, 4);
      set(from + (to - from) * e); range.value = shown;
      if (k < 1) raf = requestAnimationFrame(step); else set(to);
    };
    raf = requestAnimationFrame(step);
  }));
  const fit = () => { range.max = innerWidth < 720 ? 118 : 320; $$("[data-size='202']").forEach((b) => (b.hidden = innerWidth < 720)); set(Math.min(shown, +range.max)); range.value = shown; };
  addEventListener("resize", fit); fit();

  /* grid */
  const grid = $("[data-grid]");
  function guides() {
    const on = document.documentElement.classList.toggle("layout-view");
    grid.setAttribute("aria-pressed", on); grid.textContent = on ? "Hide the grid" : "Show the grid here";
  }
  grid.addEventListener("click", guides);
  addEventListener("keydown", (e) => { if ((e.key === "w" || e.key === "W") && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.matches("input[type=text]")) guides(); });

  /* the stack itself, on a small stage */
  const stage = $("[data-stage]"), poses = $$("[data-pose]");
  let stack = null, pose = "pile";
  const POSE = { pile: [0, 0, 0, 0], open: [0, 1, 0, 0], page: [0, 1, 0, 1], edge: [1, 0, 0, 0], contents: [1, 0, 1, 0] };
  function size() { stack.resize(); stack.pileTop = stack.H * 0.34; stack.headTop = stack.H * 0.08; }
  function take(name) {
    pose = name;
    const [scroll, engaged, index, full] = POSE[name];
    stack.focus = name === "pile" || name === "contents" ? -1 : stack.byId["ro-4"].i;
    stack.to("scroll", scroll, 280, "turn"); stack.to("engaged", engaged, 240); stack.to("index", index, 240); stack.to("full", full, 280, "turn");
  }
  function start() {
    stack = new Stack(stage, window.BOOK, { railWidth: 22, indexWidth: 380, still });
    size(); stack.snap(); stack.load(); take(pose);
  }
  new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { o.disconnect(); start(); } }), { rootMargin: "80% 0px" }).observe(stage);
  poses.forEach((b) => b.addEventListener("click", () => { choose(poses, b); $("[data-pose-text]").textContent = b.dataset.text; pose = b.dataset.pose; if (stack) take(pose); }));
  stage.addEventListener("pointermove", (e) => {
    if (!stack) return;
    const r = stage.getBoundingClientRect(); stack.pointerX = (e.clientX - r.left) / r.width;
    if (pose !== "open" && pose !== "contents") return;
    const top = pose === "open" ? stack.headTop : 0, l = stack.leafAt(clamp((e.clientY - r.top - top) / (stack.H - top), 0, 0.9999));
    if (l.i !== stack.focus) { stack.focus = l.i; stack.wake(); }
  });
  addEventListener("resize", () => { if (stack) { size(); stack.snap(); } });

  /* motion */
  $$(".move").forEach((b) => b.addEventListener("click", () => b.classList.toggle("there")));
  const slow = $("[data-slow]");
  slow.addEventListener("click", () => {
    const on = slow.getAttribute("aria-pressed") !== "true";
    slow.setAttribute("aria-pressed", on); slow.textContent = on ? "Play at true speed" : "Play ten times slower";
    $(".moves").style.setProperty("--slowly", on ? 10 : 1);
  });

  /* principles */
  const laws = $$("[data-law]"), law = $("[data-law-text]");
  const tell = (b) => { choose(laws, b); if (law.textContent !== b.dataset.law) law.textContent = b.dataset.law; };
  laws.forEach((b) => { b.addEventListener("click", () => tell(b)); b.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") tell(b); }); b.addEventListener("focus", () => tell(b)); });
})();
