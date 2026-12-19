// Живые схемы урока 11 «Windows, Linux, macOS, Android».
//   <div data-fx-ostime></div>   лента истории ОС: годы, семьи (Unix, DOS/Windows, NT, мобильные), фильтр по семье
//   <div data-fx-oscmp></div>    карточки четырёх систем: ядро, автор, цена, установщики, команды, пути, файловая система
//   <div data-fx-bash></div>     песочница: терминал Ubuntu на виртуальном диске (нужен arena-linux.js)
//   <div data-fx-compat></div>   «Запустится ли?»: выбери файл и систему, узнай, что будет и чем помочь
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---------- лента истории ----------
  const FAM = {
    unix: { n: "Семья Unix", c: "#ffe066" },
    win: { n: "DOS и Windows", c: "#6cc7ff" },
    mob: { n: "Телефоны", c: "#5cff8a" },
  };
  const EVENTS = [
    [1969, "unix", "Unix", "В лаборатории Bell Labs Кен Томпсон и Деннис Ритчи пишут Unix. Его идеи (всё есть файл, маленькие команды, многопользовательность) живут до сих пор в Linux, macOS и Android."],
    [1972, "unix", "Язык C", "Ритчи придумывает язык C и переписывает на нём Unix. Теперь систему можно переносить на разные компьютеры. На C написаны и ядро Linux, и большая часть Windows."],
    [1981, "win", "MS-DOS", "Microsoft делает MS-DOS для компьютера IBM PC. Чёрный экран, буквы дисков C:, команды dir и cd. Наш cmd из урока 10 его прямой потомок."],
    [1983, "unix", "Проект GNU", "Ричард Столлман начинает проект GNU: свободный Unix, который можно изучать, менять и раздавать. Отсюда большинство команд Linux: ls, cp, bash."],
    [1984, "unix", "Macintosh", "Apple выпускает Macintosh с окнами и мышкой. Окна видели до этого в лаборатории Xerox, но Mac сделал их массовыми."],
    [1985, "win", "Windows 1.0", "Первая Windows: пока это просто окна поверх DOS."],
    [1991, "unix", "Linux", "21-летний финский студент Линус Торвальдс пишет ядро ОС «просто как хобби, ничего серьёзного». Вместе с программами GNU получается Linux."],
    [1993, "win", "Windows NT", "Microsoft делает новое ядро NT, надёжное и для серверов. На этом ядре стоят Windows XP, 7, 10 и 11. Тот самый ntoskrnl.exe."],
    [1993, "unix", "Debian", "Появляется Debian, один из первых больших дистрибутивов Linux. Ubuntu потом вырастет из него."],
    [1995, "win", "Windows 95", "Кнопка «Пуск» и панель задач. С тех пор они почти не изменились."],
    [2001, "unix", "Mac OS X", "Apple строит новую систему на основе Unix (BSD и NeXTSTEP). Её внуки: macOS, iOS, iPadOS, watchOS."],
    [2001, "win", "Windows XP", "Домашняя Windows переходит на ядро NT. XP прожила больше 12 лет."],
    [2004, "unix", "Ubuntu", "Компания Canonical выпускает Ubuntu: Linux, который легко поставить. «Убунту» на языках Африки значит «человечность»."],
    [2007, "mob", "iPhone", "Первый iPhone с системой iOS: телефон без кнопок, с пальцем вместо стилуса."],
    [2008, "mob", "Android", "Первый телефон на Android. Внутри ядро Linux, снаружи сервисы Google. Через несколько лет Android станет самой массовой системой в мире."],
    [2015, "win", "Windows 10", "Одна Windows для компьютеров и планшетов. Наш учебный ПК на Windows 10 LTSC."],
    [2017, "unix", "Linux на всех суперкомпьютерах", "Все 500 самых мощных суперкомпьютеров мира работают на Linux. Так и осталось."],
    [2021, "win", "Windows 11", "Новый вид «Пуска» по центру и строгие требования к железу (TPM 2.0 из урока 6)."],
    [2022, "unix", "Steam Deck", "Игровая консоль на Linux (SteamOS). Игры для Windows запускает слой Proton."],
    [2025, "win", "Конец Windows 10", "14 октября 2025 года закончилась обычная поддержка Windows 10: обычные выпуски больше не получают исправлений безопасности. Версии LTSC поддерживаются дольше."],
  ];
  function timeW(el) {
    el.classList.add("fx-box");
    let fam = "all", sel = 6;
    function draw() {
      const list = EVENTS.map((e, i) => ({ e, i })).filter(({ e }) => fam === "all" || e[1] === fam);
      if (!list.some((x) => x.i === sel)) sel = list[0].i;
      const ev = EVENTS[sel];
      el.innerHTML = `
        <div class="ot-fams"><button type="button" class="fx-chip${fam === "all" ? " on" : ""}" data-f="all">Все</button>${Object.keys(FAM).map((k) => `<button type="button" class="fx-chip${fam === k ? " on" : ""}" data-f="${k}" style="--fc:${FAM[k].c}">● ${FAM[k].n}</button>`).join("")}</div>
        <div class="ot-track" data-track>${list.map(({ e, i }) => `<button type="button" class="ot-dot${i === sel ? " on" : ""}" data-i="${i}" style="--fc:${FAM[e[1]].c}"><b>${e[0]}</b><span>${esc(e[2])}</span></button>`).join("")}</div>
        <div class="ot-card" style="--fc:${FAM[ev[1]].c}"><span class="ot-year mono">${ev[0]}</span><h4>${esc(ev[2])}</h4><p>${esc(ev[3])}</p><span class="ot-fam">${FAM[ev[1]].n}</span>
          <div class="ot-nav"><button type="button" class="btn ghost" data-step="-1">◀</button><button type="button" class="btn ghost" data-step="1">▶</button></div></div>`;
      const on = el.querySelector(".ot-dot.on");
      if (on) { const tr = el.querySelector("[data-track]"); tr.scrollLeft = on.offsetLeft - tr.clientWidth / 2 + on.clientWidth / 2; }
    }
    el.addEventListener("click", (e) => {
      const f = e.target.closest("[data-f]"); if (f) { fam = f.dataset.f; draw(); return; }
      const d = e.target.closest("[data-i]"); if (d) { sel = +d.dataset.i; draw(); return; }
      const s = e.target.closest("[data-step]");
      if (s) {
        const list = EVENTS.map((x, i) => i).filter((i) => fam === "all" || EVENTS[i][1] === fam);
        const k = list.indexOf(sel) + +s.dataset.step;
        if (k >= 0 && k < list.length) { sel = list[k]; draw(); }
      }
    });
    draw();
  }

  // ---------- карточки систем ----------
  const ROWS = ["Чья", "Ядро", "Цена", "Где живёт", "Установщики", "Откуда программы", "Командная строка", "Домашняя папка", "Файловая система", "Главный пользователь", "Талисман"];
  const OS = {
    win: { n: "Windows", i: "🪟", c: "#6cc7ff", v: ["Microsoft (США), с 1985", "Windows NT (ntoskrnl.exe)", "Платная лицензия (часто уже вшита в ноутбук)", "Примерно 7 из 10 компьютеров, игры, офисы", ".exe, .msi", "Сайты разработчиков, Microsoft Store, winget", "cmd и PowerShell", "C:\\Users\\Бит", "NTFS", "Администратор (окно «Разрешить изменения?»)", "Официального нет"] },
    lin: { n: "Linux", i: "🐧", c: "#ffe066", v: ["Сообщество, Линус Торвальдс, с 1991", "Linux", "Бесплатно, открытый код", "Серверы, суперкомпьютеры, роутеры, телевизоры, Steam Deck, 4–5 из 100 компьютеров", ".deb, .rpm, Snap, Flatpak, AppImage", "Репозиторий: sudo apt install, Центр приложений", "bash (терминал)", "/home/bit (коротко ~)", "ext4", "root (через sudo)", "Пингвин Tux"] },
    mac: { n: "macOS", i: "🍏", c: "#e6e9ef", v: ["Apple (США), с 2001 (Mac OS X)", "XNU (Darwin), семья Unix", "Бесплатно, но только на компьютерах Apple", "Ноутбуки и компьютеры Mac: дизайн, видео, музыка", ".dmg, .pkg, .app", "App Store, сайты разработчиков, Homebrew", "Терминал: zsh", "/Users/bit", "APFS", "Администратор (пароль или Touch ID)", "Раньше были кошки: Tiger, Leopard"] },
    and: { n: "Android", i: "🤖", c: "#5cff8a", v: ["Google (США), с 2008", "Linux (свой вариант)", "Бесплатно для производителей телефонов", "Примерно 7 из 10 телефонов, планшеты, часы, ТВ-приставки", ".apk (.aab для Google Play)", "Google Play, магазины производителей (RuStore, Galaxy Store…)", "Есть, но спрятана (adb для разработчиков)", "/storage/emulated/0", "ext4 или F2FS", "Нет: рут-доступ закрыт, приложения спрашивают разрешения", "Зелёный робот"] },
  };
  function cmpW(el) {
    el.classList.add("fx-box");
    let cur = "lin", all = false;
    function draw() {
      el.innerHTML = `
        <div class="oc-tabs">${Object.keys(OS).map((k) => `<button type="button" class="oc-tab${!all && cur === k ? " on" : ""}" data-k="${k}" style="--fc:${OS[k].c}"><span>${OS[k].i}</span>${OS[k].n}</button>`).join("")}<button type="button" class="oc-tab${all ? " on" : ""}" data-all>▦ Все рядом</button></div>
        ${all ? `<div class="table-wrap"><table class="tbl oc-tbl"><thead><tr><th></th>${Object.keys(OS).map((k) => `<th>${OS[k].i} ${OS[k].n}</th>`).join("")}</tr></thead><tbody>${ROWS.map((r, i) => `<tr><td><b>${r}</b></td>${Object.keys(OS).map((k) => `<td>${esc(OS[k].v[i])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`
        : `<div class="oc-card" style="--fc:${OS[cur].c}"><div class="oc-big">${OS[cur].i}</div><h4>${OS[cur].n}</h4><dl>${ROWS.map((r, i) => `<div><dt>${r}</dt><dd>${esc(OS[cur].v[i])}</dd></div>`).join("")}</dl></div>`}`;
    }
    el.addEventListener("click", (e) => {
      const t = e.target.closest("[data-k]"); if (t) { cur = t.dataset.k; all = false; draw(); return; }
      if (e.target.closest("[data-all]")) { all = true; draw(); }
    });
    draw();
  }

  // ---------- песочница bash ----------
  function bashW(el) {
    const A = window.Arena;
    if (!A || !A.bash || !A.lfs) { el.innerHTML = '<p class="muted">Песочница не загрузилась.</p>'; return; }
    const SPEC = () => ({
      home: { bit: { "Документы": { "план.txt": "1. Урок 11\n2. Попробовать ls, cd, cat, sudo apt install cowsay", "реферат.odt": 24576 }, "Изображения": { "кот.png": 811008, "Кот.png": 790000 }, "Загрузки": { "~tmp1.tmp": 4096 }, ".bashrc": "# настройки bash" } },
      etc: { "os-release": 'PRETTY_NAME="Ubuntu 24.04.1 LTS"\nVERSION_ID="24.04"', hostname: "ubuntu" },
      bin: { "ls|x": 142312, "bash|x": 1446024 }, usr: { bin: {} }, tmp: {}, var: { log: {} }, root: {},
    });
    el.classList.add("fx-box");
    el.innerHTML = `
      <div class="tx tx-bash"><div class="tx-win">
        <div class="tx-title"><span>▣ Песочница: терминал Ubuntu</span><button type="button" class="linkbtn" data-reset>↺ сбросить</button></div>
        <div class="tx-screen" data-scr role="log"></div>
        <form class="tx-in" data-form autocomplete="off"><label class="tx-prompt mono" data-pr></label><input class="mono" data-c type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Команда"></form>
      </div></div>
      <div class="tx-chips">${["ls", "pwd", "cd Документы", "cat план.txt", "cd ..", "ls -a", "cd /", "uname -a", "sudo apt install cowsay", "cowsay Привет", "help", "clear"].map((c) => `<button type="button" class="tx-chip mono" data-q="${esc(c)}">${esc(c)}</button>`).join("")}</div>`;
    const scr = el.querySelector("[data-scr]"), inp = el.querySelector("[data-c]"), pr = el.querySelector("[data-pr]");
    let sh = null;
    const hist = []; let hp = 0;
    const line = (t, c) => { const d = document.createElement("div"); d.className = "tx-l" + (c ? " " + c : ""); d.textContent = t; scr.appendChild(d); };
    const drawPr = () => { pr.innerHTML = "<bdi>" + sh.promptHTML() + "</bdi>"; };
    function reset() {
      const root = A.lfs.build(SPEC());
      sh = A.bash(root, A.lfs.get(root, "/home/bit"));
      scr.innerHTML = "";
      line("Добро пожаловать в Ubuntu 24.04.1 LTS (GNU/Linux 6.8.0-49-generic x86_64)", "dim");
      line("Песочница: можно всё, диск ненастоящий. Начни с ls или help.", "dim");
      line("");
      drawPr();
    }
    function run(v) {
      line(sh.prompt() + v, "cmd");
      if (v.trim()) { hist.push(v); hp = hist.length; }
      const r = sh.run(v);
      if (sh.cleared) scr.innerHTML = "";
      r.out.forEach((t) => line(t, r.ok ? "" : "err"));
      if (r.tip) line("💡 " + r.tip, "warn");
      line("");
      drawPr();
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

  // ---------- «Запустится ли?» ----------
  const FILES = [
    ["setup.exe", "⚙", { win: [2, "Да: это программа Windows."], lin: [1, "Сам не запустится. Можно попробовать Wine (слой совместимости) или виртуальную машину с Windows."], mac: [1, "Сам не запустится: macOS не понимает формат .exe. Выход: виртуальная машина или версия программы для Mac."], and: [0, "Нет. Телефону нужен .apk, а ещё у него другой процессор (ARM)."] }],
    ["Telegram.dmg", "💿", { win: [0, "Нет: .dmg это образ диска для Mac. Скачай версию для Windows."], lin: [0, "Нет. Для Linux у Telegram своя версия."], mac: [2, "Да: открыть .dmg и перетащить программу в «Программы»."], and: [0, "Нет: на телефон ставят Telegram из Google Play."] }],
    ["game.deb", "📦", { win: [0, "Нет: .deb это пакет Debian и Ubuntu."], lin: [2, "Да, в Ubuntu и Debian (sudo apt install ./game.deb). В Fedora нужен .rpm."], mac: [0, "Нет."], and: [0, "Нет: хоть Android и на ядре Linux, пакеты у него свои, .apk."] }],
    ["maps.apk", "🤖", { win: [1, "Сам не запустится. Есть эмуляторы Android для компьютера (например, для разработчиков)."], lin: [1, "Только в эмуляторе Android."], mac: [1, "Только в эмуляторе."], and: [2, "Да. Но .apk с сайтов опасны: ставь из Google Play."] }],
    ["фото.jpg", "🖼", { win: [2, "Да: картинки, музыка, видео и PDF это общие форматы, их открывают все системы."], lin: [2, "Да."], mac: [2, "Да."], and: [2, "Да."] }],
    ["сайт в браузере", "🌐", { win: [2, "Да: браузер есть везде. Веб-приложения самые «всеядные»."], lin: [2, "Да."], mac: [2, "Да."], and: [2, "Да."] }],
    ["Minecraft Java", "⛏", { win: [2, "Да: игра на Java, есть для Windows, Linux и Mac."], lin: [2, "Да: Java работает и в Linux."], mac: [2, "Да."], and: [0, "Нет: на телефоне другая версия, Minecraft Bedrock."] }],
    ["чистка.bat", "⚙", { win: [2, "Да: это команды cmd. Но незнакомые .bat не запускаем!"], lin: [0, "Нет: в Linux свои скрипты, .sh для bash."], mac: [0, "Нет."], and: [0, "Нет."] }],
  ];
  const OSN = { win: "🪟 Windows", lin: "🐧 Linux", mac: "🍏 macOS", and: "🤖 Android" };
  function compatW(el) {
    el.classList.add("fx-box");
    let f = 0, o = "mac";
    function draw() {
      const [name, icon, map] = FILES[f];
      const [lvl, text] = map[o];
      el.innerHTML = `
        <p class="muted small">1. Выбери файл</p>
        <div class="fx-presets">${FILES.map((x, i) => `<button type="button" class="fx-chip mono${i === f ? " on" : ""}" data-f="${i}">${x[1]} ${esc(x[0])}</button>`).join("")}</div>
        <p class="muted small">2. Выбери систему</p>
        <div class="fx-presets">${Object.keys(OSN).map((k) => `<button type="button" class="fx-chip${k === o ? " on" : ""}" data-o="${k}">${OSN[k]}</button>`).join("")}</div>
        <div class="cp-res cp-${lvl}"><span class="cp-ico">${lvl === 2 ? "✅" : lvl === 1 ? "🛠" : "⛔"}</span><div><b>${icon} ${esc(name)} на ${OSN[o]}: ${lvl === 2 ? "запустится" : lvl === 1 ? "только с помощником" : "не запустится"}</b><p>${esc(text)}</p></div></div>`;
    }
    el.addEventListener("click", (e) => {
      const a = e.target.closest("[data-f]"); if (a) { f = +a.dataset.f; draw(); return; }
      const b = e.target.closest("[data-o]"); if (b) { o = b.dataset.o; draw(); }
    });
    draw();
  }

  function init() {
    document.querySelectorAll("[data-fx-ostime]").forEach(timeW);
    document.querySelectorAll("[data-fx-oscmp]").forEach(cmpW);
    document.querySelectorAll("[data-fx-bash]").forEach(bashW);
    document.querySelectorAll("[data-fx-compat]").forEach(compatW);
    document.querySelectorAll(".hd-ava[data-hd]").forEach((el) => { if (!el.innerHTML.trim() && window.Arena && window.Arena.sprite) el.innerHTML = window.Arena.sprite(el.dataset.hd, "hd-ava-svg"); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
