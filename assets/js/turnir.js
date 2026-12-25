// Турнир Памятьвиля: командная викторина для всего класса на проекторе (повторение уроков 1–12).
// Учитель ведёт игру с одного ноутбука. Карта памяти: 6 банков (категорий) по 5 ячеек. В ячейках
// прячутся особые: Вирус, Бэкап, Разгон ×2 и Синий экран. В конце Финальный босс со ставками и пьедестал.
// Вопросы: assets/js/content/turnir-q.js (window.TURNIR_Q).
// localStorage: "turnir-state" идущая игра (перезагрузка страницы её не теряет), "turnir-setup" последние
// команды и настройки, "turnir-seen" недавние вопросы (следующая игра берёт другие), "story-sound" звук (общий с сайтом).
// Клавиши: 1–6 верно у команды, Shift+1–6 ошибка, Пробел или Enter показать ответ (ещё раз: на карту),
// Esc на карту, T пауза таймера, F во весь экран, M звук.
(function () {
  "use strict";

  const QS = Array.isArray(window.TURNIR_Q) ? window.TURNIR_Q : [];
  const HD = window.HD_SPRITES || {};
  const K_STATE = "turnir-state", K_SETUP = "turnir-setup", K_SEEN = "turnir-seen", K_SOUND = "story-sound";
  const LET = ["А", "Б", "В", "Г"];
  const WHO = "Кто это сказал?";

  // ---------- мелочи ----------
  function store(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) { /* без хранилища игра тоже идёт, просто не переживёт перезагрузку */ }
    return null;
  }
  const readJSON = (k) => { try { return JSON.parse(store(k) || "null"); } catch (e) { return null; } };
  const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");
  const num = (n) => (n < 0 ? "−" : "") + String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[rnd(a.length)];
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const tpl = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : ""));
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  function alpha(hex, a) {
    let h = String(hex || "#888888").replace("#", "");
    if (h.length === 3) h = h.replace(/./g, "$&$&");
    const n = parseInt(h, 16) || 0;
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------- вопросы ----------
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  const QK = new Map();
  QS.forEach((q) => {
    if (!q || !q.q) return;
    let k = hash(q.s + "|" + q.cat + "|" + q.q + "|" + (q.hero || ""));
    while (QK.has(k)) k += "x";
    q._k = k;
    QK.set(k, q);
  });
  const getQ = (k) => (k ? QK.get(k) || null : null);

  const PACKS = {
    s1: { name: "Сезон 1", sub: "уроки 1–4", seasons: [1], hero: "bitHappy" },
    s2: { name: "Сезон 2", sub: "уроки 5–8", seasons: [2], hero: "plataHappy" },
    s3: { name: "Сезон 3", sub: "уроки 9–12", seasons: [3], hero: "kernelHappy" },
    all: { name: "Всё подряд", sub: "уроки 1–12", seasons: [1, 2, 3], hero: "glitchBossLaugh" },
  };
  // В «Всё подряд» эти категории общие для всех сезонов
  const MERGE = new Set([WHO]);
  function packCats(pack) {
    const ss = (PACKS[pack] || PACKS.all).seasons;
    const map = new Map();
    QS.forEach((q) => {
      if (!q._k || !ss.includes(q.s) || q.tier === 3) return;
      const merged = ss.length > 1 && MERGE.has(q.cat);
      const id = merged ? "*|" + q.cat : q.s + "|" + q.cat;
      if (!map.has(id)) map.set(id, { id, name: q.cat, s: merged ? 0 : q.s, keys: [] });
      map.get(id).keys.push(q._k);
    });
    return Array.from(map.values());
  }
  const packCount = (pack) => { const ss = PACKS[pack].seasons; return QS.filter((q) => ss.includes(q.s)).length; };

  // ---------- герои ----------
  const HEROES = [
    ["bit", "Бит"], ["nibble", "Нибл"], ["mega", "Дедушка Мега"], ["glitch", "Глюк"],
    ["plata", "Матрёна Плата"], ["radik", "Радик"], ["klava", "Клава"], ["deadPixel", "Мёртвый пиксель"],
    ["junkProc", "Мусорный процесс"], ["kernel", "Кернел"], ["kvant", "Квант"], ["visyak", "Висяк"],
    ["zombie", "Зомби-процесс"], ["konsol", "Консоль"], ["maska", "Маскировщик"], ["udal", "Удалятор"],
    ["pin", "Пин"], ["nesov", "Несовместим"], ["rutok", "Рутокрад"], ["joy", "Джой"],
    ["netf", "Нетфайл"], ["lagoz", "Лагозавр"], ["glitchBoss", "Глюк.exe"],
  ].filter(([id]) => HD[id]);
  const MASCOTS = HEROES.filter(([id]) => id !== "glitchBoss");
  const baseHero = (id) => {
    if (HD[id] && HEROES.some(([h]) => h === id)) return id;
    const m = HEROES.map(([h]) => h).filter((h) => String(id).indexOf(h) === 0).sort((a, b) => b.length - a.length)[0];
    return m || id;
  };
  const heroName = (id) => { const b = baseHero(id); const h = HEROES.find(([x]) => x === b); return h ? h[1] : ""; };
  const VAR = { happy: ["Happy", "Laugh"], sad: ["Shock", "Hurt"], blink: ["Blink"] };
  function vary(id, kind) { const b = baseHero(id); for (const s of VAR[kind] || []) if (HD[b + s]) return b + s; return b; }

  // Спрайт в SVG: один <rect> на отрезок одинаковых пикселей (как в home-fx.js).
  // Все спрайты рисуются в рамке 32×40 и прижаты к низу, поэтому герои одного масштаба.
  const SVGC = {};
  function sprSVG(id, sil) {
    const S = HD[id];
    if (!S) return "";
    const key = id + (sil ? "~" : "");
    if (SVGC[key]) return SVGC[key];
    const pal = Object.assign({}, (window.Pixel && window.Pixel.PALETTE) || {}, window.HD_PALETTE || {}, { k: "#14161c", W: "#ffffff" }, S.palette || {});
    const rows = S.rows, off = Math.max(0, 40 - rows.length);
    let r = "";
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === "." || !pal[ch]) continue;
        let run = 1;
        if (sil) while (x + run < row.length && row[x + run] !== "." && pal[row[x + run]]) run++;
        else while (row[x + run] === ch) run++;
        r += `<rect x="${x}" y="${y + off}" width="${run}" height="1"${sil ? "" : ` fill="${pal[ch]}"`}/>`;
        x += run - 1;
      }
    });
    return (SVGC[key] = `<svg viewBox="0 0 32 40" shape-rendering="crispEdges" aria-hidden="true" focusable="false"${sil ? ' fill="currentColor"' : ""}>${r}</svg>`);
  }
  const spr = (id, sil, cls) => `<span class="tn-spr${sil ? " tn-sil" : ""}${cls ? " " + cls : ""}">${sprSVG(id, sil)}</span>`;

  // Пиксельные значки 12×12 (x = текущий цвет текста)
  const ICONS = {
    snd: { rows: ["......x.....", ".....xx..x..", "....xxx...x.", "xxxxxxx.x..x", "xxxxxxx..x.x", "xxxxxxx..x.x", "xxxxxxx..x.x", "xxxxxxx..x.x", "xxxxxxx.x..x", "....xxx...x.", ".....xx..x..", "......x....."] },
    mute: { rows: ["......x.....", ".....xx.....", "....xxx.....", "xxxxxxx.....", "xxxxxxx.x..x", "xxxxxxx..xx.", "xxxxxxx..xx.", "xxxxxxx.x..x", "xxxxxxx.....", "....xxx.....", ".....xx.....", "......x....."] },
    fs: { rows: ["xxxx....xxxx", "xxxx....xxxx", "xx........xx", "xx........xx", "............", "............", "............", "............", "xx........xx", "xx........xx", "xxxx....xxxx", "xxxx....xxxx"] },
    menu: { rows: ["............", "xxxxxxxxxxxx", "xxxxxxxxxxxx", "............", "............", "xxxxxxxxxxxx", "xxxxxxxxxxxx", "............", "............", "xxxxxxxxxxxx", "xxxxxxxxxxxx", "............"] },
    dice: { rows: [".xxxxxxxxxx.", "xxxxxxxxxxxx", "xx..xxxx..xx", "xx..xxxx..xx", "xxxxxxxxxxxx", "xxxxx..xxxxx", "xxxxx..xxxxx", "xxxxxxxxxxxx", "xx..xxxx..xx", "xx..xxxx..xx", "xxxxxxxxxxxx", ".xxxxxxxxxx."] },
    virus: { pal: { a: "#ff5470", w: "#ffffff", k: "#14161c" }, rows: ["..a......a..", "...a.aa.a...", "....aaaa....", "a..aaaaaa..a", ".aaawaawaaa.", "..aakaakaa..", ".aaaaaaaaaa.", "a.aakkkkaa.a", "...aaaaaa...", "....aaaa....", "...a.aa.a...", "..a......a.."] },
    shield: { pal: { c: "#6cc7ff", C: "#2f86d6", w: "#ffffff" }, rows: [".cccccccccc.", "cwccccccccCc", "cwcccwwcccCc", "cwcccwwcccCc", "cwcwwwwwwcCc", "cwcwwwwwwcCc", ".cwccwwccCc.", ".cwccwwccCc.", "..cwccccCc..", "...cwccCc...", "....cCCc....", ".....cc....."] },
    bolt: { pal: { y: "#ffd23f", o: "#ff8a3c" }, rows: [".......yyyy.", "......yyyy..", ".....yyyy...", "....yyyo....", "...yyyyyyyy.", "..oyyyyyyy..", ".......yy...", "......yo....", ".....yy.....", "....yo......", "...y........", "............"] },
    bsod: { pal: { k: "#0b2f6b", b: "#2f7bff", w: "#ffffff" }, rows: ["kkkkkkkkkkkk", "kbbbbbbbbbbk", "kbbbbbbwbbbk", "kbbwbbwbbbbk", "kbbbbbwbbbbk", "kbbbbbwbbbbk", "kbbwbbwbbbbk", "kbbbbbbwbbbk", "kbbbbbbbbbbk", "kkkkkkkkkkkk", "....kkkk....", "..kkkkkkkk.."] },
    crown: { pal: { y: "#ffd23f", o: "#e0a458", r: "#ff6b6b" }, rows: ["............", "............", "y....y....y.", "yy..yyy..yy.", "yyy.yyy.yyy.", "yyyyyryyyyy.", "yyyyyyyyyyy.", "ooooooooooo.", "............", "............", "............", "............"] },
  };
  function icon(name, cls) {
    const I = ICONS[name];
    if (!I) return "";
    let r = "";
    I.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === ".") continue;
        let run = 1;
        while (row[x + run] === ch) run++;
        const fill = I.pal ? I.pal[ch] : null;
        r += `<rect x="${x}" y="${y}" width="${run}" height="1"${fill ? ` fill="${fill}"` : ""}/>`;
        x += run - 1;
      }
    });
    return `<svg class="tn-i${cls ? " " + cls : ""}" viewBox="0 0 12 12" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true" focusable="false">${r}</svg>`;
  }

  // ---------- звук ----------
  // Маленький синтезатор WebAudio: квадрат, треугольник и шум. Включается после первого нажатия,
  // выключатель общий с комиксами и играми сайта (localStorage "story-sound", "0" = без звука).
  const SND = (function () {
    let ctx = null, master = null, nbuf = null;
    const isOn = () => store(K_SOUND) !== "0";
    function unlock() {
      if (!isOn()) return null;
      try {
        if (!ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();
          master = ctx.createGain();
          master.gain.value = 0.22;
          master.connect(ctx.destination);
        }
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
      } catch (e) { ctx = null; }
      return ctx;
    }
    const ready = () => (isOn() && ctx && ctx.state !== "closed" ? ctx : null);
    function tone(f, dur, type, vol, to, delay) {
      const c = ready(); if (!c) return;
      const t = c.currentTime + (delay || 0);
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur + 0.03);
    }
    function hiss(dur, vol, delay, ftype, f, to) {
      const c = ready(); if (!c) return;
      if (!nbuf) {
        nbuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
        const d = nbuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const t = c.currentTime + (delay || 0);
      const s = c.createBufferSource(); s.buffer = nbuf;
      const bq = c.createBiquadFilter(); bq.type = ftype || "bandpass"; bq.frequency.setValueAtTime(f || 1500, t);
      if (to) bq.frequency.exponentialRampToValueAtTime(to, t + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(bq); bq.connect(g); g.connect(master);
      s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.03);
    }
    const LIB = {
      click: () => tone(1300, 0.03, "square", 0.04),
      pick: () => { tone(660, 0.05, "triangle", 0.09, 990); },
      open: () => { tone(523, 0.06, "square", 0.06); tone(784, 0.06, "square", 0.06, 0, 0.07); tone(1047, 0.1, "square", 0.05, 0, 0.14); },
      right: () => { [659, 784, 1047, 1319].forEach((f, i) => tone(f, i === 3 ? 0.35 : 0.1, "triangle", 0.15, 0, i * 0.08)); },
      wrong: () => { tone(185, 0.42, "sawtooth", 0.12, 92); tone(123, 0.42, "square", 0.06, 70, 0.02); },
      tick: () => { tone(1900, 0.03, "square", 0.06); },
      timeup: () => { tone(440, 0.2, "square", 0.1); tone(330, 0.45, "square", 0.1, 0, 0.22); },
      reveal: () => { [523, 784, 1047].forEach((f, i) => tone(f, 0.12, "triangle", 0.11, 0, i * 0.07)); },
      virus: () => { for (let i = 0; i < 6; i++) tone(i % 2 ? 620 : 880, 0.14, "square", 0.07, 0, i * 0.15); hiss(0.6, 0.07, 0, "highpass", 3000); },
      backup: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.16, "sine", 0.13, 0, i * 0.07)); },
      overclock: () => { tone(150, 0.95, "sawtooth", 0.08, 1700); hiss(0.95, 0.1, 0, "bandpass", 300, 4200); tone(1760, 0.25, "square", 0.05, 0, 0.95); },
      bsod: () => { tone(82, 1.1, "sawtooth", 0.11, 48); hiss(0.18, 0.22, 0, "lowpass", 2500); for (let i = 0; i < 6; i++) tone(200 + Math.random() * 700, 0.04, "square", 0.05, 0, 0.05 + i * 0.06); },
      shield: () => { tone(1568, 0.25, "sine", 0.12); tone(2093, 0.45, "sine", 0.09, 0, 0.08); },
      round: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, i === 3 ? 0.45 : 0.12, "square", 0.07, 0, i * 0.13)); },
      boss: () => { tone(55, 1.5, "sawtooth", 0.17, 38); hiss(1.3, 0.18, 0, "lowpass", 500, 90); tone(110, 0.6, "square", 0.06, 55, 0.6); },
      drum: () => { for (let i = 0; i < 18; i++) hiss(0.05, 0.05 + i * 0.006, i * 0.055, "bandpass", 1900); tone(98, 0.3, "sine", 0.3, 50, 1.0); },
      up: () => { tone(523, 0.08, "square", 0.07); tone(1047, 0.2, "square", 0.07, 0, 0.08); },
      down: () => { tone(392, 0.12, "square", 0.07); tone(196, 0.3, "square", 0.07, 0, 0.12); },
      fanfare: () => {
        const m = [[523, 0], [523, 0.13], [523, 0.26], [659, 0.39], [784, 0.62], [659, 0.86], [784, 0.99], [1047, 1.14]];
        m.forEach(([f, d], i) => { const L = i === m.length - 1 ? 0.9 : 0.16; tone(f, L, "square", 0.07, 0, d); tone(f / 2, L, "triangle", 0.09, 0, d); });
      },
      cheer: () => { for (let i = 0; i < 46; i++) hiss(0.05 + Math.random() * 0.08, 0.035 + Math.random() * 0.04, Math.random() * 1.8, "bandpass", 1100 + Math.random() * 2600); },
      pop: () => tone(700, 0.06, "triangle", 0.08, 1200),
    };
    ["pointerdown", "keydown"].forEach((ev) => document.addEventListener(ev, unlock, { passive: true }));
    return {
      get on() { return isOn(); },
      set(v) { store(K_SOUND, v ? "1" : "0"); if (v) unlock(); },
      play(n) { try { if (!isOn()) return; unlock(); if (LIB[n]) LIB[n](); } catch (e) { /* звук не обязателен */ } },
    };
  })();

  // ---------- салют и конфетти (canvas) ----------
  const FX = (function () {
    let cv = null, cx = null, W = 0, H = 0, parts = [], rockets = [], raf = 0, until = 0, nextRocket = 0, colors = [];
    const PAL = ["#e0a458", "#5cf29a", "#6cc7ff", "#ff6b6b", "#c08bff", "#ffe066", "#ff8fd8", "#ffffff"];
    function ensure() {
      if (cv) return true;
      cv = document.createElement("canvas");
      cv.className = "tn-fx";
      cv.setAttribute("aria-hidden", "true");
      document.body.appendChild(cv);
      cx = cv.getContext("2d");
      size();
      window.addEventListener("resize", size);
      return !!cx;
    }
    function size() {
      if (!cv) return;
      const d = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * d); cv.height = Math.round(H * d);
      cx.setTransform(d, 0, 0, d, 0, 0);
      cx.imageSmoothingEnabled = false;
    }
    function loop(now) {
      cx.clearRect(0, 0, W, H);
      if (now < until && now > nextRocket) {
        nextRocket = now + 280 + Math.random() * 420;
        rockets.push({ x: W * (0.12 + Math.random() * 0.76), y: H + 10, vy: -(H * 0.012 + Math.random() * H * 0.006), c: pick(colors.length ? colors : PAL), ty: H * (0.12 + Math.random() * 0.35) });
      }
      rockets = rockets.filter((r) => {
        r.y += r.vy; r.vy *= 0.985;
        cx.fillStyle = r.c; cx.fillRect(Math.round(r.x), Math.round(r.y), 4, 8);
        if (r.y <= r.ty || r.vy > -1.5) { explode(r.x, r.y, r.c); return false; }
        return true;
      });
      parts = parts.filter((p) => p.life > 0);
      for (const p of parts) {
        p.life -= 1; p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        cx.globalAlpha = Math.max(0, Math.min(1, p.life / 40));
        cx.fillStyle = p.c;
        if (p.kind === "conf") {
          cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 1.7))); cx.restore();
        } else cx.fillRect(Math.round(p.x), Math.round(p.y), p.w, p.w);
      }
      cx.globalAlpha = 1;
      if (parts.length || rockets.length || now < until) raf = requestAnimationFrame(loop);
      else { raf = 0; cx.clearRect(0, 0, W, H); }
    }
    function run() { if (!raf) raf = requestAnimationFrame(loop); }
    function explode(x, y, c) {
      const n = 46;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, s = 2.2 + Math.random() * 3.4;
        parts.push({ kind: "px", x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0.05, drag: 0.985, w: 4 + rnd(3), c: Math.random() < 0.25 ? "#ffffff" : c, life: 60 + rnd(40), rot: 0, vr: 0 });
      }
      SND.play("pop");
    }
    return {
      confetti(n, cols) {
        if (reduced() || !ensure()) return;
        const C = cols && cols.length ? cols.concat(PAL.slice(0, 3)) : PAL;
        for (let i = 0; i < (n || 220); i++) {
          parts.push({ kind: "conf", x: Math.random() * W, y: -20 - Math.random() * H * 0.6, vx: (Math.random() - 0.5) * 3, vy: 1.5 + Math.random() * 3, g: 0.035, drag: 0.995, w: 7 + rnd(6), h: 10 + rnd(8), c: pick(C), life: 220 + rnd(140), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.25 });
        }
        run();
      },
      fireworks(ms, cols) { if (reduced() || !ensure()) return; colors = cols || []; until = performance.now() + (ms || 5000); nextRocket = 0; run(); },
      burst(x, y, c, n) {
        if (reduced() || !ensure()) return;
        for (let i = 0; i < (n || 26); i++) {
          const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 4;
          parts.push({ kind: "px", x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, g: 0.12, drag: 0.98, w: 4 + rnd(3), c: Math.random() < 0.3 ? "#ffffff" : c, life: 45 + rnd(25), rot: 0, vr: 0 });
        }
        run();
      },
      stop() { parts = []; rockets = []; until = 0; if (cx) cx.clearRect(0, 0, W, H); },
    };
  })();

  // ---------- команды и настройки ----------
  const COLORS = ["#e0a458", "#5cf29a", "#6cc7ff", "#ff6b6b", "#c08bff", "#ffe066", "#ff8fd8", "#5ee0e0"];
  const DEF_TEAMS = [
    { name: "Кэш", hero: "nibble", color: "#6cc7ff" },
    { name: "Кулеры", hero: "plata", color: "#5cf29a" },
    { name: "Байты", hero: "bit", color: "#e0a458" },
    { name: "Пингвины", hero: "pin", color: "#c08bff" },
    { name: "Драйверы", hero: "kernel", color: "#ff6b6b" },
    { name: "Оверклокеры", hero: "radik", color: "#ffe066" },
  ];
  const MORE_NAMES = ["Кэш", "Кулеры", "Байты", "Пингвины", "Драйверы", "Оверклокеры", "Сокеты", "Пиксели", "Ядра", "Терабайты",
    "Флешки", "Процессы", "Нибблы", "Гигагерцы", "Кванты", "Геймпады", "Радиаторы", "Мегабайты", "Сисадмины", "Транзисторы", "Бэкаперы", "Консольщики"];
  const CATC = ["#e0a458", "#5cf29a", "#6cc7ff", "#c08bff", "#ff6b6b", "#ffe066"];
  // Короткие названия категорий для узких экранов (телефон): длинные слова не влезают в столбец
  const SHORT = {
    "Биты и байты": "Биты, байты", "Процессор и память": "CPU и RAM", "Диски, экран, порты": "Диски, порты",
    "Мемы Памятьвиля": "Мемы", "Кто это сказал?": "Кто сказал?", "BIOS и загрузка": "BIOS",
    "Диски и разделы": "Разделы", "Windows и драйверы": "Windows", "Что пошло не так?": "Что не так?",
    "ОС и процессы": "ОС", "Файлы и cmd": "Файлы, cmd", "Четыре мира": "4 мира", "Игры изнутри": "Игры", "Найди ошибку": "Ошибка?",
  };
  const TIMERS = [20, 30, 45, 0];
  const PENS = [["none", "нет"], ["half", "половина"], ["full", "полный"]];

  function cleanTeam(t, i) {
    const d = DEF_TEAMS[i % DEF_TEAMS.length];
    return {
      name: String((t && t.name) || d.name).slice(0, 18),
      hero: t && HD[t.hero] ? t.hero : d.hero,
      color: t && /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : d.color,
    };
  }
  function defaultSetup() {
    const base = { teams: DEF_TEAMS.slice(0, 4).map((t, i) => cleanTeam(t, i)), pack: "all", rounds: 2, timer: 30, pen: "half" };
    const p = readJSON(K_SETUP);
    if (p && Array.isArray(p.teams) && p.teams.length >= 2) {
      base.teams = p.teams.slice(0, 6).map(cleanTeam);
      if (PACKS[p.pack]) base.pack = p.pack;
      if (p.rounds === 1 || p.rounds === 2) base.rounds = p.rounds;
      if (TIMERS.includes(p.timer)) base.timer = p.timer;
      if (PENS.some(([k]) => k === p.pen)) base.pen = p.pen;
    }
    return base;
  }

  // ---------- особые ячейки ----------
  const SPECIAL = {
    virus: { title: "Вирус!", icon: "virus", color: "#ff5470", hero: "maskaLaugh", sound: "virus",
      rule: (o) => `Отвечает только «${o.team}», перехвата нет. Верно: +${o.v}. Ошибка или молчание: −${o.v}.` },
    backup: { title: "Бэкап", icon: "shield", color: "#6cc7ff", hero: "megaHappy", sound: "backup",
      rule: (o) => `«${o.team}» получает щит. Щит сгорит вместо очков при следующем штрафе, даже в этом вопросе.` },
    overclock: { title: "Разгон ×2", icon: "bolt", color: "#ffb347", hero: "radikHappy", sound: "overclock",
      rule: (o) => `Ячейка разогнана: ${o.v} очков вместо ${o.base}.` + (o.pen ? " Штраф тоже вдвое больше." : "") },
    bsod: { title: "Синий экран", icon: "bsod", color: "#3b8cff", hero: "glitchLaugh", sound: "bsod",
      rule: (o) => `Вопрос для всех команд! Каждая пишет ответ на листке. Все, кто прав, получают +${o.v}. Штрафа нет.` },
  };

  // ---------- реплики ведущего ----------
  const LINES = {
    hello: ["Мяу! Я Бит, ведущий Турнира Памятьвиля. Собирайте команды!", "Привет! Соберите команды, выберите вопросы, и начинаем."],
    back: ["С возвращением! Турнир продолжается с того же места.", "Мур, я всё запомнил. Продолжаем!"],
    start: ["Турнир начинается! Процессор разогрет, кулеры крутятся.", "Команды готовы? Карта памяти загружена!"],
    turn: ["Ходит «{team}». Выбирайте ячейку!", "«{team}», ваш ход. Какую ячейку читаем?", "Карта памяти ждёт. «{team}», выбирайте!"],
    open: ["Читаю ячейку…", "Внимание, вопрос!", "Думайте, но не зависайте, как Висяк!", "Вопрос загружен в оперативку!"],
    right: ["Мур-р! Верно!", "Байт в байт!", "Точно, как часы процессора!", "Ответ уровня сисадмина!", "Красиво! Дедушка Мега аплодирует.", "Плюс в копилку!"],
    wrong: ["Ой. Глюк хихикает.", "Мимо! Но это тоже урок.", "Почти! Смотрим, почему так.", "Ошибка 404: ответ не найден.", "Не беда. Кто перехватит?"],
    time: ["Время вышло! Квант убежал к другому процессу.", "Тик-так! Время!", "Таймер обнулился. Ответ готов?"],
    reveal: ["Открываю правильный ответ!", "Смотрим ответ и почему так."],
    shield: ["Щит сработал! Бэкап спас очки «{team}».", "Дзынь! Щит сгорел вместо очков."],
    virus: ["Ай! Вирус! «{team}», отвечайте осторожно!", "Маскировщик пробрался в ячейку!"],
    backup: ["Дедушка Мега доволен: бэкап спасёт!", "Три копии, внучек! Щит получен."],
    overclock: ["Радик разогнал ячейку! Очки ×2!", "Разгон! Только не перегрейтесь."],
    bsod: ["Синий экран! Это Глюк опять шалит.", "Перезагрузка… Вопрос достаётся всем!"],
    round1: ["Раунд 1! Ячейки по 100–500 очков.", "Первый раунд. Разминаем процессоры!"],
    round2: ["Раунд 2! Цены выросли вдвое!", "Новая карта памяти, новые вопросы, цены ×2!"],
    final: ["Финальный босс! Глюк.exe принёс самый трудный вопрос.", "Делайте ставки! Сейчас решится, кто чемпион."],
    finalq: ["Пишите ответ на листке. Тихо, Глюк подслушивает!", "Один вопрос, все ставки на кону!"],
    bets: ["Вскрываем ставки!", "Барабанная дробь…"],
    champ: ["Чемпионы Памятьвиля: «{team}»! Мур-р-р!", "Ура, «{team}»! Весь Памятьвиль аплодирует!"],
    tie: ["Ничья на вершине! Чемпионов сразу несколько!"],
    adj: ["Очки поправлены. Честность прежде всего!"],
  };
  const lastLine = {};
  function line(kind, vars) {
    const a = LINES[kind] || [""];
    let i = rnd(a.length);
    if (a.length > 1 && i === lastLine[kind]) i = (i + 1) % a.length;
    lastLine[kind] = i;
    return tpl(a[i], vars);
  }

  // ---------- состояние ----------
  let S = null;
  const R = { hostText: "", hostMood: null, hostT: 0, timer: null, ov: null, qEnter: false, busy: false };
  const save = () => store(K_STATE, JSON.stringify(S));
  function loadState() {
    const s = readJSON(K_STATE);
    if (!s || s.v !== 1 || !s.phase) return null;
    if (s.phase === "setup") { if (!s.setup || !Array.isArray(s.setup.teams)) return null; s.setup.teams = s.setup.teams.slice(0, 6).map(cleanTeam); return s; }
    if (!Array.isArray(s.teams) || s.teams.length < 2 || !s.set || !Array.isArray(s.boards) || !s.boards.length) return null;
    s.teams = s.teams.map(cleanTeam);
    s.hist = Array.isArray(s.hist) ? s.hist : [];
    s.adj = Array.isArray(s.adj) ? s.adj : s.teams.map(() => 0);
    s.used = Array.isArray(s.used) ? s.used : [];
    return s;
  }
  const n = () => S.teams.length;
  const board = () => S.boards[S.round - 1];
  const curCell = () => (S && S.cur && board() && board().cells[S.cur.c] ? board().cells[S.cur.c][S.cur.row] : null);
  const baseVal = (r, row) => (r === 1 ? 100 : 200) * (row + 1);
  const cellVal = (r, row, sp) => baseVal(r, row) * (sp === "overclock" ? 2 : 1);
  function penOf(sp, v) {
    if (sp === "virus") return v;
    if (sp === "bsod") return 0;
    return S.set.pen === "full" ? v : S.set.pen === "half" ? Math.round(v / 2) : 0;
  }
  // Очки считаются заново по истории открытых ячеек: так ✓ и ✗ можно отменить, а щиты Бэкапа сгорают по порядку.
  function tally(noFinal) {
    const N = n(), sc = new Array(N).fill(0), sh = new Array(N).fill(0);
    S.hist.forEach((h) => {
      const b = S.boards[h.r - 1];
      const cell = b && b.cells[h.c] && b.cells[h.c][h.row];
      if (!cell) return;
      const v = cellVal(h.r, h.row, cell.sp), p = penOf(cell.sp, v);
      if (cell.sp === "backup" && cell.by != null && cell.by < N) sh[cell.by]++;
      for (let t = 0; t < N; t++) {
        const m = cell.res[t];
        if (m === 1) sc[t] += v;
        else if (m === -1 && p > 0) { if (sh[t] > 0) sh[t]--; else sc[t] -= p; }
      }
    });
    S.adj.forEach((a, t) => { if (t < N) sc[t] += a || 0; });
    const F = S.final;
    if (F && !noFinal) (F.shown || []).forEach((t) => { if (t < N) sc[t] += F.res[t] === 1 ? F.bets[t] || 0 : -(F.bets[t] || 0); });
    return { sc, sh };
  }

  // ---------- недавние вопросы ----------
  function seenMap() { const a = readJSON(K_SEEN) || []; const m = new Map(); a.forEach((k, i) => m.set(k, i / Math.max(1, a.length))); return m; }
  function markSeen(k) {
    if (!k) return;
    let a = readJSON(K_SEEN) || [];
    a = a.filter((x) => x !== k); a.push(k);
    if (a.length > 700) a = a.slice(-700);
    store(K_SEEN, JSON.stringify(a));
  }
  const facet = (q) => (q.hero && q.cat === WHO ? "h:" + baseHero(q.hero) : "l:" + q.l);
  // Сначала свежие вопросы (не было в прошлых играх), потом давно виденные; в столбце стараемся не повторять урок и героя,
  // а похожие вопросы с одной меткой topic (они в разных столбцах и сезонах) в одну игру не берём.
  function chooseQ(keys, tier, used, seen, facets, topics) {
    let cand = keys.filter((k) => !used.has(k) && getQ(k) && getQ(k).tier === tier);
    if (!cand.length) cand = keys.filter((k) => !used.has(k) && getQ(k));
    if (!cand.length) cand = keys.filter((k) => getQ(k));
    if (!cand.length) return null;
    const score = (k) => { const q = getQ(k); return (seen.has(k) ? 2 + seen.get(k) * 2 : 0) + (facets.has(facet(q)) ? 1 : 0) + (topics && q.topic && topics.has(q.topic) ? 6 : 0) + Math.random() * 0.9; };
    return cand.map((k) => [score(k), k]).sort((a, b) => a[0] - b[0])[0][1];
  }
  const order = (q) => (!q || q.open || q.keep || !q.opts || q.opts.length < 3 ? null : shuffle(q.opts.map((_, i) => i)));

  function chooseCats(prevIds) {
    const cats = packCats(S.set.pack);
    if (cats.length <= 6) return shuffle(cats);
    let pool = cats.filter((c) => !prevIds.includes(c.id));
    if (pool.length < 6) return shuffle(pool).concat(shuffle(cats.filter((c) => prevIds.includes(c.id))).slice(0, 6 - pool.length));
    const out = [];
    const common = shuffle(pool.filter((c) => c.s === 0));
    if (common.length && Math.random() < 0.65) out.push(common.shift());
    const by = [1, 2, 3].map((s) => shuffle(pool.filter((c) => c.s === s)));
    let i = rnd(3), guard = 0;
    while (out.length < 6 && by.some((b) => b.length) && guard++ < 50) { const b = by[i % 3]; if (b.length) out.push(b.shift()); i++; }
    while (out.length < 6 && common.length) out.push(common.shift());
    return shuffle(out);
  }

  function buildBoard(r) {
    const prevIds = S.boards.reduce((a, b) => a.concat(b.cats.map((c) => c.id)), []);
    const cats = chooseCats(prevIds);
    const used = new Set(S.used), seen = seenMap();
    const topics = new Set(S.used.map((k) => getQ(k) && getQ(k).topic).filter(Boolean));
    const tiers = r === 1 ? [1, 1, 1, 2, 2] : [1, 1, 2, 2, 2];
    const cells = cats.map((cat) => {
      const facets = new Set();
      return tiers.map((tier) => {
        const k = chooseQ(cat.keys, tier, used, seen, facets, topics);
        if (k) { used.add(k); facets.add(facet(getQ(k))); if (getQ(k).topic) topics.add(getQ(k).topic); }
        return { k: k || null, ord: k ? order(getQ(k)) : null, sp: null, done: false, res: {}, by: null };
      });
    });
    S.used = Array.from(used);
    // особые ячейки: в раунде 1 три разных, в раунде 2 все четыре; не больше одной в столбце и не в самой дешёвой строке
    const kinds = shuffle(Object.keys(SPECIAL)).slice(0, r === 1 ? 3 : 4);
    const cols = shuffle(cells.map((_, i) => i));
    kinds.forEach((sp, i) => {
      const col = cells[cols[i % cols.length]];
      const rows = shuffle([1, 2, 3, 4]).filter((row) => col[row] && col[row].k && !col[row].sp);
      if (rows.length) col[rows[0]].sp = sp;
    });
    return { r, cats: cats.map((c) => ({ id: c.id, name: c.name, s: c.s })), cells };
  }

  function makeFinal() {
    const ss = PACKS[S.set.pack].seasons;
    const pool = QS.filter((q) => q._k && q.tier === 3 && ss.includes(q.s)).map((q) => q._k);
    const k = pool.length ? chooseQ(pool, 3, new Set(S.used), seenMap(), new Set()) : null;
    const N = n();
    return { k, ord: order(getQ(k)), bets: new Array(N).fill(0), res: new Array(N).fill(0), step: "bet", rev: false, shown: [], ch: [], order: [] };
  }

  function newGame(setup) {
    const st = JSON.parse(JSON.stringify(setup));
    st.teams = st.teams.map((t, i) => Object.assign(cleanTeam(t, i), { name: String(t.name || "").trim().slice(0, 18) || "Команда " + (i + 1) }));
    store(K_SETUP, JSON.stringify(st));
    S = {
      v: 1, phase: "round", setup: st, teams: st.teams.map((t) => Object.assign({}, t)),
      set: { pack: st.pack, rounds: st.rounds, timer: st.timer, pen: st.pen },
      round: 1, boards: [], hist: [], turn: 0, cur: null, adj: st.teams.map(() => 0), used: [], final: null,
    };
    S.boards.push(buildBoard(1));
    save();
  }

  // ---------- ведущий ----------
  function say(text, mood) {
    R.hostText = text;
    const el = $("[data-say]");
    if (el) {
      el.textContent = text;
      const b = el.closest(".tn-bubble");
      if (b && !reduced()) { b.classList.remove("tn-pop"); void b.offsetWidth; b.classList.add("tn-pop"); }
    }
    setHost(mood || null);
  }
  function setHost(mood) {
    R.hostMood = mood;
    const id = mood === "happy" ? "bitHappy" : mood === "shock" ? "bitShock" : mood === "cool" ? "bitCool" : mood === "angry" ? "bitAngry" : "bit";
    const box = $("[data-host-spr]");
    if (box) box.innerHTML = sprSVG(HD[id] ? id : "bit");
    clearTimeout(R.hostT);
    if (mood && mood !== "cool") R.hostT = setTimeout(() => setHost(null), 2800);
  }
  setInterval(() => {
    if (R.hostMood || reduced() || document.hidden) return;
    const box = $("[data-host-spr]");
    if (!box || !HD.bitBlink) return;
    box.innerHTML = sprSVG("bitBlink");
    setTimeout(() => { if (!R.hostMood && box.isConnected) box.innerHTML = sprSVG("bit"); }, 170);
  }, 3600);

  function teamMood(t, kind) {
    const tm = S.teams[t];
    if (!tm) return;
    $$(`[data-tspr="${t}"]`).forEach((el) => {
      el.innerHTML = sprSVG(vary(tm.hero, kind));
      el.classList.remove("tn-jump", "tn-shake"); void el.offsetWidth;
      if (!reduced()) el.classList.add(kind === "happy" ? "tn-jump" : "tn-shake");
      clearTimeout(el._t);
      el._t = setTimeout(() => { if (el.isConnected) { el.innerHTML = sprSVG(tm.hero); el.classList.remove("tn-jump", "tn-shake"); } }, 1800);
    });
  }
  function burstAt(el, color) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    FX.burst(r.left + r.width / 2, r.top + r.height / 2, color, 30);
  }

  // ---------- таймер ----------
  function startTimer(sec) {
    stopTimer();
    if (!sec) return;
    const T = (R.timer = { total: sec, left: sec, last: performance.now(), run: true, lastSec: sec, raf: 0 });
    const step = (now) => {
      if (R.timer !== T) return;
      if (T.run) T.left -= (now - T.last) / 1000;
      T.last = now;
      const left = Math.max(0, T.left), s = Math.ceil(left);
      const box = $("[data-timer]");
      if (box) {
        const fill = box.querySelector("i"), nb = box.querySelector("b");
        if (fill) fill.style.transform = `scaleX(${(left / T.total).toFixed(4)})`;
        if (nb && nb.textContent !== String(s)) nb.textContent = s;
        box.classList.toggle("warn", s <= 10 && s > 5);
        box.classList.toggle("hot", s <= 5 && left > 0);
        box.classList.toggle("paused", !T.run && left > 0);
      }
      if (s !== T.lastSec) { T.lastSec = s; if (s <= 5 && s > 0 && T.run) SND.play("tick"); }
      if (left <= 0) {
        T.run = false;
        if (box) { box.classList.remove("hot", "warn"); box.classList.add("up"); const nb = box.querySelector("b"); if (nb) nb.textContent = "Время!"; }
        SND.play("timeup");
        say(line("time"), "shock");
        return;
      }
      T.raf = requestAnimationFrame(step);
    };
    T.raf = requestAnimationFrame(step);
  }
  function stopTimer() {
    const T = R.timer;
    if (T) cancelAnimationFrame(T.raf);
    R.timer = null;
    const box = $("[data-timer]");
    if (box) box.classList.add("stopped");
  }
  function toggleTimer() {
    const T = R.timer;
    if (!T || T.left <= 0) return;
    T.run = !T.run;
    T.last = performance.now();
    SND.play("click");
    const box = $("[data-timer]");
    if (box) box.classList.toggle("paused", !T.run);
  }
  const timerHTML = (sec) => (sec ? `<button type="button" class="tn-timer" data-timer data-act="timer" title="Пауза таймера (T)" aria-label="Таймер, нажми для паузы"><span class="tn-timer-bar"><i></i></span><b>${sec}</b></button>` : "");

  // ---------- оверлеи и окна ----------
  function overlay(html, o) {
    closeOverlay(true);
    o = o || {};
    const el = document.createElement("div");
    el.className = "tn-ov" + (o.cls ? " " + o.cls : "");
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.innerHTML = html;
    document.body.appendChild(el);
    R.ov = { el, o };
    const f = el.querySelector("[data-autofocus]");
    if (f) setTimeout(() => f.focus(), 30);
    return el;
  }
  function closeOverlay(silent) {
    const ov = R.ov;
    if (!ov) return;
    R.ov = null;
    ov.el.remove();
    if (!silent && ov.o.onClose) ov.o.onClose();
  }
  function modal(title, body, foot) {
    return overlay(`<div class="tn-modal"><button type="button" class="tn-x" data-act="close" aria-label="Закрыть">×</button><h2>${title}</h2>${body}${foot ? `<div class="tn-mfoot">${foot}</div>` : ""}</div>`, { cls: "tn-ov-modal" });
  }
  function ask(text, yes, fn) {
    R.askFn = fn;
    modal("Точно?", `<p class="tn-ask">${esc(text)}</p>`, `<button type="button" class="btn" data-act="yes" data-autofocus>${esc(yes)}</button><button type="button" class="btn ghost" data-act="close">Отмена</button>`);
  }

  // ---------- полноэкранный режим, экран не гаснет ----------
  function toggleFS() {
    const d = document, el = d.documentElement;
    try {
      if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else { const p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { /* браузер не умеет */ }
  }
  ["fullscreenchange", "webkitfullscreenchange"].forEach((ev) => document.addEventListener(ev, () => {
    document.documentElement.classList.toggle("tn-fs", !!(document.fullscreenElement || document.webkitFullscreenElement));
  }));
  let wake = null;
  async function keepAwake() {
    try { if ("wakeLock" in navigator && !wake && S && S.phase !== "setup" && !document.hidden) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch (e) { wake = null; }
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) keepAwake(); });

  // ---------- отрисовка ----------
  const root = document.querySelector("[data-turnir]");
  if (!root) return;

  function render() {
    if (!S) return;
    if (R.ov && !R.ov.o.keep) closeOverlay(true);
    root.dataset.phase = S.phase;
    root.innerHTML = barHTML() + `<div class="tn-screen" data-screen>${screenHTML()}</div>`;
    afterRender();
  }
  function renderScreen() {
    const box = $("[data-screen]");
    if (!box) return render();
    root.dataset.phase = S.phase;
    box.innerHTML = screenHTML();
    updBar();
    afterRender();
  }
  function afterRender() {
    R.qEnter = false;
    if (S.phase === "q" && S.cur && S.cur.stage === "sp" && !R.ov) showSpecial();
  }

  function roundLabel() {
    if (!S || S.phase === "setup") return "Настройка";
    if (S.phase === "final") return "Финальный босс";
    if (S.phase === "podium") return "Итоги турнира";
    return "Раунд " + S.round + " из " + S.set.rounds;
  }
  function barHTML() {
    return `<div class="tn-bar">
      <div class="tn-host">
        <span class="tn-spr tn-host-spr" data-host-spr>${sprSVG("bit")}</span>
        <div class="tn-bubble" aria-live="polite"><b>Бит · ведущий</b><span data-say>${esc(R.hostText)}</span></div>
      </div>
      <div class="tn-bar-r">
        <span class="tn-round" data-round>${roundLabel()}</span>
        <button type="button" class="tn-ico" data-act="sound" aria-pressed="${SND.on}" aria-label="Звук" title="Звук (M)">${icon(SND.on ? "snd" : "mute")}</button>
        <button type="button" class="tn-ico" data-act="fs" aria-label="Во весь экран" title="Во весь экран (F)">${icon("fs")}</button>
        <button type="button" class="tn-ico" data-act="menu" aria-label="Меню" title="Меню"${S.phase === "setup" ? " hidden" : ""}>${icon("menu")}</button>
      </div>
    </div>`;
  }
  function updBar() {
    const r = $("[data-round]");
    if (r) r.textContent = roundLabel();
    const m = $('[data-act="menu"]');
    if (m) m.hidden = S.phase === "setup";
    const s = $('[data-act="sound"]');
    if (s) { s.innerHTML = icon(SND.on ? "snd" : "mute"); s.setAttribute("aria-pressed", String(SND.on)); }
  }

  function screenHTML() {
    switch (S.phase) {
      case "setup": return setupHTML();
      case "round": return roundHTML();
      case "board": return boardHTML();
      case "q": return S.cur && S.cur.stage !== "sp" ? questionHTML() : boardHTML();
      case "final": return finalHTML();
      case "podium": return podiumHTML();
      default: return "";
    }
  }

  // ----- настройка -----
  function setupHTML() {
    const st = S.setup, N = st.teams.length;
    const seg = (k, list) => `<div class="tn-seg" role="group">${list.map(([v, label]) => `<button type="button" class="tn-segb${st[k] === v ? " on" : ""}" data-act="set" data-k="${k}" data-v="${v}" aria-pressed="${st[k] === v}">${label}</button>`).join("")}</div>`;
    return `<section class="tn-setup">
      <div class="tn-hello">
        <div>
          <p class="kicker">Командная викторина · повторяем уроки 1–12</p>
          <h1 class="tn-logo">Турнир <span>Памятьвиля</span></h1>
          <p class="muted">Учитель ведёт игру с одного ноутбука на проекторе. Команды по очереди выбирают ячейки на карте памяти, отвечают и копят очки. В ячейках прячутся вирусы, бэкапы и синие экраны, а в конце ждёт Финальный босс.</p>
        </div>
        <div class="tn-hello-cast" aria-hidden="true">${["glitchBoss", "maska", "radik", "mega"].filter((h) => HD[h]).map((h) => spr(h)).join("")}</div>
      </div>

      <div class="tn-panel">
        <div class="tn-ph"><h2>Команды</h2>
          <div class="tn-count"><button type="button" class="tn-step" data-act="tcount" data-d="-1" ${N <= 2 ? "disabled" : ""} aria-label="Меньше команд">−</button><b>${N}</b><button type="button" class="tn-step" data-act="tcount" data-d="1" ${N >= 6 ? "disabled" : ""} aria-label="Больше команд">+</button></div>
        </div>
        <div class="tn-tsets">${st.teams.map(teamSetHTML).join("")}</div>
        <p class="tn-note">Нажми на героя, чтобы выбрать талисман команды. Название можно стереть и написать своё.</p>
      </div>

      <div class="tn-panel">
        <div class="tn-ph"><h2>Вопросы</h2></div>
        <div class="tn-packs">${Object.keys(PACKS).map((id) => { const p = PACKS[id]; const on = st.pack === id;
          return `<button type="button" class="tn-pack${on ? " on" : ""}" data-act="pack" data-v="${id}" aria-pressed="${on}">${spr(p.hero)}<b>${p.name}</b><span>${p.sub}</span><small>${packCount(id)} вопросов</small></button>`; }).join("")}</div>
      </div>

      <div class="tn-panel tn-sets">
        <div><h3>Раунды</h3>${seg("rounds", [[1, "1 раунд"], [2, "2 раунда"]])}</div>
        <div><h3>Таймер на вопрос</h3>${seg("timer", TIMERS.map((t) => [t, t ? t + " с" : "выкл"]))}</div>
        <div><h3>Штраф за ошибку</h3>${seg("pen", PENS)}</div>
      </div>

      <details class="tn-panel tn-rules"><summary>Правила в двух словах</summary>${rulesHTML()}</details>

      <div class="tn-go"><button type="button" class="btn tn-big" data-act="start">Начать турнир</button></div>
    </section>`;
  }
  function teamSetHTML(t, i) {
    return `<div class="tn-tset" style="--tc:${t.color};--tcs:${alpha(t.color, 0.16)}">
      <button type="button" class="tn-tset-hero" data-act="hero" data-t="${i}" aria-label="Талисман команды ${i + 1}: ${esc(heroName(t.hero))}. Сменить" title="Сменить талисман">${spr(t.hero)}</button>
      <div class="tn-tset-main">
        <div class="tn-tset-row">
          <label class="sr" for="tn-name-${i}">Название команды ${i + 1}</label>
          <input id="tn-name-${i}" class="tn-name" type="text" maxlength="18" value="${esc(t.name)}" data-name="${i}" autocomplete="off" spellcheck="false">
          <button type="button" class="tn-dice" data-act="rname" data-t="${i}" title="Случайное название" aria-label="Случайное название">${icon("dice")}</button>
        </div>
        <div class="tn-colors" role="group" aria-label="Цвет команды">${COLORS.map((c) => `<button type="button" class="tn-col${c === t.color ? " on" : ""}" style="--c:${c}" data-act="color" data-t="${i}" data-c="${c}" aria-label="Цвет ${c}" aria-pressed="${c === t.color}"></button>`).join("")}</div>
      </div>
    </div>`;
  }
  function rulesHTML() {
    return `<ul class="tn-rl">
      <li>Команды ходят по очереди: выбирают ячейку на карте памяти, учитель читает вопрос.</li>
      <li>Первой отвечает команда, которая выбрала ячейку. Ошиблась: другие команды могут перехватить.</li>
      <li>Учитель отмечает ответы кнопками ✓ и ✗ у команд или клавишами: <kbd>1</kbd>–<kbd>6</kbd> верно, <kbd>Shift</kbd>+<kbd>1</kbd>–<kbd>6</kbd> ошибка. Повторное нажатие отменяет отметку.</li>
      <li>Особые ячейки: ${icon("virus")} <b>Вирус</b> (отвечает только своя команда, ошибка стоит полную цену), ${icon("shield")} <b>Бэкап</b> (щит от следующего штрафа), ${icon("bolt")} <b>Разгон ×2</b> (вдвое больше очков), ${icon("bsod")} <b>Синий экран</b> (отвечают все команды на листках).</li>
      <li>Во втором раунде цены вдвое выше. В конце <b>Финальный босс</b>: команды тайно ставят свои очки на один трудный вопрос.</li>
      <li>Клавиши: <kbd>Пробел</kbd> показать ответ, <kbd>Esc</kbd> на карту, <kbd>T</kbd> пауза таймера, <kbd>F</kbd> во весь экран, <kbd>M</kbd> звук.</li>
      <li>Игра сохраняется сама: если случайно закрыть или обновить страницу, турнир продолжится с того же места.</li>
    </ul>`;
  }

  // ----- табло команд -----
  function scoresHTML(opt) {
    opt = opt || {};
    const { sc, sh } = tally(opt.noFinal);
    const lead = Math.max.apply(null, sc);
    const tag = opt.click ? "button" : "div";
    return `<div class="tn-scores" style="--n:${n()}">${S.teams.map((t, i) => {
      const turn = opt.turn && S.turn === i;
      return `<${tag}${opt.click ? ` type="button" data-act="turn" data-t="${i}" title="Передать ход команде «${esc(t.name)}»"` : ""} class="tn-team${turn ? " turn" : ""}" style="--tc:${t.color};--tcs:${alpha(t.color, 0.18)}">
        <span class="tn-spr tn-team-spr" data-tspr="${i}">${sprSVG(t.hero)}</span>
        <span class="tn-team-txt"><span class="tn-team-name">${esc(t.name)}</span><b class="tn-team-sc" data-sc="${i}">${num(sc[i])}</b></span>
        ${sh[i] ? `<span class="tn-shield" title="Щит от штрафа">${icon("shield")}${sh[i] > 1 ? "<i>×" + sh[i] + "</i>" : ""}</span>` : ""}
        ${lead > 0 && sc[i] === lead ? `<span class="tn-crown" title="Лидер">${icon("crown")}</span>` : ""}
        ${turn ? `<span class="tn-turn">ход</span>` : ""}
      </${tag}>`;
    }).join("")}</div>`;
  }

  // ----- раунд -----
  function roundHTML() {
    const r = S.round, { sc } = tally();
    const t = S.teams[S.turn];
    const firstText = r === 1 ? `Первой ходит «${esc(t.name)}».` : `Первой ходит «${esc(t.name)}»: у этой команды меньше всего очков, пусть догоняет.`;
    return `<section class="tn-roundscr">
      <p class="kicker">${r === 1 ? "Турнир начинается" : "Раунд " + (r - 1) + " пройден"}</p>
      <h1 class="tn-bigt" data-text="Раунд ${r}">Раунд ${r}</h1>
      <p class="tn-sub">Ячейки по ${r === 1 ? "100–500" : "200–1000"} очков${r > 1 ? ": всё вдвое дороже!" : ""} · ${esc(PACKS[S.set.pack].name)}, ${esc(PACKS[S.set.pack].sub)}</p>
      ${scoresHTML({})}
      <p class="tn-first">${firstText}</p>
      <button type="button" class="btn tn-big" data-act="go" data-autofocus>Поехали!</button>
      <p class="tn-note">${sc.some((x) => x) ? "Счёт сохранится, даже если обновить страницу." : "Совет: включи полноэкранный режим кнопкой справа сверху или клавишей F."}</p>
    </section>`;
  }

  // ----- карта памяти -----
  function boardHTML() {
    const b = board();
    const cols = b.cats.length;
    let cells = "";
    for (let row = 0; row < 5; row++) {
      for (let c = 0; c < cols; c++) cells += cellHTML(b, c, row);
    }
    return `<section class="tn-boardscr">
      ${scoresHTML({ click: true, turn: true })}
      <div class="tn-board" style="--cols:${cols}" role="grid" aria-label="Карта памяти, раунд ${S.round}">
        ${b.cats.map((c, ci) => `<div class="tn-cat" role="columnheader" style="--cc:${CATC[ci % CATC.length]}"><span class="tn-cat-l">${esc(c.name)}</span><span class="tn-cat-s" aria-hidden="true">${esc(SHORT[c.name] || c.name)}</span>${S.set.pack === "all" ? `<small>${c.s ? "сезон " + c.s : "все сезоны"}</small>` : ""}</div>`).join("")}
        ${cells}
      </div>
    </section>`;
  }
  function cellHTML(b, c, row) {
    const cell = b.cells[c][row];
    const v = baseVal(S.round, row);
    const addr = "0x" + ((S.round - 1) * 48 + c * 8 + row).toString(16).toUpperCase().padStart(2, "0");
    if (!cell || !cell.k || !getQ(cell.k)) return `<div class="tn-cell tn-void" aria-hidden="true"></div>`;
    const cc = CATC[c % CATC.length];
    if (!cell.done) {
      return `<button type="button" class="tn-cell" style="--cc:${cc}" data-act="open" data-c="${c}" data-row="${row}" aria-label="${esc(b.cats[c].name)} за ${v}"><span class="tn-addr">${addr}</span><b>${v}</b></button>`;
    }
    const wins = Object.keys(cell.res).filter((t) => cell.res[t] === 1).map(Number).filter((t) => t < n());
    const w0 = wins.length ? S.teams[wins[0]] : null;
    const sp = cell.sp ? `<span class="tn-cell-sp" title="${esc(SPECIAL[cell.sp].title)}">${icon(SPECIAL[cell.sp].icon)}</span>` : "";
    return `<button type="button" class="tn-cell done${w0 ? " won" : ""}" style="--cc:${cc}${w0 ? `;--tc:${w0.color};--tcs:${alpha(w0.color, 0.22)}` : ""}" data-act="open" data-c="${c}" data-row="${row}" aria-label="${esc(b.cats[c].name)} за ${v}: уже сыграно, открыть снова">
      <span class="tn-addr">${addr}</span>${sp}<s>${v}</s>
      <span class="tn-wins">${wins.slice(0, 3).map((t) => `<span class="tn-spr" style="--tc:${S.teams[t].color}">${sprSVG(S.teams[t].hero)}</span>`).join("")}${wins.length ? "" : `<em>никто</em>`}</span>
    </button>`;
  }

  // ----- вопрос -----
  const lenCls = (s) => { const L = String(s).length; return L > 150 ? " l3" : L > 95 ? " l2" : L < 60 ? " l0" : ""; };
  function qBlock(q, ord, rev, ch, opt) {
    opt = opt || {};
    let hero = "";
    if (q.cat === WHO && q.hero) {
      hero = rev ? `<div class="tn-qhero who rev">${spr(q.hero)}<b>${esc(heroName(q.hero))}</b></div>`
        : `<div class="tn-qhero who">${q.tier === 1 ? spr(q.hero, true) : `<span class="tn-qmark">?</span>`}<b>${q.tier === 1 ? "Узнай по силуэту" : "Кто же это?"}</b></div>`;
    } else if (q.hero) hero = `<div class="tn-qhero">${spr(q.hero)}</div>`;
    const o = ord && ord.length === (q.opts || []).length ? ord : (q.opts || []).map((_, i) => i);
    const opts = q.open
      ? `<div class="tn-open${rev ? " rev" : ""}">${rev ? `<span>Ответ</span><b>${fmt(q.ans)}</b>` : `<span>Открытый вопрос</span><b>Отвечайте вслух!</b>`}</div>`
      : `<div class="tn-opts n${o.length}">${o.map((oi, pos) => {
        const isOk = oi === q.a, isCh = ch.includes(pos);
        return `<button type="button" class="tn-opt${isCh ? " ch" : ""}${rev && isOk ? " ok" : ""}${rev && isCh && !isOk ? " bad" : ""}" data-act="opt" data-i="${pos}" aria-pressed="${isCh}"><span class="tn-let">${LET[pos]}</span><span class="tn-ot">${fmt(q.opts[oi])}</span>${rev && isOk ? `<span class="tn-okm" aria-label="верный ответ">✓</span>` : ""}</button>`;
      }).join("")}</div>`;
    return `<div class="tn-qbody">
      <div class="tn-qmain${hero ? " has-hero" : ""}">${hero}<p class="tn-q${lenCls(q.q)}">${fmt(q.q)}</p></div>
      ${opts}
      <div class="tn-why"${rev ? "" : " hidden"}><b>Почему так</b><p>${fmt(q.why)}</p></div>
    </div>`;
  }
  function questionHTML() {
    const b = board(), cell = curCell(), q = getQ(cell && cell.k);
    if (!q) return boardHTML();
    const v0 = baseVal(S.round, S.cur.row), sp = cell.sp, v = cellVal(S.round, S.cur.row, sp), pen = penOf(sp, v);
    const cat = b.cats[S.cur.c], opener = S.teams[cell.by] || S.teams[0], rev = !!S.cur.rev;
    const D = sp ? SPECIAL[sp] : null;
    return `<section class="tn-qscr${R.qEnter ? " tn-enter" : ""}${rev ? " rev" : ""}${sp ? " sp-" + sp : ""}" style="--cc:${CATC[S.cur.c % CATC.length]}">
      <div class="tn-qhead">
        <span class="tn-chip cat">${esc(cat.name)}</span>
        <span class="tn-chip val">${sp === "overclock" ? `<s>${v0}</s> ${v}` : v}</span>
        ${D ? `<span class="tn-chip spc" style="--sc:${D.color}">${icon(D.icon)}${esc(D.title)}</span>` : ""}
        <span class="tn-chip who" style="--tc:${opener.color}">${sp === "bsod" ? "Отвечают все команды" : `Отвечает «${esc(opener.name)}»`}</span>
        ${pen ? `<span class="tn-chip pen">ошибка: −${pen}</span>` : sp === "bsod" ? "" : `<span class="tn-chip pen">без штрафа</span>`}
        ${S.cur.review ? `<span class="tn-chip rv">повтор</span>` : ""}
      </div>
      ${S.cur.review || rev ? "" : timerHTML(S.set.timer)}
      ${qBlock(q, cell.ord, rev, S.cur.ch || [])}
      <div class="tn-ctl" data-ctl style="--n:${n()}">${ctlHTML(cell.res, cell.by, sp)}</div>
      <div class="tn-qfoot">
        ${rev ? "" : `<button type="button" class="btn" data-act="reveal">Показать ответ <kbd>Пробел</kbd></button>`}
        <button type="button" class="btn ${rev ? "" : "ghost"}" data-act="back">На карту <kbd>${rev ? "Пробел" : "Esc"}</kbd></button>
      </div>
    </section>`;
  }
  function ctlHTML(res, by, sp, noShield) {
    const { sc, sh } = tally();
    return S.teams.map((t, i) => {
      const m = res[i] || 0;
      return `<div class="tn-tc${m === 1 ? " ok" : m === -1 ? " bad" : ""}${by === i && sp !== "bsod" ? " opener" : ""}" style="--tc:${t.color};--tcs:${alpha(t.color, 0.2)}">
        <span class="tn-spr tn-tc-spr" data-tspr="${i}">${sprSVG(t.hero)}</span>
        <span class="tn-tc-txt"><span class="tn-tc-name">${esc(t.name)}</span><b>${num(sc[i])}</b></span>
        ${sh[i] && !noShield ? `<span class="tn-shield" title="Щит от штрафа">${icon("shield")}</span>` : ""}
        <span class="tn-mks">
          <button type="button" class="tn-mk ok${m === 1 ? " on" : ""}" data-act="mark" data-t="${i}" data-m="1" aria-pressed="${m === 1}" aria-label="«${esc(t.name)}»: верно" title="Верно (${i + 1})">✓<kbd>${i + 1}</kbd></button>
          <button type="button" class="tn-mk bad${m === -1 ? " on" : ""}" data-act="mark" data-t="${i}" data-m="-1" aria-pressed="${m === -1}" aria-label="«${esc(t.name)}»: ошибка" title="Ошибка (Shift+${i + 1})">✗<kbd>⇧${i + 1}</kbd></button>
        </span>
      </div>`;
    }).join("");
  }
  function updCtl() {
    const box = $("[data-ctl]");
    if (!box) return;
    if (S.phase === "q") { const cell = curCell(); box.innerHTML = ctlHTML(cell.res, cell.by, cell.sp); }
    else if (S.phase === "final") box.innerHTML = ctlHTML(S.final.res, null, "bsod", true);
  }

  // ----- особые ячейки -----
  function showSpecial() {
    const cell = curCell();
    if (!cell || !cell.sp) return;
    const sp = cell.sp;
    if (sp === "bsod" && !S.cur.bsodSeen) { showBSOD(); return; }
    const D = SPECIAL[sp], team = S.teams[cell.by] || S.teams[0];
    const v0 = baseVal(S.round, S.cur.row), v = cellVal(S.round, S.cur.row, sp);
    const txt = D.rule({ team: esc(team.name), v, base: v0, pen: penOf(sp, v) });
    overlay(`<div class="tn-spc tn-spc-${sp}" style="--sc:${D.color};--scs:${alpha(D.color, 0.22)}">
      <div class="tn-spc-ico">${icon(D.icon)}</div>
      <p class="kicker">Особая ячейка</p>
      <h2 class="tn-spc-t">${esc(D.title)}</h2>
      <div class="tn-spc-hero">${spr(D.hero)}</div>
      <p class="tn-spc-rule">${txt}</p>
      <button type="button" class="btn tn-big" data-act="spgo" data-autofocus>К вопросу <kbd>Пробел</kbd></button>
    </div>`, { cls: "tn-ov-sp sp-" + sp, keep: true });
    SND.play(D.sound);
    say(line(sp, { team: team.name }), sp === "virus" || sp === "bsod" ? "shock" : "happy");
    if (sp === "backup") { const { sh } = tally(); if (sh[cell.by]) teamMood(cell.by, "happy"); }
  }
  async function showBSOD() {
    const D = SPECIAL.bsod;
    const el = overlay(`<div class="tn-bsod" role="alert">
      <div class="tn-bsod-face">:(</div>
      <p>Памятьвиль столкнулся с проблемой, и его нужно перезагрузить. Глюк собирает сведения об ошибке, а потом вопрос продолжится.</p>
      <p class="tn-bsod-pc"><b data-pc>0</b>% выполнено</p>
      <div class="tn-bsod-row"><div class="tn-bsod-qr" aria-hidden="true">${qrHTML()}</div><p class="tn-bsod-small">Если позвоните в службу поддержки, назовите код остановки:<br><b>GLUK_POCHINI_MENYA</b></p></div>
    </div>`, { cls: "tn-ov-bsod", keep: true });
    SND.play(D.sound);
    say(line("bsod"), "shock");
    const pc = el.querySelector("[data-pc]");
    const steps = reduced() ? [100] : [0, 7, 19, 33, 48, 61, 77, 89, 100];
    for (const p of steps) { if (!el.isConnected) return; if (pc) pc.textContent = p; await wait(reduced() ? 1400 : 230); }
    await wait(300);
    if (!el.isConnected || !S.cur) return;
    S.cur.bsodSeen = true; save();
    closeOverlay(true);
    showSpecial();
  }
  function qrHTML() {
    let s = "";
    for (let i = 0; i < 81; i++) {
      const x = i % 9, y = Math.floor(i / 9);
      const corner = (x < 3 && y < 3) || (x > 5 && y < 3) || (x < 3 && y > 5);
      const on = corner ? !(x % 6 === 1 && y % 6 === 1) : Math.random() < 0.5;
      s += `<i${on ? ' class="on"' : ""}></i>`;
    }
    return s;
  }
  function spGo() {
    if (!S.cur) return closeOverlay(true);
    S.cur.stage = "q";
    save();
    closeOverlay(true);
    R.qEnter = true;
    renderScreen();
    startTimer(S.set.timer);
  }

  // ----- финальный босс -----
  function finalHTML() {
    const F = S.final, q = getQ(F.k);
    const pre = tally(true).sc;
    if (F.step === "bet") {
      return `<section class="tn-final">
        <div class="tn-boss">
          <div class="tn-boss-spr">${spr("glitchBoss")}</div>
          <div>
            <p class="kicker">Последний вопрос турнира</p>
            <h1 class="tn-bigt boss">Финальный босс</h1>
            <p class="tn-sub">Глюк.exe принёс самый трудный вопрос. Каждая команда тайно пишет на листке ставку: сколько своих очков она рискнёт поставить. Верно: ставка прибавится. Ошибка: ставка сгорит.</p>
          </div>
        </div>
        <div class="tn-bets" style="--n:${n()}">${S.teams.map((t, i) => {
          const mx = maxBet(pre[i]);
          return `<div class="tn-bet" style="--tc:${t.color};--tcs:${alpha(t.color, 0.16)}">
            <span class="tn-spr tn-bet-spr">${sprSVG(t.hero)}</span>
            <b class="tn-bet-name">${esc(t.name)}</b>
            <span class="tn-bet-sc">${num(pre[i])} очков</span>
            <label class="sr" for="tn-bet-${i}">Ставка команды «${esc(t.name)}»</label>
            <input id="tn-bet-${i}" class="tn-betin${R.showBets ? " shown" : ""}" type="text" inputmode="numeric" autocomplete="off" maxlength="6" data-bet="${i}" value="${F.bets[i] || ""}" placeholder="ставка">
            <span class="tn-bet-max">от 0 до ${num(mx)}</span>
            <span class="tn-bet-q"><button type="button" data-act="betq" data-t="${i}" data-f="0">0</button><button type="button" data-act="betq" data-t="${i}" data-f="0.5">½</button><button type="button" data-act="betq" data-t="${i}" data-f="1">всё</button></span>
          </div>`;
        }).join("")}</div>
        <div class="tn-qfoot">
          <button type="button" class="btn ghost" data-act="betshow">${R.showBets ? "Скрыть ставки" : "Показать ставки"}</button>
          <button type="button" class="btn tn-big" data-act="fq">Ставки сделаны: вопрос!</button>
        </div>
      </section>`;
    }
    if (F.step === "q") {
      if (!q) return `<section class="tn-final"><p>Нет финального вопроса.</p><button class="btn" data-act="podium">К пьедесталу</button></section>`;
      const marked = F.res.every((m) => m === 1 || m === -1);
      return `<section class="tn-qscr tn-fq${R.qEnter ? " tn-enter" : ""}${F.rev ? " rev" : ""}">
        <div class="tn-qhead">
          <span class="tn-chip spc boss">${spr("glitchBossLaugh")}Финальный босс</span>
          <span class="tn-chip cat">${esc(q.cat)}</span>
          <span class="tn-chip who">Все команды пишут ответ на листке</span>
        </div>
        ${F.rev ? "" : timerHTML(S.set.timer ? Math.max(60, S.set.timer * 2) : 0)}
        ${qBlock(q, F.ord, F.rev, F.ch || [])}
        <p class="tn-hint">Отметь каждую команду: ✓ ответила верно, ✗ ошиблась. Потом вскрываем ставки.</p>
        <div class="tn-ctl" data-ctl style="--n:${n()}">${ctlHTML(F.res, null, "bsod", true)}</div>
        <div class="tn-qfoot">
          ${F.rev ? "" : `<button type="button" class="btn ghost" data-act="freveal">Показать ответ <kbd>Пробел</kbd></button>`}
          <button type="button" class="btn tn-big" data-act="fbets"${marked ? "" : " disabled"}>Вскрыть ставки</button>
        </div>
      </section>`;
    }
    // вскрытие ставок
    const left = F.order.filter((t) => !F.shown.includes(t));
    const nextT = left.length ? S.teams[left[0]] : null;
    return `<section class="tn-final tn-reveal">
      <h1 class="tn-bigt boss">Вскрываем ставки</h1>
      <div class="tn-bets rv" style="--n:${n()}">${F.order.map((t) => {
        const tm = S.teams[t], shown = F.shown.includes(t), ok = F.res[t] === 1, bet = F.bets[t] || 0;
        return `<div class="tn-bet rv${shown ? (ok ? " won" : " lost") : ""}" style="--tc:${tm.color};--tcs:${alpha(tm.color, 0.16)}" data-bet-card="${t}">
          <span class="tn-spr tn-bet-spr" data-tspr="${t}">${sprSVG(shown ? vary(tm.hero, ok ? "happy" : "sad") : tm.hero)}</span>
          <b class="tn-bet-name">${esc(tm.name)}</b>
          ${shown ? `<span class="tn-bet-res">${ok ? "верно" : "ошибка"}: ${ok ? "+" : "−"}${num(bet)}</span><b class="tn-bet-total">${num(pre[t] + (ok ? bet : -bet))}</b>`
            : `<span class="tn-bet-res">ставка скрыта</span><b class="tn-bet-total">${num(pre[t])}</b>`}
        </div>`;
      }).join("")}</div>
      <div class="tn-qfoot">
        ${nextT ? `<button type="button" class="btn tn-big" data-act="fnext" data-autofocus>Вскрыть: «${esc(nextT.name)}» <kbd>Пробел</kbd></button>` : `<button type="button" class="btn tn-big" data-act="podium" data-autofocus>Чемпионы! <kbd>Пробел</kbd></button>`}
      </div>
    </section>`;
  }
  const maxBet = (score) => Math.max(score, 100);
  function readBets() {
    const pre = tally(true).sc;
    $$("[data-bet]").forEach((inp) => {
      const t = Number(inp.dataset.bet);
      let v = parseInt(String(inp.value).replace(/\D+/g, ""), 10) || 0;
      v = Math.max(0, Math.min(maxBet(pre[t]), v));
      S.final.bets[t] = v;
    });
  }

  // ----- пьедестал -----
  function standings() {
    const { sc } = tally();
    const list = S.teams.map((t, i) => ({ t, i, s: sc[i] })).sort((a, b) => b.s - a.s);
    list.forEach((x) => { x.place = 1 + list.filter((y) => y.s > x.s).length; });
    return list;
  }
  function podiumHTML() {
    const list = standings();
    const top = list.slice(0, 3);
    const slots = [top[1], top[0], top[2]].filter(Boolean);
    const rest = list.slice(3);
    const champs = list.filter((x) => x.place === 1);
    return `<section class="tn-podium">
      <p class="kicker">Турнир окончен</p>
      <h1 class="tn-champ" data-text="Чемпионы Памятьвиля">Чемпионы Памятьвиля</h1>
      <p class="tn-sub tn-champ-names">${champs.map((x) => `«${esc(x.t.name)}»`).join(" и ")}</p>
      <div class="tn-pod">${slots.map((x) => `<div class="tn-pod-col p${x.place}" style="--tc:${x.t.color};--tcs:${alpha(x.t.color, 0.25)}">
        ${x.place === 1 ? `<span class="tn-pod-crown">${icon("crown")}</span>` : ""}
        <span class="tn-spr tn-pod-spr${x.place === 1 ? " tn-hop" : ""}">${sprSVG(vary(x.t.hero, "happy"))}</span>
        <b class="tn-pod-name">${esc(x.t.name)}</b>
        <span class="tn-pod-sc">${num(x.s)}</span>
        <div class="tn-pod-block"><span>${x.place}</span></div>
      </div>`).join("")}</div>
      ${rest.length ? `<ol class="tn-rest">${rest.map((x) => `<li style="--tc:${x.t.color}"><span class="tn-rest-p">${x.place}</span>${spr(x.t.hero)}<b>${esc(x.t.name)}</b><span>${num(x.s)}</span></li>`).join("")}</ol>` : ""}
      <div class="tn-qfoot">
        <button type="button" class="btn tn-big" data-act="again">Реванш: те же команды</button>
        <button type="button" class="btn ghost" data-act="newgame">Новая игра</button>
      </div>
    </section>`;
  }
  function celebrate() {
    if (!S || S.phase !== "podium" || !Array.isArray(S.teams)) return;
    const list = standings();
    const champs = list.filter((x) => x.place === 1);
    SND.play("fanfare");
    setTimeout(() => SND.play("cheer"), 1300);
    FX.confetti(260, champs.map((x) => x.t.color));
    FX.fireworks(6500, list.map((x) => x.t.color));
    say(champs.length > 1 ? line("tie") : line("champ", { team: champs[0].t.name }), "cool");
  }

  // ---------- действия ----------
  function openCell(c, row) {
    if (R.busy) return;
    const b = board(), cell = b.cells[c] && b.cells[c][row];
    if (!cell || !cell.k || !getQ(cell.k)) return;
    if (cell.done) {
      S.cur = { c, row, review: true, rev: true, ch: [], stage: "q" };
      S.phase = "q"; save(); R.qEnter = true; renderScreen();
      say("Повтор ячейки: можно поправить отметки команд.");
      return;
    }
    cell.by = S.turn;
    S.hist.push({ r: S.round, c, row });
    S.cur = { c, row, rev: false, ch: [], stage: cell.sp ? "sp" : "q" };
    S.phase = "q";
    save();
    markSeen(cell.k);
    SND.play("open");
    const btn = $(`.tn-cell[data-c="${c}"][data-row="${row}"]`);
    const go = () => {
      R.busy = false;
      if (cell.sp) { renderScreen(); return; }
      R.qEnter = true; renderScreen(); startTimer(S.set.timer);
      say(line("open"));
    };
    if (btn && !reduced()) { R.busy = true; btn.classList.add(cell.sp ? "tn-flip-sp" : "tn-flip"); setTimeout(go, cell.sp ? 650 : 330); }
    else go();
  }
  function markTeam(t, m) {
    let res, isFinal = false;
    if (S.phase === "q" && S.cur && S.cur.stage !== "sp") res = curCell().res;
    else if (S.phase === "final" && S.final.step === "q") { res = S.final.res; isFinal = true; }
    else return;
    if (t >= n()) return;
    const before = tally();
    if (isFinal) res[t] = res[t] === m ? 0 : m;
    else if (res[t] === m) delete res[t]; else res[t] = m;
    const after = tally();
    save();
    updCtl();
    const now = isFinal ? res[t] : res[t] || 0;
    const tm = S.teams[t];
    const el = $(`[data-ctl] .tn-tc:nth-child(${t + 1})`);
    if (now === 1) {
      SND.play("right"); teamMood(t, "happy"); burstAt(el, tm.color);
      say(line("right", { team: tm.name }), "happy");
      if (!isFinal && !S.cur.rev) { stopTimer(); revealAnswer(true); }
    } else if (now === -1) {
      if (!isFinal && after.sh[t] < before.sh[t] && after.sc[t] === before.sc[t]) { SND.play("shield"); say(line("shield", { team: tm.name }), "happy"); }
      else { SND.play("wrong"); say(line("wrong"), "shock"); }
      teamMood(t, "sad");
      if (el && !reduced()) { el.classList.remove("tn-shake"); void el.offsetWidth; el.classList.add("tn-shake"); }
    } else SND.play("click");
    if (isFinal) { const fb = $('[data-act="fbets"]'); if (fb) fb.disabled = !S.final.res.every((x) => x === 1 || x === -1); }
  }
  function revealAnswer(quiet) {
    if (S.phase === "q" && S.cur && !S.cur.rev) {
      S.cur.rev = true; save(); stopTimer();
      if (!quiet) { SND.play("reveal"); say(line("reveal")); }
      renderScreen();
    } else if (S.phase === "final" && S.final.step === "q" && !S.final.rev) {
      S.final.rev = true; save(); stopTimer();
      SND.play("reveal"); say(line("reveal"));
      renderScreen();
    }
  }
  function backToBoard() {
    if (S.phase !== "q" || !S.cur) return;
    const cell = curCell();
    const fresh = !S.cur.review;
    stopTimer();
    if (cell) cell.done = true;
    if (fresh) S.turn = (S.turn + 1) % n();
    S.cur = null;
    S.phase = "board";
    const b = board();
    if (b.cells.every((col) => col.every((x) => x.done || !x.k || !getQ(x.k)))) { endRound(); return; }
    save();
    SND.play("click");
    renderScreen();
    say(line("turn", { team: S.teams[S.turn].name }));
  }
  function endRound() {
    stopTimer();
    S.cur = null;
    if (S.round < S.set.rounds) {
      S.round++;
      S.boards.push(buildBoard(S.round));
      const { sc } = tally();
      let mi = 0;
      sc.forEach((v, i) => { if (v < sc[mi]) mi = i; });
      S.turn = mi;
      S.phase = "round";
      save(); renderScreen();
      SND.play("round");
      say(line("round2"), "happy");
    } else {
      S.phase = "final";
      S.final = makeFinal();
      save(); renderScreen();
      SND.play("boss");
      say(line("final"), "shock");
    }
  }

  // ---------- клики ----------
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-act]");
    if (!a || !S) return;
    const act = a.dataset.act;
    const t = a.dataset.t != null ? Number(a.dataset.t) : -1;
    switch (act) {
      // общие
      case "sound": SND.set(!SND.on); updBar(); if (SND.on) SND.play("pick"); return;
      case "fs": toggleFS(); return;
      case "menu": openMenu(); return;
      case "close": closeOverlay(); return;
      case "yes": { const fn = R.askFn; R.askFn = null; closeOverlay(true); if (fn) fn(); return; }
      // настройка
      case "tcount": {
        const st = S.setup, d = Number(a.dataset.d);
        if (d > 0 && st.teams.length < 6) st.teams.push(freshTeam(st.teams));
        if (d < 0 && st.teams.length > 2) st.teams.pop();
        SND.play("click"); save(); renderScreen(); return;
      }
      case "hero": openHeroPicker(t); return;
      case "pickhero": {
        const st = S.setup, id = a.dataset.id, ti = R.pickFor;
        if (st && st.teams[ti] && HD[id]) {
          const other = st.teams.findIndex((x, j) => j !== ti && x.hero === id);
          if (other >= 0) st.teams[other].hero = st.teams[ti].hero;
          st.teams[ti].hero = id;
          save(); closeOverlay(true); renderScreen(); SND.play("pick");
        }
        return;
      }
      case "color": {
        const st = S.setup, c = a.dataset.c;
        const other = st.teams.findIndex((x, j) => j !== t && x.color === c);
        if (other >= 0) st.teams[other].color = st.teams[t].color;
        st.teams[t].color = c;
        save(); renderScreen(); SND.play("click"); return;
      }
      case "rname": {
        const st = S.setup, usedN = st.teams.map((x) => x.name);
        const free = MORE_NAMES.filter((x) => !usedN.includes(x));
        st.teams[t].name = pick(free.length ? free : MORE_NAMES);
        save(); renderScreen(); SND.play("pick"); return;
      }
      case "pack": S.setup.pack = a.dataset.v; save(); renderScreen(); SND.play("click"); return;
      case "set": {
        const k = a.dataset.k, v = a.dataset.v;
        S.setup[k] = k === "pen" ? v : Number(v);
        save(); renderScreen(); SND.play("click"); return;
      }
      case "start":
        if (!QS.length) { modal("Нет вопросов", "<p>Не загрузился файл с вопросами assets/js/content/turnir-q.js.</p>"); return; }
        $$("[data-name]").forEach((inp) => { const i = Number(inp.dataset.name); if (S.setup.teams[i]) S.setup.teams[i].name = inp.value; });
        newGame(S.setup);
        render();
        SND.play("round");
        say(line("start"), "happy");
        keepAwake();
        return;
      // раунд и карта
      case "go":
        S.phase = "board"; save(); renderScreen();
        say(line("turn", { team: S.teams[S.turn].name }));
        SND.play("pick"); keepAwake();
        return;
      case "turn":
        if (S.phase !== "board" || t < 0) return;
        S.turn = t; save(); renderScreen(); SND.play("click");
        say(line("turn", { team: S.teams[t].name }));
        return;
      case "open": openCell(Number(a.dataset.c), Number(a.dataset.row)); return;
      // вопрос
      case "opt": {
        const ch = S.phase === "final" ? (S.final.ch = S.final.ch || []) : S.cur && (S.cur.ch = S.cur.ch || []);
        if (!ch) return;
        const i = Number(a.dataset.i), k = ch.indexOf(i);
        if (k >= 0) ch.splice(k, 1); else ch.push(i);
        save();
        a.classList.toggle("ch", k < 0);
        a.setAttribute("aria-pressed", String(k < 0));
        const rev = S.phase === "final" ? S.final.rev : S.cur.rev;
        if (rev) renderScreen();
        SND.play("pick");
        return;
      }
      case "mark": markTeam(t, Number(a.dataset.m)); return;
      case "reveal": case "freveal": revealAnswer(); return;
      case "back": backToBoard(); return;
      case "timer": toggleTimer(); return;
      case "spgo": spGo(); return;
      // финал
      case "betq": {
        const pre = tally(true).sc, f = Number(a.dataset.f);
        const v = Math.round((maxBet(pre[t]) * f) / 10) * 10;
        const inp = $(`[data-bet="${t}"]`);
        if (inp) inp.value = v;
        S.final.bets[t] = v; save(); SND.play("click");
        return;
      }
      case "betshow": readBets(); R.showBets = !R.showBets; save(); renderScreen(); return;
      case "fq":
        readBets();
        R.showBets = false;
        S.final.step = "q"; save();
        R.qEnter = true; renderScreen();
        startTimer(S.set.timer ? Math.max(60, S.set.timer * 2) : 0);
        SND.play("boss"); say(line("finalq"), "shock");
        return;
      case "fbets": {
        if (!S.final.res.every((x) => x === 1 || x === -1)) return;
        stopTimer();
        const pre = tally(true).sc;
        S.final.order = S.teams.map((_, i) => i).sort((x, y) => pre[x] - pre[y]);
        S.final.step = "reveal"; S.final.rev = true; save(); renderScreen();
        SND.play("drum"); say(line("bets"));
        return;
      }
      case "fnext": revealNextBet(); return;
      case "podium": S.phase = "podium"; save(); renderScreen(); celebrate(); return;
      // конец
      case "again": {
        const st = JSON.parse(JSON.stringify(S.setup));
        st.teams = S.teams.map((x) => Object.assign({}, x));
        ask("Сыграть ещё раз теми же командами? Счёт обнулится, вопросы будут новые.", "Реванш!", () => { FX.stop(); newGame(st); render(); SND.play("round"); say(line("start"), "happy"); });
        return;
      }
      case "newgame": ask("Начать новую игру? Текущий счёт пропадёт.", "Новая игра", toSetup); return;
      // меню
      case "m-rules": modal("Правила", rulesHTML()); return;
      case "m-adj": openAdjust(); return;
      case "m-end":
        ask(S.round < S.set.rounds ? "Закончить раунд сейчас? Несыгранные ячейки пропадут, начнётся следующий раунд." : "Закончить раунд сейчас? Несыгранные ячейки пропадут, начнётся финал.", "Закончить раунд", () => endRound());
        return;
      case "m-new": ask("Начать новую игру? Текущий счёт пропадёт.", "Новая игра", toSetup); return;
      case "adj": {
        const d = Number(a.dataset.d);
        S.adj[t] = (S.adj[t] || 0) + d; save();
        const { sc } = tally();
        const cell = $(`[data-adj-sc="${t}"]`);
        if (cell) cell.textContent = num(sc[t]);
        SND.play(d > 0 ? "up" : "down");
        R.adjDirty = true;
        return;
      }
    }
  });
  document.addEventListener("input", (e) => {
    const el = e.target;
    if (!S) return;
    if (el.matches("[data-name]") && S.setup) {
      const i = Number(el.dataset.name);
      if (S.setup.teams[i]) { S.setup.teams[i].name = el.value; save(); }
    } else if (el.matches("[data-bet]") && S.final) {
      const t = Number(el.dataset.bet);
      el.value = el.value.replace(/\D+/g, "").slice(0, 6);
      S.final.bets[t] = parseInt(el.value, 10) || 0;
      save();
    }
  });
  document.addEventListener("change", (e) => { if (e.target.matches("[data-bet]") && S && S.final) { readBets(); save(); } });

  function freshTeam(teams) {
    const usedN = teams.map((x) => x.name), usedH = teams.map((x) => x.hero), usedC = teams.map((x) => x.color);
    const d = DEF_TEAMS.find((x) => !usedN.includes(x.name)) || {};
    return {
      name: d.name || pick(MORE_NAMES.filter((x) => !usedN.includes(x))) || "Команда " + (teams.length + 1),
      hero: [d.hero].concat(MASCOTS.map(([id]) => id)).find((id) => id && !usedH.includes(id)) || "bit",
      color: [d.color].concat(COLORS).find((c) => c && !usedC.includes(c)) || COLORS[0],
    };
  }
  function openHeroPicker(t) {
    R.pickFor = t;
    const cur = S.setup.teams[t] ? S.setup.teams[t].hero : "";
    const usedBy = {};
    S.setup.teams.forEach((x, j) => { if (j !== t) usedBy[x.hero] = x.name; });
    modal("Талисман команды", `<div class="tn-heroes">${MASCOTS.map(([id, name]) => `<button type="button" class="tn-hpick${id === cur ? " on" : ""}" data-act="pickhero" data-id="${id}">${spr(id)}<b>${esc(name)}</b>${usedBy[id] ? `<small>у «${esc(usedBy[id])}»</small>` : ""}</button>`).join("")}</div><p class="tn-note">Если герой уже у другой команды, команды поменяются талисманами.</p>`);
  }
  function openMenu() {
    const canEnd = S.phase === "board" || (S.phase === "q" && S.cur);
    modal("Меню турнира", `<div class="tn-menu">
      <button type="button" class="btn ghost" data-act="m-rules">Правила</button>
      <button type="button" class="btn ghost" data-act="m-adj">Поправить очки</button>
      ${canEnd ? `<button type="button" class="btn ghost" data-act="m-end">Закончить раунд</button>` : ""}
      <button type="button" class="btn ghost" data-act="m-new">Новая игра</button>
    </div>
    <p class="tn-note">Клавиши: <kbd>1</kbd>–<kbd>6</kbd> верно, <kbd>Shift</kbd>+<kbd>1</kbd>–<kbd>6</kbd> ошибка, <kbd>Пробел</kbd> ответ, <kbd>Esc</kbd> на карту, <kbd>T</kbd> пауза таймера, <kbd>F</kbd> во весь экран, <kbd>M</kbd> звук.</p>`);
  }
  function openAdjust() {
    const { sc } = tally();
    R.adjDirty = false;
    const el = modal("Поправить очки", `<p class="tn-note">Если ошиблись с отметкой или хотите дать бонус за смекалку.</p>
      <div class="tn-adj">${S.teams.map((t, i) => `<div class="tn-adj-row" style="--tc:${t.color}">${spr(t.hero)}<b>${esc(t.name)}</b><span class="tn-adj-sc" data-adj-sc="${i}">${num(sc[i])}</span>
        <span class="tn-adj-b">${[-100, -50, 50, 100].map((d) => `<button type="button" class="tn-step" data-act="adj" data-t="${i}" data-d="${d}">${d > 0 ? "+" : "−"}${Math.abs(d)}</button>`).join("")}</span></div>`).join("")}</div>`,
      `<button type="button" class="btn" data-act="close">Готово</button>`);
    R.ov.o.onClose = () => { if (R.adjDirty) { renderScreen(); say(line("adj")); } };
    return el;
  }
  function toSetup() {
    stopTimer(); FX.stop();
    const setup = S && S.setup ? JSON.parse(JSON.stringify(S.setup)) : defaultSetup();
    if (S && S.teams) setup.teams = S.teams.map((x) => Object.assign({}, x));
    S = { v: 1, phase: "setup", setup };
    save(); render();
    say(line("hello"));
  }
  function revealNextBet() {
    const F = S.final;
    const left = F.order.filter((t) => !F.shown.includes(t));
    if (!left.length) return;
    const t = left[0];
    F.shown.push(t); save();
    renderScreen();
    const ok = F.res[t] === 1, tm = S.teams[t];
    SND.play(ok ? "right" : "wrong");
    teamMood(t, ok ? "happy" : "sad");
    const card = $(`[data-bet-card="${t}"]`);
    if (card && ok) burstAt(card, tm.color);
    say(ok ? `«${tm.name}»: верно! +${num(F.bets[t] || 0)}` : `«${tm.name}»: ошибка. Ставка ${num(F.bets[t] || 0)} сгорела.`, ok ? "happy" : "shock");
  }

  // ---------- клавиши ----------
  document.addEventListener("keydown", (e) => {
    if (!S || e.ctrlKey || e.metaKey || e.altKey) return;
    const tg = e.target;
    if (tg && tg.closest && tg.closest("input, textarea, select, [contenteditable='true']")) {
      if (e.key === "Escape") tg.blur();
      return;
    }
    const k = e.key, code = e.code;
    const onBtn = tg && tg.closest && tg.closest("button, a, summary");
    // оверлей: особая ячейка или окно
    if (R.ov) {
      if (k === "Escape") { e.preventDefault(); if (R.ov.o.keep) { if ($('[data-act="spgo"]', R.ov.el)) spGo(); } else closeOverlay(); }
      else if ((k === " " || k === "Enter") && !onBtn && $('[data-act="spgo"]', R.ov.el)) { e.preventDefault(); spGo(); }
      return;
    }
    if (code === "KeyF") { e.preventDefault(); toggleFS(); return; }
    if (code === "KeyM") { e.preventDefault(); SND.set(!SND.on); updBar(); return; }
    if (code === "KeyT") { e.preventDefault(); toggleTimer(); return; }
    const dm = /^(Digit|Numpad)([1-6])$/.exec(code || "");
    const inQ = (S.phase === "q" && S.cur && S.cur.stage !== "sp") || (S.phase === "final" && S.final && S.final.step === "q");
    if (dm && inQ) { e.preventDefault(); markTeam(Number(dm[2]) - 1, e.shiftKey ? -1 : 1); return; }
    if (k === " " || k === "Enter") {
      if (onBtn) return; // у кнопки в фокусе своё действие
      if (S.phase === "q" && S.cur && S.cur.stage !== "sp") { e.preventDefault(); if (!S.cur.rev) revealAnswer(); else backToBoard(); return; }
      if (S.phase === "final" && S.final.step === "q" && !S.final.rev) { e.preventDefault(); revealAnswer(); return; }
      if (S.phase === "final" && S.final.step === "reveal") { e.preventDefault(); const b = $('[data-act="fnext"], [data-act="podium"]'); if (b) b.click(); return; }
      if (S.phase === "round") { e.preventDefault(); const b = $('[data-act="go"]'); if (b) b.click(); return; }
    }
    if (k === "Escape" && S.phase === "q") { e.preventDefault(); backToBoard(); }
  });

  // ---------- старт ----------
  const loaded = loadState();
  if (loaded) {
    S = loaded;
    if (S.phase !== "setup" && !S.boards.every((b) => b && Array.isArray(b.cells))) S = null;
  }
  if (!S) S = { v: 1, phase: "setup", setup: defaultSetup() };
  R.hostText = S.phase === "setup" ? line("hello") : line("back");
  if (S.phase === "q" && S.cur && S.cur.stage !== "sp") R.qEnter = true;
  render();
  if (S.phase === "q" && S.cur && S.cur.stage !== "sp" && !S.cur.rev && !S.cur.review) startTimer(S.set.timer);
  if (S.phase === "final" && S.final && S.final.step === "q" && !S.final.rev) startTimer(S.set.timer ? Math.max(60, S.set.timer * 2) : 0);
  if (S.phase === "podium") setTimeout(celebrate, 400); // celebrate сам проверит, что мы всё ещё на пьедестале
  if (!QS.length) say("Не вижу вопросов: файл assets/js/content/turnir-q.js не загрузился.", "shock");
})();
