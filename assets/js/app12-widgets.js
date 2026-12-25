// Живые схемы урока 12 «Как устроены приложения и игры».
//   <div data-fx-appdir></div>   вскрытие игры: файлы в Program Files и AppData, что каждый делает и что будет без него
//   <div data-fx-launch></div>   что происходит после двойного щелчка: шаг за шагом, с поломкой «нет DLL»
//   <div data-fx-fps></div>      кадры в секунду: шарик при 10…144 FPS рядом с эталоном, время кадра в мс
//   <div data-fx-gfx></div>      настройки графики: компьютер + разрешение + тени + текстуры → сколько FPS
//   <div data-fx-lag></div>      FPS против пинга: свой герой и соперник глазами сервера
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  // ---------- вскрытие игры ----------
  const T = {
    code: { n: "Код", c: "#6cc7ff" }, lib: { n: "Библиотека", c: "#8fb4ff" }, res: { n: "Ресурс", c: "#ffe066" },
    cfg: { n: "Настройки", c: "#c58bff" }, save: { n: "Сохранение", c: "#5cff8a" }, cache: { n: "Кеш, временное", c: "#ff8a5c" },
  };
  const DIR = [
    { p: "C:\\Program Files\\PixelRace", files: [
      ["PixelRace.exe", "code", "1,2 МБ", "Главный файл: машинный код для процессора. С него начинается запуск.", "Игру нечем запустить. Ярлык на рабочем столе покажет ошибку «объект не найден»."],
      ["UnityPlayer.dll", "lib", "31 МБ", "Движок Unity: код, который умеет рисовать, считать физику, играть звук. Его вызывает PixelRace.exe.", "«Не найден UnityPlayer.dll»: игра не запустится."],
      ["steam_api64.dll", "lib", "0,3 МБ", "Библиотека для связи со Steam: достижения, друзья, облачные сохранения.", "Игра не увидит Steam и закроется."],
      ["Data\\textures\\hero.png", "res", "48 КБ", "Текстура героя: картинка, которую натягивают на модель.", "Вместо героя розово-чёрная клетка «missing texture»."],
      ["Data\\models\\car.fbx", "res", "2,1 МБ", "3D-модель машины: тысячи треугольников.", "Машина пропадёт или игра вылетит при загрузке."],
      ["Data\\sounds\\engine.ogg", "res", "640 КБ", "Звук мотора, сжатый формат OGG.", "Будет тихо. Или вылет, если игра строгая."],
      ["Data\\levels\\level1.json", "res", "35 КБ", "Уровень это данные: где дорога, повороты, монеты.", "Уровень не загрузится."],
      ["data3.pak", "res", "4,2 ГБ", "Архив: тысячи ресурсов в одном большом файле, чтобы быстрее читать с диска.", "«Файл повреждён»: помогает проверка целостности в Steam."],
    ] },
    { p: "C:\\Users\\Бит\\AppData\\Roaming\\PixelRace", files: [
      ["settings.ini", "cfg", "1 КБ", "Твои настройки: разрешение, тени, громкость. Обычный текст «имя=значение».", "Ничего страшного: игра создаст новый файл с настройками по умолчанию."],
      ["saves\\slot1.sav", "save", "12 КБ", "Сохранение: какие трассы пройдены, сколько монет. Твои часы игры!", "Прогресс пропадёт. Поэтому сохранения копируют при переустановке."],
      ["controls.cfg", "cfg", "2 КБ", "Какая клавиша что делает.", "Клавиши вернутся к стандартным."],
    ] },
    { p: "C:\\Users\\Бит\\AppData\\Local\\PixelRace", files: [
      ["ShaderCache\\", "cache", "800 МБ", "Кеш шейдеров: программы для видеокарты, один раз собранные под твою карту.", "Первый запуск будет подольше: кеш соберётся заново. Можно удалять."],
      ["logs\\player.log", "cache", "3 МБ", "Журнал: что делала игра. Его читают разработчики, когда ищут баг.", "Ничего. Его можно удалить."],
      ["Crashes\\crash_0412.dmp", "cache", "90 МБ", "Снимок памяти в момент вылета, для разработчиков.", "Ничего. Можно удалить."],
    ] },
  ];
  function appdirW(el) {
    el.classList.add("fx-box");
    let sel = [0, 0];
    function draw() {
      const f = DIR[sel[0]].files[sel[1]], t = T[f[1]];
      el.innerHTML = `
        <div class="ad-legend">${Object.values(T).map((x) => `<span style="--fc:${x.c}">■ ${x.n}</span>`).join("")}</div>
        <div class="ad-cols">
          <div class="ad-tree">${DIR.map((d, i) => `<div class="ad-dir"><div class="ad-path mono">📁 ${esc(d.p)}</div>${d.files.map((x, k) => `<button type="button" class="ad-f mono${i === sel[0] && k === sel[1] ? " on" : ""}" style="--fc:${T[x[1]].c}" data-d="${i}" data-k="${k}"><span>${esc(x[0])}</span><small>${esc(x[2])}</small></button>`).join("")}</div>`).join("")}</div>
          <div class="ad-card" style="--fc:${t.c}"><span class="ad-type">${t.n}</span><h4 class="mono">${esc(f[0])}</h4><p>${esc(f[3])}</p><p class="ad-del"><b>Если удалить:</b> ${esc(f[4])}</p></div>
        </div>`;
    }
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-d]"); if (b) { sel = [+b.dataset.d, +b.dataset.k]; draw(); } });
    draw();
  }

  // ---------- двойной щелчок ----------
  const STEPS = [
    ["🖱", "Двойной щелчок", "Проводник просит Windows: «запусти C:\\Program Files\\PixelRace\\PixelRace.exe»."],
    ["📖", "Windows читает .exe", "Проверяет заголовок: первые буквы MZ, формат PE (урок 10). Смотрит подпись издателя, спрашивает разрешение UAC, если программе нужны права администратора (урок 9)."],
    ["🧠", "Создаёт процесс", "Выделяет процессу память в ОЗУ и копирует туда код с диска. Процесс получает номер PID и появляется в Диспетчере задач."],
    ["🧩", "Подгружает библиотеки", "Читает список нужных DLL: UnityPlayer.dll из папки игры, MSVCP140.dll и d3d11.dll из C:\\Windows\\System32. Ищет каждую сначала рядом с .exe, потом в системных папках."],
    ["▶", "Запускает главный поток", "Процессор начинает выполнять команды программы. Она открывает окно, читает settings.ini и сохранения из AppData, грузит текстуры и звуки."],
    ["🔁", "Главный цикл", "Программа крутит цикл: ждёт события (клик, клавиша) или, если это игра, 60 раз в секунду делает «ввод → обновление → отрисовка». Пока цикл крутится, окно отвечает."],
  ];
  function launchW(el) {
    el.classList.add("fx-box");
    let k = 0, broken = false;
    function draw() {
      const fail = broken && k >= 3;
      el.innerHTML = `
        <div class="la-row">${STEPS.map((s, i) => `<button type="button" class="la-st${i === k ? " on" : ""}${i < k ? " done" : ""}${broken && i === 3 && k >= 3 ? " bad" : ""}" data-s="${i}" ${broken && i > 3 ? "disabled" : ""}><span>${s[0]}</span><small>${i + 1}. ${esc(s[1])}</small></button>`).join("")}</div>
        <div class="la-card${fail ? " bad" : ""}">${fail
          ? `<div class="la-err"><b>PixelRace.exe — Системная ошибка</b><p>Не удаётся продолжить выполнение кода, поскольку система не обнаружила MSVCP140.dll. Для устранения этой проблемы попробуйте переустановить программу.</p></div><p>Windows не нашла библиотеку ни рядом с .exe, ни в System32. Лечение: поставить официальный <b>Microsoft Visual C++ Redistributable</b>. Не скачивать DLL с «сайтов DLL»!</p>`
          : `<h4>${STEPS[k][0]} ${esc(STEPS[k][1])}</h4><p>${esc(STEPS[k][2])}</p>`}</div>
        <div class="la-btns"><button type="button" class="btn ghost" data-prev ${k ? "" : "disabled"}>← Назад</button><button type="button" class="btn" data-next ${k < STEPS.length - 1 && !fail ? "" : "disabled"}>Дальше →</button>
        <label class="la-break"><input type="checkbox" data-break ${broken ? "checked" : ""}> удалить MSVCP140.dll</label></div>`;
    }
    el.addEventListener("click", (e) => {
      const s = e.target.closest("[data-s]"); if (s) { k = +s.dataset.s; draw(); return; }
      if (e.target.closest("[data-prev]")) { k = Math.max(0, k - 1); draw(); return; }
      if (e.target.closest("[data-next]")) { k = Math.min(STEPS.length - 1, k + 1); draw(); }
    });
    el.addEventListener("change", (e) => { if (e.target.matches("[data-break]")) { broken = e.target.checked; if (broken && k > 3) k = 3; draw(); } });
    draw();
  }

  // ---------- кадры в секунду ----------
  const FPSL = [5, 10, 24, 30, 60, 144];
  const FPSNOTE = { 5: "Слайд-шоу: играть невозможно.", 10: "Сильно дёргается: так выглядят тормоза.", 24: "Как в кино. Для фильма хватает, для игры мало.", 30: "Играбельно: столько часто дают консоли и слабые ноутбуки.", 60: "Плавно: цель большинства игр.", 144: "Очень плавно, но только на мониторе 144 Гц. На 60 Гц мониторе лишние кадры не видны." };
  function fpsW(el) {
    el.classList.add("fx-box");
    let fps = 10;
    el.innerHTML = `
      <div class="fp-chips">${FPSL.map((f) => `<button type="button" class="fx-chip" data-f="${f}">${f} FPS</button>`).join("")}</div>
      <canvas class="fp-cv" width="320" height="90" aria-label="Два шарика: сверху выбранный FPS, снизу 60 FPS"></canvas>
      <p class="fp-out" data-out></p>`;
    const cv = el.querySelector("canvas"), cx = cv.getContext("2d");
    const out = el.querySelector("[data-out]");
    let lastA = 0, posA = 0, raf = 0, lastB = 0, posB = 0, seen = false;
    function upd() {
      el.querySelectorAll("[data-f]").forEach((b) => b.classList.toggle("on", +b.dataset.f === fps));
      out.innerHTML = `<b>${fps} FPS</b> = ${fps} кадров в секунду. На каждый кадр <b>${(1000 / fps).toFixed(1).replace(".", ",")} мс</b> (1000 / ${fps}). ${FPSNOTE[fps]}`;
    }
    function frame(now) {
      const x = (now / 1000 * 120) % 300;
      if (now - lastA >= 1000 / fps) { posA = x; lastA = now; }
      if (now - lastB >= 1000 / 60) { posB = x; lastB = now; }
      cx.fillStyle = "#0c1220"; cx.fillRect(0, 0, 320, 90);
      cx.fillStyle = "#1c2a44"; cx.fillRect(0, 28, 320, 2); cx.fillRect(0, 72, 320, 2);
      cx.fillStyle = "#ffd84a"; cx.fillRect(10 + posA, 12, 14, 14);
      cx.fillStyle = "#5cff8a"; cx.fillRect(10 + posB, 56, 14, 14);
      cx.font = "9px monospace"; cx.fillStyle = "#e6fff0"; cx.fillText(fps + " FPS", 280, 10); cx.fillText("60 FPS", 280, 54);
      if (seen) raf = requestAnimationFrame(frame);
    }
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (b) { fps = +b.dataset.f; upd(); } });
    upd();
    if (reduced()) { frame(400); return; }
    const io = new IntersectionObserver((en) => { const v = en.some((x) => x.isIntersecting); if (v && !seen) { seen = true; raf = requestAnimationFrame(frame); } else if (!v) { seen = false; cancelAnimationFrame(raf); } });
    io.observe(cv);
  }

  // ---------- настройки графики ----------
  const PCS = [
    { n: "💻 Ноутбук 2015", base: 52, gpu: 0.35 },
    { n: "🖥 Учебный ПК, GTX 1650", base: 130, gpu: 0.7 },
    { n: "🚀 Игровой ПК, RTX 4070", base: 330, gpu: 1 },
  ];
  const OPTS = [
    { k: "res", n: "Разрешение", v: [["1280×720", 1.0], ["1920×1080", 0.58], ["2560×1440", 0.36], ["3840×2160", 0.17]], d: 1 },
    { k: "sh", n: "Тени", v: [["выкл", 1.0], ["средние", 0.82], ["ультра", 0.6]], d: 2 },
    { k: "tex", n: "Текстуры", v: [["низкие", 1.0], ["высокие", 0.92]], d: 1 },
    { k: "fx", n: "Эффекты и частицы", v: [["мало", 1.0], ["много", 0.8]], d: 1 },
  ];
  function gfxW(el) {
    el.classList.add("fx-box");
    let pc = 1;
    const cur = {}; OPTS.forEach((o) => { cur[o.k] = o.d; });
    function draw() {
      let f = PCS[pc].base;
      OPTS.forEach((o) => { f *= o.v[cur[o.k]][1]; });
      f = Math.max(3, Math.round(f));
      const vram = cur.tex === 1 && PCS[pc].gpu < 0.5;
      if (vram) f = Math.round(f * 0.6);
      const col = f >= 60 ? "#5cff8a" : f >= 30 ? "#ffe066" : "#ff6b6b";
      const verdict = f >= 60 ? "Плавно!" : f >= 30 ? "Играбельно, но не идеально." : "Тормозит. Снижай настройки.";
      el.innerHTML = `
        <div class="gx-pcs">${PCS.map((p, i) => `<button type="button" class="oc-tab${i === pc ? " on" : ""}" data-pc="${i}">${p.n}</button>`).join("")}</div>
        <div class="gx-opts">${OPTS.map((o) => `<div class="gx-o"><span>${o.n}</span><div>${o.v.map((v, i) => `<button type="button" class="fx-chip${cur[o.k] === i ? " on" : ""}" data-o="${o.k}" data-i="${i}">${v[0]}</button>`).join("")}</div></div>`).join("")}</div>
        <div class="gx-meter" style="--fc:${col}"><i style="width:${Math.min(100, f / 1.44)}%"></i><b>${f} FPS</b></div>
        <p class="gx-v" style="color:${col}">${verdict} ${vram ? "Высоким текстурам не хватает видеопамяти слабой карты." : ""} <span class="muted">Разрешение 1920×1080 это 2 миллиона точек на кадр, 3840×2160 (4K) уже 8 миллионов: в 4 раза больше работы.</span></p>`;
    }
    el.addEventListener("click", (e) => {
      const p = e.target.closest("[data-pc]"); if (p) { pc = +p.dataset.pc; draw(); return; }
      const o = e.target.closest("[data-o]"); if (o) { cur[o.dataset.o] = +o.dataset.i; draw(); }
    });
    draw();
  }

  // ---------- FPS против пинга ----------
  function lagW(el) {
    el.classList.add("fx-box");
    let fps = 60, ping = 40, seen = false, raf = 0;
    el.innerHTML = `
      <div class="lg-ctl">
        <label>FPS: <b data-fv></b><input type="range" min="5" max="144" value="60" data-fps></label>
        <label>Пинг: <b data-pv></b><input type="range" min="10" max="600" step="10" value="40" data-ping></label>
      </div>
      <canvas class="fp-cv" width="320" height="110" aria-label="Твой герой и соперник глазами сети"></canvas>
      <p class="lg-out" data-out></p>`;
    const cv = el.querySelector("canvas"), cx = cv.getContext("2d");
    const hist = [];
    let lastR = 0, shownEnemy = 0, shownMe = 0;
    function txt() {
      el.querySelector("[data-fv]").textContent = fps;
      el.querySelector("[data-pv]").textContent = ping + " мс";
      const a = fps < 30 ? "<b>Мало FPS:</b> дёргается всё, и твой герой, и меню. Виноват компьютер: снижай графику." : "FPS в порядке: твой герой движется плавно.";
      const b = ping > 150 ? "<b>Высокий пинг:</b> соперник прыгает рывками и отстаёт, выстрелы засчитываются поздно. Виноваты сеть или далёкий сервер: проводной интернет, ближний сервер, закрыть загрузки." : ping > 70 ? "Пинг заметный: соперник чуть отстаёт." : "Пинг низкий: соперник там, где он есть на самом деле.";
      el.querySelector("[data-out]").innerHTML = a + " " + b;
    }
    function frame(now) {
      const tx = 160 + Math.sin(now / 700) * 120;
      hist.push([now, tx]);
      while (hist.length && hist[0][0] < now - 1200) hist.shift();
      const tick = 50; // сервер шлёт данные 20 раз в секунду
      if (now - lastR >= 1000 / fps) {
        lastR = now;
        shownMe = 160 + Math.sin(now / 900) * 120;
        const want = now - ping;
        const tickT = want - (want % tick);
        const h = hist.find((p) => p[0] >= tickT) || hist[0];
        shownEnemy = h ? h[1] : tx;
        cx.fillStyle = "#0c1220"; cx.fillRect(0, 0, 320, 110);
        cx.fillStyle = "#1c2a44"; cx.fillRect(0, 40, 320, 2); cx.fillRect(0, 96, 320, 2);
        cx.font = "9px monospace"; cx.fillStyle = "#e6fff0"; cx.fillText("ты (рисует твой ПК)", 6, 10); cx.fillText("соперник (по данным сервера)", 6, 64);
        cx.fillStyle = "#5cff8a"; cx.fillRect(shownMe - 7, 24, 14, 16);
        cx.strokeStyle = "#ff8fd8"; cx.strokeRect(tx - 7, 80, 14, 16);
        cx.fillStyle = "#ff5c7a"; cx.fillRect(shownEnemy - 7, 80, 14, 16);
        cx.fillStyle = "#ff8fd8"; cx.fillText("где он на самом деле", Math.min(220, tx + 10), 78);
      }
      if (seen) raf = requestAnimationFrame(frame);
    }
    el.addEventListener("input", (e) => {
      if (e.target.matches("[data-fps]")) fps = +e.target.value;
      if (e.target.matches("[data-ping]")) ping = +e.target.value;
      txt();
    });
    txt();
    if (reduced()) { frame(500); return; }
    const io = new IntersectionObserver((en) => { const v = en.some((x) => x.isIntersecting); if (v && !seen) { seen = true; raf = requestAnimationFrame(frame); } else if (!v) { seen = false; cancelAnimationFrame(raf); } });
    io.observe(cv);
  }

  function init() {
    document.querySelectorAll("[data-fx-appdir]").forEach(appdirW);
    document.querySelectorAll("[data-fx-launch]").forEach(launchW);
    document.querySelectorAll("[data-fx-fps]").forEach(fpsW);
    document.querySelectorAll("[data-fx-gfx]").forEach(gfxW);
    document.querySelectorAll("[data-fx-lag]").forEach(lagW);
    document.querySelectorAll(".hd-ava[data-hd]").forEach((el) => { if (!el.innerHTML.trim() && window.Arena && window.Arena.sprite) el.innerHTML = window.Arena.sprite(el.dataset.hd, "hd-ava-svg"); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
