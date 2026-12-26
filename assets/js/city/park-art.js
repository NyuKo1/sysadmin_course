// Луна-парк «Разгон»: картинки. Игровые автоматы, карусель, ворота, зал автоматов, колесо обозрения.
// Живые детали рисует функция fx(ctx, t, x, y, o): движок вызывает её каждый кадр (anim: "fn").
(function () {
  "use strict";
  const A = window.CityArt, B = A.B, H = B._h, C = A.C, PROPS = A.PROPS, mk = A.mk;
  const hsl = (h, s, l) => `hsl(${Math.round(h) % 360} ${s}% ${l}%)`;

  // ---------- игровые автоматы: у каждой игры свой цвет и живой экран ----------
  const CAB = {
    stack: { col: "#1f6fd6", lab: "БАШНЯ" },
    run: { col: "#d6501f", lab: "БЕГУН" },
    snake: { col: "#169a52", lab: "ЗМЕЙКА" },
    whack: { col: "#a02fd6", lab: "ГЛЮКИ" },
    catch: { col: "#c98d12", lab: "БИТЫ" },
  };
  A.FUN_CAB = CAB;
  PROPS.funCab = (id) => {
    const d = CAB[id] || CAB.stack;
    return mk(30, 46, 15, 45, (P) => {
      P.ell(15, 44, 13, 2, "rgba(0,0,0,0.3)");
      P.r(1, 0, 28, 45, A.shade(d.col, 0.55)); P.r(2, 1, 26, 43, d.col); P.r(2, 1, 3, 43, A.shade(d.col, 1.3));
      P.r(2, 1, 26, 8, "#14161c"); P.r(3, 2, 24, 6, A.shade(d.col, 0.35));
      const tw = A.textW(d.lab); A.text(P.ctx, d.lab, 15 - Math.floor(tw / 2), 2, "#ffe066");
      P.r(3, 10, 24, 17, "#0b0f1a"); P.r(3, 10, 24, 1, "#2b2f3a");
      P.r(2, 28, 26, 7, A.shade(d.col, 0.45)); P.r(2, 28, 26, 1, A.shade(d.col, 0.8));
      P.r(7, 30, 2, 4, "#2b2f3a"); P.r(6, 29, 4, 2, "#ff6b6b"); P.r(15, 31, 3, 2, "#5cf29a"); P.r(20, 31, 3, 2, "#6cc7ff");
      P.r(10, 38, 10, 3, "#14161c"); P.r(11, 39, 8, 1, "#ffe066");
    }, { solid: [-12, -5, 24, 5], anim: "fn", light: [0, -26, 30], fx: cabFx(id) });
  };
  function cabFx(id) {
    return function (ctx, t, x, y) {
      const sx = x + 3, sy = y + 11, f = Math.floor(t / 110);
      ctx.fillStyle = "#0b0f1a"; ctx.fillRect(sx, sy, 24, 16);
      if (id === "stack") {
        const ws = [18, 16, 14, 13, 11];
        ws.forEach((w, i) => { ctx.fillStyle = hsl(i * 50 + 200, 80, 60); ctx.fillRect(sx + 3 + i % 2, sy + 13 - i * 3, w, 2); });
        const k = Math.abs(((t / 18) % 28) - 14);
        ctx.fillStyle = hsl(t / 10, 90, 65); ctx.fillRect(sx + k, sy + 1, 10, 2);
      } else if (id === "run") {
        ctx.fillStyle = "#5cf29a"; ctx.fillRect(sx, sy + 13, 24, 1);
        const j = Math.abs(Math.sin(t / 260)) * 7;
        ctx.fillStyle = "#ffe066"; ctx.fillRect(sx + 5, sy + 9 - Math.round(j), 3, 4);
        ctx.fillStyle = "#ff6b6b"; ctx.fillRect(sx + 24 - ((f * 2) % 26), sy + 10, 2, 3);
        ctx.fillStyle = "#6cc7ff"; ctx.fillRect(sx + 24 - ((f * 2 + 13) % 26), sy + 4, 2, 2);
      } else if (id === "snake") {
        const path = [];
        for (let i = 0; i < 64; i++) { const k = i % 64; path.push(k < 18 ? [k + 2, 2] : k < 30 ? [19, k - 16] : k < 48 ? [49 - k, 13] : [2, 61 - k]); }
        for (let i = 0; i < 9; i++) { const p = path[(f + 64 - i) % 64]; ctx.fillStyle = i === 0 ? "#c9ced8" : i % 2 ? "#5cf29a" : "#2f9a5a"; ctx.fillRect(sx + p[0], sy + p[1], 2, 2); }
        ctx.fillStyle = "#ffe066"; ctx.fillRect(sx + 11, sy + 7, 2, 2);
      } else if (id === "whack") {
        const on = Math.floor(t / 420) % 6;
        for (let i = 0; i < 6; i++) { const cx = sx + 2 + (i % 3) * 7, cy = sy + 2 + Math.floor(i / 3) * 7; ctx.fillStyle = "#2b2f3a"; ctx.fillRect(cx, cy, 6, 5); if (i === on) { ctx.fillStyle = "#ff3df0"; ctx.fillRect(cx + 1, cy + 1, 4, 3); ctx.fillStyle = "#ffffff"; ctx.fillRect(cx + 1, cy + 1, 1, 1); ctx.fillRect(cx + 3, cy + 1, 1, 1); } }
      } else if (id === "catch") {
        for (let i = 0; i < 3; i++) { ctx.fillStyle = i === 2 ? "#ff6b6b" : "#ffe066"; ctx.fillRect(sx + 3 + i * 8, sy + ((f + i * 5) % 13), 2, 2); }
        ctx.fillStyle = "#5cf29a"; ctx.fillRect(sx + 3 + (f % 14), sy + 14, 7, 1);
      }
      // блик на стекле
      ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.fillRect(sx + 1, sy + 1, 6, 1);
    };
  }

  // ---------- карусель ----------
  PROPS.carousel = () => mk(80, 70, 40, 68, (P) => {
    P.ell(40, 66, 36, 4, "rgba(0,0,0,0.28)");
    P.ell(40, 62, 36, 6, "#6a4020"); P.ell(40, 60, 35, 5, "#bd8148"); P.ell(40, 59, 31, 3, "#e6c08a");
    P.r(38, 14, 4, 46, "#d9ae4f"); P.r(38, 14, 1, 46, "#ffe58f");
    // купол в полоску
    for (let i = 0; i < 14; i++) { const w = Math.round(4 + (i / 13) * 34); for (let k = -w; k <= w; k++) P.p(40 + k, 4 + i, Math.floor((k + 40) / 6) % 2 ? "#e04848" : "#ffffff"); }
    P.r(4, 18, 72, 4, "#b01c2e"); for (let k = 0; k < 12; k++) P.r(5 + k * 6, 22, 5, 3, k % 2 ? "#e04848" : "#ffffff");
    P.r(39, 0, 2, 5, "#d9ae4f"); P.r(37, 0, 6, 2, "#ffd23f");
  }, { solid: [-30, -8, 60, 8], anim: "fn", light: [0, -30, 60], fx(ctx, t, x, y) {
    // лошадки и ракеты едут по кругу, чем ближе, тем ниже
    const cols = ["#ffe066", "#6cc7ff", "#ff8fe0", "#5cf29a", "#ffb020", "#c58bff"];
    const items = [];
    for (let i = 0; i < 6; i++) { const a = t / 1400 + (i / 6) * Math.PI * 2; items.push({ a, i, z: Math.sin(a) }); }
    items.sort((p, q) => p.z - q.z);
    items.forEach(({ a, i, z }) => {
      const px = Math.round(x + 40 + Math.cos(a) * 28), py = Math.round(y + 50 + z * 4 + Math.sin(t / 300 + i) * 2);
      ctx.fillStyle = "#c9a35a"; ctx.fillRect(px, y + 25, 1, py - y - 25);
      ctx.fillStyle = A.shade(cols[i], 0.6); ctx.fillRect(px - 5, py - 3, 11, 6);
      ctx.fillStyle = cols[i]; ctx.fillRect(px - 5, py - 4, 10, 5); ctx.fillRect(px + (Math.cos(a) > 0 ? -7 : 4), py - 7, 3, 4);
      ctx.fillStyle = "#14161c"; ctx.fillRect(px + (Math.cos(a) > 0 ? -6 : 5), py - 6, 1, 1);
    });
    for (let k = 0; k < 12; k++) { ctx.fillStyle = (k + Math.floor(t / 200)) % 3 ? "#ffe066" : "#5a3a10"; ctx.fillRect(x + 6 + k * 6, y + 18, 2, 2); }
  } });

  // ---------- шарики и попкорн ----------
  PROPS.balloons = () => mk(28, 56, 14, 55, (P) => {
    P.ell(14, 54, 9, 2, "rgba(0,0,0,0.25)");
    P.r(6, 40, 16, 12, "#2f86d6"); P.r(6, 40, 16, 3, "#ffffff"); P.r(7, 52, 3, 3, "#14161c"); P.r(18, 52, 3, 3, "#14161c");
  }, { solid: [-8, -4, 16, 4], anim: "fn", fx(ctx, t, x, y) {
    const cols = ["#ff6b6b", "#ffe066", "#5cf29a", "#6cc7ff", "#ff8fe0"];
    const pts = [[6, 10], [14, 5], [22, 10], [9, 19], [19, 18]];
    pts.forEach(([bx, by], i) => {
      const sw = Math.round(Math.sin(t / 700 + i) * 2);
      ctx.fillStyle = "#e6e6e6"; for (let k = by + 6; k < 40; k += 2) ctx.fillRect(x + 14 + Math.round(((bx + sw - 14) * (40 - k)) / (40 - by)), y + k, 1, 1);
      ctx.fillStyle = A.shade(cols[i], 0.7); ctx.fillRect(x + bx + sw - 3, y + by - 4, 7, 9);
      ctx.fillStyle = cols[i]; ctx.fillRect(x + bx + sw - 3, y + by - 5, 6, 9); ctx.fillRect(x + bx + sw - 2, y + by - 6, 4, 11);
      ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.fillRect(x + bx + sw - 1, y + by - 4, 1, 2);
    });
  } });
  PROPS.popcorn = () => mk(30, 40, 15, 39, (P) => {
    P.ell(15, 38, 12, 2, "rgba(0,0,0,0.28)");
    P.r(2, 22, 26, 14, "#b01c2e"); for (let k = 0; k < 6; k++) P.r(3 + k * 4, 22, 2, 14, "#ffffff");
    P.r(4, 6, 22, 16, "rgba(200,230,255,0.35)"); P.r(4, 6, 22, 1, "#c9ced8"); P.r(4, 6, 1, 16, "#c9ced8"); P.r(25, 6, 1, 16, "#c9ced8");
    for (let i = 0; i < 26; i++) P.r(5 + ((i * 7) % 19), 13 + ((i * 5) % 8), 2, 2, i % 3 ? "#fff3b0" : "#ffe066");
    P.r(1, 1, 28, 5, "#e04848"); P.r(1, 1, 28, 1, "#ff8a8a");
    A.text(P.ctx, "POP", 9, 1, "#ffffff");
    P.r(4, 36, 3, 3, "#14161c"); P.r(23, 36, 3, 3, "#14161c");
  }, { solid: [-12, -5, 24, 5], light: [0, -20, 26] });
  PROPS.garPole = () => mk(8, 50, 4, 49, (P) => {
    P.ell(4, 48, 3, 1, "rgba(0,0,0,0.25)");
    P.r(3, 4, 2, 45, "#3a3f4a"); P.r(3, 4, 1, 45, "#596075"); P.r(2, 2, 4, 3, "#ffd23f");
  }, { solid: [-2, -2, 4, 2] });
  PROPS.booth = () => mk(34, 40, 17, 39, (P) => { // касса колеса
    P.ell(17, 38, 15, 2, "rgba(0,0,0,0.28)");
    P.r(3, 12, 28, 26, "#f3e6cf"); P.r(3, 12, 2, 26, "#ffffff"); P.r(28, 12, 3, 26, "#d9c8a8");
    P.r(7, 16, 20, 10, "#0b0f1a"); P.r(7, 16, 20, 1, "#3c4252"); P.r(5, 26, 24, 2, "#9a6233");
    for (let k = 0; k < 7; k++) P.r(1 + k * 5, 6, 5, 7, k % 2 ? "#ffffff" : "#e04848");
    P.r(0, 4, 34, 3, "#b01c2e");
    A.text(P.ctx, "КОЛЕСО", 6, 30, "#b01c2e");
  }, { solid: [-14, -6, 28, 6], light: [0, -24, 30] });

  // ---------- доска рекордов ----------
  PROPS.records = () => mk(92, 68, 46, 67, (P) => {
    P.ell(46, 66, 38, 3, "rgba(0,0,0,0.28)");
    P.r(14, 50, 4, 17, "#2b2f3a"); P.r(74, 50, 4, 17, "#2b2f3a");
    P.r(0, 0, 92, 52, "#2b2f3a"); P.r(2, 2, 88, 48, "#0b0f1a");
  }, { solid: [-34, -5, 68, 5], anim: "fn", light: [0, -36, 56], fx(ctx, t, x, y) {
    const hue = (t / 12) % 360;
    ctx.fillStyle = hsl(hue, 90, 60); ctx.fillRect(x + 2, y + 2, 88, 1); ctx.fillRect(x + 2, y + 49, 88, 1);
    A.text(ctx, "РЕКОРДЫ", x + 46 - Math.floor(A.textW("РЕКОРДЫ") / 2), y + 5, hsl(hue, 100, 70));
    const top = (window.City && window.City.funTop) || {};
    const games = [["stack", "БАШНЯ"], ["run", "БЕГУН"], ["snake", "ЗМЕЙКА"], ["whack", "ГЛЮКИ"], ["catch", "БИТЫ"]];
    games.forEach(([id, lab], i) => {
      const r = top[id];
      const yy = y + 13 + i * 7;
      A.text(ctx, lab, x + 5, yy, (A.FUN_CAB[id] && A.shade(A.FUN_CAB[id].col, 1.5)) || "#ffffff");
      const v = r ? String(r.nick || "").toUpperCase().slice(0, 8) + " " + r.score : "...";
      const w = A.textW(v);
      A.text(ctx, v, x + 87 - w, yy, r ? "#ffe066" : "#596075");
    });
    if (Math.floor(t / 300) % 5 === 0) { ctx.fillStyle = "#ffffff"; ctx.fillRect(x + 80, y + 4, 1, 3); ctx.fillRect(x + 79, y + 5, 3, 1); }
  } });

  // ---------- ворота парка (проходные: столбы ставятся отдельно) ----------
  PROPS.parkArch = () => mk(112, 84, 56, 83, (P) => {
    P.ell(7, 82, 8, 2, "rgba(0,0,0,0.3)"); P.ell(105, 82, 8, 2, "rgba(0,0,0,0.3)");
    [0, 98].forEach((x) => { P.r(x, 22, 14, 61, "#5b2bb0"); P.r(x + 1, 22, 3, 61, "#7a3fe0"); P.r(x + 11, 22, 3, 61, "#3a1a6e"); for (let y = 30; y < 80; y += 10) P.r(x + 4, y, 6, 2, "#ff3df0"); P.r(x - 2, 78, 18, 5, "#3a1a6e"); });
    P.r(0, 8, 112, 18, "#3a1a6e"); P.r(2, 10, 108, 14, "#1f1036"); P.r(0, 8, 112, 1, "#9a6af0");
    P.dome(56, 9, 30, 9, "#3a1a6e"); P.dome(56, 9, 27, 7, "#1f1036");
    P.r(53, 0, 6, 3, "#ffd23f");
  }, { anim: "fn", light: [0, -66, 70], fx(ctx, t, x, y) {
    const hue = (t / 10) % 360;
    ctx.save(); ctx.translate(x + 20, y + 11); ctx.scale(2, 2);
    A.text(ctx, "ЛУНА-ПАРК", 0, 0, hsl(hue, 100, 66), "#000000");
    ctx.restore();
    A.text(ctx, "РАЗГОН", x + 56 - Math.floor(A.textW("РАЗГОН") / 2), y + 3, hsl(hue + 180, 100, 70));
    for (let i = 0; i < 18; i++) { const on = (i + Math.floor(t / 110)) % 3 === 0; ctx.fillStyle = on ? "#ffe066" : "#5a3a10"; ctx.fillRect(x + 3 + i * 6, y + 24, 2, 2); }
  } });

  // ---------- зал игровых автоматов ----------
  B.funHall = () => H.make(208, 112, (P, win, o) => {
    H.flatRoof(P, 2, 20, 204, 14, "#1f2a5a");
    P.r(24, 0, 160, 24, "#14161c"); P.r(26, 2, 156, 20, "#0f1430");
    H.wall(P, 4, 32, 200, 80, "#2a3a7a", { base: "#18224a" });
    // большие витрины: внутри видно автоматы
    [[12, 44], [140, 44]].forEach(([x, y]) => { P.r(x - 1, y - 1, 58, 40, "#14161c"); P.r(x, y, 56, 38, "#10142a"); win.push([x, y, 56, 38]); for (let k = 0; k < 4; k++) { P.r(x + 3 + k * 13, y + 10, 10, 28, ["#1f6fd6", "#d6501f", "#169a52", "#a02fd6"][k]); P.r(x + 4 + k * 13, y + 13, 8, 7, "#0b0f1a"); } });
    H.door(P, 90, 74, 28, 38, "#18224a", { frame: "#6cc7ff", glass: true });
    o.door = { x: 104 };
    o.glow = [[104, 10, 80, "rgba(108,199,255,0.25)"]];
    o.anim = function (ctx, t, ox, oy) {
      const hue = (t / 14) % 360;
      ctx.save(); ctx.translate(ox + 34, oy + 5); ctx.scale(2, 2);
      A.text(ctx, "АВТОМАТЫ", 0, 0, hsl(hue, 100, 66), "#000000");
      ctx.restore();
      for (let i = 0; i < 26; i++) { const on = (i + Math.floor(t / 130)) % 4 === 0; ctx.fillStyle = on ? "#6cc7ff" : "#1f2a5a"; ctx.fillRect(ox + 27 + i * 6, oy + 2, 2, 2); ctx.fillStyle = (i + Math.floor(t / 130)) % 4 === 2 ? "#ff3df0" : "#1f2a5a"; ctx.fillRect(ox + 27 + i * 6, oy + 20, 2, 2); }
      [[12, 44], [140, 44]].forEach(([x, y], w) => { for (let k = 0; k < 4; k++) { const f = Math.floor(t / 160 + k * 3 + w); ctx.fillStyle = hsl((f * 47 + k * 90) % 360, 90, 60); ctx.fillRect(ox + x + 5 + k * 13 + (f % 5), oy + y + 14 + (f % 4), 2, 2); } });
    };
  });

  // ---------- колесо обозрения: неподвижная часть (опоры, обод, площадка) ----------
  A.wheel = (function () {
    const R = 96, PAD = 16, W = R * 2 + PAD * 2, HUB = 124, Hh = R + HUB + PAD + 4;
    // холст: центр колеса в (W/2, PAD + R), низ опор на HUB ниже центра
    const c = A.cnv(W, Hh), P = A.painter(c.getContext("2d"));
    const cx = W / 2, cy = PAD + R;
    // обод: два кольца
    for (let a = 0; a < 720; a++) {
      const r = (a / 720) * Math.PI * 2;
      P.r(cx + Math.cos(r) * R - 1, cy + Math.sin(r) * R - 1, 2, 2, "#c9ced8");
      P.p(cx + Math.cos(r) * (R - 7), cy + Math.sin(r) * (R - 7), "#8a91a1");
    }
    // опоры: буква А с перекладинами
    const foot = HUB, legs = [[-58, foot], [58, foot]];
    legs.forEach(([dx, dy]) => { for (let k = -2; k <= 2; k++) P.line(cx + k, cy, cx + dx + k, cy + dy, k === -2 ? "#8a91a1" : k === 2 ? "#3a3f4a" : "#596075"); });
    for (let y = 30; y < foot; y += 22) { const w = Math.round((y / foot) * 58); P.r(cx - w, cy + y, w * 2, 2, "#3a3f4a"); P.line(cx - w, cy + y, cx + w, cy + y + 20 > cy + foot ? cy + y : cy + y + 20, "#3a3f4a"); }
    // площадка посадки
    P.r(cx - 70, cy + foot - 6, 140, 8, "#6a4020"); P.r(cx - 70, cy + foot - 6, 140, 2, "#bd8148");
    for (let k = 0; k < 14; k++) P.r(cx - 68 + k * 10, cy + foot - 4, 1, 6, "#4a2c14");
    return { c, R, cx, cy, foot, W, H: Hh };
  })();
})();
