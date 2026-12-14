(() => {
  'use strict';

  /* ======================================================
     Settings
     ====================================================== */
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const CX = 200;           // horizontal centre of the tree (SVG units)
  const STAR_Y = 56;        // vertical centre of the star
  const MAX_BALLS = 60;
  const STORAGE_KEY = 'christmas-tree-settings';

  // tree = [light, mid, dark] colours of the branches
  const PALETTES = [
    {
      id: 'red-gold', name: 'Red & Gold',
      tree: ['#34a058', '#1f7140', '#0e4425'],
      balls: ['#c1121f', '#e63946', '#d4a017', '#f6c945', '#9d0208'],
      lights: ['#ffd166', '#ffe9a8', '#ff6b6b'],
    },
    {
      id: 'green-white', name: 'Green & White',
      tree: ['#3dab69', '#237a45', '#114a29'],
      balls: ['#ffffff', '#e9f5ec', '#1b7a3d', '#8bd3a0'],
      lights: ['#ffffff', '#d9ffe6', '#b8f5c9'],
    },
    {
      id: 'blue-silver', name: 'Blue & Silver',
      tree: ['#2f8f73', '#1b6551', '#0d3f33'],
      balls: ['#1e6fd9', '#5aa9ff', '#c0c7d1', '#eef2f7', '#0d3b8a'],
      lights: ['#cfe8ff', '#ffffff', '#7cc0ff'],
    },
    {
      id: 'pink-purple', name: 'Pink & Purple',
      tree: ['#3a9a62', '#226d45', '#11432a'],
      balls: ['#ff6fb5', '#c77dff', '#f8bbd0', '#7b2cbf', '#ff99c8'],
      lights: ['#ffb3e6', '#e0aaff', '#ffffff'],
    },
    {
      id: 'copper-cream', name: 'Copper & Cream',
      tree: ['#4a9a5c', '#2d6e3d', '#173f22'],
      balls: ['#b87333', '#d9a066', '#f3e5c8', '#7a3e1d'],
      lights: ['#ffc98a', '#fff1d6', '#ffb36b'],
    },
    {
      id: 'rainbow', name: 'Rainbow',
      tree: ['#34a058', '#1f7140', '#0e4425'],
      balls: ['#e63946', '#f4a261', '#f6d743', '#2a9d8f', '#3a86ff', '#8338ec'],
      lights: ['#ff5a5f', '#ffb347', '#fff275', '#7cff8a', '#6ec6ff', '#c58bff'],
    },
    {
      id: 'frosted', name: 'Frosted White',
      tree: ['#ffffff', '#d4e9f2', '#8fb6c7'],
      balls: ['#3fa7d6', '#9ad7f0', '#c9d3db', '#1d6fa3'],
      lights: ['#e6f7ff', '#ffffff', '#a8e1ff'],
    },
    {
      id: 'midnight', name: 'Midnight Gold',
      tree: ['#2a5f4a', '#173d31', '#0a221b'],
      balls: ['#1a1f4b', '#d4a017', '#f6c945', '#2e3a87'],
      lights: ['#ffd166', '#fff3c4'],
    },
  ];

  // Four layers of branches, top to bottom (SVG units)
  const TIERS = [
    { top: 72,  bottom: 190, half: 78 },
    { top: 130, bottom: 280, half: 116 },
    { top: 196, bottom: 380, half: 154 },
    { top: 268, bottom: 478, half: 190 },
  ];

  // One string of lights per tier (from/to = fraction of the tier height)
  const GARLANDS = [
    { tier: 0, from: 0.50, to: 0.84 },
    { tier: 1, from: 0.52, to: 0.86 },
    { tier: 2, from: 0.56, to: 0.88 },
    { tier: 3, from: 0.60, to: 0.90 },
  ];

  /* ======================================================
     State (remembered between visits)
     ====================================================== */
  const defaults = { balls: 24, lights: true, snow: true, snowAmount: 40, palette: 'red-gold', seed: 2025 };
  const state = { ...defaults, ...loadState() };

  function loadState() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
    catch { return {}; }
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch { /* storage unavailable – ignore */ }
  }

  /* ======================================================
     Helpers
     ====================================================== */
  const $ = (sel) => document.querySelector(sel);
  const t = (key, vars) => window.I18N.t(key, vars);

  // built-in palettes have translated names, custom ones keep the name you gave them
  const paletteName = (p) => (p.custom ? p.name : t(`palette.${p.id}`));

  function svgEl(tag, attrs = {}, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (parent) parent.appendChild(node);
    return node;
  }

  // Small seeded random generator so ornament positions are stable
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const dist = (a, x, y) => Math.hypot(a.x - x, a.y - y);
  /* ---------- Custom palettes (saved in the browser) ---------- */
  const CUSTOM_KEY = 'christmas-tree-custom-palettes';
  const isHex = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);

  function isValidPalette(p) {
    return p && typeof p.id === 'string' && typeof p.name === 'string' &&
      Array.isArray(p.tree) && p.tree.length === 3 && p.tree.every(isHex) &&
      Array.isArray(p.balls) && p.balls.length > 0 && p.balls.every(isHex) &&
      Array.isArray(p.lights) && p.lights.length > 0 && p.lights.every(isHex);
  }

  function loadCustomPalettes() {
    try {
      const list = JSON.parse(localStorage.getItem(CUSTOM_KEY));
      return Array.isArray(list) ? list.filter(isValidPalette) : [];
    } catch { return []; }
  }

  function saveCustomPalettes() {
    try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(customPalettes)); }
    catch { /* storage unavailable – ignore */ }
  }

  let customPalettes = loadCustomPalettes();

  const allPalettes = () => [...PALETTES, ...customPalettes];
  const getPalette = (id) => allPalettes().find((p) => p.id === id) || PALETTES[0];

  /* ---------- Colour helpers ---------- */
  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToHex(rgb) {
    return '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  }

  // blend colour a towards colour b (t = 0..1)
  function mix(a, b, t) {
    const A = hexToRgb(a);
    const B = hexToRgb(b);
    return rgbToHex(A.map((v, i) => v + (B[i] - v) * t));
  }

  // one branch colour -> light / mid / dark shades for the gradient
  const treeShades = (base) => [mix(base, '#ffffff', 0.22), base, mix(base, '#000000', 0.45)];

  /* ======================================================
     Build the tree
     ====================================================== */
  const svg = $('#tree');
  const layers = {
    trunk: $('#trunk'),
    tiers: $('#tiers'),
    wires: $('#wires'),
    balls: $('#balls'),
    bulbs: $('#bulbs'),
    star: $('#star'),
  };

  function buildTrunk() {
    svgEl('rect', { x: 178, y: 465, width: 44, height: 52, rx: 4, fill: 'url(#trunkGrad)' }, layers.trunk);
    svgEl('ellipse', { cx: CX, cy: 518, rx: 110, ry: 13, fill: 'url(#snowMound)' }, layers.trunk);
  }

  function tierPath({ top, bottom, half }) {
    const h = bottom - top;
    const left = CX - half;
    const right = CX + half;
    // slightly curved sides
    let d = `M ${CX} ${top} Q ${CX + half * 0.42} ${top + h * 0.6} ${right} ${bottom} `;
    // scalloped bottom edge, right to left
    const n = Math.max(3, Math.round((half * 2) / 34));
    const step = (right - left) / n;
    for (let i = 0; i < n; i++) {
      const x1 = right - step * i;
      const x2 = right - step * (i + 1);
      d += `Q ${(x1 + x2) / 2} ${bottom + 14} ${x2} ${bottom} `;
    }
    d += `Q ${CX - half * 0.42} ${top + h * 0.6} ${CX} ${top} Z`;
    return d;
  }

  function buildTiers() {
    // draw bottom tier first so upper tiers overlap it
    [...TIERS].reverse().forEach((tier) => {
      tier.el = svgEl('path', { d: tierPath(tier), class: 'tier', fill: 'url(#treeGrad)' }, layers.tiers);
    });
  }

  const inTree = (x, y) => TIERS.some((t) => t.el.isPointInFill({ x, y }));

  const circleInTree = (x, y, r) =>
    inTree(x, y) && inTree(x - r, y) && inTree(x + r, y) &&
    inTree(x, y - r - 6) && inTree(x, y + r);

  // distance from the centre to the right edge of one tier at height y
  function edgeAt(tier, y) {
    for (let dx = tier.half + 6; dx > 0; dx -= 1) {
      if (tier.el.isPointInFill({ x: CX + dx, y })) return dx;
    }
    return 0;
  }

  function buildStar() {
    // soft halo
    svgEl('circle', { class: 'halo', cx: CX, cy: STAR_Y, r: 95, fill: 'url(#halo)' }, layers.star);

    // slowly turning rays
    const rays = svgEl('g', { class: 'rays', opacity: 0.55 }, layers.star);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const len = i % 2 ? 58 : 82;
      const w = 0.07;
      const p1 = [CX + Math.cos(a - w) * 18, STAR_Y + Math.sin(a - w) * 18];
      const p2 = [CX + Math.cos(a) * len, STAR_Y + Math.sin(a) * len];
      const p3 = [CX + Math.cos(a + w) * 18, STAR_Y + Math.sin(a + w) * 18];
      svgEl('polygon', { points: [p1, p2, p3].map((p) => p.join(',')).join(' '), fill: 'url(#halo)' }, rays);
    }

    // the star itself
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 13 : 32;
      pts.push(`${(CX + r * Math.cos(a)).toFixed(2)},${(STAR_Y + r * Math.sin(a)).toFixed(2)}`);
    }
    svgEl('polygon', {
      class: 'star-shape', points: pts.join(' '), fill: 'url(#starGrad)',
      stroke: '#c99500', 'stroke-width': 1, 'stroke-linejoin': 'round',
    }, layers.star);

    // flash when the star lands during the intro
    svgEl('circle', { class: 'star-burst', cx: CX, cy: STAR_Y, r: 40, fill: 'url(#halo)' }, layers.star);
  }

  /* ---------- Lights ---------- */
  const bulbs = [];

  function buildLights() {
    GARLANDS.forEach((g, gi) => {
      const tier = TIERS[g.tier];
      const h = tier.bottom - tier.top;
      const yHigh = tier.top + h * g.from;
      const yLow = tier.top + h * g.to;
      // alternate the slant direction on each tier
      const yL = gi % 2 ? yLow : yHigh;
      const yR = gi % 2 ? yHigh : yLow;
      const x0 = CX - edgeAt(tier, yL) + 2;
      const x2 = CX + edgeAt(tier, yR) - 2;
      const sag = Math.min(28, (x2 - x0) * 0.1);
      const x1 = (x0 + x2) / 2;
      const y1 = (yL + yR) / 2 + sag;

      svgEl('path', { class: 'wire', d: `M ${x0} ${yL} Q ${x1} ${y1} ${x2} ${yR}` }, layers.wires);

      const count = Math.max(4, Math.round((x2 - x0) / 17));
      for (let i = 0; i <= count; i++) {
        const t = 0.02 + (i / count) * 0.96;
        const x = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * x1 + t ** 2 * x2;
        const y = (1 - t) ** 2 * yL + 2 * t * (1 - t) * y1 + t ** 2 * yR;
        if (!inTree(x, y)) continue;
        const el = svgEl('circle', { class: 'bulb', cx: x.toFixed(1), cy: y.toFixed(1), r: 3.6 }, layers.bulbs);
        el.style.animationDuration = `${(1.2 + Math.random() * 1.4).toFixed(2)}s`;
        el.style.animationDelay = `${(-Math.random() * 3).toFixed(2)}s`;
        bulbs.push({ x, y, el });
      }
    });
  }

  /* ---------- Ornaments ---------- */
  let spots = [];

  function generateSpots(seed) {
    const rnd = mulberry32(seed);
    const result = [];
    for (let tries = 0; result.length < MAX_BALLS && tries < 8000; tries++) {
      const x = CX + (rnd() * 2 - 1) * 190;
      const y = 92 + rnd() * (485 - 92);
      const r = 7 + rnd() * 3.5;
      if (!circleInTree(x, y, r)) continue;
      if (bulbs.some((b) => dist(b, x, y) < r + 6)) continue;
      if (result.some((s) => dist(s, x, y) < s.r + r + 5)) continue;
      result.push({
        x, y, r,
        colorKey: Math.floor(rnd() * 1000),
        swing: 3 + rnd() * 3,
        delay: -rnd() * 6,
      });
    }
    return result;
  }

  function buildBalls() {
    layers.balls.replaceChildren();
    spots.forEach((s) => {
      const g = svgEl('g', { transform: `translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})` }, layers.balls);
      const swing = svgEl('g', { class: 'swing' }, g);
      swing.style.animationDuration = `${s.swing.toFixed(2)}s`;
      swing.style.animationDelay = `${s.delay.toFixed(2)}s`;
      const pop = svgEl('g', { class: 'pop' }, swing);
      svgEl('line', { class: 'hook', x1: 0, y1: -s.r - 7, x2: 0, y2: -s.r - 2 }, pop);
      svgEl('rect', { x: -2.6, y: -s.r - 3.4, width: 5.2, height: 4.2, rx: 1, fill: 'url(#capGrad)' }, pop);
      s.body = svgEl('circle', { class: 'ball-body', r: s.r.toFixed(1) }, pop);
      svgEl('circle', { r: s.r.toFixed(1), fill: 'url(#ballShine)' }, pop);
      s.el = g;
    });
  }

  /* ======================================================
     Apply settings
     ====================================================== */
  function applyBallCount() {
    spots.forEach((s, i) => {
      s.el.style.display = i < state.balls ? '' : 'none';
    });
    ballRange.value = state.balls;
    ballOutput.textContent = state.balls;
  }

  // colour the tree with any palette (also used for the live editor preview)
  function paintPalette(p) {
    const root = document.documentElement.style;
    root.setProperty('--tree-light', p.tree[0]);
    root.setProperty('--tree-mid', p.tree[1]);
    root.setProperty('--tree-dark', p.tree[2]);

    spots.forEach((s) => { s.body.style.fill = p.balls[s.colorKey % p.balls.length]; });
    bulbs.forEach((b, i) => { b.el.style.setProperty('--c', p.lights[i % p.lights.length]); });
  }

  function applyPalette() {
    const p = getPalette(state.palette);
    paintPalette(p);
    paletteWrap.querySelectorAll('.palette-btn[data-id]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.id === p.id));
    });
  }

  function applyLights() {
    svg.classList.toggle('lights-on', state.lights);
    svg.classList.toggle('lights-off', !state.lights);
    lightsToggle.checked = state.lights;
  }

  function snowAmountLabel(v) {
    if (v <= 20) return t('snow.light');
    if (v <= 45) return t('snow.medium');
    if (v <= 75) return t('snow.heavy');
    return t('snow.blizzard');
  }

  function applySnowAmount() {
    snowAmountInput.value = state.snowAmount;
    snowAmountOutput.textContent = snowAmountLabel(state.snowAmount);
    snow.setAmount(state.snowAmount);
  }

  function applySnow() {
    snowToggle.checked = state.snow;
    snowAmountInput.disabled = !state.snow;
    snowAmountWrap.classList.toggle('disabled', !state.snow);
    snow.setActive(state.snow);
  }

  /* ======================================================
     Snow (canvas)
     ====================================================== */
  const snow = (() => {
    const canvas = $('#snow');
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, target = 0;
    let flakes = [];
    let active = false;
    let running = false;
    let last = 0;
    let time = 0;
    let burstUntil = 0;   // extra-heavy snowfall until this time (ms)
    let stopTimer = null;
    let amount = 40;      // 5..100 from the "Snow amount" slider

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      updateTarget();
    }

    // number of flakes on screen depends on window size and the chosen amount
    function updateTarget() {
      target = Math.min(1500, Math.round(((W * H) / 6000) * (amount / 40) ** 1.5));
    }

    function setAmount(value) {
      amount = value;
      updateTarget();
      if (!active) return;
      // react immediately: add flakes all over the screen, or remove random ones
      while (flakes.length < target) flakes.push(makeFlake(true));
      while (flakes.length > target) flakes.splice(Math.floor(Math.random() * flakes.length), 1);
    }

    function makeFlake(anywhere) {
      // mostly small, a few big (bigger flakes in a blizzard)
      const r = Math.random() ** 2 * (2.4 + amount / 40) + 0.7;
      return {
        x: Math.random() * W,
        y: anywhere ? Math.random() * H : -r - Math.random() * H * 0.4,
        r,
        vy: (0.35 + r * 0.45) * (0.8 + amount / 200), // bigger flakes fall faster (closer)
        phase: Math.random() * Math.PI * 2,
        sway: 0.3 + Math.random() * 0.9,
        alpha: 0.45 + Math.random() * 0.5,
      };
    }

    function tick(now) {
      const m = last ? Math.min((now - last) / 16.67, 3) : 1;
      last = now;
      time += 0.01 * m;
      // more snow = stronger wind; a blizzard also pushes everything sideways
      const gust = Math.sin(time * 0.7) * (0.3 + amount / 200);
      const wind = gust + (amount > 75 ? ((amount - 75) / 25) * 1.6 : 0);
      const bursting = now < burstUntil;
      const snowing = active || bursting;
      const goal = bursting ? Math.min(1500, target * 3) : target;

      if (snowing) {
        while (flakes.length < goal) flakes.push(makeFlake(false));
      }

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#ffffff';

      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        f.y += f.vy * m;
        f.phase += 0.02 * m;
        f.x += (Math.sin(f.phase) * f.sway + wind) * 0.6 * m;

        if (f.y - f.r > H) {
          // recycle while snowing, otherwise let it disappear
          if (snowing && flakes.length <= goal) Object.assign(f, makeFlake(false), { y: -f.r });
          else flakes.splice(i, 1);
          continue;
        }
        if (f.x > W + 5) f.x = -5;
        else if (f.x < -5) f.x = W + 5;

        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!snowing && flakes.length === 0) {
        running = false;
        last = 0;
        return;
      }
      requestAnimationFrame(tick);
    }

    function start() {
      if (!running) {
        running = true;
        requestAnimationFrame(tick);
      }
    }

    function setActive(on) {
      active = on;
      clearTimeout(stopTimer);
      if (on) {
        canvas.classList.remove('stopping');
        start();
      } else {
        // stop abruptly: quick fade, then wipe every flake
        canvas.classList.add('stopping');
        stopTimer = setTimeout(() => {
          flakes = [];
          burstUntil = 0;
          ctx.clearRect(0, 0, W, H);
          canvas.classList.remove('stopping');
        }, 180);
      }
    }

    // heavy snowfall for a few seconds (used by the Advent calendar)
    function burst(ms = 6000) {
      clearTimeout(stopTimer);
      canvas.classList.remove('stopping');
      burstUntil = performance.now() + ms;
      start();
    }

    function fillScreen() {
      flakes = Array.from({ length: target }, () => makeFlake(true));
    }

    window.addEventListener('resize', resize);
    resize();
    return { setActive, fillScreen, burst, setAmount };
  })();

  /* ======================================================
     Sky stars
     ====================================================== */
  function buildSky() {
    const sky = $('#sky');
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 110; i++) {
      const s = document.createElement('span');
      const size = Math.random() < 0.15 ? 3 : Math.random() < 0.5 ? 2 : 1;
      s.style.left = `${Math.random() * 100}%`;
      s.style.top = `${Math.random() * 70}%`;
      s.style.width = s.style.height = `${size}px`;
      s.style.setProperty('--d', `${(2 + Math.random() * 4).toFixed(2)}s`);
      s.style.setProperty('--delay', `${(-Math.random() * 6).toFixed(2)}s`);
      frag.appendChild(s);
    }
    sky.appendChild(frag);
  }

  /* ======================================================
     Controls
     ====================================================== */
  const ballRange = $('#ball-count');
  const ballOutput = $('#ball-count-value');
  const lightsToggle = $('#lights-toggle');
  const snowToggle = $('#snow-toggle');
  const paletteWrap = $('#palettes');
  const shuffleBtn = $('#shuffle');

  const snowAmountInput = $('#snow-amount');
  const snowAmountOutput = $('#snow-amount-value');
  const snowAmountWrap = $('#snow-amount-wrap');

  function makeSwatches(p) {
    const sw = document.createElement('span');
    sw.className = 'swatches';
    sw.setAttribute('aria-hidden', 'true');
    [p.tree[1], ...p.balls.slice(0, 3)].forEach((c) => {
      const dot = document.createElement('i');
      dot.style.background = c;
      sw.appendChild(dot);
    });
    return sw;
  }

  function renderPaletteButtons() {
    paletteWrap.replaceChildren();

    allPalettes().forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palette-btn';
      btn.dataset.id = p.id;
      btn.setAttribute('aria-pressed', 'false');

      const label = document.createElement('span');
      label.className = 'palette-name';
      label.textContent = paletteName(p);

      btn.append(makeSwatches(p), label);
      btn.addEventListener('click', () => {
        state.palette = p.id;
        applyPalette();
        saveState();
      });

      if (!p.custom) {
        paletteWrap.appendChild(btn);
        return;
      }

      // custom palettes get a small edit button
      const item = document.createElement('div');
      item.className = 'palette-item';
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'palette-edit';
      edit.textContent = '✎';
      edit.title = t('palette.edit');
      edit.setAttribute('aria-label', t('palette.editAria', { name: p.name }));
      edit.addEventListener('click', () => openEditor(p));
      item.append(btn, edit);
      paletteWrap.appendChild(item);
    });

    const create = document.createElement('button');
    create.type = 'button';
    create.className = 'palette-btn palette-create';
    create.innerHTML = '<span class="plus" aria-hidden="true">+</span><span></span>';
    create.lastChild.textContent = t('palette.create');
    create.addEventListener('click', () => openEditor(null));
    paletteWrap.appendChild(create);

    applyPalette();
  }

  /* ======================================================
     Palette editor
     ====================================================== */
  const MAX_BALL_COLORS = 8;
  const MAX_LIGHT_COLORS = 6;

  const settingsView = $('#settings-view');
  const editorView = $('#editor-view');
  const editorTitle = $('#editor-title');
  const nameInput = $('#palette-name');
  const treeColorInput = $('#tree-color');
  const treeSwatch = $('#tree-swatch');
  const ballColorList = $('#ball-colors');
  const lightColorList = $('#light-colors');
  const editorDelete = $('#editor-delete');

  let draft = null; // the palette being edited

  function openEditor(existing) {
    // a new palette starts as a copy of the one currently on the tree
    const source = existing || getPalette(state.palette);
    draft = {
      id: existing ? existing.id : null,
      base: source.tree[1],
      balls: source.balls.slice(0, MAX_BALL_COLORS),
      lights: source.lights.slice(0, MAX_LIGHT_COLORS),
    };

    editorTitle.textContent = t(existing ? 'editor.edit' : 'editor.new');
    nameInput.value = existing ? existing.name : '';
    nameInput.placeholder = t('editor.placeholder', { n: customPalettes.length + 1 });
    treeColorInput.value = draft.base;
    treeSwatch.style.background = draft.base;
    editorDelete.hidden = !existing;

    renderColorList(ballColorList, 'balls', MAX_BALL_COLORS, 'Ball');
    renderColorList(lightColorList, 'lights', MAX_LIGHT_COLORS, 'Light');

    settingsView.hidden = true;
    editorView.hidden = false;
    editorView.parentElement.scrollTop = 0;
    previewDraft();
    // don't pop up the on-screen keyboard on phones
    if (window.matchMedia('(hover: hover)').matches) nameInput.focus();
  }

  function closeEditor() {
    draft = null;
    editorView.hidden = true;
    settingsView.hidden = false;
    applyPalette(); // undo the preview if the palette wasn't saved
  }

  const draftAsPalette = () => ({ tree: treeShades(draft.base), balls: draft.balls, lights: draft.lights });

  function previewDraft() {
    paintPalette(draftAsPalette());
  }

  // a row of colour swatches with remove (×) buttons and an add (+) button
  function renderColorList(container, key, max, noun) {
    container.replaceChildren();
    const colors = draft[key];

    colors.forEach((color, i) => {
      const item = document.createElement('div');
      item.className = 'color-item';

      const swatch = document.createElement('label');
      swatch.className = 'swatch-input';
      swatch.style.background = color;

      const input = document.createElement('input');
      input.type = 'color';
      input.value = color;
      input.setAttribute('aria-label', t(`editor.color${noun}`, { n: i + 1 }));
      input.addEventListener('input', () => {
        colors[i] = input.value;
        swatch.style.background = input.value;
        previewDraft();
      });
      swatch.appendChild(input);
      item.appendChild(swatch);

      if (colors.length > 1) {
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'color-remove';
        remove.textContent = '×';
        remove.setAttribute('aria-label', t(`editor.remove${noun}`, { n: i + 1 }));
        remove.addEventListener('click', () => {
          colors.splice(i, 1);
          renderColorList(container, key, max, noun);
          previewDraft();
        });
        item.appendChild(remove);
      }
      container.appendChild(item);
    });

    if (colors.length < max) {
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'color-add';
      add.textContent = '+';
      add.setAttribute('aria-label', t(`editor.add${noun}`));
      add.addEventListener('click', () => {
        // new colour: a random bright one
        const hue = Math.floor(Math.random() * 360);
        colors.push(hslToHex(hue, 75, 55));
        renderColorList(container, key, max, noun);
        previewDraft();
      });
      container.appendChild(add);
    }
  }

  function hslToHex(h, s, l) {
    s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return rgbToHex([f(0) * 255, f(8) * 255, f(4) * 255]);
  }

  treeColorInput.addEventListener('input', () => {
    draft.base = treeColorInput.value;
    treeSwatch.style.background = draft.base;
    previewDraft();
  });

  $('#editor-save').addEventListener('click', () => {
    const palette = {
      id: draft.id || `custom-${Date.now().toString(36)}`,
      name: nameInput.value.trim() || nameInput.placeholder,
      custom: true,
      tree: treeShades(draft.base),
      balls: [...draft.balls],
      lights: [...draft.lights],
    };
    const index = customPalettes.findIndex((p) => p.id === palette.id);
    if (index >= 0) customPalettes[index] = palette;
    else customPalettes.push(palette);
    saveCustomPalettes();

    state.palette = palette.id;
    saveState();
    closeEditor();
    renderPaletteButtons();
  });

  editorDelete.addEventListener('click', () => {
    const p = getPalette(draft.id);
    if (!window.confirm(t('editor.confirmDelete', { name: p.name }))) return;
    customPalettes = customPalettes.filter((c) => c.id !== draft.id);
    saveCustomPalettes();
    if (state.palette === draft.id) state.palette = PALETTES[0].id;
    saveState();
    closeEditor();
    renderPaletteButtons();
  });

  $('#editor-cancel').addEventListener('click', closeEditor);
  $('#editor-back').addEventListener('click', closeEditor);

  nameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('#editor-save').click();
  });

  function updateRangeMax() {
    ballRange.max = spots.length;
    state.balls = Math.min(state.balls, spots.length);
  }

  ballRange.addEventListener('input', () => {
    state.balls = Number(ballRange.value);
    applyBallCount();
    saveState();
  });

  lightsToggle.addEventListener('change', () => {
    state.lights = lightsToggle.checked;
    applyLights();
    saveState();
  });

  snowToggle.addEventListener('change', () => {
    state.snow = snowToggle.checked;
    applySnow();
    saveState();
  });

  snowAmountInput.addEventListener('input', () => {
    state.snowAmount = Number(snowAmountInput.value);
    applySnowAmount();
    saveState();
  });

  shuffleBtn.addEventListener('click', () => {
    state.seed = Math.floor(Math.random() * 1e9);
    spots = generateSpots(state.seed);
    buildBalls();
    updateRangeMax();
    applyBallCount();
    applyPalette();
    saveState();
  });

  /* ======================================================
     Start
     ====================================================== */
  buildSky();
  buildTrunk();
  buildTiers();
  buildLights();
  buildStar();
  spots = generateSpots(state.seed);
  buildBalls();
  renderPaletteButtons();

  updateRangeMax();
  applyBallCount();
  applyPalette();
  applyLights();
  applySnowAmount();
  if (state.snow) snow.fillScreen();
  applySnow();

  /* ======================================================
     Intro animation (plays on every page load)
     Most of it is CSS (body.intro in style.css). The script lights
     the bulbs one by one, drops the ornaments in from top to bottom,
     and ends the intro. A click or key press skips it.
     ====================================================== */
  function playIntro() {
    const body = document.body;
    if (!body.classList.contains('intro')) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      body.classList.remove('intro');
      return;
    }

    const timers = [];

    // bulbs: off at first, then switched on one after another
    bulbs.forEach((b) => b.el.classList.add('unlit'));
    bulbs.forEach((b, i) => {
      timers.push(setTimeout(() => b.el.classList.remove('unlit'), 1100 + i * 22));
    });

    // ornaments: fall into place from the top of the tree down
    const visible = spots.filter((s, i) => i < state.balls).sort((a, b) => a.y - b.y);
    visible.forEach((s, i) => {
      s.el.querySelector('.pop').style.animationDelay = `${1.25 + i * 0.03}s`;
    });

    function endIntro() {
      timers.forEach(clearTimeout);
      bulbs.forEach((b) => b.el.classList.remove('unlit'));
      spots.forEach((s) => { s.el.querySelector('.pop').style.animationDelay = ''; });
      body.classList.remove('intro');
      window.removeEventListener('pointerdown', endIntro);
      window.removeEventListener('keydown', endIntro);
    }

    timers.push(setTimeout(endIntro, 3700));
    window.addEventListener('pointerdown', endIntro);
    window.addEventListener('keydown', endIntro);
  }

  playIntro();

  /* ======================================================
     Language change (EN / FR): redraw the translated parts
     ====================================================== */
  window.I18N.onChange(() => {
    renderPaletteButtons();
    applySnowAmount();
    if (draft) {
      editorTitle.textContent = t(draft.id ? 'editor.edit' : 'editor.new');
      nameInput.placeholder = t('editor.placeholder', { n: customPalettes.length + 1 });
      renderColorList(ballColorList, 'balls', MAX_BALL_COLORS, 'Ball');
      renderColorList(lightColorList, 'lights', MAX_LIGHT_COLORS, 'Light');
      previewDraft(); // keep showing the palette being edited
    }
  });

  /* ======================================================
     Small API used by advent.js for the surprises
     ====================================================== */
  function shootingStar() {
    const s = document.createElement('div');
    s.className = 'shooting-star';
    s.style.top = `${5 + Math.random() * 20}%`;
    s.style.left = `${Math.random() * 40}%`;
    s.addEventListener('animationend', () => s.remove());
    document.body.appendChild(s);
  }

  window.TreeApp = {
    palettes: PALETTES.map(({ id, name }) => ({ id, name })),

    setPalette(id) {
      state.palette = id;
      applyPalette();
      saveState();
    },

    snowBurst(ms) {
      snow.burst(ms);
    },

    shootingStar,

    lightShow(ms = 6000) {
      state.lights = true;
      applyLights();
      saveState();
      svg.classList.add('light-show');
      clearTimeout(this._showTimer);
      this._showTimer = setTimeout(() => svg.classList.remove('light-show'), ms);
    },

    shuffle() {
      shuffleBtn.click();
    },
  };
})();
