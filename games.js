/* ==========================================================
   Advent mini-games
   8 small canvas games, each with 3 difficulty levels.
   advent.js starts them with AdventGames.launch(...)
   ========================================================== */
(() => {
  'use strict';

  /* ======================================================
     Shared helpers
     ====================================================== */
  const FONT = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  const GIFT_COLORS = ['#e63946', '#2a9d8f', '#3a86ff', '#f4a261', '#8338ec', '#ffbe0b', '#06d6a0', '#ff006e'];

  const t = (key, vars) => window.I18N.t(key, vars);
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Emoji are drawn once into a small canvas and reused (much faster)
  const spriteCache = new Map();

  function sprite(ch, size) {
    const key = ch + '|' + size;
    let c = spriteCache.get(key);
    if (!c) {
      const res = Math.min(3, (window.devicePixelRatio || 1) * 1.5);
      const pad = Math.ceil(size * 0.25);
      const full = size + pad * 2;
      c = document.createElement('canvas');
      c.width = c.height = Math.ceil(full * res);
      const x = c.getContext('2d');
      x.scale(res, res);
      x.font = `${size}px ${FONT}`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(ch, full / 2, full / 2 + size * 0.05);
      c.full = full;
      spriteCache.set(key, c);
    }
    return c;
  }

  function drawEmoji(ctx, ch, x, y, size, rot = 0, flip = false) {
    const s = sprite(ch, Math.round(size));
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(s, -s.full / 2, -s.full / 2, s.full, s.full);
    ctx.restore();
  }

  // Night sky with fixed stars
  const starCache = new Map();

  function drawNight(ctx, W, H, top = '#1c2b5e', bottom = '#0a1230') {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const key = W + 'x' + H;
    let stars = starCache.get(key);
    if (!stars) {
      stars = Array.from({ length: Math.round((W * H) / 2600) }, () => ({
        x: Math.random() * W,
        y: Math.random() * H * 0.75,
        s: Math.random() < 0.2 ? 1.8 : 1,
        a: 0.25 + Math.random() * 0.6,
      }));
      starCache.set(key, stars);
    }
    ctx.fillStyle = '#ffffff';
    for (const s of stars) {
      ctx.globalAlpha = s.a;
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
    ctx.globalAlpha = 1;
  }

  function drawMoon(ctx, x, y, r) {
    ctx.save();
    ctx.shadowColor = 'rgba(255, 245, 200, 0.7)';
    ctx.shadowBlur = 25;
    ctx.fillStyle = '#fdf6d8';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSnowGround(ctx, W, y, H) {
    const g = ctx.createLinearGradient(0, y, 0, H);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#c9d8f2');
    ctx.fillStyle = g;
    ctx.fillRect(0, y, W, H - y);
  }

  // A wrapped present (used by Gift Catcher and Gift Stack)
  function drawGift(ctx, x, y, w, h, color, bow = false) {
    ctx.fillStyle = color;
    roundRect(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(2, w * 0.12));
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(x + 2, y + 2, w - 4, (h - 4) * 0.35);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.fillRect(x + 2, y + h * 0.7, w - 4, h * 0.28 - 1);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(x + w / 2 - w * 0.09, y + 1, w * 0.18, h - 2);
    ctx.fillRect(x + 1, y + h / 2 - h * 0.09, w - 2, h * 0.18);
    if (bow) {
      ctx.beginPath();
      ctx.ellipse(x + w / 2 - w * 0.17, y + 1, w * 0.17, h * 0.1, -0.5, 0, Math.PI * 2);
      ctx.ellipse(x + w / 2 + w * 0.17, y + 1, w * 0.17, h * 0.1, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Tiny particle + floating-text system
  function makeFx() {
    let dots = [];
    let texts = [];
    return {
      burst(x, y, color, n = 12, speed = 160) {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2;
          const s = rand(speed * 0.3, speed);
          dots.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: rand(0.4, 0.8), r: rand(1.5, 3.5), color });
        }
      },
      text(x, y, str, color = '#ffffff') {
        texts.push({ x, y, str, color, t: 0 });
      },
      update(dt) {
        for (const p of dots) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; }
        for (const t of texts) { t.t += dt; t.y -= 40 * dt; }
        dots = dots.filter((p) => p.t < p.life);
        texts = texts.filter((t) => t.t < 0.9);
      },
      draw(ctx) {
        for (const p of dots) {
          ctx.globalAlpha = 1 - p.t / p.life;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.font = 'bold 16px system-ui, sans-serif';
        ctx.textAlign = 'center';
        for (const t of texts) {
          ctx.globalAlpha = 1 - t.t / 0.9;
          ctx.fillStyle = t.color;
          ctx.fillText(t.str, t.x, t.y);
        }
        ctx.globalAlpha = 1;
      },
      clear() { dots = []; texts = []; },
    };
  }

  function hudText(ctx, str, x, y, align = 'left', size = 15) {
    ctx.font = `600 ${size}px system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillText(str, x + 1, y + 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(str, x, y);
    ctx.textBaseline = 'alphabetic';
  }

  /* ======================================================
     1. Gift Catcher
     ====================================================== */
  function giftCatcher(level) {
    const W = 360, H = 480, PY = H - 56;
    const baseSpeed = [0, 110, 145, 180][level];
    const coalChance = [0, 0.14, 0.22, 0.3][level];
    const fx = makeFx();
    let api, player, items, lives, spawnT, elapsed, keys;

    function spawn() {
      const r = Math.random();
      const type = r < coalChance ? 'coal' : r < coalChance + 0.12 ? 'star' : 'gift';
      items.push({
        type,
        x: rand(22, W - 22),
        y: -24,
        vy: (baseSpeed + rand(0, 40)) * (1 + elapsed / 45),
        rot: rand(-0.4, 0.4),
        vr: rand(-1.5, 1.5),
        color: pick(GIFT_COLORS),
      });
    }

    function loseLife(x, why) {
      lives--;
      fx.burst(x, PY, '#8892b0', 14);
      if (lives <= 0) api.over(why);
    }

    function drawSack(ctx, x, y) {
      ctx.fillStyle = '#b5161f';
      ctx.beginPath();
      ctx.moveTo(x - 34, y - 6);
      ctx.quadraticCurveTo(x - 46, y + 34, x, y + 38);
      ctx.quadraticCurveTo(x + 46, y + 34, x + 34, y - 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.beginPath();
      ctx.ellipse(x - 14, y + 14, 8, 14, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a070c';
      ctx.beginPath();
      ctx.ellipse(x, y - 8, 33, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, x - 37, y - 6, 74, 10, 5);
      ctx.fill();
    }

    function drawCoal(ctx, x, y, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = '#1b1b1f';
      ctx.beginPath();
      ctx.moveTo(-13, -4); ctx.lineTo(-6, -13); ctx.lineTo(8, -11); ctx.lineTo(14, 0);
      ctx.lineTo(8, 12); ctx.lineTo(-8, 11); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4a4a55';
      ctx.beginPath();
      ctx.moveTo(-6, -9); ctx.lineTo(4, -8); ctx.lineTo(-2, -2); ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    return {
      W, H,
      init(a) {
        api = a;
        player = { x: W / 2, w: 70, target: null };
        items = [];
        lives = 3;
        spawnT = 0.5;
        elapsed = 0;
        keys = {};
        fx.clear();
      },
      key(code, down) {
        keys[code] = down;
        if (down && (code === 'left' || code === 'right')) player.target = null;
      },
      pointer(type, x) {
        if (type !== 'up') player.target = x;
      },
      update(dt) {
        elapsed += dt;
        if (keys.left) player.x -= 360 * dt;
        if (keys.right) player.x += 360 * dt;
        if (player.target !== null) player.x += (player.target - player.x) * Math.min(1, dt * 16);
        player.x = clamp(player.x, player.w / 2, W - player.w / 2);

        spawnT -= dt;
        if (spawnT <= 0) {
          spawn();
          spawnT = Math.max(0.32, 1 - elapsed * 0.012) / (0.8 + level * 0.2);
        }

        for (const it of items) { it.y += it.vy * dt; it.rot += it.vr * dt; }

        items = items.filter((it) => {
          if (api.done) return false;
          const caught = it.y > PY - 20 && it.y < PY + 10 && Math.abs(it.x - player.x) < player.w / 2 + 6;
          if (caught) {
            if (it.type === 'coal') {
              loseLife(it.x, t('catch.coal'));
            } else {
              const pts = it.type === 'star' ? 3 : 1;
              api.addScore(pts);
              fx.burst(it.x, PY - 10, it.type === 'star' ? '#ffd166' : it.color, 10);
              fx.text(it.x, PY - 30, `+${pts}`);
            }
            return false;
          }
          if (it.y > H + 24) {
            if (it.type !== 'coal') loseLife(it.x, t('catch.dropped'));
            return false;
          }
          return true;
        });
        fx.update(dt);
      },
      draw(ctx) {
        drawNight(ctx, W, H);
        drawSnowGround(ctx, W, H - 28, H);
        for (const it of items) {
          if (it.type === 'gift') {
            ctx.save();
            ctx.translate(it.x, it.y);
            ctx.rotate(it.rot);
            drawGift(ctx, -14, -14, 28, 28, it.color, true);
            ctx.restore();
          } else if (it.type === 'star') {
            drawEmoji(ctx, '⭐', it.x, it.y, 28, it.rot);
          } else {
            drawCoal(ctx, it.x, it.y, it.rot);
          }
        }
        drawSack(ctx, player.x, PY);
        fx.draw(ctx);
        for (let i = 0; i < 3; i++) drawEmoji(ctx, i < lives ? '❤️' : '🤍', 22 + i * 24, 22, 18);
      },
    };
  }

  /* ======================================================
     2. Memory Match
     ====================================================== */
  function memoryMatch(level) {
    const W = 360, H = 420;
    const [cols, rows] = { 1: [4, 3], 2: [4, 4], 3: [5, 4] }[level];
    const ICONS = ['🎁', '🎄', '⛄', '🦌', '🔔', '⭐', '🍪', '🧦', '🎅', '🕯️'];
    const top = 44, pad = 12, gap = 8;
    const cw = (W - pad * 2 - gap * (cols - 1)) / cols;
    const ch = Math.min(cw * 1.25, (H - top - pad - gap * (rows - 1)) / rows);
    const gridH = rows * ch + gap * (rows - 1);
    const y0 = top + (H - top - pad - gridH) / 2;
    const pairs = (cols * rows) / 2;
    const fx = makeFx();
    let api, cards, first, second, lockT, misses, matches, time, winT;

    function updateScore(bonus = 0) {
      api.setScore(Math.max(0, matches * 100 - misses * 10) + bonus);
    }

    return {
      W, H,
      init(a) {
        api = a;
        const icons = ICONS.slice(0, pairs);
        const deck = shuffle([...icons, ...icons]);
        cards = deck.map((ic, i) => ({
          ic,
          x: pad + (i % cols) * (cw + gap),
          y: y0 + Math.floor(i / cols) * (ch + gap),
          flip: 0,
          up: false,
          matched: false,
        }));
        first = second = null;
        lockT = 0; misses = 0; matches = 0; time = 0; winT = -1;
        fx.clear();
      },
      pointer(type, x, y) {
        if (type !== 'down' || lockT > 0 || winT >= 0) return;
        const c = cards.find((c) => x >= c.x && x <= c.x + cw && y >= c.y && y <= c.y + ch);
        if (!c || c.up || c.matched) return;
        c.up = true;
        if (!first) { first = c; return; }
        second = c;
        if (first.ic === second.ic) {
          first.matched = second.matched = true;
          matches++;
          fx.burst(c.x + cw / 2, c.y + ch / 2, '#ffd166', 16);
          first = second = null;
          updateScore();
          if (matches === pairs) winT = 0.7;
        } else {
          misses++;
          lockT = 0.85;
          updateScore();
        }
      },
      update(dt) {
        time += dt;
        if (lockT > 0) {
          lockT -= dt;
          if (lockT <= 0) {
            first.up = second.up = false;
            first = second = null;
          }
        }
        for (const c of cards) c.flip = clamp(c.flip + (c.up ? 6 : -6) * dt, 0, 1);
        if (winT >= 0) {
          winT -= dt;
          if (winT < 0) {
            const bonus = Math.max(0, Math.round(300 - time * 4));
            updateScore(bonus);
            api.win(t('memory.win', { secs: Math.round(time), misses, bonus }));
          }
        }
        fx.update(dt);
      },
      draw(ctx) {
        drawNight(ctx, W, H);
        hudText(ctx, t('memory.pairs', { found: matches, total: pairs }), pad, 24);
        hudText(ctx, `⏱ ${Math.floor(time)} s`, W - pad, 24, 'right');

        for (const c of cards) {
          const sx = Math.max(0.02, Math.abs(Math.cos(c.flip * Math.PI)));
          const face = c.flip > 0.5;
          ctx.save();
          ctx.translate(c.x + cw / 2, c.y + ch / 2);
          ctx.scale(sx, 1);
          if (face) {
            ctx.fillStyle = c.matched ? '#fff3cf' : '#fdf7ea';
            roundRect(ctx, -cw / 2, -ch / 2, cw, ch, 10);
            ctx.fill();
            if (c.matched) {
              ctx.strokeStyle = '#f6c945';
              ctx.lineWidth = 3;
              ctx.stroke();
            }
            drawEmoji(ctx, c.ic, 0, 0, Math.min(cw, ch) * 0.55);
          } else {
            ctx.fillStyle = '#b3141f';
            roundRect(ctx, -cw / 2, -ch / 2, cw, ch, 10);
            ctx.fill();
            ctx.strokeStyle = 'rgba(246, 201, 69, 0.8)';
            ctx.lineWidth = 2;
            roundRect(ctx, -cw / 2 + 5, -ch / 2 + 5, cw - 10, ch - 10, 7);
            ctx.stroke();
            ctx.globalAlpha = 0.55;
            drawEmoji(ctx, '❄️', 0, 0, Math.min(cw, ch) * 0.4);
            ctx.globalAlpha = 1;
          }
          ctx.restore();
        }
        fx.draw(ctx);
      },
    };
  }

  /* ======================================================
     3. Flappy Sleigh
     ====================================================== */
  function flappySleigh(level) {
    const W = 360, H = 480, GROUND = 40, PW = 56;
    const gap = [0, 165, 142, 124][level];
    const speed = [0, 135, 160, 185][level];
    const spacing = [0, 215, 200, 190][level];
    const fx = makeFx();
    let api, s, pipes, scroll;

    function flap() {
      s.vy = -285;
      fx.burst(s.x - 24, s.y + 10, '#ffffff', 4, 60);
    }

    function crash() {
      fx.burst(s.x, s.y, '#ffd166', 20, 200);
      api.over(t('flappy.crash'));
    }

    function drawSleigh(ctx, x, y, angle) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      drawEmoji(ctx, '🎁', -17, -9, 14);
      drawEmoji(ctx, '🎅', 0, -14, 26);
      // body
      ctx.fillStyle = '#c1121f';
      ctx.beginPath();
      ctx.moveTo(-26, -6);
      ctx.lineTo(14, -6);
      ctx.quadraticCurveTo(26, -6, 23, 7);
      ctx.lineTo(-20, 7);
      ctx.quadraticCurveTo(-28, 4, -26, -6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f6c945';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-23, -1);
      ctx.lineTo(19, -1);
      ctx.stroke();
      // runners
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-22, 13);
      ctx.lineTo(18, 13);
      ctx.quadraticCurveTo(29, 13, 27, 4);
      ctx.moveTo(-14, 7); ctx.lineTo(-14, 13);
      ctx.moveTo(10, 7); ctx.lineTo(10, 13);
      ctx.stroke();
      ctx.restore();
    }

    function drawChimney(ctx, x, top) {
      const h = H - top;
      ctx.fillStyle = '#9c2f24';
      ctx.fillRect(x, top, PW, h);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let yy = top + 14, row = 0; yy < H; yy += 12, row++) {
        ctx.moveTo(x, yy);
        ctx.lineTo(x + PW, yy);
        for (let xx = x + (row % 2 ? 14 : 0); xx < x + PW; xx += 28) {
          ctx.moveTo(xx, yy);
          ctx.lineTo(xx, yy + 12);
        }
      }
      ctx.stroke();
      ctx.fillStyle = '#7a241b';
      ctx.fillRect(x - 5, top, PW + 10, 14);
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, x - 6, top - 6, PW + 12, 10, 5);
      ctx.fill();
    }

    function drawIce(ctx, x, bottom) {
      const g = ctx.createLinearGradient(x, 0, x + PW, 0);
      g.addColorStop(0, '#a9d8ff');
      g.addColorStop(1, '#5d93d6');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, PW, bottom - 12);
      ctx.fillStyle = '#e9f6ff';
      ctx.fillRect(x - 5, bottom - 14, PW + 10, 12);
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const ix = x - 3 + i * ((PW + 6) / 5);
        ctx.moveTo(ix, bottom - 3);
        ctx.lineTo(ix + 6, bottom + 6 + (i % 2) * 4);
        ctx.lineTo(ix + 12, bottom - 3);
      }
      ctx.fill();
    }

    return {
      W, H,
      init(a) {
        api = a;
        s = { x: 95, y: H / 2 - 30, vy: 0 };
        pipes = [];
        scroll = 0;
        fx.clear();
      },
      key(code, down) {
        if (down && (code === 'action' || code === 'up')) flap();
      },
      pointer(type) {
        if (type === 'down') flap();
      },
      update(dt) {
        scroll += speed * dt;
        s.vy = Math.min(s.vy + 880 * dt, 520);
        s.y += s.vy * dt;
        if (s.y < 16) { s.y = 16; s.vy = 0; }

        for (const p of pipes) p.x -= speed * dt;
        const last = pipes[pipes.length - 1];
        if (!last || last.x < W - spacing) {
          pipes.push({ x: W + 20, gy: rand(60 + gap / 2, H - GROUND - 30 - gap / 2), passed: false });
        }
        pipes = pipes.filter((p) => p.x > -PW - 20);

        for (const p of pipes) {
          if (!p.passed && p.x + PW < s.x - 20) {
            p.passed = true;
            api.addScore(1);
          }
          const top = p.gy - gap / 2 + 4;
          const bottom = p.gy + gap / 2;
          const hx1 = s.x - 20, hx2 = s.x + 20, hy1 = s.y - 16, hy2 = s.y + 12;
          if (hx2 > p.x + 3 && hx1 < p.x + PW - 3 && (hy1 < top || hy2 > bottom)) {
            crash();
            return;
          }
        }
        if (s.y + 13 > H - GROUND) crash();
        fx.update(dt);
      },
      draw(ctx) {
        drawNight(ctx, W, H);
        drawMoon(ctx, 290, 70, 24);

        // far rooftops (parallax)
        ctx.fillStyle = '#16204a';
        const off = (scroll * 0.3) % 90;
        for (let x = -off; x < W + 90; x += 90) {
          ctx.beginPath();
          ctx.moveTo(x, H - GROUND);
          ctx.lineTo(x, H - GROUND - 50);
          ctx.lineTo(x + 40, H - GROUND - 80);
          ctx.lineTo(x + 80, H - GROUND - 50);
          ctx.lineTo(x + 80, H - GROUND);
          ctx.fill();
          ctx.fillStyle = '#f6d36b';
          ctx.fillRect(x + 32, H - GROUND - 40, 14, 14);
          ctx.fillStyle = '#16204a';
        }

        for (const p of pipes) {
          drawIce(ctx, p.x, p.gy - gap / 2);
          drawChimney(ctx, p.x, p.gy + gap / 2);
        }

        drawSnowGround(ctx, W, H - GROUND, H);
        drawSleigh(ctx, s.x, s.y, clamp(s.vy / 700, -0.45, 0.6));
        fx.draw(ctx);
        hudText(ctx, String(api ? api.score() : 0), W / 2, 40, 'center', 34);
      },
    };
  }

  /* ======================================================
     4. Reindeer Train (snake)
     ====================================================== */
  function reindeerTrain(level) {
    const N = 18, C = 20, W = N * C, H = N * C;
    const interval = [0, 0.15, 0.115, 0.09][level]; // seconds per step
    const OBST = {
      1: [],
      2: [[8, 4], [9, 4], [8, 13], [9, 13]],
      3: [[4, 4], [5, 4], [12, 4], [13, 4], [4, 13], [5, 13], [12, 13], [13, 13], [8, 8], [9, 9]],
    }[level];
    const DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
    const fx = makeFx();
    // prev = where each reindeer was before the last step. Drawing slides
    // every reindeer from prev to its current square during the step, so
    // the train glides instead of jumping one square at a time.
    let api, snake, prev, facing, dir, queue, food, acc, swipe, clock;

    const isObstacle = (x, y) => OBST.some(([ox, oy]) => ox === x && oy === y);
    const onSnake = (x, y) => snake.some((s) => s.x === x && s.y === y);

    function placeFood() {
      let x, y, tries = 0;
      do {
        x = randInt(0, N - 1);
        y = randInt(0, N - 1);
      } while ((onSnake(x, y) || isObstacle(x, y)) && ++tries < 1000);
      food = { x, y, born: clock };
    }

    function turn(name) {
      const d = DIRS[name];
      if (!d) return;
      const lastDir = queue.length ? queue[queue.length - 1] : dir;
      if (d[0] === -lastDir[0] && d[1] === -lastDir[1]) return;
      if (d[0] === lastDir[0] && d[1] === lastDir[1]) return;
      if (queue.length < 3) queue.push(d);
    }

    function step() {
      if (queue.length) dir = queue.shift();
      const head = { x: snake[0].x + dir[0], y: snake[0].y + dir[1] };
      const eating = head.x === food.x && head.y === food.y;
      const body = eating ? snake : snake.slice(0, -1);
      const hitWall = head.x < 0 || head.y < 0 || head.x >= N || head.y >= N;
      if (hitWall || body.some((s) => s.x === head.x && s.y === head.y) || isObstacle(head.x, head.y)) {
        acc = interval; // freeze the drawing exactly on the squares
        prev = snake.map((s) => ({ ...s }));
        api.over(t(hitWall ? 'snake.fence' : 'snake.crash'));
        return false;
      }
      prev = snake.map((s) => ({ ...s }));
      snake.unshift(head);
      if (eating) {
        api.addScore(1);
        fx.burst(food.x * C + C / 2, food.y * C + C / 2, '#ff9f1c', 12, 120);
        placeFood();
      } else {
        snake.pop();
      }
      return true;
    }

    return {
      W, H,
      init(a) {
        api = a;
        snake = [{ x: 6, y: 9 }, { x: 5, y: 9 }, { x: 4, y: 9 }];
        prev = snake.map((s) => ({ ...s }));
        facing = snake.map(() => 1); // 1 = facing right, -1 = facing left
        dir = [1, 0];
        queue = [];
        acc = 0;
        clock = 0;
        placeFood();
        fx.clear();
      },
      key(code, down) {
        if (down) turn(code);
      },
      pointer(type, x, y) {
        if (type === 'down') {
          swipe = { x, y };
        } else if (type === 'up' && swipe) {
          const dx = x - swipe.x, dy = y - swipe.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) > 18) {
            turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
          }
          swipe = null;
        }
      },
      update(dt) {
        acc += dt;
        clock += dt;
        fx.update(dt);
        while (acc >= interval) {
          acc -= interval;
          if (!step()) return;
        }
      },
      draw(ctx) {
        for (let y = 0; y < N; y++) {
          for (let x = 0; x < N; x++) {
            ctx.fillStyle = (x + y) % 2 ? '#e1eaf9' : '#eef4fe';
            ctx.fillRect(x * C, y * C, C, C);
          }
        }
        for (const [ox, oy] of OBST) drawEmoji(ctx, '⛄', ox * C + C / 2, oy * C + C / 2, 19);

        // carrot: pops in when it appears, then bobs gently
        const grow = Math.min(1, (clock - food.born) / 0.25);
        drawEmoji(ctx, '🥕', food.x * C + C / 2, food.y * C + C / 2 + Math.sin(clock * 5) * 1.5,
          17 * (grow < 1 ? 0.4 + grow * 0.6 : 1));

        // smooth position of every reindeer: slide from prev to the current square
        const k = Math.min(1, acc / interval);
        const pts = snake.map((s, i) => {
          const from = prev[i] || s; // a new reindeer (after eating) starts where it is
          return {
            x: (from.x + (s.x - from.x) * k) * C + C / 2,
            y: (from.y + (s.y - from.y) * k) * C + C / 2,
            dx: s.x - from.x,
          };
        });

        // reins connecting the reindeer
        ctx.strokeStyle = '#8b5a2b';
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();

        while (facing.length < pts.length) facing.push(facing[facing.length - 1] || 1);
        for (let i = pts.length - 1; i >= 0; i--) {
          const p = pts[i];
          // turn around smoothly (the emoji is squeezed, then flipped) instead of snapping
          const target = p.dx > 0 ? 1 : p.dx < 0 ? -1 : facing[i] >= 0 ? 1 : -1;
          facing[i] += (target - facing[i]) * 0.25;
          if (Math.abs(target - facing[i]) < 0.02) facing[i] = target;

          // little walking bob, a bit out of step for each reindeer
          const bob = api && !api.done ? Math.sin(clock * 14 - i * 0.9) * 1.2 : 0;
          const size = i === 0 ? 22 : 18;
          ctx.save();
          ctx.translate(p.x, p.y + bob);
          ctx.scale(Math.max(0.15, Math.abs(facing[i])), 1);
          drawEmoji(ctx, '🦌', 0, 0, size, 0, facing[i] > 0); // the emoji faces left
          ctx.restore();
        }
        fx.draw(ctx);
      },
    };
  }

  /* ======================================================
     5. Elf Run
     ====================================================== */
  function elfRun(level) {
    const W = 480, H = 270, GY = 222;
    const OBS = [
      { e: '⛄', w: 24, h: 34, s: 40 },
      { e: '🎁', w: 24, h: 24, s: 28 },
      { e: '🎄', w: 24, h: 40, s: 46 },
    ];
    const fx = makeFx();
    let api, p, obstacles, speed, dist, nextGap, clock;

    function jump() {
      if (p.ground) {
        p.vy = -560;
        p.ground = false;
      }
    }

    function release() {
      if (p.vy < -220) p.vy = -220;
    }

    function hills(ctx, color, base, amp, offset) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) {
        const y = base + Math.sin((x + offset) / 90) * amp + Math.sin((x + offset) / 37) * amp * 0.4;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H);
      ctx.fill();
    }

    return {
      W, H,
      init(a) {
        api = a;
        p = { x: 70, y: GY, vy: 0, ground: true };
        obstacles = [];
        speed = [0, 250, 290, 330][level];
        dist = 0;
        nextGap = 320;
        clock = 0;
        fx.clear();
      },
      key(code, down) {
        if (code === 'action' || code === 'up') {
          if (down) jump(); else release();
        }
      },
      pointer(type) {
        if (type === 'down') jump();
        else if (type === 'up') release();
      },
      update(dt) {
        clock += dt;
        speed = Math.min(speed + dt * (4 + level * 2), 620);
        dist += speed * dt;
        api.setScore(Math.floor(dist / 25));

        p.vy += 1700 * dt;
        p.y += p.vy * dt;
        if (p.y >= GY) { p.y = GY; p.vy = 0; p.ground = true; }

        for (const o of obstacles) o.x -= speed * dt;
        obstacles = obstacles.filter((o) => o.x > -60);

        nextGap -= speed * dt;
        if (nextGap <= 0) {
          const kind = pick(OBS);
          const count = level >= 2 && Math.random() < 0.3 ? 2 : 1;
          for (let i = 0; i < count; i++) obstacles.push({ ...kind, x: W + 30 + i * (kind.w + 2) });
          nextGap = rand(270, 470) * (speed / 300) * (level === 3 ? 0.9 : 1);
        }

        for (const o of obstacles) {
          const overlapX = p.x + 9 > o.x - o.w / 2 + 3 && p.x - 9 < o.x + o.w / 2 - 3;
          const overlapY = p.y - 2 > GY - o.h + 4 && p.y - 32 < GY;
          if (overlapX && overlapY) {
            fx.burst(p.x, p.y - 18, '#ffffff', 18, 180);
            api.over(t('runner.bonk'));
            return;
          }
        }
        fx.update(dt);
      },
      draw(ctx) {
        drawNight(ctx, W, H);
        drawMoon(ctx, 400, 50, 20);
        hills(ctx, '#18234d', 160, 16, dist * 0.15);
        hills(ctx, '#22336b', 190, 12, dist * 0.35 + 300);
        drawSnowGround(ctx, W, GY, H);
        ctx.fillStyle = 'rgba(120, 150, 210, 0.35)';
        for (let x = -(dist % 60); x < W; x += 60) ctx.fillRect(x, GY + 14, 18, 2);

        for (const o of obstacles) drawEmoji(ctx, o.e, o.x, GY - o.s / 2 + 3, o.s);

        const bob = p.ground ? Math.sin(clock * 18) * 0.08 : -0.15;
        drawEmoji(ctx, '🧝', p.x, p.y - 20, 40, bob);
        fx.draw(ctx);
      },
    };
  }

  /* ======================================================
     6. Ornament Smash (breakout)
     ====================================================== */
  function ornamentSmash(level) {
    const W = 360, H = 480, TOP = 34;
    const rows = [0, 4, 5, 6][level];
    const cols = 7;
    const ROW_COLORS = ['#e63946', '#f6c945', '#2a9d8f', '#3a86ff', '#c77dff', '#ff8fab'];
    const fx = makeFx();
    let api, paddle, ball, orns, lives, speed, keys, targetX;

    function resetBall() {
      ball = { x: paddle.x, y: paddle.y - 16, vx: 0, vy: 0, r: 7, stuck: true };
    }

    function launchBall() {
      if (!ball.stuck) return;
      ball.stuck = false;
      const a = rand(-0.5, 0.5);
      ball.vx = Math.sin(a) * speed;
      ball.vy = -Math.cos(a) * speed;
    }

    // keep the ball at the current speed and never too flat
    function normalize() {
      const minVy = speed * 0.3;
      if (Math.abs(ball.vy) < minVy) ball.vy = (ball.vy < 0 ? -1 : 1) * minVy;
      const m = Math.hypot(ball.vx, ball.vy);
      ball.vx = (ball.vx / m) * speed;
      ball.vy = (ball.vy / m) * speed;
    }

    function step(h) {
      ball.x += ball.vx * h;
      ball.y += ball.vy * h;
      if (ball.x < ball.r) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); }
      if (ball.x > W - ball.r) { ball.x = W - ball.r; ball.vx = -Math.abs(ball.vx); }
      if (ball.y < TOP + ball.r) { ball.y = TOP + ball.r; ball.vy = Math.abs(ball.vy); }

      // paddle: the bounce angle depends on where the ball hits
      const ph = paddle.h / 2;
      if (ball.vy > 0 && ball.y + ball.r >= paddle.y - ph && ball.y - ball.r <= paddle.y + ph &&
          Math.abs(ball.x - paddle.x) <= paddle.w / 2 + ball.r) {
        const rel = clamp((ball.x - paddle.x) / (paddle.w / 2), -1, 1);
        speed = Math.min(speed + 5, 520);
        ball.vx = Math.sin(rel * 1.05) * speed;
        ball.vy = -Math.cos(rel * 1.05) * speed;
        ball.y = paddle.y - ph - ball.r;
      }

      for (const o of orns) {
        if (o.dead) continue;
        const dx = ball.x - o.x, dy = ball.y - o.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < o.r + ball.r) {
          const nx = dx / d, ny = dy / d;
          const dot = ball.vx * nx + ball.vy * ny;
          if (dot < 0) { ball.vx -= 2 * dot * nx; ball.vy -= 2 * dot * ny; }
          ball.x = o.x + nx * (o.r + ball.r);
          ball.y = o.y + ny * (o.r + ball.r);
          normalize();
          o.hp--;
          if (o.hp <= 0) {
            o.dead = true;
            api.addScore(10);
            fx.burst(o.x, o.y, o.color, 16, 180);
          } else {
            o.color = '#e63946';
            fx.burst(o.x, o.y, '#ffffff', 6, 100);
          }
          break;
        }
      }

      if (orns.every((o) => o.dead)) {
        const bonus = lives * 50;
        api.addScore(bonus);
        api.win(t('breakout.win', { bonus }));
        return false;
      }
      if (ball.y > H + ball.r) {
        lives--;
        if (lives <= 0) {
          api.over(t('breakout.out'));
          return false;
        }
        resetBall();
      }
      return true;
    }

    function drawOrnament(ctx, o) {
      ctx.fillStyle = '#d4af37';
      ctx.fillRect(o.x - 4, o.y - o.r - 4, 8, 6);
      const g = ctx.createRadialGradient(o.x - o.r * 0.35, o.y - o.r * 0.4, 1, o.x, o.y, o.r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.25, o.color);
      g.addColorStop(1, shade(o.color));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.fill();
      if (o.hp > 1) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    function shade(hex) {
      const n = parseInt(hex.slice(1), 16);
      const f = (v) => Math.round(v * 0.55);
      return `rgb(${f((n >> 16) & 255)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
    }

    function drawCandyCane(ctx, x, y, w, h) {
      ctx.save();
      roundRect(ctx, x - w / 2, y - h / 2, w, h, h / 2);
      ctx.clip();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - w / 2, y - h / 2, w, h);
      ctx.fillStyle = '#e63946';
      for (let sx = x - w / 2 - h; sx < x + w / 2; sx += 12) {
        ctx.beginPath();
        ctx.moveTo(sx, y + h / 2);
        ctx.lineTo(sx + 6, y + h / 2);
        ctx.lineTo(sx + 6 + h, y - h / 2);
        ctx.lineTo(sx + h, y - h / 2);
        ctx.fill();
      }
      ctx.restore();
    }

    return {
      W, H,
      init(a) {
        api = a;
        paddle = { x: W / 2, y: H - 40, w: 78, h: 12 };
        lives = 3;
        speed = [0, 270, 310, 350][level];
        keys = {};
        targetX = null;
        orns = [];
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const tough = level === 3 && r === 0;
            orns.push({
              x: 30 + c * 50 + (r % 2 ? 0 : 0),
              y: TOP + 40 + r * 38,
              r: 15,
              hp: tough ? 2 : 1,
              color: tough ? '#f6c945' : ROW_COLORS[r % ROW_COLORS.length],
              dead: false,
            });
          }
        }
        resetBall();
        fx.clear();
      },
      key(code, down) {
        keys[code] = down;
        if (down && (code === 'action' || code === 'up')) launchBall();
        if (down && (code === 'left' || code === 'right')) targetX = null;
      },
      pointer(type, x) {
        if (type === 'move' || type === 'down') targetX = x;
        if (type === 'down') launchBall();
      },
      update(dt) {
        if (keys.left) paddle.x -= 420 * dt;
        if (keys.right) paddle.x += 420 * dt;
        if (targetX !== null) paddle.x += (targetX - paddle.x) * Math.min(1, dt * 18);
        paddle.x = clamp(paddle.x, paddle.w / 2, W - paddle.w / 2);

        if (ball.stuck) {
          ball.x = paddle.x;
          ball.y = paddle.y - paddle.h / 2 - ball.r;
        } else {
          const steps = Math.ceil((speed * dt) / 4);
          for (let i = 0; i < steps; i++) if (!step(dt / steps)) break;
        }
        fx.update(dt);
      },
      draw(ctx) {
        drawNight(ctx, W, H);
        for (let i = 0; i < 3; i++) {
          ctx.globalAlpha = i < lives ? 1 : 0.2;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(18 + i * 20, 18, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (ball.stuck && api && !api.done) hudText(ctx, t('breakout.throw'), W / 2, H / 2 + 60, 'center', 14);

        for (const o of orns) if (!o.dead) drawOrnament(ctx, o);
        drawCandyCane(ctx, paddle.x, paddle.y, paddle.w, paddle.h);

        const g = ctx.createRadialGradient(ball.x - 2, ball.y - 2, 1, ball.x, ball.y, ball.r);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(1, '#b9cdf0');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
        ctx.fill();
        fx.draw(ctx);
      },
    };
  }

  /* ======================================================
     7. Snowman Splat (whack-a-mole)
     ====================================================== */
  function snowmanSplat(level) {
    const W = 360, H = 420, DURATION = 30;
    const upTime = [0, 1.15, 0.9, 0.7][level];
    const every = [0, 0.75, 0.6, 0.48][level];
    const santaChance = [0, 0.15, 0.2, 0.25][level];
    const fx = makeFx();
    let api, holes, timeLeft, spawnT;

    function rise(h) {
      if (!h.who) return 0;
      if (h.hit) return 1;
      if (h.t < 0.12) return h.t / 0.12;
      if (h.t > h.life - 0.12) return Math.max(0, (h.life - h.t) / 0.12);
      return 1;
    }

    function whack(h) {
      if (!h || !h.who || h.hit || rise(h) < 0.35) return;
      h.hit = true;
      h.hitT = 0;
      if (h.who === 'santa') {
        api.addScore(-20);
        fx.text(h.x, h.y - 70, t('whack.notSanta'), '#d62839');
      } else {
        api.addScore(10);
        fx.burst(h.x, h.y - 34, '#ffffff', 16, 170);
        fx.text(h.x, h.y - 70, '+10', '#1d3a7a');
      }
    }

    return {
      W, H,
      init(a) {
        api = a;
        holes = [];
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) holes.push({ x: 70 + c * 110, y: 150 + r * 100, who: null, t: 0, life: 0, hit: false, hitT: 0 });
        }
        timeLeft = DURATION;
        spawnT = 0.4;
        fx.clear();
      },
      pointer(type, x, y) {
        if (type !== 'down') return;
        whack(holes.find((h) => Math.abs(x - h.x) < 44 && y > h.y - 78 && y < h.y + 14));
      },
      key(code, down, e) {
        // keys 1–9 laid out like a number pad (7 8 9 = top row)
        if (!down || !e) return;
        const m = /^(Digit|Numpad)([1-9])$/.exec(e.code);
        if (!m) return;
        const n = Number(m[2]);
        const row = 2 - Math.floor((n - 1) / 3);
        const col = (n - 1) % 3;
        whack(holes[row * 3 + col]);
      },
      update(dt) {
        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          api.timeUp();
          return;
        }
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnT = every * rand(0.7, 1.3);
          const free = holes.filter((h) => !h.who);
          if (free.length) {
            const h = pick(free);
            h.who = Math.random() < santaChance ? 'santa' : 'snowman';
            h.t = 0;
            h.life = upTime * rand(0.85, 1.15);
            h.hit = false;
          }
        }
        for (const h of holes) {
          if (!h.who) continue;
          h.t += dt;
          if (h.hit) {
            h.hitT += dt;
            if (h.hitT > 0.35) h.who = null;
          } else if (h.t > h.life) {
            h.who = null;
          }
        }
        fx.update(dt);
      },
      draw(ctx) {
        drawNight(ctx, W, H);
        // snowy field, darker towards the front, with a soft hill line
        const g = ctx.createLinearGradient(0, 80, 0, H);
        g.addColorStop(0, '#f2f6ff');
        g.addColorStop(1, '#a9bde4');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 96);
        ctx.quadraticCurveTo(W * 0.3, 70, W * 0.6, 88);
        ctx.quadraticCurveTo(W * 0.85, 100, W, 84);
        ctx.lineTo(W, H);
        ctx.lineTo(0, H);
        ctx.fill();

        // timer bar
        hudText(ctx, `⏱ ${Math.ceil(timeLeft)} s`, 14, 26);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        roundRect(ctx, 90, 20, W - 104, 10, 5);
        ctx.fill();
        ctx.fillStyle = timeLeft < 6 ? '#ff6b6b' : '#ffd166';
        roundRect(ctx, 90, 20, (W - 104) * (timeLeft / DURATION), 10, 5);
        ctx.fill();

        for (const h of holes) {
          ctx.fillStyle = '#1d2b4f';
          ctx.beginPath();
          ctx.ellipse(h.x, h.y, 42, 13, 0, 0, Math.PI * 2);
          ctx.fill();

          const r = rise(h);
          if (r > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(h.x - 50, h.y - 120, 100, 120);
            ctx.clip();
            const squash = h.hit && h.who === 'snowman' ? 1 - Math.min(1, h.hitT / 0.35) * 0.5 : 1;
            ctx.translate(h.x, h.y + 32 - 66 * r);
            ctx.scale(1, squash);
            drawEmoji(ctx, h.who === 'santa' ? '🎅' : '⛄', 0, 0, 52);
            if (h.hit && h.who === 'santa') drawEmoji(ctx, '😠', 22, -22, 20);
            ctx.restore();
          }

          ctx.fillStyle = '#f4f8ff';
          ctx.beginPath();
          ctx.ellipse(h.x, h.y + 2, 46, 14, 0, 0, Math.PI);
          ctx.fill();
        }
        fx.draw(ctx);
      },
    };
  }

  /* ======================================================
     8. Gift Stack (tetris)
     ====================================================== */
  function giftStack(level) {
    const COLS = 10, ROWS = 20, C = 21, BX = 12, BY = 12;
    const W = BX * 2 + COLS * C + 110;
    const H = BY * 2 + ROWS * C;
    const SHAPES = {
      I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
      O: [[1, 1], [1, 1]],
      T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
      S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
      Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
      J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
      L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
    };
    const COLORS = { I: '#3a86ff', O: '#ffbe0b', T: '#8338ec', S: '#06d6a0', Z: '#e63946', J: '#ff006e', L: '#f4a261' };
    const baseInterval = [0, 0.8, 0.6, 0.45][level];
    const SOFT_DROP = 0.045; // seconds per row while ↓ is held
    const fx = makeFx();
    let api, board, piece, next, bag, dropT, lines, softDrop;

    function take() {
      if (!bag.length) bag = shuffle(Object.keys(SHAPES));
      return bag.pop();
    }

    function makePiece(type) {
      const m = SHAPES[type].map((r) => r.slice());
      return { type, m, x: Math.floor((COLS - m[0].length) / 2), y: type === 'I' ? -1 : 0 };
    }

    function collides(m, x, y) {
      for (let r = 0; r < m.length; r++) {
        for (let c = 0; c < m[r].length; c++) {
          if (!m[r][c]) continue;
          const bx = x + c, by = y + r;
          if (bx < 0 || bx >= COLS || by >= ROWS) return true;
          if (by >= 0 && board[by][bx]) return true;
        }
      }
      return false;
    }

    // rotate a square matrix clockwise
    const rotate = (m) => m.map((row, r) => row.map((_, c) => m[m.length - 1 - c][r]));

    function tryRotate() {
      const m = rotate(piece.m);
      for (const k of [0, -1, 1, -2, 2]) {
        if (!collides(m, piece.x + k, piece.y)) {
          piece.m = m;
          piece.x += k;
          return;
        }
      }
    }

    function move(dx) {
      if (!collides(piece.m, piece.x + dx, piece.y)) piece.x += dx;
    }

    function spawn() {
      piece = makePiece(next);
      next = take();
      if (collides(piece.m, piece.x, piece.y)) api.over(t('tetris.top'));
    }

    function lock() {
      for (let r = 0; r < piece.m.length; r++) {
        for (let c = 0; c < piece.m[r].length; c++) {
          if (!piece.m[r][c]) continue;
          const by = piece.y + r;
          if (by < 0) {
            api.over(t('tetris.top'));
            return;
          }
          board[by][piece.x + c] = COLORS[piece.type];
        }
      }
      let cleared = 0;
      for (let r = ROWS - 1; r >= 0; r--) {
        if (board[r].every(Boolean)) {
          board[r].forEach((col, c) => fx.burst(BX + c * C + C / 2, BY + r * C + C / 2, col, 3, 120));
          board.splice(r, 1);
          board.unshift(Array(COLS).fill(null));
          cleared++;
          r++;
        }
      }
      if (cleared) {
        lines += cleared;
        api.addScore([0, 100, 300, 500, 800][cleared]);
        if (cleared >= 2) fx.text(BX + (COLS * C) / 2, BY + 200, cleared === 4 ? t('tetris.four') : t('tetris.cleared', { n: cleared }), '#ffd166');
      }
      spawn();
    }

    const speedLevel = () => Math.floor(lines / 8);
    const interval = () => Math.max(0.07, baseInterval * Math.pow(0.85, speedLevel()));

    function ghostY() {
      let y = piece.y;
      while (!collides(piece.m, piece.x, y + 1)) y++;
      return y;
    }

    function drawMatrix(ctx, m, ox, oy, size, color) {
      m.forEach((row, r) => row.forEach((v, c) => {
        if (v && oy + r * size >= BY - 0.1) drawGift(ctx, ox + c * size, oy + r * size, size, size, color);
      }));
    }

    return {
      W, H,
      init(a) {
        api = a;
        board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
        bag = [];
        next = take();
        lines = 0;
        dropT = 0;
        softDrop = false;
        fx.clear();
        spawn();
      },
      key(code, down) {
        if (code === 'down') {
          // Starting a soft drop: throw away the time saved up for the next
          // normal step, otherwise it would all be spent at soft-drop speed
          // in one frame and the piece would jump many rows at once.
          if (down && !softDrop) dropT = SOFT_DROP;
          softDrop = down;
        }
        if (!down || api.done) return;
        if (code === 'left') move(-1);
        else if (code === 'right') move(1);
        else if (code === 'up') tryRotate();
        else if (code === 'action') {
          const gy = ghostY();
          api.addScore((gy - piece.y) * 2);
          piece.y = gy;
          lock();
          dropT = 0;
        }
      },
      update(dt) {
        dropT += dt;
        const iv = softDrop ? Math.min(SOFT_DROP, interval()) : interval();
        while (dropT >= iv && !api.done) {
          dropT -= iv;
          if (!collides(piece.m, piece.x, piece.y + 1)) {
            piece.y++;
            if (softDrop) api.addScore(1);
          } else {
            lock();
          }
        }
        fx.update(dt);
      },
      draw(ctx) {
        drawNight(ctx, W, H);

        ctx.fillStyle = 'rgba(5, 10, 30, 0.8)';
        roundRect(ctx, BX - 4, BY - 4, COLS * C + 8, ROWS * C + 8, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let c = 1; c < COLS; c++) { ctx.moveTo(BX + c * C, BY); ctx.lineTo(BX + c * C, BY + ROWS * C); }
        for (let r = 1; r < ROWS; r++) { ctx.moveTo(BX, BY + r * C); ctx.lineTo(BX + COLS * C, BY + r * C); }
        ctx.stroke();

        board.forEach((row, r) => row.forEach((col, c) => {
          if (col) drawGift(ctx, BX + c * C, BY + r * C, C, C, col);
        }));

        if (piece) {
          // ghost: where the piece will land
          const gy = ghostY();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.lineWidth = 1.5;
          piece.m.forEach((row, r) => row.forEach((v, c) => {
            if (v && gy + r >= 0) ctx.strokeRect(BX + (piece.x + c) * C + 2, BY + (gy + r) * C + 2, C - 4, C - 4);
          }));
          drawMatrix(ctx, piece.m, BX + piece.x * C, BY + piece.y * C, C, COLORS[piece.type]);
        }

        // side bar
        const sx = BX + COLS * C + 18;
        hudText(ctx, t('tetris.next'), sx, BY + 12, 'left', 13);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        roundRect(ctx, sx - 4, BY + 24, 90, 74, 8);
        ctx.fill();
        if (next) {
          const m = SHAPES[next];
          const size = 16;
          const used = m.filter((row) => row.some(Boolean));
          const firstRow = m.findIndex((row) => row.some(Boolean));
          const width = Math.max(...used.map((row) => row.lastIndexOf(1) + 1));
          const minCol = Math.min(...used.map((row) => row.indexOf(1)));
          const ox = sx - 4 + (90 - (width - minCol) * size) / 2 - minCol * size;
          const oy = BY + 24 + (74 - used.length * size) / 2 - firstRow * size;
          m.forEach((row, r) => row.forEach((v, c) => {
            if (v) drawGift(ctx, ox + c * size, oy + r * size, size, size, COLORS[next]);
          }));
        }
        hudText(ctx, t('tetris.lines'), sx, BY + 130, 'left', 13);
        hudText(ctx, String(lines || 0), sx, BY + 154, 'left', 22);
        hudText(ctx, t('tetris.speed'), sx, BY + 192, 'left', 13);
        hudText(ctx, String(speedLevel() + 1), sx, BY + 216, 'left', 22);
        fx.draw(ctx);
      },
    };
  }

  /* ======================================================
     Game list
     ====================================================== */
  const ARROWS = [
    { code: 'left', label: '◀', name: 'ctrl.left', repeat: true },
    { code: 'up', label: '⟳', name: 'ctrl.rotate' },
    { code: 'down', label: '▼', name: 'ctrl.faster' },
    { code: 'right', label: '▶', name: 'ctrl.right', repeat: true },
    { code: 'action', label: '⤓', name: 'ctrl.drop' },
  ];

  const DPAD = [
    { code: 'up', label: '▲', name: 'ctrl.up' },
    { code: 'left', label: '◀', name: 'ctrl.left' },
    { code: 'down', label: '▼', name: 'ctrl.down' },
    { code: 'right', label: '▶', name: 'ctrl.right' },
  ];

  // name, blurb and help are read from i18n.js in the current language
  function gameDef(id, icon, create, extra = {}) {
    return {
      icon,
      create,
      ...extra,
      get name() { return t(`game.${id}.name`); },
      get blurb() { return t(`game.${id}.blurb`); },
      get help() { return t(`game.${id}.help`); },
    };
  }

  const GAMES = {
    catch: gameDef('catch', '🎁', giftCatcher),
    memory: gameDef('memory', '🃏', memoryMatch),
    flappy: gameDef('flappy', '🛷', flappySleigh),
    snake: gameDef('snake', '🦌', reindeerTrain, { controls: DPAD, controlsClass: 'dpad' }),
    runner: gameDef('runner', '🧝', elfRun),
    breakout: gameDef('breakout', '🎄', ornamentSmash),
    whack: gameDef('whack', '⛄', snowmanSplat),
    tetris: gameDef('tetris', '🎀', giftStack, { controls: ARROWS }),
  };

  /* ======================================================
     Game shell: canvas, score, start / game-over screens
     ====================================================== */
  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    Space: 'action', Enter: 'action',
  };

  const bestKey = (id, level) => `advent-best-${id}-${level}`;

  function getBest(id, level) {
    try { return Number(localStorage.getItem(bestKey(id, level))) || 0; }
    catch { return 0; }
  }

  function setBest(id, level, value) {
    try { localStorage.setItem(bestKey(id, level), String(value)); }
    catch { /* ignore */ }
  }

  function el(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function launch(container, id, level) {
    const def = GAMES[id];
    const game = def.create(level);
    const res = Math.min(3, (window.devicePixelRatio || 1) * 1.5);
    const canHover = window.matchMedia('(hover: hover)').matches;

    let best = getBest(id, level);
    let score = 0;
    let state = 'ready';
    let endedAt = 0;
    let raf = 0;
    let last = 0;
    let api;

    /* ----- DOM ----- */
    container.replaceChildren();
    const root = el('div', 'game');

    const hud = el('div', 'game-hud');
    const scoreEl = el('b', null, '0');
    const bestEl = el('b', null, String(best));
    const s1 = el('span', null, t('hud.score'));
    const s2 = el('span', null, t('hud.best'));
    s1.appendChild(scoreEl);
    s2.appendChild(bestEl);
    hud.append(s1, s2);

    const stage = el('div', 'game-stage');
    stage.style.width = `min(100%, calc(54vh * ${game.W / game.H}))`;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(game.W * res);
    canvas.height = Math.round(game.H * res);
    canvas.tabIndex = -1;
    canvas.setAttribute('aria-label', def.name);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(res, 0, 0, res, 0, 0);
    const overlay = el('div', 'game-overlay');
    stage.append(canvas, overlay);

    root.append(hud, stage);

    if (def.controls) {
      const pad = el('div', `game-touch ${def.controlsClass || ''}`);
      def.controls.forEach((c) => {
        const b = el('button', 'touch-btn', c.label);
        b.type = 'button';
        b.setAttribute('aria-label', t(c.name));
        if (def.controlsClass === 'dpad') b.style.gridArea = c.code;
        let timer = null;
        const press = (e) => {
          e.preventDefault();
          if (state !== 'playing') return;
          game.key?.(c.code, true);
          if (c.repeat) {
            timer = setTimeout(function again() {
              if (state === 'playing') game.key?.(c.code, true);
              timer = setTimeout(again, 85);
            }, 260);
          }
        };
        const release = () => {
          clearTimeout(timer);
          timer = null;
          if (state === 'playing') game.key?.(c.code, false);
        };
        b.addEventListener('pointerdown', press);
        b.addEventListener('pointerup', release);
        b.addEventListener('pointerleave', release);
        b.addEventListener('pointercancel', release);
        pad.appendChild(b);
      });
      root.appendChild(pad);
    }

    root.appendChild(el('p', 'game-help', def.help));
    container.appendChild(root);

    /* ----- screens ----- */
    function showOverlay(parts, buttonText) {
      overlay.replaceChildren();
      parts.forEach((p) => overlay.appendChild(p));
      const btn = el('button', 'btn btn-primary', buttonText);
      btn.type = 'button';
      btn.addEventListener('click', startRound);
      overlay.appendChild(btn);
      if (canHover) overlay.appendChild(el('span', 'game-key-hint', t('game.pressSpace')));
      overlay.hidden = false;
      btn.focus({ preventScroll: true });
    }

    function showStart() {
      showOverlay([
        el('div', 'big', def.icon),
        el('h3', null, t('game.levelTitle', { name: def.name, level })),
        el('p', null, def.help),
      ], t('game.play'));
    }

    function showEnd(kind, msg, isBest) {
      const title = t(kind === 'win' ? 'game.win' : kind === 'time' ? 'game.timeUp' : 'game.over');
      const parts = [el('h3', null, title)];
      if (msg && kind !== 'time') parts.push(el('p', null, msg));
      parts.push(el('div', 'final-score', String(score)));
      parts.push(el('p', null, isBest && score > 0 ? t('game.newBest') : t('game.best', { best })));
      showOverlay(parts, t('game.again'));
    }

    function updateHud() {
      scoreEl.textContent = String(score);
      bestEl.textContent = String(best);
    }

    /* ----- rounds ----- */
    function makeApi() {
      const a = {
        level,
        done: false,
        score: () => score,
        addScore(n) { if (!a.done) { score = Math.max(0, score + n); updateHud(); } },
        setScore(n) { if (!a.done) { score = Math.max(0, n); updateHud(); } },
        over(msg) { finish('over', msg); },
        win(msg) { finish('win', msg); },
        timeUp(msg) { finish('time', msg); },
      };
      return a;
    }

    function startRound() {
      api = makeApi();
      score = 0;
      updateHud();
      game.init(api);
      state = 'playing';
      overlay.hidden = true;
      canvas.focus({ preventScroll: true });
    }

    function finish(kind, msg) {
      if (api.done) return;
      api.done = true;
      state = 'over';
      endedAt = performance.now();
      const isBest = score > best;
      if (isBest) {
        best = score;
        setBest(id, level, best);
      }
      updateHud();
      showEnd(kind, msg, isBest);
    }

    /* ----- input ----- */
    function onKey(e) {
      if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      const code = KEYMAP[e.code];
      const isDigit = /^(Digit|Numpad)[1-9]$/.test(e.code);
      if (!code && !isDigit) return;
      e.preventDefault();
      const down = e.type === 'keydown';
      if (state !== 'playing') {
        if (down && !e.repeat && code === 'action' && performance.now() - endedAt > 600) startRound();
        return;
      }
      game.key?.(code || e.code, down, e);
    }

    function toLocal(e) {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) * game.W) / r.width, ((e.clientY - r.top) * game.H) / r.height];
    }

    function onPointer(e) {
      if (state !== 'playing') return;
      const type = { pointerdown: 'down', pointermove: 'move', pointerup: 'up', pointercancel: 'up' }[e.type];
      if (type === 'down') {
        e.preventDefault();
        try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      const [x, y] = toLocal(e);
      game.pointer?.(type, x, y);
    }

    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((t) => canvas.addEventListener(t, onPointer));

    /* ----- loop ----- */
    function frame(now) {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      if (state === 'playing') game.update(dt);
      game.draw(ctx);
      raf = requestAnimationFrame(frame);
    }

    // draw a first scene behind the start screen
    api = makeApi();
    api.done = true;
    game.init(api);
    showStart();
    raf = requestAnimationFrame(frame);

    return {
      stop() {
        cancelAnimationFrame(raf);
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('keyup', onKey);
        container.replaceChildren();
      },
    };
  }

  window.AdventGames = { GAMES, launch, getBest };
})();
