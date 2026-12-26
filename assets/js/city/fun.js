// Луна-парк «Разгон»: игровые автоматы для веселья, с рейтингом класса.
// Пять игр: Башня байтов, Бит-бегун, Кабель-змейка, Бей глюков, Ловец битов.
// Очки уходят в общий рейтинг (tools/leaderboard.gs, «урок» fun), рекорды видно на доске и на дирижабле.
(function () {
  "use strict";
  const A = window.CityArt, City = window.City;
  const root = document.querySelector("[data-city]");
  if (!root || !City || !City.world) return;
  const S = City.S, SND = City.sound;
  const W = 240, H = 360;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n) => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const hsl = (h, s, l) => `hsl(${Math.round(((h % 360) + 360) % 360)} ${s}% ${l}%)`;
  S.fun = S.fun || {};
  if (S.arcade && !S.fun.catch) S.fun.catch = S.arcade; // старый рекорд «Ловца битов»

  // текст пиксельным шрифтом с увеличением: al = "c" по центру, "r" справа
  function txt(g, s, x, y, c, k, al, sh) {
    k = k || 1; s = String(s);
    const w = A.textW(s) * k, X = al === "c" ? x - w / 2 : al === "r" ? x - w : x;
    g.save(); g.translate(Math.round(X), Math.round(y)); g.scale(k, k); A.text(g, s, 0, 0, c, sh); g.restore();
  }
  function spr(g, name, x, y, flip) { // спрайт ногами в (x, y)
    const c = A.sprite(name);
    if (!c) return null;
    const dx = Math.round(x - c.width / 2), dy = Math.round(y - c.height);
    if (flip) { g.save(); g.translate(dx + c.width, dy); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore(); } else g.drawImage(c, dx, dy);
    return c;
  }
  function boom(st, x, y, cols, n, sp) {
    for (let i = 0; i < (n || 14); i++) { const a = Math.random() * 6.28, v = rnd(30, sp || 120); st.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: rnd(0.4, 0.9), c: pick(cols) }); }
  }
  function stepParts(st, dt, grav) {
    for (let i = st.parts.length - 1; i >= 0; i--) { const p = st.parts[i]; p.life -= dt; if (p.life <= 0) { st.parts.splice(i, 1); continue; } p.vy += (grav == null ? 260 : grav) * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  }
  function drawParts(g, st, oy) { st.parts.forEach((p) => { g.globalAlpha = Math.min(1, p.life * 2); g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y + (oy || 0)), 2, 2); }); g.globalAlpha = 1; }
  function pop(st, text, x, y, c) { st.pops.push({ text, x, y, c: c || "#ffe066", life: 0.9 }); }
  function drawPops(g, st, dt) {
    for (let i = st.pops.length - 1; i >= 0; i--) { const p = st.pops[i]; p.life -= dt; p.y -= 22 * dt; if (p.life <= 0) { st.pops.splice(i, 1); continue; } g.globalAlpha = Math.min(1, p.life * 2); txt(g, p.text, p.x, p.y, p.c, 1, "c", "#000000"); }
    g.globalAlpha = 1;
  }

  // =====================================================================
  // 1. Башня байтов: блок ездит туда-сюда, нажми, чтобы уронить. Что не попало, отрезается.
  // =====================================================================
  const stack = {
    id: "stack", title: "Башня байтов", max: 3000,
    desc: "Строй башню до самого космоса! Блок ездит туда-сюда: нажми, чтобы он упал на башню. Что свесилось, отрежется. Попадёшь точно три раза подряд, и блок снова станет шире.",
    keys: "Пробел, Enter или щелчок мышью: уронить блок", touch: "Нажми на экран: уронить блок",
    start() {
      const hue = Math.random() * 360;
      return { blocks: [{ x: 60, w: 120 }], cur: null, speed: 80, cam: 0, score: 0, combo: 0, falls: [], parts: [], pops: [], hue, dying: 0, shake: 0, t: 0, flash: 0 };
    },
    BH: 14, BASE: 318,
    next(st) {
      const n = st.blocks.length, top = st.blocks[n - 1], fromLeft = n % 2 === 1;
      st.cur = { x: fromLeft ? -24 : W - top.w + 24, w: top.w, dir: fromLeft ? 1 : -1 };
      st.speed = Math.min(250, 80 + n * 4.2);
    },
    step(st, dt, api) {
      st.t += dt;
      if (!st.cur && !st.dying) this.next(st);
      if (st.cur) {
        const c = st.cur;
        c.x += c.dir * st.speed * dt;
        if (c.x > W - c.w + 30) { c.x = W - c.w + 30; c.dir = -1; }
        if (c.x < -30) { c.x = -30; c.dir = 1; }
      }
      const want = Math.max(0, (st.blocks.length + 1) * this.BH - 190);
      st.cam += (want - st.cam) * Math.min(1, dt * 5);
      st.falls.forEach((f) => { f.vy += 700 * dt; f.y += f.vy * dt; f.x += f.vx * dt; });
      st.falls = st.falls.filter((f) => f.y < st.cam + H + 60);
      stepParts(st, dt);
      if (st.shake > 0) st.shake -= dt;
      if (st.flash > 0) st.flash -= dt;
      if (st.dying) { st.dying -= dt; if (st.dying <= 0) { st.dying = 0; api.over(); } }
    },
    input(st, ev, api) {
      if (ev.type !== "press" || !st.cur || st.dying) return;
      const c = st.cur, n = st.blocks.length, top = st.blocks[n - 1];
      const yTop = this.BASE - (n + 1) * this.BH;
      const left = Math.max(c.x, top.x), right = Math.min(c.x + c.w, top.x + top.w), ov = right - left;
      st.cur = null;
      if (ov <= 0) { // промах: блок падает целиком
        st.falls.push({ x: c.x, w: c.w, y: yTop, vy: 0, vx: c.dir * 40, h: this.hue(st, n) });
        st.dying = 0.9; st.shake = 0.35; SND.play("bad");
        return;
      }
      const diff = c.x - top.x;
      if (Math.abs(diff) < 3.5) { // точно!
        st.combo++;
        let w = top.w;
        if (st.combo >= 3) w = Math.min(120, w + 8);
        const x = top.x - (w - top.w) / 2;
        st.blocks.push({ x: Math.max(0, Math.min(W - w, x)), w });
        st.score += 2;
        st.flash = 0.25;
        boom(st, top.x + top.w / 2, yTop + st.cam + 7, ["#ffffff", "#ffe066", hsl(this.hue(st, n), 90, 70)], 18);
        pop(st, st.combo >= 3 ? "ТОЧНО! ШИРЕ!" : "ТОЧНО! X" + st.combo, W / 2, yTop + st.cam - 10, "#ffe066");
        SND.tone(523 * Math.pow(1.06, Math.min(12, st.combo * 2)), 0.12, "square", 0.05);
      } else {
        st.combo = 0;
        st.blocks.push({ x: left, w: ov });
        const fx = diff > 0 ? right : c.x;
        st.falls.push({ x: fx, w: c.w - ov, y: yTop, vy: -40, vx: diff > 0 ? 50 : -50, h: this.hue(st, n) });
        st.score += 1;
        SND.tone(330 + n * 6, 0.06, "triangle", 0.06);
      }
      const nn = st.blocks.length - 1;
      if (nn % 8 === 0) { pop(st, "+1 БАЙТ!", W / 2, yTop + st.cam - 24, "#5cf29a"); SND.play("coin"); }
      api.score(st.score);
    },
    hue(st, n) { return st.hue + n * 9; },
    draw(g, st) {
      const n = st.blocks.length, alt = Math.min(1, n / 60);
      // небо темнеет с высотой: день, закат, космос
      const sky = n < 20 ? A.mix("#7ec8ff", "#ff9a6b", n / 20) : n < 40 ? A.mix("#ff9a6b", "#2a1a5a", (n - 20) / 20) : A.mix("#2a1a5a", "#05060f", Math.min(1, (n - 40) / 20));
      const sky2 = A.shade(sky, 1.25);
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, sky); gr.addColorStop(1, sky2);
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      if (n > 24) for (let i = 0; i < 60; i++) { const sx = (i * 97) % W, sy = ((i * 61 + st.cam * 0.2) % H); g.fillStyle = `rgba(255,255,255,${Math.min(1, (n - 24) / 16) * (0.4 + (i % 3) * 0.2)})`; g.fillRect(sx, sy, 1, 1); }
      if (n > 8 && n < 40) for (let i = 0; i < 4; i++) { const cx = ((i * 83 + st.t * (6 + i * 2)) % (W + 60)) - 30, cy = ((i * 140 + st.cam * 0.5) % (H + 40)) - 20; g.fillStyle = "rgba(255,255,255,0.55)"; g.fillRect(cx, cy, 30, 6); g.fillRect(cx + 6, cy - 4, 16, 4); }
      const oy = st.cam;
      // город внизу
      g.fillStyle = "#2a3550"; for (let i = 0; i < 9; i++) { const bw = 22 + (i * 7) % 12, bh = 20 + (i * 29) % 40; g.fillRect(i * 28, this.BASE + oy - bh + 4, bw, bh); }
      g.fillStyle = "#3f8f4c"; g.fillRect(0, this.BASE + oy, W, H);
      g.fillStyle = "#2f733c"; g.fillRect(0, this.BASE + oy, W, 2);
      // башня
      st.blocks.forEach((b, i) => this.block(g, b.x, this.BASE - (i + 1) * this.BH + oy, b.w, this.hue(st, i), i));
      st.falls.forEach((f) => this.block(g, f.x, f.y + oy, f.w, f.h, -1, 0.85));
      if (st.cur) {
        const y = this.BASE - (n + 1) * this.BH + oy;
        g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(Math.round(st.cur.x), Math.round(y + this.BH), st.cur.w, 3);
        this.block(g, st.cur.x, y, st.cur.w, this.hue(st, n), n);
      }
      drawParts(g, st);
      if (st.flash > 0) { g.fillStyle = `rgba(255,255,255,${st.flash})`; g.fillRect(0, 0, W, H); }
      txt(g, st.score, W / 2, 16, "#ffffff", 4, "c", "rgba(0,0,0,0.5)");
      txt(g, "ЭТАЖ " + (n - 1) + (alt >= 1 ? "  КОСМОС!" : ""), W / 2, 42, "rgba(255,255,255,0.8)", 1, "c");
    },
    block(g, x, y, w, h, i, alpha) {
      x = Math.round(x); y = Math.round(y);
      if (alpha) g.globalAlpha = alpha;
      g.fillStyle = hsl(h, 70, 42); g.fillRect(x, y, w, this.BH);
      g.fillStyle = hsl(h, 75, 56); g.fillRect(x, y, w, this.BH - 3);
      g.fillStyle = hsl(h, 85, 72); g.fillRect(x, y, w, 2);
      g.fillStyle = hsl(h, 70, 36); g.fillRect(x + w - 2, y, 2, this.BH);
      if (i > 0) { const b = i.toString(2); if (A.textW(b) + 4 < w) A.text(g, b, x + Math.round(w / 2 - A.textW(b) / 2), y + 4, hsl(h, 60, 28)); }
      g.globalAlpha = 1;
    },
  };

  // =====================================================================
  // 2. Бит-бегун: бесконечный бег по шине данных. Прыгай через глюков, файрволы и дыры.
  // =====================================================================
  const run = {
    id: "run", title: "Бит-бегун", max: 200000,
    desc: "Бит бежит по шине данных, и она всё быстрее! Прыгай через глюков и стены файрвола, не падай в дыры, собирай биты. В воздухе можно прыгнуть ещё раз. Держи кнопку дольше, и прыжок выше.",
    keys: "Пробел, ↑ или W: прыжок (второй раз в воздухе: двойной прыжок)", touch: "Нажми на экран: прыжок. Нажми ещё раз в воздухе: двойной прыжок",
    G: 296,
    start() { return { x: 58, y: this.G, vy: 0, ground: true, jumps: 0, hold: false, t: 0, v: 150, dist: 0, coins: 0, score: 0, obs: [], bits: [], gaps: [], nextAt: 260, parts: [], pops: [], dead: 0, walk: 0, shake: 0 }; },
    step(st, dt, api) {
      if (st.dead) { st.dead -= dt; stepParts(st, dt); if (st.dead <= 0) { st.dead = 0; api.over(); } return; }
      st.t += dt;
      st.v = Math.min(380, 150 + st.t * 4.2);
      const dx = st.v * dt;
      st.dist += dx;
      // игрок
      const overGap = st.gaps.some((gp) => st.x > gp.x + 4 && st.x < gp.x + gp.w - 4);
      const grav = st.hold && st.vy < 0 ? 900 : 1700;
      st.vy += grav * dt; st.y += st.vy * dt;
      if (st.y >= this.G && !overGap && st.y - st.vy * dt <= this.G + 2) { if (!st.ground && st.vy > 300) boom(st, st.x, this.G, ["#c9a35a", "#ffffff"], 5, 50); st.y = this.G; st.vy = 0; st.ground = true; st.jumps = 0; }
      else if (st.y > this.G + 1) st.ground = false;
      if (st.y > H + 40) return this.die(st, api);
      if (st.ground) st.walk += dt * (st.v / 18);
      // мир едет
      [st.obs, st.bits, st.gaps].forEach((L) => L.forEach((o) => (o.x -= dx)));
      st.obs = st.obs.filter((o) => o.x > -40); st.bits = st.bits.filter((o) => o.x > -20 && !o.got); st.gaps = st.gaps.filter((o) => o.x + o.w > -10);
      // новые препятствия
      st.nextAt -= dx;
      if (st.nextAt <= 0) this.spawn(st);
      // столкновения
      const px0 = st.x - 7, px1 = st.x + 7, py0 = st.y - 20, py1 = st.y - 2;
      for (const o of st.obs) {
        if (px1 > o.x + 3 && px0 < o.x + o.w - 3 && py1 > o.y - o.h + 3 && py0 < o.y - 2) return this.die(st, api);
      }
      for (const b of st.bits) {
        if (!b.got && Math.abs(b.x - st.x) < 12 && Math.abs(b.y - (st.y - 12)) < 14) { b.got = true; st.coins++; SND.tone(988 + (st.coins % 5) * 80, 0.06, "square", 0.04); boom(st, b.x, b.y, ["#ffe066", "#ffffff"], 6, 60); }
      }
      stepParts(st, dt);
      const sc = Math.floor(st.dist / 20) + st.coins * 5;
      if (Math.floor(sc / 100) > Math.floor(st.score / 100)) { pop(st, sc - (sc % 100) + "!", W / 2, 70, "#5cf29a"); SND.play("coin"); }
      if (sc !== st.score) { st.score = sc; api.score(sc); }
    },
    spawn(st) {
      const d = Math.min(1, st.t / 70), x = W + 20;
      const r = Math.random();
      let gapAfter = rnd(150, 260) * (1 - d * 0.35) + st.v * 0.35;
      if (st.t > 18 && r < 0.18 + d * 0.12) { // дыра в шине
        const w = rnd(34, 46 + d * 34); st.gaps.push({ x, w });
        for (let i = 0; i < 3; i++) st.bits.push({ x: x + w / 2 + (i - 1) * 14, y: this.G - 52 - (i === 1 ? 10 : 0) });
        gapAfter += w;
      } else if (r < 0.48) { // глюк на земле
        st.obs.push({ x, y: this.G, w: 20, h: 22, k: "glitch" });
        if (st.t > 30 && Math.random() < 0.35) st.obs.push({ x: x + 26, y: this.G, w: 20, h: 22, k: "glitch" });
      } else if (r < 0.72) { // стена файрвола
        const hh = Math.random() < 0.3 + d * 0.4 ? 36 : 22;
        st.obs.push({ x, y: this.G, w: 16, h: hh, k: "wall" });
        st.bits.push({ x: x + 8, y: this.G - hh - 22 });
      } else { // вирус летит низко (перепрыгни) или высоко (не прыгай под ним)
        const hy = Math.random() < 0.55 ? this.G - 10 : this.G - 50;
        st.obs.push({ x, y: hy, w: 18, h: 14, k: "virus", ph: Math.random() * 6 });
        if (hy < this.G - 30) for (let i = 0; i < 3; i++) st.bits.push({ x: x + i * 14, y: this.G - 14 });
      }
      if (Math.random() < 0.35) for (let i = 0; i < 4; i++) st.bits.push({ x: x + gapAfter * 0.5 + i * 13, y: this.G - 14 - Math.sin((i / 3) * Math.PI) * 30 });
      st.nextAt = gapAfter;
    },
    die(st, api) {
      st.dead = 0.9; SND.play("bad"); SND.play("boom");
      boom(st, st.x, st.y - 12, ["#ffe066", "#ff6b6b", "#ffffff", "#8fdcff"], 30, 160);
    },
    input(st, ev) {
      if (st.dead) return;
      if (ev.type === "press" || (ev.type === "dir" && ev.d === "u")) {
        st.hold = true;
        if (st.ground) { st.vy = -440; st.ground = false; st.jumps = 1; SND.tone(440, 0.08, "square", 0.04, 880); }
        else if (st.jumps < 2) { st.vy = -380; st.jumps = 2; SND.tone(660, 0.08, "square", 0.04, 1200); boom(st, st.x, st.y, ["#8fdcff", "#ffffff"], 6, 50); }
      }
      if (ev.type === "release") st.hold = false;
    },
    draw(g, st) {
      const night = Math.min(1, st.t / 90);
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, A.mix("#4aa8ff", "#0b0f2a", night)); gr.addColorStop(1, A.mix("#bfe6ff", "#3a2a6e", night));
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      if (night > 0.3) for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${(night - 0.3) * 1.2})`; g.fillRect((i * 71) % W, (i * 37) % 150, 1, 1); }
      // луна-солнце
      g.fillStyle = A.mix("#fff3b0", "#e8eef5", night); g.beginPath(); g.arc(190, 60, 16, 0, 7); g.fill();
      // дальние башни
      const layer = (k, col, hmin, hmax, wnd) => {
        const off = (st.dist * k) % 40;
        for (let i = -1; i < 8; i++) {
          const seed = Math.floor((st.dist * k) / 40) + i, h = hmin + (A.hash(seed, 3, k * 10) * (hmax - hmin)) | 0, x = i * 40 - off, bw = 30 + (A.hash(seed, 5, 1) * 10) | 0;
          g.fillStyle = col; g.fillRect(Math.round(x), this.G - h, bw, h);
          if (wnd) for (let yy = this.G - h + 6; yy < this.G - 6; yy += 8) for (let xx = 4; xx < bw - 4; xx += 7) if (A.hash(seed, yy, xx) < 0.5) { g.fillStyle = night > 0.4 ? "#ffd86b" : "rgba(255,255,255,0.35)"; g.fillRect(Math.round(x + xx), yy, 3, 3); }
        }
      };
      layer(0.15, A.mix("#9ac4e8", "#2a2050", night), 60, 140, false);
      layer(0.35, A.mix("#6a8fb8", "#1a1838", night), 40, 100, true);
      // шина: медная дорожка
      g.fillStyle = "#1d5a46"; g.fillRect(0, this.G, W, H - this.G);
      g.fillStyle = "#b06a31"; g.fillRect(0, this.G, W, 6);
      g.fillStyle = "#f2bf78"; g.fillRect(0, this.G, W, 1);
      for (let x = -((st.dist) % 24); x < W; x += 24) { g.fillStyle = "#7a431c"; g.fillRect(Math.round(x), this.G + 3, 10, 1); g.fillStyle = "#257055"; g.fillRect(Math.round(x + 6), this.G + 14, 2, 2); }
      st.gaps.forEach((gp) => { g.fillStyle = "#05060f"; g.fillRect(Math.round(gp.x), this.G, Math.round(gp.w), H - this.G); g.fillStyle = "#ff3b3b"; g.fillRect(Math.round(gp.x), this.G, 2, 6); g.fillRect(Math.round(gp.x + gp.w - 2), this.G, 2, 6); });
      // биты
      st.bits.forEach((b) => { const s = Math.abs(Math.cos(st.t * 5 + b.x * 0.05)); const w = Math.max(1, Math.round(9 * s)); g.fillStyle = "#a8741f"; g.fillRect(Math.round(b.x - w / 2) - 1, Math.round(b.y - 6), w + 2, 12); g.fillStyle = "#ffe066"; g.fillRect(Math.round(b.x - w / 2), Math.round(b.y - 5), w, 10); if (s > 0.5) A.text(g, "1", Math.round(b.x - 1), Math.round(b.y - 3), "#7a4c12"); });
      // препятствия
      st.obs.forEach((o) => {
        const x = Math.round(o.x);
        if (o.k === "glitch") { if (!spr(g, "glitch", x + o.w / 2, o.y + 1)) { g.fillStyle = "#ff3df0"; g.fillRect(x, o.y - o.h, o.w, o.h); } }
        else if (o.k === "wall") {
          for (let yy = 0; yy < o.h; yy += 7) { g.fillStyle = yy % 14 ? "#c43a2a" : "#e04848"; g.fillRect(x, o.y - yy - 7, o.w, 6); g.fillStyle = "#7a1a10"; g.fillRect(x, o.y - yy - 1, o.w, 1); g.fillRect(x + ((yy / 7) % 2 ? 4 : 10), o.y - yy - 7, 1, 6); }
          g.fillStyle = "#ffb020"; g.fillRect(x - 1, o.y - o.h - 3, o.w + 2, 3);
        } else {
          const bob = Math.sin(st.t * 8 + o.ph) * 2, y = Math.round(o.y - o.h + bob);
          g.fillStyle = "#2f9a3a"; g.fillRect(x + 2, y + 2, o.w - 4, o.h - 4);
          g.fillStyle = "#5cf26a"; g.fillRect(x + 3, y + 2, o.w - 7, o.h - 7);
          for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28 + st.t * 3; g.fillStyle = "#2f9a3a"; g.fillRect(Math.round(x + o.w / 2 + Math.cos(a) * 10) - 1, Math.round(y + o.h / 2 + Math.sin(a) * 8) - 1, 3, 3); }
          g.fillStyle = "#14161c"; g.fillRect(x + 6, y + 5, 2, 2); g.fillRect(x + 11, y + 5, 2, 2); g.fillStyle = "#ff3b3b"; g.fillRect(x + 7, y + 9, 5, 1);
        }
      });
      // Бит
      if (!st.dead) {
        const bob = st.ground ? (Math.sin(st.walk) > 0 ? -1 : 0) : 0;
        g.fillStyle = "rgba(0,0,0,0.25)"; if (st.y < this.G + 2) { const k = Math.max(0.3, 1 - (this.G - st.y) / 120); g.fillRect(Math.round(st.x - 8 * k), this.G - 1, Math.round(16 * k), 2); }
        if (!spr(g, st.ground ? "bit" : "bitHappy", st.x, st.y + bob)) { g.fillStyle = "#ffe066"; g.fillRect(st.x - 8, st.y - 20, 16, 20); }
        if (st.ground && Math.sin(st.walk * 2) > 0.8) { g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(Math.round(st.x - 12), this.G - 3, 2, 2); }
      }
      drawParts(g, st);
      txt(g, fmt(st.score), W / 2, 14, "#ffffff", 3, "c", "rgba(0,0,0,0.5)");
      txt(g, Math.round(st.v) + " МБ/С", W - 6, 6, "rgba(255,255,255,0.8)", 1, "r");
    },
  };

  // =====================================================================
  // 3. Кабель-змейка: USB-кабель ест биты и растёт. Не врезайся в стены, себя и битые сектора.
  // =====================================================================
  const snake = {
    id: "snake", title: "Кабель-змейка", max: 5000,
    desc: "Ты кабель USB! Ешь биты и становись длиннее. Золотой байт даёт 5 очков, но быстро пропадает. Не врезайся в стены, в себя и в красные битые сектора: их всё больше.",
    keys: "Стрелки или WASD: поворот", touch: "Проведи пальцем или нажми туда, куда повернуть",
    C: 15, R: 21, CELL: 16, OY: 24,
    start() {
      const st = { body: [{ x: 7, y: 14 }, { x: 7, y: 15 }, { x: 7, y: 16 }], dir: "u", q: [], acc: 0, every: 0.17, score: 0, eaten: 0, food: null, gold: null, walls: [], parts: [], pops: [], dead: 0, t: 0, grow: 0 };
      this.place(st, "food");
      return st;
    },
    free(st) {
      const occ = new Set(st.body.concat(st.walls).map((c) => c.x + "," + c.y));
      if (st.food) occ.add(st.food.x + "," + st.food.y);
      if (st.gold) occ.add(st.gold.x + "," + st.gold.y);
      const h = st.body[0];
      for (let k = 0; k < 200; k++) { const x = Math.floor(Math.random() * this.C), y = Math.floor(Math.random() * this.R); if (!occ.has(x + "," + y) && Math.abs(x - h.x) + Math.abs(y - h.y) > 3) return { x, y }; }
      return null;
    },
    place(st, what) { const c = this.free(st); if (!c) return; if (what === "food") st.food = Object.assign(c, { v: Math.random() < 0.5 ? "1" : "0" }); else if (what === "gold") st.gold = Object.assign(c, { life: 6 }); else st.walls.push(c); },
    D: { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }, OPP: { u: "d", d: "u", l: "r", r: "l" },
    step(st, dt, api) {
      st.t += dt;
      stepParts(st, dt, 0);
      if (st.dead) { st.dead -= dt; if (st.dead <= 0) { st.dead = 0; api.over(); } return; }
      if (st.gold) { st.gold.life -= dt; if (st.gold.life <= 0) st.gold = null; }
      st.acc += dt;
      while (st.acc >= st.every && !st.dead) { st.acc -= st.every; this.tick(st, api); }
    },
    tick(st, api) {
      while (st.q.length) { const d = st.q.shift(); if (d !== st.dir && d !== this.OPP[st.dir]) { st.dir = d; break; } }
      const h = st.body[0], v = this.D[st.dir], n = { x: h.x + v[0], y: h.y + v[1] };
      const hitSelf = st.body.slice(0, st.grow > 0 ? st.body.length : st.body.length - 1).some((c) => c.x === n.x && c.y === n.y);
      if (n.x < 0 || n.y < 0 || n.x >= this.C || n.y >= this.R || hitSelf || st.walls.some((c) => c.x === n.x && c.y === n.y)) {
        st.dead = 0.8; SND.play("bad");
        boom(st, h.x * this.CELL + 8, h.y * this.CELL + this.OY + 8, ["#ff6b6b", "#ffffff", "#c9ced8"], 24, 120);
        return;
      }
      st.body.unshift(n);
      if (st.grow > 0) st.grow--; else st.body.pop();
      const at = (c) => c && c.x === n.x && c.y === n.y;
      if (at(st.food)) {
        st.eaten++; st.score += 1; st.grow += 1;
        SND.tone(st.food.v === "1" ? 880 : 660, 0.06, "square", 0.05);
        boom(st, n.x * this.CELL + 8, n.y * this.CELL + this.OY + 8, ["#ffe066", "#8fdcff", "#ffffff"], 10, 70);
        st.food = null; this.place(st, "food");
        if (st.eaten % 6 === 0 && !st.gold) this.place(st, "gold");
        if (st.eaten % 4 === 0) { this.place(st, "wall"); pop(st, "БИТЫЙ СЕКТОР!", W / 2, 60, "#ff6b6b"); }
        st.every = Math.max(0.075, 0.17 - st.eaten * 0.0028);
        api.score(st.score);
      } else if (at(st.gold)) {
        st.score += 5; st.grow += 3; st.gold = null;
        SND.play("coin"); pop(st, "+5 БАЙТ!", n.x * this.CELL + 8, n.y * this.CELL + this.OY - 6, "#ffe066");
        boom(st, n.x * this.CELL + 8, n.y * this.CELL + this.OY + 8, ["#ffd23f", "#ffffff"], 20, 110);
        api.score(st.score);
      }
    },
    input(st, ev) {
      if (st.dead) return;
      let d = null;
      if (ev.type === "dir") d = ev.d;
      else if (ev.type === "tap") { // нажал на поле: поворачиваем к точке
        const h = st.body[0], hx = h.x * this.CELL + 8, hy = h.y * this.CELL + this.OY + 8, dx = ev.x - hx, dy = ev.y - hy;
        if (st.dir === "u" || st.dir === "d") d = Math.abs(dx) > 6 ? (dx > 0 ? "r" : "l") : null;
        else d = Math.abs(dy) > 6 ? (dy > 0 ? "d" : "u") : null;
      }
      if (d && st.q.length < 3) st.q.push(d);
    },
    draw(g, st) {
      const Cc = this.CELL, OY = this.OY;
      g.fillStyle = "#0e2a22"; g.fillRect(0, 0, W, H);
      g.fillStyle = "#123a2e"; g.fillRect(0, OY, this.C * Cc, this.R * Cc);
      for (let y = 0; y < this.R; y++) for (let x = 0; x < this.C; x++) { if ((x + y) % 2) { g.fillStyle = "#14402f"; g.fillRect(x * Cc, OY + y * Cc, Cc, Cc); } if (A.hash(x, y, 9) < 0.08) { g.fillStyle = "#b06a31"; g.fillRect(x * Cc + 7, OY + y * Cc + 7, 2, 2); } }
      g.fillStyle = "#b06a31"; g.fillRect(0, OY - 2, W, 2); g.fillRect(0, OY + this.R * Cc, W, 2);
      // битые сектора
      st.walls.forEach((c) => { const x = c.x * Cc, y = OY + c.y * Cc; g.fillStyle = "#5a1010"; g.fillRect(x + 1, y + 1, Cc - 2, Cc - 2); g.fillStyle = "#e04848"; for (let k = 2; k < 14; k++) { g.fillRect(x + k, y + k, 1, 1); g.fillRect(x + 15 - k, y + k, 1, 1); } });
      // еда
      if (st.food) { const x = st.food.x * Cc, y = OY + st.food.y * Cc, b = Math.round(Math.sin(st.t * 6) * 1); g.fillStyle = "#a8741f"; g.fillRect(x + 3, y + 2 + b, 10, 12); g.fillStyle = "#ffe066"; g.fillRect(x + 4, y + 2 + b, 8, 11); A.text(g, st.food.v, x + 7, y + 5 + b, "#7a4c12"); }
      if (st.gold) { const x = st.gold.x * Cc, y = OY + st.gold.y * Cc, blink = st.gold.life < 2 && Math.floor(st.t * 8) % 2; if (!blink) { g.fillStyle = "#ffd23f"; g.fillRect(x + 1, y + 1, 14, 14); g.fillStyle = "#fff7cf"; g.fillRect(x + 2, y + 2, 12, 2); A.text(g, "8Б", x + 3, y + 6, "#7a4c12"); } }
      // кабель: от хвоста к голове
      const B = st.body, L = B.length;
      for (let i = L - 1; i >= 0; i--) {
        const c = B[i], x = c.x * Cc, y = OY + c.y * Cc, col = hsl(200 + (i / Math.max(1, L)) * 80, 60, 52 - (i % 2) * 6);
        const nb = B[i - 1];
        g.fillStyle = col;
        const pad = i === L - 1 ? 5 : 3;
        g.fillRect(x + pad, y + pad, Cc - pad * 2, Cc - pad * 2);
        if (nb) { // перемычка к соседу
          const dx = nb.x - c.x, dy = nb.y - c.y;
          if (dx) g.fillRect(x + (dx > 0 ? Cc / 2 : -Cc / 2 + 3), y + 3, Cc - 3, Cc - 6);
          if (dy) g.fillRect(x + 3, y + (dy > 0 ? Cc / 2 : -Cc / 2 + 3), Cc - 6, Cc - 3);
        }
        g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(x + pad, y + pad, Cc - pad * 2, 1);
      }
      // голова: штекер USB
      const h = B[0], hx = h.x * Cc, hy = OY + h.y * Cc;
      g.fillStyle = "#2b2f3a"; g.fillRect(hx + 1, hy + 1, 14, 14);
      g.fillStyle = "#c9ced8";
      const v = this.D[st.dir];
      if (v[0]) { g.fillRect(hx + (v[0] > 0 ? 9 : 0), hy + 3, 7, 10); g.fillStyle = "#2b2f3a"; g.fillRect(hx + (v[0] > 0 ? 12 : 2), hy + 5, 2, 2); g.fillRect(hx + (v[0] > 0 ? 12 : 2), hy + 9, 2, 2); }
      else { g.fillRect(hx + 3, hy + (v[1] > 0 ? 9 : 0), 10, 7); g.fillStyle = "#2b2f3a"; g.fillRect(hx + 5, hy + (v[1] > 0 ? 12 : 2), 2, 2); g.fillRect(hx + 9, hy + (v[1] > 0 ? 12 : 2), 2, 2); }
      g.fillStyle = "#6cc7ff"; g.fillRect(hx + 6, hy + 6, 4, 4);
      drawParts(g, st);
      txt(g, "ОЧКИ " + st.score, 6, 8, "#ffe066", 2);
      txt(g, "ДЛИНА " + L, W - 6, 10, "#8fdcff", 1, "r");
      if (st.dead) { g.fillStyle = `rgba(255,60,60,${st.dead * 0.3})`; g.fillRect(0, 0, W, H); }
    },
  };

  // =====================================================================
  // 4. Бей глюков: глюки выскакивают из мониторов. Бей их, но не трогай Бита и Нибла!
  // =====================================================================
  const whack = {
    id: "whack", title: "Бей глюков", max: 30000,
    desc: "Глюки лезут из мониторов! Бей их скорее. Висяка надо стукнуть три раза, золотой глюк даёт +10 очков и +3 секунды. Друзей не трогай: Бит и Нибл просто зашли проверить компьютер. Удары подряд без промахов умножают очки.",
    keys: "Мышь или клавиши: 7 8 9 / 4 5 6 / 1 2 3 (или Q W E / A S D / Z X C)", touch: "Нажимай на мониторы, где выскочил глюк",
    TIME: 40,
    start() { return { holes: Array.from({ length: 9 }, () => null), t: 0, left: this.TIME, spawn: 0.6, score: 0, combo: 0, mult: 1, hits: 0, parts: [], pops: [], done: 0, shake: 0 }; },
    rect(i) { const c = i % 3, r = Math.floor(i / 3); return [12 + c * 74, 74 + r * 90, 68, 74]; },
    step(st, dt, api) {
      stepParts(st, dt);
      if (st.shake > 0) st.shake -= dt;
      if (st.done) { st.done -= dt; if (st.done <= 0) { st.done = 0; api.over(); } return; }
      st.t += dt; st.left -= dt;
      if (st.left <= 0) { st.left = 0; st.done = 0.8; SND.play("fanfare"); return; }
      const d = Math.min(1, st.t / this.TIME);
      st.spawn -= dt;
      if (st.spawn <= 0) {
        st.spawn = rnd(0.45, 0.85) * (1 - d * 0.55);
        const free = st.holes.map((h, i) => (h ? -1 : i)).filter((i) => i >= 0);
        if (free.length) {
          const i = pick(free), r = Math.random();
          const k = r < 0.07 ? "gold" : r < 0.2 ? "visyak" : r < 0.36 ? "friend" : "glitch";
          st.holes[i] = { k, up: 0, life: (k === "visyak" ? 2.2 : k === "gold" ? 0.9 : rnd(0.9, 1.5)) * (1 - d * 0.35), hp: k === "visyak" ? 3 : 1, hit: 0, spr: k === "friend" ? pick(["bit", "nibble", "pin"]) : k === "visyak" ? "visyak" : "glitch" };
        }
      }
      st.holes.forEach((h, i) => {
        if (!h) return;
        if (h.hit > 0) { h.hit -= dt; if (h.hit <= 0 && h.gone) st.holes[i] = null; return; }
        h.up = Math.min(1, h.up + dt * 7);
        h.life -= dt;
        if (h.life <= 0) {
          if (h.k === "glitch" || h.k === "visyak" || h.k === "gold") { if (st.combo > 2) pop(st, "ПРОМАХ", this.rect(i)[0] + 34, this.rect(i)[1] + 10, "#ff6b6b"); st.combo = 0; st.mult = 1; }
          st.holes[i] = null;
        }
      });
    },
    hitHole(st, i, api) {
      const h = st.holes[i];
      const [x, y, w] = this.rect(i);
      if (!h || h.gone || st.done) return;
      if (h.k === "friend") {
        st.score = Math.max(0, st.score - 5); st.combo = 0; st.mult = 1; st.shake = 0.3;
        h.gone = true; h.hit = 0.35; h.ouch = true;
        SND.play("bad"); pop(st, "ОЙ! -5", x + w / 2, y + 6, "#ff6b6b");
        api.score(st.score); return;
      }
      h.hp--;
      if (h.hp > 0) { h.hit = 0.12; SND.tone(300 + h.hp * 100, 0.05, "square", 0.05); boom(st, x + w / 2, y + 40, ["#c9ced8", "#ffffff"], 6, 60); h.life += 0.4; return; }
      st.combo++; st.hits++;
      st.mult = Math.min(5, 1 + Math.floor(st.combo / 5));
      const base = h.k === "gold" ? 10 : h.k === "visyak" ? 5 : 1, add = base * st.mult;
      st.score += add;
      if (h.k === "gold") { st.left += 3; pop(st, "+3 СЕК", x + w / 2, y - 4, "#5cf29a"); }
      pop(st, "+" + add, x + w / 2, y + 10, h.k === "gold" ? "#ffd23f" : "#ffffff");
      if (st.combo % 5 === 0) { pop(st, "КОМБО X" + st.mult, W / 2, 58, "#ff8fe0"); SND.play("coin"); }
      h.gone = true; h.hit = 0.3;
      boom(st, x + w / 2, y + 40, h.k === "gold" ? ["#ffd23f", "#ffffff"] : ["#ff3df0", "#ffe066", "#8fdcff"], 16, 110);
      SND.tone(500 + Math.min(8, st.combo) * 60, 0.07, "square", 0.05);
      api.score(st.score);
    },
    input(st, ev, api) {
      if (ev.type === "tap") { for (let i = 0; i < 9; i++) { const [x, y, w, h] = this.rect(i); if (ev.x >= x && ev.x < x + w && ev.y >= y && ev.y < y + h) { this.hitHole(st, i, api); return; } } }
      if (ev.type === "key") { const map = { Numpad7: 0, Numpad8: 1, Numpad9: 2, Numpad4: 3, Numpad5: 4, Numpad6: 5, Numpad1: 6, Numpad2: 7, Numpad3: 8, KeyQ: 0, KeyW: 1, KeyE: 2, KeyA: 3, KeyS: 4, KeyD: 5, KeyZ: 6, KeyX: 7, KeyC: 8, Digit7: 0, Digit8: 1, Digit9: 2, Digit4: 3, Digit5: 4, Digit6: 5, Digit1: 6, Digit2: 7, Digit3: 8 }; if (map[ev.code] != null) this.hitHole(st, map[ev.code], api); }
    },
    draw(g, st) {
      const sh = st.shake > 0 ? Math.round((Math.random() - 0.5) * 6) : 0;
      g.fillStyle = "#1a1036"; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 12; i++) { g.fillStyle = "#24164a"; g.fillRect(0, i * 32, W, 1); }
      g.save(); g.translate(sh, 0);
      for (let i = 0; i < 9; i++) {
        const [x, y, w, h] = this.rect(i), o = st.holes[i];
        g.fillStyle = "#3a3f4a"; g.fillRect(x, y, w, h - 12);
        g.fillStyle = "#596075"; g.fillRect(x, y, w, 2);
        g.fillStyle = "#0b0f1a"; g.fillRect(x + 4, y + 4, w - 8, h - 22);
        g.fillStyle = "#2b2f3a"; g.fillRect(x + w / 2 - 6, y + h - 12, 12, 6); g.fillRect(x + w / 2 - 14, y + h - 6, 28, 3);
        A.text(g, String([7, 8, 9, 4, 5, 6, 1, 2, 3][i]), x + 6, y + h - 10, "#596075");
        if (o) {
          const c = A.sprite(o.ouch ? o.spr + (window.HD_SPRITES[o.spr + "Shock"] ? "Shock" : "") : o.gone && window.HD_SPRITES[o.spr + "Hurt"] ? o.spr + "Hurt" : o.spr, o.k === "gold" ? "gold" : undefined);
          g.save(); g.beginPath(); g.rect(x + 4, y + 4, w - 8, h - 22); g.clip();
          if (o.k === "gold" || o.k === "glitch") { g.fillStyle = o.k === "gold" ? "rgba(255,210,63,0.25)" : "rgba(255,61,240,0.18)"; g.fillRect(x + 4, y + 4, w - 8, h - 22); }
          if (c) { const yy = y + h - 18 - Math.round(c.height * (o.gone ? Math.max(0, o.hit / 0.3) : o.up)); g.drawImage(c, Math.round(x + w / 2 - c.width / 2), yy); }
          if (o.k === "visyak" && !o.gone) for (let k = 0; k < o.hp; k++) { g.fillStyle = "#ffe066"; g.fillRect(x + 8 + k * 6, y + 8, 4, 4); }
          g.restore();
          if (o.k === "friend" && !o.gone && o.up > 0.6) A.text(g, "НЕ БЕЙ!", x + w / 2 - 14, y - 7, "#5cf29a");
        }
      }
      g.restore();
      drawParts(g, st);
      // таймер и очки
      g.fillStyle = "#2b2f3a"; g.fillRect(10, 40, W - 20, 6);
      const k = Math.min(1, st.left / this.TIME);
      g.fillStyle = k < 0.25 ? (Math.floor(st.t * 6) % 2 ? "#ff3b3b" : "#ffb020") : "#5cf29a"; g.fillRect(10, 40, Math.round((W - 20) * k), 6);
      txt(g, st.score, 10, 12, "#ffffff", 3, "l", "rgba(0,0,0,0.5)");
      txt(g, Math.ceil(st.left) + " С", W - 10, 14, "#ffe066", 2, "r");
      if (st.mult > 1) txt(g, "X" + st.mult, W - 10, 52, "#ff8fe0", 2, "r");
    },
  };

  // =====================================================================
  // 5. Ловец битов: лови биты регистром, восемь подряд дают байт. Глюков не лови!
  // =====================================================================
  const catcher = {
    id: "catch", title: "Ловец битов", max: 30000,
    desc: "Лови падающие биты 0 и 1 регистром: восемь подряд складываются в байт (+10 очков, а ещё видно, какое число получилось). Глюков не лови: три глюка, и игра окончена.",
    keys: "Стрелки ← → или A D, можно мышью", touch: "Води пальцем по экрану",
    start() { return { x: 120, items: [], t: 0, spawn: 0, score: 0, lives: 3, reg: [], bytes: 0, last: null, lastBin: "", flash: 0, parts: [], pops: [], dead: 0, keyL: 0, keyR: 0 }; },
    step(st, dt, api) {
      stepParts(st, dt);
      if (st.dead) { st.dead -= dt; if (st.dead <= 0) { st.dead = 0; api.over(); } return; }
      st.t += dt;
      if (st.keyL) st.x -= 190 * dt; if (st.keyR) st.x += 190 * dt;
      st.x = Math.max(22, Math.min(W - 22, st.x));
      const lvl = 1 + st.t / 25;
      st.spawn -= dt;
      if (st.spawn <= 0) { st.spawn = Math.max(0.26, 0.8 - st.t / 90); const r = Math.random(); st.items.push({ x: rnd(14, W - 14), y: -12, v: rnd(60, 110) * lvl, k: r < 0.18 + Math.min(0.15, st.t / 300) ? "g" : r < 0.6 ? "1" : "0" }); }
      for (let i = st.items.length - 1; i >= 0; i--) {
        const it = st.items[i]; it.y += it.v * dt;
        if (it.y > H - 70 && it.y < H - 50 && Math.abs(it.x - st.x) < 26) {
          st.items.splice(i, 1);
          if (it.k === "g") { st.lives--; st.flash = 0.4; st.reg = []; SND.play("bad"); boom(st, it.x, H - 60, ["#ff3df0", "#ffffff"], 14); if (st.lives <= 0) { st.dead = 0.8; SND.play("boom"); } }
          else {
            st.reg.push(it.k === "1" ? 1 : 0); st.score += 1; SND.tone(it.k === "1" ? 880 : 660, 0.04, "square", 0.04);
            if (st.reg.length === 8) { const bin = st.reg.join(""); st.last = parseInt(bin, 2); st.lastBin = bin; st.bytes++; st.score += 10; st.reg = []; pop(st, "БАЙТ! +10", W / 2, 130, "#5cf29a"); SND.play("coin"); boom(st, st.x, H - 60, ["#ffe066", "#5cf29a"], 16); }
          }
          api.score(st.score);
          continue;
        }
        if (it.y > H + 12) st.items.splice(i, 1);
      }
      if (st.flash > 0) st.flash -= dt;
    },
    input(st, ev) {
      if (ev.type === "move" || ev.type === "tap") st.x = ev.x;
      if (ev.type === "dir") { if (ev.d === "l") { st.keyL = 1; st.keyR = 0; } if (ev.d === "r") { st.keyR = 1; st.keyL = 0; } }
      if (ev.type === "dirup") { if (ev.d === "l") st.keyL = 0; if (ev.d === "r") st.keyR = 0; }
    },
    draw(g, st) {
      g.fillStyle = "#0b0f1a"; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) { g.fillStyle = "#1a2040"; g.fillRect((i * 53) % W, ((i * 97 + st.t * 20) % H), 1, 1); }
      st.items.forEach((it) => {
        const x = Math.round(it.x), y = Math.round(it.y);
        if (it.k === "g") { if (!spr(g, "glitch", x, y + 12)) { g.fillStyle = "#ff6b6b"; g.fillRect(x - 8, y - 8, 16, 16); } return; }
        g.fillStyle = it.k === "1" ? "#a8741f" : "#2f6f9f"; g.fillRect(x - 9, y - 10, 18, 21);
        g.fillStyle = it.k === "1" ? "#ffe066" : "#6cc7ff"; g.fillRect(x - 8, y - 10, 16, 19);
        g.fillStyle = "#ffffff"; g.fillRect(x - 8, y - 10, 16, 2);
        txt(g, it.k, x - 3, y - 5, it.k === "1" ? "#7a4c12" : "#14304a", 2);
      });
      // регистр-ловушка
      const x = Math.round(st.x);
      g.fillStyle = st.flash > 0 ? "#ff6b6b" : "#5cf29a"; g.fillRect(x - 22, H - 62, 44, 6);
      g.fillStyle = "#2f7a50"; g.fillRect(x - 22, H - 56, 44, 4);
      // регистр внизу
      g.fillStyle = "#14161c"; g.fillRect(0, H - 44, W, 44);
      for (let i = 0; i < 8; i++) { const v = st.reg[i]; g.fillStyle = v == null ? "#2b2f3a" : v ? "#a8741f" : "#2f6f9f"; g.fillRect(20 + i * 26, H - 38, 22, 18); if (v != null) txt(g, v, 27 + i * 26, H - 34, v ? "#ffe066" : "#8fdcff", 2); }
      if (st.last != null) txt(g, st.lastBin + " = " + st.last, W / 2, H - 14, "#5cf29a", 1, "c");
      for (let i = 0; i < 3; i++) { g.fillStyle = i < st.lives ? "#ff6b6b" : "#3a3f4a"; g.fillRect(W - 14 - i * 12, 8, 9, 8); }
      drawParts(g, st);
      txt(g, st.score, 8, 8, "#ffffff", 3, "l", "rgba(0,0,0,0.5)");
      if (st.flash > 0) { g.fillStyle = `rgba(255,60,60,${st.flash * 0.5})`; g.fillRect(0, 0, W, H); }
    },
  };

  const GAMES = { stack, run, snake, whack, catch: catcher };
  const ORDER = ["stack", "run", "snake", "whack", "catch"];
  const LBID = (id) => "fun-" + id;

  // ---------- окно автомата ----------
  root.insertAdjacentHTML("beforeend", `
    <div class="cy-fun" hidden role="dialog" aria-modal="true" aria-label="Игровой автомат">
      <div class="cy-fun-box">
        <div class="cy-fun-top"><b data-f="title"></b><span data-f="best"></span><button class="cy-x" type="button" data-f="x" aria-label="Закрыть">✕</button></div>
        <div class="cy-fun-stage"><canvas width="${W}" height="${H}"></canvas><div class="cy-fun-scr" data-f="scr"></div></div>
      </div>
    </div>`);
  const box = root.querySelector(".cy-fun"), cv = box.querySelector("canvas"), g = cv.getContext("2d"), scr = box.querySelector("[data-f=scr]");
  g.imageSmoothingEnabled = false;
  let cur = null, st = null, mode = "off", raf = 0, last = 0, ptr = null;

  const api = {
    score() { /* очки видно на холсте */ },
    over() { gameOver(); },
  };
  function isOpen() { return !box.hidden; }
  function open(id) {
    const gm = GAMES[id];
    if (!gm) return;
    cur = gm; box.hidden = false; SND.play("open");
    box.querySelector("[data-f=title]").textContent = gm.title;
    best();
    menu();
    cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop);
  }
  function close() {
    box.hidden = true; mode = "off"; st = null; cur = null; cancelAnimationFrame(raf); SND.play("close");
    City.view().screen.focus({ preventScroll: true });
  }
  function best() { box.querySelector("[data-f=best]").textContent = "Рекорд: " + fmt(S.fun[cur.id] || 0); }
  function lbMe() { return window.Leaderboard && window.Leaderboard.me ? window.Leaderboard.me() : null; }
  function menu() {
    mode = "menu"; st = null;
    const gm = cur, m = lbMe();
    scr.hidden = false;
    scr.innerHTML = `
      <h2>${esc(gm.title)}</h2>
      <p>${esc(gm.desc)}</p>
      <p class="cy-fun-keys">${esc(City.coarse ? gm.touch : gm.keys)}</p>
      <div class="cy-fun-btns"><button type="button" class="btn" data-fa="play">Играть</button><button type="button" class="btn ghost" data-fa="top">Рекорды класса</button></div>
      <p class="cy-fun-note">${m ? `Играешь как <b>${esc(m.nick)}</b>: рекорд попадёт в рейтинг класса.` : `Чтобы рекорд попал в рейтинг класса, <button type="button" class="linkbtn" data-fa="signin">войди с PIN</button>.`}</p>`;
    const b = scr.querySelector("[data-fa=play]"); if (b && !City.coarse) b.focus({ preventScroll: true });
  }
  function play() {
    st = cur.start(); mode = "play"; scr.hidden = true; scr.innerHTML = "";
    SND.play("open");
  }
  function gameOver() {
    if (mode !== "play") return;
    mode = "over";
    const id = cur.id, score = Math.min(cur.max, Math.round(st.score || 0));
    const prev = S.fun[id] || 0, rec = score > prev;
    if (rec) { S.fun[id] = score; City.save(); best(); }
    const m = lbMe();
    let sent = "";
    if (window.Leaderboard && score > 0) {
      let lbBest = 0; try { lbBest = ((JSON.parse(localStorage.getItem("lb-best")) || {})[LBID(id)] || {}).score || 0; } catch (e) { lbBest = 0; }
      if (score > lbBest) { window.Leaderboard.submit(LBID(id), score, { level: Math.round(st.t || 0) }); sent = m ? "Рекорд отправлен в рейтинг класса." : ""; setTimeout(loadFun, 4000); }
    }
    if (rec && score > 0) { SND.play("badge"); City.burst(City.player.x, City.player.y - 30, ["#ffe066", "#5cf29a", "#ff8fe0"], 24); }
    scr.hidden = false;
    scr.innerHTML = `
      <h2>${rec && score > 0 ? "Новый рекорд!" : "Игра окончена"}</h2>
      <p class="cy-fun-big">${fmt(score)}</p>
      <p>${rec && prev ? `Прошлый рекорд: ${fmt(prev)}` : `Твой рекорд: ${fmt(Math.max(prev, score))}`}</p>
      <p class="cy-fun-place" data-fa="place"></p>
      <div class="cy-fun-btns"><button type="button" class="btn" data-fa="play">Ещё раз</button><button type="button" class="btn ghost" data-fa="top">Рекорды класса</button><button type="button" class="btn ghost" data-fa="x">Выйти</button></div>
      <p class="cy-fun-note">${m ? esc(sent) : `Рекорд пока только на этом устройстве. <button type="button" class="linkbtn" data-fa="signin">Войди с PIN</button>, и он попадёт в рейтинг класса.`}</p>`;
    const b = scr.querySelector("[data-fa=play]"); if (b && !City.coarse) setTimeout(() => b.focus({ preventScroll: true }), 300);
    placeLine(id, Math.max(prev, score));
  }
  // место в классе по свежей таблице
  function placeLine(id, mine) {
    const el = scr.querySelector("[data-fa=place]");
    if (!el) return;
    const rows = boardRows(id);
    if (!rows.length) return;
    const m = lbMe();
    const better = rows.filter((r) => r.score > mine && (!m || r.id !== m.id)).length;
    el.textContent = `Место в классе: ${better + 1} из ${Math.max(rows.length, better + 1)}` + (rows[0] && mine < rows[0].score ? `. Лидер: ${rows[0].nick}, ${fmt(rows[0].score)}` : ". Ты первый!");
  }
  function boardRows(id) {
    const gone = new Set((window.STUDENTS || []).filter((s) => s.moved || s.teacher).map((s) => s.id));
    const d = City.funData, list = (d && d.boards && d.boards[LBID(id)]) || [];
    return list.filter((r) => !gone.has(r.id)).sort((a, b) => b.score - a.score);
  }
  function top(id) {
    mode = "top"; id = id || cur.id;
    const tabs = ORDER.map((g2) => `<button type="button" class="lb-tab" data-ft="${g2}" aria-selected="${g2 === id}">${esc(GAMES[g2].title)}</button>`).join("");
    const rows = boardRows(id), m = lbMe();
    const av = (r) => (window.Leaderboard && window.Leaderboard._avatar ? window.Leaderboard._avatar(r.id, r.nick) : "");
    scr.hidden = false;
    scr.innerHTML = `
      <h2>Рекорды класса</h2>
      <div class="lb-tabs cy-fun-tabs">${tabs}</div>
      <ol class="lb-list cy-fun-list">${rows.length ? rows.slice(0, 10).map((r, i) => `<li class="lb-row${m && r.id === m.id ? " me" : ""}${i < 3 ? " top" + (i + 1) : ""}"><span class="lb-rank">${i + 1}</span>${av(r)}<span class="lb-nick">${esc(r.nick)}</span><b class="lb-score">${fmt(r.score)}</b></li>`).join("") : `<li class="lb-empty muted">${City.funData ? "Пока никто не играл. Стань первым!" : "Загружаю рейтинг…"}</li>`}</ol>
      <p class="cy-fun-note">Твой рекорд здесь: ${fmt(S.fun[id] || 0)}</p>
      <div class="cy-fun-btns"><button type="button" class="btn" data-fa="back">Назад</button><button type="button" class="btn ghost" data-fa="reload">Обновить</button></div>`;
    scr.dataset.tab = id;
  }
  box.addEventListener("click", (e) => {
    const a = e.target.closest("[data-fa],[data-f=x],[data-ft]");
    if (!a) return;
    if (a.dataset.f === "x" || a.dataset.fa === "x") return close();
    if (a.dataset.ft) { SND.play("blip", 700); return top(a.dataset.ft); }
    const k = a.dataset.fa;
    if (k === "play") play();
    else if (k === "top") { top(); loadFun(() => { if (mode === "top") top(scr.dataset.tab); }); }
    else if (k === "back") menu();
    else if (k === "reload") loadFun(() => { if (mode === "top") top(scr.dataset.tab); }, true);
    else if (k === "signin" && window.Leaderboard) window.Leaderboard.signIn().then((m) => {
      if (m) ORDER.forEach((id) => { if (S.fun[id]) window.Leaderboard.submit(LBID(id), S.fun[id]); });
      if (mode === "menu") menu(); else if (mode === "over") scr.querySelector(".cy-fun-note").textContent = m ? "Готово! Твои рекорды отправлены в рейтинг класса." : "";
      setTimeout(loadFun, 4000);
    });
  });

  // ---------- ввод ----------
  const toCanvas = (e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  cv.addEventListener("pointerdown", (e) => {
    if (mode !== "play") return;
    e.preventDefault();
    const p = toCanvas(e);
    ptr = { id: e.pointerId, x0: p.x, y0: p.y, swiped: false };
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* старые браузеры */ }
    send({ type: "press", x: p.x, y: p.y });
    if (cur.id !== "snake") send({ type: "tap", x: p.x, y: p.y });
  });
  cv.addEventListener("pointermove", (e) => {
    if (mode !== "play") return;
    const p = toCanvas(e);
    if (cur.id === "catch" && (e.pointerType !== "mouse" || ptr || true)) send({ type: "move", x: p.x, y: p.y });
    if (!ptr || ptr.id !== e.pointerId || ptr.swiped || cur.id !== "snake") return;
    const dx = p.x - ptr.x0, dy = p.y - ptr.y0;
    if (Math.hypot(dx, dy) > 16) { ptr.swiped = true; send({ type: "dir", d: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "r" : "l") : dy > 0 ? "d" : "u" }); }
  });
  const up = (e) => {
    if (ptr && ptr.id === e.pointerId) { if (!ptr.swiped && cur && cur.id === "snake" && mode === "play") { const p = toCanvas(e); send({ type: "tap", x: p.x, y: p.y }); } ptr = null; }
    if (mode === "play") send({ type: "release" });
  };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("contextmenu", (e) => e.preventDefault());
  function send(ev) { if (st && cur && cur.input) cur.input(st, ev, api); }
  const DIRK = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" };
  function key(e) {
    if (!isOpen()) return false;
    if (e.code === "Escape") { if (mode === "play") { mode = "over"; menu(); } else close(); return true; }
    if (mode !== "play") {
      if ((e.code === "Space" || e.code === "Enter") && (mode === "menu" || mode === "over")) { const f = document.activeElement; if (f && f.closest && f.closest(".cy-fun") && f.tagName === "BUTTON") return false; play(); return true; }
      return /^Arrow/.test(e.code) || e.code === "Space";
    }
    if (cur.id === "whack") { send({ type: "key", code: e.code }); return true; }
    if (e.code === "Space" || e.code === "Enter") { if (!e.repeat) send({ type: "press" }); return true; }
    if (DIRK[e.code]) { if (!e.repeat) send({ type: "dir", d: DIRK[e.code] }); if (cur.id === "run" && DIRK[e.code] === "u" && !e.repeat) { /* прыжок уже отправлен */ } return true; }
    return false;
  }
  window.addEventListener("keyup", (e) => {
    if (!isOpen() || mode !== "play") return;
    if (e.code === "Space" || e.code === "Enter" || e.code === "ArrowUp" || e.code === "KeyW") send({ type: "release" });
    if (DIRK[e.code]) send({ type: "dirup", d: DIRK[e.code] });
  });

  // ---------- цикл ----------
  function loop(now) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
    if (!isOpen()) return;
    if (mode === "play" && st) { cur.step(st, dt, api); }
    if (st) { cur.draw(g, st); drawPops(g, st, dt); }
    else attract(now);
    raf = requestAnimationFrame(loop);
  }
  // заставка за меню: игра «показывает себя»
  let demo = null;
  function attract(now) {
    if (!demo || demo.id !== cur.id) { demo = { id: cur.id, st: cur.start() }; }
    const t = now / 1000;
    g.globalAlpha = 1;
    cur.draw(g, demo.st);
    g.fillStyle = "rgba(8,10,20,0.55)"; g.fillRect(0, 0, W, H);
    txt(g, "НАЖМИ ИГРАТЬ", W / 2, H - 24, Math.floor(t * 2) % 2 ? "#ffe066" : "#ff8fe0", 1, "c");
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) cancelAnimationFrame(raf); else if (isOpen()) { last = performance.now(); raf = requestAnimationFrame(loop); } });

  // ---------- рейтинг парка: доска, дирижабль, место в классе ----------
  function applyFun(res) {
    City.funData = res;
    const top = {};
    ORDER.forEach((id) => { const r = boardRows(id)[0]; if (r && r.score > 0) top[id] = { nick: r.nick, score: r.score, id: r.id }; });
    City.funTop = top;
  }
  let funAt = 0;
  function loadFun(done, force) {
    try { const c = JSON.parse(localStorage.getItem("lb-cache:fun")); if (c && c.data && !City.funData) applyFun(c.data); } catch (e) { /* нет кэша */ }
    const url = String(window.LEADERBOARD_URL || "").trim();
    if (!url || !navigator.onLine || (!force && Date.now() - funAt < 15000)) { if (done) done(); return; }
    funAt = Date.now();
    fetch(url + (url.includes("?") ? "&" : "?") + "lesson=fun", { redirect: "follow" }).then((r) => r.json()).then((res) => {
      if (res && res.ok) { applyFun(res); try { localStorage.setItem("lb-cache:fun", JSON.stringify({ data: res, at: Date.now() })); } catch (e) { /* нет места */ } }
    }).catch(() => {}).then(() => { if (done) done(); });
  }
  City.blimpText = function () {
    const L = ["ЛУНА-ПАРК РАЗГОН: ИГРЫ И РЕКОРДЫ", "ПРОКАТИСЬ НА ГИГАКОЛЕСЕ!"];
    const names = { stack: "БАШНЯ", run: "БЕГУН", snake: "ЗМЕЙКА", whack: "ГЛЮКИ", catch: "БИТЫ" };
    ORDER.forEach((id) => { const r = City.funTop && City.funTop[id]; if (r) L.push(`РЕКОРД ${names[id]}: ${String(r.nick).toUpperCase()} ${r.score}`); });
    return L;
  };
  City.fun = { _state: () => st, open, close, key, isOpen, top: (id) => { open(id || "stack"); top(id || "stack"); loadFun(() => { if (mode === "top") top(scr.dataset.tab); }); }, load: loadFun, GAMES, ORDER };
  loadFun();
})();
