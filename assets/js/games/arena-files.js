// Урок 10 «Файлы, пути, командная строка»: два новых движка арены и виртуальный диск.
// Подключается после arena.js (и после arena-battle.js, если нужна фаза embed в битве).
//
// ---------- Виртуальный диск: Arena.vfs ----------
// Описание дерева: { "C:": { "Users": { "Бит": { "Документы": { "реферат.docx": 24576 } } } } }
//   объект = папка, число = файл такого размера в байтах, строка = текстовый файл с этим текстом.
//   "AppData|h" — скрытая папка или файл (видны в dir /a и с галочкой «скрытые элементы»).
//
// ---------- kind "pathquest": Лабиринт путей ----------
// Папки это комнаты подземелья, подпапки двери, файлы предметы. Сверху адресная строка, как в Проводнике.
// Уровень: { fs, quests: [...], ext: true|false (показывать расширения), hidden: true (есть кнопка «скрытые»),
//            map: true|false (карта посещённых папок), start: "C:\\" }
// квесты:
//   { mode: "fetch", path: "C:\\...\\файл.ext", from: "C:\\...", rel: true, say }  дойди и возьми файл.
//        rel: показать путь относительно from (точки-точки). Без path: найди файл по описанию say + name.
//   { mode: "find", name: "дневник.txt", say, then: "abs" }  найди файл по подсказке, потом собери его путь.
//   { mode: "build", path: "C:\\...\\файл", from: "C:\\...", rel: true, decoys: [...], say }  собери путь из плиток.
//
// ---------- kind "terminal": командная строка ----------
// Уровень: { fs, cwd, chips: ["dir", "cd ", ...], missions: [{ title, say, fs, cwd, goals: [...], protect: [...], done }] }
// цели (проверяются после каждой команды):
//   { t, hint, cwd: путь } | { ran: "dir", arg: "/a" } | { exists: путь } | { missing: путь } | { isDir: путь }
//   { has: путь, text: "..." } | { read: путь } | { count: папка, ext: ".tmp", n: 0 } | { min: папка, ext: ".jpg", n: 3 }
// protect: [{ path, why }] если команда удалит или испортит этот файл, команда откатывается, минус жизнь.
//
// В битве (arena-battle.js): фаза { type: "embed", kind: "terminal"|"pathquest", intro, task, ...поля уровня }.
(function () {
  const A = window.Arena;
  if (!A || !A.kinds) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const lc = (s) => String(s).toLowerCase().replace(/ё/g, "е");
  const SND = A.sound;
  const tone = (...a) => { try { if (SND && SND.tone && SND.on) SND.tone(...a); } catch (e) { /* звук не обязателен */ } };
  const FX = {
    key: () => tone(1600 + Math.random() * 600, 0.012, "square", 0.02),
    enter: () => { tone(700, 0.03, "square", 0.03); tone(1000, 0.04, "square", 0.025, 0, 0.03); },
    err: () => tone(160, 0.18, "sawtooth", 0.05, 90),
    goal: () => [784, 988, 1319].forEach((f, i) => tone(f, 0.09, "square", 0.04, 0, i * 0.07)),
    door: () => { tone(220, 0.12, "triangle", 0.05, 440); tone(660, 0.08, "triangle", 0.03, 0, 0.1); },
    up: () => tone(520, 0.14, "triangle", 0.05, 260),
    take: () => { tone(880, 0.06, "square", 0.04); tone(1320, 0.12, "square", 0.04, 0, 0.06); },
    chip: (n) => tone(500 * Math.pow(1.08, n || 0), 0.04, "square", 0.03),
    undo: () => tone(300, 0.3, "sine", 0.05, 900),
  };
  const fx = (n, a) => { try { if (SND && SND.on && FX[n]) FX[n](a); } catch (e) { /* ничего */ } };

  // ================================================================
  // Виртуальный диск
  // ================================================================
  const V = (A.vfs = {});
  function mk(name, spec, parent) {
    let hidden = false;
    if (name.endsWith("|h")) { hidden = true; name = name.slice(0, -2); }
    if (spec && typeof spec === "object") {
      const d = { d: true, name, hidden, parent, kids: {} };
      for (const k of Object.keys(spec)) { const n = mk(k, spec[k], d); d.kids[lc(n.name)] = n; }
      return d;
    }
    const f = { d: false, name, hidden, parent };
    if (typeof spec === "string") { f.text = spec; f.size = Math.max(1, new Blob([spec]).size); }
    else f.size = Number(spec) || 0;
    return f;
  }
  V.build = (spec) => mk("", spec, null);
  V.clone = function (n, parent) {
    const c = Object.assign({}, n, { parent: parent || null });
    if (n.d) { c.kids = {}; for (const k of Object.keys(n.kids)) c.kids[k] = V.clone(n.kids[k], c); }
    return c;
  };
  V.path = function (n) {
    const parts = [];
    for (let x = n; x && x.parent; x = x.parent) parts.unshift(x.name);
    if (!parts.length) return "\\";
    return parts.length === 1 ? parts[0] + "\\" : parts.join("\\");
  };
  V.driveOf = (n) => { let x = n; while (x.parent && x.parent.parent) x = x.parent; return x; };
  // Разбор пути: возвращает { node, parent, leaf } (node null, если не найден)
  V.walk = function (root, cwd, p) {
    p = String(p == null ? "" : p).trim().replace(/^"(.*)"$/, "$1").replace(/\//g, "\\");
    let cur = cwd;
    const m = p.match(/^([a-zA-Z]):(.*)$/);
    if (m) {
      const drv = root.kids[lc(m[1] + ":")];
      if (!drv) return { node: null, parent: null, leaf: p, bad: "drive" };
      cur = drv; p = m[2];
      if (!p.startsWith("\\") && cwd && V.driveOf(cwd) === drv) cur = cwd;
    } else if (p.startsWith("\\")) cur = V.driveOf(cwd);
    const parts = p.split("\\").filter((x) => x !== "" && x !== ".");
    let parent = null, leaf = "";
    for (let i = 0; i < parts.length; i++) {
      const s = parts[i];
      if (s === "..") { if (cur.parent && cur.parent.parent) cur = cur.parent; continue; }
      if (!cur || !cur.d) return { node: null, parent: null, leaf: s };
      const nx = cur.kids[lc(s)];
      if (i === parts.length - 1) { parent = cur; leaf = s; return { node: nx || null, parent, leaf }; }
      if (!nx) return { node: null, parent: null, leaf: s, missingDir: s };
      cur = nx;
    }
    return { node: cur, parent: cur.parent, leaf: cur.name };
  };
  V.get = (root, path) => V.walk(root, root, path).node;
  V.wild = function (pat) {
    if (pat === "*.*" || pat === "*") return () => true;
    const re = new RegExp("^" + lc(pat).replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$");
    return (name) => re.test(lc(name));
  };
  V.ext = (name) => { const i = name.lastIndexOf("."); return i > 0 ? lc(name.slice(i)) : ""; };
  V.size = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  // относительный путь от папки a до узла b
  V.rel = function (a, b) {
    const up = (n) => { const r = []; for (let x = n; x; x = x.parent) r.unshift(x); return r; };
    const pa = up(a), pb = up(b);
    let i = 0;
    while (i < pa.length && i < pb.length && pa[i] === pb[i]) i++;
    const out = [];
    for (let k = i; k < pa.length; k++) out.push("..");
    for (let k = i; k < pb.length; k++) out.push(pb[k].name);
    return out.join("\\") || ".";
  };

  const ICON = {
    ".txt": "📄", ".docx": "📝", ".doc": "📝", ".pdf": "📕", ".xlsx": "📊", ".pptx": "📽", ".jpg": "🖼", ".jpeg": "🖼", ".png": "🖼", ".gif": "🖼",
    ".bmp": "🖼", ".mp3": "🎵", ".wav": "🎵", ".mp4": "🎬", ".avi": "🎬", ".mkv": "🎬", ".exe": "⚙", ".msi": "⚙", ".bat": "⚙", ".cmd": "⚙",
    ".scr": "⚙", ".zip": "📦", ".rar": "📦", ".7z": "📦", ".dll": "🧩", ".sys": "🧩", ".dat": "💾", ".sav": "💾", ".ini": "🔧", ".lnk": "↗",
    ".tmp": "🗑", ".log": "📃", ".html": "🌐", ".py": "🐍", ".iso": "💿",
  };
  V.icon = (n) => (n.d ? "📁" : ICON[V.ext(n.name)] || "📄");
  const STAMP = "11.12.2026  10:00";

  // ================================================================
  // Командная строка: интерпретатор команд над виртуальным диском
  // ================================================================
  function Shell(root, cwd) {
    const sh = { root, cwd, log: [], read: new Set(), ran: [] };
    const out = [];
    const say = (t) => out.push(t == null ? "" : String(t));
    const NOPATH = "Системе не удается найти указанный путь.";
    const NOFILE = "Не удается найти указанный файл.";
    const where = (p) => V.walk(sh.root, sh.cwd, p);

    function tokens(line) {
      const t = [];
      line.replace(/"([^"]*)"|(\S+)/g, (m, q, w) => { t.push(q != null ? q : w); return m; });
      return t;
    }
    function listFiles(dir, pat, all) {
      const ok = V.wild(pat || "*");
      return Object.values(dir.kids).filter((n) => !n.d && ok(n.name) && (all || !n.hidden));
    }
    // источник для copy/move/del: файл или маска в папке
    function sources(p) {
      const w = where(p);
      if (w.node && w.node.d) return { dir: w.node, files: listFiles(w.node, "*"), pat: "*" };
      if (/[*?]/.test(w.leaf || "") && w.parent) return { dir: w.parent, files: listFiles(w.parent, w.leaf), pat: w.leaf };
      if (w.node) return { dir: w.node.parent, files: [w.node], pat: w.node.name };
      return null;
    }
    function put(dir, file, name) {
      const c = V.clone(file, dir);
      c.name = name || file.name;
      dir.kids[lc(c.name)] = c;
      return c;
    }
    function remove(n) { delete n.parent.kids[lc(n.name)]; }

    const CMD = {
      help() {
        say("Команды этой командной строки:");
        [["CD", "показать или сменить текущую папку (CD .. на уровень вверх, CD \\ в корень)"], ["DIR", "список файлов и папок (DIR /A со скрытыми)"],
          ["MKDIR (MD)", "создать папку"], ["RMDIR (RD)", "удалить пустую папку (RD /S вместе с содержимым)"], ["COPY", "копировать файлы"],
          ["MOVE", "переместить файлы или переименовать папку"], ["REN", "переименовать файл"], ["DEL", "удалить файлы (мимо Корзины!)"],
          ["TYPE", "показать содержимое текстового файла"], ["TREE", "дерево папок (TREE /F с файлами)"], ["ECHO", "вывести текст (ECHO текст > файл.txt запишет в файл)"],
          ["CLS", "очистить экран"], ["WHOAMI", "кто я"], ["VER", "версия Windows"], ["HELP", "этот список"]].forEach(([c, d]) => say(c.padEnd(12) + d));
        say("Подсказка: Tab дописывает имя, стрелка вверх повторяет прошлую команду.");
      },
      cls() { sh.log = []; out.length = 0; sh.cleared = true; },
      cd(a) {
        const args = a.filter((x) => lc(x) !== "/d");
        if (!args.length) { say(V.path(sh.cwd)); return; }
        const w = where(args.join(" "));
        if (!w.node) { say(NOPATH); return false; }
        if (!w.node.d) { say("Неверно задано имя папки."); return false; }
        sh.cwd = w.node;
      },
      dir(a) {
        const all = a.some((x) => /^\/a/i.test(x));
        const args = a.filter((x) => !x.startsWith("/"));
        let dir = sh.cwd, pat = "*";
        if (args.length) {
          const w = where(args.join(" "));
          if (w.node && w.node.d) dir = w.node;
          else if (w.parent && /[*?]/.test(w.leaf)) { dir = w.parent; pat = w.leaf; }
          else if (w.node) { dir = w.node.parent; pat = w.node.name; }
          else { say(w.parent ? "Файл не найден" : NOPATH); return false; }
        }
        const ok = V.wild(pat);
        const items = Object.values(dir.kids).filter((n) => ok(n.name) && (all || !n.hidden)).sort((x, y) => (y.d - x.d) || x.name.localeCompare(y.name, "ru"));
        say(" Том в устройстве " + V.driveOf(dir).name[0] + " имеет метку " + (V.driveOf(dir).name === "C:" ? "Windows" : "Данные"));
        say("");
        say(" Содержимое папки " + V.path(dir));
        say("");
        let nf = 0, nd = 0, bytes = 0;
        if (pat === "*" && dir.parent && dir.parent.parent) { say(STAMP + "    <DIR>          ."); say(STAMP + "    <DIR>          .."); nd += 2; }
        items.forEach((n) => {
          if (n.d) { nd++; say(STAMP + "    <DIR>          " + n.name + (n.hidden ? "   (скрытая)" : "")); }
          else { nf++; bytes += n.size; say(STAMP + V.size(n.size).padStart(18) + " " + n.name + (n.hidden ? "   (скрытый)" : "")); }
        });
        if (!items.length && pat !== "*") { say("Файл не найден"); return; }
        say(String(nf).padStart(16) + " файлов " + V.size(bytes).padStart(14) + " байт");
        say(String(nd).padStart(16) + " папок");
      },
      mkdir(a) {
        if (!a.length) { say("Синтаксис команды: MKDIR имя_папки"); return false; }
        const parts = a.join(" ").replace(/\//g, "\\");
        const w = where(parts);
        if (w.node) { say("Подпапка или файл " + a.join(" ") + " уже существует."); return false; }
        // создаём недостающие папки по пути
        const abs = /^[a-z]:/i.test(parts) || parts.startsWith("\\");
        let cur = abs ? (parts.startsWith("\\") ? V.driveOf(sh.cwd) : sh.root.kids[lc(parts.slice(0, 2))]) : sh.cwd;
        if (!cur) { say(NOPATH); return false; }
        const segs = (abs && !parts.startsWith("\\") ? parts.slice(2) : parts).split("\\").filter((x) => x && x !== ".");
        for (const s of segs) {
          if (s === "..") { if (cur.parent && cur.parent.parent) cur = cur.parent; continue; }
          if (/[<>:"|?*]/.test(s)) { say("Синтаксическая ошибка в имени файла, имени папки или метке тома."); return false; }
          let nx = cur.kids[lc(s)];
          if (!nx) { nx = { d: true, name: s, hidden: false, parent: cur, kids: {} }; cur.kids[lc(s)] = nx; }
          else if (!nx.d) { say("Подпапка или файл " + s + " уже существует."); return false; }
          cur = nx;
        }
      },
      rmdir(a) {
        const s = a.some((x) => lc(x) === "/s");
        const args = a.filter((x) => !x.startsWith("/"));
        if (!args.length) { say("Синтаксис команды: RMDIR имя_папки"); return false; }
        const w = where(args.join(" "));
        if (!w.node) { say(NOFILE); return false; }
        if (!w.node.d) { say("Неверно задано имя папки."); return false; }
        if (!w.node.parent || !w.node.parent.parent) { say("Отказано в доступе."); return false; }
        for (let x = sh.cwd; x; x = x.parent) if (x === w.node) { say("Процесс не может получить доступ к файлу, так как этот файл занят другим процессом."); return false; }
        if (Object.keys(w.node.kids).length && !s) { say("Папка не пуста."); return false; }
        remove(w.node);
      },
      copy(a, move) {
        const args = a.filter((x) => !x.startsWith("/"));
        if (!args.length) { say("Синтаксис команды: " + (move ? "MOVE" : "COPY") + " источник [назначение]"); return false; }
        const src = sources(args[0]);
        if (!src || (!src.files.length && !(move && where(args[0]).node && where(args[0]).node.d))) { say(NOFILE); return false; }
        const dst = args[1] ? where(args.slice(1).join(" ")) : { node: sh.cwd };
        // MOVE папки = переименование/перенос папки
        const sw = where(args[0]);
        if (move && sw.node && sw.node.d) {
          if (!args[1]) { say("Синтаксис команды: MOVE источник назначение"); return false; }
          let tdir, tname;
          if (dst.node && dst.node.d) { tdir = dst.node; tname = sw.node.name; }
          else if (dst.parent) { tdir = dst.parent; tname = dst.leaf; }
          else { say(NOPATH); return false; }
          for (let x = tdir; x; x = x.parent) if (x === sw.node) { say("Невозможно переместить папку внутрь самой себя."); return false; }
          remove(sw.node); sw.node.name = tname; sw.node.parent = tdir; tdir.kids[lc(tname)] = sw.node;
          say("        Перемещено папок:         1.");
          return;
        }
        let tdir = null, tname = null;
        if (dst.node && dst.node.d) tdir = dst.node;
        else if (dst.parent) { tdir = dst.parent; tname = dst.leaf; if (src.files.length > 1 && !/[*?]/.test(tname)) { /* склейка: берём первый */ } }
        else { say(NOPATH); return false; }
        let n = 0;
        for (const f of src.files) {
          let name = tname;
          if (!name || /[*?]/.test(name)) name = name && name.startsWith("*.") ? f.name.replace(/\.[^.]*$/, "") + name.slice(1) : f.name;
          if (tdir === f.parent && lc(name) === lc(f.name)) { say("Файл не может быть скопирован сам в себя."); continue; }
          if (move) { remove(f); f.name = name; f.parent = tdir; tdir.kids[lc(name)] = f; }
          else put(tdir, f, name);
          n++;
          if (src.files.length > 1) say(V.path(src.dir).replace(/\\$/, "") + "\\" + f.name);
        }
        say("        " + (move ? "Перемещено" : "Скопировано") + " файлов:" + String(n).padStart(10) + ".");
        if (!n) return false;
      },
      ren(a) {
        if (a.length < 2) { say("Синтаксис команды: REN старое_имя новое_имя"); return false; }
        const src = sources(a[0]), nn = a[1];
        if (/[\\/]/.test(nn)) { say("Синтаксис команды: REN старое_имя новое_имя (новое имя без пути)"); return false; }
        const w = where(a[0]);
        if (w.node && w.node.d && !/[*?]/.test(a[0])) {
          if (w.node.parent.kids[lc(nn)]) { say("Имя файла уже существует, или не удается найти файл."); return false; }
          remove(w.node); w.node.name = nn; w.node.parent.kids[lc(nn)] = w.node; return;
        }
        if (!src || !src.files.length) { say(NOFILE); return false; }
        for (const f of src.files) {
          const name = nn.startsWith("*.") ? f.name.replace(/\.[^.]*$/, "") + nn.slice(1) : nn;
          if (f.parent.kids[lc(name)] && f.parent.kids[lc(name)] !== f) { say("Имя файла уже существует, или не удается найти файл."); return false; }
          remove(f); f.name = name; f.parent.kids[lc(name)] = f;
        }
      },
      del(a) {
        const args = a.filter((x) => !x.startsWith("/"));
        if (!args.length) { say("Синтаксис команды: DEL имя_файла"); return false; }
        const src = sources(args.join(" "));
        if (!src) { say("Не удается найти " + V.path(sh.cwd).replace(/\\$/, "") + "\\" + args.join(" ")); return false; }
        if (/^\*(\.\*)?$/.test(args.join(" ")) || (where(args.join(" ")).node || {}).d) say(V.path(src.dir).replace(/\\$/, "") + "\\*, Вы уверены [Y(да)/N(нет)]? Y");
        if (!src.files.length) { say("Не удается найти " + args.join(" ")); return false; }
        src.files.forEach(remove);
      },
      type(a) {
        if (!a.length) { say("Синтаксис команды: TYPE имя_файла"); return false; }
        const w = where(a.join(" "));
        if (!w.node) { say(NOFILE); return false; }
        if (w.node.d) { say("Отказано в доступе."); return false; }
        sh.read.add(w.node);
        if (w.node.text != null) w.node.text.split("\n").forEach((l) => say(l));
        else { const e = V.ext(w.node.name); say(e === ".exe" || e === ".dll" ? "MZ\u0090\u0003\u0004\u00ff\u00ff\u00b8 ☺ ▒!This program cannot be run in DOS mode." : "\u2030PNG\u001a\u0004 ▓▒░¤↨◘ IHDR ░▒▓ (это не текст, а двоичный файл)"); }
      },
      tree(a) {
        const files = a.some((x) => lc(x) === "/f");
        const args = a.filter((x) => !x.startsWith("/"));
        const w = args.length ? where(args.join(" ")) : { node: sh.cwd };
        if (!w.node || !w.node.d) { say("Неверный путь - " + args.join(" ")); return false; }
        say("Структура папок");
        say(V.path(w.node));
        const walk = (d, pre) => {
          const kids = Object.values(d.kids).filter((n) => !n.hidden).sort((x, y) => (y.d - x.d) || x.name.localeCompare(y.name, "ru"));
          const dirs = kids.filter((n) => n.d), fl = files ? kids.filter((n) => !n.d) : [];
          fl.forEach((f) => say(pre + (dirs.length ? "│   " : "    ") + f.name));
          if (fl.length && dirs.length) say(pre + "│");
          dirs.forEach((n, i) => { const last = i === dirs.length - 1; say(pre + (last ? "└───" : "├───") + n.name); walk(n, pre + (last ? "    " : "│   ")); });
        };
        walk(w.node, "");
      },
      echo(a, _m, raw) {
        const m = raw.match(/^echo\s?(.*?)\s*(>>?)\s*(.+)$/i);
        if (m) {
          const w = where(m[3]);
          if (!w.parent) { say(NOPATH); return false; }
          if (w.node && w.node.d) { say("Отказано в доступе."); return false; }
          const txt = m[1];
          if (w.node && m[2] === ">>") { w.node.text = (w.node.text || "") + "\n" + txt; w.node.size = new Blob([w.node.text]).size; }
          else { const f = { d: false, name: w.leaf, hidden: false, parent: w.parent, text: txt, size: new Blob([txt]).size }; w.parent.kids[lc(w.leaf)] = f; }
          return;
        }
        say(raw.replace(/^echo\s?/i, "") || "ECHO включен.");
      },
      whoami() { say("pamyatvil\\bit"); },
      ver() { say(""); say("Microsoft Windows [Version 10.0.19044.5737]"); },
      hostname() { say("UCHEBNY-PC"); },
      start(a) { say("(Здесь открылся бы Проводник: " + V.path(a.length ? (where(a.join(" ")).node || sh.cwd) : sh.cwd) + ")"); },
      notepad(a) { say("(Здесь открылся бы Блокнот" + (a.length ? " с файлом " + a.join(" ") : "") + ". В этой игре читаем файлы командой TYPE.)"); },
      exit() { say("(В игре окно не закрывается. Выйти можно кнопкой браузера.)"); },
      ipconfig() { say("(IP-адреса будут на уроках про сети, в месяце 5.)"); },
    };
    const ALIAS = { md: "mkdir", rd: "rmdir", erase: "del", rename: "ren", chdir: "cd", "cd..": "cd", "cd\\": "cd", "cd.": "cd" };

    sh.run = function (line) {
      out.length = 0; sh.cleared = false;
      line = line.trim();
      if (!line) return { out: [], ok: true };
      let t = tokens(line);
      let name = lc(t[0]);
      if (name === "cd.." || name === "cd\\") { t = ["cd", name.slice(2)].concat(t.slice(1)); name = "cd"; }
      // смена диска: D:
      if (/^[a-z]:$/i.test(line)) {
        const d = sh.root.kids[lc(line)];
        if (!d) { say("Системе не удается найти указанный диск."); return { out: out.slice(), ok: false, cmd: "drive" }; }
        sh.cwd = d; return { out: [], ok: true, cmd: "drive" };
      }
      name = ALIAS[name] || name;
      const fn = name === "move" ? (a, m, r) => CMD.copy(a, true, r) : CMD[name];
      if (!fn) {
        say("\"" + t[0] + "\" не является внутренней или внешней");
        say("командой, исполняемой программой или пакетным файлом.");
        return { out: out.slice(), ok: false, cmd: name, unknown: true };
      }
      const r = fn(t.slice(1), false, line);
      sh.ran.push({ cmd: name, args: t.slice(1).join(" ") });
      return { out: out.slice(), ok: r !== false, cmd: name };
    };
    sh.complete = function (line) {
      const m = line.match(/^(.*?)("?)([^\s"]*)$/);
      if (!m) return line;
      const frag = m[3];
      const cut = frag.lastIndexOf("\\");
      const base = cut >= 0 ? frag.slice(0, cut + 1) : "";
      const stem = lc(frag.slice(cut + 1));
      const dir = base ? where(base).node : sh.cwd;
      if (!dir || !dir.d) return line;
      const hits = Object.values(dir.kids).filter((n) => !n.hidden && lc(n.name).startsWith(stem)).sort((x, y) => x.name.localeCompare(y.name, "ru"));
      if (!hits.length) return line;
      const nm = hits[0].name;
      const piece = base + nm;
      return m[1] + (/\s/.test(piece) ? '"' + piece + '"' : piece);
    };
    return sh;
  }
  A.shell = Shell;

  // проверка цели терминала
  function goalMet(g, sh) {
    const P = (p) => (sh.get ? sh.get(p) : V.get(sh.root, p));
    if (g.cwd) return sh.bash ? sh.pathOf(sh.cwd) === g.cwd : lc(V.path(sh.cwd)) === lc(g.cwd);
    if (g.ran) return sh.ran.some((r) => r.cmd === g.ran && (!r.fail || g.any) && (!g.arg || lc(r.args).includes(lc(g.arg))) && (!g.sudo || r.sudo));
    if (g.pkg) return !!(sh.pkgs && sh.pkgs.has(g.pkg));
    if (g.xok) { const n = P(g.xok); return !!n && !!n.x; }
    if (g.execd) return !!(sh.execd && sh.execd.has(g.execd));
    if (g.exists) return !!P(g.exists) && (g.isFile ? !P(g.exists).d : true);
    if (g.isDir) { const n = P(g.isDir); return !!n && n.d; }
    if (g.missing) return !P(g.missing);
    if (g.has) { const n = P(g.has); return !!n && !n.d && lc(n.text || "").includes(lc(g.text)); }
    if (g.read) { const n = P(g.read); return !!n && sh.read.has(n); }
    if (g.count || g.min) {
      const d = P(g.count || g.min);
      if (!d || !d.d) return false;
      const k = Object.values(d.kids).filter((n) => !n.d && (!g.ext || V.ext(n.name) === lc(g.ext))).length;
      return g.count ? k === g.n : k >= g.n;
    }
    return false;
  }

  // ================================================================
  // kind "terminal"
  // ================================================================
  A.kinds.terminal = {
    units: (L) => (L.missions || []).reduce((a, m) => a + m.goals.length, 0),
    mount(root, L, api) {
      let dead = false, mi = 0, sh = null, hist = [], hp = -1, ms = null, met = [], hintN = 0, busy = false;
      // bash (урок 11) или cmd (урок 10)
      const BASH = L.shell === "bash" && A.bash && A.lfs;
      const build = BASH ? A.lfs.build : V.build, G = BASH ? A.lfs.get : V.get, PATH = BASH ? A.lfs.path : V.path, CLONE = BASH ? A.lfs.clone : V.clone;
      const mkShell = (r, c, prev) => { const x = BASH ? A.bash(r, c, { pkgs: prev ? [...prev.pkgs] : L.pkgs }) : Shell(r, c); if (prev && BASH) { x.execd = prev.execd; x.sudoOk = prev.sudoOk; x.hist = prev.hist; } return x; };
      const timers = [];
      const later = (ms, f) => { const id = setTimeout(() => { if (!dead) f(); }, ms); timers.push(id); };
      const missions = L.missions;
      let fsRoot = build(L.fs);
      root.innerHTML = `
        <div class="tx">
          <div class="tx-mission" data-mis></div>
          <div class="tx-win">
            <div class="tx-title"><span>${BASH ? "▣ Терминал: bit@ubuntu" : "▣ Командная строка"}</span><span class="tx-dots"><i></i><i></i><i></i></span></div>
            <div class="tx-screen" data-scr role="log" aria-live="polite"></div>
            <form class="tx-in" data-form autocomplete="off">
              <label class="tx-prompt mono" data-prompt for="tx-cmd"></label>
              <input id="tx-cmd" class="mono" data-cmd type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Команда">
            </form>
          </div>
          <div class="tx-chips" data-chips></div>
          <div class="tx-done" data-done hidden></div>
        </div>`;
      const $ = (s) => root.querySelector(s);
      const scr = $("[data-scr]"), inp = $("[data-cmd]"), promptEl = $("[data-prompt]"), misEl = $("[data-mis]"), doneEl = $("[data-done]");
      const chips = (L.chips || ["dir", "cd ", "cd ..", "type ", "mkdir ", "copy ", "move ", "ren ", "del ", "tree", "cls", "help"]);
      $("[data-chips]").innerHTML = chips.map((c) => `<button type="button" class="tx-chip mono" data-chip="${esc(c)}">${esc(c.trim())}</button>`).join("") +
        `<button type="button" class="tx-chip k mono" data-tab title="Дописать имя (Tab)">⇥ Tab</button><button type="button" class="tx-chip k mono" data-up title="Прошлая команда">↑</button><button type="button" class="tx-chip go mono" data-enter>⏎ Enter</button>`;

      function line(text, cls) {
        const d = document.createElement("div");
        d.className = "tx-l" + (cls ? " " + cls : "");
        d.textContent = text;
        scr.appendChild(d);
        while (scr.childNodes.length > 400) scr.firstChild.remove();
      }
      const scrollEnd = () => { scr.scrollTop = scr.scrollHeight; };
      if (BASH) root.querySelector(".tx").classList.add("tx-bash");
      const prompt = () => (sh.prompt ? sh.prompt() : V.path(sh.cwd) + ">");
      function drawPrompt() { promptEl.innerHTML = "<bdi>" + (sh.promptHTML ? sh.promptHTML() : esc(prompt())) + "</bdi>"; }

      function drawMission() {
        const m = ms;
        const next = m.goals.findIndex((g, k) => !met[k]);
        misEl.innerHTML = `
          <div class="tx-mhead"><span class="tx-tag">Миссия ${mi + 1}/${missions.length}</span><b>${m.title}</b></div>
          ${m.say ? `<p class="tx-say">${m.say}</p>` : ""}
          <ol class="tx-goals">${m.goals.map((g, k) => `<li class="${met[k] ? "ok" : k === next ? "now" : ""}">${met[k] ? "✓" : "○"} ${g.t}${(L.easy || hintN > k) && !met[k] && k === next && g.hint ? `<small class="tx-hint">Подсказка: ${g.hint}</small>` : ""}</li>`).join("")}</ol>
          <div class="tx-mbtns"><button type="button" class="linkbtn" data-hint>💡 Подсказка</button><span class="muted small" data-tip></span></div>`;
      }

      function startMission(k) {
        mi = k; ms = missions[k]; met = ms.goals.map(() => false); hintN = 0;
        // без своего диска и папки миссия продолжается там, где стоит ученик
        const keep = k > 0 && !ms.fs && !ms.cwd && sh ? PATH(sh.cwd) : null;
        if (ms.fs) fsRoot = build(ms.fs);
        const cwd = G(fsRoot, keep || ms.cwd || L.cwd || (BASH ? "/home/bit" : "C:\\Users\\Бит")) || (BASH ? fsRoot : fsRoot.kids["c:"]);
        sh = mkShell(fsRoot, cwd, ms.fs ? null : sh);
        if (k === 0 || ms.fs) {
          scr.innerHTML = "";
          if (BASH) {
            line("Добро пожаловать в Ubuntu 24.04.1 LTS (GNU/Linux 6.8.0-49-generic x86_64)", "dim");
            line("Подсказка: help покажет команды, Tab дописывает имена.", "dim");
          } else {
            line("Microsoft Windows [Version 10.0.19044.5737]", "dim");
            line("(c) Корпорация Майкрософт (Microsoft Corporation). Все права защищены.", "dim");
          }
          line("");
        } else line("");
        drawPrompt(); drawMission();
        doneEl.hidden = true; busy = false;
        try { if (!("ontouchstart" in window)) inp.focus({ preventScroll: true }); } catch (e) { /* ничего */ }
      }

      function snapshot() { return { root: CLONE(fsRoot), cwdPath: PATH(sh.cwd), read: [...sh.read].map((n) => PATH(n)) }; }
      function restore(sn) {
        fsRoot = sn.root;
        const read = sn.read.map((p) => G(fsRoot, p)).filter(Boolean);
        const ran = sh.ran, old = sh;
        sh = mkShell(fsRoot, G(fsRoot, sn.cwdPath) || (BASH ? fsRoot : fsRoot.kids["c:"]), old);
        sh.ran = ran; read.forEach((n) => sh.read.add(n));
      }

      function exec(cmdline) {
        if (dead || busy) return;
        const raw = cmdline;
        line(prompt() + raw, "cmd");
        if (raw.trim()) { hist.push(raw); hp = hist.length; }
        const before = snapshot();
        const r = sh.run(raw);
        if (sh.cleared) scr.innerHTML = "";
        r.out.forEach((t) => line(t, r.ok ? "" : "err"));
        if (r.tip) line("💡 " + r.tip, "warn");
        line("");
        drawPrompt(); scrollEnd();
        if (!raw.trim()) return;
        fx(r.ok ? "enter" : "err");
        // защита важных файлов
        const prot = (ms.protect || []).concat(L.protect || []);
        for (const p of prot) {
          const n = G(sh.root, p.path), was = G(before.root, p.path);
          if (was && (!n || (was.text != null && n.text !== was.text))) {
            restore(before);
            const why = p.why || (BASH ? `Команда уничтожила бы ${p.path}. В Linux rm удаляет навсегда, Корзины нет.` : `Команда уничтожила бы ${p.path}. В жизни DEL удаляет мимо Корзины, вернуть не выйдет.`);
            line("*** ОТКАТ: " + p.path + " спасён из резервной копии игры ***", "warn");
            line("Почему: " + why.replace(/<[^>]+>/g, ""), "warn");
            line(""); drawPrompt(); scrollEnd();
            fx("undo");
            root.classList.remove("tx-hit"); void root.offsetWidth; root.classList.add("tx-hit");
            api.miss(why, { what: raw });
            return;
          }
        }
        if (r.unknown) {
          const tip = $("[data-tip]");
          if (tip) tip.textContent = `Команды «${raw.split(/\s/)[0]}» нет. Набери help, чтобы увидеть список.`;
          if (api.info) api.info(`Команды «${esc(raw.split(/\s/)[0])}» нет. Набери <b>help</b>, чтобы увидеть список.`);
        }
        // цели
        let got = 0;
        ms.goals.forEach((g, k) => { if (!met[k] && goalMet(g, sh)) { met[k] = true; got++; api.hit(g.pts || 50); } });
        if (got) {
          fx("goal");
          drawMission();
          root.classList.remove("tx-goal"); void root.offsetWidth; root.classList.add("tx-goal");
        } else if (!r.ok && !r.unknown) {
          const tip = $("[data-tip]");
          if (tip) tip.textContent = "Ошибка. Проверь путь: dir покажет, что есть в этой папке.";
        }
        if (met.every(Boolean)) {
          busy = true;
          const text = ms.done || "Миссия выполнена!";
          const go = () => { if (mi + 1 < missions.length) startMission(mi + 1); else api.done([]); };
          if (api.pace) later(350, () => api.pace(text, go));
          else {
            later(300, () => {
              doneEl.hidden = false;
              doneEl.innerHTML = `<p><b>✓ ${mi + 1 < missions.length ? "Миссия выполнена!" : "Все миссии уровня выполнены!"}</b> ${text}</p><button type="button" class="btn" data-go>${mi + 1 < missions.length ? "Следующая миссия ▶" : "Завершить уровень ▶"}</button>`;
              const b = doneEl.querySelector("[data-go]");
              b.addEventListener("click", () => { b.disabled = true; go(); }, { once: true });
              try { b.focus({ preventScroll: true }); doneEl.scrollIntoView({ block: "nearest", behavior: reduced() ? "auto" : "smooth" }); } catch (e) { /* ничего */ }
            });
          }
        }
      }

      $("[data-form]").addEventListener("submit", (e) => { e.preventDefault(); const v = inp.value; inp.value = ""; exec(v); });
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Tab") { e.preventDefault(); inp.value = sh.complete(inp.value); fx("key"); }
        else if (e.key === "ArrowUp") { e.preventDefault(); if (hist.length) { hp = Math.max(0, hp - 1); inp.value = hist[hp]; } }
        else if (e.key === "ArrowDown") { e.preventDefault(); if (hist.length) { hp = Math.min(hist.length, hp + 1); inp.value = hist[hp] || ""; } }
        else if (e.key.length === 1) fx("key");
      });
      root.addEventListener("click", (e) => {
        const c = e.target.closest("[data-chip]");
        if (c) {
          const v = c.dataset.chip;
          if (/\s$/.test(v) || !inp.value) inp.value = v.endsWith(" ") ? v : v;
          else inp.value = (inp.value.replace(/\s+$/, "") + " " + v).trim();
          if (!/\s$/.test(v) && !inp.value.endsWith(" ")) { /* готовая команда: можно сразу Enter */ }
          fx("key");
          try { inp.focus({ preventScroll: true }); const n = inp.value.length; inp.setSelectionRange(n, n); } catch (er) { /* ничего */ }
          return;
        }
        if (e.target.closest("[data-tab]")) { inp.value = sh.complete(inp.value); fx("key"); try { inp.focus({ preventScroll: true }); } catch (er) { /* ничего */ } return; }
        if (e.target.closest("[data-up]")) { if (hist.length) { hp = Math.max(0, hp - 1); inp.value = hist[hp]; } return; }
        if (e.target.closest("[data-enter]")) { const v = inp.value; inp.value = ""; exec(v); return; }
        if (e.target.closest("[data-hint]")) {
          const next = ms.goals.findIndex((g, k) => !met[k]);
          hintN = Math.max(hintN, next + 1);
          drawMission();
          return;
        }
        if (e.target.closest(".tx-screen")) { try { if (!window.getSelection || !String(window.getSelection())) inp.focus({ preventScroll: true }); } catch (er) { /* ничего */ } }
      });

      startMission(0);
      return { destroy() { dead = true; timers.forEach(clearTimeout); } };
    },
  };

  // ================================================================
  // kind "pathquest": Лабиринт путей
  // ================================================================
  A.kinds.pathquest = {
    units: (L) => (L.quests || []).length,
    mount(root, L, api) {
      let dead = false, qi = 0, Q = null, here = null, steps = 0, showHidden = !!L.showHidden, showExt = L.ext !== false, built = [], stage = "walk", lockd = false;
      const timers = [];
      const later = (ms, f) => { const id = setTimeout(() => { if (!dead) f(); }, reduced() ? Math.min(ms, 80) : ms); timers.push(id); };
      const fsRoot = V.build(L.fs);
      const seen = new Set();
      const quests = L.quests;
      root.innerHTML = `
        <div class="pq">
          <div class="pq-quest" data-quest></div>
          <div class="pq-bar">
            <button type="button" class="pq-up" data-up title="На уровень вверх (..)" aria-label="На уровень вверх">⬆</button>
            <div class="pq-addr mono" data-addr></div>
          </div>
          <div class="pq-opts" data-opts></div>
          <div class="pq-room" data-room></div>
          <div class="pq-build" data-build hidden></div>
          <div class="pq-msg" data-msg aria-live="polite"></div>
          <details class="pq-mapbox" data-mapbox${L.map === false ? " hidden" : ""} open><summary>🗺 Карта папок</summary><div class="pq-map mono" data-map></div></details>
        </div>`;
      const $ = (s) => root.querySelector(s);
      const roomEl = $("[data-room]"), addrEl = $("[data-addr]"), msgEl = $("[data-msg]"), qEl = $("[data-quest]"), buildEl = $("[data-build]");
      const node = (p) => V.get(fsRoot, p);
      const nm = (n) => (n.d || showExt ? n.name : n.name.replace(/\.[^.]+$/, ""));
      function msg(html, cls) { msgEl.className = "pq-msg " + (cls || ""); msgEl.innerHTML = html; }

      function drawOpts() {
        const o = [];
        if (L.hidden) o.push(`<label class="pq-tog"><input type="checkbox" data-hid ${showHidden ? "checked" : ""}> Скрытые элементы</label>`);
        if (L.extToggle) o.push(`<label class="pq-tog"><input type="checkbox" data-ext ${showExt ? "checked" : ""}> Расширения имён файлов</label>`);
        o.push(`<span class="pq-steps mono">шагов: <b data-steps>${steps}</b></span>`);
        $("[data-opts]").innerHTML = o.join("");
      }
      function drawAddr() {
        const target = Q && Q.path ? Q.path : null;
        const segs = [];
        for (let x = here; x && x.parent; x = x.parent) segs.unshift(x);
        const tSegs = target ? target.split("\\").filter(Boolean).map(lc) : null;
        addrEl.innerHTML = segs.map((n, i) => {
          let cls = "";
          if (tSegs && Q.mode === "fetch" && !Q.rel && L.guide !== false) cls = lc(n.name) === tSegs[i] ? "ok" : "off";
          return `<span class="${cls}">${esc(n.name)}</span>`;
        }).join('<i>\\</i>') + (segs.length === 1 ? "<i>\\</i>" : "");
        $("[data-up]").disabled = !(here.parent && here.parent.parent);
      }
      function drawMap() {
        if (L.map === false) return;
        const lines = [];
        const walk = (d, depth) => {
          const kids = Object.values(d.kids).filter((n) => n.d && (showHidden || !n.hidden)).sort((x, y) => x.name.localeCompare(y.name, "ru"));
          kids.forEach((n) => {
            const vis = seen.has(n) || L.fullMap;
            const isHere = n === here;
            let onPath = false;
            for (let x = here; x; x = x.parent) if (x === n) onPath = true;
            lines.push(`<div class="pq-mrow${isHere ? " here" : onPath ? " path" : ""}" style="--d:${depth}">${vis ? "📁 " + esc(n.name) : "📁 ?"}${isHere ? " ◀ ты здесь" : ""}</div>`);
            if (vis || onPath) walk(n, depth + 1);
          });
        };
        Object.values(fsRoot.kids).forEach((drv) => {
          lines.push(`<div class="pq-mrow drv${here === drv ? " here" : ""}" style="--d:0">💽 ${esc(drv.name)}\\${here === drv ? " ◀ ты здесь" : ""}</div>`);
          walk(drv, 1);
        });
        $("[data-map]").innerHTML = lines.join("");
      }
      function drawRoom(dir) {
        const kids = Object.values(here.kids).filter((n) => showHidden || !n.hidden).sort((x, y) => (y.d - x.d) || x.name.localeCompare(y.name, "ru"));
        const up = here.parent && here.parent.parent;
        roomEl.innerHTML = `
          <div class="pq-sign"><span>${here.parent && here.parent.parent ? "📁" : "💽"}</span> ${esc(here.parent && here.parent.parent ? here.name : here.name + "\\")}</div>
          <div class="pq-torch l"></div><div class="pq-torch r"></div>
          <div class="pq-grid">
            ${up ? `<button type="button" class="pq-door up" data-go=".."><span class="pq-arch">⬆</span><b>..</b><small>назад в ${esc(here.parent.name)}</small></button>` : ""}
            ${kids.map((n) => n.d
              ? `<button type="button" class="pq-door${n.hidden ? " ghost" : ""}" data-go="${esc(n.name)}"><span class="pq-arch">📁</span><b>${esc(n.name)}</b></button>`
              : `<button type="button" class="pq-item${n.hidden ? " ghost" : ""}${Q && Q.glow && node(Q.glow) === n ? " glow" : ""}" data-take="${esc(n.name)}"><span class="pq-ico">${V.icon(n)}</span><b>${esc(nm(n))}</b></button>`).join("")}
            ${!kids.length ? `<p class="muted pq-empty">Пустая комната. Тут ничего нет.</p>` : ""}
          </div>
          <div class="pq-hero" data-hero>${A.sprite ? A.sprite("bit") : ""}</div>`;
        if (dir) { roomEl.classList.remove("in-down", "in-up"); void roomEl.offsetWidth; roomEl.classList.add(dir === "up" ? "in-up" : "in-down"); }
        seen.add(here);
        drawAddr(); drawMap();
        const st = $("[data-steps]"); if (st) st.textContent = steps;
      }

      function questCard() {
        const n = Q.path ? node(Q.path) : null;
        let what = "";
        if (Q.mode === "fetch") {
          what = Q.rel
            ? `Ты в папке <code>${esc(Q.from)}</code>. Принеси файл по <b>относительному</b> пути:<div class="pq-path mono">${esc(V.rel(node(Q.from), n))}</div>`
            : Q.path ? `Принеси файл:<div class="pq-path mono">${esc(Q.path)}</div>` : "";
        } else if (Q.mode === "find") what = `Найди файл <b class="mono">${esc(Q.name)}</b>.`;
        else if (Q.mode === "build") what = Q.rel
          ? `Ты в папке <code>${esc(Q.from)}</code>. Собери <b>относительный</b> путь до светящегося файла <b class="mono">${esc(n.name)}</b>.`
          : `Собери <b>полный</b> путь до светящегося файла <b class="mono">${esc(n.name)}</b>.`;
        qEl.innerHTML = `<span class="pq-tag">Квест ${qi + 1}/${quests.length}</span>${Q.say ? `<p>${Q.say}</p>` : ""}${what ? `<div>${what}</div>` : ""}`;
      }

      function startQuest(k) {
        qi = k; Q = quests[k]; steps = 0; built = []; lockd = false;
        stage = Q.mode === "build" ? "build" : "walk";
        const fromN = Q.from ? node(Q.from) : node(L.start || "C:\\");
        if (Q.mode === "build") {
          const t = node(Q.path);
          here = Q.rel ? fromN : t.parent;
          Q.glow = Q.path;
        } else here = fromN || fsRoot.kids["c:"];
        buildEl.hidden = true;
        questCard(); drawOpts(); drawRoom("down");
        msg(Q.mode === "build" ? "" : L.tip || "Нажимай на двери-папки, чтобы войти. ⬆ или дверь «..» ведёт на уровень вверх. Нужный файл нажми, чтобы взять.", "info");
        if (Q.mode === "build") openBuild();
      }

      function heroTo(el, cb) {
        const h = $("[data-hero]");
        if (!h || !el || reduced()) { cb(); return; }
        const r = roomEl.getBoundingClientRect(), b = el.getBoundingClientRect(), hb = h.getBoundingClientRect();
        const dx = b.left + b.width / 2 - (hb.left + hb.width / 2), dy = b.top + b.height / 2 - (hb.top + hb.height / 2);
        h.style.transition = "transform .28s ease-in";
        h.style.transform = `translate(${dx}px, ${dy}px) scale(.7)`;
        void r;
        later(260, cb);
      }

      function go(name, el) {
        if (lockd) return;
        let nx = null;
        if (name === "..") nx = here.parent && here.parent.parent ? here.parent : null;
        else nx = here.kids[lc(name)];
        if (!nx || !nx.d) return;
        lockd = true;
        steps++;
        fx(name === ".." ? "up" : "door");
        heroTo(el, () => {
          here = nx; lockd = false;
          drawRoom(name === ".." ? "up" : "down");
          // подсказка, если свернул не туда
          if (Q.mode === "fetch" && Q.path && stage === "walk") {
            const t = node(Q.path);
            let onWay = false;
            for (let x = t.parent; x; x = x.parent) if (x === here) onWay = true;
            if (!onWay && L.guide !== false) {
              const want = V.rel(here, t).split("\\")[0];
              msg(`Ты в <code>${esc(V.path(here))}</code>. Нужного файла здесь не будет. Следующий шаг по пути: <b>${want === ".." ? "назад, «..»" : esc(want)}</b>.`, "warn");
            } else msg(`Ты в <code>${esc(V.path(here))}</code>.`, "info");
          } else msg(`Ты в <code>${esc(V.path(here))}</code>.`, "info");
        });
      }

      function take(name, el) {
        if (lockd || stage !== "walk") return;
        const f = here.kids[lc(name)];
        if (!f) return;
        const target = Q.path ? node(Q.path) : null;
        const ok = Q.mode === "find" ? lc(f.name) === lc(Q.name) : f === target;
        if (ok) {
          lockd = true;
          fx("take");
          el.classList.add("got");
          const pts = Math.max(40, 120 - Math.max(0, steps - (Q.par || steps)) * 10);
          if (Q.mode === "find" && Q.then) {
            Q.path = V.path(f); Q.glow = Q.path;
            msg(`Нашёл: <b>${esc(f.name)}</b>! Теперь собери его полный путь, чтобы записать в журнал.`, "ok");
            later(500, () => { stage = "build"; lockd = false; openBuild(); });
            return;
          }
          api.hit(pts);
          msg(`<b>Есть!</b> <code>${esc(V.path(f))}</code> за ${steps} ${steps === 1 ? "шаг" : steps < 5 ? "шага" : "шагов"}.`, "ok");
          later(600, nextQuest);
        } else {
          fx("err");
          el.classList.add("bad");
          later(500, () => el.classList.remove("bad"));
          const why = Q.mode === "find"
            ? `Это <b>${esc(f.name)}</b>, а ищем <b>${esc(Q.name)}</b>.`
            : `Это <code>${esc(V.path(f))}</code>, а нужен <code>${esc(Q.path)}</code>. ${lc(f.name) === lc(target.name) ? "Имя то же, но папка другая: путь важен целиком!" : V.ext(f.name) !== V.ext(target.name) && f.name.replace(/\.[^.]+$/, "") === target.name.replace(/\.[^.]+$/, "") ? "Имя то же, а расширение другое: это другой файл!" : ""}`;
          msg(why, "bad");
          api.miss(why.replace(/<[^>]+>/g, ""), { what: f.name });
        }
      }

      function openBuild() {
        const t = node(Q.path);
        const from = Q.rel ? node(Q.from) : null;
        const answer = (Q.rel ? V.rel(from, t) : V.path(t)).split("\\").filter(Boolean);
        let pieces = answer.slice();
        if (!Q.rel) pieces[0] = pieces[0]; // диск «C:»
        const decoys = (Q.decoys || []).concat(Q.rel ? ["..", "C:"] : ["..", "Windows"]).filter((d) => !pieces.includes(d) || d === "..");
        const pool = shuffle(pieces.concat(decoys.slice(0, Q.rel ? 3 : 2)));
        built = [];
        buildEl.hidden = false;
        const draw = () => {
          buildEl.innerHTML = `
            <p class="pq-btitle">${Q.rel ? "Относительный путь от <code>" + esc(Q.from) + "</code>" : "Полный путь"} к <b class="mono">${esc(t.name)}</b>:</p>
            <div class="pq-out mono" data-out>${built.length ? built.map((b) => `<span>${esc(b)}</span>`).join("<i>\\</i>") : '<em class="muted">нажимай плитки по порядку</em>'}</div>
            <div class="pq-tiles">${pool.map((p, k) => `<button type="button" class="pq-tile mono" data-tile="${k}" ${built.__used && built.__used.includes(k) ? "disabled" : ""}>${esc(p)}</button>`).join("")}</div>
            <div class="game-row"><button type="button" class="btn ghost" data-back>⌫ Стереть</button><button type="button" class="btn" data-check ${built.length ? "" : "disabled"}>Проверить</button></div>`;
        };
        built.__used = [];
        draw();
        buildEl.onclick = (e) => {
          if (dead || lockd) return;
          const tl = e.target.closest("[data-tile]");
          if (tl && !tl.disabled) { const k = +tl.dataset.tile; built.push(pool[k]); built.__used.push(k); fx("chip", built.length); draw(); return; }
          if (e.target.closest("[data-back]")) { built.pop(); built.__used.pop(); draw(); return; }
          if (e.target.closest("[data-check]")) {
            const got = built.join("\\"), want = answer.join("\\");
            const shown = Q.rel ? got : got.replace(/^([A-Za-z]:)(?=\\|$)/, "$1");
            if (lc(got) === lc(want)) {
              lockd = true;
              fx("goal");
              api.hit(120);
              buildEl.querySelector("[data-out]").classList.add("ok");
              msg(`<b>Верно!</b> <code>${esc(Q.rel ? want : want.replace(/^([A-Za-z]:)$/, "$1\\"))}</code>`, "ok");
              later(700, nextQuest);
            } else {
              fx("err");
              const why = Q.rel
                ? `Получилось <code>${esc(shown)}</code>. Начни с того, сколько раз надо подняться вверх («..») из <code>${esc(Q.from)}</code>, потом спускайся вниз по именам папок.`
                : `Получилось <code>${esc(shown)}</code>. Полный путь начинается с диска (C:) и идёт по всем папкам сверху вниз до самого файла.`;
              msg(why, "bad");
              api.miss(why.replace(/<[^>]+>/g, ""), { what: "путь" });
              built.length = 0; built.__used.length = 0; draw();
            }
          }
        };
        try { buildEl.scrollIntoView({ block: "nearest", behavior: reduced() ? "auto" : "smooth" }); } catch (e) { /* ничего */ }
      }

      function nextQuest() {
        if (qi + 1 < quests.length) {
          const go2 = () => startQuest(qi + 1);
          if (api.pace) api.pace(Q.after || "Квест выполнен!", go2); else go2();
        } else api.done([]);
      }

      root.addEventListener("click", (e) => {
        if (dead) return;
        const d = e.target.closest("[data-go]");
        if (d && stage === "walk") { go(d.dataset.go, d); return; }
        if (d && stage === "build") { go(d.dataset.go, d); return; }
        const t = e.target.closest("[data-take]");
        if (t) { take(t.dataset.take, t); return; }
        if (e.target.closest("[data-up]")) { const b = roomEl.querySelector(".pq-door.up"); go("..", b); }
      });
      root.addEventListener("change", (e) => {
        if (e.target.matches("[data-hid]")) { showHidden = e.target.checked; drawRoom(); }
        if (e.target.matches("[data-ext]")) { showExt = e.target.checked; drawRoom(); }
      });
      startQuest(0);
      return { destroy() { dead = true; timers.forEach(clearTimeout); } };
    },
  };
})();
