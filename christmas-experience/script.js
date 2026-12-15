/* ==========================================================================
   Merry Christmas 2026 — ASCII experience
   Vanilla JS: ASCII art generators, scene director, canvas sky, music.
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------
     Utilities
     ------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionQuery.matches;

  // Small deterministic PRNG so the drawings look identical on every visit.
  function mulberry32(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------------------------------------------
     ASCII art — each drawing is a grid of cells { ch, c (classes), o (order), s (style) }
     "o" decides the order in which the characters are "typed".
     ------------------------------------------------------------------ */

  function buildTree() {
    const R = mulberry32(2026);
    const W = 43;
    const C = 21; // centre column
    const rows = [];
    const newRow = () => { const r = new Array(W).fill(null); rows.push(r); return r; };
    const put = (row, x, ch, c, o) => {
      const i = x + C;
      if (i < 0 || i >= W) return;
      row[i] = { ch, c, o: o !== undefined ? o : rows.length * 100 + i };
    };

    // Star (drawn last, as the finishing touch)
    const star = [
      [[-1, '\\'], [0, '|'], [1, '/']],
      [[-2, '-'], [-1, '-'], [0, '*'], [1, '-'], [2, '-']],
      [[-1, '/'], [0, '|'], [1, '\\']],
    ];
    let k = 0;
    for (const line of star) {
      const r = newRow();
      for (const [x, ch] of line) put(r, x, ch, ch === '*' ? 'star core' : 'star', 1e6 + k++);
    }

    // Three layered tiers: [start half-width, end half-width, rows]
    const tiers = [[1, 7, 7], [3, 12, 8], [5, 17, 9]];
    const needles = ['*', '^', "'", '.', '*', '+', ':', '^', '*'];
    const lightColors = ['red', 'gold', 'white', 'red', 'gold'];
    let y = 0;
    for (const [a, b, n] of tiers) {
      for (let j = 0; j < n; j++, y++) {
        const hw = Math.round(a + ((b - a) * j) / (n - 1));
        const r = newRow();
        for (let x = -hw; x <= hw; x++) {
          if (x === -hw) { put(r, x, '/', 'g2'); continue; }
          if (x === hw) { put(r, x, '\\', 'g2'); continue; }
          if (j === n - 1 && (x + y) % 2 === 0) { put(r, x, '~', 'g1'); continue; }
          const garland = (((x - y * 1.7) % 13) + 13) % 13;
          if (garland < 1 && Math.abs(x) < hw - 1) { put(r, x, '~', 'tinsel'); continue; }
          if (j > 0 && R() < 0.13) {
            const cell = { ch: R() < 0.5 ? 'o' : '@', c: 'light ' + lightColors[(R() * 5) | 0], o: rows.length * 100 + x + C };
            cell.s = `--d:-${(R() * 3).toFixed(2)}s;--t:${(1.8 + R() * 2.6).toFixed(2)}s`;
            r[x + C] = cell;
            continue;
          }
          put(r, x, needles[(R() * needles.length) | 0], 'g' + (1 + ((R() * 3) | 0)));
        }
      }
    }

    // Trunk + presents
    const gifts = [
      { x: -14, art: [' __\\ /__ ', '|___|___|', '|   |   |', '|___|___|'], box: 'box-red', rib: 'rib-gold', ribCols: [4] },
      { x: 5, art: [' _\\ /_ ', '|__|__|', '|__|__|'], box: 'box-gold', rib: 'rib-red', ribCols: [3] },
      { x: 13, art: [' _\\/_ ', '|_||_|'], box: 'box-white', rib: 'rib-red', ribCols: [2, 3] },
    ];
    const BASE = 4;
    for (let i = 0; i < BASE; i++) {
      const r = newRow();
      for (let x = -2; x <= 2; x++) put(r, x, i === BASE - 1 ? '=' : '|', 'trunk');
      for (const g of gifts) {
        const line = g.art[i - (BASE - g.art.length)];
        if (!line) continue;
        const top = i === BASE - g.art.length;
        [...line].forEach((ch, kk) => {
          if (ch === ' ') return;
          put(r, g.x + kk, ch, top || g.ribCols.includes(kk) ? g.rib : g.box);
        });
      }
    }

    // A thin line of snow on the ground
    const ground = newRow();
    for (let x = -20; x <= 20; x++) {
      if (R() < 0.45) continue;
      put(ground, x, "._.-~'`,."[(R() * 9) | 0], 'snow');
    }

    return { rows, cols: W };
  }

  function buildRose() {
    const W = 41;
    const H = 35;
    const rows = Array.from({ length: H }, () => new Array(W).fill(null));
    const set = (x, y, ch, c, o) => {
      if (y >= 0 && y < H && x >= 0 && x < W) rows[y][x] = { ch, c, o };
    };
    const cx = 20, cy = 6, rx = 14;
    const RAMP = '.:-=+*%#@';
    const shade = (b) => (b > 0.84 ? 'r4' : b > 0.64 ? 'r3' : b > 0.42 ? 'r2' : 'r1');
    const TAU = Math.PI * 2;

    // Bloom head — a spiral of petals seen from three-quarters above
    for (let y = 0; y < 14; y++) {
      for (let x = 0; x < W; x++) {
        const X = (x - cx) / rx, Y = (y - cy) / 5.6;
        const r = Math.hypot(X, Y), th = Math.atan2(Y, X);
        if (r >= 1 + 0.1 * Math.cos(5 * th + 1.1)) continue;
        const o = 400 + r * 110 + ((th + Math.PI) / TAU) * 12;
        const s = (((r * 3.2 - th / TAU) % 1) + 1) % 1;
        if (s < 0.14) { set(x, y, r < 0.3 ? '@' : X < 0 ? '(' : ')', 'r0', o); continue; }
        const b = clamp(1 - ((s - 0.14) / 0.86) * 0.8 - r * 0.12 + (Y < 0 ? 0.06 : -0.04), 0, 1);
        set(x, y, RAMP[Math.round(b * (RAMP.length - 1))], shade(b), o);
      }
    }

    // Cup — the outer petals wrapping around the bloom
    const depth = 8;
    let bottom = cy;
    for (let y = cy; y <= cy + depth + 3; y++) {
      const t = clamp((y - cy - 1) / (depth + 2), 0, 1);
      const hw = Math.round((rx + 0.4) * Math.sqrt(1 - t * t));
      if (hw < 2) break;
      bottom = y;
      for (let x = cx - hw; x <= cx + hw; x++) {
        const dx = x - cx, q = dx / rx;
        const lip = cy + 0.8 + 2.4 * (1 - q * q);
        const ly = Math.round(lip);
        if (y < ly) continue;
        const o = 470 + (y - cy) * 7 + Math.abs(dx) * 0.8;
        if (y === ly) {
          const ch = Math.abs(dx) >= hw ? (dx < 0 ? '(' : ')') : Math.abs(dx) >= hw - 1 ? (dx < 0 ? '/' : '\\') : '~';
          set(x, y, ch, 'r4', o);
          continue;
        }
        if (x === cx - hw) { set(x, y, '(', 'r2', o); continue; }
        if (x === cx + hw) { set(x, y, ')', 'r2', o); continue; }
        const s = ((((y - lip) / 2.7) % 1) + 1) % 1;
        if (s > 0.8) { set(x, y, q < -0.55 ? '\\' : q > 0.55 ? '/' : '_', 'r0', o); continue; }
        const b = clamp(1 - s * 0.9 - Math.abs(q) * 0.28, 0, 1);
        set(x, y, RAMP[Math.round(b * (RAMP.length - 1))], shade(b), o);
      }
    }

    // Sepals
    const sepals = "'-.\\_|_/.-'";
    for (let i = 0; i < sepals.length; i++) set(cx - 5 + i, bottom + 1, sepals[i], 'g2', 300 + Math.abs(i - 5) * 2);

    // Stem, growing from the bottom up
    const stemTop = bottom + 2;
    const stemX = [];
    let px = cx;
    for (let y = stemTop; y < H; y++) {
      const sx = cx + Math.round(1.3 * Math.sin((y - stemTop) * 0.32));
      set(sx, y, sx > px ? '\\' : sx < px ? '/' : '|', 'g1', (H - y) * 4);
      stemX[y] = sx;
      px = sx;
    }
    for (const [ty, d] of [[stemTop + 3, -1], [stemTop + 15, -1]]) {
      if (ty < H) set(stemX[ty] + d, ty, d < 0 ? '<' : '>', 'g0', (H - ty) * 4 + 1);
    }

    // Leaves
    function leaf(y0, dir, len, wid, ang) {
      const sx = stemX[y0];
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const base = (H - y0) * 4;
      for (let y = y0 - 10; y <= y0 + 3; y++) {
        for (let kk = 1; kk <= len + 3; kk++) {
          const x = sx + kk * dir;
          const dx = kk, dy = (y - y0) * 2;
          const u = dx * ca + dy * sa, w = -dx * sa + dy * ca;
          if (u < 0.5 || u > len) continue;
          const tt = u / len;
          const half = wid * Math.pow(Math.sin(Math.PI * Math.min(1, tt * 1.08)), 0.8);
          const ww = w + (0.18 * u * u) / len;
          if (Math.abs(ww) > half + 0.35) continue;
          let ch, c;
          if (tt > 0.93) { ch = dir > 0 ? '>' : '<'; c = 'g3'; }
          else if (Math.abs(ww) < 0.7) { ch = '-'; c = 'g1'; }
          else if (Math.abs(ww) > half - 0.8) { ch = ww < 0 ? '.' : "'"; c = 'g3'; }
          else { ch = ww < 0 ? '%' : '#'; c = ww < 0 ? 'g3' : 'g2'; }
          set(x, y, ch, c, base + kk * 3 + Math.abs(ww) * 0.5);
        }
      }
    }
    leaf(stemTop + 7, 1, 15, 3.6, -0.32);
    leaf(stemTop + 12, -1, 14, 3.4, -0.28);

    return { rows, cols: W };
  }

  /* Turn a grid into spans inside a <pre>. Returns the spans in drawing order. */
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
  function renderArt(pre, art) {
    const orders = [];
    let html = '';
    for (const row of art.rows) {
      for (const cell of row) {
        if (!cell) { html += ' '; continue; }
        orders.push(cell.o);
        html += `<span class="c ${cell.c}"${cell.s ? ` style="${cell.s}"` : ''}>${ESC[cell.ch] || cell.ch}</span>`;
      }
      html += '\n';
    }
    pre.innerHTML = html;
    const spans = Array.from(pre.querySelectorAll('.c'));
    const idx = spans.map((_, i) => i).sort((a, b) => orders[a] - orders[b]);
    return idx.map((i) => spans[i]);
  }

  /* ------------------------------------------------------------------
     Art sizing — keep proportions and never crop, on any screen
     ------------------------------------------------------------------ */
  const LINE_H = 1.08;
  const MAX_FS = 19;
  let charW = 0.6;

  function measureCharWidth() {
    const probe = document.createElement('span');
    probe.className = 'art';
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;font-size:100px;line-height:1';
    probe.textContent = 'M'.repeat(50);
    document.body.appendChild(probe);
    const w = probe.getBoundingClientRect().width / 5000;
    probe.remove();
    if (w > 0.3 && w < 1) charW = w;
  }

  function fitArt(scene) {
    const box = scene.pre.parentElement;
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    const cols = scene.art.cols, rows = scene.art.rows.length;
    const fs = clamp(Math.floor(Math.min(w / (cols * charW), h / (rows * LINE_H)) * 20) / 20, 4, MAX_FS);
    scene.pre.style.fontSize = fs + 'px';

    // While drawing, the art may use the whole scene (the message is still hidden):
    // compute how much larger it can be and how far to shift it to stay centred.
    const el = scene.el;
    const cs = getComputedStyle(el);
    const column = cs.flexDirection === 'column';
    const padT = parseFloat(cs.paddingTop), padB = parseFloat(cs.paddingBottom);
    const innerH = el.clientHeight - padT - padB;
    let s = 1, dy = 0;
    if (column && innerH > h) {
      const full = Math.min(w / (cols * charW), innerH / (rows * LINE_H), MAX_FS * 1.35);
      s = clamp(full / fs, 1, 1.6);
      dy = padT + innerH / 2 - (box.offsetTop + h / 2);
    }
    scene.pre.style.setProperty('--s', s.toFixed(3));
    scene.pre.style.setProperty('--dy', dy.toFixed(1) + 'px');
  }

  /* ------------------------------------------------------------------
     Canvas sky: stars, depth, motes, snow, sparkles, pointer trail
     ------------------------------------------------------------------ */
  const FX = (() => {
    const cv = $('#sky');
    const ctx = cv.getContext('2d');
    const stage = $('#stage');
    const RGB = {
      white: '255,247,232', blue: '196,212,255', gold: '255,212,128',
      pink: '255,160,186', rose: '255,96,124', snow: '235,242,255',
    };
    const THEME = {
      tree: { trail: ['gold', 'white', 'gold'], sparkle: ['gold', 'gold', 'white'], motes: ['gold', 'white'], snow: 1 },
      rose: { trail: ['pink', 'rose', 'white'], sparkle: ['pink', 'white', 'rose'], motes: ['pink', 'white'], snow: 0.28 },
      intro: { trail: ['gold', 'white'], sparkle: ['gold'], motes: ['gold', 'white'], snow: 0.6 },
    };

    // Pre-rendered glow sprites (cheap to stamp many times)
    const sprite = {};
    for (const key in RGB) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d');
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, `rgba(${RGB[key]},1)`);
      gr.addColorStop(0.16, `rgba(${RGB[key]},0.6)`);
      gr.addColorStop(0.45, `rgba(${RGB[key]},0.14)`);
      gr.addColorStop(1, `rgba(${RGB[key]},0)`);
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
      sprite[key] = c;
    }

    let W = 0, H = 0, DPR = 1;
    let stars = [], motes = [], flakes = [], parts = [], meteors = [];
    let theme = THEME.intro, snowLevel = 0.6;
    let emitter = null, emitAcc = 0, meteorIn = rand(5, 9);
    let raf = 0, last = 0, time = 0;
    const ptr = { x: 0, y: 0, lx: null, ly: null, inside: false };
    const par = { x: 0, y: 0, tx: 0, ty: 0, sx: 0, sy: 0 };

    const small = () => Math.min(W, H) < 600;

    function makeStar() {
      const roll = Math.random();
      const layer = roll < 0.62 ? 0 : roll < 0.92 ? 1 : 2;
      const z = [rand(0.1, 0.35), rand(0.4, 0.7), rand(0.75, 1)][layer];
      const r = [rand(0.5, 0.9), rand(0.9, 1.35), rand(1.35, 2.1)][layer];
      const cr = Math.random();
      return {
        x: Math.random(), y: Math.random(), z, r,
        a: [rand(0.25, 0.55), rand(0.45, 0.8), rand(0.7, 1)][layer],
        sp: rand(0.4, 2.6), ph: rand(0, 6.28),
        col: cr < 0.84 ? 'white' : cr < 0.95 ? 'blue' : 'gold',
        flare: 0, big: layer === 2,
      };
    }

    function makeMote(spawnAnywhere) {
      return {
        x: rand(0, W), y: spawnAnywhere ? rand(0, H) : H + 20,
        bvx: rand(-4, 4), bvy: rand(-14, -5), vx: 0, vy: -8,
        r: rand(1, 2.6), a: rand(0.18, 0.5), ph: rand(0, 6.28),
        col: pick(theme.motes),
      };
    }

    function makeFlake(spawnAnywhere) {
      const near = Math.random() < 0.16;
      return {
        x: rand(0, W), y: spawnAnywhere ? rand(0, H) : rand(-40, -5),
        r: near ? rand(2.2, 3.6) : rand(0.6, 1.8),
        vy: near ? rand(38, 60) : rand(14, 34),
        sw: rand(6, 20), ph: rand(0, 6.28), near,
        a: near ? rand(0.22, 0.4) : rand(0.35, 0.8),
      };
    }

    function syncCounts() {
      const area = W * H;
      const nStars = Math.round(clamp(area / 3300, 110, 380));
      const nMotes = small() ? 12 : 24;
      const nFlakes = small() ? 34 : Math.round(clamp(area / 18000, 50, 85));
      while (stars.length < nStars) stars.push(makeStar());
      stars.length = nStars;
      while (motes.length < nMotes) motes.push(makeMote(true));
      motes.length = nMotes;
      while (flakes.length < nFlakes) flakes.push(makeFlake(true));
      flakes.length = nFlakes;
    }

    function resize() {
      DPR = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = Math.round(W * DPR);
      cv.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      syncCounts();
      if (reducedMotion) drawStatic();
    }

    /* ---- drawing helpers ---- */
    function stamp(key, x, y, size, alpha) {
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite[key], x - size / 2, y - size / 2, size, size);
    }

    function cross(rgb, x, y, len, alpha) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = `rgb(${rgb})`;
      ctx.fillRect(x - len, y - 0.5, len * 2, 1);
      ctx.fillRect(x - 0.5, y - len, 1, len * 2);
    }

    function drawStars(animated) {
      for (const s of stars) {
        const x = s.x * W + par.x * s.z * 16;
        const y = s.y * H + par.y * s.z * 11;
        let a = animated ? s.a * (0.62 + 0.38 * Math.sin(time * s.sp + s.ph)) : s.a * 0.85;
        a = Math.min(1, a + s.flare);
        if (s.r > 1.2 || s.flare > 0.05) {
          stamp(s.col, x, y, s.r * 7 + s.flare * 22, a * 0.85);
          if (s.big || s.flare > 0.2) cross(RGB[s.col], x, y, s.r * 2.6 + s.flare * 9, a * 0.35);
        }
        ctx.globalAlpha = a;
        ctx.fillStyle = `rgb(${RGB[s.col]})`;
        ctx.fillRect(x - s.r / 2, y - s.r / 2, s.r, s.r);
      }
    }

    function drawStatic() {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      drawStars(false);
      ctx.globalAlpha = 1;
    }

    /* ---- particle spawners ---- */
    function spawn(p) {
      parts.push(p);
      if (parts.length > 260) parts.splice(0, parts.length - 260);
    }

    function burst(x, y, n, colors) {
      if (reducedMotion) return;
      for (let i = 0; i < n; i++) {
        const ang = rand(0, Math.PI * 2), sp = rand(30, 170);
        spawn({
          x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 20,
          life: 0, max: rand(1, 2.1), size: rand(1.4, 3.4),
          col: pick(colors), glint: Math.random() < 0.45, drag: 1.6, g: 18,
        });
      }
    }

    function onPointer(e) {
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.inside = true;
      par.tx = (ptr.x / W - 0.5) * 2;
      par.ty = (ptr.y / H - 0.5) * 2;
      if (reducedMotion) return;
      if (ptr.lx === null) { ptr.lx = ptr.x; ptr.ly = ptr.y; return; }
      const dx = ptr.x - ptr.lx, dy = ptr.y - ptr.ly;
      const dist = Math.hypot(dx, dy);
      if (dist < 9) return;
      const n = Math.min(3, Math.floor(dist / 9));
      for (let i = 0; i < n; i++) {
        const t = i / n;
        spawn({
          x: ptr.lx + dx * t + rand(-3, 3), y: ptr.ly + dy * t + rand(-3, 3),
          vx: dx * 0.6 + rand(-14, 14), vy: dy * 0.6 + rand(-18, 6),
          life: 0, max: rand(0.7, 1.4), size: rand(1.2, 3),
          col: pick(theme.trail), glint: Math.random() < 0.22, drag: 2.6, g: -6,
        });
      }
      ptr.lx = ptr.x;
      ptr.ly = ptr.y;
    }

    /* ---- main loop ---- */
    function frame(now) {
      raf = 0;
      if (reducedMotion) { drawStatic(); return; }
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      time += dt;

      par.x += (par.tx - par.x) * Math.min(1, dt * 2.2);
      par.y += (par.ty - par.y) * Math.min(1, dt * 2.2);
      snowLevel += (theme.snow - snowLevel) * Math.min(1, dt * 0.8);

      // gentle depth on the scenes
      const sx = -par.x * 5, sy = -par.y * 3.5;
      if (Math.abs(sx - par.sx) > 0.04 || Math.abs(sy - par.sy) > 0.04) {
        par.sx = sx; par.sy = sy;
        stage.style.transform = `translate3d(${sx.toFixed(2)}px,${sy.toFixed(2)}px,0)`;
      }

      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, W, H);

      // random star flares
      if (Math.random() < dt * 0.9) pick(stars).flare = rand(0.5, 1);
      for (const s of stars) if (s.flare > 0) s.flare = Math.max(0, s.flare - dt * 0.7);
      drawStars(true);

      // shooting stars
      meteorIn -= dt;
      if (meteorIn <= 0) {
        meteorIn = rand(8, 17);
        const ang = rand(0.35, 0.6);
        meteors.push({ x: rand(W * 0.05, W * 0.7), y: rand(0, H * 0.35), vx: Math.cos(ang) * 620, vy: Math.sin(ang) * 620, life: 0, max: rand(0.7, 1.1) });
      }
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.life += dt;
        m.x += m.vx * dt; m.y += m.vy * dt;
        const k = m.life / m.max;
        if (k >= 1) { meteors.splice(i, 1); continue; }
        const a = Math.sin(Math.PI * k) * 0.8;
        const tx = m.x - m.vx * 0.16, ty = m.y - m.vy * 0.16;
        const gr = ctx.createLinearGradient(m.x, m.y, tx, ty);
        gr.addColorStop(0, `rgba(255,250,235,${a})`);
        gr.addColorStop(1, 'rgba(255,250,235,0)');
        ctx.globalAlpha = 1;
        ctx.strokeStyle = gr;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
      }

      // snow — small flakes in one path, near flakes as soft bokeh
      ctx.globalAlpha = 0.75 * snowLevel;
      ctx.fillStyle = `rgb(${RGB.snow})`;
      ctx.beginPath();
      for (const f of flakes) {
        f.y += f.vy * dt;
        f.x += Math.sin(time * 0.7 + f.ph) * f.sw * dt + par.x * 4 * dt;
        if (f.y > H + 10) Object.assign(f, makeFlake(false));
        if (f.x < -10) f.x = W + 8; else if (f.x > W + 10) f.x = -8;
        if (!f.near) { ctx.moveTo(f.x + f.r, f.y); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); }
      }
      ctx.fill();
      for (const f of flakes) if (f.near) stamp('snow', f.x, f.y, f.r * 6, f.a * snowLevel);

      ctx.globalCompositeOperation = 'lighter';

      // floating motes that drift away from the pointer
      for (const m of motes) {
        if (ptr.inside) {
          const dx = m.x - ptr.x, dy = m.y - ptr.y;
          const d = Math.hypot(dx, dy);
          if (d < 150 && d > 0.1) {
            const f = (1 - d / 150) * 140 * dt;
            m.vx += (dx / d) * f; m.vy += (dy / d) * f;
          }
        }
        m.vx += (m.bvx - m.vx) * Math.min(1, dt * 0.9);
        m.vy += (m.bvy - m.vy) * Math.min(1, dt * 0.9);
        m.x += (m.vx + Math.sin(time * 0.5 + m.ph) * 6) * dt;
        m.y += m.vy * dt;
        if (m.y < -20 || m.x < -40 || m.x > W + 40) Object.assign(m, makeMote(false));
        stamp(m.col, m.x, m.y, m.r * 11, m.a * (0.65 + 0.35 * Math.sin(time * 1.3 + m.ph)));
      }

      // sparkles around the finished drawing
      if (emitter) {
        emitAcc += dt * (small() ? 4 : 6.5);
        if (emitAcc >= 1) {
          const rect = emitter.getBoundingClientRect();
          while (emitAcc >= 1) {
            emitAcc -= 1;
            spawn({
              x: rect.left + rand(-0.06, 1.06) * rect.width,
              y: rect.top + rand(-0.04, 1) * rect.height,
              vx: rand(-4, 4), vy: rand(-10, -2),
              life: 0, max: rand(1.1, 2.2), size: rand(1.2, 2.8),
              col: pick(theme.sparkle), glint: true, drag: 0.3, g: 0, twinkle: true,
            });
          }
        }
      }

      // all short-lived particles (trail, sparkles, bursts)
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life += dt;
        if (p.life >= p.max) { parts.splice(i, 1); continue; }
        const k = p.life / p.max;
        p.vx -= p.vx * p.drag * dt;
        p.vy -= p.vy * p.drag * dt;
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const a = p.twinkle ? Math.sin(Math.PI * k) : (1 - k) * (1 - k);
        stamp(p.col, p.x, p.y, p.size * 7, a * 0.9);
        if (p.glint) cross(RGB[p.col], p.x, p.y, p.size * 2.4 * (0.4 + a), a * 0.6);
      }

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    function setTheme(name) {
      theme = THEME[name] || THEME.tree;
      for (const m of motes) m.col = pick(theme.motes);
    }

    function setReduced() {
      if (reducedMotion) {
        stop();
        parts.length = 0;
        stage.style.transform = '';
        drawStatic();
      } else {
        start();
      }
    }

    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) { ptr.inside = false; ptr.lx = null; } });
    window.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') { ptr.inside = false; ptr.lx = null; } }, { passive: true });
    window.addEventListener('blur', () => { ptr.inside = false; ptr.lx = null; });

    return {
      init() { resize(); setReduced(); },
      resize,
      setTheme,
      setReduced,
      setEmitter(el) { emitter = el; emitAcc = 0; },
      burst,
    };
  })();

  /* ------------------------------------------------------------------
     Music — local file if present, otherwise a soft synthesized music box
     playing "Silent Night" (Franz Gruber, 1818 — public domain).
     ------------------------------------------------------------------ */
  const Synth = (() => {
    let ctx = null, bus = null, master = null;
    let timer = 0, playing = false, idx = 0, loopStart = 0;
    const SPB = 60 / 92; // seconds per beat

    const freq = (n) => {
      const m = /^([A-G])(#?)(\d)$/.exec(n);
      const semis = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0);
      return 440 * Math.pow(2, (semis + (Number(m[3]) + 1) * 12 - 69) / 12);
    };

    const MELODY = [
      ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
      ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
      ['D5', 2], ['D5', 1], ['B4', 3],
      ['C5', 2], ['C5', 1], ['G4', 3],
      ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', 0.5], ['A4', 1],
      ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
      ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', 0.5], ['A4', 1],
      ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
      ['D5', 2], ['D5', 1], ['F5', 1.5], ['D5', 0.5], ['B4', 1],
      ['C5', 3], ['E5', 3],
      ['C5', 1.5], ['G4', 0.5], ['E4', 1], ['G4', 1.5], ['F4', 0.5], ['D4', 1],
      ['C4', 6],
    ];
    const C = ['C3', 'G3', 'E4'], G7 = ['G2', 'F3', 'B3'], F = ['F2', 'C3', 'A3'];
    const CHORDS = [[C, 6], [C, 6], [G7, 6], [C, 6], [F, 6], [C, 6], [F, 6], [C, 6], [G7, 6], [C, 6], [C, 3], [G7, 3], [C, 6]];
    const REST = 3;

    const events = [];
    let beat = 0;
    for (const [n, d] of MELODY) { events.push({ b: beat, kind: 'bell', f: freq(n), d }); beat += d; }
    const LOOP = beat + REST;
    beat = 0;
    for (const [notes, d] of CHORDS) { events.push({ b: beat, kind: 'pad', fs: notes.map(freq), d }); beat += d; }
    events.sort((a, b) => a.b - b.b);

    function impulse(seconds) {
      const len = Math.floor(ctx.sampleRate * seconds);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
      }
      return buf;
    }

    function unlock() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);
        bus = ctx.createGain();
        bus.gain.value = 0.9;
        const verb = ctx.createConvolver();
        verb.buffer = impulse(3.2);
        const wet = ctx.createGain();
        wet.gain.value = 0.42;
        bus.connect(master);
        bus.connect(verb);
        verb.connect(wet);
        wet.connect(master);
        // iOS: play one silent buffer inside the gesture
        const src = ctx.createBufferSource();
        src.buffer = ctx.createBuffer(1, 1, 22050);
        src.connect(ctx.destination);
        src.start(0);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }

    function bell(f, t, beats) {
      const end = t + Math.max(1.6, beats * SPB * 1.7);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(0.2, t + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, end);
      env.connect(bus);
      const partials = [[1, 1], [2, 0.22], [3.01, 0.06]];
      for (const [mult, amp] of partials) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f * mult;
        g.gain.value = amp;
        o.connect(g); g.connect(env);
        o.start(t); o.stop(end + 0.05);
      }
    }

    function pad(fs, t, beats) {
      const dur = beats * SPB;
      const env = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 900;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.05, t + 0.9);
      env.gain.setValueAtTime(0.05, t + dur - 0.2);
      env.gain.linearRampToValueAtTime(0.0001, t + dur + 1.1);
      lp.connect(env); env.connect(bus);
      for (const f of fs) {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = f;
        o.detune.value = rand(-5, 5);
        o.connect(lp);
        o.start(t); o.stop(t + dur + 1.2);
      }
    }

    function tick() {
      const horizon = ctx.currentTime + 0.6;
      for (;;) {
        const ev = events[idx];
        const t = loopStart + ev.b * SPB;
        if (t > horizon) break;
        if (t >= ctx.currentTime - 0.05) {
          if (ev.kind === 'bell') bell(ev.f, t, ev.d); else pad(ev.fs, t, ev.d);
        }
        idx++;
        if (idx >= events.length) { idx = 0; loopStart += LOOP * SPB; }
      }
    }

    function start() {
      if (!unlock()) return;
      clearInterval(timer);
      if (!playing) { idx = 0; loopStart = ctx.currentTime + 0.25; }
      playing = true;
      const g = master.gain;
      g.cancelScheduledValues(ctx.currentTime);
      g.setValueAtTime(g.value, ctx.currentTime);
      g.linearRampToValueAtTime(0.85, ctx.currentTime + 1.8);
      tick();
      timer = setInterval(tick, 150);
    }

    function stop() {
      if (!ctx || !playing) return;
      playing = false;
      const g = master.gain;
      g.cancelScheduledValues(ctx.currentTime);
      g.setValueAtTime(g.value, ctx.currentTime);
      g.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
      setTimeout(() => {
        if (playing) return;
        clearInterval(timer);
        timer = 0;
        ctx.suspend();
      }, 900);
    }

    return {
      unlock,
      start,
      stop,
      pause() { if (ctx && playing) ctx.suspend(); },
      resume() { if (ctx && playing) ctx.resume(); },
    };
  })();

  const Music = (() => {
    const audio = $('#bgm');
    const btn = $('#musicBtn');
    const lbl = $('#musicLbl');
    let on = false, mode = null, fileOk = true, fadeTimer = 0;

    function ui() {
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', on ? 'Turn music off' : 'Turn music on');
      lbl.textContent = on ? 'music on' : 'music';
    }

    function fade(to, ms, done) {
      clearInterval(fadeTimer);
      const from = audio.volume;
      const t0 = performance.now();
      fadeTimer = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / ms);
        audio.volume = clamp(from + (to - from) * k, 0, 1);
        if (k >= 1) { clearInterval(fadeTimer); if (done) done(); }
      }, 40);
    }

    function useSynth() {
      mode = 'synth';
      Synth.start();
    }

    audio.addEventListener('error', () => {
      fileOk = false;
      if (on && mode !== 'synth') useSynth();
    });

    async function enable() {
      if (on) return;
      on = true;
      ui();
      Synth.unlock(); // must happen inside the user gesture
      if (fileOk) {
        try {
          audio.volume = 0;
          await audio.play();
          if (!on) { audio.pause(); return; }
          mode = 'file';
          fade(0.6, 2000);
          return;
        } catch (err) {
          fileOk = false;
        }
      }
      if (on && mode !== 'synth') useSynth();
    }

    function disable() {
      if (!on) return;
      on = false;
      ui();
      if (mode === 'file') fade(0, 700, () => { if (!on) audio.pause(); });
      else if (mode === 'synth') Synth.stop();
      mode = null;
    }

    document.addEventListener('visibilitychange', () => {
      if (!on) return;
      if (document.hidden) {
        if (mode === 'file') audio.pause(); else Synth.pause();
      } else if (mode === 'file') {
        audio.play().catch(() => {});
      } else {
        Synth.resume();
      }
    });

    btn.addEventListener('click', () => (on ? disable() : enable()));

    return { enable, disable };
  })();

  /* ------------------------------------------------------------------
     Terminal caption
     ------------------------------------------------------------------ */
  const Caption = (() => {
    const el = $('#caption');
    let cmdEl = null, stEl = null;
    return {
      begin(cmd, run) {
        el.innerHTML = '<span class="p">~/christmas $</span> <span class="cmd"></span><span class="caret"></span> <span class="st"></span>';
        cmdEl = $('.cmd', el);
        stEl = $('.st', el);
        if (reducedMotion) { cmdEl.textContent = cmd; return; }
        let i = 0;
        const type = () => {
          if (run !== state.run || i > cmd.length) return;
          cmdEl.textContent = cmd.slice(0, i++);
          setTimeout(type, 34);
        };
        type();
      },
      status(text) { if (stEl) stEl.textContent = text; },
    };
  })();

  /* ------------------------------------------------------------------
     Scenes
     ------------------------------------------------------------------ */
  const scenes = {
    tree: {
      el: $('#sceneTree'), pre: $('#treeArt'), art: buildTree(),
      duration: 6400, cmd: './draw --tree --lights --gifts',
    },
    rose: {
      el: $('#sceneRose'), pre: $('#roseArt'), art: buildRose(),
      duration: 6800, cmd: './draw --rose --for=you',
    },
  };
  for (const key in scenes) {
    const sc = scenes[key];
    sc.msg = $('.message', sc.el);
    sc.spans = [];
  }

  const state = { scene: null, run: 0, glintTimer: 0, started: false };

  // Split the titles into letters for the writing effect
  for (const key in scenes) {
    let i = 0;
    const msg = scenes[key].msg;
    msg.querySelectorAll('[data-split]').forEach((el) => {
      const text = el.textContent;
      el.textContent = '';
      el.setAttribute('aria-hidden', 'true');
      for (const ch of text) {
        const s = document.createElement('span');
        s.className = 'ch';
        s.textContent = ch;
        s.style.setProperty('--i', i++);
        el.appendChild(s);
      }
      i += 3; // a small breath between the lines
    });
    msg.style.setProperty('--n', i);
  }

  function stopAmbient() {
    clearInterval(state.glintTimer);
    state.glintTimer = 0;
    FX.setEmitter(null);
  }

  function startGlints(sc) {
    if (reducedMotion) return;
    const pool = sc.spans.filter((s) => !s.classList.contains('light') && !s.classList.contains('core') && !s.classList.contains('snow'));
    state.glintTimer = setInterval(() => {
      for (let i = 0; i < 3; i++) {
        const s = pick(pool);
        if (!s || s.classList.contains('glint')) continue;
        s.classList.add('glint');
        setTimeout(() => s.classList.remove('glint'), 1600);
      }
    }, 650);
  }

  function centerOf(el, fx = 0.5, fy = 0.5) {
    const r = el.getBoundingClientRect();
    return [r.left + r.width * fx, r.top + r.height * fy];
  }

  function finishScene(name, sc, run) {
    if (run !== state.run) return;
    sc.pre.classList.add('done', 'lit');
    Caption.status(`[${sc.spans.length}/${sc.spans.length}] done.`);
    if (name === 'tree') {
      const core = $('.core', sc.pre);
      if (core) { const [x, y] = centerOf(core); FX.burst(x, y, 44, ['gold', 'gold', 'white']); }
    } else {
      const [x, y] = centerOf(sc.pre, 0.5, 0.2);
      FX.burst(x, y, 54, ['pink', 'rose', 'white']);
    }
    FX.setEmitter(sc.pre);
    startGlints(sc);
    setTimeout(() => {
      if (run !== state.run) return;
      sc.el.classList.add('settled');
      sc.msg.classList.add('on');
    }, reducedMotion ? 0 : 900);
    if (name === 'tree') {
      setTimeout(() => {
        if (run !== state.run) return;
        document.body.classList.add('show-more');
        $('#moreBtn').tabIndex = 0;
      }, reducedMotion ? 300 : 900 + sc.msg.style.getPropertyValue('--n') * 75 + 2800);
    }
  }

  function playScene(name) {
    const run = state.run;
    const sc = scenes[name];
    sc.msg.classList.remove('on');
    sc.el.classList.remove('settled');
    sc.pre.classList.remove('done', 'lit');
    sc.spans = renderArt(sc.pre, sc.art);
    fitArt(sc);
    sc.el.classList.add('active');
    Caption.begin(sc.cmd, run);

    const total = sc.spans.length;
    if (reducedMotion) {
      sc.spans.forEach((s) => s.classList.add('on'));
      finishScene(name, sc, run);
      return;
    }

    setTimeout(() => {
      if (run !== state.run) return;
      const t0 = performance.now();
      let i = 0, lastPct = -1;
      const step = (now) => {
        if (run !== state.run) return;
        const k = clamp((now - t0) / sc.duration, 0, 1);
        const target = Math.ceil(k * total);
        while (i < target) sc.spans[i++].classList.add('on');
        const pct = Math.floor(k * 100);
        if (pct !== lastPct) { lastPct = pct; Caption.status(`[${i}/${total}]`); }
        if (i < total) requestAnimationFrame(step);
        else finishScene(name, sc, run);
      };
      requestAnimationFrame(step);
    }, 900);
  }

  /* Fade the current scene out, then draw the next one. */
  function showScene(name) {
    const run = ++state.run;
    stopAmbient();
    document.body.classList.remove('show-more');
    $('#moreBtn').tabIndex = -1;
    const prev = state.scene ? scenes[state.scene] : null;
    state.scene = name;
    document.body.dataset.scene = name;
    FX.setTheme(name);

    const other = name === 'tree' ? 'rose' : 'tree';
    $('#sceneLbl').textContent = other;
    $('#sceneBtn').setAttribute('aria-label', other === 'rose' ? 'Show the rose' : 'Show the Christmas tree');

    if (prev && prev.el.classList.contains('active')) {
      prev.el.classList.remove('active');
      setTimeout(() => {
        if (run !== state.run) return;
        prev.msg.classList.remove('on');
        playScene(name);
      }, reducedMotion ? 250 : 950);
    } else {
      playScene(name);
    }
  }

  /* ------------------------------------------------------------------
     Wiring
     ------------------------------------------------------------------ */
  function fitAll() {
    for (const key in scenes) fitArt(scenes[key]);
  }

  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      FX.resize();
      fitAll();
    });
  });

  const onMotionChange = () => {
    reducedMotion = motionQuery.matches;
    FX.setReduced();
  };
  if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionChange);
  else if (motionQuery.addListener) motionQuery.addListener(onMotionChange);

  $('#startBtn').addEventListener('click', () => {
    if (state.started) return;
    state.started = true;
    Music.enable();
    $('#intro').classList.add('gone');
    document.body.classList.add('started');
    setTimeout(() => showScene('tree'), reducedMotion ? 100 : 700);
  });

  $('#restartBtn').addEventListener('click', () => {
    if (state.scene) showScene(state.scene);
  });

  $('#sceneBtn').addEventListener('click', () => {
    showScene(state.scene === 'tree' ? 'rose' : 'tree');
  });

  $('#moreBtn').addEventListener('click', () => showScene('rose'));

  measureCharWidth();
  FX.init();
  fitAll();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { measureCharWidth(); fitAll(); });
  }
})();
