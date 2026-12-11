// Живые схемы урока 10 «Файлы, пути, командная строка».
//   <div data-fx-name></div>   анатомия имени файла: имя, расширение, чем откроется, как покажет Проводник
//   <div data-fx-tree></div>   дерево папок: нажми «Откуда» и «Куда», увидишь полный и относительный путь
//   <div data-fx-term></div>   песочница: настоящая командная строка на виртуальном диске (нужен arena-files.js)
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const lc = (s) => String(s).toLowerCase();

  // ---------- анатомия имени ----------
  const TYPES = {
    jpg: ["🖼", "Фотография JPEG", "Фотографии (Просмотр изображений)", 0], jpeg: ["🖼", "Фотография JPEG", "Фотографии", 0], png: ["🖼", "Картинка PNG", "Фотографии", 0],
    gif: ["🖼", "Анимация GIF", "Фотографии или браузер", 0], mp3: ["🎵", "Музыка MP3", "Медиаплеер", 0], wav: ["🎵", "Звук WAV", "Медиаплеер", 0],
    mp4: ["🎬", "Видео MP4", "Кино и ТВ, VLC", 0], mkv: ["🎬", "Видео MKV", "VLC", 0], txt: ["📄", "Текстовый документ", "Блокнот", 0],
    docx: ["📝", "Документ Word", "Microsoft Word, LibreOffice", 0], pdf: ["📕", "Документ PDF", "Браузер или Adobe Reader", 0], xlsx: ["📊", "Таблица Excel", "Excel", 0],
    pptx: ["📽", "Презентация", "PowerPoint", 0], zip: ["📦", "Архив ZIP", "Проводник или 7-Zip", 0], rar: ["📦", "Архив RAR", "WinRAR, 7-Zip", 0], "7z": ["📦", "Архив 7z", "7-Zip", 0],
    exe: ["⚙", "Приложение", "ЗАПУСТИТСЯ как программа", 2], msi: ["⚙", "Установщик Windows", "ЗАПУСТИТСЯ установка", 2], bat: ["⚙", "Пакетный файл", "ВЫПОЛНИТ команды", 2],
    cmd: ["⚙", "Сценарий команд", "ВЫПОЛНИТ команды", 2], scr: ["⚙", "Заставка (программа!)", "ЗАПУСТИТСЯ как программа", 2], js: ["⚙", "Сценарий JScript", "ВЫПОЛНИТ скрипт", 2],
    vbs: ["⚙", "Сценарий VBScript", "ВЫПОЛНИТ скрипт", 2], lnk: ["↗", "Ярлык", "откроет то, на что указывает", 1], html: ["🌐", "Веб-страница", "Браузер", 0],
    iso: ["💿", "Образ диска", "Проводник подключит как диск", 0], dll: ["🧩", "Библиотека", "Сама не открывается, её используют программы", 1], sys: ["🧩", "Системный файл (драйвер)", "Не открывать и не трогать", 1],
    tmp: ["🗑", "Временный файл", "Обычно мусор", 0], ini: ["🔧", "Настройки", "Блокнот", 0], log: ["📃", "Журнал", "Блокнот", 0], py: ["🐍", "Программа на Python", "Python, если установлен", 1],
  };
  function nameW(el) {
    const presets = ["котик.jpg", "котик.jpg.exe", "реферат.docx", "отчёт.2026.pdf", "игры.zip", "README", "заставка.scr", "мой файл.txt"];
    el.classList.add("fx-box");
    el.innerHTML = `
      <div class="fx-name-in"><label>Имя файла <input class="mono" data-n value="котик.jpg.exe" spellcheck="false" autocomplete="off" autocapitalize="none"></label></div>
      <div class="fx-presets">${presets.map((p) => `<button type="button" class="fx-chip mono" data-p="${esc(p)}">${esc(p)}</button>`).join("")}</div>
      <div class="fx-anat" data-a></div>
      <label class="pq-tog"><input type="checkbox" data-hide checked> Скрывать расширения для известных типов (так Windows делает по умолчанию)</label>
      <div class="fx-shown" data-s></div>`;
    const inp = el.querySelector("[data-n]"), a = el.querySelector("[data-a]"), s = el.querySelector("[data-s]"), hide = el.querySelector("[data-hide]");
    function draw() {
      const v = inp.value.trim();
      const bad = /[\\/:*?"<>|]/.test(v);
      const i = v.lastIndexOf(".");
      const base = i > 0 ? v.slice(0, i) : v, ext = i > 0 ? v.slice(i + 1) : "";
      const T = TYPES[lc(ext)] || (ext ? ["📄", "Файл «" + ext.toUpperCase() + "»", "Windows спросит, чем открыть", 0] : ["📄", "Файл без расширения", "Windows не знает, чем открыть", 1]);
      const inner = base.lastIndexOf(".") > 0 ? base.slice(base.lastIndexOf(".") + 1) : "";
      if (bad) { a.innerHTML = `<p class="fx-warn">В имени файла нельзя символы <span class="mono">\\ / : * ? " &lt; &gt; |</span>. Windows скажет: «Имя файла не должно содержать следующих знаков».</p>`; s.innerHTML = ""; return; }
      a.innerHTML = `
        <div class="fx-parts mono"><span class="fx-base" title="имя">${esc(base) || "&nbsp;"}</span>${ext ? `<span class="fx-dot">.</span><span class="fx-ext${T[3] === 2 ? " danger" : ""}" title="расширение">${esc(ext)}</span>` : ""}</div>
        <div class="fx-labels"><span>имя</span>${ext ? "<span>расширение</span>" : ""}</div>
        <div class="fx-info"><span class="fx-big">${T[0]}</span><div><b>${esc(T[1])}</b><br>Двойной щелчок: ${esc(T[2])}</div></div>
        ${inner && T[3] === 2 ? `<p class="fx-warn">⚠ Двойное расширение! «.${esc(inner)}» только часть имени, а настоящее расширение последнее: <b>.${esc(ext)}</b>. Это программа в костюме. Не открывай!</p>` : ""}
        ${T[3] === 2 && !inner ? `<p class="fx-warn">Это программа. Запускай, только если сам скачал её с официального сайта.</p>` : ""}`;
      const known = !!TYPES[lc(ext)];
      const shown = hide.checked && known && ext ? base : v;
      s.innerHTML = `<span class="muted">Проводник покажет:</span> <span class="fx-file"><span>${T[0]}</span> ${esc(shown)}</span>${hide.checked && known && inner && T[3] === 2 ? ` <b class="fx-red">← выглядит как .${esc(inner)}!</b>` : ""}`;
    }
    el.addEventListener("input", draw);
    el.addEventListener("change", draw);
    el.addEventListener("click", (e) => { const p = e.target.closest("[data-p]"); if (p) { inp.value = p.dataset.p; draw(); } });
    draw();
  }

  // ---------- дерево и пути ----------
  const TREE = { "C:": { "Users": { "Бит": { "Desktop": { "заметка.txt": 1 }, "Documents": { "реферат.docx": 1, "Школа": { "история.docx": 1 } }, "Music": { "трек.mp3": 1 }, "Pictures": { "море.jpg": 1, "Скриншоты": { "рекорд.png": 1 } } }, "Нибл": { "Documents": { "секрет.txt": 1 } } }, "Windows": { "System32": { "notepad.exe": 1, "cmd.exe": 1 } }, "Program Files": { "Пиксельград": { "game.exe": 1 } } } };
  function treeW(el) {
    el.classList.add("fx-box");
    let from = "C:\\Users\\Бит\\Documents", to = "C:\\Users\\Бит\\Music\\трек.mp3", mode = "to";
    const rows = [];
    (function walk(o, path, depth) {
      for (const k of Object.keys(o)) {
        const p = path ? (path.endsWith(":") ? path + "\\" + k : path + "\\" + k) : k;
        const dir = typeof o[k] === "object";
        rows.push({ p, k, dir, depth });
        if (dir) walk(o[k], p, depth + 1);
      }
    })(TREE, "", 0);
    el.innerHTML = `
      <div class="fx-mode"><button type="button" class="fx-chip" data-m="from">📍 Выбрать «Я здесь»</button><button type="button" class="fx-chip on" data-m="to">🎯 Выбрать «Куда»</button></div>
      <div class="fx-tree mono" data-t></div>
      <div class="fx-paths" data-o></div>`;
    const t = el.querySelector("[data-t]"), o = el.querySelector("[data-o]");
    const disp = (p) => (/^[A-Z]:$/.test(p) ? p + "\\" : p);
    function rel(a, b) {
      const A = a.split("\\"), B = b.split("\\");
      let i = 0; while (i < A.length && i < B.length && lc(A[i]) === lc(B[i])) i++;
      const up = A.length - i, down = B.slice(i);
      return { up, down, text: Array(up).fill("..").concat(down).join("\\") || "." };
    }
    function draw() {
      t.innerHTML = rows.map((r) => `<button type="button" class="fx-row${r.dir ? " dir" : ""}${r.p === from ? " from" : ""}${r.p === to ? " to" : ""}" style="--d:${r.depth}" data-r="${esc(r.p)}">${r.dir ? (r.depth ? "📁" : "💽") : "📄"} ${esc(r.k)}${r.depth ? "" : "\\"}${r.p === from ? " <i>📍 я здесь</i>" : ""}${r.p === to ? " <i>🎯 куда</i>" : ""}</button>`).join("");
      const R = rel(from, to);
      o.innerHTML = `
        <p><b>Полный (абсолютный) путь</b> к цели, работает откуда угодно:</p>
        <div class="pq-path mono">${esc(disp(to))}</div>
        <p><b>Относительный путь</b> от 📍 <span class="mono">${esc(disp(from))}</span>:</p>
        <div class="pq-path mono">${esc(R.text)}</div>
        <p class="muted small">${R.up ? `Подняться вверх ${R.up} ${R.up === 1 ? "раз" : R.up < 5 ? "раза" : "раз"} (каждое «..» это шаг к родительской папке)` : "Подниматься не нужно"}${R.down.length ? `, потом спуститься: ${R.down.map(esc).join(" → ")}.` : "."}</p>`;
    }
    el.addEventListener("click", (e) => {
      const m = e.target.closest("[data-m]");
      if (m) { mode = m.dataset.m; el.querySelectorAll("[data-m]").forEach((b) => b.classList.toggle("on", b === m)); return; }
      const r = e.target.closest("[data-r]");
      if (!r) return;
      const row = rows.find((x) => x.p === r.dataset.r);
      if (mode === "from") { if (!row.dir) return; from = row.p; } else to = row.p;
      draw();
    });
    draw();
  }

  // ---------- песочница командной строки ----------
  function termW(el) {
    const A = window.Arena;
    if (!A || !A.shell || !A.vfs) { el.innerHTML = '<p class="muted">Песочница не загрузилась.</p>'; return; }
    const SPEC = () => ({
      "C:": {
        "Users": { "Бит": { "Documents": { "реферат.docx": 24576, "план.txt": "1. Урок 10\n2. Попробовать dir, cd, mkdir", "Школа": { "история.docx": 30720 } }, "Pictures": { "море.jpg": 2457600, "кот.png": 811008 }, "Music": { "трек.mp3": 4718592 }, "Downloads": { "мем.png": 312000, "~tmp1.tmp": 4096, "~tmp2.tmp": 4096 }, "AppData|h": { "Local": { "Temp": {} } } } },
        "Windows": { "System32": { "notepad.exe": 360448, "cmd.exe": 289792 } },
      },
      "D:": { "Бэкап": {} },
    });
    el.classList.add("fx-box");
    el.innerHTML = `
      <div class="tx-win">
        <div class="tx-title"><span>▣ Песочница: командная строка</span><button type="button" class="linkbtn" data-reset>↺ сбросить диск</button></div>
        <div class="tx-screen" data-scr role="log"></div>
        <form class="tx-in" data-form autocomplete="off"><label class="tx-prompt mono" data-pr></label><input class="mono" data-c type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Команда"></form>
      </div>
      <div class="tx-chips">${["dir", "cd Documents", "cd ..", "type план.txt", "mkdir Новая", "tree /f", "dir /a", "help", "cls"].map((c) => `<button type="button" class="tx-chip mono" data-q="${esc(c)}">${esc(c)}</button>`).join("")}</div>`;
    const scr = el.querySelector("[data-scr]"), inp = el.querySelector("[data-c]"), pr = el.querySelector("[data-pr]");
    let sh = null;
    const hist = []; let hp = 0;
    const line = (t, c) => { const d = document.createElement("div"); d.className = "tx-l" + (c ? " " + c : ""); d.textContent = t; scr.appendChild(d); };
    function reset() {
      const root = A.vfs.build(SPEC());
      sh = A.shell(root, A.vfs.get(root, "C:\\Users\\Бит"));
      scr.innerHTML = "";
      line("Microsoft Windows [Version 10.0.19044.5737]", "dim");
      line("Песочница: тут можно всё, диск ненастоящий. Начни с dir или help.", "dim");
      line("");
      pr.innerHTML = "<bdi>" + esc(A.vfs.path(sh.cwd) + ">") + "</bdi>";
    }
    function run(v) {
      line(A.vfs.path(sh.cwd) + ">" + v, "cmd");
      if (v.trim()) { hist.push(v); hp = hist.length; }
      const r = sh.run(v);
      if (sh.cleared) scr.innerHTML = "";
      r.out.forEach((t) => line(t, r.ok ? "" : "err"));
      line("");
      pr.innerHTML = "<bdi>" + esc(A.vfs.path(sh.cwd) + ">") + "</bdi>";
      scr.scrollTop = scr.scrollHeight;
    }
    el.querySelector("[data-form]").addEventListener("submit", (e) => { e.preventDefault(); const v = inp.value; inp.value = ""; run(v); });
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Tab") { e.preventDefault(); inp.value = sh.complete(inp.value); }
      else if (e.key === "ArrowUp" && hist.length) { e.preventDefault(); hp = Math.max(0, hp - 1); inp.value = hist[hp]; }
      else if (e.key === "ArrowDown" && hist.length) { e.preventDefault(); hp = Math.min(hist.length, hp + 1); inp.value = hist[hp] || ""; }
    });
    el.addEventListener("click", (e) => {
      const q = e.target.closest("[data-q]");
      if (q) { run(q.dataset.q); return; }
      if (e.target.closest("[data-reset]")) reset();
    });
    reset();
  }

  function init() {
    document.querySelectorAll("[data-fx-name]").forEach(nameW);
    document.querySelectorAll("[data-fx-tree]").forEach(treeW);
    document.querySelectorAll("[data-fx-term]").forEach(termW);
    // аватары героев в репликах, если os-widgets.js не подключён
    document.querySelectorAll(".hd-ava[data-hd]").forEach((el) => { if (!el.innerHTML.trim() && window.Arena && window.Arena.sprite) el.innerHTML = window.Arena.sprite(el.dataset.hd, "hd-ava-svg"); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
