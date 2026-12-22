/* The stack. One pile of printed leaves drawn on a canvas, in four poses:
     pile   the closed book on the first screen
     rail   the same pile pushed to the right edge while reading
     index  the rail opened as a table of contents
     full   one leaf filling the screen on its way to its page
   Leaves are springs: when one opens the others are squeezed, and they settle a moment after it does. */
(function () {
  "use strict";
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = {
    settle: (t) => 1 - Math.pow(1 - t, 4),
    turn: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
  };

  class Stack {
    constructor(canvas, book, options) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.o = Object.assign({ path: "img/", railWidth: 22, indexWidth: 380, still: false, onFrame: null }, options);
      this.scroll = 0;      // 0 pile, 1 rail
      this.engaged = 0;     // pile opened by the hand
      this.index = 0;       // rail opened as contents
      this.full = 0;        // one leaf fills the screen
      this.wipe = false;    // full leaf leaving towards the rail
      this.focus = -1;
      this.pinch = 0;       // anticipation: the open leaf draws in before it goes
      this.pointerX = 0.6;
      this.pileTop = 0;
      this.headTop = 0;
      this.tweens = {};
      this.build(book);
      this.resize();
      this.snap();
    }

    build(book) {
      let seed = 11;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const leaves = [];
      book.forEach((ch) => {
        const add = (l) => leaves.push(Object.assign({ ch, h: 0, v: 0, y: 0, bow: 0, dl: (rnd() - 0.5) * 0.008, dr: (rnd() - 0.5) * 0.008 }, l));
        const edges = (n) => { for (let i = 0; i < n; i++) add({ type: "edge", b: 0.7 + rnd() * 1.1, bi: 0.35, color: ch.edge[Math.floor(rnd() * ch.edge.length)] }); };
        add({ type: "paper", b: 7, bi: 46, focusable: !ch.pics.length });
        ch.pics.forEach(([id, fy]) => {
          edges(2 + Math.floor(rnd() * 4));
          add({ type: "pic", id, fy, b: 6 + rnd() * 5, bi: 5, focusable: true });
        });
        edges(ch.pics.length ? 5 : 3);
      });
      this.leaves = leaves;
      this.byId = {};
      leaves.forEach((l, i) => { l.i = i; if (l.type === "pic") this.byId[l.id] = l; if (l.type === "paper") this.byId[l.ch.id] = l; });
      // any leaf resolves to the closest one that can open
      const open = leaves.filter((l) => l.focusable);
      leaves.forEach((l) => {
        if (l.focusable) { l.near = l.i; return; }
        const own = open.filter((o) => o.ch === l.ch);
        l.near = own.reduce((a, b) => (Math.abs(b.i - l.i) < Math.abs(a.i - l.i) ? b : a)).i;
      });
    }

    load() {
      this.leaves.forEach((l) => {
        if (l.type !== "pic" || l.img) return;
        const im = new Image();
        im.decoding = "async";
        im.src = this.o.path + l.id + "-leaf.webp";
        im.onload = () => { l.img = im; this.wake(); };
      });
    }
    loaded() { return this.leaves.filter((l) => l.img).length; }

    resize() {
      const r = this.canvas.getBoundingClientRect();
      this.W = r.width; this.H = r.height;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.W * this.dpr);
      this.canvas.height = Math.round(this.H * this.dpr);
      this.narrow = this.W < 720;
      this.wake();
    }

    /* geometry ---------------------------------------------------------- */
    region() {
      const { W, H } = this, s = ease.turn(clamp(this.scroll, 0, 1));
      const rail = this.o.railWidth;
      let r = { x0: 0, x1: W, y0: lerp(this.pileTop, this.headTop, this.engaged), y1: H };
      const mix = (t, k) => ({ x0: lerp(r.x0, t.x0, k), x1: lerp(r.x1, t.x1, k), y0: lerp(r.y0, t.y0, k), y1: lerp(r.y1, t.y1, k) });
      r = mix({ x0: W - rail, x1: W, y0: 0, y1: H }, s);
      if (this.index) r = mix({ x0: W - Math.min(this.o.indexWidth, W * 0.86), x1: W, y0: 0, y1: H }, this.index);
      if (this.full) r = mix({ x0: 0, x1: W, y0: 0, y1: H }, this.full);
      return r;
    }
    gap(r) {
      const H = r.y1 - r.y0;
      const pile = H * (this.narrow ? 0.56 : 0.64);
      let g = lerp(pile, 62, clamp((this.scroll - 0.4) / 0.6, 0, 1));
      g = lerp(g, Math.min(236, H * 0.27), this.index);
      g = lerp(g, H * 0.995, this.full);
      return g * (1 - this.pinch * 0.1);
    }
    weight(l) { return lerp(l.b, l.bi, this.index); }

    /* which leaf lies at u, 0 at the top of the pile and 1 at the bottom */
    leafAt(u) {
      let sum = 0;
      for (const l of this.leaves) sum += this.weight(l);
      let c = 0;
      for (const l of this.leaves) { c += this.weight(l); if (c >= u * sum) return this.leaves[l.near]; }
      return this.leaves[this.leaves[this.leaves.length - 1].near];
    }

    targets(r) {
      const H = r.y1 - r.y0, G = this.focus >= 0 ? this.gap(r) : 0;
      let sum = 0;
      for (const l of this.leaves) sum += this.weight(l);
      const f = this.focus >= 0 ? this.weight(this.leaves[this.focus]) : 0;
      const k = Math.max(0, H - G) / Math.max(1, sum - (G ? f : 0));
      for (const l of this.leaves) l.t = l.i === this.focus ? G : this.weight(l) * k;
    }
    snap() { const r = this.region(); this.targets(r); for (const l of this.leaves) { l.h = l.t; l.v = 0; l.bow = 0; } }

    /* time ---------------------------------------------------------------- */
    to(key, value, ms, kind) {
      return new Promise((done) => {
        if (this.o.still || !ms) { this[key] = value; delete this.tweens[key]; this.wake(); done(); return; }
        this.tweens[key] = { from: this[key], to: value, t0: performance.now(), ms, e: ease[kind || "settle"], done };
        this.wake();
      });
    }
    wake() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame((t) => this.frame(t)); } }

    frame(now) {
      this.raf = 0;
      const dt = clamp((now - this.last) / 1000, 0.001, 0.034);
      this.last = now;
      let busy = false;
      for (const k in this.tweens) {
        const w = this.tweens[k], t = clamp((now - w.t0) / w.ms, 0, 1);
        this[k] = lerp(w.from, w.to, w.e(t));
        if (t >= 1) { this[k] = w.to; delete this.tweens[k]; w.done(); }
        busy = true;
      }
      const r = this.region();
      this.targets(r);
      if (this.o.still) { for (const l of this.leaves) { l.h = l.t; l.v = 0; } }
      else {
        const n = Math.ceil(dt / 0.006), s = dt / n;
        for (const l of this.leaves) {
          // the open leaf leads, the page edges trail behind it
          const k = l.type === "edge" ? 620 : 980, c = l.type === "edge" ? 30 : 47;
          for (let i = 0; i < n; i++) { l.v += (k * (l.t - l.h) - c * l.v) * s; l.h += l.v * s; }
          if (Math.abs(l.v) > 1.5 || Math.abs(l.t - l.h) > 0.15) busy = true; else { l.h = l.t; l.v = 0; }
        }
      }
      this.draw(r, dt);
      if (this.o.onFrame) this.o.onFrame(this, r);
      if (busy) this.raf = requestAnimationFrame((t) => this.frame(t));
      else if (this.unrest) { this.unrest = false; this.raf = requestAnimationFrame((t) => this.frame(t)); }
    }

    /* drawing --------------------------------------------------------------- */
    shape(xl, xr, top, bot, bt, bb, cx) {
      const c = this.ctx;
      c.beginPath();
      c.moveTo(xl, top);
      if (bt) c.quadraticCurveTo(cx, top + bt * 2, xr, top); else c.lineTo(xr, top);
      c.lineTo(xr, bot);
      if (bb) c.quadraticCurveTo(cx, bot + bb * 2, xl, bot); else c.lineTo(xl, bot);
      c.closePath();
    }

    draw(r, dt) {
      const c = this.ctx, d = this.dpr, W = this.W;
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, W, this.H);
      const w = r.x1 - r.x0, H = r.y1 - r.y0, G = Math.max(1, this.gap(r));
      let sum = 0;
      for (const l of this.leaves) sum += Math.max(0, l.h);
      const k = H / Math.max(1, sum);
      const s = ease.turn(clamp(this.scroll, 0, 1));
      const loose = (1 - this.full) * (1 - this.index);
      const splitPile = this.narrow ? 0 : 0.3 * (1 - s) * (1 - this.index) * (1 - this.full);
      const cx = r.x0 + w * clamp(this.pointerX, 0.12, 0.88);
      const px = (v) => Math.round(v * d) / d;

      let y = r.y0;
      for (const l of this.leaves) { // positions first, so neighbours share one curved edge
        const speed = (y - l.y) / dt;
        l.bow = this.o.still ? 0 : lerp(l.bow, clamp(speed * 0.011, -13, 13) * loose * (1 - s * 0.9), 0.35);
        if (Math.abs(l.bow) < 0.25) l.bow = 0; else this.unrest = true;
        l.y = y; l.ph = Math.max(0, l.h) * k; y += l.ph;
      }

      for (let i = 0; i < this.leaves.length; i++) {
        const l = this.leaves[i], next = this.leaves[i + 1];
        const top = px(l.y), bot = px(l.y + l.ph);
        if (bot - top <= 0 && l.ph < 0.05) continue;
        const open = this.focus >= 0 || l.ph > 40 ? clamp((l.ph - 14) / Math.max(20, G - 14), 0, 1) : 0;
        const il = (l.ch.inset[0] + l.dl) * w * loose * (1 - open), ir = (l.ch.inset[1] + l.dr) * w * loose * (1 - s) * (1 - open);
        const jut = open * 9 * s * (1 - this.full) * (1 - this.index);
        const xl = Math.max(0, px(r.x0 + Math.max(il, 0) - jut)), xr = px(r.x1 - Math.max(ir, 0));
        const bt = l.bow, bb = next ? next.bow : 0;

        if (l.type === "edge") { c.fillStyle = l.color; this.shape(xl, xr, top, Math.max(bot, top + 0.5), bt, bb, cx); c.fill(); continue; }

        c.fillStyle = l.ch.paper;
        this.shape(xl, xr, top, bot, bt, bb, cx);
        c.fill();
        if (l.type === "pic") this.picture(l, xl, xr, top, bot, bt, bb, cx, splitPile, G, open, w);
        else if (l.ch.paper === "#ffffff") { c.strokeStyle = "#c9cbd1"; c.lineWidth = 0.5; c.stroke(); }

        if (l.ph > 10 && this.full < 0.9) { // the leaf above throws a little shade
          const depth = Math.min(26, l.ph * 0.4), g = c.createLinearGradient(0, top + Math.min(0, bt), 0, top + depth);
          g.addColorStop(0, "rgba(0,0,0," + 0.3 * (1 - this.full) + ")"); g.addColorStop(1, "rgba(0,0,0,0)");
          c.fillStyle = g; this.shape(xl, xr, top, top + depth, bt, bt, cx); c.fill();
        }
      }
    }

    picture(l, xl, xr, top, bot, bt, bb, cx, split, G, open, w) {
      const c = this.ctx;
      const label = this.narrow ? 74 * open * (1 - this.full) * (1 - this.scroll) * (1 - this.index) : 0;
      const sx = xl + split * w;
      c.save();
      this.shape(sx, xr, top, bot - label, bt, label ? 0 : bb, cx);
      c.clip();
      c.fillStyle = l.tone || "#1a1b1e";
      c.fillRect(sx, top - 30, xr - sx, bot - top + 60);
      if (l.img) {
        let bx = sx, by, bw = xr - sx, bh = Math.max(G, bot - top) - label;
        if (this.wipe) { bx = 0; bw = this.W; bh = this.H; by = 0; }
        else by = (top + bot - label) / 2 - bh / 2;
        const iw = l.img.naturalWidth, ih = l.img.naturalHeight, z = Math.max(bw / iw, bh / ih);
        const dw = iw * z, dh = ih * z;
        const dy = clamp(by + bh / 2 - dh * l.fy, by + bh - dh, by);
        c.drawImage(l.img, bx + (bw - dw) / 2, dy, dw, dh);
      }
      c.restore();
    }
  }

  window.Stack = Stack;
  window.StackMath = { clamp, lerp, ease };
})();
