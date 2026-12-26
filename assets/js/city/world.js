// Город Памятьвиль: карта. Районы по месяцам курса, дороги-дорожки платы, река данных,
// 12 зданий уроков, домики учеников, закрытые районы будущих сезонов, спрятанные биты.
// Координаты в тайлах (16 px). Здание ставится левым краем x и низом y (по границе тайла).
(function () {
  "use strict";
  const A = window.CityArt, B = A.B, T = A.T;
  const W = 100, H = 120;

  window.CityWorld = { build };

  function build() {
    const ground = new Array(W * H).fill("g");
    const block = new Uint8Array(W * H); // 1: нельзя пройти
    const objs = []; // всё, что рисуется с сортировкой по низу
    const hot = []; // точки, с которыми можно поговорить или нажать
    const lanes = []; // дороги для бегущих пакетов
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? undefined : ground[y * W + x]);
    const fill = (x0, y0, x1, y1, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x >= 0 && y >= 0 && x < W && y < H) ground[y * W + x] = k; };
    const road = (x0, y0, x1, y1) => { fill(x0, y0, x1, y1, "r"); lanes.push(x1 - x0 > y1 - y0 ? { x0: x0 * T, x1: (x1 + 1) * T, y: (y0 + 1) * T, h: true } : { y0: y0 * T, y1: (y1 + 1) * T, x: (x0 + 1) * T, h: false }); };
    const solidRect = (x, y, w, h) => {
      for (let ty = Math.floor(y / T); ty <= Math.floor((y + h - 1) / T); ty++)
        for (let tx = Math.floor(x / T); tx <= Math.floor((x + w - 1) / T); tx++) {
          const cx = tx * T + 8, cy = ty * T + 8;
          if (cx >= x && cx < x + w && cy >= y && cy < y + h && tx >= 0 && ty >= 0 && tx < W && ty < H) block[ty * W + tx] = 1;
        }
    };
    const solidTiles = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x >= 0 && y >= 0 && x < W && y < H) block[y * W + x] = 1; };
    const free = (tx, ty) => tx >= 0 && ty >= 0 && tx < W && ty < H && !block[ty * W + tx] && A.WALK[ground[ty * W + tx]];

    // предмет ставится «ногами» в точку (px, py)
    function prop(kind, px, py, arg, extra) {
      const p = A.prop(kind, arg);
      const o = Object.assign({ t: "prop", kind, img: p, x: px, y: py, base: py, anim: p.anim, light: p.light }, extra || {});
      objs.push(o);
      if (p.solid && !(extra && extra.walk)) {
        const [sx, sy, sw, sh] = p.solid;
        const tx = Math.floor(px / T), ty = Math.floor((py - 1) / T);
        if (sw <= 16) block[ty * W + tx] = 1; else solidRect(px + sx, py + sy - 4, sw, sh + 4);
      }
      return o;
    }
    // здание: левый край (тайлы), низ (тайлы)
    function building(b, tx, tyBottom, info) {
      const x = Math.round(tx * T), y = tyBottom * T - b.h;
      const o = Object.assign({ t: "bld", b, img: b, x, y, base: tyBottom * T, w: b.w, h: b.h }, info || {});
      objs.push(o);
      const skip = Math.min(Math.round(b.h * 0.3), 40);
      solidRect(x + 2, y + skip, b.w - 4, b.h - skip);
      if (info && (info.lesson || info.url || info.home || info.talk)) {
        hot.push(Object.assign({ kind: "door", x: x + b.door.x, y: tyBottom * T + 6, r: 22, bld: o }, info));
      }
      return o;
    }

    // ---------- земля ----------
    fill(0, 0, W - 1, 15, "x"); // север: будущие районы
    fill(0, 16, W - 1, 18, "w"); // река данных
    fill(0, 19, 15, H - 1, "x"); // запад
    fill(0, 19, 8, 54, "w"); // море у Сетевого порта
    fill(83, 48, W - 1, H - 1, "x"); // юго-восток: Офисный район
    fill(64, 19, 99, 47, "b"); // Процессорск на плате
    // Центр: площадь и дорожки
    fill(33, 26, 48, 39, "P");
    road(17, 32, 32, 33); road(49, 32, 95, 33);
    road(40, 19, 41, 25); road(40, 40, 41, 90);
    road(80, 19, 81, 31); road(80, 34, 81, 47);
    fill(40, 16, 41, 18, "B"); fill(80, 16, 81, 18, "B"); fill(22, 16, 23, 18, "B");
    fill(22, 19, 23, 31, "p");
    // Драйверная улица: главная улица, тротуары, улицы класса
    fill(17, 60, 82, 60, "p"); road(17, 61, 39, 62); road(42, 61, 82, 62); fill(17, 63, 82, 63, "p");
    fill(17, 71, 39, 72, "p"); fill(42, 71, 82, 72, "p");
    fill(17, 79, 39, 80, "p"); fill(42, 79, 82, 80, "p");
    fill(17, 90, 82, 91, "p");
    // Луна-парк «Разгон»: аллеи и площадка у колеса
    fill(40, 92, 41, 118, "P"); fill(18, 99, 81, 100, "P"); fill(19, 112, 37, 118, "P"); fill(42, 113, 81, 116, "P");
    // клумбы и цветы
    [[30, 20], [31, 20], [57, 22], [58, 22], [36, 42], [37, 42], [44, 42], [45, 42], [20, 66], [21, 66], [60, 66], [61, 66], [74, 88], [75, 88], [26, 88], [27, 88]].forEach(([x, y]) => { if (at(x, y) === "g") ground[y * W + x] = "f"; });

    // ---------- районы ----------
    const districts = [
      { id: "center", name: "Центр Памятьвиля", month: 1, open: true, x0: 16, y0: 19, x1: 63, y1: 47 },
      { id: "proc", name: "Процессорск", month: 2, open: true, x0: 64, y0: 19, x1: 99, y1: 47 },
      { id: "drv", name: "Драйверная улица", month: 3, open: true, x0: 16, y0: 48, x1: 82, y1: 91 },
      { id: "park", name: "Луна-парк «Разгон»", sub: "Игры, рекорды и Гигаколесо", open: true, x0: 16, y0: 92, x1: 82, y1: 119 },
      { id: "pixel", name: "Пиксельный квартал", month: 4, x0: 0, y0: 55, x1: 15, y1: 91, teaser: "pixel", tx: 1, ty: 80, gate: [16, 71.5] },
      { id: "net", name: "Сетевой порт", month: 5, x0: 0, y0: 19, x1: 15, y1: 54, teaser: "port", tx: 9, ty: 44, gate: [16, 32.5] },
      { id: "cloud", name: "Облачная гора", month: 6, x0: 0, y0: 0, x1: 33, y1: 15, teaser: "mountain", tx: 1, ty: 15, gate: [22.5, 16] },
      { id: "fort", name: "Крепость Файрвол", month: 7, x0: 67, y0: 0, x1: 99, y1: 15, teaser: "fort", tx: 70, ty: 15, gate: [80.5, 16] },
      { id: "office", name: "Офисный район", month: 8, x0: 83, y0: 48, x1: 99, y1: 91, teaser: "office", tx: 84, ty: 86, gate: [83, 61.5] },
      { id: "neuro", name: "Нейрополис", month: 9, x0: 34, y0: 0, x1: 66, y1: 15, teaser: "neuro", tx: 36, ty: 15, gate: [40.5, 16] },
    ];
    districts.forEach((d) => {
      if (d.open) return;
      const tb = B.teaser(d.teaser);
      objs.push({ t: "bld", b: tb, img: tb, x: d.tx * T, y: d.ty * T - tb.h, base: d.ty * T, w: tb.w, h: tb.h, locked: true, district: d });
    });

    // ---------- Центр: здания уроков 1–4 ----------
    const L = (n) => (window.COURSE || []).flatMap((m) => m.lessons).find((l) => l.n === n) || { n, title: "" };
    const lessonUrl = (n) => (L(n).file ? L(n).file : null);
    building(B.museum(), 19, 31, { lesson: 1, label: "Музей комплектующих", url: "notes/01.html", sub: "Урок 1 · " + L(1).title });
    building(B.byteHouse(), 50, 31, { lesson: 2, label: "Дом семьи Байт", url: lessonUrl(2), sub: "Урок 2 · " + L(2).title });
    building(B.cpuTower(), 19, 46, { lesson: 3, label: "Процессорная башня", url: lessonUrl(3), sub: "Урок 3 · " + L(3).title });
    building(B.ramHouse(), 27.5, 46, { label: "RAM-дом", talk: "ram" });
    building(B.hdd(), 50, 45, { lesson: 4, label: "Дисковый склад", url: lessonUrl(4), sub: "Урок 4 · " + L(4).title });

    // площадь: фонтан, памятник чемпиону, доска объявлений, скамейки
    prop("fountain", 656, 540, null, { hotKind: "fountain" });
    solidRect(632, 510, 48, 32);
    const statue = { t: "statue", x: 584, y: 552, base: 552, champ: null };
    objs.push(statue); solidRect(570, 536, 28, 16);
    hot.push({ kind: "statue", x: 584, y: 560, r: 22 });
    prop("billboard", 736, 470);
    hot.push({ kind: "board", x: 736, y: 476, r: 26 });
    prop("bench", 600, 444); prop("bench", 712, 444); prop("bench", 600, 628); prop("bench", 712, 628);
    [[544, 424], [768, 424], [544, 636], [768, 636], [624, 420], [688, 420]].forEach(([x, y]) => prop("lamp", x, y));
    prop("flowerbed", 560, 584); prop("flowerbed", 752, 584);
    // Новый год: ёлка с подарками на площади (с 15 декабря по 15 января)
    const now = new Date(), mo = now.getMonth(), dd = now.getDate();
    const winter = (mo === 11 && dd >= 15) || (mo === 0 && dd <= 15);
    if (winter) { prop("xmasTree", 728, 560); hot.push({ kind: "gift", x: 728, y: 572, r: 24 }); }

    // ---------- Процессорск: уроки 5–8 ----------
    building(B.factory(), 66, 31, { lesson: 5, label: "Сборочный цех", url: lessonUrl(5), sub: "Урок 5 · " + L(5).title });
    building(B.bios(), 84, 31, { lesson: 6, label: "Башня BIOS", url: lessonUrl(6), sub: "Урок 6 · " + L(6).title });
    building(B.parts(), 65, 46, { lesson: 7, label: "Склад разделов", url: lessonUrl(7), sub: "Урок 7 · " + L(7).title });
    building(B.setup(), 84, 46, { lesson: 8, label: "Установочный центр", url: lessonUrl(8), sub: "Урок 8 · " + L(8).title });
    [[1240, 380, "#2f5fb0"], [1256, 404, "#b02f4a"], [1240, 430, "#2f8a5f"], [1460, 330, "#2f5fb0"], [1484, 352, "#b02f4a"], [1508, 330, "#2f8a5f"], [1532, 356, "#e0a020"],
      [1520, 400, "#2f5fb0"], [1544, 424, "#b02f4a"], [1500, 470, "#2f8a5f"], [1250, 700, "#e0a020"], [1310, 600, "#2f5fb0"], [1530, 640, "#b02f4a"], [1540, 700, "#2f8a5f"]].forEach(([x, y, c]) => prop("capacitor", x, y, c));
    [[1090, 590], [1180, 590], [1440, 590], [1520, 580]].forEach(([x, y]) => prop("chip", x, y));
    [[1560, 470], [1576, 500]].forEach(([x, y]) => prop("rack", x, y));
    prop("antenna", 1580, 560);
    [[1080, 506], [1200, 506], [1360, 506], [1470, 506], [1104, 560], [1460, 560]].forEach(([x, y]) => prop("lamp", x, y));

    // ---------- Драйверная улица: уроки 9–12 ----------
    building(B.kernel(), 19, 60, { lesson: 9, label: "Дворец Ядра", url: lessonUrl(9), sub: "Урок 9 · " + L(9).title });
    building(B.embassy(), 44, 60, { lesson: 11, label: "Посольство четырёх миров", url: lessonUrl(11), sub: "Урок 11 · " + L(11).title });
    building(B.folder("C:\\", true), 58.5, 60, { lesson: 10, label: "Папка C:\\", url: lessonUrl(10), sub: "Урок 10 · " + L(10).title });
    building(B.arcadeHall(), 70, 60, { lesson: 12, label: "Аркада Джоя", url: lessonUrl(12), sub: "Урок 12 · " + L(12).title });
    prop("kiosk", 1076, 1010); hot.push({ kind: "kiosk", x: 1076, y: 1016, r: 22 });
    prop("arcade", 1150, 974); hot.push({ kind: "arcade", x: 1150, y: 982, r: 20 });
    prop("arcade", 1272, 974); hot.push({ kind: "arcade", x: 1272, y: 982, r: 20 });
    [[500, 950], [690, 950], [930, 950], [1310, 950], [360, 1010], [600, 1010], [880, 1010], [1180, 1010]].forEach(([x, y]) => prop("lamp", x, y));

    // дома учеников: два ряда по улицам класса
    const studs = (window.STUDENTS || []).filter((s) => !s.teacher);
    const slots = [];
    [71, 79].forEach((by) => [18, 25, 32, 43, 49.5, 56, 62.5, 69, 75.5].forEach((x) => slots.push([x, by])));
    const houses = [];
    studs.forEach((s, i) => {
      const sl = slots[i];
      if (!sl) return;
      const b = B.house(s.color || "#8fdcff", 11 + i * 7, !!s.moved);
      const o = building(b, sl[0], sl[1], { home: s.id, label: "Дом: " + s.nick, student: s, moved: !!s.moved });
      prop("mailbox", Math.round(sl[0] * T) + 74, sl[1] * T + 14, s.moved ? "#9aa0ad" : s.color || "#8fdcff");
      hot.push({ kind: "mailbox", x: Math.round(sl[0] * T) + 74, y: sl[1] * T + 18, r: 14, student: s });
      houses.push({ s, o, moved: !!s.moved, door: [Math.round(sl[0] * T) + b.door.x, sl[1] * T + 12] });
    });
    // свободные участки
    slots.slice(studs.length).forEach(([x, by], i) => {
      prop("sign", Math.round(x * T) + 40, by * T - 20);
      hot.push({ kind: "lot", x: Math.round(x * T) + 40, y: by * T - 14, r: 22 });
      prop("crate", Math.round(x * T) + 18, by * T - 26); prop("cone", Math.round(x * T) + 62, by * T - 14);
    });
    // школа
    const school = building(B.school(), 43, 90, { label: "Школа сисадминов", talk: "school" });
    // парк с Корзиной
    prop("bin", 300, 1400); hot.push({ kind: "bin", x: 300, y: 1406, r: 20 });
    prop("bench", 340, 1400); prop("bench", 470, 1420); prop("lamp", 380, 1390); prop("lamp", 560, 1390);
    prop("treePink", 290, 1340, 31); prop("treePink", 520, 1350, 32); prop("tree", 600, 1430, 33); prop("tree", 860, 1360, 34);
    prop("treeLed", 1000, 1380, 35); prop("treeBlue", 1120, 1420, 36); prop("bushBerry", 1240, 1400, 37); prop("tree", 1290, 1360, 38);

    // ---------- Луна-парк «Разгон» ----------
    prop("parkArch", 656, 1520, null, { walk: true });
    solidTiles(37, 94, 37, 94); solidTiles(44, 94, 44, 94);
    // Гигаколесо: центр (448, 1732), низ опор 1856
    const wheel = { t: "wheel", x: 448, y: 1856, base: 1856, ang: 0, box: [448 - 116, 1856 - 236, 232, 244] };
    objs.push(wheel);
    solidRect(448 - 70, 1844, 140, 8);
    hot.push({ kind: "wheel", x: 448, y: 1876, r: 30 });
    prop("booth", 548, 1872); hot.push({ kind: "wheel", x: 548, y: 1880, r: 20 });
    // зал игровых автоматов и автоматы у входа
    building(B.funHall(), 47, 112, { label: "Зал игровых автоматов", talk: "funhall" });
    [["stack", 772], ["run", 808], ["snake", 904], ["whack", 940], ["catch", 976]].forEach(([g, x]) => { prop("funCab", x, 1830, g); hot.push({ kind: "fun", game: g, x, y: 1840, r: 17 }); });
    prop("records", 1084, 1814); hot.push({ kind: "records", x: 1084, y: 1824, r: 30 });
    prop("carousel", 1236, 1852); hot.push({ kind: "carousel", x: 1236, y: 1862, r: 34 });
    prop("balloons", 904, 1644); hot.push({ kind: "balloons", x: 904, y: 1652, r: 18 });
    prop("popcorn", 560, 1644); hot.push({ kind: "popcorn", x: 560, y: 1652, r: 18 });
    // гирлянды над аллеями: столбы, между ними провода с лампочками
    const strings = [];
    const poles = [[624, 1560], [688, 1560], [624, 1700], [688, 1700], [624, 1840], [688, 1840], [320, 1580], [480, 1580], [840, 1580], [1000, 1580], [1160, 1580], [1290, 1580]];
    poles.forEach(([x, y]) => prop("garPole", x, y, null, { walk: true }));
    [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [2, 3], [4, 5], [6, 7], [7, 0], [1, 8], [8, 9], [9, 10], [10, 11]].forEach(([a, b]) => strings.push([poles[a][0], poles[a][1] - 46, poles[b][0], poles[b][1] - 46]));
    prop("bench", 560, 1730); prop("bench", 752, 1730); prop("bench", 1000, 1730); prop("bench", 1160, 1680);
    [[592, 1620], [720, 1620], [592, 1780], [720, 1780], [300, 1640], [1310, 1640], [1100, 1880], [1320, 1820]].forEach(([x, y]) => prop("lamp", x, y));
    [[290, 1720, "treeLed"], [300, 1890, "treePink"], [1300, 1720, "treeBlue"], [1180, 1760, "tree"], [1320, 1900, "treeLed"], [740, 1900, "bush"], [1010, 1900, "bushBerry"], [620, 1900, "treePink"]].forEach(([x, y, k], i) => prop(k, x, y, 60 + i));

    // ---------- деревья и кусты ----------
    const R = A.rng(20261226);
    function scatter(x0, y0, x1, y1, n, kinds) {
      for (let i = 0, tries = 0; i < n && tries < n * 30; tries++) {
        const tx = x0 + Math.floor(R() * (x1 - x0 + 1)), ty = y0 + Math.floor(R() * (y1 - y0 + 1));
        if (!free(tx, ty) || ground[ty * W + tx] !== "g" && ground[ty * W + tx] !== "f" && ground[ty * W + tx] !== "b") continue;
        // не ставим вплотную к дверям и дорогам
        let near = false;
        for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) { const k = at(tx + dx, ty + dy); if (k === "r" || k === "P" || k === "p" || k === "B" || block[(ty + dy) * W + tx + dx]) near = true; }
        if (near) continue;
        if (hot.some((h) => Math.abs(h.x - (tx * T + 8)) < 30 && Math.abs(h.y - (ty * T + 14)) < 30)) continue;
        const kind = kinds[Math.floor(R() * kinds.length)];
        prop(kind, tx * T + 8, ty * T + 14, 100 + i);
        i++;
      }
    }
    scatter(17, 19, 38, 23, 9, ["tree", "tree", "pine", "bush"]);
    scatter(43, 19, 63, 24, 9, ["tree", "treeLed", "bush", "bushBerry"]);
    scatter(17, 34, 32, 36, 3, ["bush", "tree"]);
    scatter(49, 34, 63, 37, 4, ["tree", "bush", "treeLed"]);
    scatter(17, 48, 39, 50, 5, ["tree", "pine", "bush"]);
    scatter(42, 48, 82, 51, 8, ["tree", "bush", "treePink", "treeBlue"]);
    scatter(17, 64, 82, 69, 12, ["tree", "bush", "bushBerry", "treePink"]);
    scatter(17, 81, 39, 88, 8, ["tree", "pine", "bush"]);
    scatter(56, 81, 82, 88, 9, ["tree", "treeLed", "bush"]);
    scatter(64, 19, 99, 22, 6, ["treeBlue", "bush"]);

    // ---------- граница закрытых районов: забор и таблички ----------
    for (let y = 19; y < H; y += 2) if (at(17, y) !== "r" && at(17, y) !== "p") prop("post", 16 * T + 8, y * T + 14, null, { walk: true });
    for (let y = 48; y < H; y += 2) prop("post", 83 * T + 8, y * T + 14, null, { walk: true });
    for (let x = 84; x < W; x += 2) prop("post", x * T + 8, 48 * T + 6, null, { walk: true });
    solidTiles(83, 48, 83, H - 1); solidTiles(84, 48, 99, 48);
    districts.filter((d) => d.gate).forEach((d) => {
      const [gx, gy] = d.gate;
      const px = gx * T + (gx % 1 ? 0 : 8), py = gy * T + (gy % 1 ? 0 : 8);
      prop("barrier", px, py + 6, null, { walk: true });
      hot.push({ kind: "gate", x: px, y: py + 12, r: 28, district: d });
    });
    solidTiles(40, 16, 41, 16); solidTiles(80, 16, 81, 16); solidTiles(22, 16, 23, 16);

    // ---------- спрятанные биты ----------
    const bits = [
      { id: 1, x: 22 * T, y: 20 * T + 8, hint: "за Музеем, у самой реки" },
      { id: 2, bin: true, hint: "в Корзине в парке у школы: удалённое можно восстановить" },
      { id: 3, x: 62 * T + 8, y: 24 * T, hint: "под диодными деревьями за Домом семьи Байт" },
      { id: 4, x: 98 * T, y: 26 * T + 8, hint: "в Процессорске, среди конденсаторов за Башней BIOS" },
      { id: 5, term: true, hint: "в терминале: скрытые файлы видно командой ls -a" },
      { id: 6, glitch: true, hint: "у Глюка: он любит загадки" },
      { id: 7, x: 17 * T + 8, y: 34 * T + 10, hint: "у западной заставы, где дорога упирается в забор" },
      { id: 8, x: 82 * T + 4, y: 53 * T, hint: "за Аркадой Джоя, в углу у забора" },
    ];

    // проверяем, что спрятанные биты не попали в стену
    bits.forEach((b) => { if (b.x != null) { const tx = Math.floor(b.x / T), ty = Math.floor((b.y - 2) / T); block[ty * W + tx] = 0; if (!A.WALK[ground[ty * W + tx]]) ground[ty * W + tx] = "g"; } });
    // земля без прохода
    for (let i = 0; i < W * H; i++) if (!A.WALK[ground[i]]) block[i] = 1;

    return { W, H, T, ground, block, objs, hot, lanes, districts, bits, houses, statue, school, at, free, winter, wheel, strings };
  }
})();
