// Урок 9 «Что такое ОС»: живые схемы в теории. Всё без библиотек, пальцем и мышью.
//   <div data-os-stack></div>     слоёный пирог ОС + «путь нажатия клавиши» до экрана
//   <div data-os-carousel></div>  карусель планировщика: ядра, квант, что видит человек
//   <div data-os-mem></div>       оперативная память: открывай программы, смотри на подкачку
//   <div data-os-uac></div>       кто разрешает: ядро, права и окно «Разрешить изменения?»
//   <div class="quiz" data-quiz> быстрый вопрос: <p class="q">, кнопки <button data-ok>, <p class="quiz-why">
(function () {
  const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const $ = (r, s) => r.querySelector(s);
  const snd = (n) => { try { window.Arena && Arena.sound && Arena.sound.play(n); } catch (e) { /* звук не обязателен */ } };

  function sparks(host, el, color, n) {
    if (window.Arena && Arena.fx) Arena.fx.burst(host, el, color, n);
  }

  // ============================================================
  // 1. Слоёный пирог + путь клавиши
  // ============================================================
  const LAYERS = [
    { id: "you", name: "Ты", sub: "пользователь", color: "#ffe066", text: "Человек видит окна и нажимает кнопки. Ему всё равно, как устроено железо: ОС прячет сложность." },
    { id: "app", name: "Приложения", sub: "браузер, игры, Блокнот", color: "#ff8fd8", text: "Программы, которые ставит пользователь. Сами к железу не ходят: всё просят у ОС через системные вызовы («открой файл», «дай память», «нарисуй окно»)." },
    { id: "sys", name: "Службы и оболочка", sub: "Проводник, службы, окно входа", color: "#5cf29a", text: "Части ОС, которые работают как обычные программы: рабочий стол и панель задач (Проводник), службы обновления, печати, сети, окно входа." },
    { id: "ker", name: "Ядро и драйверы", sub: "планировщик, память, файлы", color: "#5ff3ff", text: "Сердце ОС с полными правами. Делит процессор между программами, раздаёт память, работает с дисками и файлами, через драйверы говорит с устройствами." },
    { id: "fw", name: "Прошивка UEFI", sub: "урок 6", color: "#c58bff", text: "Программа в микросхеме платы. Проверяет железо (POST) и запускает загрузчик ОС, а дальше отдаёт управление ядру." },
    { id: "hw", name: "Железо", sub: "процессор, память, диски, устройства", color: "#e0a458", text: "Всё, что можно потрогать. Умеет только очень простые команды: сложить числа, записать байт, отправить сигнал." },
  ];
  const PATH = [
    ["hw", "Клавиатура замкнула контакт и отправила по USB код клавиши."],
    ["ker", "Контроллер USB дёрнул процессор: прерывание! Драйвер клавиатуры понял, какая клавиша нажата."],
    ["sys", "Ядро и подсистема окон смотрят, какое окно сейчас активно: Блокнот."],
    ["app", "Блокнот получил сообщение «нажата клавиша» и добавил букву в текст."],
    ["sys", "Блокнот попросил перерисовать своё окно."],
    ["ker", "Драйвер видеокарты получил команду нарисовать новый кадр."],
    ["hw", "Видеокарта отправила кадр на монитор. Буква на экране!"],
  ];
  function mountStack(box) {
    box.classList.add("osw", "osw-stack");
    box.innerHTML = `
      <div class="osw-stack-grid">
        <div class="osw-layers" role="list">
          ${LAYERS.map((l) => `<button type="button" role="listitem" class="osw-layer" data-l="${l.id}" style="--c:${l.color}" aria-expanded="false"><span class="osw-ln">${l.name}</span><span class="osw-ls">${l.sub}</span><span class="osw-lt">${l.text}</span></button>`).join("")}
          <i class="osw-token" data-token hidden></i>
        </div>
        <div class="osw-side">
          <div class="osw-note" aria-label="Блокнот"><div class="osw-note-bar">Блокнот</div><div class="osw-note-txt" data-txt><span class="osw-caret"></span></div></div>
          <p class="osw-log" data-log aria-live="polite">Нажми на слой, чтобы узнать, что он делает. Или нажми букву ниже: нажатие пойдёт через все слои, а ты будешь листать путь кнопкой «Дальше».</p>
          <div class="osw-stepbar" data-bar hidden>
            <button type="button" class="btn ghost" data-sback>◀ Назад</button>
            <span class="mono" data-sn></span>
            <button type="button" class="btn" data-snext>Дальше ▶</button>
          </div>
          <div class="osw-keys">${["П", "Р", "И", "В", "Е", "Т"].map((k) => `<button type="button" class="osw-key" data-key="${k}">${k}</button>`).join("")}</div>
          <p class="muted small osw-tip">На компьютере можно нажать на схему и печатать прямо с клавиатуры. Enter или → листает шаги.</p>
        </div>
      </div>`;
    box.tabIndex = 0;
    const token = $(box, "[data-token]"), log = $(box, "[data-log]"), txt = $(box, "[data-txt]");
    const layersEl = $(box, ".osw-layers"), bar = $(box, "[data-bar]");
    let cur = null; // { ch, i }: какая буква идёт и на каком она шаге
    box.addEventListener("click", (e) => {
      const l = e.target.closest(".osw-layer");
      if (l) {
        const open = l.getAttribute("aria-expanded") === "true";
        box.querySelectorAll(".osw-layer").forEach((x) => x.setAttribute("aria-expanded", "false"));
        l.setAttribute("aria-expanded", String(!open));
        snd("pick");
        return;
      }
      if (e.target.closest("[data-snext]")) { step(1); return; }
      if (e.target.closest("[data-sback]")) { step(-1); return; }
      const k = e.target.closest("[data-key]");
      if (k) press(k.dataset.key);
    });
    box.addEventListener("keydown", (e) => {
      if (cur && (e.key === "Enter" || e.key === "ArrowRight")) { e.preventDefault(); step(1); return; }
      if (cur && e.key === "ArrowLeft") { e.preventDefault(); step(-1); return; }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && /\S/.test(e.key)) { e.preventDefault(); press(e.key); }
    });
    function press(ch) {
      if (cur) {
        log.innerHTML = `<b>Сначала доведи «${cur.ch}» до экрана:</b> жми «Дальше». ${log.innerHTML.replace(/^<b>Сначала[^<]*<\/b>[^.]*\. /, "")}`;
        $(box, "[data-snext]").classList.remove("osw-nudge"); void box.offsetWidth; $(box, "[data-snext]").classList.add("osw-nudge");
        return;
      }
      cur = { ch, i: 0 };
      token.hidden = false;
      bar.hidden = false;
      snd("pick");
      show();
      try { $(box, "[data-snext]").focus({ preventScroll: true }); } catch (er) { /* ничего */ }
    }
    function moveTo(id) {
      const el = $(box, `.osw-layer[data-l="${id}"]`);
      box.querySelectorAll(".osw-layer").forEach((x) => x.classList.toggle("lit", x === el));
      const lb = layersEl.getBoundingClientRect(), b = el.getBoundingClientRect();
      token.style.transform = `translate(0, ${(b.top - lb.top + b.height / 2 - 9).toFixed(0)}px)`;
      token.style.setProperty("--c", el.style.getPropertyValue("--c"));
    }
    function show() {
      const [id, t] = PATH[cur.i];
      moveTo(id);
      log.innerHTML = `<b>Буква «${cur.ch}», шаг ${cur.i + 1} из ${PATH.length}.</b> ${t}`;
      $(box, "[data-sn]").textContent = `${cur.i + 1} / ${PATH.length}`;
      $(box, "[data-sback]").disabled = cur.i === 0;
      $(box, "[data-snext]").textContent = cur.i + 1 >= PATH.length ? "Показать букву ▶" : "Дальше ▶";
      snd("tick");
    }
    function step(d) {
      if (!cur) return;
      const n = cur.i + d;
      if (n < 0) return;
      if (n < PATH.length) { cur.i = n; show(); return; }
      // буква дошла до экрана
      const span = document.createElement("span");
      span.className = "osw-ch";
      span.textContent = cur.ch;
      $(txt, ".osw-caret").before(span);
      if (txt.textContent.length > 40) txt.querySelector(".osw-ch")?.remove();
      sparks(box, $(box, ".osw-note"), "#ffe066", 10);
      snd("hit");
      log.innerHTML = `<b>Готово!</b> Ты прошёл путь буквы «${cur.ch}» по шагам. На настоящем компьютере всё это занимает меньше 1/100 секунды. Нажми ещё букву.`;
      box.querySelectorAll(".osw-layer").forEach((x) => x.classList.remove("lit"));
      token.hidden = true;
      bar.hidden = true;
      cur = null;
    }
  }

  // ============================================================
  // 2. Карусель планировщика
  // ============================================================
  const CPROCS = [
    { n: "Музыка", i: "🎵", c: "#ff8fd8", ui: true },
    { n: "Игра", i: "🎮", c: "#ff8a5c", ui: true },
    { n: "Загрузка", i: "⬇", c: "#6cc7ff" },
    { n: "Антивирус", i: "🛡", c: "#5cf29a" },
  ];
  const QUANTS = [10, 20, 50, 100, 300, 1000];
  function mountCarousel(box) {
    box.classList.add("osw", "osw-car");
    box.innerHTML = `
      <div class="osw-car-ctl">
        <div class="osw-seg" role="group" aria-label="Ядер процессора"><span>Ядер:</span>${[1, 2, 4].map((n) => `<button type="button" data-cores="${n}" class="${n === 1 ? "on" : ""}">${n}</button>`).join("")}</div>
        <label class="osw-range">Квант: <b class="mono" data-qv>20 мс</b><input type="range" min="0" max="${QUANTS.length - 1}" value="1" data-q aria-label="Квант времени"></label>
        <button type="button" class="btn ghost" data-play>Пауза</button>
        <button type="button" class="btn ghost" data-slow aria-pressed="false">🐢 Медленно</button>
      </div>
      <div class="osw-gantt" data-gantt></div>
      <div class="osw-car-see">
        <p class="osw-car-h">Что видит человек</p>
        <div class="osw-see" data-see>
          ${CPROCS.map((p, k) => `<div class="osw-seeitem" data-s="${k}" style="--c:${p.c}"><span>${p.i} ${p.n}</span><i class="osw-meter"><b></b></i><small data-st>…</small></div>`).join("")}
        </div>
      </div>
      <p class="muted small" data-verdict></p>`;
    let cores = 1, qi = 1, playing = true, vt = 0, last = 0, raf = 0;
    const WINDOW = 2000; // мс виртуального времени на ширину графика
    let SPEED = 0.45;    // виртуальные мс на реальную мс (в режиме «Медленно» в 10 раз меньше)
    let lanes = [], lastServed = [], served = [], q = [], segs = [];
    function reset() {
      lanes = Array.from({ length: cores }, () => ({ p: -1, left: 0 }));
      q = CPROCS.map((_, k) => k);
      lastServed = CPROCS.map(() => 0);
      served = CPROCS.map(() => 0);
      segs = Array.from({ length: cores }, () => []);
      vt = 0;
      $(box, "[data-gantt]").innerHTML = Array.from({ length: cores }, (_, i) => `<div class="osw-lane"><span class="mono">Ядро ${i + 1}</span><div class="osw-track" data-tr="${i}"></div></div>`).join("") + `<div class="osw-axis mono"><span>−2 с</span><span>сейчас</span></div>`;
    }
    function frame(now) {
      raf = 0;
      if (!box.isConnected) return;
      const dt = last ? Math.min(60, now - last) : 16;
      last = now;
      if (playing) {
        const step = dt * SPEED, Q = QUANTS[qi];
        let t = 0;
        while (t < step) {
          const d = Math.min(step - t, 5);
          lanes.forEach((L, i) => {
            if (L.p < 0) { L.p = q.shift(); L.left = Q; const s = segs[i]; s.push({ p: L.p, a: vt, b: vt }); }
            L.left -= d;
            lastServed[L.p] = vt;
            served[L.p] += d;
            segs[i][segs[i].length - 1].b = vt + d;
            if (L.left <= 0) { q.push(L.p); L.p = -1; }
          });
          vt += d; t += d;
        }
        draw();
      }
      raf = requestAnimationFrame(frame);
    }
    function draw() {
      segs.forEach((s, i) => {
        while (s.length && s[0].b < vt - WINDOW) s.shift();
        const tr = $(box, `[data-tr="${i}"]`);
        if (!tr) return;
        tr.innerHTML = s.map((g) => {
          const a = Math.max(g.a, vt - WINDOW), b = g.b;
          return `<i style="left:${((a - (vt - WINDOW)) / WINDOW * 100).toFixed(2)}%;width:${Math.max(0.15, (b - a) / WINDOW * 100).toFixed(2)}%;background:${CPROCS[g.p].c}"></i>`;
        }).join("");
      });
      let stut = 0;
      CPROCS.forEach((p, k) => {
        const el = $(box, `[data-s="${k}"]`);
        const gap = vt - lastServed[k];
        const share = Math.min(1, served[k] / Math.max(1, vt) * CPROCS.length / Math.max(1, cores) );
        const bad = !!p.ui && gap > 400;
        if (bad) stut++;
        el.classList.toggle("bad", bad);
        el.classList.toggle("run", gap < 1);
        el.querySelector(".osw-meter b").style.width = (share * 100).toFixed(0) + "%";
        el.querySelector("[data-st]").textContent = p.ui ? (bad ? "заикается!" : "плавно") : gap < 1 ? "работает" : "ждёт очереди";
      });
      const Q = QUANTS[qi];
      $(box, "[data-verdict]").innerHTML = Q >= 300
        ? `<b>Квант ${Q} мс слишком длинный:</b> пока работает антивирус, музыка ждёт свою очередь, и человек слышит рывки. Поэтому в настоящих ОС квант 10–30 мс.`
        : cores > 1 ? `<b>${cores} ядра:</b> ${cores} процесса работают по-настоящему одновременно, остальные по очереди. Посмотри на графики: ядра заняты сразу несколькими цветами.`
        : `<b>Одно ядро, квант ${Q} мс:</b> в каждый момент работает только один процесс, но очередь крутится так быстро, что человеку кажется, будто всё работает одновременно.`;
    }
    box.addEventListener("click", (e) => {
      const c = e.target.closest("[data-cores]");
      if (c) { cores = Number(c.dataset.cores); box.querySelectorAll("[data-cores]").forEach((x) => x.classList.toggle("on", x === c)); reset(); snd("pick"); return; }
      const sl = e.target.closest("[data-slow]");
      if (sl) { const on = sl.getAttribute("aria-pressed") !== "true"; sl.setAttribute("aria-pressed", String(on)); sl.classList.toggle("on", on); SPEED = on ? 0.045 : 0.45; snd("pick"); return; }
      if (e.target.closest("[data-play]")) { playing = !playing; e.target.closest("[data-play]").textContent = playing ? "Пауза" : "Пуск"; }
    });
    $(box, "[data-q]").addEventListener("input", (e) => { qi = Number(e.target.value); $(box, "[data-qv]").textContent = QUANTS[qi] + " мс"; reset(); });
    reset();
    // крутим только когда видно, чтобы не греть телефон
    const io = new IntersectionObserver((es) => es.forEach((en) => {
      if (en.isIntersecting && !raf) { last = 0; raf = requestAnimationFrame(frame); }
      else if (!en.isIntersecting && raf) { cancelAnimationFrame(raf); raf = 0; }
    }));
    io.observe(box);
  }

  // ============================================================
  // 3. Оперативная память и подкачка
  // ============================================================
  const APPS = [
    { n: "Браузер", i: "🌐", gb: 1.5, c: "#6cc7ff" },
    { n: "+ вкладка", i: "📑", gb: 0.5, c: "#9fd8ff", tab: true },
    { n: "Игра", i: "🎮", gb: 3, c: "#ff8a5c" },
    { n: "Фоторедактор", i: "🖼", gb: 1.5, c: "#c58bff" },
    { n: "Видеоредактор", i: "🎬", gb: 2.5, c: "#ff8fd8" },
    { n: "Telegram", i: "✈", gb: 0.5, c: "#5cf29a" },
  ];
  function mountMem(box) {
    const RAM = 8, CELL = 0.25, CELLS = RAM / CELL;
    box.classList.add("osw", "osw-mem");
    box.innerHTML = `
      <div class="osw-mem-top"><b>Оперативная память: ${RAM} ГБ</b><span class="osw-speed mono" data-speed></span></div>
      <div class="osw-ram" data-ram aria-label="Клетки оперативной памяти"></div>
      <div class="osw-swap-h"><b>Файл подкачки на диске</b> <span class="muted small">(pagefile.sys: в 50–1000 раз медленнее ОЗУ)</span></div>
      <div class="osw-swap" data-swap></div>
      <div class="osw-apps">${APPS.map((a, k) => `<button type="button" class="osw-app" data-open="${k}" style="--c:${a.c}">${a.i} ${a.n}<small>${String(a.gb).replace(".", ",")} ГБ</small></button>`).join("")}</div>
      <div class="osw-run" data-run></div>
      <p class="osw-memlog" data-mlog aria-live="polite">Windows уже заняла 2 ГБ. Открывай программы и смотри, что будет, когда память кончится. Нажми на клетку памяти, чтобы узнать, чья она.</p>`;
    let procs = [{ id: 0, n: "Windows", i: "🪟", gb: 2, c: "#5ff3ff", sys: true, t: 0 }], seq = 1, clock = 1;
    function layout() {
      // кто влезает в ОЗУ: Windows всегда, дальше самые свежие (с кем работали последними)
      let free = RAM;
      const order = procs.slice().sort((a, b) => (b.sys ? 1e9 : b.t) - (a.sys ? 1e9 : a.t));
      order.forEach((p) => { const need = p.gb; p.inRam = Math.min(need, Math.max(0, free)); p.inSwap = +(need - p.inRam).toFixed(2); free -= p.inRam; });
      const cells = [];
      procs.forEach((p) => { for (let k = 0; k < Math.round(p.inRam / CELL); k++) cells.push(p); });
      while (cells.length < CELLS) cells.push(null);
      $(box, "[data-ram]").innerHTML = cells.map((p) => p ? `<i class="on" data-pid="${p.id}" style="--c:${p.c}" title="${p.n}"></i>` : "<i></i>").join("");
      const sw = [];
      procs.forEach((p) => { for (let k = 0; k < Math.round(p.inSwap / CELL); k++) sw.push(p); });
      $(box, "[data-swap]").innerHTML = sw.length ? sw.map((p) => `<i class="on" data-pid="${p.id}" style="--c:${p.c}" title="${p.n}"></i>`).join("") : `<span class="muted small">пусто</span>`;
      $(box, "[data-run]").innerHTML = procs.map((p) => `<span class="osw-chip" style="--c:${p.c}">${p.i} ${p.n} <span class="mono">${String(p.gb).replace(".", ",")} ГБ</span>${p.inSwap > 0 ? ' <b class="osw-sw">в подкачке</b>' : ""}${p.sys ? "" : `<button type="button" data-close="${p.id}" aria-label="Закрыть ${p.n}">✕</button>`}</span>`).join("");
      const used = procs.reduce((a, p) => a + p.gb, 0);
      const sp = $(box, "[data-speed]");
      const swapGb = procs.reduce((a, p) => a + p.inSwap, 0);
      sp.textContent = swapGb > 2 ? "🐢 тормозит" : swapGb > 0 ? "🙂 терпимо" : used > RAM * 0.75 ? "🙂 нормально" : "🚀 летает";
      sp.className = "osw-speed mono " + (swapGb > 2 ? "bad" : swapGb > 0 ? "warn" : "ok");
      box.classList.toggle("swapping", swapGb > 0);
      return swapGb;
    }
    box.addEventListener("click", (e) => {
      const o = e.target.closest("[data-open]");
      const log = $(box, "[data-mlog]");
      if (o) {
        const a = APPS[Number(o.dataset.open)];
        if (a.tab) {
          const br = procs.find((p) => p.n === "Браузер");
          if (!br) { log.textContent = "Сначала открой браузер: вкладки живут внутри него."; return; }
          br.gb = +(br.gb + a.gb).toFixed(2); br.t = clock++;
        } else {
          if (procs.find((p) => p.n === a.n)) { procs.find((p) => p.n === a.n).t = clock++; log.textContent = `${a.n} уже открыт. Ты переключился на него, и ОС вернула его данные из подкачки в ОЗУ, если они там были.`; layout(); return; }
          procs.push({ id: seq++, n: a.n, i: a.i, gb: a.gb, c: a.c, t: clock++ });
        }
        const before = procs.reduce((s, p) => s + (p.inSwap || 0), 0);
        const sw = layout();
        snd("pick");
        const used = procs.reduce((s, p) => s + p.gb, 0);
        log.innerHTML = sw > before
          ? `<b>ОЗУ кончилась!</b> Занято ${String(used.toFixed(1)).replace(".", ",")} ГБ из ${RAM}. ОС переложила данные программ, с которыми ты давно не работал, в файл подкачки на диск. Переключишься на них, и будет пауза: данные поедут обратно.`
          : `${a.n}: ОС выделила ${String(a.gb).replace(".", ",")} ГБ. Занято ${String(used.toFixed(1)).replace(".", ",")} ГБ из ${RAM}.`;
        return;
      }
      const c = e.target.closest("[data-close]");
      if (c) {
        const p = procs.find((x) => x.id === Number(c.dataset.close));
        procs = procs.filter((x) => x !== p);
        layout();
        snd("drop");
        log.innerHTML = `${p.n} закрыт: ОС освободила его ${String(p.gb).replace(".", ",")} ГБ, и их могут взять другие.`;
        return;
      }
      const cell = e.target.closest("[data-pid]");
      if (cell) {
        const p = procs.find((x) => x.id === Number(cell.dataset.pid));
        const other = procs.find((x) => x !== p && !x.sys);
        log.innerHTML = p.sys
          ? `Это память <b>Windows</b>: ядро, драйверы, службы. Программы сюда не пускают.`
          : `Это память <b>${p.n}</b>. ${other ? `${other.n} сюда не заглянет: каждый процесс видит только свою память, ядро не пустит в чужую.` : "Другие программы сюда не заглянут: ядро не пустит в чужую память."}`;
        cell.classList.remove("ping"); void cell.offsetWidth; cell.classList.add("ping");
      }
    });
    layout();
  }

  // ============================================================
  // 4. Кто разрешает: права и окно контроля учётных записей
  // ============================================================
  const REQ = [
    { t: "Блокнот хочет открыть твой файл «Список дел.txt»", r: "ok", why: "Это твой файл и твоя программа. Ядро проверяет права и разрешает: системный вызов «открой файл», драйвер NTFS читает диск." },
    { t: "Игра хочет прочитать память браузера, где сохранены пароли", r: "no", why: "Ядро не пустит: у каждого процесса своя память. Попытка залезть в чужую заканчивается ошибкой доступа, а не утечкой паролей." },
    { t: "Ты ставишь драйвер принтера с сайта производителя", r: "uac", pub: "Проверенный издатель: HP Inc.", good: true, why: "Установка драйвера меняет систему, поэтому нужны права администратора. Издатель проверен, ты сам это запустил: можно нажать «Да»." },
    { t: "Сама по себе выскочила программа FreeGamesBar и просит права", r: "uac", pub: "Издатель: неизвестно", good: false, why: "Неизвестный издатель, ты ничего не запускал. Это ловушка: жми «Нет». Получив права администратора, программа может сделать с системой что угодно." },
    { t: "Обычный пользователь Ученик хочет удалить папку C:\\Windows", r: "no", why: "Системные папки защищены правами. Обычный пользователь не может их удалить, и это спасает Windows от случайных и злых действий." },
    { t: "Ты открываешь Диспетчер устройств и хочешь обновить драйвер видеокарты", r: "uac", pub: "Проверенный издатель: Microsoft Windows", good: true, why: "Изменение драйверов это дело администратора. Ты сам это начал, издатель Microsoft: «Да». Если бы окно выскочило само по себе, ответ был бы «Нет»." },
  ];
  function mountUac(box) {
    box.classList.add("osw", "osw-uac");
    let i = 0, score = 0;
    function show() {
      const q = REQ[i];
      box.innerHTML = `
        <div class="osw-uac-top mono"><span>Запрос ${i + 1}/${REQ.length}</span><span>верно: ${score}</span></div>
        <div class="osw-req"><span class="osw-req-i">📨</span> ${q.t}</div>
        <div class="osw-flow"><span>Программа</span><i></i><span>Ядро</span><i></i><span>?</span></div>
        <p class="muted small">Что сделает ОС?</p>
        <div class="osw-uac-btns">
          <button type="button" class="btn ghost" data-r="ok">Разрешит сразу</button>
          <button type="button" class="btn ghost" data-r="no">Запретит</button>
          <button type="button" class="btn ghost" data-r="uac">Спросит администратора</button>
        </div>
        <div data-res></div>`;
    }
    function result(r) {
      const q = REQ[i], res = $(box, "[data-res]");
      box.querySelectorAll("[data-r]").forEach((b) => { b.disabled = true; b.classList.toggle("ok", b.dataset.r === q.r); b.classList.toggle("bad", b.dataset.r === r && r !== q.r); });
      const flow = $(box, ".osw-flow");
      flow.classList.add("go");
      flow.lastElementChild.textContent = q.r === "ok" ? "✓ можно" : q.r === "no" ? "✕ нельзя" : "❓ админ";
      if (r === q.r) { score++; snd("hit"); sparks(box, flow, "#5cf29a", 12); } else snd("miss");
      if (q.r === "uac") {
        res.innerHTML = `
          <div class="osw-dlg" role="dialog" aria-label="Контроль учётных записей">
            <div class="osw-dlg-bar">Контроль учётных записей</div>
            <p><b>Разрешить этому приложению вносить изменения на вашем устройстве?</b></p>
            <p class="small">${q.pub}</p>
            <div class="osw-dlg-btns"><button type="button" class="btn" data-a="yes">Да</button><button type="button" class="btn ghost" data-a="no">Нет</button></div>
          </div>`;
      } else {
        res.innerHTML = `<p class="osw-why ${r === q.r ? "ok" : "bad"}">${r === q.r ? "Верно! " : "Не совсем. "}${q.why}</p>${nextBtn()}`;
      }
    }
    function nextBtn() { return i + 1 < REQ.length ? `<button type="button" class="btn" data-next>Следующий запрос</button>` : `<p><b>Итог: ${score} из ${REQ.length + REQ.filter((x) => x.r === "uac").length}.</b> ОС как охранник: своё можно, чужое нельзя, важное только с разрешения администратора.</p><button type="button" class="btn ghost" data-again>Ещё раз</button>`; }
    box.addEventListener("click", (e) => {
      const r = e.target.closest("[data-r]");
      if (r && !r.disabled) { result(r.dataset.r); return; }
      const a = e.target.closest("[data-a]");
      if (a) {
        const q = REQ[i], yes = a.dataset.a === "yes", right = yes === q.good;
        if (right) { score++; snd("hit"); } else snd("miss");
        $(box, "[data-res]").innerHTML = `<p class="osw-why ${right ? "ok" : "bad"}">${right ? "Правильно: " : "Опасно: "}${q.why}</p>${nextBtn()}`;
        return;
      }
      if (e.target.closest("[data-next]")) { i++; show(); return; }
      if (e.target.closest("[data-again]")) { i = 0; score = 0; show(); }
    });
    show();
  }

  // ============================================================
  // 5. Быстрый вопрос
  // ============================================================
  function mountQuiz(box) {
    const btns = [...box.querySelectorAll("button")];
    const wrap = document.createElement("div");
    wrap.className = "quiz-opts";
    btns.sort(() => Math.random() - 0.5).forEach((b) => { b.type = "button"; b.classList.add("choice"); wrap.append(b); });
    const q = box.querySelector(".q");
    q.after(wrap);
    const why = box.querySelector(".quiz-why");
    if (why) why.hidden = true;
    box.insertAdjacentHTML("afterbegin", `<span class="quiz-tag">Быстрый вопрос</span>`);
    wrap.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || box.classList.contains("answered")) return;
      box.classList.add("answered");
      const ok = b.hasAttribute("data-ok");
      btns.forEach((x) => { x.disabled = true; if (x.hasAttribute("data-ok")) x.classList.add("right"); });
      if (!ok) b.classList.add("wrong");
      box.classList.add(ok ? "good" : "bad");
      if (why) { why.hidden = false; why.insertAdjacentHTML("afterbegin", ok ? "<b>Верно!</b> " : "<b>Не совсем.</b> "); }
      if (ok) { snd("hit"); sparks(box, b, "#5cf29a", 14); } else snd("miss");
    });
  }

  // Аватары героев в репликах: <span class="hd-ava" data-hd="kernel"></span>
  function mountAva(el) {
    if (window.Arena && Arena.sprite) el.innerHTML = Arena.sprite(el.dataset.hd, "hd-ava-svg");
    el.setAttribute("aria-hidden", "true");
  }

  function init() {
    document.querySelectorAll("[data-hd]").forEach(mountAva);
    document.querySelectorAll("[data-os-stack]").forEach(mountStack);
    document.querySelectorAll("[data-os-carousel]").forEach(mountCarousel);
    document.querySelectorAll("[data-os-mem]").forEach(mountMem);
    document.querySelectorAll("[data-os-uac]").forEach(mountUac);
    document.querySelectorAll("[data-quiz]").forEach(mountQuiz);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
