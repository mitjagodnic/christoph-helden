/* Four small moments, each taken from the printed piece it introduces.
   All of them rest until a hand arrives, and all of them stand still under reduced motion. */
(function () {
  "use strict";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const GLYPHS = {"S":{"w":80.2,"d":"M42.2 90.8Q47.6 90.8 51.3 89.3Q55.1 87.8 57.1 84.8Q59.2 81.7 59.2 77Q59.2 72.9 57.2 70.1Q55.2 67.3 51.7 65.4Q48.2 63.4 43.4 61.9Q38.5 60.4 32.8 58.7Q27.2 57.1 21.8 54.8Q16.5 52.5 12.1 49Q7.8 45.4 5.3 40.2Q2.8 34.9 2.8 27.2Q2.8 18.1 7.3 11.8Q11.8 5.4 19.3 2Q26.9 -1.4 35.9 -1.4Q43.6 -1.4 49.6 0.6Q55.6 2.7 60.1 7.5Q64.6 12.3 67.7 20.6L60.9 19.9L63.6 0H73.4V26.5H62.1Q60.2 20.9 56.7 17Q53.3 13.1 48.7 11.1Q44.1 9.1 38.7 9.1Q33.7 9.1 30.3 10.6Q26.8 12.1 25 14.8Q23.3 17.6 23.3 21.5Q23.3 25.4 25.2 27.9Q27.2 30.5 30.6 32.2Q34.1 33.9 38.7 35.2Q43.2 36.5 48.4 37.9Q54.6 39.5 60.3 41.8Q65.9 44 70.5 47.5Q75 51 77.6 56.3Q80.2 61.5 80.2 69.2Q80.2 79.1 75.7 86.3Q71.2 93.6 63.1 97.5Q55 101.4 44 101.4Q35.6 101.4 28.2 98.9Q20.7 96.3 14.8 90.6Q9 84.9 5.6 75.3L13 76.7L10.4 100H0V68.6H12Q14.5 75.5 19.1 80.5Q23.6 85.5 29.6 88.2Q35.5 90.8 42.2 90.8Z"},"T":{"w":92.2,"d":"M33.8 86.3V10H28.5Q23 10 19.5 10.5Q16.1 10.9 14.5 12.3Q12.8 13.7 12.6 16.3L11.2 31.2H0V0H92.2V31.2H81L79.7 16.3Q79.5 13.7 77.8 12.3Q76.1 10.9 72.7 10.5Q69.3 10 63.8 10H58.5V86.3Q58.5 89.4 61 90.4Q63.6 91.4 67.6 91.4H69.8V100H22.4V91.4H24.6Q28.6 91.4 31.2 90.4Q33.8 89.4 33.8 86.3Z"},"U":{"w":101.3,"d":"M35.3 61.7Q35.3 69.4 36.8 74.6Q38.3 79.8 41.2 83Q44.1 86.2 48.2 87.6Q52.3 89 57.5 89Q62.4 89 66.5 87.5Q70.5 86 73.4 82.8Q76.4 79.5 77.9 74.3Q79.5 69 79.5 61.5V11.7Q79.5 10.9 78.7 10.4Q77.8 9.8 76.5 9.4Q75.1 9 73.4 8.8Q71.8 8.6 70.2 8.6H68.9V0H101.3V8.6H99.8Q97.3 8.6 95.2 9.2Q93.1 9.7 91.9 11Q90.7 12.3 90.7 14.6V61.5Q90.7 72.1 87.8 79.7Q84.9 87.3 79.6 92.1Q74.3 96.9 67.3 99.2Q60.2 101.4 52 101.4Q42.8 101.4 35.2 99.1Q27.6 96.8 22.1 92Q16.5 87.2 13.6 79.6Q10.6 72.1 10.6 61.6V13.7Q10.6 10.6 8 9.6Q5.4 8.6 1.5 8.6H0V0H45.9V8.6H44.6Q43.1 8.6 41.4 8.7Q39.8 8.8 38.4 9Q37 9.2 36.2 9.4Q35.3 9.6 35.3 10.1Z"},"C":{"w":90.9,"d":"M51.9 9.5Q46 9.5 41.2 12.4Q36.4 15.2 33 20.5Q29.5 25.8 27.7 33.3Q25.9 40.7 25.9 50Q25.9 59.6 27.7 67Q29.6 74.5 33.1 79.8Q36.6 85 41.8 87.8Q47 90.5 53.7 90.5Q60.9 90.5 66.4 87Q71.9 83.5 75.6 77.3Q79.4 71 81.1 63.1L90.9 67Q88.7 77.1 83.5 84.9Q78.3 92.7 70.1 97Q61.9 101.4 50.6 101.4Q39.4 101.4 30.2 97.7Q20.9 94 14.2 87.2Q7.4 80.4 3.7 70.9Q0 61.5 0 50Q0 38.5 3.8 29.1Q7.7 19.7 14.4 12.8Q21.2 6 30 2.3Q38.8 -1.4 48.8 -1.4Q58.9 -1.4 65.6 1.9Q72.3 5.2 76.5 10.9Q80.7 16.7 83 24.4L76 23.2L78.6 0H89.3V31.2H77.1Q75 24.7 71.6 19.8Q68.3 14.9 63.5 12.2Q58.6 9.5 51.9 9.5Z"},"K":{"w":103.4,"d":"M0 100V91.4H1.5Q5.5 91.4 8 90.4Q10.6 89.4 10.6 86.3V13.7Q10.6 10.6 8 9.6Q5.5 8.6 1.5 8.6H0V0H47.1V8.6H45.7Q43.9 8.6 42.1 8.7Q40.2 8.8 38.7 9Q37.1 9.2 36.2 9.4Q35.3 9.6 35.3 10.1V89.9Q35.3 90.4 36.1 90.6Q36.9 90.8 38.2 91Q39.5 91.2 41.1 91.3Q42.6 91.4 44.2 91.4H45.4V100ZM56.4 100V91.4H57.6Q59.6 91.4 61.6 91.2Q63.6 91.1 65 90.7Q66.3 90.4 66.3 90L39.3 52.2V48.9L74.1 10Q74.1 9.4 72.5 9.1Q70.9 8.9 68.5 8.8Q66.1 8.6 63.8 8.6H62.4V0H98.3V8.6H95.8Q93.3 8.6 91.5 9Q89.6 9.4 88.1 10.4Q86.5 11.4 84.8 13.4L52.4 49.5L57.7 37.4L92.4 86.7Q93.8 88.5 95 89.6Q96.3 90.6 98 91Q99.7 91.4 102 91.4H103.4V100Z"}};

  /* Phase Null: the brackets hold the empty space before a plan. Move across the page to widen it. */
  function brackets(section) {
    const line = section.querySelector("[data-brackets]");
    if (!line) return;
    section.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const r = section.getBoundingClientRect();
      const x = Math.abs((e.clientX - r.left) / r.width - 0.5) * 2;
      line.style.setProperty("--open", clamp(x * 1.15, 0, 1).toFixed(3));
    });
    section.addEventListener("pointerleave", () => line.style.removeProperty("--open"));
  }

  /* Design in public spaces: the arrow of the cover crosses the question and swaps the two colours. */
  function crossing(section) {
    const over = section.querySelector("[data-crossing]");
    if (!over) return;
    const side = section.querySelector(".side").cloneNode(true); // the text turns colour too, wherever the arrow passes
    side.querySelectorAll("[data-frame]").forEach((n) => n.removeAttribute("data-frame"));
    over.append(side);
    section.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const r = section.getBoundingClientRect();
      over.style.setProperty("--dx", (((e.clientX - r.left) / r.width - 0.5) * 16).toFixed(2) + "%");
      over.style.setProperty("--dy", (((e.clientY - r.top) / r.height - 0.5) * 9).toFixed(2) + "%");
    });
    section.addEventListener("pointerleave", () => { over.style.removeProperty("--dx"); over.style.removeProperty("--dy"); });
  }

  /* Stuck: the embossed cover under a lamp. The pointer is the lamp. */
  function relief(section) {
    const canvas = section.querySelector("[data-relief]");
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: true, preserveDrawingBuffer: true });
    if (!gl) { canvas.hidden = true; return; }
    const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    const fs = `precision highp float;
      uniform sampler2D map; uniform vec2 size; uniform vec2 lamp; uniform vec3 paper; uniform float lift;
      vec2 tap(vec2 q){ vec4 t=texture2D(map,(floor(q)+.5)/size); return vec2((t.r*255.*256.+t.g*255.)/65535.,t.b); }
      float noise(vec2 q){ return fract(sin(dot(floor(q),vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        vec2 q=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
        vec2 a=tap(q); float e=1.;
        vec2 g=vec2(tap(q+vec2(e,0.)).x-tap(q-vec2(e,0.)).x,tap(q+vec2(0.,e)).x-tap(q-vec2(0.,e)).x)*lift*.5;
        vec3 n=normalize(vec3(-g,1.));
        vec3 l=vec3(lamp-q,size.y*.8); vec3 L=normalize(l);
        float lit=dot(n,L)/L.z;
        vec2 dir=normalize(lamp-q+.001); float slope=L.z/max(length(L.xy),.05); float shade=0.;
        for(int i=1;i<14;i++){ float d=float(i)*float(i)*.5+2.; float up=tap(q+dir*d).x*lift-a.x*lift; shade=max(shade,smoothstep(0.,16.,up-d*slope)); }
        float hollow=clamp((a.y-a.x)*.9,0.,1.);
        float v=mix(lit,min(lit,.58),shade*.85)-hollow*.14+(noise(q*.5)-.5)*.014;
        vec3 c=v>1.?mix(paper,vec3(1.),clamp((v-1.)*1.6,0.,1.)):mix(paper*vec3(.68,.695,.755),paper,smoothstep(-.05,1.,clamp(v,0.,1.)));
        gl_FragColor=vec4(c,1.);
      }`;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { canvas.hidden = true; return; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(pr, "p"), 2, gl.FLOAT, false, 0, 0);
    const u = (n) => gl.getUniformLocation(pr, n);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));

    // letters in units of the cover: x, y, cap height, turn, level
    const SET = [["C", 1, 58, 37, 0, 0.5], ["S", 2, 25, 34, -4, 0.66], ["U", 49, 33, 36, -6, 0.6], ["T", 27, 7, 38, 17, 0.84], ["K", 35, 58, 37, 2, 1]];
    let W = 0, H = 0, raf = 0, at = null, to = null, seen = false;

    function blur(src, w, h, r) {
      const tmp = new Float32Array(src.length);
      const pass = (a, b, n, m, sn, sm) => {
        for (let j = 0; j < m; j++) {
          let s = 0; const o = j * sm;
          for (let i = -r; i <= r; i++) s += a[o + clamp(i, 0, n - 1) * sn];
          for (let i = 0; i < n; i++) { b[o + i * sn] = s / (2 * r + 1); s += a[o + Math.min(n - 1, i + r + 1) * sn] - a[o + Math.max(0, i - r) * sn]; }
        }
      };
      for (let k = 0; k < 2; k++) { pass(src, tmp, w, h, 1, w); pass(tmp, src, h, w, w, 1); }
      return src;
    }

    function emboss() {
      const r = canvas.getBoundingClientRect();
      if (!r.width) return;
      const z = Math.min(1.5, devicePixelRatio || 1, 1700 / r.width);
      W = canvas.width = Math.round(r.width * z); H = canvas.height = Math.round(r.height * z);
      const t = document.createElement("canvas"); t.width = W; t.height = H;
      const c = t.getContext("2d", { willReadFrequently: true });
      c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
      const tall = r.width < 720, box = tall ? Math.min(H * 0.98, W * 1.12) : Math.min(H, W * 0.7), x0 = tall ? (W - box * 0.86) / 2 : W * 0.02;
      SET.forEach(([ch, x, y, cap, turn, level]) => {
        c.save();
        c.translate(x0 + (x / 100) * box, (y / 100) * box * 0.98);
        const k = ((cap / 100) * box) / 100;
        c.scale(k, k); c.translate(GLYPHS[ch].w / 2, 50); c.rotate((turn * Math.PI) / 180); c.translate(-GLYPHS[ch].w / 2, -50);
        const g = Math.round(level * 255); c.fillStyle = `rgb(${g},${g},${g})`; c.fill(new Path2D(GLYPHS[ch].d));
        c.restore();
      });
      const px = c.getImageData(0, 0, W, H).data, a = new Float32Array(W * H);
      for (let i = 0; i < a.length; i++) a[i] = px[i * 4] / 255;
      const wide = blur(Float32Array.from(a), W, H, Math.round(box * 0.03)); blur(a, W, H, Math.max(1, Math.round(box * 0.0098)));
      const out = new Uint8Array(W * H * 4);
      for (let i = 0; i < a.length; i++) { const v = Math.round(clamp(a[i], 0, 1) * 65535); out[i * 4] = v >> 8; out[i * 4 + 1] = v & 255; out[i * 4 + 2] = clamp(wide[i], 0, 1) * 255; out[i * 4 + 3] = 255; }
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, out);
      gl.viewport(0, 0, W, H);
      gl.uniform2f(u("size"), W, H); gl.uniform1f(u("lift"), box * 0.031);
      const p = getComputedStyle(section).getPropertyValue("--paper").trim().match(/\w\w/g).map((h) => parseInt(h, 16) / 255);
      gl.uniform3f(u("paper"), p[0], p[1], p[2]);
      if (!at) { at = [0.72, -0.12]; to = at.slice(); }
      draw();
    }
    function draw() {
      raf = 0;
      if (!W) return;
      const k = still ? 1 : 0.2;
      at[0] += (to[0] - at[0]) * k; at[1] += (to[1] - at[1]) * k;
      gl.uniform2f(u("lamp"), at[0] * W, at[1] * H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (Math.abs(to[0] - at[0]) + Math.abs(to[1] - at[1]) > 0.001) ask();
    }
    function ask() { if (!raf) raf = requestAnimationFrame(draw); }
    section.addEventListener("pointermove", (e) => {
      if (!W) return;
      const r = canvas.getBoundingClientRect();
      to = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; ask();
    });
    if (matchMedia("(hover: none)").matches && !still) addEventListener("scroll", () => {
      if (!W || !seen) return;
      const r = canvas.getBoundingClientRect(); // on a phone the page itself passes under the lamp
      to = [0.8 - 0.6 * clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1), -0.1 + 0.5 * clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1)]; ask();
    }, { passive: true });
    new IntersectionObserver((es) => es.forEach((e) => { seen = e.isIntersecting; if (seen && !W) emboss(); }), { rootMargin: "120% 0px" }).observe(canvas);
    // when the page comes into view the lamp swings in once, which also makes sure the relief is on screen
    new IntersectionObserver((es, o) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      if (!W) emboss();
      if (!still && to) { at = [0.2, -0.5]; o.disconnect(); }
      let n = 0; const again = () => { ask(); if (++n < 20) setTimeout(again, 50); }; again();
    }), { threshold: 0.15 }).observe(canvas);
    let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if (W) emboss(); }, 180); });
  }

  /* Plot: a machine that cannot lift its pen. Each letter is one line, and so is the way to the next. */
  const PEN = {
    A: "0,6 2,0 4,6 3.2,3.6 .8,3.6", B: "0,6 0,0 3,0 4,1.5 3,3 0,3 3,3 4,4.5 3,6 0,6", C: "4,1 3,0 1,0 0,1.5 0,4.5 1,6 3,6 4,5",
    D: "0,6 0,0 2.5,0 4,1.5 4,4.5 2.5,6 0,6", E: "4,0 0,0 0,3 3,3 0,3 0,6 4,6", F: "4,0 0,0 0,3 3,3 0,3 0,6",
    G: "4,1 3,0 1,0 0,1.5 0,4.5 1,6 3,6 4,5 4,3.2 2,3.2", H: "0,0 0,6 0,3 4,3 4,0 4,6", I: "0,0 0,6", J: "0,4.5 1,6 2.5,6 3.5,4.5 3.5,0",
    K: "0,0 0,6 0,3.4 4,0 1.4,2.2 4,6", L: "0,0 0,6 4,6", M: "0,6 0,0 2.5,4 5,0 5,6", N: "0,6 0,0 4,6 4,0",
    O: "1,6 0,4.5 0,1.5 1,0 3,0 4,1.5 4,4.5 3,6 1,6", P: "0,6 0,0 3,0 4,1.6 3,3.2 0,3.2", Q: "3,6 1,6 0,4.5 0,1.5 1,0 3,0 4,1.5 4,4.5 3,6 2.4,4.4 4.4,6.6",
    R: "0,6 0,0 3,0 4,1.6 3,3.2 0,3.2 1.6,3.2 4,6", S: "4,1 3,0 1,0 0,1.4 1,2.8 3,3.2 4,4.6 3,6 1,6 0,5", T: "0,0 4,0 2,0 2,6",
    U: "0,0 0,4.5 1,6 3,6 4,4.5 4,0", V: "0,0 2,6 4,0", W: "0,0 1.4,6 2.8,1.5 4.2,6 5.6,0", X: "0,0 4,6 2,3 4,0 0,6", Y: "0,0 2,3 4,0 2,3 2,6", Z: "0,0 4,0 0,6 4,6",
    0: "1,6 0,4.5 0,1.5 1,0 3,0 4,1.5 4,4.5 3,6 1,6 3,0", 1: "0,1.4 1.6,0 1.6,6", 2: "0,1.2 1,0 3,0 4,1.4 0,6 4,6", 3: "0,0 4,0 1.8,2.4 4,4 3,6 1,6 0,5",
    4: "3,6 3,0 0,4 4,4", 5: "4,0 .4,0 0,2.6 3,2.4 4,4.2 3,6 0,6", 6: "3.4,0 0,3.6 1,6 3,6 4,4.4 3,3 .4,3.2", 7: "0,0 4,0 1.2,6",
    8: "2,2.8 .6,1.4 1.2,0 2.8,0 3.4,1.4 2,2.8 0,4.5 1,6 3,6 4,4.5 2,2.8", 9: "4,2.6 1,3 0,1.6 1,0 3,0 4,2 .8,6"
  };
  const clean = (s) => s.replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[øØ]/g, "o").replace(/[đĐ]/g, "d").toUpperCase().replace(/[^A-Z0-9 ]/g, "").replace(/\s+/g, " ").trimStart();

  function letters(word) {
    const pts = []; let x = 0;
    for (const ch of clean(word)) {
      if (ch === " ") { x += 2.4; continue; }
      const p = PEN[ch].split(" ").map((q) => q.split(",").map(Number));
      p.forEach(([a, b]) => pts.push([x + a, b]));
      x += Math.max(...p.map((q) => q[0])) + 1.5;
    }
    return { pts, w: Math.max(1, x - 1.5) };
  }

  function pen(section) {
    const svg = section.querySelector("[data-pen]"), field = section.querySelector("[data-word]");
    if (!svg) return;
    const line = svg.querySelector("polyline"), head = svg.querySelector("g");
    let drawn = 0, total = 0, raf = 0, was = "", ready = false;

    const len = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
    function show(pts, reach) {
      let s = 0; const out = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (s + d >= reach) { const t = d ? (reach - s) / d : 0; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); break; }
        s += d; out.push(b);
      }
      line.setAttribute("points", out.map((p) => p[0].toFixed(3) + "," + p[1].toFixed(3)).join(" "));
      const e = out[out.length - 1]; head.setAttribute("transform", `translate(${e[0].toFixed(3)} ${e[1].toFixed(3)})`);
    }
    function write(word, now) {
      const w = clean(word) || "", L = letters(w);
      if (!L.pts.length) { line.setAttribute("points", ""); drawn = 0; was = ""; head.style.opacity = 0; return; }
      head.style.opacity = "";
      svg.setAttribute("viewBox", `-.3 -.4 ${(Math.max(L.w, 9) + 0.6).toFixed(2)} 7.1`);
      let same = 0; while (same < w.length && same < was.length && w[same] === was[same]) same++;
      const kept = letters(w.slice(0, same)).pts;
      total = len(L.pts); drawn = same ? Math.min(drawn, len(kept)) : 0; was = w;
      if (still || now) { drawn = total; show(L.pts, total); return; }
      const from = drawn, t0 = performance.now(), ms = clamp((total - from) * 26, 180, 1900);
      cancelAnimationFrame(raf);
      const step = (t) => {
        const k = clamp((t - t0) / ms, 0, 1), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        drawn = from + (total - from) * e; show(L.pts, drawn);
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }
    write(field && field.value ? field.value : svg.dataset.pen || "Plot", true);
    if (field) field.addEventListener("input", () => write(field.value || svg.dataset.pen));
    new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting && !ready) { ready = true; o.disconnect(); if (!still) { drawn = 0; was = ""; write(field && field.value ? field.value : svg.dataset.pen); } } }), { threshold: 0.6 }).observe(svg);
  }

  window.Moments = { brackets, crossing, relief, pen, clean };
  document.querySelectorAll("[data-moment]").forEach((s) => window.Moments[s.dataset.moment](s));
})();
