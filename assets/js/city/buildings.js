// Город Памятьвиль: здания. Каждое рисуется кодом один раз в свой холст.
// Здание: { c, w, h, win: [[x,y,w,h]] окна для ночного света, door: { x } середина двери,
//           anim(ctx, t, ox, oy, night): живые детали поверх (вентиляторы, вывески), glow: [[x, y, r, цвет]] }
(function () {
  "use strict";
  const A = window.CityArt;
  const C = A.C;
  const B = (A.B = {});

  function make(w, h, draw, extra) {
    const c = A.cnv(w, h), P = A.painter(c.getContext("2d")), win = [];
    const out = Object.assign({ c, w, h, win, door: { x: w / 2 }, glow: [] }, extra || {});
    draw(P, win, out);
    return out;
  }
  // стена с объёмом: светлый левый край, тень справа, цоколь снизу, тень от крыши сверху
  function wall(P, x, y, w, h, col, opt) {
    opt = opt || {};
    P.r(x, y, w, h, col);
    P.r(x, y, 2, h, A.shade(col, 1.18));
    P.r(x + w - 3, y, 3, h, A.shade(col, 0.78));
    P.r(x, y, w, 3, A.shade(col, 0.7));
    P.r(x, y + h - 4, w, 4, opt.base || A.shade(col, 0.62));
    P.r(x, y + h - 4, w, 1, A.shade(opt.base || A.shade(col, 0.62), 1.25));
    if (opt.brick) for (let yy = y + 6; yy < y + h - 5; yy += 5) {
      P.r(x + 2, yy, w - 5, 1, A.shade(col, 0.86));
      for (let xx = x + 3 + ((yy / 5) % 2 ? 0 : 5); xx < x + w - 4; xx += 10) P.r(xx, yy - 4, 1, 4, A.shade(col, 0.86));
    }
  }
  // скатная крыша, вид спереди сверху: ряды черепицы, конёк сверху светлее
  function roof(P, x, y, w, h, col, opt) {
    opt = opt || {};
    const dark = A.shade(col, 0.72), light = A.shade(col, 1.2), edge = A.shade(col, 0.5);
    P.r(x, y, w, h, col);
    for (let yy = y + 3; yy < y + h - 2; yy += 4) {
      P.r(x, yy, w, 1, dark);
      const off = ((yy - y) / 4) % 2 ? 3 : 0;
      for (let xx = x + off; xx < x + w; xx += 6) P.r(xx, yy - 3, 1, 3, A.shade(col, 0.86));
    }
    P.r(x, y, w, 2, light); P.r(x, y, w, 1, A.shade(col, 1.35));
    P.r(x, y + h - 2, w, 2, edge);
    P.r(x, y, 1, h, edge); P.r(x + w - 1, y, 1, h, edge);
    if (opt.vent) { P.r(x + w - 18, y - 6, 8, 8, "#6c7280"); P.r(x + w - 18, y - 6, 8, 2, "#9aa0ad"); }
  }
  function flatRoof(P, x, y, w, h, col) {
    P.r(x, y, w, h, A.shade(col, 0.6));
    P.r(x + 2, y + 2, w - 4, h - 4, col);
    P.r(x + 2, y + 2, w - 4, 1, A.shade(col, 1.25));
    P.r(x, y + h - 2, w, 2, A.shade(col, 0.45));
  }
  function windowAt(P, win, x, y, w, h, frame, opt) {
    opt = opt || {};
    P.r(x - 1, y - 1, w + 2, h + 2, frame || "#3a2a1a");
    P.r(x, y, w, h, opt.glass || C.glass);
    P.r(x, y + Math.floor(h / 2), w, Math.ceil(h / 2), opt.glassD || C.glassD);
    P.p(x + 1, y + 1, C.glassH); P.p(x + 2, y + 1, C.glassH); P.p(x + 1, y + 2, C.glassH);
    if (w >= 8 && !opt.noCross) { P.r(x + Math.floor(w / 2), y, 1, h, frame || "#3a2a1a"); }
    if (!opt.noSill) P.r(x - 2, y + h + 1, w + 4, 1, A.shade(frame || "#3a2a1a", 1.8));
    win.push([x, y, w, h]);
  }
  function door(P, x, y, w, h, col, opt) {
    opt = opt || {};
    P.r(x - 2, y - 2, w + 4, h + 2, opt.frame || A.shade(col, 0.55));
    P.r(x, y, w, h, col);
    P.r(x, y, 2, h, A.shade(col, 1.25));
    P.r(x + 2, y + 3, w - 4, Math.floor(h / 2) - 4, A.shade(col, 0.85));
    P.r(x + w - 4, y + Math.floor(h / 2), 2, 2, "#ffd86b");
    if (opt.glass) { P.r(x + 2, y + 2, w - 4, h - 4, C.glassD); P.r(x + 3, y + 3, 2, 4, C.glassH); P.r(x + Math.floor(w / 2), y, 1, h, A.shade(col, 0.6)); }
  }
  function signBoard(P, cx, y, text, bg, fg, pad) {
    pad = pad == null ? 3 : pad;
    const tw = A.textW(text), w = tw + pad * 2, x = Math.round(cx - w / 2);
    P.r(x - 1, y - 1, w + 2, 9, A.shade(bg, 0.5));
    P.r(x, y, w, 7, bg);
    P.r(x, y, w, 1, A.shade(bg, 1.3));
    A.text(P.ctx, text, x + pad, y + 1, fg, A.shade(bg, 0.55));
    return [x, y, w, 7];
  }
  B.signBoard = signBoard;

  // ---------- 1. Музей комплектующих ----------
  B.museum = () => make(160, 124, (P, win, o) => {
    const st = "#e4ddcc", stD = "#b9b09b";
    // фронтон
    for (let i = 0; i < 28; i++) { const ww = Math.round(74 * (i / 27)); P.r(80 - ww, 8 + i, ww * 2, 1, i < 2 ? "#fff8e8" : st); P.p(80 - ww, 8 + i, stD); P.p(80 + ww - 1, 8 + i, stD); }
    // шестерёнка во фронтоне
    P.ell(80, 26, 7, 7, "#a8916a"); P.ell(80, 26, 5, 5, st); P.ell(80, 26, 2, 2, "#a8916a");
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; P.r(80 + Math.round(Math.cos(a) * 8) - 1, 26 + Math.round(Math.sin(a) * 8) - 1, 3, 3, "#a8916a"); }
    P.r(4, 36, 152, 5, stD); P.r(4, 36, 152, 1, "#fff8e8");
    P.r(8, 41, 144, 12, st); signBoard(P, 80, 43, "МУЗЕЙ", "#7a5a2a", "#ffe9b0");
    P.r(8, 53, 144, 2, stD);
    // зал за колоннами
    P.r(12, 55, 136, 46, "#6e6352");
    windowAt(P, win, 26, 62, 14, 22, "#4a3f30"); windowAt(P, win, 120, 62, 14, 22, "#4a3f30");
    door(P, 70, 70, 20, 31, "#5a3a1e", { frame: "#3a2410" });
    // колонны
    [14, 40, 56, 94, 110, 136].forEach((x) => {
      P.r(x, 55, 10, 47, st); P.r(x, 55, 2, 47, "#fff8e8"); P.r(x + 7, 55, 3, 47, stD);
      for (let k = 3; k < 9; k += 2) P.r(x + k, 58, 1, 42, A.shade(st, 0.9));
      P.r(x - 2, 55, 14, 3, stD); P.r(x - 2, 99, 14, 3, stD);
    });
    // ступени
    P.r(4, 102, 152, 7, "#cfc6b2"); P.r(4, 102, 152, 1, "#f2ead8");
    P.r(0, 109, 160, 8, "#bdb39d"); P.r(0, 109, 160, 1, "#e2d9c4");
    P.r(0, 117, 160, 7, "#a99f88"); P.r(0, 117, 160, 1, "#cfc6b2");
    // флажки
    [[10, 22], [150, 22]].forEach(([x, y]) => { P.r(x, y - 14, 1, 16, "#6c7280"); P.r(x + 1, y - 14, 7, 5, "#ff6b6b"); P.r(x + 1, y - 12, 7, 1, "#ffffff"); });
    o.door = { x: 80 };
  });

  // ---------- 2. Дом семьи Байт ----------
  B.byteHouse = () => make(152, 114, (P, win, o) => {
    const wallC = "#f2d6a2", roofC = "#c8662b";
    // кошачьи уши на крыше
    [[30, 1], [122, -1]].forEach(([cx, dir]) => {
      for (let i = 0; i < 18; i++) { const ww = Math.round(13 * (i / 17)); P.r(cx - ww, 2 + i, ww * 2 + 1, 1, i === 0 ? "#8a3f16" : "#e07a35"); }
      for (let i = 5; i < 18; i++) { const ww = Math.round(7 * ((i - 5) / 12)); P.r(cx - ww, 4 + i, ww * 2 + 1, 1, "#ff9fb2"); }
    });
    roof(P, 2, 18, 148, 30, roofC);
    signBoard(P, 76, 28, "БАЙТ", "#5a2a10", "#ffd86b");
    wall(P, 6, 48, 140, 66, wallC, { base: "#b9875a" });
    // 8 окон-битов (оживляет anim)
    for (let i = 0; i < 8; i++) { const x = 12 + i * 16; P.r(x - 1, 55, 14, 18, "#6a3a18"); P.r(x, 56, 12, 16, "#2b4a6e"); }
    o.bits = Array.from({ length: 8 }, (_, i) => [12 + i * 16, 56, 12, 16]);
    // круглые окошки и дверь
    [[40, 90], [112, 90]].forEach(([x, y]) => { P.ell(x, y, 7, 7, "#6a3a18"); P.ell(x, y, 5, 5, C.glass); P.ell(x, y + 2, 5, 2, C.glassD); P.p(x - 2, y - 2, C.glassH); win.push([x - 4, y - 4, 9, 9]); });
    door(P, 68, 82, 16, 28, "#8a4a20");
    P.ell(76, 82, 9, 4, "#6a3a18"); P.ell(76, 83, 7, 3, "#8a4a20");
    // коврик с лапкой
    P.r(66, 110, 20, 4, "#b23a48"); P.r(74, 111, 3, 2, "#ff9fb2"); P.p(73, 110, "#ff9fb2"); P.p(77, 110, "#ff9fb2");
    o.door = { x: 76 };
    o.anim = function (ctx, t, ox, oy, night) {
      const n = Math.floor(t / 700) % 256;
      for (let i = 0; i < 8; i++) {
        const on = (n >> (7 - i)) & 1, [x, y, w, h] = o.bits[i];
        ctx.fillStyle = on ? "#ffd86b" : night ? "#1a2a44" : "#2b4a6e";
        ctx.fillRect(ox + x, oy + y, w, h);
        if (on) { ctx.fillStyle = "#fff4c2"; ctx.fillRect(ox + x + 1, oy + y + 1, w - 2, 2); }
        A.text(ctx, on ? "1" : "0", ox + x + 5, oy + y + 6, on ? "#8a4a10" : "#7fb2e0");
      }
    };
  });

  // ---------- 3. Процессорная башня и RAM-дом ----------
  B.cpuTower = () => make(128, 156, (P, win, o) => {
    const body = "#3a3f4a";
    // ножки-контакты по бокам
    for (let y = 40; y < 148; y += 6) { P.r(2, y, 6, 2, "#e0b84a"); P.r(120, y, 6, 2, "#e0b84a"); }
    wall(P, 8, 28, 112, 128, body, { base: "#23262e" });
    // крышка-теплораспределитель
    P.r(4, 6, 120, 28, "#8a91a1"); P.r(6, 8, 116, 24, "#c9ced8"); P.r(6, 8, 116, 2, "#eef1f6"); P.r(6, 30, 116, 2, "#a3aab8");
    P.r(10, 12, 4, 4, "#e0b84a");
    A.text(P.ctx, "CPU", 52, 15, "#5a606e", "#eef1f6");
    // окна-ядра
    for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) {
      const x = 20 + k * 24, y = 42 + r * 18;
      if (r === 4 && (k === 1 || k === 2)) continue;
      windowAt(P, win, x, y, 14, 10, "#1b1d24", { glass: "#5fc8ff", glassD: "#2f86d6", noCross: true, noSill: true });
    }
    door(P, 52, 124, 24, 28, "#1b1d24", { frame: "#e0b84a", glass: true });
    o.door = { x: 64 };
    o.glow = [[64, 20, 40, "rgba(95,200,255,0.25)"]];
  });
  B.ramHouse = () => make(116, 78, (P, win, o) => {
    P.r(4, 4, 108, 8, "#14161c"); signBoard(P, 58, 0, "RAM", "#1b1d24", "#5cf29a");
    wall(P, 4, 12, 108, 66, "#1f7a4a", { base: "#145233" });
    for (let i = 0; i < 4; i++) { P.r(12 + i * 25, 20, 18, 22, "#14161c"); P.r(13 + i * 25, 21, 16, 2, "#2a2d37"); win.push([14 + i * 25, 26, 14, 12]); }
    // золотые контакты внизу и вырез-ключ (там дверь)
    for (let x = 8; x < 108; x += 4) if (x < 50 || x > 64) P.r(x, 60, 2, 14, "#e0b84a");
    door(P, 50, 52, 16, 24, "#14161c", { frame: "#0c0e12" });
    o.door = { x: 58 };
  });

  // ---------- 4. Дисковый склад ----------
  B.hdd = () => make(156, 108, (P, win, o) => {
    flatRoof(P, 2, 2, 152, 14, "#5b6274");
    wall(P, 4, 14, 148, 94, "#9aa0ad", { base: "#5b6274" });
    // пластина
    P.ell(48, 58, 33, 33, "#5b6274"); P.ell(48, 58, 31, 31, "#c9ced8");
    for (let r = 26; r > 8; r -= 5) P.ell(48, 58, r, r, r % 2 ? "#b4bac6" : "#d6dbe4");
    P.ell(48, 58, 6, 6, "#6c7280"); P.ell(48, 58, 3, 3, "#c9ced8");
    // головка
    P.line(98, 26, 66, 50, "#2b2f3a"); P.line(99, 27, 67, 51, "#2b2f3a"); P.r(94, 22, 9, 9, "#2b2f3a"); P.r(96, 24, 5, 5, "#6c7280");
    signBoard(P, 120, 24, "HDD", "#2b2f3a", "#ffffff");
    P.r(102, 38, 36, 14, "#ffffff"); A.text(P.ctx, "1 TB", 108, 43, "#2b2f3a");
    door(P, 108, 76, 22, 28, "#5b6274", { frame: "#3a3f4a" });
    o.led = [140, 92];
    o.door = { x: 119 };
    o.anim = function (ctx, t, ox, oy) {
      const a = t / 260;
      for (let k = 0; k < 2; k++) {
        const ang = a + k * Math.PI;
        for (let r = 9; r < 30; r++) { ctx.fillStyle = r % 3 ? "#ffffff" : "#eef1f6"; ctx.fillRect(Math.round(ox + 48 + Math.cos(ang) * r), Math.round(oy + 58 + Math.sin(ang) * r), 1, 1); }
      }
      ctx.fillStyle = Math.random() < 0.5 ? "#5cf29a" : "#1f5c3a";
      ctx.fillRect(ox + o.led[0], oy + o.led[1], 3, 3);
    };
  });

  // ---------- 5. Сборочный цех ----------
  B.factory = () => make(172, 118, (P, win, o) => {
    // пилообразная крыша
    for (let k = 0; k < 4; k++) {
      const x = 4 + k * 41;
      for (let i = 0; i < 30; i++) { const ww = Math.round(38 * (i / 29)); P.r(x + 40 - ww, 4 + i, ww, 1, i % 4 === 0 ? "#6c7280" : "#8a91a1"); }
      P.r(x + 39, 4, 3, 30, "#2f86d6"); P.r(x + 40, 6, 1, 26, "#8fdcff");
    }
    P.r(2, 34, 168, 4, "#5b6274");
    wall(P, 4, 38, 164, 80, "#b0563c", { brick: true, base: "#6a2f1f" });
    signBoard(P, 86, 42, "СБОРКА", "#2b2f3a", "#ffd86b");
    // ворота
    P.r(92, 56, 64, 58, "#ffb020"); for (let i = 0; i < 64; i += 8) P.r(92 + i, 56, 4, 3, "#2b2f3a");
    P.r(96, 60, 56, 54, "#8a91a1"); for (let y = 62; y < 112; y += 4) P.r(96, y, 56, 1, "#6c7280");
    windowAt(P, win, 16, 60, 18, 14, "#2b2f3a"); windowAt(P, win, 44, 60, 18, 14, "#2b2f3a");
    door(P, 30, 86, 18, 28, "#3a3f4a", { frame: "#2b2f3a" });
    // труба
    P.r(150, 0, 12, 36, "#6a2f1f"); P.r(150, 0, 12, 3, "#3a1a10"); P.r(151, 6, 3, 28, "#c9694c");
    o.door = { x: 39 };
    o.anim = function (ctx, t, ox, oy) {
      for (let i = 0; i < 4; i++) {
        const k = ((t / 1400 + i / 4) % 1);
        const x = ox + 156 + Math.sin(k * 6 + i) * 4 + k * 10, y = oy - 4 - k * 34, r = 3 + k * 6;
        ctx.fillStyle = `rgba(210,215,225,${(0.55 * (1 - k)).toFixed(2)})`;
        ctx.fillRect(Math.round(x - r), Math.round(y - r / 2), Math.round(r * 2), Math.round(r));
      }
    };
  });

  // ---------- 6. Башня BIOS ----------
  B.bios = () => make(100, 168, (P, win, o) => {
    P.r(48, 0, 4, 18, "#6c7280");
    roof(P, 18, 16, 64, 16, "#1e2b6e");
    wall(P, 14, 30, 72, 138, "#22307a", { base: "#121a4a" });
    signBoard(P, 50, 36, "BIOS", "#c9ced8", "#1e2b6e");
    // окна-экраны настройки
    for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) {
      const x = 22 + k * 30, y = 50 + r * 22;
      P.r(x - 1, y - 1, 28, 17, "#121a4a"); P.r(x, y, 26, 15, "#2b3fd6");
      P.r(x + 2, y + 3, 16, 1, "#c9ced8"); P.r(x + 2, y + 7, 20, 1, "#c9ced8"); P.r(x + 2, y + 11, 10, 1, "#ffd86b");
      win.push([x, y, 26, 15]);
    }
    // табло POST
    P.r(28, 138, 44, 10, "#0b0f1a"); A.text(P.ctx, "POST", 32, 140, "#c9ced8");
    door(P, 40, 150, 20, 18, "#121a4a", { frame: "#0b0f1a" });
    o.door = { x: 50 };
    o.anim = function (ctx, t, ox, oy) {
      ctx.fillStyle = Math.floor(t / 500) % 2 ? "#ff3b3b" : "#5a1010"; ctx.fillRect(ox + 48, oy, 4, 3);
      const ok = Math.floor(t / 1200) % 3 !== 0;
      ctx.fillStyle = ok ? "#5cf29a" : "#ffb020"; ctx.fillRect(ox + 56, oy + 140, 12, 5);
      A.text(ctx, ok ? "OK" : "..", ox + 57, oy + 140, "#0b0f1a");
      if (Math.floor(t / 400) % 2) { ctx.fillStyle = "#ffffff"; ctx.fillRect(ox + 36, oy + 61, 3, 1); }
    };
  });

  // ---------- 7. Склад разделов ----------
  B.parts = () => make(196, 104, (P, win, o) => {
    flatRoof(P, 2, 2, 192, 16, "#3a3f4a");
    signBoard(P, 98, 6, "GPT", "#14161c", "#5cf29a");
    const parts = [[4, 92, "#3f7fd6", "C:"], [96, 58, "#3fae6a", "D:"], [154, 38, "#e08a3a", "E:"]];
    parts.forEach(([x, w, col, lbl], i) => {
      wall(P, x, 18, w, 86, col, { base: A.shade(col, 0.55) });
      signBoard(P, x + w / 2, 24, lbl, "#ffffff", A.shade(col, 0.6));
      if (i > 0) P.r(x - 1, 18, 3, 86, "#ffffff");
      if (i === 0) { windowAt(P, win, x + 10, 42, 16, 12, "#1f3f6e"); windowAt(P, win, x + 66, 42, 16, 12, "#1f3f6e"); }
      else { P.r(x + 8, 50, w - 16, 50, A.shade(col, 0.7)); for (let y = 52; y < 100; y += 4) P.r(x + 8, y, w - 16, 1, A.shade(col, 0.55)); }
    });
    door(P, 39, 74, 22, 28, "#1f3f6e", { frame: "#132a4a", glass: true });
    o.door = { x: 50 };
  });

  // ---------- 8. Установочный центр ----------
  B.setup = () => make(152, 122, (P, win, o) => {
    flatRoof(P, 4, 4, 144, 14, "#2c6e7a");
    wall(P, 6, 16, 140, 106, "#3a8f9c", { base: "#1f4f57" });
    // стеклянная стена
    for (let k = 0; k < 6; k++) for (let r = 0; r < 2; r++) windowAt(P, win, 14 + k * 22, 60 + r * 22, 16, 16, "#1f4f57", { noCross: true });
    // табло прогресса
    P.r(16, 22, 120, 30, "#0b0f1a"); P.r(18, 24, 116, 26, "#14202a");
    door(P, 64, 98, 24, 24, "#1f4f57", { frame: "#123036", glass: true });
    o.door = { x: 76 };
    o.anim = function (ctx, t, ox, oy) {
      const cyc = (t / 1000) % 14; // 0–8 с: растёт, 8–12: «99%», 12–14: готово
      let pct = cyc < 8 ? Math.floor((cyc / 8) * 99) : 99;
      const done = cyc >= 12;
      A.text(ctx, done ? "ГОТОВО!" : "УСТАНОВКА " + pct + "%", ox + 24, oy + 28, done ? "#5cf29a" : "#c9ced8");
      ctx.fillStyle = "#2b2f3a"; ctx.fillRect(ox + 24, oy + 38, 104, 7);
      ctx.fillStyle = done ? "#5cf29a" : "#6cc7ff"; ctx.fillRect(ox + 25, oy + 39, Math.round(102 * (done ? 1 : pct / 100)), 5);
    };
  });

  // ---------- 9. Дворец Ядра ----------
  B.kernel = () => make(180, 146, (P, win, o) => {
    // купол
    P.dome(90, 54, 42, 40, "#a8741f"); P.dome(90, 54, 40, 38, "#e0b84a"); P.dome(84, 50, 24, 26, "#f5d57a"); P.r(88, 6, 4, 10, "#a8741f"); P.ell(90, 5, 4, 4, "#ff6b6b");
    // кольца-слои (ядро внутри, программы снаружи)
    [["#ff6b6b", 54], ["#b25cff", 58], ["#6cc7ff", 62], ["#5cf29a", 66]].forEach(([col, y]) => P.r(44, y, 92, 4, col));
    // крылья
    roof(P, 2, 56, 46, 20, "#7a3fb0"); roof(P, 132, 56, 46, 20, "#7a3fb0");
    wall(P, 4, 74, 44, 72, "#efe6d0", { base: "#a99f88" }); wall(P, 132, 74, 44, 72, "#efe6d0", { base: "#a99f88" });
    wall(P, 44, 70, 92, 76, "#f7f0de", { base: "#a99f88" });
    signBoard(P, 90, 76, "KERNEL", "#7a3fb0", "#ffe9b0");
    [14, 32, 142, 160].forEach((x) => { P.ell(x + 3, 94, 5, 5, "#5a4a7a"); windowAt(P, win, x, 94, 8, 18, "#5a4a7a"); });
    [52, 122].forEach((x) => { P.r(x, 88, 6, 54, "#ffffff"); P.r(x + 4, 88, 2, 54, "#d6cdb6"); });
    door(P, 78, 106, 24, 36, "#5a2a8a", { frame: "#e0b84a" });
    P.ell(90, 106, 13, 6, "#e0b84a"); P.ell(90, 107, 11, 5, "#5a2a8a");
    o.door = { x: 90 };
    o.glow = [[90, 30, 50, "rgba(255,216,107,0.25)"]];
  });

  // ---------- 10. Папочный квартал ----------
  B.folder = (label, big) => make(big ? 150 : 84, big ? 108 : 70, (P, win, o) => {
    const w = big ? 150 : 84, h = big ? 108 : 70, y0 = big ? 16 : 12, col = "#f2c14e";
    // язычок папки
    P.r(4, 2, Math.round(w * 0.42), y0 + 2, A.shade(col, 0.6)); P.r(6, 4, Math.round(w * 0.42) - 4, y0, A.shade(col, 0.9));
    A.text(P.ctx, label, 10, big ? 9 : 7, "#6a4a10");
    P.r(2, y0, w - 4, h - y0, A.shade(col, 0.55));
    wall(P, 4, y0 + 2, w - 8, h - y0 - 2, col, { base: "#a8741f" });
    P.r(4, y0 + 2, w - 8, 3, A.shade(col, 1.2));
    if (big) {
      [[16, 40], [44, 40], [92, 40], [120, 40]].forEach(([x, y]) => windowAt(P, win, x, y, 14, 14, "#8a5a10"));
      door(P, 64, 70, 22, 34, "#8a5a10", { frame: "#6a4a10" });
      o.door = { x: 75 };
    } else {
      windowAt(P, win, 12, 32, 12, 12, "#8a5a10"); windowAt(P, win, 58, 32, 12, 12, "#8a5a10");
      door(P, 34, 40, 16, 26, "#8a5a10", { frame: "#6a4a10" });
      o.door = { x: 42 };
    }
  });

  // ---------- 11. Посольство четырёх миров ----------
  B.embassy = () => make(204, 124, (P, win, o) => {
    roof(P, 2, 10, 200, 26, "#3a3f4a");
    signBoard(P, 102, 18, "4 МИРА", "#14161c", "#ffd86b");
    const bays = [["#2f86d6", "win"], ["#e9eef5", "lin"], ["#b9bfcc", "mac"], ["#5cc27a", "and"]];
    bays.forEach(([col, kind], i) => {
      const x = 4 + i * 49;
      wall(P, x, 36, 49, 88, col, { base: A.shade(col, 0.55) });
      const ix = x + 24, iy = 52;
      if (kind === "win") { P.r(ix - 9, iy - 8, 8, 7, "#ffffff"); P.r(ix + 1, iy - 8, 8, 7, "#ffffff"); P.r(ix - 9, iy, 8, 7, "#ffffff"); P.r(ix + 1, iy, 8, 7, "#ffffff"); }
      if (kind === "lin") { P.ell(ix, iy, 7, 8, "#14161c"); P.ell(ix, iy + 2, 4, 5, "#ffffff"); P.r(ix - 3, iy - 4, 2, 2, "#ffffff"); P.r(ix + 1, iy - 4, 2, 2, "#ffffff"); P.r(ix - 1, iy - 2, 3, 2, "#ffb020"); P.r(ix - 6, iy + 8, 4, 2, "#ffb020"); P.r(ix + 2, iy + 8, 4, 2, "#ffb020"); }
      if (kind === "mac") { P.r(ix - 7, iy - 7, 4, 4, "#3a3f4a"); P.r(ix + 3, iy - 7, 4, 4, "#3a3f4a"); P.r(ix - 7, iy + 3, 4, 4, "#3a3f4a"); P.r(ix + 3, iy + 3, 4, 4, "#3a3f4a"); P.r(ix - 4, iy - 4, 8, 8, "#3a3f4a"); P.r(ix - 2, iy - 2, 4, 4, col); }
      if (kind === "and") { P.dome(ix, iy, 8, 7, "#ffffff"); P.r(ix - 8, iy + 1, 17, 7, "#ffffff"); P.p(ix - 3, iy - 3, "#14161c"); P.p(ix + 3, iy - 3, "#14161c"); P.line(ix - 6, iy - 10, ix - 4, iy - 6, "#ffffff"); P.line(ix + 6, iy - 10, ix + 4, iy - 6, "#ffffff"); }
      if (i !== 1) windowAt(P, win, x + 10, 76, 10, 12, A.shade(col, 0.5)), windowAt(P, win, x + 29, 76, 10, 12, A.shade(col, 0.5));
    });
    door(P, 66, 92, 22, 30, "#5a6274", { frame: "#3a3f4a", glass: true });
    o.door = { x: 77 };
  });

  // ---------- 12. Аркада Джоя ----------
  B.arcadeHall = () => make(180, 126, (P, win, o) => {
    flatRoof(P, 2, 22, 176, 14, "#3a1a6e");
    P.r(30, 0, 120, 26, "#14161c"); P.r(32, 2, 116, 22, "#1f1036");
    wall(P, 4, 34, 172, 92, "#4a2390", { base: "#2a1258" });
    for (let k = 0; k < 3; k++) { P.r(14 + k * 56, 50, 40, 30, "#0b0f1a"); P.r(15 + k * 56, 51, 38, 28, "#14102a"); win.push([15 + k * 56, 51, 38, 28]); }
    door(P, 78, 92, 24, 34, "#2a1258", { frame: "#ff3df0", glass: true });
    signBoard(P, 90, 84, "АРКАДА", "#ff3df0", "#ffffff");
    o.door = { x: 90 };
    o.glow = [[90, 12, 60, "rgba(255,61,240,0.28)"]];
    o.anim = function (ctx, t, ox, oy) {
      // неоновая вывеска переливается
      const hue = Math.floor(t / 15) % 360;
      ctx.save(); ctx.translate(ox + 50, oy + 6); ctx.scale(2, 2);
      A.text(ctx, "ИГРЫ", 0, 0, `hsl(${hue} 100% 65%)`, "#000000");
      ctx.restore();
      // бегущие лампочки по рамке
      const n = 28;
      for (let i = 0; i < n; i++) {
        const k = i / n; let x, y;
        if (k < 0.5) { x = 32 + (k / 0.5) * 114; y = i % 2 ? 2 : 2; } else { x = 32 + ((1 - k) / 0.5) * 114; y = 22; }
        const on = (i + Math.floor(t / 120)) % 3 === 0;
        ctx.fillStyle = on ? "#ffe066" : "#5a3a10"; ctx.fillRect(Math.round(ox + x), oy + y, 2, 2);
      }
      // экраны: мини-игры
      const f = Math.floor(t / 90);
      for (let k = 0; k < 3; k++) {
        const sx = ox + 15 + k * 56, sy = oy + 51;
        ctx.fillStyle = "#14102a"; ctx.fillRect(sx, sy, 38, 28);
        if (k === 0) { const bx = Math.abs(((f * 2) % 68) - 34), by = Math.abs(((f * 3) % 48) - 24); ctx.fillStyle = "#ffffff"; ctx.fillRect(sx + 2 + bx, sy + 2 + by, 2, 2); ctx.fillRect(sx + 1, sy + 4 + by * 0.8, 1, 8); ctx.fillRect(sx + 36, sy + 2 + (24 - by) * 0.8, 1, 8); }
        if (k === 1) { ctx.fillStyle = "#5cf29a"; ctx.fillRect(sx, sy + 22, 38, 6); const px = (f % 38); ctx.fillStyle = "#ffe066"; ctx.fillRect(sx + px, sy + 16 - Math.abs(Math.sin(f / 4)) * 8, 4, 5); ctx.fillStyle = "#ff6b6b"; ctx.fillRect(sx + ((f * 2 + 20) % 38), sy + 18, 3, 4); }
        if (k === 2) { for (let j = 0; j < 6; j++) { ctx.fillStyle = ["#ff6b6b", "#ffe066", "#5cf29a", "#6cc7ff", "#b25cff", "#ff8fe0"][j]; ctx.fillRect(sx + 4 + j * 5, sy + ((f + j * 7) % 28), 4, 4); } }
      }
    };
  });

  // ---------- школа (учительская) ----------
  B.school = () => make(180, 140, (P, win, o) => {
    // башня с часами
    roof(P, 66, 0, 48, 22, "#7a2f2f"); wall(P, 68, 20, 44, 40, "#c45a4a", { brick: true });
    P.ell(90, 38, 12, 12, "#2b2f3a"); P.ell(90, 38, 10, 10, "#fff8e8");
    roof(P, 2, 46, 176, 26, "#7a2f2f");
    signBoard(P, 90, 54, "ШКОЛА", "#fff8e8", "#7a2f2f");
    wall(P, 4, 72, 172, 68, "#c45a4a", { brick: true, base: "#6a2f1f" });
    for (let k = 0; k < 6; k++) if (k !== 2 && k !== 3) windowAt(P, win, 14 + k * 28, 84, 16, 20, "#f2ead8");
    door(P, 76, 102, 28, 38, "#5a3a1e", { frame: "#f2ead8" });
    o.door = { x: 90 };
    o.anim = function (ctx, t, ox, oy) {
      const d = new Date(), hr = ((d.getHours() % 12) + d.getMinutes() / 60) / 12, mn = d.getMinutes() / 60;
      const line = (a, len, col) => { for (let r = 0; r < len; r++) { ctx.fillStyle = col; ctx.fillRect(Math.round(ox + 90 + Math.sin(a) * r), Math.round(oy + 38 - Math.cos(a) * r), 1, 1); } };
      line(hr * Math.PI * 2, 5, "#14161c"); line(mn * Math.PI * 2, 8, "#b23a48");
    };
  });

  // ---------- домик ученика ----------
  B.house = (col, seed, moved) => make(84, 80, (P, win, o) => {
    const R = A.rng(seed || 7), roofC = A.shade(col, 0.62), wallC = ["#f3e6cf", "#e8eef5", "#f5e1e1", "#e6f2e1", "#efe7f7"][Math.floor(R() * 5)];
    roof(P, 2, 6, 80, 30, roofC, { vent: R() < 0.5 });
    if (R() < 0.6) { P.r(60, 0, 9, 12, "#6a3a2a"); P.r(60, 0, 9, 2, "#3a1a10"); }
    wall(P, 6, 36, 72, 44, wallC, { base: A.shade(wallC, 0.7) });
    windowAt(P, win, 14, 46, 14, 12, A.shade(roofC, 0.7));
    windowAt(P, win, 56, 46, 14, 12, A.shade(roofC, 0.7));
    door(P, 35, 52, 14, 24, A.shade(col, 0.5));
    o.door = { x: 42 };
    if (moved) { // хозяин переехал: окна заколочены, свет не горит, на двери табличка
      win.length = 0;
      [[14, 46], [56, 46]].forEach(([x, y]) => {
        P.r(x, y, 14, 12, "#2a2f3a"); P.r(x, y + 6, 14, 6, "#222631");
        P.r(x - 2, y + 2, 18, 3, C.woodD); P.r(x - 2, y + 2, 18, 2, C.wood);
        P.r(x - 2, y + 8, 18, 3, C.woodD); P.r(x - 2, y + 8, 18, 2, C.woodL);
        P.p(x, y + 3, "#3a3a3a"); P.p(x + 13, y + 9, "#3a3a3a");
      });
      P.line(35, 54, 48, 74, C.woodD); P.line(36, 54, 49, 74, C.wood);
      P.line(48, 54, 35, 74, C.woodD); P.line(49, 54, 36, 74, C.wood);
      P.r(25, 37, 34, 8, "#f3ead2"); P.r(25, 44, 34, 1, "#b9a37a"); P.r(26, 36, 2, 2, "#6c7280"); P.r(56, 36, 2, 2, "#6c7280");
      A.text(P.ctx, "ПЕРЕЕХАЛ", 27, 39, "#7a431c");
      for (let i = 0; i < 5; i++) P.p(13 + i * 3, 62, "#7a6a4a"); // клумба завяла
      return;
    }
    // клумба под окном
    for (let i = 0; i < 5; i++) { P.p(13 + i * 3, 61, ["#ff6b6b", "#ffe066", "#ff8fe0", "#ffffff", "#6cc7ff"][i]); P.p(13 + i * 3, 62, C.leafL); }
  });

  // ---------- закрытые районы: силуэты будущих сезонов ----------
  B.teaser = (kind) => {
    const S = {
      mountain: [260, 170], neuro: [230, 180], fort: [250, 150], port: [120, 150], pixel: [220, 140], office: [220, 180],
    }[kind] || [200, 150];
    return make(S[0], S[1], (P, win, o) => {
      const w = S[0], h = S[1];
      if (kind === "mountain") {
        for (let i = 0; i < h - 20; i++) { const ww = Math.round((w / 2 - 6) * (i / (h - 20))); P.r(w / 2 - ww, 20 + i, ww * 2, 1, i < 30 ? "#e8eef5" : i < 34 ? "#b9c4d4" : "#5d6b7e"); }
        P.ell(w / 2 - 50, 40, 30, 12, "#ffffff"); P.ell(w / 2 + 40, 30, 36, 14, "#ffffff"); P.ell(w / 2, 24, 22, 10, "#f2f6ff");
        P.r(w / 2 - 8, 6, 16, 14, "#9aa0ad"); P.dome(w / 2, 6, 10, 6, "#c9ced8");
        for (let k = 0; k < 4; k++) P.r(w / 2 - 40 + k * 22, h - 40, 14, 20, "#3a3f4a"), win.push([w / 2 - 38 + k * 22, h - 36, 10, 4]);
      } else if (kind === "neuro") {
        [[20, 90, 30], [60, 40, 36], [104, 10, 30], [140, 50, 34], [180, 80, 30]].forEach(([x, y, ww]) => { wall(P, x, y, ww, h - y, "#3a2a6e"); for (let yy = y + 8; yy < h - 10; yy += 10) { P.r(x + 5, yy, ww - 10, 3, "#b25cff"); win.push([x + 5, yy, ww - 10, 3]); } });
        P.ell(121, 20, 16, 12, "#ff8fe0"); P.ell(121, 20, 13, 9, "#ffb3ec"); P.r(120, 10, 2, 22, "#d45cc0");
      } else if (kind === "fort") {
        wall(P, 10, 50, w - 20, h - 50, "#7a6a5a", { brick: true });
        for (let x = 10; x < w - 10; x += 16) P.r(x, 40, 10, 12, "#7a6a5a");
        [[10, 10], [w - 50, 10]].forEach(([x, y]) => { wall(P, x, y, 40, h - y, "#6a5a4a", { brick: true }); for (let k = 0; k < 4; k++) P.r(x + k * 11, y - 8, 7, 9, "#6a5a4a"); });
        P.r(w / 2 - 20, h - 50, 40, 50, "#3a2a1a"); P.dome(w / 2, h - 50, 20, 14, "#3a2a1a");
        o.fire = true;
      } else if (kind === "port") {
        wall(P, 40, 30, 40, h - 30, "#e8eef5"); for (let y = 40; y < h; y += 24) P.r(40, y, 40, 10, "#e04848");
        P.r(36, 10, 48, 22, "#3a3f4a"); P.r(42, 14, 36, 14, "#ffe066"); win.push([42, 14, 36, 14]);
        o.beacon = true;
      } else if (kind === "pixel") {
        const cols = ["#ff6b6b", "#5cf29a", "#6cc7ff", "#ffe066", "#ff8fe0", "#b25cff"];
        for (let k = 0; k < 6; k++) { const x = 10 + k * 34, y = 30 + ((k * 37) % 50); wall(P, x, y, 30, h - y, cols[k]); for (let yy = y + 8; yy < h - 8; yy += 12) win.push([x + 6, yy, 6, 6]), P.r(x + 6, yy, 6, 6, "#ffffff"), P.r(x + 18, yy, 6, 6, "#ffffff"); }
        P.r(w - 30, 0, 4, h, "#ffb020"); P.r(w - 110, 4, 84, 4, "#ffb020"); P.line(w - 28, 8, w - 100, 8, "#d98a10"); P.r(w - 106, 8, 2, 30, "#6c7280"); P.r(w - 112, 38, 14, 8, "#3a3f4a");
      } else if (kind === "office") {
        [[10, 30, 60], [76, 0, 66], [148, 50, 62]].forEach(([x, y, ww]) => { wall(P, x, y, ww, h - y, "#5b6274"); for (let yy = y + 8; yy < h - 8; yy += 10) for (let xx = x + 6; xx < x + ww - 8; xx += 10) { P.r(xx, yy, 6, 6, "#8cc9f0"); win.push([xx, yy, 6, 6]); } });
      }
    });
  };
  B._h = { make, wall, roof, flatRoof, windowAt, door, signBoard }; // для луна-парка (park-art.js)
})();
