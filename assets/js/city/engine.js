// Город Памятьвиль: движок. Камера, ходьба, столкновения, жители, день и ночь, отрисовка.
// Окна, диалоги, терминал и мини-игра живут в ui.js и вызываются через City.ui.
(function () {
  "use strict";
  const A = window.CityArt, T = A.T, C = A.C;
  const City = (window.City = window.City || {});
  const root = document.querySelector("[data-city]");
  if (!root || !window.CityWorld) return;

  // ---------- сохранение ----------
  const KEY = "city-save";
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } }
  const S = (City.S = Object.assign({ v: 1, me: null, guest: null, x: null, y: null, badges: {}, bits: {}, met: {}, pet: null, light: "auto", zoom: 0, arcade: 0, seen: {} }, load() || {}));
  let saveT = 0;
  City.save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* без хранилища */ } };
  const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  // ---------- звук (общий выключатель с комиксами: story-sound) ----------
  const SND = (City.sound = (function () {
    let ctx = null, master = null;
    const on = () => { try { return localStorage.getItem("story-sound") !== "0"; } catch (e) { return true; } };
    function unlock() {
      if (!on()) return null;
      try {
        if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.16; master.connect(ctx.destination); }
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
      } catch (e) { ctx = null; }
      return ctx;
    }
    function tone(f, dur, type, vol, to, delay) {
      if (!on() || !ctx || ctx.state === "closed") return;
      const t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || "square"; o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
    }
    const LIB = {
      blip: (p) => tone(p || 520, 0.035, "square", 0.035),
      step: () => tone(140 + Math.random() * 30, 0.025, "triangle", 0.025),
      pick: () => { [880, 1175, 1568].forEach((f, i) => tone(f, 0.08, "square", 0.05, 0, i * 0.06)); },
      ok: () => { tone(660, 0.07, "square", 0.05); tone(990, 0.12, "square", 0.05, 0, 0.07); },
      bad: () => tone(200, 0.25, "sawtooth", 0.06, 90),
      badge: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i === 4 ? 0.4 : 0.1, "square", 0.05, 0, i * 0.09)),
      door: () => { tone(300, 0.08, "triangle", 0.06, 500); tone(500, 0.1, "triangle", 0.05, 260, 0.08); },
      open: () => tone(700, 0.05, "triangle", 0.05, 1000),
      close: () => tone(700, 0.05, "triangle", 0.05, 450),
      knock: () => { tone(160, 0.05, "square", 0.08); tone(160, 0.05, "square", 0.08, 0, 0.15); },
      lag: () => tone(90, 0.12, "sawtooth", 0.04),
      glitch: () => { for (let i = 0; i < 4; i++) tone(200 + Math.random() * 1600, 0.03, "square", 0.03, 0, i * 0.03); },
      coin: () => { tone(988, 0.06, "square", 0.05); tone(1319, 0.18, "square", 0.05, 0, 0.06); },
      boom: () => { tone(120, 0.4, "sawtooth", 0.06, 40); },
      fanfare: () => [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i === 6 ? 0.5 : 0.12, "square", 0.05, 0, i * 0.12)),
    };
    ["pointerdown", "keydown"].forEach((ev) => document.addEventListener(ev, unlock, { passive: true }));
    return { get on() { return on(); }, set(v) { try { localStorage.setItem("story-sound", v ? "1" : "0"); } catch (e) { /* без хранилища */ } if (v) unlock(); }, play(n, a) { try { unlock(); if (LIB[n]) LIB[n](a); } catch (e) { /* звук не обязателен */ } }, tone };
  })());

  // ---------- мир ----------
  const Wd = (City.world = window.CityWorld.build());
  const MW = Wd.W * T, MH = Wd.H * T;
  const blocked = (tx, ty) => tx < 0 || ty < 0 || tx >= Wd.W || ty >= Wd.H || Wd.block[ty * Wd.W + tx] === 1;
  City.blocked = blocked;

  // кто я
  City.students = () => (window.STUDENTS || []);
  City.me = function () {
    const st = City.students().find((s) => s.id === S.me);
    if (st) return { id: st.id, nick: st.nick, sprite: st.sprite || st.id, color: st.color || "#e0a458", teacher: !!st.teacher };
    const g = S.guest || {};
    return { id: null, nick: g.nick || "Гость", sprite: g.sprite || "bit", color: g.color || "#e0a458", guest: true };
  };

  // ---------- холсты ----------
  const screen = document.createElement("canvas");
  screen.className = "cy-canvas";
  screen.setAttribute("aria-label", "Город Памятьвиль. Стрелки или WASD: идти. E или пробел: поговорить.");
  screen.tabIndex = 0;
  root.prepend(screen);
  const sx = screen.getContext("2d");
  const view = A.cnv(320, 240), vx = view.getContext("2d");
  const dark = A.cnv(320, 240), dx = dark.getContext("2d");
  let dpr = 1, scale = 2, VW = 320, VH = 240, baseVW = 320, baseVH = 240, zf = 1, es = 2;
  // поездка на Гигаколесе: камера отъезжает и показывает весь город
  const ride = (City.ride = { on: false, t: 0, k: 0, a0: 0, zmax: 1, said: {} });
  function applyZoom() { VW = Math.ceil(baseVW * zf); VH = Math.ceil(baseVH * zf); es = scale / zf; }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    const cw = root.clientWidth || window.innerWidth, ch = root.clientHeight || window.innerHeight;
    const devW = Math.round(cw * dpr), devH = Math.round(ch * dpr);
    const zoomK = [1, 0.8, 1.25][S.zoom || 0] || 1;
    const target = Math.max(260, Math.min(620, cw / 1.9)) * zoomK;
    scale = Math.max(1, Math.round(devW / target));
    baseVW = Math.ceil(devW / scale); baseVH = Math.ceil(devH / scale);
    screen.width = devW; screen.height = devH;
    screen.style.width = cw + "px"; screen.style.height = ch + "px";
    if (ride.on) ride.zmax = Math.max(1, Math.min(4, Math.min(MW / baseVW, MH / baseVH)));
    const cap = ride.on ? ride.zmax : 1;
    view.width = Math.ceil(baseVW * cap) + 2; view.height = Math.ceil(baseVH * cap) + 2; dark.width = view.width; dark.height = view.height;
    vx.imageSmoothingEnabled = false; sx.imageSmoothingEnabled = false;
    applyZoom();
  }
  City.resize = resize;
  window.addEventListener("resize", resize);

  // ---------- земля кусками 16×16 тайлов ----------
  const CH = 16, chunks = new Map();
  function chunk(cx, cy) {
    const k = cx + "," + cy;
    let c = chunks.get(k);
    if (c) return c;
    c = A.cnv(CH * T, CH * T);
    const g = c.getContext("2d"), P = A.painter(g);
    g.translate(-cx * CH * T, -cy * CH * T);
    for (let ty = cy * CH; ty < Math.min(Wd.H, (cy + 1) * CH); ty++)
      for (let tx = cx * CH; tx < Math.min(Wd.W, (cx + 1) * CH); tx++)
        {
          const k = Wd.ground[ty * Wd.W + tx];
          A.paintTile(P, k, tx, ty, (dx2, dy2) => Wd.at(tx + dx2, ty + dy2));
          if (Wd.winter && (k === "g" || k === "f" || k === "x" || k === "b")) { // зимой город припорошило
            const n = k === "b" ? 4 : 8;
            for (let i = 0; i < n; i++) { const x = tx * T + Math.floor(A.hash(tx, ty, 300 + i) * 15), y = ty * T + Math.floor(A.hash(tx, ty, 400 + i) * 16); P.r(x, y, A.hash(tx, ty, 500 + i) < 0.5 ? 2 : 1, 1, A.hash(tx, ty, 600 + i) < 0.6 ? "#eef6ff" : "#c9dcef"); }
            if (A.hash(tx, ty, 703) < 0.3) P.r(tx * T + Math.floor(A.hash(tx, ty, 704) * 10), ty * T + Math.floor(A.hash(tx, ty, 705) * 14), 4, 2, "#dfeaf6");
            if (A.hash(tx, ty, 700) < 0.25) P.r(tx * T + 3 + Math.floor(A.hash(tx, ty, 701) * 6), ty * T + 4 + Math.floor(A.hash(tx, ty, 702) * 8), 5, 2, "#eef6ff");
          }
        }
    chunks.set(k, c);
    return c;
  }

  // ---------- жители ----------
  function mk(o) {
    return Object.assign({ x: 0, y: 0, hx: 0, hy: 0, dir: 1, walk: 0, moving: false, wait: Math.random() * 2, tx: null, ty: null, alpha: 1, bob: 0 }, o);
  }
  const player = (City.player = mk({ kind: "me" }));
  function applyMe() { const m = City.me(); player.sprite = m.sprite; player.name = m.nick; player.color = m.color; }
  applyMe();
  City.applyMe = applyMe;
  const npcs = (City.npcs = []);
  (window.CityTalk.HEROES || []).forEach((h) => {
    if (!A.spriteInfo(h.id)) return;
    const x = h.at[0] * T + 8, y = h.at[1] * T + 14;
    npcs.push(mk({ kind: "hero", id: h.id, sprite: h.id, name: h.name, x, y, hx: x, hy: y, act: h.act, def: h, slow: h.slow }));
  });
  function spawnStudents() {
    for (let i = npcs.length - 1; i >= 0; i--) if (npcs[i].kind === "student") npcs.splice(i, 1);
    Wd.houses.forEach((hs, i) => {
      if (hs.s.id === S.me || hs.moved) return;
      const x = hs.door[0] + (i % 2 ? -22 : 22), y = hs.door[1] + 10;
      npcs.push(mk({ kind: "student", id: hs.s.id, sprite: hs.s.sprite || hs.s.id, name: hs.s.nick, color: hs.s.color, x, y, hx: x, hy: y, act: "wander", st: hs.s, radius: 36 }));
    });
  }
  spawnStudents();
  City.spawnStudents = spawnStudents;
  const teach = City.students().find((s) => s.teacher);
  if (teach) {
    const sd = Wd.hot.find((h) => h.bld && h.bld.talk === "school");
    const x = (sd ? sd.x : 776) + 40, y = (sd ? sd.y : 1446) + 2;
    npcs.push(mk({ kind: "teacher", id: teach.id, sprite: teach.sprite || "bitCool", name: teach.nick, color: teach.color, x, y, hx: x, hy: y, act: "idle", st: teach }));
  }
  const pet = (City.pet = mk({ kind: "pet", sprite: null, trail: [] }));

  // точка появления
  function spawnPoint() {
    if (S.x != null && !blocked(Math.floor(S.x / T), Math.floor((S.y - 2) / T))) return [S.x, S.y];
    const hs = Wd.houses.find((h) => h.s.id === S.me);
    if (hs) return [hs.door[0], hs.door[1] + 8];
    return [656, 600];
  }
  City.place = function (x, y) {
    player.x = x; player.y = y; player.path = null;
    pet.x = x - 20; pet.y = y; pet.trail = [];
    cam.x = x - VW / 2; cam.y = y - VH / 2; clampCam();
  };

  // ---------- столкновения и путь ----------
  function hits(x, y) {
    const x0 = Math.floor((x - 5) / T), x1 = Math.floor((x + 5) / T), y0 = Math.floor((y - 6) / T), y1 = Math.floor((y - 1) / T);
    return blocked(x0, y0) || blocked(x1, y0) || blocked(x0, y1) || blocked(x1, y1);
  }
  function move(e, mx, my) {
    let moved = false;
    if (mx && !hits(e.x + mx, e.y)) { e.x += mx; moved = true; }
    if (my && !hits(e.x, e.y + my)) { e.y += my; moved = true; }
    if (mx) e.dir = mx > 0 ? 1 : -1;
    return moved;
  }
  City.findPath = function (fx, fy, gx, gy) {
    const W = Wd.W, H = Wd.H;
    const s = [Math.floor(fx / T), Math.floor((fy - 2) / T)];
    let g = [Math.floor(gx / T), Math.floor((gy - 2) / T)];
    if (blocked(g[0], g[1])) { // ближайшая свободная клетка к цели
      let best = null, bd = 1e9;
      for (let r = 1; r <= 4 && !best; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const x = g[0] + dx, y = g[1] + dy;
        if (!blocked(x, y)) { const d = dx * dx + dy * dy + (dy < 0 ? 0.5 : 0); if (d < bd) { bd = d; best = [x, y]; } }
      }
      if (!best) return null;
      g = best;
    }
    if (blocked(s[0], s[1])) { // стоим впритык к предмету: начинаем с соседней свободной клетки
      let best = null;
      for (let r = 1; r <= 2 && !best; r++) for (let dy = -r; dy <= r && !best; dy++) for (let dx = -r; dx <= r; dx++) if (!blocked(s[0] + dx, s[1] + dy)) { best = [s[0] + dx, s[1] + dy]; break; }
      if (!best) return null;
      s[0] = best[0]; s[1] = best[1];
    }
    const prev = new Int32Array(W * H).fill(-1), q = new Int32Array(W * H);
    let qh = 0, qt = 0;
    const si = s[1] * W + s[0], gi = g[1] * W + g[0];
    prev[si] = si; q[qt++] = si;
    const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
    while (qh < qt) {
      const i = q[qh++];
      if (i === gi) break;
      const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of D) {
        const nx = x + dx, ny = y + dy;
        if (blocked(nx, ny)) continue;
        if (dx && dy && (blocked(x + dx, y) || blocked(x, y + dy))) continue;
        const ni = ny * W + nx;
        if (prev[ni] !== -1) continue;
        prev[ni] = i; q[qt++] = ni;
      }
    }
    if (prev[gi] === -1) return null;
    const path = [];
    for (let i = gi; i !== si; i = prev[i]) path.push([(i % W) * T + 8, ((i / W) | 0) * T + 12]);
    path.reverse();
    // спрямляем путь, где видно напрямую
    const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4); for (let k = 1; k < n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n; if (hits(x, y)) return false; } return true; };
    const out = [];
    let cur = [fx, fy], j = 0;
    while (j < path.length) {
      let far = j;
      for (let k = path.length - 1; k > j; k--) if (clear(cur, path[k])) { far = k; break; }
      out.push(path[far]); cur = path[far]; j = far + 1;
    }
    return out;
  };
  City.walkTo = function (x, y, then) {
    const p = City.findPath(player.x, player.y, x, y);
    player.path = p && p.length ? p : null;
    player.then = then || null;
    if (!player.path && then) then();
    return !!player.path;
  };

  // ---------- ввод ----------
  const keys = new Set();
  const K = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
  City.busy = () => ride.on || !!(City.ui && City.ui.busy && City.ui.busy());
  window.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (City.ui && City.ui.key && City.ui.key(e)) { e.preventDefault(); return; }
    if (K[e.code]) { keys.add(e.code); player.path = null; e.preventDefault(); }
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") keys.add("Shift");
    if ((e.code === "KeyE" || e.code === "Space" || e.code === "Enter") && !City.busy()) { e.preventDefault(); interact(); }
    if (e.code === "KeyM" && City.ui) City.ui.map();
  });
  window.addEventListener("keyup", (e) => { keys.delete(e.code); if (e.code.startsWith("Shift")) keys.delete("Shift"); });
  window.addEventListener("blur", () => keys.clear());
  // касание: короткое нажатие = идти туда, протянуть = джойстик
  let touch = null;
  const joy = document.createElement("div");
  joy.className = "cy-joy"; joy.hidden = true; joy.innerHTML = "<span></span>";
  root.appendChild(joy);
  screen.addEventListener("pointerdown", (e) => {
    if (City.busy()) return;
    screen.focus({ preventScroll: true });
    touch = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), drag: false };
    try { screen.setPointerCapture(e.pointerId); } catch (err) { /* старые браузеры */ }
  });
  screen.addEventListener("pointermove", (e) => {
    if (!touch || touch.id !== e.pointerId) return;
    touch.x = e.clientX; touch.y = e.clientY;
    if (!touch.drag && Math.hypot(touch.x - touch.x0, touch.y - touch.y0) > 14) {
      touch.drag = true; player.path = null;
      const r = root.getBoundingClientRect();
      joy.hidden = false; joy.style.left = touch.x0 - r.left + "px"; joy.style.top = touch.y0 - r.top + "px";
    }
    if (touch.drag) {
      const dx = touch.x - touch.x0, dy = touch.y - touch.y0, d = Math.hypot(dx, dy), k = Math.min(1, d / 46);
      joy.firstChild.style.transform = `translate(${(dx / (d || 1)) * k * 26}px, ${(dy / (d || 1)) * k * 26}px)`;
    }
  });
  function endTouch(e) {
    if (!touch || touch.id !== e.pointerId) return;
    const t = touch; touch = null; joy.hidden = true;
    if (t.drag || City.busy()) return;
    const r = screen.getBoundingClientRect();
    const wx = cam.x + ((t.x - r.left) * dpr) / es, wy = cam.y + ((t.y - r.top) * dpr) / es;
    tapWorld(wx, wy);
  }
  screen.addEventListener("pointerup", endTouch);
  screen.addEventListener("pointercancel", (e) => { if (touch && touch.id === e.pointerId) { touch = null; joy.hidden = true; } });
  function tapWorld(wx, wy) {
    // нажали на жителя или предмет: подходим и говорим
    let best = null, bd = 30;
    targets().forEach((o) => {
      const d = Math.hypot(o.x - wx, (o.y - (o.h || 20) / 2) - wy);
      if (d < bd) { bd = d; best = o; }
    });
    if (best) {
      const d = Math.hypot(best.x - player.x, best.y - player.y);
      if (d < (best.r || 26) + 4) { interact(best); return; }
      City.walkTo(best.x, best.y + 6, () => { if (Math.hypot(best.x - player.x, best.y - player.y) < (best.r || 26) + 14) interact(best); });
      mark = { x: best.x, y: best.y, t: 0.6 };
      return;
    }
    City.walkTo(wx, wy);
    mark = { x: wx, y: wy, t: 0.6 };
  }
  let mark = null;

  // ---------- взаимодействие ----------
  function targets() {
    const out = [];
    Wd.hot.forEach((h) => { if (!h.off) out.push(Object.assign(h, { h: 24 })); });
    npcs.forEach((n) => { if (n.hidden || n.alpha < 0.3) return; out.push({ kind: "npc", npc: n, x: n.x, y: n.y, r: 26, h: 36 }); });
    return out;
  }
  City.near = null;
  function findNear() {
    let best = null, bd = 1e9;
    for (const o of targets()) {
      const d = Math.hypot(o.x - player.x, (o.y - player.y) * 1.3);
      if (d < (o.r || 24) && d < bd) { bd = d; best = o; }
    }
    City.near = best;
    return best;
  }
  function interact(o) {
    o = o || findNear();
    if (!o || !City.ui) return;
    player.path = null;
    if (o.kind === "npc") { const n = o.npc; n.talking = true; n.dir = player.x < n.x ? -1 : 1; player.dir = n.x < player.x ? -1 : 1; }
    City.ui.interact(o);
  }
  City.interact = interact;

  // ---------- камера ----------
  const cam = (City.cam = { x: 0, y: 0 });
  function clampCam() {
    cam.x = Math.max(0, Math.min(MW - VW, cam.x));
    cam.y = Math.max(0, Math.min(MH - VH, cam.y));
    if (VW > MW) cam.x = (MW - VW) / 2;
    if (VH > MH) cam.y = (MH - VH) / 2;
  }

  // ---------- районы ----------
  let curDistrict = null;
  function districtAt(x, y) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    return Wd.districts.find((d) => d.open && tx >= d.x0 && tx <= d.x1 && ty >= d.y0 && ty <= d.y1) || null;
  }

  // ---------- биты на земле ----------
  const groundBits = Wd.bits.filter((b) => b.x != null);
  City.giveBit = function (id) {
    if (S.bits[id]) return false;
    S.bits[id] = Date.now(); City.save();
    const n = Object.keys(S.bits).length;
    SND.play("coin");
    burst(player.x, player.y - 30, ["#ffe066", "#5cf29a", "#ffffff"], 18);
    if (City.ui) City.ui.toast(`Найден бит ${n} из 8!` + (n === 8 ? " Байт собран!" : ""), "bit");
    if (n === 8 && City.ui) setTimeout(() => City.ui.byteDone(), 900);
    return true;
  };

  // ---------- частицы и эффекты ----------
  const parts = [];
  function burst(x, y, cols, n) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 70; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0.8 + Math.random() * 0.6, c: cols[i % cols.length] }); }
  }
  City.burst = burst;
  City.fireworks = function (secs) { City.fx.fw = Math.max(City.fx.fw || 0, secs || 6); };
  City.fx = { party: 0, matrix: 0, rain: 0, fps: false, fw: 0, shake: 0 };
  const packets = [];
  Wd.lanes.forEach((l, i) => {
    const len = l.h ? l.x1 - l.x0 : l.y1 - l.y0, n = Math.max(1, Math.round(len / 140));
    for (let k = 0; k < n; k++) packets.push({ l, p: Math.random() * len, len, v: (40 + Math.random() * 40) * (k % 2 ? 1 : -1), c: ["#fff3b0", "#8fdcff", "#b6ffcf", "#ffb3ec"][(i + k) % 4] });
  });
  const flies = Array.from({ length: 26 }, () => ({ x: Math.random() * MW, y: 300 + Math.random() * (MH - 300), a: Math.random() * 6, s: 0.5 + Math.random() }));

  // ---------- время суток ----------
  City.darkness = function () {
    if (S.light === "day") return 0;
    if (S.light === "night") return 0.66;
    const d = new Date(), h = d.getHours() + d.getMinutes() / 60;
    if (h >= 7.5 && h < 17.5) return 0;
    if (h >= 17.5 && h < 20.5) return ((h - 17.5) / 3) * 0.66;
    if (h >= 20.5 || h < 5.5) return 0.66;
    return ((7.5 - h) / 2) * 0.66;
  };

  // ---------- обновление ----------
  let last = performance.now(), time = 0, fpsN = 0, fpsT = 0, fpsV = 60, stepT = 0;
  function update(dt) {
    time += dt;
    if (Wd.wheel) { if (ride.on) updRide(dt); else Wd.wheel.ang += dt * 0.11; }
    const busy = City.busy();
    // игрок
    let ix = 0, iy = 0;
    if (!busy) {
      keys.forEach((k) => { if (K[k]) { ix += K[k][0]; iy += K[k][1]; } });
      if (touch && touch.drag) { const dx = touch.x - touch.x0, dy = touch.y - touch.y0, d = Math.hypot(dx, dy); if (d > 8) { ix = dx / d; iy = dy / d; } }
    }
    const run = keys.has("Shift") ? 1.6 : 1;
    let sp = 84 * run * dt, moved = false;
    if (ix || iy) {
      const d = Math.hypot(ix, iy); ix /= d; iy /= d;
      moved = move(player, ix * sp, iy * sp);
      if (!moved && ix && iy) moved = move(player, ix * sp, 0) || move(player, 0, iy * sp);
    } else if (player.path && !busy) {
      const p = player.path[0], dx = p[0] - player.x, dy = p[1] - player.y, d = Math.hypot(dx, dy);
      if (d < 3) { player.path.shift(); if (!player.path.length) { player.path = null; const th = player.then; player.then = null; if (th) th(); } }
      else {
        const k = Math.min(1, (sp * 1.15) / d);
        moved = move(player, dx * k, dy * k);
        if (!moved) { player.stuck = (player.stuck || 0) + dt; if (player.stuck > 0.4) { player.path = null; player.stuck = 0; } } else player.stuck = 0;
      }
    }
    player.moving = moved;
    if (moved) { player.walk += dt * 9 * run; stepT += dt * run; if (stepT > 0.32) { stepT = 0; SND.play("step"); } }
    // питомец идёт следом
    if (S.pet) {
      pet.sprite = S.pet;
      if (moved || !pet.trail.length) pet.trail.push([player.x, player.y]);
      if (pet.trail.length > 22) {
        const [tx, ty] = pet.trail.shift();
        if (Math.abs(tx - pet.x) > 0.3) pet.dir = tx > pet.x ? 1 : -1;
        pet.moving = Math.hypot(tx - pet.x, ty - pet.y) > 0.2;
        pet.x = tx; pet.y = ty;
        if (pet.moving) pet.walk += dt * 9;
      } else pet.moving = false;
    }
    // жители
    npcs.forEach((n) => updNpc(n, dt));
    // камера
    if (!ride.on) {
      const tx = player.x - VW / 2, ty = player.y - 24 - VH / 2;
      cam.x += (tx - cam.x) * Math.min(1, dt * 6); cam.y += (ty - cam.y) * Math.min(1, dt * 6);
      clampCam();
    }
    // биты
    groundBits.forEach((b) => { if (!S.bits[b.id] && Math.hypot(b.x - player.x, b.y - player.y) < 14) City.giveBit(b.id); });
    // район
    const d = districtAt(player.x, player.y);
    if (d && d !== curDistrict) { curDistrict = d; if (City.ui && time > 0.5) City.ui.title(d.name, d.sub || "Месяц " + d.month); }
    // кнопка действия и подсказка
    findNear();
    if (City.ui && City.ui.near) City.ui.near(City.near);
    // частицы
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; } p.vy += 120 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    packets.forEach((p) => { p.p += p.v * dt; if (p.p < 0) p.p += p.len; if (p.p > p.len) p.p -= p.len; });
    ["party", "matrix", "rain", "fw", "shake"].forEach((k) => { if (City.fx[k] > 0) City.fx[k] = Math.max(0, City.fx[k] - dt); });
    if (City.fx.fw > 0 && Math.random() < dt * 3) { const fx = cam.x + Math.random() * VW, fy = cam.y + Math.random() * VH * 0.5; burst(fx, fy, [["#ff6b6b", "#ffe066"], ["#5cf29a", "#8fdcff"], ["#ff8fe0", "#ffffff"]][Math.floor(Math.random() * 3)], 26); SND.play("blip", 200 + Math.random() * 300); }
    if (mark) { mark.t -= dt; if (mark.t <= 0) mark = null; }
    // сохранение позиции
    saveT += dt;
    if (saveT > 3) { saveT = 0; S.x = Math.round(player.x); S.y = Math.round(player.y); City.save(); }
  }

  // жители не встают прямо в дверях, чтобы не мешать войти
  const doors = Wd.hot.filter((h) => ["door", "kiosk", "arcade", "fun", "wheel", "records"].includes(h.kind));
  function nearDoor(x, y, n) { return doors.some((h) => Math.abs(h.x - x) < 26 && Math.abs(h.y - y) < 20 && !(n.st && h.home === n.st.id)); }
  const ZOOM_PTS = [[24, 62], [33, 62], [33, 52], [18, 52], [18, 62]].map(([x, y]) => [x * T + 8, y * T + 10]);
  function updNpc(n, dt) {
    const dP = Math.hypot(player.x - n.x, player.y - n.y);
    if (n.talking && !City.busy()) n.talking = false;
    n.bob = City.fx.party > 0 ? Math.abs(Math.sin(time * 8 + n.x)) * 4 : 0;
    if (n.hiddenUntil) { if (Date.now() < n.hiddenUntil) { n.hidden = true; return; } n.hidden = false; n.hiddenUntil = 0; }
    if (n.kind === "teacher") n.hidden = S.me === n.id;
    if (n.hidden && n.kind === "teacher") return;
    // кто гуляет с игроком, тот идёт следом, а не стоит на своём месте
    const walking = !!S.pet && n.sprite === S.pet;
    if (walking !== !!n.petAway) { n.petAway = walking; n.hidden = walking; if (!walking) { n.x = n.hx; n.y = n.hy; } }
    if (walking) return;
    if (n.talking) { n.moving = false; return; }
    const act = n.act;
    if (act === "idle" || act === "frozen" || act === "stuck") {
      n.moving = false;
      if (act === "idle" && dP < 70) n.dir = player.x < n.x ? -1 : 1;
      return;
    }
    if (act === "disguise") { n.revealed = dP < 44 ? 1.5 : Math.max(0, (n.revealed || 0) - dt); n.moving = false; return; }
    if (act === "ghost") {
      if (n.vanish > 0) { n.vanish -= dt; n.alpha = 0; if (n.vanish <= 0) { const a = Math.random() * 6.28, r = 30 + Math.random() * 60; const x = n.hx + Math.cos(a) * r, y = n.hy + Math.sin(a) * r; if (!hits(x, y)) { n.x = x; n.y = y; } } return; }
      n.alpha = 0.55 + Math.sin(time * 5 + n.hx) * 0.25 + (Math.random() < 0.04 ? -0.4 : 0);
      if (dP < 34 && !n.caught) { n.vanish = 1.4; SND.play("glitch"); return; }
    }
    if (act === "zoom") {
      n.wp = n.wp || 0;
      const p = ZOOM_PTS[n.wp], ddx = p[0] - n.x, ddy = p[1] - n.y, d = Math.hypot(ddx, ddy);
      if (d < 4) { n.wp = (n.wp + 1) % ZOOM_PTS.length; n.wait = Math.random() < 0.3 ? 0.6 : 0; }
      if (n.wait > 0) { n.wait -= dt; n.moving = false; return; }
      const k = Math.min(1, (130 * dt) / (d || 1));
      n.x += ddx * k; n.y += ddy * k; n.dir = ddx > 0 ? 1 : -1; n.moving = true; n.walk += dt * 14;
      return;
    }
    // гуляют: wander, lag, glitch, ghost
    if (n.wait > 0) { n.wait -= dt; n.moving = false; }
    else {
      if (n.tx == null) {
        const r = n.radius || 52;
        for (let k = 0; k < 6; k++) {
          const a = Math.random() * 6.28, rr = Math.random() * r, x = n.hx + Math.cos(a) * rr, y = n.hy + Math.sin(a) * rr * 0.7;
          if (!hits(x, y) && !nearDoor(x, y, n)) { n.tx = x; n.ty = y; break; }
        }
        if (n.tx == null) { n.wait = 1; return; }
      }
      const ddx = n.tx - n.x, ddy = n.ty - n.y, d = Math.hypot(ddx, ddy);
      const sp = (n.slow ? 14 : 30) * dt;
      if (d < 2) { n.tx = null; n.wait = 1 + Math.random() * 3; n.moving = false; }
      else { const ok = move(n, (ddx / d) * Math.min(sp, d), (ddy / d) * Math.min(sp, d)); n.moving = ok; if (!ok) { n.tx = null; n.wait = 0.5; } else n.walk += dt * (n.slow ? 4 : 8); }
    }
    if (act === "lag") { // показываем положение рывками, иногда откатывает назад
      n.lagT = (n.lagT || 0) - dt;
      if (n.lagT <= 0) { n.lagT = 0.35 + Math.random() * 0.4; if (Math.random() < 0.18 && n.lx != null) { n.x = n.lx; n.y = n.ly; if (dP < 160) SND.play("lag"); } n.lx = n.x; n.ly = n.y; n.sx = n.x; n.sy = n.y; }
    }
    if (act === "glitch") {
      n.gT = (n.gT || 2 + Math.random() * 3) - dt;
      if (n.gT <= 0) { n.gT = 2 + Math.random() * 4; n.glitch = 0.35; const x = n.x + (Math.random() - 0.5) * 24, y = n.y + (Math.random() - 0.5) * 12; if (!hits(x, y)) { n.x = x; n.y = y; } if (dP < 140) SND.play("glitch"); }
      if (n.glitch > 0) n.glitch -= dt;
    }
  }

  // ---------- отрисовка ----------
  function drawSprite(ctx, name, x, y, dir, o) {
    o = o || {};
    const c = A.sprite(name, o.mode);
    if (!c) return 0;
    const step = o.moving ? Math.round(Math.sin(o.walk || 0) * 1.2) : 0;
    const bob = o.moving ? (Math.abs(Math.sin(o.walk || 0)) > 0.7 ? -1 : 0) : 0;
    const dx = Math.round(x - c.width / 2), dy = Math.round(y - c.height + bob - (o.bob || 0));
    // тень
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y - 1), 10, 3, 0, 0, Math.PI * 2); ctx.fill();
    if (o.alpha != null && o.alpha < 1) ctx.globalAlpha = Math.max(0, o.alpha);
    if (dir < 0) { ctx.save(); ctx.translate(dx + c.width, dy); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0); ctx.restore(); }
    else ctx.drawImage(c, dx, dy);
    if (step && o.moving) { /* лёгкий шаг: тень ног */ }
    ctx.globalAlpha = 1;
    return c.height;
  }
  function npcSprite(n) {
    if (n.act === "frozen") return n.sprite;
    const S2 = window.HD_SPRITES;
    if (n.talking) { const happy = S2[n.sprite + "Happy"] ? n.sprite + "Happy" : S2[n.sprite + "Laugh"] ? n.sprite + "Laugh" : n.sprite; return happy; }
    if (!n.moving && S2[n.sprite + "Blink"] && (Math.floor(time * 10 + n.hx) % 37) === 0) return n.sprite + "Blink";
    return n.sprite;
  }

  function render() {
    const t = time * 1000, night = City.darkness();
    let shx = 0, shy = 0;
    if (City.fx.shake > 0) { shx = Math.round((Math.random() - 0.5) * 6); shy = Math.round((Math.random() - 0.5) * 6); }
    const cx = Math.round(cam.x) + shx, cy = Math.round(cam.y) + shy;
    vx.setTransform(1, 0, 0, 1, 0, 0);
    vx.fillStyle = "#0d1210"; vx.fillRect(0, 0, VW, VH);
    vx.translate(-cx, -cy);
    // земля
    const c0 = Math.max(0, Math.floor(cx / (CH * T))), c1 = Math.floor((cx + VW) / (CH * T)), r0 = Math.max(0, Math.floor(cy / (CH * T))), r1 = Math.floor((cy + VH) / (CH * T));
    for (let ry = r0; ry <= r1; ry++) for (let rx = c0; rx <= c1; rx++) if (rx * CH < Wd.W && ry * CH < Wd.H) vx.drawImage(chunk(rx, ry), rx * CH * T, ry * CH * T);
    // вода течёт, по ней плывут биты
    const tx0 = Math.max(0, Math.floor(cx / T)), tx1 = Math.min(Wd.W - 1, Math.floor((cx + VW) / T)), ty0 = Math.max(0, Math.floor(cy / T)), ty1 = Math.min(Wd.H - 1, Math.floor((cy + VH) / T));
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      if (Wd.ground[ty * Wd.W + tx] !== "w") continue;
      const h = A.hash(tx, ty, 77), x = tx * T, y = ty * T;
      const ph = (time * 14 + h * 16) % 16;
      vx.fillStyle = C.waterL; vx.fillRect(Math.round(x + ph), y + 4 + Math.floor(h * 6), 4, 1);
      vx.fillStyle = C.waterM; vx.fillRect(Math.round(x + ((ph + 8) % 16)), y + 11, 3, 1);
      if (h < 0.14) A.text(vx, h < 0.07 ? "0" : "1", Math.round(x + ((time * 10 + h * 99) % 16)) - 2, y + 5, "rgba(143,220,255,0.75)");
    }
    // пакеты бегут по медным дорожкам
    packets.forEach((p) => {
      const l = p.l;
      let x, y;
      if (l.h) { x = l.x0 + p.p; y = l.y + (p.v > 0 ? -5 : 4); } else { y = l.y0 + p.p; x = l.x + (p.v > 0 ? 4 : -5); }
      if (x < cx - 8 || x > cx + VW + 8 || y < cy - 8 || y > cy + VH + 8) return;
      vx.fillStyle = "rgba(255,240,180,0.35)";
      if (l.h) vx.fillRect(Math.round(x - Math.sign(p.v) * 6), Math.round(y), 6, 2); else vx.fillRect(Math.round(x), Math.round(y - Math.sign(p.v) * 6), 2, 6);
      vx.fillStyle = p.c; vx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
    });
    // тени зданий
    vx.fillStyle = "rgba(0,0,0,0.16)";
    Wd.objs.forEach((o) => { if (o.t === "bld" && !o.locked && o.x < cx + VW && o.x + o.w > cx && o.base > cy && o.y < cy + VH) vx.fillRect(o.x + 4, o.base, o.w - 2, 5); });
    const bl = blimpPos();
    vx.fillStyle = "rgba(0,0,0,0.13)"; vx.beginPath(); vx.ellipse(Math.round(bl.x + 6), Math.round(bl.y + 150), 34, 9, 0, 0, Math.PI * 2); vx.fill();
    // всё, что стоит на земле, по порядку снизу
    const list = [];
    Wd.objs.forEach((o) => {
      const bx = o.box;
      const w = bx ? bx[2] : o.t === "bld" ? o.w : o.img ? o.img.c.width : 40, h = bx ? bx[3] : o.t === "bld" ? o.h : o.img ? o.img.c.height : 80;
      const x0 = bx ? bx[0] : o.t === "bld" ? o.x : o.x - (o.img ? o.img.ax : 20), y0 = bx ? bx[1] : o.t === "bld" ? o.y : o.y - (o.img ? o.img.ay : 70);
      if (x0 > cx + VW || x0 + w < cx || y0 > cy + VH || y0 + h < cy) return;
      list.push({ y: o.base, o });
    });
    npcs.forEach((n) => { if (!n.hidden && n.x > cx - 40 && n.x < cx + VW + 40 && n.y > cy - 10 && n.y < cy + VH + 50) list.push({ y: n.y, n }); });
    if (!ride.on) { list.push({ y: player.y, n: player }); if (S.pet && pet.sprite) list.push({ y: pet.y, n: pet }); }
    groundBits.forEach((b) => { if (!S.bits[b.id]) list.push({ y: b.y, bit: b }); });
    list.sort((a, b) => a.y - b.y);
    for (const it of list) {
      if (it.o) drawObj(it.o, t, night);
      else if (it.bit) drawBit(it.bit, t);
      else drawEnt(it.n, t);
    }
    drawStrings(t, cx, cy, false);
    for (let i = flyBalloons.length - 1; i >= 0; i--) { const b = flyBalloons[i]; b.t += 1 / 60; b.y -= 0.6; b.x += Math.sin(b.t * 2) * 0.3; if (b.t > 8) { flyBalloons.splice(i, 1); continue; } vx.globalAlpha = Math.max(0, 1 - b.t / 8); vx.fillStyle = b.c; vx.fillRect(Math.round(b.x) - 5, Math.round(b.y) - 7, 10, 14); vx.fillRect(Math.round(b.x) - 3, Math.round(b.y) - 9, 6, 18); vx.fillStyle = "rgba(255,255,255,0.6)"; vx.fillRect(Math.round(b.x), Math.round(b.y) + 9, 1, 8); vx.globalAlpha = 1; }
    // частицы
    parts.forEach((p) => { vx.fillStyle = p.c; vx.globalAlpha = Math.min(1, p.life * 1.5); vx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); });
    vx.globalAlpha = 1;
    if (mark) { vx.strokeStyle = "rgba(255,255,255," + (mark.t * 1.4).toFixed(2) + ")"; vx.beginPath(); vx.ellipse(mark.x, mark.y, 8 + (0.6 - mark.t) * 10, 3 + (0.6 - mark.t) * 4, 0, 0, Math.PI * 2); vx.stroke(); }
    // ночь
    if (night > 0.01) drawNight(night, cx, cy, t);
    if (City.fx.party > 0) {
      vx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 4; i++) { const g = vx.createRadialGradient(cx + VW * (0.5 + 0.4 * Math.sin(time * 1.3 + i * 1.6)), cy + VH * (0.5 + 0.4 * Math.cos(time * 1.1 + i)), 4, cx + VW * (0.5 + 0.4 * Math.sin(time * 1.3 + i * 1.6)), cy + VH * (0.5 + 0.4 * Math.cos(time * 1.1 + i)), 120); g.addColorStop(0, `hsla(${(time * 120 + i * 90) % 360},100%,60%,0.35)`); g.addColorStop(1, "rgba(0,0,0,0)"); vx.fillStyle = g; vx.fillRect(cx, cy, VW, VH); }
      vx.globalCompositeOperation = "source-over";
    }
    if (Wd.winter && !City.fx.rain) {
      const k = reduced() ? 40 : 130;
      for (let i = 0; i < k; i++) {
        const h1 = A.hash(i, 11, 3), h2 = A.hash(i, 17, 5), sp = 14 + h1 * 22;
        const x = cx + ((((h2 * 977 - cx * 0.25 + Math.sin(time * 0.8 + i) * 8) % VW) + VW) % VW);
        const y = cy + ((((h1 * 613 + time * sp - cy * 0.25) % VH) + VH) % VH);
        vx.fillStyle = i % 3 ? "rgba(255,255,255,0.85)" : "rgba(220,236,255,0.7)";
        vx.fillRect(Math.round(x), Math.round(y), i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
      }
    }
    drawBlimp(bl, t, night);
    if (City.fx.rain > 0) { for (let i = 0; i < 70; i++) { const h = A.hash(i, 3, 9), x = cx + ((h * 997 + time * 20) % VW), y = cy + ((A.hash(i, 5, 2) * VH + time * (90 + h * 60)) % VH); A.text(vx, h < 0.5 ? "0" : "1", Math.round(x), Math.round(y), "rgba(143,220,255,0.8)"); } }
    vx.setTransform(1, 0, 0, 1, 0, 0);
    // на экран
    sx.setTransform(1, 0, 0, 1, 0, 0);
    sx.imageSmoothingEnabled = false;
    sx.imageSmoothingEnabled = zf > 1.001;
    sx.drawImage(view, 0, 0, VW, VH, 0, 0, VW * es, VH * es);
    sx.imageSmoothingEnabled = false;
    drawLabels(cx, cy);
    if (City.fx.matrix > 0) drawMatrix();
    if (City.fx.fps) { fpsN++; fpsT += 1; sx.font = `${Math.round(12 * dpr)}px monospace`; sx.fillStyle = "#5cf29a"; sx.fillText("FPS " + fpsV, 8 * dpr, screen.height - 10 * dpr); }
  }
  function drawObj(o, t, night) {
    if (o.t === "bld") {
      vx.drawImage(o.img.c, o.x, o.y);
      if (o.img.anim) o.img.anim(vx, t, o.x, o.y, night > 0.2);
      if (o.img.fire) for (let k = 0; k < 10; k++) { const x = o.x + 14 + k * 23, f = Math.sin(t / 90 + k) * 2; vx.fillStyle = "#ff7a2f"; vx.fillRect(x, o.y + 34 + f, 6, 8 - f); vx.fillStyle = "#ffe066"; vx.fillRect(x + 2, o.y + 38 + f, 2, 4); }
      if (o.img.beacon) { const a = (t / 900) % (Math.PI * 2); vx.fillStyle = "rgba(255,240,150,0.35)"; vx.beginPath(); vx.moveTo(o.x + 60, o.y + 21); vx.lineTo(o.x + 60 + Math.cos(a) * 120 - 10, o.y + 21 + Math.sin(a) * 30); vx.lineTo(o.x + 60 + Math.cos(a) * 120 + 10, o.y + 21 + Math.sin(a) * 30 + 8); vx.fill(); }
      if (o.home && City.rankOf) { // флажок на крыше у тройки лидеров рейтинга
        const r = City.rankOf(o.home);
        if (r && r <= 3) {
          const px = o.x + 18, py = o.y + 14, wave = Math.floor(t / 250) % 2;
          vx.fillStyle = "#2b2f3a"; vx.fillRect(px, py - 22, 2, 24);
          vx.fillStyle = ["#ffd23f", "#d8dde8", "#e08a4a"][r - 1]; vx.fillRect(px + 2, py - 22, 13, 9 + wave); vx.fillRect(px + 15, py - 21 + wave, 2, 7);
          vx.fillStyle = ["#a8741f", "#8a91a1", "#8a4a1f"][r - 1]; vx.fillRect(px + 2, py - 14 + wave, 13, 1);
          A.text(vx, String(r), px + 7, py - 20 + wave, "#14161c");
        }
      }
      if (o.locked) { // туман над будущим районом
        vx.fillStyle = "rgba(13,18,16,0.45)"; vx.fillRect(o.x, o.y, o.w, o.h);
      }
      return;
    }
    if (o.t === "statue") { drawStatue(o, t); return; }
    if (o.t === "wheel") { drawWheel(o, t, night); return; }
    const p = o.img;
    vx.drawImage(p.c, Math.round(o.x - p.ax), Math.round(o.y - p.ay));
    if (p.anim) propAnim(p.anim, o, t);
  }
  function propAnim(kind, o, t) {
    const x = Math.round(o.x - o.img.ax), y = Math.round(o.y - o.img.ay);
    if (kind === "fn") { o.img.fx(vx, t, x, y, o); return; }
    if (kind === "fountain") {
      for (let i = 0; i < 8; i++) { const k = ((t / 700 + i / 8) % 1), a = (i / 8) * Math.PI * 2; const px = x + 28 + Math.cos(a) * k * 18, py = y + 10 - Math.sin(k * Math.PI) * 10 + k * 18; vx.fillStyle = i % 2 ? "#8fdcff" : "#ffffff"; vx.fillRect(Math.round(px), Math.round(py), 2, 2); }
      A.text(vx, Math.floor(t / 500) % 2 ? "1" : "0", x + 26, y + 1 - Math.floor((t / 150) % 4), "#8fdcff");
    } else if (kind === "rack") {
      for (let i = 0; i < 6; i++) { vx.fillStyle = A.hash(i, Math.floor(t / 180), o.x) < 0.5 ? "#5cf29a" : "#1f5c3a"; vx.fillRect(x + 13, y + 5 + i * 4, 1, 1); vx.fillStyle = A.hash(i, Math.floor(t / 230), o.y) < 0.3 ? "#ffb020" : "#5a3a10"; vx.fillRect(x + 11, y + 5 + i * 4, 1, 1); }
    } else if (kind === "kiosk") {
      vx.fillStyle = "#0b120e"; vx.fillRect(x + 2, y + 2, 18, 18);
      A.text(vx, ">_", x + 4, y + 5, Math.floor(t / 500) % 2 ? "#5cf29a" : "#2f7a50");
      vx.fillStyle = "#2f7a50"; vx.fillRect(x + 4, y + 13, 12, 1); vx.fillRect(x + 4, y + 16, 8, 1);
    } else if (kind === "arcade") {
      const f = Math.floor(t / 120);
      vx.fillStyle = "#0b0f1a"; vx.fillRect(x + 3, y + 9, 16, 12);
      for (let i = 0; i < 3; i++) { vx.fillStyle = ["#ffe066", "#5cf29a", "#ff6b6b"][i]; vx.fillRect(x + 4 + ((f * (i + 1) + i * 5) % 13), y + 10 + ((f + i * 4) % 9), 2, 2); }
      vx.fillStyle = "#6cc7ff"; vx.fillRect(x + 4 + (f % 12), y + 19, 4, 1);
    } else if (kind === "billboard") {
      const msgs = [["ПАМЯТЬВИЛЬ", "#ffe066"], ["1 БАЙТ = 8 БИТ", "#5cf29a"], ["ДЕЛАЙ БЭКАП!", "#ff8fa3"], ["CTRL+S", "#8fdcff"], ["FPS 60", "#ffb020"], ["НЕ ЖМИ DEL", "#ff6b6b"]];
      const m = msgs[Math.floor(t / 2600) % msgs.length];
      vx.fillStyle = "#0b0f1a"; vx.fillRect(x + 2, y + 2, 52, 28);
      const tw = A.textW(m[0]);
      A.text(vx, m[0], x + 28 - Math.floor(tw / 2), y + 13, m[1]);
      for (let i = 0; i < 6; i++) { vx.fillStyle = (i + Math.floor(t / 200)) % 2 ? m[1] : "#2b2f3a"; vx.fillRect(x + 6 + i * 8, y + 25, 4, 1); }
    } else if (kind === "xmas") {
      const cols = ["#ff3b3b", "#ffe066", "#5cf29a", "#6cc7ff", "#ff8fe0"];
      const L = [[12, 20], [28, 18], [9, 31], [22, 33], [37, 29], [7, 44], [17, 45], [30, 43], [41, 46], [11, 53], [25, 55], [38, 53]];
      L.forEach(([lx, ly], i) => { if ((Math.floor(t / 350) + i) % 3 === 0) return; vx.fillStyle = cols[(i + Math.floor(t / 1050)) % cols.length]; vx.fillRect(x + lx, y + ly, 2, 2); });
      if (Math.floor(t / 300) % 4 === 0) { vx.fillStyle = "#ffffff"; vx.fillRect(x + 24, y - 2, 1, 2); vx.fillRect(x + 20, y + 4, 2, 1); vx.fillRect(x + 27, y + 4, 2, 1); }
    } else if (kind === "antenna") {
      vx.fillStyle = Math.floor(t / 600) % 2 ? "#ff3b3b" : "#5a1010"; vx.fillRect(x + 9, y, 3, 3);
    }
  }
  function drawBit(b, t) {
    const k = Math.sin(t / 300 + b.id) * 2, spin = Math.abs(Math.cos(t / 260 + b.id));
    const w = Math.max(1, Math.round(9 * spin));
    vx.fillStyle = "rgba(0,0,0,0.25)"; vx.fillRect(b.x - 4, b.y - 1, 8, 2);
    vx.fillStyle = "#a8741f"; vx.fillRect(Math.round(b.x - w / 2) - 1, Math.round(b.y - 16 + k), w + 2, 11);
    vx.fillStyle = "#ffe066"; vx.fillRect(Math.round(b.x - w / 2), Math.round(b.y - 15 + k), w, 9);
    if (spin > 0.5) A.text(vx, "1", Math.round(b.x - 1), Math.round(b.y - 13 + k), "#a8741f");
    if (Math.floor(t / 200 + b.id) % 5 === 0) { vx.fillStyle = "#ffffff"; vx.fillRect(Math.round(b.x + 4), Math.round(b.y - 18 + k), 1, 1); }
  }
  function drawEnt(n, t) {
    if (n.kind === "pet" && !S.pet) return;
    if (n.act === "disguise" && !(n.revealed > 0) && !n.talking) {
      const f = A.fileIcon();
      vx.drawImage(f.c, Math.round(n.x - f.ax), Math.round(n.y - f.ay));
      return;
    }
    let x = n.x, y = n.y;
    if (n.act === "lag" && n.sx != null) { x = n.sx; y = n.sy; }
    const name = n === player ? player.sprite : n.kind === "pet" ? pet.sprite : npcSprite(n);
    const o = { moving: n.moving, walk: n.walk, bob: n.bob || (City.fx.party > 0 && n === player ? Math.abs(Math.sin(time * 8)) * 4 : 0), alpha: n.alpha };
    if (n.act === "glitch" && n.glitch > 0) {
      vx.globalAlpha = 0.6; vx.globalCompositeOperation = "lighter";
      const c = A.sprite(name); if (c) { vx.drawImage(c, Math.round(x - c.width / 2) - 2, Math.round(y - c.height)); vx.drawImage(c, Math.round(x - c.width / 2) + 2, Math.round(y - c.height) + 1); }
      vx.globalAlpha = 1; vx.globalCompositeOperation = "source-over";
    }
    if (n === player && S.crown) {
      // сияние вокруг собравшего байт
      vx.fillStyle = `rgba(255,224,102,${(0.18 + Math.sin(t / 300) * 0.08).toFixed(2)})`;
      vx.beginPath(); vx.ellipse(Math.round(x), Math.round(y - 2), 15, 5, 0, 0, Math.PI * 2); vx.fill();
    }
    const h = drawSprite(vx, name, x, y, n.dir, o) - A.spriteTop(name);
    n.h = h;
    const headY = y - h - 2 + (o.moving && Math.abs(Math.sin(n.walk)) > 0.7 ? -1 : 0) - (o.bob || 0);
    if (n === player && S.crown) drawCrown(x, headY);
    else if (n === player && S.hat && Wd.winter) drawHat(x, headY + 7, n.dir);
    if (n.act === "frozen") { vx.fillStyle = "rgba(200,220,255,0.25)"; vx.fillRect(Math.round(x - 16), Math.round(y - h), 32, h); }
    if (n.kind === "pet" && S.hat && Wd.winter && n.sprite) drawHat(x, y - h + 5, n.dir);
    if (n === player && S.balloon) drawBalloon(x, y, h, t, n.dir, S.balloon);
  }
  // воздушный шарик из луна-парка: привязан к руке героя
  function drawBalloon(x, y, h, t, dir, col) {
    const d = dir < 0 ? -1 : 1, sw = Math.sin(t / 600) * 2;
    const hx = Math.round(x + d * 7), hy = Math.round(y - h * 0.45), bx = Math.round(x + d * 13 + sw), by = Math.round(y - h - 22);
    vx.fillStyle = "rgba(255,255,255,0.75)";
    for (let k = 0; k <= 10; k++) { const u = k / 10; vx.fillRect(Math.round(hx + (bx - hx) * u + Math.sin(u * 3 + t / 300) * 1), Math.round(hy + (by + 9 - hy) * u), 1, 1); }
    vx.fillStyle = A.shade(col, 0.65); vx.fillRect(bx - 5, by - 6, 11, 15); vx.fillRect(bx - 1, by + 9, 3, 2);
    vx.fillStyle = col; vx.fillRect(bx - 5, by - 7, 10, 14); vx.fillRect(bx - 3, by - 9, 6, 18);
    vx.fillStyle = "rgba(255,255,255,0.75)"; vx.fillRect(bx - 3, by - 5, 2, 3);
  }
  const flyBalloons = [];
  City.releaseBalloon = function () { if (S.balloon) flyBalloons.push({ x: player.x + player.dir * 13, y: player.y - (player.h || 30) - 22, c: S.balloon, t: 0 }); };
  function drawHat(x, y, dir) { // новогодняя шапка
    x = Math.round(x); y = Math.round(y);
    const d = dir < 0 ? -1 : 1;
    vx.fillStyle = "#b01c2e"; vx.fillRect(x - 6, y - 6, 12, 5); vx.fillRect(x - 4 + d, y - 9, 8, 3); vx.fillRect(x - 1 + d * 3, y - 11, 5, 2); vx.fillRect(x + d * 6 - 1, y - 10, 3, 3);
    vx.fillStyle = "#e0384c"; vx.fillRect(x - 5, y - 6, 9, 2); vx.fillRect(x - 3 + d, y - 9, 5, 2);
    vx.fillStyle = "#ffffff"; vx.fillRect(x - 7, y - 2, 14, 3); vx.fillRect(x + d * 7 - 1, y - 11, 3, 3);
    vx.fillStyle = "#d8e2ee"; vx.fillRect(x - 7, y, 14, 1);
  }
  function drawCrown(x, y) {
    x = Math.round(x); y = Math.round(y);
    vx.fillStyle = "#7a4c12"; vx.fillRect(x - 7, y - 6, 15, 7);
    vx.fillStyle = "#ffd23f"; vx.fillRect(x - 6, y - 4, 13, 4); vx.fillRect(x - 6, y - 7, 2, 3); vx.fillRect(x - 1, y - 8, 3, 4); vx.fillRect(x + 5, y - 7, 2, 3);
    vx.fillStyle = "#ff6b6b"; vx.fillRect(x, y - 3, 1, 2); vx.fillStyle = "#6cc7ff"; vx.fillRect(x - 4, y - 3, 1, 1); vx.fillRect(x + 4, y - 3, 1, 1);
  }
  function drawStatue(o, t) {
    const x = o.x, y = o.y;
    // постамент
    vx.fillStyle = "rgba(0,0,0,0.25)"; vx.fillRect(x - 16, y - 2, 32, 4);
    vx.fillStyle = C.stoneD; vx.fillRect(x - 15, y - 18, 30, 18);
    vx.fillStyle = C.stone; vx.fillRect(x - 14, y - 17, 28, 15);
    vx.fillStyle = C.stoneL; vx.fillRect(x - 14, y - 17, 28, 2);
    vx.fillStyle = "#a8741f"; vx.fillRect(x - 9, y - 11, 18, 6);
    A.text(vx, "TOP", x - 5, y - 11, "#ffe58f");
    const sp = o.champ ? o.champ.sprite : "bit";
    const c = A.sprite(sp, "gold");
    if (c) vx.drawImage(c, Math.round(x - c.width / 2), Math.round(y - 17 - c.height));
    if (Math.floor(t / 400) % 6 === 0) { vx.fillStyle = "#ffffff"; vx.fillRect(x + 6, y - 40, 1, 3); vx.fillRect(x + 5, y - 39, 3, 1); }
  }
  function drawNight(k, cx, cy, t) {
    dx.setTransform(1, 0, 0, 1, 0, 0);
    dx.globalCompositeOperation = "source-over";
    dx.clearRect(0, 0, VW, VH);
    dx.fillStyle = `rgba(10,14,42,${k.toFixed(3)})`;
    dx.fillRect(0, 0, VW, VH);
    dx.globalCompositeOperation = "destination-out";
    const hole = (x, y, r, a) => { const g = dx.createRadialGradient(x - cx, y - cy, 1, x - cx, y - cy, r); g.addColorStop(0, `rgba(0,0,0,${a || 0.95})`); g.addColorStop(1, "rgba(0,0,0,0)"); dx.fillStyle = g; dx.fillRect(x - cx - r, y - cy - r, r * 2, r * 2); };
    const lights = [];
    Wd.objs.forEach((o) => {
      if (o.x > cx + VW + 80 || o.x < cx - 280 || o.base < cy - 60 || o.y > cy + VH + 80) return;
      if (o.light) lights.push([o.x + o.light[0], o.y + o.light[1], o.light[2]]);
      if (o.t === "wheel") { lights.push([o.x, o.y - A.wheel.foot, 150]); lights.push([o.x, o.y - 10, 60]); }
      if (o.t === "bld") { (o.img.glow || []).forEach((g) => lights.push([o.x + g[0], o.y + g[1], g[2]])); lights.push([o.x + o.img.door.x, o.base + 4, 26]); }
    });
    lights.forEach(([x, y, r]) => hole(x, y, r));
    if (!ride.on) hole(player.x, player.y - 16, 54, 0.75);
    dx.globalCompositeOperation = "source-over";
    vx.drawImage(dark, 0, 0, VW, VH, cx, cy, VW, VH);
    // светятся окна и фонари
    vx.globalCompositeOperation = "lighter";
    const a = Math.min(1, k * 1.3);
    Wd.objs.forEach((o) => {
      if (o.t !== "bld" || o.x > cx + VW || o.x + o.w < cx || o.base < cy || o.y > cy + VH) return;
      o.img.win.forEach(([x, y, w, h], i) => {
        if (A.hash(i, o.x, 5) < 0.22) return; // кто-то уже спит
        vx.fillStyle = `rgba(255,200,90,${(a * 0.85).toFixed(2)})`; vx.fillRect(o.x + x, o.y + y, w, h);
      });
    });
    lights.forEach(([x, y, r]) => { const g = vx.createRadialGradient(x, y, 1, x, y, r * 0.6); g.addColorStop(0, `rgba(255,214,120,${(0.35 * a).toFixed(2)})`); g.addColorStop(1, "rgba(0,0,0,0)"); vx.fillStyle = g; vx.fillRect(x - r, y - r, r * 2, r * 2); });
    drawStrings(t, cx, cy, a);
    if (Wd.wheel && Wd.wheel.x + 120 > cx && Wd.wheel.x - 120 < cx + VW) wheelBulbs(Wd.wheel, t, a);
    // светлячки
    flies.forEach((f) => {
      const x = f.x + Math.sin(time * f.s + f.a) * 20, y = f.y + Math.cos(time * f.s * 0.8 + f.a) * 12;
      if (x < cx || x > cx + VW || y < cy || y > cy + VH) return;
      const on = Math.sin(time * 3 * f.s + f.a) > 0;
      if (!on) return;
      vx.fillStyle = `rgba(200,255,120,${a.toFixed(2)})`; vx.fillRect(Math.round(x), Math.round(y), 1, 1);
      vx.fillStyle = `rgba(200,255,120,${(a * 0.3).toFixed(2)})`; vx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
    });
    vx.globalCompositeOperation = "source-over";
  }
  // подписи над героями: чёткий текст поверх пикселей
  function drawLabels(cx, cy) {
    const fs = Math.round(11 * dpr);
    sx.font = `600 ${fs}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    sx.textAlign = "center"; sx.textBaseline = "middle";
    const tag = (text, wx, wy, bg, fg, minY) => {
      const x = (wx - cx) * es, y = Math.max(minY || -1e9, (wy - cy) * es);
      if (x < -100 || y < -30 || x > screen.width + 100 || y > screen.height + 30) return;
      const w = sx.measureText(text).width + 10 * dpr, h = fs + 6 * dpr;
      sx.fillStyle = bg; roundRect(sx, x - w / 2, y - h / 2, w, h, 5 * dpr); sx.fill();
      sx.fillStyle = fg; sx.fillText(text, x, y + 0.5 * dpr);
    };
    npcs.forEach((n) => {
      if (n.hidden || (n.alpha != null && n.alpha < 0.4)) return;
      if (n.act === "disguise" && !(n.revealed > 0)) { if (Math.hypot(n.x - player.x, n.y - player.y) < 120) tag("котик.jpg", n.x, n.y - 36, "rgba(20,22,28,0.75)", "#ffffff"); return; }
      const d = Math.hypot(n.x - player.x, n.y - player.y);
      const h = n.h || 36;
      if (n.kind === "student" || n.kind === "teacher") tag(n.name, n.x, n.y - h - 7 - (n.bob || 0), n.color || "#e0a458", "#14161c");
      else if (d < 110) tag(n.act === "frozen" ? n.name + " (Не отвечает)" : n.name, n.x, n.y - h - 7 - (n.bob || 0), "rgba(20,22,28,0.78)", "#ffffff");
    });
    if (ride.on) { rideLabels(tag); return; }
    tag(player.name, player.x, player.y - (player.h || 36) - 7 - (S.crown ? 9 : S.hat && Wd.winter ? 6 : 0), S.crown ? "#ffd23f" : player.color || "#e0a458", "#14161c");
    // подсказка «можно поговорить»
    const nr = City.near;
    if (nr && !City.busy()) {
      const wx = nr.kind === "npc" ? nr.npc.x : nr.x, wy = nr.kind === "npc" ? nr.npc.y - (nr.npc.h || 36) - 27 - (nr.npc.bob || 0) : nr.y - 40;
      const x = (wx - cx) * es, y = (wy - cy) * es + Math.sin(time * 6) * 3 * dpr;
      const r = 11 * dpr;
      sx.fillStyle = "#ffe066"; sx.beginPath(); sx.arc(x, y, r, 0, Math.PI * 2); sx.fill();
      sx.beginPath(); sx.moveTo(x - 4 * dpr, y + r - 2 * dpr); sx.lineTo(x, y + r + 6 * dpr); sx.lineTo(x + 4 * dpr, y + r - 2 * dpr); sx.fill();
      sx.fillStyle = "#14161c"; sx.font = `800 ${Math.round(13 * dpr)}px system-ui, sans-serif`; sx.fillText(City.coarse ? "!" : "E", x, y + 1 * dpr);
    }
    // название здания рядом
    let lb = null, ld = 150;
    Wd.hot.forEach((h) => { if (h.kind !== "door" || !h.lesson) return; const d = Math.hypot(h.x - player.x, h.y - player.y); if (d < ld) { ld = d; lb = h; } });
    if (lb) {
      sx.font = `700 ${Math.round(12 * dpr)}px system-ui, sans-serif`;
      tag(`Урок ${lb.lesson} · ${lb.label}` + (S.badges[lb.lesson] ? " ★" : ""), lb.x, lb.bld.y - 8, S.badges[lb.lesson] ? "rgba(92,242,154,0.92)" : "rgba(224,164,88,0.92)", "#14161c", 64 * dpr);
    }
  }
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  const mcols = [];
  function drawMatrix() {
    const fs = Math.round(14 * dpr), cols = Math.ceil(screen.width / fs);
    while (mcols.length < cols) mcols.push(Math.random() * -50);
    sx.fillStyle = "rgba(0,20,0,0.35)"; sx.fillRect(0, 0, screen.width, screen.height);
    sx.font = `${fs}px monospace`; sx.textAlign = "left";
    for (let i = 0; i < cols; i++) {
      mcols[i] += 0.5;
      const y = mcols[i] * fs;
      for (let k = 0; k < 14; k++) { sx.fillStyle = k === 0 ? "#d8ffd8" : `rgba(92,242,154,${(1 - k / 14).toFixed(2)})`; sx.fillText(Math.random() < 0.5 ? "0" : "1", i * fs, y - k * fs); }
      if (y > screen.height + 14 * fs) mcols[i] = Math.random() * -20;
    }
  }

  // ---------- Гигаколесо, гирлянды и дирижабль ----------
  const NCAB = 12, CAB_COLS = ["#e04848", "#ffb020", "#ffe066", "#5cc27a", "#2fb8c8", "#2f86d6", "#7a5cff", "#d65cc0", "#ff8a5c", "#8fdc5c", "#5cd6ff", "#ff5c8a"];
  const RIDERS = { 3: "joy", 6: "nibble", 9: "kvant" }; // в некоторых кабинках катаются герои
  const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
  function cabPos(o, k) { const a = o.ang + (k * Math.PI * 2) / NCAB, R = A.wheel.R; return [o.x + Math.cos(a) * R, o.y - A.wheel.foot + Math.sin(a) * R, a]; }
  City.rideStart = function () {
    const o = Wd.wheel;
    if (!o || ride.on) return;
    const step = (Math.PI * 2) / NCAB;
    let k = Math.round((Math.PI / 2 - o.ang) / step) % NCAB; if (k < 0) k += NCAB;
    if (RIDERS[k]) k = (k + 1) % NCAB;
    ride.k = k; o.ang = Math.PI / 2 - k * step; ride.a0 = o.ang;
    ride.on = true; ride.t = 0; ride.said = {};
    keys.clear(); player.path = null;
    resize();
    SND.play("door");
  };
  City.rideEnd = function () {
    if (!ride.on) return;
    ride.on = false; zf = 1;
    resize();
    City.place(Wd.wheel.x, Wd.wheel.y + 22);
    if (City.ui && City.ui.rideDone) City.ui.rideDone();
  };
  function updRide(dt) {
    const o = Wd.wheel;
    ride.t += dt;
    const t = ride.t;
    // 0–2 с посадка, 2–15 подъём, 15–23 на самом верху, 23–34 спуск, 34–36 высадка
    const f = t < 2 ? 0 : t < 15 ? 0.5 * ease((t - 2) / 13) : t < 23 ? 0.5 : t < 34 ? 0.5 + 0.5 * ease((t - 23) / 11) : 1;
    o.ang = ride.a0 + f * Math.PI * 2;
    const [px, py, a] = cabPos(o, ride.k);
    const hgt = (1 - Math.sin(a)) / 2; // 0 внизу, 1 наверху
    zf = 1 + (ride.zmax - 1) * ease(hgt);
    applyZoom();
    const e = ride.zmax > 1 ? (zf - 1) / (ride.zmax - 1) : 0;
    const ty = MH * (t < 14.5 ? 0.3 : t < 23 ? 0.3 + 0.44 * ease((t - 14.5) / 8.5) : 0.74); // наверху камера проплывает над городом с севера на юг
    const fx = px + (MW / 2 - px) * e, fy = py + 10 + (ty - py) * e;
    cam.x = fx - VW / 2; cam.y = fy - VH / 2; clampCam();
    const say = (id, at, f2) => { if (t >= at && !ride.said[id]) { ride.said[id] = 1; f2(); } };
    say("up", 2, () => City.ui && City.ui.title("Гигаколесо", "Поехали вверх!"));
    say("top", 14.5, () => { if (City.ui) City.ui.title("Памятьвиль с высоты", "Весь город как на ладони"); City.fireworks(7); SND.play("fanfare"); });
    say("down", 23, () => City.ui && City.ui.title("Спускаемся", "Держись крепче!"));
    if (t >= 36) City.rideEnd();
  }
  function drawWheel(o, t, night) {
    const W2 = A.wheel, hx = Math.round(o.x), hy = Math.round(o.y - W2.foot), R = W2.R;
    vx.drawImage(W2.c, hx - W2.cx, hy - W2.cy);
    // спицы
    vx.fillStyle = "#aeb4c2";
    for (let i = 0; i < NCAB; i++) {
      const a = o.ang + (i * Math.PI * 2) / NCAB, ca = Math.cos(a), sa = Math.sin(a);
      for (let r = 8; r < R; r += 1.5) vx.fillRect(Math.round(hx + ca * r), Math.round(hy + sa * r), 1, 1);
      const b = o.ang + ((i + 0.5) * Math.PI * 2) / NCAB; // перемычки между спицами
      vx.fillStyle = "#8a91a1"; vx.fillRect(Math.round(hx + Math.cos(b) * (R - 30)), Math.round(hy + Math.sin(b) * (R - 30)), 2, 2); vx.fillStyle = "#aeb4c2";
    }
    wheelBulbs(o, t, 0);
    // ступица
    vx.fillStyle = "#3a3f4a"; vx.fillRect(hx - 7, hy - 7, 14, 14);
    vx.fillStyle = "#d9ae4f"; vx.fillRect(hx - 5, hy - 5, 10, 10);
    vx.fillStyle = "#ffe58f"; vx.fillRect(hx - 3, hy - 3, 6, 6);
    A.text(vx, "8", hx - 1, hy - 2, "#7a4c12");
    // кабинки всегда висят ровно
    for (let k = 0; k < NCAB; k++) {
      const [px0, py0] = cabPos(o, k), px = Math.round(px0), py = Math.round(py0);
      const col = CAB_COLS[k];
      vx.fillStyle = "#596075"; vx.fillRect(px, py, 1, 5);
      vx.fillStyle = A.shade(col, 0.6); vx.fillRect(px - 11, py + 4, 22, 3);
      vx.fillStyle = col; vx.fillRect(px - 10, py + 4, 20, 2);
      vx.fillStyle = "rgba(20,24,40,0.55)"; vx.fillRect(px - 10, py + 7, 20, 10);
      vx.fillStyle = A.shade(col, 0.6); vx.fillRect(px - 10, py + 7, 1, 10); vx.fillRect(px + 9, py + 7, 1, 10);
      const who = ride.on && k === ride.k ? player.sprite : RIDERS[k];
      if (who) {
        const c = A.sprite(who);
        if (c) {
          const top = A.spriteTop(who);
          vx.save(); vx.beginPath(); vx.rect(px - 10, py + 6, 20, 12); vx.clip();
          vx.drawImage(c, px - Math.round(c.width / 2), py + 7 - top - (k === ride.k ? Math.round(Math.abs(Math.sin(t / 250))) : 0));
          vx.restore();
        }
      }
      vx.fillStyle = col; vx.fillRect(px - 11, py + 17, 22, 8);
      vx.fillStyle = A.shade(col, 1.3); vx.fillRect(px - 11, py + 17, 22, 1);
      vx.fillStyle = A.shade(col, 0.65); vx.fillRect(px - 11, py + 24, 22, 1);
      vx.fillStyle = "#ffffff"; vx.fillRect(px - 2, py + 19, 4, 2);
    }
  }
  function wheelBulbs(o, t, glow) {
    const hx = o.x, hy = o.y - A.wheel.foot, R = A.wheel.R - 3, n = 36, step = Math.floor(t / 140);
    for (let i = 0; i < n; i++) {
      const a = o.ang + (i * Math.PI * 2) / n;
      const x = Math.round(hx + Math.cos(a) * R), y = Math.round(hy + Math.sin(a) * R);
      const on = (i + step) % 4 !== 0;
      if (!on) continue;
      const c = `hsl(${(i * 10 + t / 8) % 360} 100% ${glow ? 70 : 62}%)`;
      if (glow) { vx.fillStyle = c; vx.globalAlpha = 0.35 * glow; vx.fillRect(x - 2, y - 2, 5, 5); vx.globalAlpha = 1; }
      vx.fillStyle = c; vx.fillRect(x, y, 2, 2);
    }
  }
  function drawStrings(t, cx, cy, glow) {
    const L = Wd.strings || [];
    const cols = ["#ff6b6b", "#ffe066", "#5cf29a", "#6cc7ff", "#ff8fe0"];
    L.forEach(([x1, y1, x2, y2], si) => {
      if (Math.max(x1, x2) < cx - 10 || Math.min(x1, x2) > cx + VW + 10 || Math.max(y1, y2) + 20 < cy || Math.min(y1, y2) > cy + VH) return;
      const len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(4, Math.round(len / 3)), sag = Math.min(16, len / 10);
      for (let k = 0; k <= n; k++) {
        const u = k / n, x = Math.round(x1 + (x2 - x1) * u), y = Math.round(y1 + (y2 - y1) * u + Math.sin(u * Math.PI) * sag);
        if (!glow) { vx.fillStyle = "#2b2f3a"; vx.fillRect(x, y, 1, 1); }
        if (k % 4 === 2) {
          const on = (k + si + Math.floor(t / 300)) % 3 !== 0, c = cols[(k / 4 + si) % 5 | 0];
          if (glow) { if (on) { vx.globalAlpha = 0.4 * glow; vx.fillStyle = c; vx.fillRect(x - 2, y, 5, 5); vx.globalAlpha = 1; vx.fillRect(x, y + 1, 2, 2); } }
          else { vx.fillStyle = on ? c : A.shade(c, 0.45); vx.fillRect(x, y + 1, 2, 2); }
        }
      }
    });
  }
  // дирижабль рекордов: облетает город по кругу и тянет за собой ленту
  function blimpPos() {
    const k = time * 0.022;
    return { x: MW / 2 + Math.cos(k) * (MW / 2 + 120), y: 520 + Math.sin(k * 2) * 300 + Math.sin(time * 0.7) * 4, dir: -Math.sin(k) >= 0 ? 1 : -1 };
  }
  let blimpMsg = 0;
  function drawBlimp(b, t, night) {
    const x = Math.round(b.x), y = Math.round(b.y), d = b.dir;
    if (x < Math.round(cam.x) - 260 || x > Math.round(cam.x) + VW + 260 || y < Math.round(cam.y) - 60 || y > Math.round(cam.y) + VH + 60) return;
    const msgs = (City.blimpText && City.blimpText()) || ["ЛУНА-ПАРК РАЗГОН"];
    const msg = msgs[Math.floor(t / 6000) % msgs.length];
    // лента сзади
    const tw = A.textW(msg) + 10, bx = d > 0 ? x - 46 - tw : x + 46, by = y - 4 + Math.round(Math.sin(t / 400) * 2);
    vx.fillStyle = "#c9ced8"; vx.fillRect(d > 0 ? bx + tw : x + 34, y, 12, 1);
    vx.fillStyle = "#fff8e8"; vx.fillRect(bx, by, tw, 9);
    vx.fillStyle = "#e04848"; vx.fillRect(bx, by, tw, 1); vx.fillRect(bx, by + 8, tw, 1);
    A.text(vx, msg, bx + 5, by + 2, "#b01c2e");
    // корпус
    const P = A.painter(vx);
    P.ell(x, y, 34, 12, "#5a6274"); P.ell(x, y - 1, 33, 11, "#c9ced8"); P.ell(x - 4 * d, y - 4, 24, 5, "#e8eef5");
    P.r(x - 30, y - 1, 60, 3, "#e04848"); P.r(x - 30, y + 2, 60, 1, "#ffe066");
    P.r(x - 28 * d - 4, y - 14, 8, 9, "#e04848"); P.r(x - 28 * d - 4, y + 5, 8, 7, "#e04848");
    P.r(x - 8, y + 11, 16, 6, "#3a3f4a"); P.r(x - 6, y + 12, 3, 3, night > 0.2 ? "#ffd86b" : "#8cc9f0"); P.r(x - 1, y + 12, 3, 3, night > 0.2 ? "#ffd86b" : "#8cc9f0"); P.r(x + 4, y + 12, 3, 3, night > 0.2 ? "#ffd86b" : "#8cc9f0");
    const pr = Math.floor(t / 60) % 2;
    P.r(x - 36 * d - (d > 0 ? 1 : 0), y - (pr ? 4 : 1), 2, pr ? 8 : 3, "#3a3f4a");
    A.text(vx, "РЕКОРДЫ", x - 15, y - 8, "#2f86d6");
    if (Math.floor(t / 500) % 2) { vx.fillStyle = "#ff3b3b"; vx.fillRect(x + 30 * d, y - 2, 2, 2); }
  }
  // надписи районов, когда смотришь на город сверху
  function rideLabels(tag) {
    if (zf < 1.35) return;
    const fs = Math.round(13 * dpr);
    sx.font = `800 ${fs}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    Wd.districts.forEach((d) => {
      const x = ((d.x0 + d.x1 + 1) / 2) * T, y = ((d.y0 + d.y1 + 1) / 2) * T;
      tag(d.open ? d.name : d.name + " (скоро)", x, y, d.open ? "rgba(255,224,102,0.92)" : "rgba(40,44,56,0.8)", d.open ? "#14161c" : "#c9ced8");
    });
  }

  // ---------- цикл ----------
  let raf = 0, running = false;
  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    fpsT += dt; fpsN++;
    if (fpsT >= 1) { fpsV = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; }
    update(dt);
    render();
    raf = requestAnimationFrame(frame);
  }
  City.start = function () {
    if (running) return;
    running = true;
    resize();
    const [x, y] = spawnPoint();
    City.place(x, y);
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(raf); S.x = Math.round(player.x); S.y = Math.round(player.y); City.save(); }
    else if (running) { last = performance.now(); raf = requestAnimationFrame(frame); }
  });
  window.addEventListener("pagehide", () => { S.x = Math.round(player.x); S.y = Math.round(player.y); City.save(); });
  City.coarse = !!(window.matchMedia && matchMedia("(pointer: coarse)").matches);
  City.view = () => ({ VW, VH, scale, dpr, screen });
  City.time = () => time;
  City.flash = function () { City.fx.shake = 0.4; };
})();
