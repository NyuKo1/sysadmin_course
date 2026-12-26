// Город Памятьвиль: пиксельная графика, которая рисуется кодом (без картинок).
// Тайлы земли 16×16, предметы, шрифт для вывесок, спрайты героев на холсте.
// Всё рисуется один раз в маленькие холсты и потом только копируется.
(function () {
  "use strict";
  const A = (window.CityArt = window.CityArt || {});
  const T = (A.T = 16);

  // ---------- общие помощники ----------
  A.cnv = function (w, h) { const c = document.createElement("canvas"); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
  A.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  A.hash = function (x, y, s) { let h = (x * 374761393 + y * 668265263 + (s || 0) * 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function hex(c) { c = c.replace("#", ""); if (c.length === 3) c = c.split("").map((x) => x + x).join(""); const n = parseInt(c, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function toHex(r, g, b) { return "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join(""); }
  A.shade = function (c, f) { const [r, g, b] = hex(c); return f >= 1 ? toHex(r + (255 - r) * (f - 1), g + (255 - g) * (f - 1), b + (255 - b) * (f - 1)) : toHex(r * f, g * f, b * f); };
  A.mix = function (c1, c2, t) { const a = hex(c1), b = hex(c2); return toHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); };
  A.lum = function (c) { const [r, g, b] = hex(c); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };

  // Рисовальщик: прямоугольники, пиксели, эллипсы, обводки
  A.painter = function (ctx) {
    const P = {
      ctx,
      r(x, y, w, h, c) { if (!c || w <= 0 || h <= 0) return; ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
      p(x, y, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); },
      box(x, y, w, h, fill, line) { P.r(x, y, w, h, line); P.r(x + 1, y + 1, w - 2, h - 2, fill); },
      ell(cx, cy, rx, ry, c) {
        ctx.fillStyle = c;
        for (let dy = -ry; dy <= ry; dy++) {
          const k = 1 - (dy * dy) / ((ry + 0.5) * (ry + 0.5));
          if (k < 0) continue;
          const dx = Math.floor(rx * Math.sqrt(k) + 0.25);
          ctx.fillRect(Math.round(cx - dx), Math.round(cy + dy), dx * 2 + 1, 1);
        }
      },
      // полукруг (купол) от линии cy вверх
      dome(cx, cy, rx, ry, c) {
        ctx.fillStyle = c;
        for (let dy = -ry; dy <= 0; dy++) {
          const k = 1 - (dy * dy) / ((ry + 0.5) * (ry + 0.5));
          if (k < 0) continue;
          const dx = Math.floor(rx * Math.sqrt(k) + 0.25);
          ctx.fillRect(Math.round(cx - dx), Math.round(cy + dy), dx * 2 + 1, 1);
        }
      },
      line(x0, y0, x1, y1, c) {
        x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
        const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
        let err = dx + dy;
        ctx.fillStyle = c;
        for (let i = 0; i < 400; i++) {
          ctx.fillRect(x0, y0, 1, 1);
          if (x0 === x1 && y0 === y1) break;
          const e2 = 2 * err;
          if (e2 >= dy) { err += dy; x0 += sx; }
          if (e2 <= dx) { err += dx; y0 += sy; }
        }
      },
      text(s, x, y, c, sh) { return A.text(ctx, s, x, y, c, sh); },
    };
    return P;
  };

  // ---------- пиксельный шрифт для вывесок (5 строк) ----------
  const F = {
    A: [".#.", "#.#", "###", "#.#", "#.#"], B: ["##.", "#.#", "##.", "#.#", "##."], C: [".##", "#..", "#..", "#..", ".##"],
    D: ["##.", "#.#", "#.#", "#.#", "##."], E: ["###", "#..", "##.", "#..", "###"], F: ["###", "#..", "##.", "#..", "#.."],
    G: [".##", "#..", "#.#", "#.#", ".##"], H: ["#.#", "#.#", "###", "#.#", "#.#"], I: ["###", ".#.", ".#.", ".#.", "###"],
    J: ["..#", "..#", "..#", "#.#", ".#."], K: ["#.#", "#.#", "##.", "#.#", "#.#"], L: ["#..", "#..", "#..", "#..", "###"],
    M: ["#...#", "##.##", "#.#.#", "#...#", "#...#"], N: ["#..#", "##.#", "#.##", "#..#", "#..#"], O: [".#.", "#.#", "#.#", "#.#", ".#."],
    P: ["##.", "#.#", "##.", "#..", "#.."], Q: [".#.", "#.#", "#.#", "##.", ".##"], R: ["##.", "#.#", "##.", "#.#", "#.#"],
    S: [".##", "#..", ".#.", "..#", "##."], T: ["###", ".#.", ".#.", ".#.", ".#."], U: ["#.#", "#.#", "#.#", "#.#", "###"],
    V: ["#.#", "#.#", "#.#", "#.#", ".#."], W: ["#...#", "#...#", "#.#.#", "##.##", "#...#"], X: ["#.#", "#.#", ".#.", "#.#", "#.#"],
    Y: ["#.#", "#.#", ".#.", ".#.", ".#."], Z: ["###", "..#", ".#.", "#..", "###"],
    0: ["###", "#.#", "#.#", "#.#", "###"], 1: [".#.", "##.", ".#.", ".#.", "###"], 2: ["##.", "..#", ".#.", "#..", "###"],
    3: ["##.", "..#", ".#.", "..#", "##."], 4: ["#.#", "#.#", "###", "..#", "..#"], 5: ["###", "#..", "##.", "..#", "##."],
    6: [".##", "#..", "###", "#.#", "###"], 7: ["###", "..#", ".#.", ".#.", ".#."], 8: ["###", "#.#", "###", "#.#", "###"],
    9: ["###", "#.#", "###", "..#", "##."],
    ":": [".", "#", ".", "#", "."], ".": [".", ".", ".", ".", "#"], ",": ["..", "..", "..", ".#", "#."], "%": ["#.#", "..#", ".#.", "#..", "#.#"],
    ">": ["#..", ".#.", "..#", ".#.", "#.."], "<": ["..#", ".#.", "#..", ".#.", "..#"], _: ["...", "...", "...", "...", "###"],
    "\\": ["#..", "#..", ".#.", "..#", "..#"], "/": ["..#", "..#", ".#.", "#..", "#.."], "-": ["...", "...", "###", "...", "..."],
    "+": ["...", ".#.", "###", ".#.", "..."], "!": ["#", "#", "#", ".", "#"], "?": ["##.", "..#", ".#.", "...", ".#."],
    "=": ["...", "###", "...", "###", "..."], "$": [".##", "##.", ".#.", ".##", "##."], "~": ["....", ".#.#", "#.#.", "....", "...."],
    "*": ["...", "#.#", ".#.", "#.#", "..."], "'": ["#", "#", ".", ".", "."], "(": [".#", "#.", "#.", "#.", ".#"], ")": ["#.", ".#", ".#", ".#", "#."],
    " ": ["..", "..", "..", "..", ".."],
    Б: ["###", "#..", "##.", "#.#", "##."], Г: ["###", "#..", "#..", "#..", "#.."], Д: [".##.", ".#.#", ".#.#", "####", "#..#"],
    Ж: ["#.#.#", "#.#.#", ".###.", "#.#.#", "#.#.#"], З: ["##.", "..#", ".#.", "..#", "##."], И: ["#..#", "#.##", "##.#", "#..#", "#..#"],
    Й: [".##.", "#..#", "#.##", "##.#", "#..#"], Л: [".##", "#.#", "#.#", "#.#", "#.#"], П: ["###", "#.#", "#.#", "#.#", "#.#"],
    У: ["#.#", "#.#", ".##", "..#", "##."], Ф: [".#.", "###", "#.#", "###", ".#."], Ц: ["#.#.", "#.#.", "#.#.", "####", "...#"],
    Ч: ["#.#", "#.#", ".##", "..#", "..#"], Ш: ["#.#.#", "#.#.#", "#.#.#", "#.#.#", "#####"], Щ: ["#.#.#.", "#.#.#.", "#.#.#.", "######", ".....#"],
    Ъ: ["##..", ".#..", ".##.", ".#.#", ".##."], Ы: ["#...#", "#...#", "##..#", "#.#.#", "##..#"], Ь: ["#..", "#..", "##.", "#.#", "##."],
    Э: ["##.", "..#", ".##", "..#", "##."], Ю: ["#.##.", "#.#.#", "###.#", "#.#.#", "#.##."], Я: [".##", "#.#", ".##", "#.#", "#.#"],
  };
  const SAME = { А: "A", В: "B", Е: "E", Ё: "E", К: "K", М: "M", Н: "H", О: "O", Р: "P", С: "C", Т: "T", Х: "X" };
  function glyph(ch) { ch = ch.toUpperCase(); return F[ch] || F[SAME[ch]] || F["?"]; }
  A.textW = function (s) { let w = 0; for (const ch of String(s)) w += glyph(ch)[0].length + 1; return Math.max(0, w - 1); };
  A.text = function (ctx, s, x, y, c, sh) {
    let cx = Math.round(x);
    for (const ch of String(s)) {
      const g = glyph(ch);
      for (let gy = 0; gy < 5; gy++) for (let gx = 0; gx < g[gy].length; gx++) {
        if (g[gy][gx] !== "#") continue;
        if (sh) { ctx.fillStyle = sh; ctx.fillRect(cx + gx, y + gy + 1, 1, 1); }
        ctx.fillStyle = c; ctx.fillRect(cx + gx, y + gy, 1, 1);
      }
      cx += g[0].length + 1;
    }
    return cx - x;
  };

  // ---------- палитра города ----------
  const C = (A.C = {
    grass: "#3f8f4c", grassL: "#52a85c", grassD: "#2f733c", grassH: "#7fd07f",
    path: "#d6c39b", pathL: "#e6d6b2", pathD: "#b9a37a", pathE: "#9a8660",
    plaza: "#d9cfb6", plaza2: "#cdbf9e", plazaL: "#ebe3cf", plazaD: "#ae9f7f",
    cop: "#b06a31", copL: "#d48a45", copD: "#7a431c", copH: "#f2bf78",
    board: "#1d5a46", boardL: "#257055", boardD: "#164636", gold: "#d9ae4f",
    asph: "#4b4f63", asphL: "#5c6178", asphD: "#3a3d4e",
    water: "#17406b", waterM: "#1f548a", waterL: "#3477b8", waterH: "#8fdcff",
    sand: "#c8a46a", sandD: "#a8854f", sandL: "#dcbf8a",
    lock: "#4d4b55", lockD: "#3c3a43", lockL: "#5d5b66",
    wood: "#9a6233", woodL: "#bd8148", woodD: "#6a4020",
    leaf: "#33803f", leafL: "#47a051", leafD: "#235e2d", leafH: "#7cc777",
    stone: "#9aa0ad", stoneL: "#c2c7d1", stoneD: "#6c7280",
    glass: "#8cc9f0", glassD: "#4f8fbf", glassH: "#e8f8ff", lit: "#ffd86b",
    k: "#14161c",
  });

  // ---------- тайлы земли ----------
  // kind: g трава, f цветы, p тротуар, P площадь, r дорога-медь, b плата, a асфальт, w вода, B мост, s песок, x закрыто
  A.WALK = { g: 1, f: 1, p: 1, P: 1, r: 1, b: 1, a: 1, B: 1, s: 1 };
  function grassTile(P, x, y, tx, ty, flowers) {
    P.r(x, y, T, T, C.grass);
    for (let i = 0; i < 7; i++) {
      const h = A.hash(tx, ty, i);
      const px = x + Math.floor(A.hash(tx, ty, i + 20) * T), py = y + Math.floor(A.hash(tx, ty, i + 40) * T);
      P.p(px, py, h < 0.5 ? C.grassL : C.grassD);
    }
    if (A.hash(tx, ty, 7) < 0.35) { // кустик травы
      const px = x + 2 + Math.floor(A.hash(tx, ty, 8) * 11), py = y + 3 + Math.floor(A.hash(tx, ty, 9) * 10);
      P.p(px, py, C.grassH); P.p(px - 1, py + 1, C.grassL); P.p(px + 1, py + 1, C.grassL); P.p(px, py + 2, C.grassD);
    }
    if (flowers || A.hash(tx, ty, 11) < 0.05) {
      const cols = ["#ffe066", "#ffffff", "#ff8fa3", "#b6a7ff", "#7fd7ff"];
      const n = flowers ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const fx = x + 2 + Math.floor(A.hash(tx, ty, 12 + i) * 12), fy = y + 2 + Math.floor(A.hash(tx, ty, 15 + i) * 12);
        const col = cols[Math.floor(A.hash(tx, ty, 18 + i) * cols.length)];
        P.p(fx, fy - 1, col); P.p(fx - 1, fy, col); P.p(fx + 1, fy, col); P.p(fx, fy + 1, col); P.p(fx, fy, "#ffb347");
      }
    }
    if (A.hash(tx, ty, 23) < 0.03) { // «паяльная точка» в траве: город же внутри платы
      const px = x + 4 + Math.floor(A.hash(tx, ty, 24) * 8), py = y + 4 + Math.floor(A.hash(tx, ty, 25) * 8);
      P.r(px, py, 3, 3, C.gold); P.p(px + 1, py + 1, C.copD);
    }
  }
  function pathTile(P, x, y, tx, ty) {
    P.r(x, y, T, T, C.path);
    // плитки 8×8 со сдвигом рядов
    for (let row = 0; row < 2; row++) {
      const yy = y + row * 8;
      P.r(x, yy + 7, T, 1, C.pathD);
      const off = (ty * 2 + row) % 2 ? 4 : 0;
      P.r(x + off, yy, 1, 7, C.pathD); P.r(x + off + 8, yy, 1, 7, C.pathD);
      P.r(x + off + 1, yy, 6, 1, C.pathL);
    }
    if (A.hash(tx, ty, 3) < 0.4) P.p(x + 2 + Math.floor(A.hash(tx, ty, 4) * 12), y + 2 + Math.floor(A.hash(tx, ty, 5) * 12), C.pathE);
  }
  function plazaTile(P, x, y, tx, ty) {
    const a = (tx + ty) % 2 === 0;
    P.r(x, y, T, T, a ? C.plaza : C.plaza2);
    P.r(x, y + 15, T, 1, C.plazaD); P.r(x + 15, y, 1, T, C.plazaD);
    P.r(x, y, 15, 1, C.plazaL); P.r(x, y, 1, 15, C.plazaL);
    if (a && A.hash(tx, ty, 2) < 0.25) { P.r(x + 6, y + 6, 4, 4, C.plazaD); P.r(x + 7, y + 7, 2, 2, C.plazaL); }
  }
  function roadTile(P, x, y, tx, ty, nb) {
    // медная дорожка, как на печатной плате
    P.r(x, y, T, T, C.cop);
    for (let i = 0; i < 5; i++) P.p(x + Math.floor(A.hash(tx, ty, i) * T), y + Math.floor(A.hash(tx, ty, i + 9) * T), A.hash(tx, ty, i + 3) < 0.5 ? C.copL : C.copD);
    const up = nb(0, -1) === "r", dn = nb(0, 1) === "r", lf = nb(-1, 0) === "r", rt = nb(1, 0) === "r";
    // края дорожки
    if (!up) { P.r(x, y, T, 1, C.copD); P.r(x, y + 1, T, 1, C.copH); }
    if (!dn) { P.r(x, y + 15, T, 1, C.copD); P.r(x, y + 14, T, 1, C.copL); }
    if (!lf) { P.r(x, y, 1, T, C.copD); P.r(x + 1, y, 1, T, C.copH); }
    if (!rt) { P.r(x + 15, y, 1, T, C.copD); P.r(x + 14, y, 1, T, C.copL); }
    // разметка: пунктир посередине двухполосной дороги
    const hz = lf && rt && !(up && dn), vt = up && dn && !(lf && rt);
    if (hz && up !== dn && (tx % 2 === 0)) { const yy = up ? y : y + 15; P.r(x + 3, yy, 9, 1, C.copH); }
    if (vt && lf !== rt && (ty % 2 === 0)) { const xx = lf ? x : x + 15; P.r(xx, y + 3, 1, 9, C.copH); }
    if (A.hash(tx, ty, 31) < 0.06) { // переходное отверстие (via)
      P.r(x + 5, y + 5, 6, 6, C.copH); P.r(x + 6, y + 6, 4, 4, C.copD); P.r(x + 7, y + 7, 2, 2, "#2a1408");
    }
  }
  function boardTile(P, x, y, tx, ty) {
    P.r(x, y, T, T, C.board);
    // тонкие дорожки платы
    if (tx % 3 === 0) P.r(x + 7, y, 1, T, C.boardL);
    if (ty % 4 === 1) P.r(x, y + 9, T, 1, C.boardL);
    if (A.hash(tx, ty, 1) < 0.18) { P.r(x + 3, y + 3, 3, 3, C.gold); P.p(x + 4, y + 4, C.boardD); }
    if (A.hash(tx, ty, 2) < 0.12) { P.r(x + 10, y + 11, 2, 2, C.gold); }
    for (let i = 0; i < 3; i++) P.p(x + Math.floor(A.hash(tx, ty, i + 5) * T), y + Math.floor(A.hash(tx, ty, i + 8) * T), C.boardD);
  }
  function asphTile(P, x, y, tx, ty, nb) {
    P.r(x, y, T, T, C.asph);
    for (let i = 0; i < 6; i++) P.p(x + Math.floor(A.hash(tx, ty, i) * T), y + Math.floor(A.hash(tx, ty, i + 9) * T), A.hash(tx, ty, i + 3) < 0.5 ? C.asphL : C.asphD);
    if (nb(0, -1) !== "a") P.r(x, y, T, 1, C.asphD);
    if (nb(0, 1) !== "a") P.r(x, y + 15, T, 1, C.asphD);
  }
  function waterTile(P, x, y, tx, ty, nb) {
    P.r(x, y, T, T, C.water);
    for (let i = 0; i < 2; i++) {
      const wy = y + 3 + i * 7 + Math.floor(A.hash(tx, ty, i) * 3), wx = x + Math.floor(A.hash(tx, ty, i + 4) * 10);
      P.r(wx, wy, 5, 1, C.waterM);
    }
    // берег: светлая пена у суши
    const land = (k) => k !== "w" && k !== "B" && k !== undefined;
    if (land(nb(0, -1))) { P.r(x, y, T, 2, C.waterL); P.r(x, y, T, 1, C.waterH); }
    if (land(nb(0, 1))) { P.r(x, y + 14, T, 2, C.waterM); }
    if (land(nb(-1, 0))) P.r(x, y, 1, T, C.waterL);
    if (land(nb(1, 0))) P.r(x + 15, y, 1, T, C.waterL);
  }
  function bridgeTile(P, x, y, tx, ty, nb) {
    const vert = nb(0, -1) === "B" || nb(0, 1) === "B" || nb(-1, 0) === "w" || nb(1, 0) === "w";
    P.r(x, y, T, T, C.water);
    if (vert) {
      P.r(x + 1, y, 14, T, C.wood);
      for (let i = 0; i < 4; i++) { P.r(x + 1, y + i * 4 + 3, 14, 1, C.woodD); P.r(x + 1, y + i * 4, 14, 1, C.woodL); }
      if (nb(-1, 0) !== "B") { P.r(x, y, 2, T, C.woodD); }
      if (nb(1, 0) !== "B") { P.r(x + 14, y, 2, T, C.woodD); }
    } else {
      P.r(x, y + 1, T, 14, C.wood);
      for (let i = 0; i < 4; i++) { P.r(x + i * 4 + 3, y + 1, 1, 14, C.woodD); P.r(x + i * 4, y + 1, 1, 14, C.woodL); }
      if (nb(0, -1) !== "B") P.r(x, y, T, 2, C.woodD);
      if (nb(0, 1) !== "B") P.r(x, y + 14, T, 2, C.woodD);
    }
  }
  function sandTile(P, x, y, tx, ty) {
    P.r(x, y, T, T, C.sand);
    for (let i = 0; i < 8; i++) P.p(x + Math.floor(A.hash(tx, ty, i) * T), y + Math.floor(A.hash(tx, ty, i + 9) * T), A.hash(tx, ty, i + 3) < 0.5 ? C.sandD : C.sandL);
  }
  function lockTile(P, x, y, tx, ty) {
    P.r(x, y, T, T, C.lock);
    for (let i = 0; i < 6; i++) P.p(x + Math.floor(A.hash(tx, ty, i) * T), y + Math.floor(A.hash(tx, ty, i + 9) * T), A.hash(tx, ty, i + 3) < 0.5 ? C.lockD : C.lockL);
    if (A.hash(tx, ty, 21) < 0.08) { P.r(x + 4, y + 9, 6, 2, C.lockD); }
  }
  A.paintTile = function (P, kind, tx, ty, nb) {
    const x = tx * T, y = ty * T;
    switch (kind) {
      case "g": grassTile(P, x, y, tx, ty, false); break;
      case "f": grassTile(P, x, y, tx, ty, true); break;
      case "p": pathTile(P, x, y, tx, ty); break;
      case "P": plazaTile(P, x, y, tx, ty); break;
      case "r": roadTile(P, x, y, tx, ty, nb); break;
      case "b": boardTile(P, x, y, tx, ty); break;
      case "a": asphTile(P, x, y, tx, ty, nb); break;
      case "w": waterTile(P, x, y, tx, ty, nb); break;
      case "B": bridgeTile(P, x, y, tx, ty, nb); break;
      case "s": sandTile(P, x, y, tx, ty); break;
      default: lockTile(P, x, y, tx, ty);
    }
    // мягкий переход: трава нависает над тротуаром и дорогой
    if (kind === "p" || kind === "P" || kind === "r" || kind === "a") {
      const gr = (k) => k === "g" || k === "f";
      if (gr(nb(0, -1))) for (let i = 0; i < T; i += 2) if (A.hash(tx, ty, 50 + i) < 0.6) P.p(x + i, y, C.grassD);
      if (gr(nb(-1, 0))) for (let i = 0; i < T; i += 3) if (A.hash(tx, ty, 70 + i) < 0.5) P.p(x, y + i, C.grassD);
      if (gr(nb(1, 0))) for (let i = 1; i < T; i += 3) if (A.hash(tx, ty, 90 + i) < 0.5) P.p(x + 15, y + i, C.grassD);
    }
  };

  // ---------- предметы ----------
  // Каждый предмет: { c: холст, ax, ay: точка «ног» в холсте, solid: [x, y, w, h] от точки ног, light: [x, y, r] }
  const PROPS = {};
  function mk(w, h, ax, ay, draw, extra) {
    const c = A.cnv(w, h);
    draw(A.painter(c.getContext("2d")), w, h);
    return Object.assign({ c, ax, ay }, extra || {});
  }
  function tree(seed, kind) {
    const R = A.rng(seed);
    const pal = kind === "led" ? [C.leafD, C.leaf, C.leafL, C.leafH] : kind === "blue" ? ["#1f4f63", "#2b6f86", "#3c93a8", "#7fd3e0"] : kind === "pink" ? ["#8a3d63", "#b2557f", "#d97aa2", "#ffc2dc"] : [C.leafD, C.leaf, C.leafL, C.leafH];
    return mk(34, 44, 17, 41, (P) => {
      P.ell(17, 41, 10, 3, "rgba(0,0,0,0.22)");
      P.r(14, 28, 6, 13, C.woodD); P.r(15, 28, 3, 13, C.wood); P.p(15, 33, C.woodL); P.p(18, 36, C.woodD);
      // крона из трёх шаров
      const blobs = [[17, 16, 14, 13], [10, 21, 8, 7], [24, 21, 8, 7], [17, 9, 9, 8]];
      blobs.forEach(([x, y, rx, ry]) => P.ell(x, y + 1, rx + 1, ry + 1, "#16361d"));
      blobs.forEach(([x, y, rx, ry]) => P.ell(x, y, rx, ry, pal[0]));
      blobs.forEach(([x, y, rx, ry]) => P.ell(x - 1, y - 2, rx - 2, ry - 2, pal[1]));
      P.ell(13, 9, 5, 4, pal[2]); P.ell(22, 14, 4, 3, pal[2]); P.ell(9, 18, 3, 2, pal[2]);
      for (let i = 0; i < 9; i++) P.p(5 + Math.floor(R() * 24), 4 + Math.floor(R() * 22), pal[3]);
      if (kind === "led") { // «диодное дерево»: на ветках огоньки-светодиоды
        const leds = ["#ff6b6b", "#ffe066", "#6cc7ff", "#ff8fe0"];
        for (let i = 0; i < 6; i++) { const x = 6 + Math.floor(R() * 22), y = 6 + Math.floor(R() * 20); P.r(x, y, 2, 2, leds[i % 4]); P.p(x, y, "#ffffff"); }
      }
    }, { solid: [-3, -3, 6, 3], canopy: true });
  }
  function pine(seed) {
    return mk(26, 44, 13, 41, (P) => {
      P.ell(13, 41, 8, 3, "rgba(0,0,0,0.22)");
      P.r(11, 33, 4, 8, C.woodD); P.r(12, 33, 2, 8, C.wood);
      const tiers = [[34, 12], [26, 10], [18, 8], [11, 5]];
      tiers.forEach(([y, w], i) => {
        for (let k = 0; k < 10; k++) {
          const ww = Math.round(w * (k / 9));
          P.r(13 - ww, y - 10 + k, ww * 2 + 1, 1, k === 9 ? "#16361d" : i % 2 ? C.leaf : C.leafD);
          if (k > 1 && k < 9) P.p(13 - ww + 1, y - 10 + k, C.leafL);
        }
      });
      P.p(13, 1, "#ffe066"); P.p(12, 2, "#ffe066"); P.p(14, 2, "#ffe066");
    }, { solid: [-3, -3, 6, 3] });
  }
  function bush(seed, berry) {
    return mk(22, 16, 11, 15, (P) => {
      P.ell(11, 14, 9, 2, "rgba(0,0,0,0.2)");
      P.ell(11, 9, 10, 6, "#16361d"); P.ell(11, 8, 9, 5, C.leafD); P.ell(9, 7, 6, 4, C.leaf); P.ell(14, 8, 4, 3, C.leaf); P.ell(8, 5, 3, 2, C.leafL);
      if (berry) [[6, 8], [12, 6], [15, 10], [10, 11]].forEach(([x, y]) => { P.r(x, y, 2, 2, "#ff6b6b"); P.p(x, y, "#ffd0d0"); });
    }, { solid: [-8, -5, 16, 5] });
  }
  PROPS.rock = () => mk(16, 12, 8, 11, (P) => {
    P.ell(8, 10, 7, 2, "rgba(0,0,0,0.2)"); P.ell(8, 7, 7, 4, C.stoneD); P.ell(7, 6, 6, 3, C.stone); P.ell(6, 5, 3, 1, C.stoneL);
  }, { solid: [-6, -4, 12, 4] });
  PROPS.lamp = () => mk(12, 40, 6, 39, (P) => {
    P.ell(6, 38, 5, 2, "rgba(0,0,0,0.25)");
    P.r(3, 34, 6, 5, "#2b2f3a"); P.r(4, 34, 4, 1, "#4a5060");
    P.r(5, 8, 2, 27, "#2b2f3a"); P.r(5, 8, 1, 27, "#4a5060");
    P.r(1, 2, 10, 7, "#2b2f3a"); P.r(2, 3, 8, 5, "#fff1b0"); P.r(2, 3, 8, 1, "#ffffff"); P.r(3, 0, 6, 2, "#2b2f3a");
  }, { solid: [-3, -3, 6, 3], light: [0, -34, 46] });
  PROPS.bench = () => mk(26, 16, 13, 15, (P) => {
    P.ell(13, 14, 11, 2, "rgba(0,0,0,0.2)");
    P.r(2, 9, 2, 6, "#2b2f3a"); P.r(22, 9, 2, 6, "#2b2f3a");
    P.r(1, 1, 24, 3, C.woodD); P.r(1, 1, 24, 2, C.wood); P.r(1, 6, 24, 4, C.woodD); P.r(1, 6, 24, 2, C.woodL);
    P.r(3, 4, 2, 2, "#2b2f3a"); P.r(21, 4, 2, 2, "#2b2f3a");
  }, { solid: [-12, -5, 24, 5] });
  PROPS.sign = () => mk(22, 26, 11, 25, (P) => {
    P.ell(11, 24, 6, 2, "rgba(0,0,0,0.2)");
    P.r(10, 10, 3, 15, C.woodD); P.r(10, 10, 1, 15, C.wood);
    P.r(1, 1, 20, 11, C.woodD); P.r(2, 2, 18, 9, C.woodL); P.r(2, 2, 18, 1, "#e0b070");
    P.r(4, 5, 14, 1, C.woodD); P.r(4, 8, 10, 1, C.woodD);
  }, { solid: [-3, -3, 6, 3] });
  PROPS.mailbox = (col) => mk(12, 20, 6, 19, (P) => {
    P.ell(6, 18, 4, 2, "rgba(0,0,0,0.2)");
    P.r(5, 9, 2, 10, "#2b2f3a");
    P.r(1, 2, 10, 8, A.shade(col, 0.55)); P.r(2, 1, 8, 8, col); P.r(2, 1, 8, 2, A.shade(col, 1.3)); P.r(3, 5, 6, 1, A.shade(col, 0.6));
    P.r(10, 2, 1, 4, "#ff6b6b");
  }, { solid: [-3, -3, 6, 3] });
  PROPS.bin = () => mk(14, 18, 7, 17, (P) => { // Корзина: в ней лежат удалённые файлы
    P.ell(7, 16, 6, 2, "rgba(0,0,0,0.22)");
    P.r(2, 4, 10, 13, "#5b6274"); P.r(3, 5, 8, 11, "#7c8498"); P.r(3, 5, 2, 11, "#9aa2b6");
    P.r(1, 2, 12, 3, "#3c4252"); P.r(5, 0, 4, 2, "#3c4252");
    P.r(5, 8, 4, 1, "#5cf29a"); P.r(4, 9, 1, 2, "#5cf29a"); P.r(9, 9, 1, 2, "#5cf29a"); P.r(5, 12, 4, 1, "#5cf29a");
  }, { solid: [-5, -4, 10, 4] });
  PROPS.cone = () => mk(10, 12, 5, 11, (P) => {
    P.r(1, 9, 8, 2, "#d9581c"); P.r(3, 2, 4, 7, "#ff7a2f"); P.r(4, 0, 2, 2, "#ff7a2f"); P.r(3, 4, 4, 2, "#ffffff");
  }, { solid: [-3, -2, 6, 2] });
  PROPS.barrier = () => mk(32, 16, 16, 15, (P) => {
    P.r(3, 6, 2, 9, "#2b2f3a"); P.r(27, 6, 2, 9, "#2b2f3a");
    P.r(0, 2, 32, 6, "#ffffff");
    for (let i = 0; i < 32; i += 8) P.r(i, 2, 4, 6, "#e04848");
    P.r(0, 8, 32, 1, "#7a1f1f"); P.r(1, 0, 3, 2, "#ffb020"); P.r(28, 0, 3, 2, "#ffb020");
  }, { solid: [-16, -5, 32, 5] });
  PROPS.capacitor = (col) => mk(14, 24, 7, 23, (P) => { // конденсатор-столбик
    col = col || "#2f5fb0";
    P.ell(7, 22, 6, 2, "rgba(0,0,0,0.25)");
    P.r(1, 6, 12, 16, A.shade(col, 0.6)); P.r(2, 6, 10, 16, col); P.r(3, 6, 2, 16, A.shade(col, 1.4));
    P.r(9, 7, 2, 14, "#d8dde8"); P.r(9, 9, 2, 1, A.shade(col, 0.6)); P.r(9, 13, 2, 1, A.shade(col, 0.6));
    P.ell(7, 5, 6, 3, "#b9bfcc"); P.ell(7, 5, 5, 2, "#d8dde8"); P.r(6, 3, 2, 5, "#8a91a1"); P.r(4, 4, 6, 2, "#8a91a1");
  }, { solid: [-5, -4, 10, 4] });
  PROPS.chip = () => mk(30, 18, 15, 17, (P) => { // микросхема с ножками
    P.ell(15, 16, 13, 2, "rgba(0,0,0,0.25)");
    for (let i = 0; i < 6; i++) { P.r(4 + i * 4, 12, 2, 4, "#c9ced8"); P.r(4 + i * 4, 0, 2, 3, "#c9ced8"); }
    P.r(1, 2, 28, 11, "#1b1d24"); P.r(2, 3, 26, 9, "#2a2d37"); P.r(2, 3, 26, 1, "#3c404d");
    P.ell(5, 6, 1, 1, "#4a4f5f"); A.text(P.ctx, "IC", 18, 5, "#8a91a1");
  }, { solid: [-14, -6, 28, 6] });
  PROPS.rack = () => mk(18, 34, 9, 33, (P) => { // серверная стойка
    P.ell(9, 32, 8, 2, "rgba(0,0,0,0.28)");
    P.r(1, 1, 16, 31, "#1b1d24"); P.r(2, 2, 14, 29, "#2a2d37");
    for (let i = 0; i < 6; i++) { P.r(3, 4 + i * 4, 12, 3, "#363a47"); P.r(3, 4 + i * 4, 12, 1, "#444959"); }
  }, { solid: [-8, -5, 16, 5], anim: "rack" });
  PROPS.kiosk = () => mk(22, 36, 11, 35, (P) => { // терминал-киоск
    P.ell(11, 34, 10, 2, "rgba(0,0,0,0.28)");
    P.r(7, 22, 8, 12, "#2b2f3a"); P.r(8, 22, 2, 12, "#3c4252");
    P.r(1, 1, 20, 22, "#2b2f3a"); P.r(2, 2, 18, 18, "#0b120e"); P.r(2, 2, 18, 1, "#3c4252");
    P.r(0, 20, 22, 4, "#3c4252"); P.r(1, 21, 20, 1, "#596075");
  }, { solid: [-9, -5, 18, 5], anim: "kiosk", light: [0, -24, 30] });
  PROPS.arcade = () => mk(22, 38, 11, 37, (P) => { // игровой автомат
    P.ell(11, 36, 10, 2, "rgba(0,0,0,0.28)");
    P.r(1, 0, 20, 37, "#5b2bb0"); P.r(2, 1, 18, 35, "#7a3fe0"); P.r(2, 1, 3, 35, "#9a6af0");
    P.r(2, 1, 18, 6, "#ff3df0"); P.r(3, 2, 16, 4, "#ffe066");
    A.text(P.ctx, "BIT", 6, 2, "#b02090");
    P.r(3, 9, 16, 12, "#0b0f1a");
    P.r(2, 23, 18, 5, "#3a2080"); P.r(6, 24, 2, 3, "#2b2f3a"); P.r(5, 23, 4, 2, "#ff6b6b"); P.r(12, 25, 2, 2, "#5cf29a"); P.r(15, 25, 2, 2, "#6cc7ff");
  }, { solid: [-9, -5, 18, 5], anim: "arcade", light: [0, -22, 30] });
  PROPS.billboard = () => mk(56, 46, 28, 45, (P) => {
    P.ell(28, 44, 22, 2, "rgba(0,0,0,0.25)");
    P.r(10, 30, 3, 15, "#2b2f3a"); P.r(43, 30, 3, 15, "#2b2f3a");
    P.r(0, 0, 56, 32, "#2b2f3a"); P.r(2, 2, 52, 28, "#0b0f1a");
  }, { solid: [-18, -4, 36, 4], anim: "billboard", light: [0, -30, 40] });
  PROPS.flowerbed = () => mk(32, 14, 16, 13, (P) => {
    P.r(0, 4, 32, 9, C.woodD); P.r(1, 5, 30, 7, "#5a3a22");
    const cols = ["#ff6b6b", "#ffe066", "#ff8fe0", "#ffffff", "#6cc7ff"];
    for (let i = 0; i < 9; i++) { const x = 3 + i * 3, y = 3 + (i % 2) * 2; P.p(x, y + 3, C.leafL); P.r(x - 1, y, 3, 3, cols[i % 5]); P.p(x, y + 1, "#ffb347"); }
  }, { solid: [-16, -6, 32, 6] });
  PROPS.fence = () => mk(16, 14, 8, 13, (P) => {
    P.r(0, 4, 16, 2, C.woodD); P.r(0, 9, 16, 2, C.woodD);
    P.r(1, 1, 3, 12, C.wood); P.r(9, 1, 3, 12, C.wood); P.r(1, 1, 1, 12, C.woodL); P.r(9, 1, 1, 12, C.woodL);
  }, { solid: [-8, -4, 16, 4] });
  PROPS.post = () => mk(8, 20, 4, 19, (P) => { // столбик ограждения с лентой
    P.r(2, 2, 4, 17, "#e04848"); P.r(2, 6, 4, 3, "#ffffff"); P.r(2, 13, 4, 3, "#ffffff"); P.r(1, 0, 6, 3, "#ffb020");
  }, { solid: [-3, -3, 6, 3] });
  PROPS.antenna = () => mk(20, 60, 10, 59, (P) => {
    P.ell(10, 58, 8, 2, "rgba(0,0,0,0.25)");
    P.line(10, 2, 3, 58, "#6c7280"); P.line(10, 2, 17, 58, "#6c7280");
    for (let y = 10; y < 58; y += 8) { const w = Math.round((y / 58) * 7); P.r(10 - w, y, w * 2 + 1, 1, "#8a91a1"); }
    P.r(9, 0, 3, 3, "#ff6b6b");
  }, { solid: [-6, -4, 12, 4], anim: "antenna" });
  PROPS.crate = () => mk(18, 18, 9, 17, (P) => {
    P.ell(9, 16, 8, 2, "rgba(0,0,0,0.25)");
    P.r(1, 2, 16, 14, C.woodD); P.r(2, 3, 14, 12, C.wood); P.line(2, 3, 15, 14, C.woodD); P.r(2, 3, 14, 1, C.woodL);
  }, { solid: [-8, -5, 16, 5] });

  PROPS.fountain = () => mk(56, 42, 28, 40, (P) => { // фонтан данных
    P.ell(28, 34, 27, 7, "rgba(0,0,0,0.22)");
    P.ell(28, 31, 26, 9, C.stoneD); P.ell(28, 29, 25, 8, C.stone); P.ell(28, 29, 22, 6, C.stoneL);
    P.ell(28, 29, 20, 5, C.waterM); P.ell(28, 30, 18, 3, C.water);
    P.r(25, 10, 6, 20, C.stoneD); P.r(26, 10, 4, 20, C.stone); P.r(26, 10, 1, 20, C.stoneL);
    P.ell(28, 11, 7, 3, C.stoneD); P.ell(28, 10, 6, 2, C.stone);
    P.r(10, 31, 36, 1, C.stoneD);
  }, { solid: [-24, -12, 48, 12], anim: "fountain", light: [0, -20, 30] });

  PROPS.xmasTree = () => mk(48, 70, 24, 67, (P) => { // новогодняя ёлка с подарками
    P.ell(24, 66, 20, 3, "rgba(0,0,0,0.25)");
    P.r(21, 54, 6, 10, C.woodD); P.r(22, 54, 3, 10, C.wood);
    const tiers = [[56, 20], [44, 16], [32, 12], [21, 8]];
    tiers.forEach(([y, w], i) => {
      for (let k = 0; k < 14; k++) {
        const ww = Math.round(w * ((k + 2) / 15));
        P.r(24 - ww, y - 13 + k, ww * 2 + 1, 1, k === 13 ? "#123a1c" : i % 2 ? "#2f7a3d" : "#256b33");
        P.p(24 - ww, y - 13 + k, "#1a4d25"); P.p(24 + ww, y - 13 + k, "#1a4d25");
        if (k > 2 && k < 12 && k % 3 === 0) P.p(24 - ww + 2, y - 13 + k, "#4aa35a");
      }
      for (let x = -w; x <= w; x += 3) P.p(24 + x, y, "#e8f4ff"); // снег на ветках
    });
    // гирлянда (огоньки рисуются анимацией) и игрушки
    [[18, 30, "#ff6b6b"], [30, 38, "#6cc7ff"], [14, 48, "#ffe066"], [33, 50, "#ff8fe0"], [24, 23, "#5cf29a"], [20, 42, "#c58bff"]].forEach(([x, y, c]) => { P.r(x, y, 3, 3, c); P.p(x, y, "#ffffff"); });
    // звезда
    P.r(23, 1, 3, 7, "#ffd23f"); P.r(21, 3, 7, 3, "#ffd23f"); P.p(24, 0, "#ffe58f"); P.p(24, 3, "#ffffff");
    // подарки
    const box = (x, y, w, h, c, r) => { P.r(x, y, w, h, A.shade(c, 0.7)); P.r(x, y, w - 1, h - 1, c); P.r(x + Math.floor(w / 2) - 1, y, 2, h, r); P.r(x, y + 2, w, 2, r); P.r(x + Math.floor(w / 2) - 3, y - 2, 2, 2, r); P.r(x + Math.floor(w / 2) + 1, y - 2, 2, 2, r); };
    box(3, 56, 12, 10, "#e04848", "#ffe066"); box(33, 58, 11, 8, "#2f86d6", "#ffffff"); box(16, 61, 9, 6, "#5cc27a", "#ff6b6b");
  }, { solid: [-14, -8, 28, 8], anim: "xmas", light: [0, -36, 56] });

  A.mk = mk; A.PROPS = PROPS; // луна-парк добавляет свои предметы (park-art.js)
  A.prop = function (kind, arg) {
    const key = kind + ":" + (arg || "");
    if (A._pc && A._pc[key]) return A._pc[key];
    A._pc = A._pc || {};
    let o;
    if (kind === "tree") o = tree(arg || 1, "green");
    else if (kind === "treeLed") o = tree(arg || 2, "led");
    else if (kind === "treeBlue") o = tree(arg || 3, "blue");
    else if (kind === "treePink") o = tree(arg || 4, "pink");
    else if (kind === "pine") o = pine(arg || 1);
    else if (kind === "bush") o = bush(arg || 1, false);
    else if (kind === "bushBerry") o = bush(arg || 1, true);
    else if (PROPS[kind]) o = PROPS[kind](arg);
    else o = PROPS.rock();
    return (A._pc[key] = o);
  };

  // ---------- спрайты героев ----------
  const SPR = {};
  function spriteRows(S) { return S.rows.map((r) => (S.mirror ? r + r.split("").reverse().join("") : r)); }
  function spritePal(S) { return Object.assign({}, (window.Pixel && window.Pixel.PALETTE) || {}, window.HD_PALETTE || {}, { k: "#14161c", W: "#ffffff" }, S.palette || {}); }
  A.spriteInfo = function (name) {
    const S = window.HD_SPRITES && window.HD_SPRITES[name];
    if (!S) return null;
    const rows = spriteRows(S);
    return { rows, pal: spritePal(S), w: Math.max(...rows.map((r) => r.length)), h: rows.length };
  };
  // сколько пустых строк сверху у спрайта: шапка и корона садятся прямо на голову
  const TOPS = {};
  A.spriteTop = function (name) {
    if (TOPS[name] !== undefined) return TOPS[name];
    const I = A.spriteInfo(name);
    let t = 0;
    if (I) while (t < I.h - 1 && !/[^.]/.test(I.rows[t].replace(/[^.]/g, (ch) => (I.pal[ch] ? ch : ".")))) t++;
    return (TOPS[name] = t);
  };
  A.sprite = function (name, mode) {
    const key = name + ":" + (mode || "");
    if (SPR[key] !== undefined) return SPR[key];
    const I = A.spriteInfo(name);
    if (!I) return (SPR[key] = null);
    const c = A.cnv(I.w, I.h), ctx = c.getContext("2d");
    const GOLD = ["#4a2c08", "#7a4c12", "#a8741f", "#cf9a2e", "#ecc458", "#ffe58f", "#fff7cf"];
    I.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === "." || !I.pal[ch]) continue;
        let col = I.pal[ch];
        if (mode === "gold") col = ch === "k" ? "#3a2206" : GOLD[Math.min(GOLD.length - 1, 1 + Math.floor(A.lum(col) * (GOLD.length - 1)))];
        else if (mode === "ghost") col = A.mix(col, "#b9c4ff", 0.35);
        else if (mode === "white") col = "#ffffff";
        ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1);
      }
    });
    if (mode === "flip" || mode === "goldflip") { /* не используется */ }
    return (SPR[key] = c);
  };
  A.spriteSVG = function (name) {
    const I = A.spriteInfo(name);
    if (!I) return "";
    let r = "";
    I.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === "." || !I.pal[ch]) continue;
        let run = 1;
        while (row[x + run] === ch) run++;
        r += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${I.pal[ch]}"/>`;
        x += run - 1;
      }
    });
    return `<svg viewBox="0 0 ${I.w} ${I.h}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
  };

  // Иконка файла «котик.jpg» для Маскировщика (он притворяется файлом)
  A.fileIcon = function () {
    if (A._file) return A._file;
    const o = mk(24, 30, 12, 29, (P) => {
      P.ell(12, 28, 9, 2, "rgba(0,0,0,0.22)");
      P.r(3, 1, 15, 25, "#c9ced8"); P.r(4, 2, 13, 23, "#ffffff"); P.r(14, 1, 4, 4, "#c9ced8"); P.r(14, 2, 3, 3, "#e3e6ee");
      P.r(5, 7, 11, 9, "#6cc7ff"); P.r(5, 12, 11, 4, "#5cc27a");
      P.r(7, 9, 5, 4, "#f2a65a"); P.p(7, 8, "#f2a65a"); P.p(11, 8, "#f2a65a"); P.p(8, 10, "#14161c"); P.p(10, 10, "#14161c");
      A.text(P.ctx, "JPG", 6, 18, "#2f86d6");
    });
    return (A._file = o);
  };
})();
