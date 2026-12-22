/* The page around the stack: hand, scroll, contents, keyboard. */
(function () {
  "use strict";
  const { clamp } = window.StackMath;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r) => (r || document).querySelector(s);
  const root = document.documentElement;
  const cover = $(".cover"), pile = $(".pile"), rail = $("#rail"), label = $(".leaf-label");
  const links = [...rail.querySelectorAll("a")];
  const cssPx = (n) => parseFloat(getComputedStyle(root).getPropertyValue(n));

  const stack = new Stack($("#stack"), window.BOOK, { railWidth: cssPx("--rail"), still, onFrame: place });
  const colour = {};
  window.BOOK.forEach((c) => (colour[c.id] = c));
  links.forEach((a) => { a.chapter = a.hash.slice(1); a.style.color = colour[a.chapter].ink; });

  let hand = false, open = false, leaving = false, shown = "", playing = false, nudged = false, stops = [];

  /* measure */
  function measure() {
    stack.o.railWidth = cssPx("--rail");
    stack.resize();
    const y = scrollY;
    stack.pileTop = pile.getBoundingClientRect().top + y;
    stack.headTop = Math.min(stack.pileTop, innerWidth < 720 ? 64 : 78);
    stops = [...document.querySelectorAll("[data-leaf]")].map((el) => ({ el, top: el.getBoundingClientRect().top + y })).sort((a, b) => a.top - b.top);
    onScroll();
  }

  /* reading position */
  function current() {
    const y = scrollY + innerHeight * 0.5;
    let hit = null;
    for (const s of stops) { if (s.top <= y) hit = s; else break; }
    return hit && stack.byId[hit.el.id] ? stack.byId[hit.el.id].i : -1;
  }
  function onScroll() {
    stack.scroll = clamp(scrollY / (innerHeight * 0.72), 0, 1);
    if (stack.scroll > 0.04 && hand) letGo();
    rail.toggleAttribute("data-off", stack.scroll < 0.5 && !touch());
    if (!open && !hand && !leaving && !playing) stack.focus = stack.scroll > 0.55 ? current() : -1;
    if (open && !lens) stack.focus = -1;
    stack.wake();
    nudge();
  }
  /* the first time the pile has moved to the edge it opens a crack, so the hand knows it can */
  async function nudge() {
    if (still || nudged || open || leaving || stack.scroll < 1) return;
    nudged = true;
    await stack.to("index", 0.09, 220);
    if (!open) stack.to("index", 0, 280);
  }
  const touch = () => matchMedia("(hover: none)").matches;

  /* every frame the labels follow their leaves */
  function place(st, r) {
    const f = st.focus >= 0 ? st.leaves[st.focus] : null;
    const show = f && st.scroll < 0.05 && !open && st.full < 0.2;
    if (show) {
      if (shown !== f.ch.id) {
        shown = f.ch.id;
        label.children[0].textContent = f.ch.title;
        label.children[1].textContent = f.ch.fact;
        label.style.color = f.ch.ink;
      }
      const top = f.y, h = f.ph;
      if (st.narrow) { label.style.height = "74px"; label.style.paddingBottom = "20px"; label.style.transform = `translateY(${(top + h - 74).toFixed(1)}px)`; }
      else { label.style.height = Math.max(0, h - 44) + "px"; label.style.paddingBottom = "0"; label.style.transform = `translateY(${(top + 22).toFixed(1)}px)`; }
      label.style.opacity = clamp((h / Math.max(1, st.gap(r)) - 0.55) / 0.35, 0, 1).toFixed(2);
    } else label.style.opacity = 0;
    if (open || st.index > 0) for (const a of links) {
      const l = st.byId[a.chapter];
      a.style.transform = `translateY(${l.y.toFixed(1)}px)`;
      a.style.height = Math.max(30, l.ph) + "px";
    }
  }

  /* land on a leaf: a picture that shares its page lands with the whole page in view */
  function land(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const page = el.closest(".spread");
    const to = page && page.offsetHeight < innerHeight * 1.25 ? page : el;
    scrollTo({ top: Math.round(to.getBoundingClientRect().top + scrollY), behavior: "instant" });
  }
  function go(id) { if (location.hash !== "#" + id) history.pushState(null, "", "#" + id); land(id); onScroll(); }
  addEventListener("popstate", () => { if (location.hash) land(location.hash.slice(1)); });

  /* the hand on the pile */
  function reach(y) {
    const u = clamp((y - stack.pileTop) / Math.max(1, innerHeight - stack.pileTop), 0, 0.9999);
    const l = stack.leafAt(u);
    if (l.i !== stack.focus) { stack.focus = l.i; stack.wake(); }
  }
  function take() { hand = true; cover.setAttribute("data-hand", ""); stack.to("engaged", 1, 240); }
  function letGo() { hand = false; cover.removeAttribute("data-hand"); stack.focus = -1; stack.to("engaged", 0, 260); }

  cover.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" || playing || leaving || scrollY > 8 || open) return;
    stack.pointerX = e.clientX / innerWidth;
    if (!hand && e.clientY >= stack.pileTop) take();
    else if (hand && e.clientY < stack.headTop) letGo();
    if (hand) reach(e.clientY);
  });
  cover.addEventListener("pointerleave", (e) => { if (hand && e.pointerType !== "touch" && !leaving) letGo(); });
  cover.addEventListener("click", (e) => {
    if (e.target.closest("a") || leaving || playing || scrollY > 8) return;
    const inPile = e.clientY >= (hand ? stack.headTop : stack.pileTop);
    if (!inPile) { if (hand) letGo(); return; }
    const f = stack.focus >= 0 ? stack.leaves[stack.focus] : null;
    const onOpen = f && e.clientY >= f.y && e.clientY <= f.y + f.ph;
    if (hand && onOpen) turnTo(f);
    else { // a finger opens the leaf first, a second tap goes there
      const l = stack.leaves.reduce((a, b) => (e.clientY >= b.y ? b : a));
      if (!hand) take();
      stack.focus = l.near; stack.wake();
    }
  });

  /* draw in, open to the full page, then slide away to the edge */
  async function turnTo(leaf) {
    const id = leaf.type === "pic" ? leaf.id : leaf.ch.id;
    if (still) { hand = false; stack.engaged = 0; go(id); return; }
    leaving = true;
    await stack.to("pinch", 1, 90);
    stack.to("pinch", 0, 120);
    await stack.to("full", 1, 280, "turn");
    stack.wipe = true; stack.engaged = 0; hand = false; cover.removeAttribute("data-hand");
    go(id);
    stack.scroll = 1;
    await stack.to("full", 0, 280, "turn");
    stack.wipe = false; leaving = false; onScroll();
  }

  /* the rail as contents */
  let lens = false, timer = 0;
  function openRail() {
    clearTimeout(timer);
    if (open || leaving) return;
    open = true; rail.classList.add("open"); lens = false; stack.focus = -1;
    stack.to("index", 1, 240);
  }
  function closeRail() {
    clearTimeout(timer);
    if (!open) return;
    open = false; lens = false; rail.classList.remove("open"); onScroll();
    stack.to("index", 0, 200);
  }
  function thumb(y) {
    const l = stack.leafAt(clamp(y / innerHeight, 0, 0.9999));
    lens = l.type === "pic";
    const to = lens ? l.i : -1;
    if (to !== stack.focus) { stack.focus = to; stack.wake(); }
  }
  rail.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch" && stack.scroll > 0.5) { clearTimeout(timer); timer = setTimeout(openRail, 40); } });
  rail.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") { clearTimeout(timer); timer = setTimeout(closeRail, 120); } });
  rail.addEventListener("pointermove", (e) => { if (open && e.pointerType !== "touch") thumb(e.clientY); });
  rail.addEventListener("click", (e) => {
    if (justOpened) { justOpened = false; e.preventDefault(); return; }
    if (e.target.closest("a")) { setTimeout(closeRail, 0); return; }
    if (open && stack.focus >= 0) { go(stack.leaves[stack.focus].id); closeRail(); }
  });

  /* a thumb on the rail: press to open, slide to look, let go to land */
  let justOpened = false, slid = false, startY = 0;
  rail.style.touchAction = "none";
  rail.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch") return;
    slid = false; startY = e.clientY; justOpened = !open;
    openRail();
  });
  rail.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "touch" || !open) return;
    if (Math.abs(e.clientY - startY) > 8) slid = true;
    if (slid) thumb(e.clientY);
  });
  rail.addEventListener("pointerup", (e) => {
    if (e.pointerType !== "touch" || !slid) return;
    const f = stack.focus;
    if (f >= 0) { go(stack.leaves[f].id); closeRail(); }
    justOpened = false;
  });
  document.addEventListener("pointerdown", (e) => { if (open && !e.target.closest("#rail")) closeRail(); });

  /* keyboard */
  rail.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) openRail(); });
  rail.addEventListener("focusout", (e) => { if (!rail.contains(e.relatedTarget)) closeRail(); });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (hand) letGo(); closeRail(); if (document.activeElement) document.activeElement.blur(); }
    if ((e.key === "w" || e.key === "W") && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.matches("input, textarea")) root.classList.toggle("layout-view");
  });

  /* once per visit a thumb runs down the pages, so the pile explains itself */
  async function flick() {
    if (still || scrollY > 8 || location.hash) return;
    try { if (sessionStorage.flicked) return; sessionStorage.flicked = 1; } catch (_) {}
    playing = true;
    const t0 = performance.now(), pics = stack.leaves.filter((l) => l.type === "pic");
    await new Promise((r) => { const w = () => (stack.loaded() >= pics.length * 0.8 || performance.now() - t0 > 2200 ? r() : setTimeout(w, 60)); w(); });
    if (scrollY > 8) { playing = false; return; }
    stack.to("engaged", 1, 420, "turn");
    const T = 1500, t1 = performance.now();
    await new Promise((r) => {
      const step = (t) => {
        const k = clamp((t - t1) / T, 0, 1), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        if (scrollY > 8) return r();
        stack.focus = pics[Math.round((1 - e) * (pics.length - 1))].i; stack.wake();
        if (k < 1) requestAnimationFrame(step); else r();
      };
      requestAnimationFrame(step);
    });
    stack.focus = -1; playing = false;
    await stack.to("engaged", 0, 280);
    onScroll();
  }

  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", measure);
  addEventListener("load", () => { measure(); if (location.hash) land(location.hash.slice(1)); });
  new ResizeObserver(() => { clearTimeout(measure.t); measure.t = setTimeout(measure, 120); }).observe(document.body);
  /* the small leaf is already here for the stack, so it holds the place while the large picture loads and decodes */
  document.querySelectorAll("figure[data-leaf] img").forEach((im) => {
    im.style.background = `url(img/${im.closest("figure").id}-leaf.webp) ${getComputedStyle(im).objectPosition} / cover no-repeat`;
  });
  measure(); stack.snap(); stack.load();
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => { measure(); stack.snap(); flick(); });
  window.site = { stack };
})();
