// Урок 11 «Windows, Linux, macOS, Android»: терминал Linux и симулятор рабочих столов четырёх систем.
// Подключается после arena-files.js (там движок «terminal», он умеет запускать и bash).
//
// ---------- Arena.lfs: диск Linux ----------
// Описание дерева: { "home": { "bit": { "Документы": { "план.txt": "текст" } } }, "etc": {...} }
//   объект = каталог, число = файл такого размера, строка = текстовый файл.
//   Имя с точкой в начале (.config) скрытое: видно в ls -a. "скрипт.sh|x" исполняемый файл.
//   Регистр букв важен: «Документы» и «документы» разные имена, как в настоящем Linux.
//   Писать без sudo можно только в /home/bit и /tmp.
//
// ---------- Arena.bash(root, cwd, opt) ----------
// Командная оболочка bash: ls, cd, pwd, cat, mkdir, touch, cp, mv, rm, rmdir, echo > >>, clear, whoami,
// uname, hostname, sudo, apt (update, upgrade, install, remove, list), chmod, ./скрипт.sh, bash скрипт.sh,
// tree (сначала установить!), cowsay, sl, figlet, fastfetch, htop, history, man, help. Звёздочка, && и ;.
// В уровне терминала: { shell: "bash", fs, cwd: "/home/bit", pkgs: ["python3"], ... }
// Дополнительные цели: { pkg: "tree" } пакет установлен, { xok: путь } файл исполняемый,
//   { execd: путь } скрипт запускали, { ran: "apt", arg: "install", sudo: true } команда с sudo.
//
// ---------- kind "osdesk": четыре рабочих стола ----------
// Уровень: { desks: { win: DESK, mac: DESK, ubuntu: DESK, android: DESK }, tasks: [...], guide: true|false }
//   DESK = { name, skin: "win"|"mac"|"ubuntu"|"android", clock, roots: [узлы] }
//   узел: { id, label, icon, at: "desk"|"bar"|"dock"|"top"|"home"|"shade", menu: true (раскрывается списком),
//           kids: [узлы], info: [["Строка", "значение"] | "текст"], toggle: true|false (переключатель),
//           act: "Текст результата" (кнопка-действие), danger: "почему нельзя" (ловушка: минус жизнь), note }
// задание: { os, say, goal: id | { toggle: id, to: false }, ask: { q, opts: [...], ok: 0, why }, hint, par, after }
(function () {
  const A = window.Arena;
  if (!A || !A.kinds) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const SND = A.sound;
  const tone = (...a) => { try { if (SND && SND.tone && SND.on) SND.tone(...a); } catch (e) { /* звук не обязателен */ } };
  const FX = {
    tap: () => tone(1200, 0.02, "square", 0.025),
    open: () => { tone(520, 0.05, "triangle", 0.04, 780); },
    back: () => tone(700, 0.05, "triangle", 0.035, 420),
    tog: (on) => tone(on ? 980 : 620, 0.05, "square", 0.03),
    ok: () => [660, 880, 1175].forEach((f, i) => tone(f, 0.08, "square", 0.04, 0, i * 0.07)),
    err: () => tone(170, 0.2, "sawtooth", 0.05, 90),
  };
  const fx = (n, a) => { try { if (SND && SND.on && FX[n]) FX[n](a); } catch (e) { /* ничего */ } };

  // ================================================================
  // Диск Linux
  // ================================================================
  const HOME = "/home/bit";
  const LX = (A.lfs = {});
  function mk(name, spec, parent) {
    let x = false;
    if (name.endsWith("|x")) { x = true; name = name.slice(0, -2); }
    if (spec && typeof spec === "object") {
      const d = { d: true, name, hidden: name.startsWith("."), parent, kids: {} };
      for (const k of Object.keys(spec)) { const n = mk(k, spec[k], d); d.kids[n.name] = n; }
      return d;
    }
    const f = { d: false, name, hidden: name.startsWith("."), parent, x };
    if (typeof spec === "string") { f.text = spec; f.size = Math.max(1, new Blob([spec]).size); }
    else f.size = Number(spec) || 0;
    return f;
  }
  LX.build = (spec) => mk("", spec, null);
  LX.path = function (n) {
    const parts = [];
    for (let x = n; x && x.parent; x = x.parent) parts.unshift(x.name);
    return "/" + parts.join("/");
  };
  LX.walk = function (root, cwd, p) {
    p = String(p == null ? "" : p).trim().replace(/^(["'])(.*)\1$/, "$2");
    let cur = cwd || root;
    if (p === "~" || p.startsWith("~/")) { cur = LX.get(root, HOME) || root; p = p.slice(1); }
    if (p.startsWith("/")) cur = root;
    const parts = p.split("/").filter((s) => s !== "" && s !== ".");
    for (let i = 0; i < parts.length; i++) {
      const s = parts[i];
      if (s === "..") { if (cur.parent) cur = cur.parent; continue; }
      if (!cur.d) return { node: null, parent: null, leaf: s, notDir: true };
      const nx = cur.kids[s];
      if (i === parts.length - 1) return { node: nx || null, parent: cur, leaf: s };
      if (!nx) return { node: null, parent: null, leaf: s, missingDir: s };
      cur = nx;
    }
    return { node: cur, parent: cur.parent, leaf: cur.name };
  };
  LX.get = (root, p) => LX.walk(root, root, p).node;
  LX.clone = function (n, parent) {
    const c = Object.assign({}, n, { parent: parent || null });
    if (n.d) { c.kids = {}; for (const k of Object.keys(n.kids)) c.kids[k] = LX.clone(n.kids[k], c); }
    return c;
  };
  const tilde = (p) => (p === HOME ? "~" : p.startsWith(HOME + "/") ? "~" + p.slice(HOME.length) : p);
  const mine = (n) => { const p = LX.path(n); return p === HOME || p.startsWith(HOME + "/") || p === "/tmp" || p.startsWith("/tmp/"); };
  const STAMP = "дек 19 10:00";
  const perm = (n) => (n.d ? "drwxr-xr-x" : n.x ? "-rwxr-xr-x" : "-rw-r--r--");

  // пакеты в «репозитории» Ubuntu
  const REPO = {
    tree: { size: "47,9 kB", about: "рисует дерево каталогов" },
    cowsay: { size: "18,6 kB", about: "говорящая корова в терминале" },
    sl: { size: "12,7 kB", about: "паровоз для тех, кто опечатался в ls" },
    figlet: { size: "133 kB", about: "большие буквы из символов" },
    fastfetch: { size: "540 kB", about: "сведения о системе с логотипом" },
    htop: { size: "171 kB", about: "диспетчер задач в терминале" },
    gimp: { size: "20,5 MB", about: "графический редактор, как Photoshop" },
    vlc: { size: "3 012 kB", about: "видеоплеер" },
    git: { size: "3 679 kB", about: "система контроля версий" },
    curl: { size: "226 kB", about: "скачивание по сети" },
    python3: { size: "24,0 kB", about: "язык Python" },
    "libreoffice": { size: "92,4 MB", about: "офис: документы, таблицы, презентации" },
  };
  const WINCMD = { cls: "clear", type: "cat", copy: "cp", move: "mv", del: "rm", erase: "rm", ren: "mv", md: "mkdir", rd: "rmdir", ipconfig: "ip a", notepad: "nano", tasklist: "ps или htop", ver: "uname -a", where: "which" };
  const MAN = {
    ls: "ls: показать содержимое каталога. ls -a со скрытыми, ls -l подробно (права, размер, дата)",
    cd: "cd: перейти в каталог. cd .. на уровень вверх, cd ~ или просто cd домой, cd / в корень",
    pwd: "pwd: напечатать, в каком каталоге ты сейчас (print working directory)",
    cat: "cat: показать текст файла",
    mkdir: "mkdir: создать каталог. mkdir -p a/b/c сразу цепочку",
    touch: "touch: создать пустой файл",
    cp: "cp: копировать. cp -r для каталогов",
    mv: "mv: переместить или переименовать",
    rm: "rm: удалить файл НАВСЕГДА (Корзины нет). rm -r каталог со всем содержимым",
    sudo: "sudo: выполнить команду от имени суперпользователя root (спросит твой пароль)",
    apt: "apt: менеджер пакетов. sudo apt update, sudo apt install имя, sudo apt remove имя",
    chmod: "chmod: права файла. chmod +x скрипт.sh разрешает его запускать",
    echo: "echo: напечатать текст. echo текст > файл запишет в файл, >> допишет",
    uname: "uname: имя ядра. uname -a всё о ядре",
    whoami: "whoami: кто я",
    clear: "clear: очистить экран",
    tree: "tree: дерево каталогов (нужно установить: sudo apt install tree)",
  };

  function Bash(root, cwd, opt) {
    opt = opt || {};
    const sh = { root, cwd, read: new Set(), ran: [], pkgs: new Set(opt.pkgs || ["python3"]), execd: new Set(), bash: true, sudoOk: false, prev: null, hist: [] };
    const out = [];
    let tip = "";
    const say = (t) => out.push(t == null ? "" : String(t));
    const where = (p) => LX.walk(sh.root, sh.cwd, p);
    const NOENT = "Нет такого файла или каталога";
    sh.get = (p) => LX.get(sh.root, p);
    sh.pathOf = LX.path;
    sh.prompt = () => "bit@ubuntu:" + tilde(LX.path(sh.cwd)) + (sh.asRoot ? "# " : "$ ");
    sh.promptHTML = () => `<span class="tx-u">bit@ubuntu</span>:<span class="tx-p">${esc(tilde(LX.path(sh.cwd)))}</span>$&nbsp;`;

    function tokens(line) {
      const t = [];
      line.replace(/"([^"]*)"|'([^']*)'|(\S+)/g, (m, q, q2, w) => { t.push(q != null ? q : q2 != null ? q2 : w); return m; });
      return t;
    }
    // звёздочка: раскрываем по каталогу
    function glob(arg) {
      if (!/[*?]/.test(arg)) return [arg];
      const cut = arg.lastIndexOf("/");
      const base = cut >= 0 ? arg.slice(0, cut + 1) : "";
      const pat = arg.slice(cut + 1);
      const dir = base ? where(base).node : sh.cwd;
      if (!dir || !dir.d) return [arg];
      const re = new RegExp("^" + pat.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$");
      const hits = Object.values(dir.kids).filter((n) => !n.hidden && re.test(n.name)).map((n) => base + n.name).sort((a, b) => a.localeCompare(b, "ru"));
      return hits.length ? hits : [arg];
    }
    const flagsOf = (a) => a.filter((x) => /^-/.test(x)).join("").replace(/-/g, "");
    const argsOf = (a) => a.filter((x) => !/^-/.test(x)).reduce((acc, x) => acc.concat(glob(x)), []);
    const canWrite = (dir, su) => su || mine(dir);
    function denied(cmd, what) { say(`${cmd}: ${what}: Отказано в доступе`); tip = tip || "Это системный каталог, он принадлежит root. Обычному пользователю туда писать нельзя. Если это правда нужно, команду запускают через sudo."; return false; }
    function caseTip(p) {
      const w = LX.walk(sh.root, sh.cwd, p.split("/").slice(0, -1).join("/") || ".");
      const dir = p.includes("/") ? w.node : sh.cwd;
      const leaf = p.split("/").pop();
      if (dir && dir.d) {
        const twin = Object.values(dir.kids).find((n) => n.name.toLowerCase() === leaf.toLowerCase() && n.name !== leaf);
        if (twin) tip = `В Linux большие и маленькие буквы разные! Тут есть «${twin.name}», а ты написал «${leaf}».`;
      }
    }
    function cols(names) {
      const lines = [];
      let cur = "";
      names.forEach((n) => { if (cur && (cur + "  " + n).length > 56) { lines.push(cur); cur = n; } else cur = cur ? cur + "  " + n : n; });
      if (cur) lines.push(cur);
      lines.forEach(say);
    }
    const label = (n) => n.name + (n.d ? "/" : n.x ? "*" : "");

    const CMD = {
      help() {
        say("GNU bash, версия 5.2. Команды этого терминала:");
        [["ls", "что лежит в каталоге (ls -a со скрытыми, ls -l подробно)"], ["cd", "перейти (cd .. вверх, cd ~ домой, cd / в корень)"], ["pwd", "где я сейчас"],
          ["cat", "показать текст файла"], ["mkdir", "создать каталог"], ["touch", "создать пустой файл"], ["cp", "копировать (cp -r каталог)"], ["mv", "переместить или переименовать"],
          ["rm", "удалить НАВСЕГДА (rm -r каталог)"], ["echo", "текст, > в файл, >> дописать"], ["chmod +x", "разрешить запуск скрипта"], ["./файл.sh", "запустить скрипт"],
          ["sudo", "выполнить от имени root"], ["apt", "пакеты: sudo apt install имя"], ["uname -a", "версия ядра Linux"], ["whoami", "кто я"], ["clear", "очистить экран"], ["man", "справка: man ls"]].forEach(([c, d]) => say(c.padEnd(11) + d));
        say("В этой игре ls ставит / после каталогов и * после программ (как ls -F). В настоящем Ubuntu они просто разного цвета.");
      },
      clear() { out.length = 0; sh.cleared = true; },
      pwd() { say(LX.path(sh.cwd)); },
      cd(a) {
        const p = a[0];
        if (!p || p === "~") { sh.prev = sh.cwd; sh.cwd = sh.get(HOME) || sh.root; return; }
        if (p === "-") { if (sh.prev) { const t = sh.cwd; sh.cwd = sh.prev; sh.prev = t; say(LX.path(sh.cwd)); } return; }
        const w = where(p);
        if (!w.node) { say(`bash: cd: ${p}: ${NOENT}`); caseTip(p); return false; }
        if (!w.node.d) { say(`bash: cd: ${p}: Это не каталог`); return false; }
        sh.prev = sh.cwd; sh.cwd = w.node;
      },
      ls(a) {
        const f = flagsOf(a), all = f.includes("a"), long = f.includes("l");
        const targets = argsOf(a);
        const list = targets.length ? targets : ["."];
        let bad = false;
        list.forEach((p, k) => {
          const w = where(p);
          if (!w.node) { say(`ls: невозможно получить доступ к '${p}': ${NOENT}`); caseTip(p); bad = true; return; }
          if (!w.node.d) { if (long) say(`${perm(w.node)} 1 bit bit ${String(w.node.size).padStart(8)} ${STAMP} ${label(w.node)}`); else say(label(w.node)); return; }
          if (list.length > 1) { if (k) say(""); say(p + ":"); }
          const kids = Object.values(w.node.kids).filter((n) => all || !n.hidden).sort((x, y) => x.name.replace(/^\./, "").localeCompare(y.name.replace(/^\./, ""), "ru"));
          if (long) {
            say("итого " + Math.max(4, kids.length * 4));
            if (all) { say(`drwxr-x--- 1 bit bit     4096 ${STAMP} ./`); say(`drwxr-xr-x 1 root root    4096 ${STAMP} ../`); }
            kids.forEach((n) => say(`${perm(n)} 1 ${mine(n) ? "bit  bit " : "root root"} ${String(n.d ? 4096 : n.size).padStart(8)} ${STAMP} ${label(n)}`));
          } else cols((all ? ["./", "../"] : []).concat(kids.map(label)));
        });
        if (bad) return false;
      },
      cat(a) {
        const files = argsOf(a);
        if (!files.length) { say("cat: (без имени файла cat ждёт текст с клавиатуры, в этой игре так нельзя)"); return false; }
        let bad = false;
        files.forEach((p) => {
          const w = where(p);
          if (!w.node) { say(`cat: ${p}: ${NOENT}`); caseTip(p); bad = true; return; }
          if (w.node.d) { say(`cat: ${p}: Это каталог`); bad = true; return; }
          if (/^\/etc\/shadow/.test(LX.path(w.node)) && !sh.su) { say(`cat: ${p}: Отказано в доступе`); tip = "В /etc/shadow лежат пароли (зашифрованные). Читать его может только root."; bad = true; return; }
          sh.read.add(w.node);
          if (w.node.text != null) w.node.text.split("\n").forEach((l) => say(l));
          else say(w.node.x ? "\u007fELF\u0002\u0001\u0001 ▒░ (это программа, а не текст: двоичный файл ELF)" : "\u2030PNG ▓▒░¤ (это не текст, а двоичный файл)");
        });
        if (bad) return false;
      },
      mkdir(a) {
        const p = flagsOf(a).includes("p"), names = argsOf(a);
        if (!names.length) { say("mkdir: пропущен операнд"); return false; }
        for (const nm of names) {
          const segs = nm.split("/");
          let cur = nm.startsWith("/") ? sh.root : nm.startsWith("~") ? sh.get(HOME) : sh.cwd;
          const parts = segs.filter((s) => s && s !== "." && s !== "~");
          for (let i = 0; i < parts.length; i++) {
            const s = parts[i];
            if (s === "..") { if (cur.parent) cur = cur.parent; continue; }
            let nx = cur.kids[s];
            const last = i === parts.length - 1;
            if (nx && last) { if (!p) { say(`mkdir: невозможно создать каталог «${nm}»: Файл существует`); return false; } continue; }
            if (!nx) {
              if (!last && !p) { say(`mkdir: невозможно создать каталог «${nm}»: ${NOENT}`); return false; }
              if (!canWrite(cur, sh.su)) return denied("mkdir", `невозможно создать каталог «${nm}»`);
              nx = { d: true, name: s, hidden: s.startsWith("."), parent: cur, kids: {} }; cur.kids[s] = nx;
            } else if (!nx.d) { say(`mkdir: невозможно создать каталог «${nm}»: Файл существует`); return false; }
            cur = nx;
          }
        }
      },
      touch(a) {
        const names = argsOf(a);
        if (!names.length) { say("touch: пропущен операнд"); return false; }
        for (const nm of names) {
          const w = where(nm);
          if (w.node) continue;
          if (!w.parent) { say(`touch: невозможно выполнить touch '${nm}': ${NOENT}`); return false; }
          if (!canWrite(w.parent, sh.su)) return denied("touch", `невозможно выполнить touch '${nm}'`);
          w.parent.kids[w.leaf] = { d: false, name: w.leaf, hidden: w.leaf.startsWith("."), parent: w.parent, text: "", size: 0 };
        }
      },
      cp(a, move) {
        const cmd = move ? "mv" : "cp";
        const r = flagsOf(a).includes("r") || flagsOf(a).includes("R");
        const args = argsOf(a);
        if (args.length < 2) { say(`${cmd}: пропущен операнд, задающий целевой файл`); return false; }
        const dstArg = args[args.length - 1], srcs = args.slice(0, -1);
        const dw = where(dstArg);
        const intoDir = dw.node && dw.node.d;
        if (srcs.length > 1 && !intoDir) { say(`${cmd}: указанная цель '${dstArg}' не является каталогом`); return false; }
        let n = 0, bad = false;
        for (const s of srcs) {
          const sw = where(s);
          if (!sw.node) { say(`${cmd}: не удалось выполнить stat для '${s}': ${NOENT}`); caseTip(s); bad = true; continue; }
          if (sw.node.d && !move && !r) { say(`cp: не указан -r; пропускается каталог '${s}'`); tip = "Каталоги копируют с ключом -r: cp -r откуда куда"; bad = true; continue; }
          const tdir = intoDir ? dw.node : dw.parent;
          if (!tdir) { say(`${cmd}: невозможно создать обычный файл '${dstArg}': ${NOENT}`); bad = true; continue; }
          const tname = intoDir ? sw.node.name : dw.leaf;
          if (!canWrite(tdir, sh.su) || (move && !canWrite(sw.node.parent, sh.su))) { denied(cmd, `невозможно ${move ? "переместить" : "создать"} '${dstArg}'`); bad = true; continue; }
          for (let x = tdir; x; x = x.parent) if (x === sw.node) { say(`${cmd}: невозможно ${move ? "переместить" : "скопировать"} каталог '${s}' сам в себя`); return false; }
          if (tdir === sw.node.parent && tname === sw.node.name) { say(`${cmd}: '${s}' и '${dstArg}' это один и тот же файл`); bad = true; continue; }
          if (move) { delete sw.node.parent.kids[sw.node.name]; sw.node.name = tname; sw.node.hidden = tname.startsWith("."); sw.node.parent = tdir; tdir.kids[tname] = sw.node; }
          else { const c = LX.clone(sw.node, tdir); c.name = tname; c.hidden = tname.startsWith("."); tdir.kids[tname] = c; }
          n++;
        }
        if (bad && !n) return false;
      },
      rm(a) {
        const f = flagsOf(a), r = /[rR]/.test(f), force = f.includes("f");
        const raw = a.filter((x) => !/^-/.test(x));
        if (!raw.length) { say("rm: пропущен операнд"); return false; }
        if (r && raw.some((x) => x === "/" || x === "/.")) {
          say("rm: опасно рекурсивно обрабатывать «/»"); say("rm: используйте --no-preserve-root, чтобы отключить эту защиту");
          tip = "Linux сам защищает корень: rm -rf / стёр бы всю систему. Никогда не набирай такое, даже «для прикола», даже если «друг сказал, что это ускоряет компьютер».";
          return false;
        }
        let bad = false;
        for (const p of argsOf(a)) {
          const w = where(p);
          if (!w.node) { if (!force) { say(`rm: невозможно удалить '${p}': ${NOENT}`); caseTip(p); bad = true; } continue; }
          if (!w.node.parent) { say("rm: опасно рекурсивно обрабатывать «/»"); bad = true; continue; }
          if (w.node.d && !r) { say(`rm: невозможно удалить '${p}': Это каталог`); tip = "Каталог удаляют rm -r (вместе со всем внутри) или rmdir (только пустой)."; bad = true; continue; }
          if (!canWrite(w.node.parent, sh.su)) { denied("rm", `невозможно удалить '${p}'`); bad = true; continue; }
          for (let x = sh.cwd; x; x = x.parent) if (x === w.node) { /* в Linux так можно, но ты окажешься в удалённом каталоге */ sh.cwd = w.node.parent; }
          delete w.node.parent.kids[w.node.name];
        }
        if (bad) return false;
      },
      rmdir(a) {
        for (const p of argsOf(a)) {
          const w = where(p);
          if (!w.node) { say(`rmdir: не удалось удалить '${p}': ${NOENT}`); return false; }
          if (!w.node.d) { say(`rmdir: не удалось удалить '${p}': Это не каталог`); return false; }
          if (Object.keys(w.node.kids).length) { say(`rmdir: не удалось удалить '${p}': Каталог не пуст`); return false; }
          if (!canWrite(w.node.parent, sh.su)) return denied("rmdir", `не удалось удалить '${p}'`);
          delete w.node.parent.kids[w.node.name];
        }
      },
      echo(a, raw) {
        const m = raw.match(/^echo\s?(.*?)\s*(>>?)\s*(\S+)\s*$/);
        const strip = (t) => t.replace(/^(["'])(.*)\1$/, "$2");
        if (m) {
          const w = where(m[3]);
          if (!w.parent) { say(`bash: ${m[3]}: ${NOENT}`); return false; }
          if (w.node && w.node.d) { say(`bash: ${m[3]}: Это каталог`); return false; }
          if (!canWrite(w.parent, sh.su && false)) { say(`bash: ${m[3]}: Отказано в доступе`); tip = "Стрелку > выполняет сам bash от твоего имени, sudo перед echo не помогает. Пиши в свою домашнюю папку."; return false; }
          const txt = strip(m[1]);
          if (w.node && m[2] === ">>") { w.node.text = (w.node.text ? w.node.text + "\n" : "") + txt; w.node.size = new Blob([w.node.text]).size; }
          else w.parent.kids[w.leaf] = { d: false, name: w.leaf, hidden: w.leaf.startsWith("."), parent: w.parent, text: txt, size: new Blob([txt]).size, x: w.node ? w.node.x : false };
          return;
        }
        say(strip(raw.replace(/^echo\s?/, "")).replace(/\$USER/g, "bit").replace(/\$HOME/g, HOME));
      },
      whoami() { say(sh.su ? "root" : "bit"); },
      id() { say(sh.su ? "uid=0(root) gid=0(root) группы=0(root)" : "uid=1000(bit) gid=1000(bit) группы=1000(bit),27(sudo)"); },
      hostname() { say("ubuntu"); },
      uname(a) {
        const f = flagsOf(a);
        if (f.includes("a")) say("Linux ubuntu 6.8.0-49-generic #49-Ubuntu SMP PREEMPT_DYNAMIC x86_64 x86_64 x86_64 GNU/Linux");
        else if (f.includes("r")) say("6.8.0-49-generic");
        else say("Linux");
      },
      date() { say("Сб 19 дек 2026 10:00:00 +05"); },
      history() { sh.hist.forEach((h, i) => say(String(i + 1).padStart(5) + "  " + h)); },
      man(a) {
        const c = a[0];
        if (!c) { say("Какая справочная страница вам нужна? Например: man ls"); return false; }
        if (MAN[c]) { say(MAN[c]); say("(В настоящем терминале man показывает длинную справку, выход клавишей q.)"); return; }
        say(`Нет справочной страницы для ${c}`); return false;
      },
      chmod(a) {
        const mode = a[0], files = argsOf(a.slice(1));
        if (!mode || !files.length) { say("chmod: пропущен операнд"); return false; }
        for (const p of files) {
          const w = where(p);
          if (!w.node) { say(`chmod: невозможно получить доступ к '${p}': ${NOENT}`); return false; }
          if (!mine(w.node) && !sh.su) return denied("chmod", `изменение прав доступа для '${p}'`);
          if (/^(\+x|u\+x|a\+x|755|775|777|700)$/.test(mode)) w.node.x = true;
          else if (/^(-x|u-x|a-x|644|664|600)$/.test(mode)) w.node.x = false;
          else { say(`chmod: неверный режим: «${mode}»`); return false; }
          if (mode === "777") tip = "777 разрешает ВСЁ ВСЕМ: читать, менять и запускать любому пользователю. Для своего скрипта хватит chmod +x.";
        }
      },
      apt(a) {
        const sub = a[0], names = a.slice(1).filter((x) => !/^-/.test(x));
        if (!sub) { say("apt 2.7.14 (amd64)"); say("Использование: apt [параметры] команда"); say("Частые команды: update, upgrade, install, remove, list, search"); return false; }
        if (sub === "list" || sub === "search") {
          if (sub === "list") { say("Вывод списка… Готово"); [...sh.pkgs].sort().forEach((p) => say(`${p}/noble,now [установлен]`)); return; }
          const q = names[0] || "";
          Object.keys(REPO).filter((k) => k.includes(q)).forEach((k) => { say(`${k}/noble`); say(`  ${REPO[k].about}`); });
          return;
        }
        if (!sh.su) {
          say("E: Не удалось открыть файл блокировки /var/lib/dpkg/lock-frontend - open (13: Отказано в доступе)");
          say("E: Невозможно получить доступ к /var/lib/dpkg/lock-frontend. Вы root?");
          tip = "Ставить и удалять программы может только root. Повтори команду с sudo в начале: sudo apt …";
          return false;
        }
        if (sub === "update") {
          ["Пол:1 http://archive.ubuntu.com/ubuntu noble InRelease [256 kB]", "Пол:2 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]", "Получено 382 kB за 1с (382 kB/s)", "Чтение списков пакетов… Готово", "Построение дерева зависимостей… Готово", "Может быть обновлено 3 пакета. Запустите «apt list --upgradable» для их показа."].forEach(say);
          sh.updated = true; return;
        }
        if (sub === "upgrade") {
          ["Чтение списков пакетов… Готово", "Расчёт обновлений… Готово", "Следующие пакеты будут обновлены:", "  firefox linux-firmware openssl", "Обновлено 3 пакета, установлено 0 новых пакетов, для удаления отмечено 0 пакетов.", "Настраивается пакет openssl… Готово"].forEach(say);
          sh.upgraded = true; return;
        }
        if (sub === "install" || sub === "remove" || sub === "purge") {
          if (!names.length) { say("Чтение списков пакетов… Готово"); say("0 обновлено, 0 новых установок, 0 для удаления."); return; }
          for (const p of names) {
            if (!REPO[p]) { say("Чтение списков пакетов… Готово"); say(`E: Невозможно найти пакет ${p}`); tip = `Пакета «${p}» нет в репозитории. Проверь имя: sudo apt search часть_имени. Есть, например: ${Object.keys(REPO).slice(0, 6).join(", ")}.`; return false; }
            if (sub === "install") {
              if (sh.pkgs.has(p)) { say("Чтение списков пакетов… Готово"); say(`Уже установлен пакет ${p} самой новой версии.`); continue; }
              ["Чтение списков пакетов… Готово", "Построение дерева зависимостей… Готово", "Следующие НОВЫЕ пакеты будут установлены:", `  ${p}`, `Необходимо скачать ${REPO[p].size} архивов.`, `Пол:1 http://archive.ubuntu.com/ubuntu noble/universe amd64 ${p}`, `Распаковывается ${p}…`, `Настраивается пакет ${p}…`].forEach(say);
              sh.pkgs.add(p);
            } else {
              if (!sh.pkgs.has(p)) { say(`Пакет «${p}» не установлен, поэтому не может быть удалён`); continue; }
              ["Чтение списков пакетов… Готово", "Следующие пакеты будут УДАЛЕНЫ:", `  ${p}`, `Удаляется ${p}…`].forEach(say);
              sh.pkgs.delete(p);
            }
          }
          return;
        }
        say(`E: Неверная операция ${sub}`); return false;
      },
      tree(a) {
        const p = argsOf(a)[0] || ".";
        const w = where(p);
        if (!w.node || !w.node.d) { say(`${p}  [ошибка открытия каталога]`); return false; }
        say(p);
        let nd = 0, nf = 0;
        const walk = (d, pre) => {
          const kids = Object.values(d.kids).filter((n) => !n.hidden).sort((x, y) => x.name.localeCompare(y.name, "ru"));
          kids.forEach((n, i) => {
            const last = i === kids.length - 1;
            say(pre + (last ? "└── " : "├── ") + n.name);
            if (n.d) { nd++; walk(n, pre + (last ? "    " : "│   ")); } else nf++;
          });
        };
        walk(w.node, "");
        say(""); say(`${nd} ${nd % 10 === 1 && nd % 100 !== 11 ? "каталог" : "каталогов"}, ${nf} ${nf % 10 === 1 && nf % 100 !== 11 ? "файл" : "файлов"}`);
      },
      cowsay(a) {
        const t = a.join(" ") || "Му!";
        const bar = "-".repeat(Math.min(40, t.length) + 2);
        [" " + "_".repeat(bar.length), "< " + t + " >", " " + bar, "        \\   ^__^", "         \\  (oo)\\_______", "            (__)\\       )\\/\\", "                ||----w |", "                ||     ||"].forEach(say);
      },
      sl() {
        ["      ====        ________                ___________", "  _D _|  |_______/        \\__I_I_____===__|_________|", "   |(_)---  |   H\\________/ |   |        =|___ ___|", "   /     |  |   H  |  |     |   |         ||_| |_||", "  |      |  |   H  |__--------------------| [___] |", "  | ________|___H__/__|_____/[][]~\\_______|       |", "  |/ |   |-----------I_____I [][] []  D   |=======|_", "__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__", " |/-=|___|=    ||    ||    ||    |_____/~\\___/", "  \\_/      \\O=====O=====O=====O_/      \\_/", "(Это sl, «steam locomotive». Паровоз для тех, кто опечатался в ls!)"].forEach(say);
      },
      figlet(a) {
        const t = (a.join(" ") || "Linux").toUpperCase().slice(0, 12);
        say("#".repeat(t.length * 4 + 3)); say("#  " + t.split("").join("   ") + "  #"); say("#".repeat(t.length * 4 + 3));
        say("(Настоящий figlet рисует буквы покрасивее и только латиницей.)");
      },
      fastfetch() {
        ["        .-/+oossssoo+/-.          bit@ubuntu", "    :+ssssssssssssssssss+:        ----------", "  -+ssssssssssssssssssyyssss+-    ОС: Ubuntu 24.04.1 LTS x86_64", " .ossssssssssssssssssdMMMNysssso.  Ядро: Linux 6.8.0-49-generic", "/ssssssssssshdmmNNmmyNMMMMhssssss/ Оболочка: bash 5.2.21", "+ssssssssshmydMMMMMMMNddddyssssssss Окружение: GNOME 46", "ossyNMMMNyMMhsssssssssssshmmmhssssss Процессор: Intel Core i5 (4)", "ossyNMMMNyMMhsssssssssssshmmmhssssss Память: 1,9 ГиБ / 7,7 ГиБ", "+sssshhhyNMMNyssssssssssssyNMMMysss Диск (/): 9,8 ГиБ / 49 ГиБ (ext4)", " /ssssssssssssdMMMNhssssssssssssss/", "  -+sssssssssssssssssyyyssss+-", "    :+ssssssssssssssssss+:", "        .-/+oossssoo+/-."].forEach(say);
      },
      htop() {
        ["  CPU[|||       12.4%]   Задачи: 142, 1 работает", "  Mem[|||||   1.9G/7.7G]   Время работы: 00:42:13", "", "    PID USER      CPU%  MEM%  Command", "      1 root       0.0   0.1  /sbin/init", "    812 root       0.3   0.4  /usr/lib/systemd/systemd-journald", "   1450 bit        4.1   5.2  /usr/bin/gnome-shell", "   2210 bit        6.8  12.9  /usr/lib/firefox/firefox", "   2345 bit        0.0   0.1  bash", "(Настоящий htop живой и обновляется. Выход клавишей q. Помнишь Диспетчер задач из урока 9? Это он, только в терминале.)"].forEach(say);
      },
      python3() { say("Python 3.12.3 (main) [GCC 13.2.0] on linux"); say("(Тут бы открылся Python. Программировать будем в месяце 4. Пока выходим: exit())"); },
      nano(a) { say(`(Тут открылся бы редактор nano${a[0] ? " с файлом " + a[0] : ""}. В этой игре пишем в файл через echo текст > файл)`); },
      exit() { say("(В игре терминал не закрывается. В настоящем exit закрывает окно или выходит с сервера.)"); },
      neofetch() { say("Команда «neofetch» больше не развивается. Попробуй fastfetch (sudo apt install fastfetch)."); return false; },
      which(a) { const c = a[0]; if (!c) return false; if (CMD[c] || ALIAS[c]) say((["ls", "cat", "mkdir", "touch", "cp", "mv", "rm", "rmdir", "chmod", "uname", "whoami", "hostname", "date"].includes(c) ? "/usr/bin/" : c in REPO ? (c === "cowsay" || c === "sl" ? "/usr/games/" : "/usr/bin/") : "/usr/bin/") + c); else return false; },
      ip() { say("(IP-адреса и сеть будут в месяце 5. Там пригодятся ip a и ping.)"); },
      ps() { say("    PID TTY          TIME CMD"); say("   2345 pts/0    00:00:00 bash"); say("   2400 pts/0    00:00:00 ps"); },
    };
    const ALIAS = { dir: "ls", vdir: "ls" };
    const NEED_PKG = ["tree", "cowsay", "sl", "figlet", "fastfetch", "htop"];

    function runScript(n, viaBash) {
      const p = LX.path(n);
      if (!viaBash && !n.x) { say(`bash: ${tilde(p) === p ? p : "./" + n.name}: Отказано в доступе`); tip = "У файла нет права на запуск. Дай его: chmod +x " + n.name; return false; }
      sh.execd.add(p);
      const lines = (n.text || "").split("\n").filter((l) => l.trim() && !/^\s*#/.test(l));
      if (n.text == null) { say("(программа поработала и закрылась)"); return; }
      let res = true;
      for (const l of lines.slice(0, 30)) { const r = one(l.trim(), true); if (!r) res = false; }
      return res;
    }

    function one(line, inner) {
      let t = tokens(line);
      if (!t.length) return true;
      let su = false;
      if (t[0] === "sudo") {
        if (t.length === 1) { say("использование: sudo команда"); return false; }
        su = true; t = t.slice(1);
        if (!sh.sudoOk) { say("[sudo] пароль для bit: "); say("(пароль печатается вслепую: на экране ничего не видно, это нормально)"); sh.sudoOk = true; }
        if (t[0] === "-i" || t[0] === "su") { say("(Постоянно работать под root опасно. В этой игре пишем sudo перед каждой командой.)"); return false; }
      }
      let name = t[0];
      const args = t.slice(1);
      const raw = t.join(" ");
      if (/^\.?\.?\//.test(name) || name.startsWith("~/")) {
        const w = where(name);
        if (!w.node) { say(`bash: ${name}: ${NOENT}`); caseTip(name); return false; }
        if (w.node.d) { say(`bash: ${name}: Это каталог`); return false; }
        sh.su = su; const r = runScript(w.node, false); sh.su = false;
        sh.ran.push({ cmd: "./", args: LX.path(w.node), sudo: su });
        return r !== false;
      }
      if ((name === "bash" || name === "sh") && args[0]) {
        const w = where(args[0]);
        if (!w.node || w.node.d) { say(`${name}: ${args[0]}: ${NOENT}`); return false; }
        sh.su = su; const r = runScript(w.node, true); sh.su = false;
        sh.ran.push({ cmd: "./", args: LX.path(w.node), sudo: su });
        return r !== false;
      }
      name = ALIAS[name] || name;
      if (ALIAS[t[0]]) tip = `«${t[0]}» в Linux тоже есть, но все пишут ls.`;
      if (NEED_PKG.includes(name) && !sh.pkgs.has(name)) {
        say(`Команда «${name}» не найдена, но может быть установлена с помощью:`); say(`sudo apt install ${name}`);
        tip = "Программы в Linux ставят из репозитория одной командой. Ubuntu даже подсказывает, какой.";
        sh.ran.push({ cmd: name, args: args.join(" "), sudo: su, fail: true });
        return false;
      }
      if (REPO[name] && sh.pkgs.has(name) && !CMD[name]) { say(`(Тут открылось бы окно программы ${name}: ${REPO[name].about}.)`); sh.ran.push({ cmd: name, args: args.join(" "), sudo: su }); return true; }
      const fn = name === "mv" ? (a) => CMD.cp(a, true) : name === "cp" ? (a) => CMD.cp(a, false) : CMD[name];
      if (!fn || (REPO[name] && !sh.pkgs.has(name) && !CMD[name])) {
        if (WINCMD[name.toLowerCase()]) {
          if (name.toLowerCase() === "type") say(`bash: type: ${args[0] || ""}: не найден`);
          else say(`${name}: команда не найдена`);
          tip = `«${name}» это команда Windows. В Linux: ${WINCMD[name.toLowerCase()]}`;
        } else if (CMD[name.toLowerCase()] && name !== name.toLowerCase()) {
          say(`${name}: команда не найдена`); tip = `Регистр важен! Команды Linux пишут маленькими буквами: ${name.toLowerCase()}`;
        } else if (REPO[name]) { say(`Команда «${name}» не найдена, но может быть установлена с помощью:`); say(`sudo apt install ${name}`); }
        else say(`${name}: команда не найдена`);
        return { unknown: true };
      }
      sh.su = su;
      let r;
      try { r = fn(args, raw); } finally { sh.su = false; }
      sh.ran.push({ cmd: name, args: args.join(" "), sudo: su, fail: r === false });
      if (!inner) sh.lastSudo = su;
      return r !== false;
    }

    sh.run = function (line) {
      out.length = 0; sh.cleared = false; tip = "";
      line = line.trim();
      if (!line) return { out: [], ok: true };
      sh.hist.push(line);
      // цепочки: a && b, a ; b
      const parts = [];
      let cur = "", q = null;
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (q) { if (c === q) q = null; cur += c; continue; }
        if (c === '"' || c === "'") { q = c; cur += c; continue; }
        if (c === "&" && line[i + 1] === "&") { parts.push([cur, "&&"]); cur = ""; i++; continue; }
        if (c === ";") { parts.push([cur, ";"]); cur = ""; continue; }
        cur += c;
      }
      parts.push([cur, null]);
      let ok = true, unknown = false, prevOp = null;
      for (const [cmd, op] of parts) {
        if (prevOp === "&&" && !ok) break;
        const r = one(cmd.trim());
        if (r && r.unknown) { unknown = true; ok = false; } else ok = !!r;
        prevOp = op;
      }
      const first = tokens(line)[0] || "";
      return { out: out.slice(), ok, cmd: first, unknown, tip };
    };
    sh.complete = function (line) {
      const m = line.match(/^(.*?)("?)([^\s"]*)$/);
      if (!m) return line;
      const frag = m[3];
      const cut = frag.lastIndexOf("/");
      const base = cut >= 0 ? frag.slice(0, cut + 1) : "";
      const stem = frag.slice(cut + 1);
      const dir = base ? where(base).node : sh.cwd;
      if (!dir || !dir.d) return line;
      const hits = Object.values(dir.kids).filter((n) => (!n.hidden || stem.startsWith(".")) && n.name.startsWith(stem)).sort((x, y) => x.name.localeCompare(y.name, "ru"));
      if (!hits.length) return line;
      const nm = hits[0].name + (hits[0].d ? "/" : "");
      const piece = base + nm;
      return m[1] + (/\s/.test(piece) ? '"' + piece + '"' : piece);
    };
    return sh;
  }
  A.bash = Bash;

  // ================================================================
  // kind "osdesk": четыре рабочих стола
  // ================================================================
  function findPath(roots, id) {
    const walk = (list, trail) => {
      for (const n of list || []) {
        const t = trail.concat(n);
        if (n.id === id) return t;
        const r = walk(n.kids, t);
        if (r) return r;
      }
      return null;
    };
    return walk(roots, []);
  }
  function index(roots) {
    const m = {};
    const walk = (list) => (list || []).forEach((n) => { if (n.id && !m[n.id]) m[n.id] = n; walk(n.kids); });
    walk(roots);
    return m;
  }
  const SKIN = {
    win: { home: "Рабочий стол", back: "←", close: "✕" },
    mac: { home: "Рабочий стол", back: "‹", close: "" },
    ubuntu: { home: "Рабочий стол", back: "‹", close: "✕" },
    android: { home: "Главный экран", back: "←", close: "" },
  };

  A.kinds.osdesk = {
    units: (L) => (L.tasks || []).length,
    mount(root, L, api) {
      let dead = false, ti = 0, T = null, desk = null, stack = [], menu = null, clicks = 0, hinted = false, stage = "go", lockd = false;
      const timers = [];
      const later = (ms, f) => { const id = setTimeout(() => { if (!dead) f(); }, reduced() ? Math.min(ms, 60) : ms); timers.push(id); };
      const tasks = L.shuffle ? shuffle(L.tasks) : L.tasks;
      const state = {}; // переключатели и действия по столам
      const idx = {};
      Object.keys(L.desks).forEach((k) => { idx[k] = index(L.desks[k].roots); state[k] = {}; Object.values(idx[k]).forEach((n) => { if (n.toggle != null) state[k][n.id] = !!n.toggle; }); });
      root.innerHTML = `
        <div class="od">
          <div class="od-task" data-task></div>
          <div class="od-dev" data-dev></div>
          <div class="od-msg" data-msg aria-live="polite"></div>
        </div>`;
      const $ = (s) => root.querySelector(s);
      const dev = $("[data-dev]"), taskEl = $("[data-task]"), msgEl = $("[data-msg]");
      const st = () => state[T.os];
      const ico = (n) => `<span class="od-i" aria-hidden="true">${n.icon || "▫"}</span>`;
      function msg(html, cls) { msgEl.className = "od-msg " + (cls || ""); msgEl.innerHTML = html; }

      function drawTask() {
        const D = L.desks[T.os];
        taskEl.innerHTML = `
          <div class="od-thead"><span class="od-tag">Задание ${ti + 1}/${tasks.length}</span><span class="od-os od-os-${D.skin}">${esc(D.name)}</span><span class="od-clicks mono">нажатий: <b data-cl>${clicks}</b></span></div>
          <p class="od-say">${T.say}</p>
          ${stage === "ask" ? askHTML() : `<div class="od-tbtns"><button type="button" class="linkbtn" data-hint>💡 Подсказка</button><span class="muted small" data-hintout>${hinted ? hintText() : ""}</span></div>`}`;
      }
      function hintText() {
        if (T.hint) return "Путь: " + T.hint;
        const gid = typeof T.goal === "string" ? T.goal : T.goal.toggle;
        const p = findPath(L.desks[T.os].roots, gid);
        return p ? "Путь: " + p.map((n) => n.label).join(" → ") : "";
      }
      function askHTML() {
        const a = T.ask;
        if (!a.order) a.order = shuffle(a.opts.map((_, k) => k));
        return `<div class="od-ask"><p><b>Вопрос:</b> ${a.q}</p><div class="od-opts">${a.order.map((k) => `<button type="button" class="btn ghost od-opt" data-opt="${k}">${esc(a.opts[k])}</button>`).join("")}</div></div>`;
      }

      // ---------- экран ----------
      const rootsAt = (at) => L.desks[T.os].roots.filter((n) => (n.at || "desk") === at);
      function nodeBtn(n, cls) {
        const on = n.toggle != null ? st()[n.id] : null;
        return `<button type="button" class="${cls}${n.danger ? " od-trap" : ""}" data-n="${esc(n.id)}" ${n.toggle != null ? `role="switch" aria-checked="${on}"` : ""}>${ico(n)}<span class="od-l">${esc(n.label)}</span>${n.toggle != null ? `<span class="od-sw${on ? " on" : ""}"><i></i></span>` : n.kids ? '<span class="od-chev">›</span>' : ""}</button>`;
      }
      function bodyHTML(n) {
        let h = "";
        if (n.note) h += `<p class="od-note">${n.note}</p>`;
        if (n.info) h += `<dl class="od-info">${n.info.map((r) => (Array.isArray(r) ? `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>` : `<div class="od-line">${esc(r)}</div>`)).join("")}</dl>`;
        if (n.kids) h += `<div class="od-list${n.grid ? " grid" : ""}">${n.kids.map((k) => nodeBtn(k, "od-row")).join("")}</div>`;
        if (n.term) h += `<pre class="od-term mono">${esc(n.term)}</pre>`;
        if (!h) h = `<p class="od-note muted">Пусто.</p>`;
        return h;
      }
      function winHTML() {
        if (!stack.length) return "";
        const n = stack[stack.length - 1], D = L.desks[T.os], S = SKIN[D.skin];
        const back = stack.length > 1 ? `<button type="button" class="od-back" data-back aria-label="Назад">${S.back}</button>` : "";
        if (D.skin === "android") return `<div class="od-app"><div class="od-appbar"><button type="button" class="od-back" data-back aria-label="Назад">${S.back}</button><b>${esc(n.label)}</b></div><div class="od-body">${bodyHTML(n)}</div></div>`;
        const title = D.skin === "mac"
          ? `<div class="od-tb"><span class="od-lights"><button type="button" class="od-l-r" data-close aria-label="Закрыть"></button><i></i><i></i></span>${back}<b>${esc(n.label)}</b></div>`
          : D.skin === "ubuntu"
            ? `<div class="od-tb">${back}<b>${esc(n.label)}</b><button type="button" class="od-x" data-close aria-label="Закрыть">✕</button></div>`
            : `<div class="od-tb">${back}<b>${ico(n)}${esc(n.label)}</b><span class="od-wbtn">—</span><span class="od-wbtn">☐</span><button type="button" class="od-x" data-close aria-label="Закрыть">✕</button></div>`;
        return `<div class="od-win">${title}<div class="od-body">${bodyHTML(n)}</div></div>`;
      }
      function menuHTML() {
        if (!menu) return "";
        const D = L.desks[T.os];
        return `<div class="od-menu od-menu-${D.skin}${menu.grid ? " grid" : ""}" data-menu><div class="od-mtitle">${ico(menu)}${esc(menu.label)}</div><div class="od-list${menu.grid ? " grid" : ""}">${menu.kids.map((k) => nodeBtn(k, "od-row")).join("")}</div></div>`;
      }
      function draw() {
        const D = L.desks[T.os];
        const clock = D.clock || "10:00";
        let h = "";
        if (D.skin === "android") {
          h = `<div class="od-phone"><div class="od-scr od-s-android${menu ? " shade" : ""}">
            <div class="od-status"><span>${clock}</span>${rootsAt("shade").length ? `<button type="button" class="od-shadebtn" data-shade aria-label="Шторка">⌄ шторка</button>` : ""}<span>📶 🔋86%</span></div>
            ${menu ? menuHTML() : ""}
            ${stack.length ? winHTML() : `<div class="od-home"><div class="od-hgrid">${rootsAt("home").map((n) => nodeBtn(n, "od-app-ic")).join("")}</div><div class="od-hdock">${rootsAt("dock").map((n) => nodeBtn(n, "od-app-ic")).join("")}</div></div>`}
            <div class="od-nav"><button type="button" data-back aria-label="Назад">◁</button><button type="button" data-home aria-label="Домой">○</button><button type="button" data-home aria-label="Недавние">▢</button></div>
          </div></div>`;
        } else {
          const top = D.skin === "mac"
            ? `<div class="od-top">${rootsAt("top").map((n) => nodeBtn(n, "od-topbtn")).join("")}<b class="od-appname">Finder</b><span class="od-sp"></span><span>📶 🔋</span><span>${clock}</span></div>`
            : D.skin === "ubuntu" ? `<div class="od-top">${rootsAt("top").map((n) => nodeBtn(n, "od-topbtn")).join("")}<span class="od-sp"></span><span>${clock}</span><span class="od-sp"></span>${rootsAt("tray").map((n) => nodeBtn(n, "od-topbtn")).join("") || "<span>📶 🔊 ⏻</span>"}</div>` : "";
          const dock = D.skin === "mac" ? `<div class="od-dock">${rootsAt("dock").map((n) => nodeBtn(n, "od-dk")).join("")}</div>`
            : D.skin === "ubuntu" ? `<div class="od-dockv">${rootsAt("dock").map((n) => nodeBtn(n, "od-dk")).join("")}</div>` : "";
          const bar = D.skin === "win" ? `<div class="od-bar">${rootsAt("bar").map((n) => nodeBtn(n, "od-tbtn")).join("")}<span class="od-sp"></span><span class="od-tray">📶 🔊 ${clock}</span></div>` : "";
          h = `<div class="od-scr od-s-${D.skin}">${top}${dock}<div class="od-desk">${rootsAt("desk").map((n) => nodeBtn(n, "od-dicon")).join("")}</div>${winHTML()}${menuHTML()}${bar}</div>`;
        }
        dev.className = "od-dev od-dev-" + D.skin;
        dev.innerHTML = h;
        const cl = $("[data-cl]"); if (cl) cl.textContent = clicks;
      }

      function startTask(k) {
        ti = k; T = tasks[k]; stack = []; menu = null; clicks = 0; hinted = false; stage = "go"; lockd = false;
        if (T.ask) T.ask.order = null;
        if (T.reset) Object.keys(T.reset).forEach((id) => { st()[id] = T.reset[id]; });
        drawTask(); draw();
        msg(L.tip || (L.desks[T.os].skin === "android" ? "Нажимай на значки, как на телефоне. ◁ назад, ○ на главный экран." : "Нажимай на значки, меню и пункты, как на настоящем компьютере. ✕ закрывает окно."), "info");
      }

      function reached() {
        if (T.ask) { stage = "ask"; drawTask(); fx("ok"); msg("Нашёл! Теперь ответь на вопрос: ответ на экране.", "ok"); try { taskEl.scrollIntoView({ block: "nearest", behavior: reduced() ? "auto" : "smooth" }); } catch (e) { /* ничего */ } return; }
        win();
      }
      function win() {
        lockd = true;
        fx("ok");
        const par = T.par || (findPath(L.desks[T.os].roots, typeof T.goal === "string" ? T.goal : T.goal.toggle) || []).length || 3;
        let pts = Math.max(40, 140 - Math.max(0, clicks - par) * 10);
        if (hinted) pts = Math.round(pts * 0.6);
        api.hit(pts);
        msg(`<b>Готово!</b> ${T.after || ""} <span class="muted">(${clicks} ${clicks % 10 === 1 && clicks !== 11 ? "нажатие" : clicks % 10 >= 2 && clicks % 10 <= 4 && (clicks < 12 || clicks > 14) ? "нажатия" : "нажатий"})</span>`, "ok");
        dev.classList.remove("od-win-fx"); void dev.offsetWidth; dev.classList.add("od-win-fx");
        const go = () => { if (ti + 1 < tasks.length) startTask(ti + 1); else api.done([]); };
        if (api.pace) later(500, () => api.pace(T.after || "Задание выполнено!", go));
        else later(1100, go);
      }
      function check(n) {
        const g = T.goal;
        if (typeof g === "string") { if (n.id === g) reached(); return; }
        if (g.toggle && st()[g.toggle] === g.to) reached();
      }

      function press(id) {
        if (lockd || stage !== "go") return;
        const all = idx[T.os];
        const n = all[id];
        if (!n) return;
        clicks++;
        if (n.danger) {
          fx("err");
          dev.classList.remove("od-shake"); void dev.offsetWidth; dev.classList.add("od-shake");
          msg(`<b>Стоп!</b> ${n.danger}`, "bad");
          api.miss(n.danger.replace(/<[^>]+>/g, ""), { what: n.label });
          draw();
          return;
        }
        if (n.toggle != null) {
          st()[n.id] = !st()[n.id];
          fx("tog", st()[n.id]);
          if (n.warn && !st()[n.id] === false) { /* ничего */ }
          draw();
          check(n);
          return;
        }
        if (n.act && !n.kids) {
          fx("tap");
          msg(n.act, "info");
          st()["act:" + n.id] = true;
          draw();
          check(n);
          return;
        }
        fx("open");
        const fromMenu = !!(menu && menu.kids.includes(n));
        if (n.menu) { menu = menu === n ? null : n; draw(); check(n); return; }
        menu = null;
        const inWin = stack.length && (stack[stack.length - 1].kids || []).includes(n);
        if (inWin) stack.push(n); else stack = [n];
        void fromMenu;
        draw();
        check(n);
      }

      root.addEventListener("click", (e) => {
        if (dead) return;
        const o = e.target.closest("[data-opt]");
        if (o && stage === "ask" && !lockd) {
          const k = +o.dataset.opt;
          if (k === T.ask.ok) { o.classList.add("ok"); stage = "done"; win(); }
          else {
            fx("err"); o.classList.add("bad"); o.disabled = true;
            const why = T.ask.why || "Посмотри внимательно на экран: ответ там написан.";
            msg(`<b>Не то.</b> ${why}`, "bad");
            api.miss(why.replace(/<[^>]+>/g, ""), { what: T.ask.opts[k] });
          }
          return;
        }
        if (e.target.closest("[data-hint]")) { hinted = true; const h = $("[data-hintout]"); if (h) h.textContent = hintText(); return; }
        const b = e.target.closest("[data-n]");
        if (b) { press(b.dataset.n); return; }
        if (lockd) return;
        if (e.target.closest("[data-back]")) {
          fx("back");
          if (menu) menu = null; else if (stack.length) stack.pop();
          clicks++; draw(); return;
        }
        if (e.target.closest("[data-close]") || e.target.closest("[data-home]")) { fx("back"); stack = []; menu = null; clicks++; draw(); return; }
        if (e.target.closest("[data-shade]")) { const s = L.desks[T.os].roots.find((n) => n.at === "shade"); if (s) { menu = menu === s ? null : s; clicks++; fx("open"); draw(); } return; }
        // нажали мимо меню: закрыть его
        if (menu && !e.target.closest("[data-menu]") && e.target.closest(".od-scr")) { menu = null; draw(); }
      });
      startTask(0);
      return { destroy() { dead = true; timers.forEach(clearTimeout); } };
    },
  };
})();
