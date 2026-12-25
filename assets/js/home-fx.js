// Главная: живые герои Памятьвиля (HD-спрайты моргают, подпрыгивают и говорят при нажатии)
// и летящие биты в шапке. Подключается только на index.html после sprites-*.js.
(function () {
  "use strict";
  const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function sprite(name) {
    const S = window.HD_SPRITES && window.HD_SPRITES[name];
    if (!S) return "";
    const pal = Object.assign({}, (window.Pixel && window.Pixel.PALETTE) || {}, window.HD_PALETTE || {}, { k: "#14161c", W: "#ffffff" }, S.palette || {});
    const rows = S.rows, w = rows[0].length, h = rows.length;
    let r = "";
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === "." || !pal[ch]) continue;
        let run = 1;
        while (row[x + run] === ch) run++;
        r += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${pal[ch]}"/>`;
        x += run - 1;
      }
    });
    return `<svg viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
  }

  // Герои по сезонам. happy: спрайт при нажатии, say: что говорят (по очереди).
  const SEASONS = [
    { title: "Семья Байт", from: 1, heroes: [
      { id: "bit", happy: "bitHappy", name: "Бит", who: "Кот из семьи Байт. Знает, как всё устроено, и любит рыбу.", say: ["Мяу! Пойдём разбирать компьютер?", "1 байт = 8 бит. Это я и мои братья!", "Сначала смотри, потом удаляй. Мур."] },
      { id: "nibble", happy: "nibbleHappy", name: "Нибл", who: "Младшая сестра Бита. Полубайт: всего 4 бита, зато сколько наглости.", say: ["Я полубайт, но кусаюсь как целый!", "Спорим, я быстрее найду твой реферат?", "Дневник не читать! Он в скрытой папке."] },
      { id: "mega", happy: "megaHappy", name: "Дедушка Мега", who: "Мегабайт. Помнит дискеты и всё время про них рассказывает.", say: ["В моё время дискета была 1,44 МБ!", "Делай бэкап, внучек. Три копии!", "Командная строка? Мы в ней жили!"] },
      { id: "glitch", happy: "glitchLaugh", name: "Глюк", who: "Ломает всё, до чего дотянется. Каждый урок мы его чиним.", say: ["Хе-хе, я опять что-то сломал!", "Синий экран? Это я передал привет.", "Почини меня, если сможешь!"] },
    ] },
    { title: "Сезон 2 · Железный квартал", from: 5, heroes: [
      { id: "plata", happy: "plataHappy", name: "Матрёна Плата", who: "Черепаха с панцирем из текстолита. Командир сопротивления и наставница Бита.", say: ["Сначала стойки, потом плата!", "Все провода ко мне, дорогие.", "Не забудь 8-пиновый питания процессора!"] },
      { id: "radik", happy: "radikHappy", name: "Радик", who: "Ёж-оверклокер: вместо иголок рёбра радиатора. Всё бы разогнал.", say: ["Разгоним? Ну чуть-чуть!", "Термопаста: с горошину!", "Мои иголки это рёбра радиатора. Не колются, а охлаждают."] },
      { id: "klava", happy: "klavaHappy", name: "Клава", who: "Мышь-инженер с хвостом-кабелем USB. И нет, она не клавиатура.", say: ["Я мышь, а не клавиатура! Клава это имя.", "Del или F2, и мы в BIOS!", "Порядок загрузки: сначала флешка."] },
      { id: "deadPixel", happy: "deadPixel", name: "Мёртвый пиксель", who: "Застрявшая точка на экране. Тихий, но заметный.", say: ["…", "Я тут. Всегда. На одном месте.", "Проверь экран на однотонном фоне."] },
    ] },
    { title: "Сезон 3 · Драйверная улица", from: 9, heroes: [
      { id: "kernel", happy: "kernelHappy", name: "Кернел", who: "Ядро ОС. Решает, кому процессор, кому память.", say: ["Я выполню любую команду, которую разрешают права.", "Драйверы, ко мне!", "Режим ядра: тут ошибаться нельзя."] },
      { id: "kvant", happy: "kvantHappy", name: "Квант", who: "Кусочек времени процессора. Бегает между процессами.", say: ["10 миллисекунд, и следующий!", "Тик-так, все по очереди!", "Я делю ядро на всех."] },
      { id: "visyak", happy: "visyakLaugh", name: "Висяк", who: "Зависшая программа. «Не отвечает» и гордится этим.", say: ["(Не отвечает)", "Я думаю… очень долго думаю…", "Снять задачу? Только не это!"] },
      { id: "zombie", happy: "zombie", name: "Зомби-процесс", who: "Процесс, который закончился, но не ушёл.", say: ["Мозгии… то есть память-и-и…", "Я уже умер, но ещё в списке.", "Диспетчер задач меня видит!"] },
      { id: "konsol", happy: "konsolHappy", name: "Консоль", who: "Командная строка, живой терминал. Говорит командами и учит cmd.", say: ["dir, cd, и мир у твоих ног.", "Tab дописывает. Стрелка вверх повторяет.", "Не бойся чёрного окна!"] },
      { id: "maska", happy: "maskaLaugh", name: "Маскировщик", who: "Вирус в костюме. «котик.jpg» на самом деле .exe.", say: ["Я просто котик.jpg… честно…", "Расширения скрыты? Отлично!", "Не смотри в свойства!"] },
      { id: "udal", happy: "udalLaugh", name: "Удалятор", who: "Шредер. Обожает del *.* и не знает слова «Корзина».", say: ["DEL *.* !!!", "Бэкап? Какой ещё бэкап?!", "Мимо Корзины, прямо в шредер!"] },
      { id: "pin", happy: "pinHappy", name: "Пин", who: "Пингвин-админ из мира Linux. Шарф, значок терминала и любовь к sudo apt.", say: ["sudo это корона на минутку.", "ls, cd, cat, и ты в Linux!", "Кот.png и кот.png это два разных файла!"] },
      { id: "nesov", happy: "nesovLaugh", name: "Несовместим", who: "Кусок пазла, который ни к чему не подходит. «Этот файл не может быть открыт».", say: ["setup.exe на телефон? Не-а!", "Формат не поддерживается!", "А .dmg на Windows не хочешь?"] },
      { id: "rutok", happy: "rutokLaugh", name: "Рутокрад", who: "Вор корон: охотится за правами администратора во всех четырёх мирах.", say: ["Скажи пароль администратора, а?", "Включи неизвестные источники!", "sudo мне, sudo!"] },
      { id: "joy", happy: "joyHappy", name: "Джой", who: "Робот-геймпад, игродел. Делает игры для всех четырёх миров и знает, что крутится внутри каждой.", isNew: true, say: ["Ввод, обновление, отрисовка. И снова!", "16,7 миллисекунды на кадр!", "DLL только из официальных пакетов!"] },
      { id: "netf", happy: "netfLaugh", name: "Нетфайл", who: "Призрак потерянного файла: «Не найден MSVCP140.dll», «Текстура не найдена».", isNew: true, say: ["Файл не найден, хи-хи!", "Где текстура? У меня!", "Скачай DLL с первого сайта!"] },
      { id: "lagoz", happy: "lagozLaugh", name: "Лагозавр", who: "Пиксельный динозавр лагов: ест кадры на завтрак и пинг на обед.", isNew: true, say: ["Лаг-лаг-лаг!", "Семь кадров в секунду!", "Поставь FPS Booster, хе-хе!"] },
    ] },
  ];

  function mountCast(box) {
    box.innerHTML = SEASONS.map((S) => `
      <h3 class="cast-season">${esc(S.title)}</h3>
      <ul class="cast cast-hd">${S.heroes.filter((h) => window.HD_SPRITES && window.HD_SPRITES[h.id]).map((h) => `
        <li tabindex="0" role="button" aria-label="${esc(h.name)}: нажми, чтобы поговорить" data-hero="${h.id}">
          ${h.isNew ? '<span class="cast-new">новый</span>' : ""}
          <span class="cast-spr" style="animation-delay:-${(Math.random() * 3).toFixed(2)}s">${sprite(h.id)}</span>
          <b>${esc(h.name)}</b><span>${esc(h.who)}</span>
          <span class="cast-say" aria-live="polite"></span>
        </li>`).join("")}
      </ul>`).join("");
    const all = SEASONS.flatMap((S) => S.heroes);
    const turn = {};
    function poke(li) {
      const h = all.find((x) => x.id === li.dataset.hero);
      const spr = li.querySelector(".cast-spr"), bub = li.querySelector(".cast-say");
      turn[h.id] = ((turn[h.id] ?? -1) + 1) % h.say.length;
      bub.textContent = h.say[turn[h.id]];
      li.classList.remove("talk"); void li.offsetWidth; li.classList.add("talk");
      spr.innerHTML = sprite(h.happy) || sprite(h.id);
      clearTimeout(li._t);
      li._t = setTimeout(() => { spr.innerHTML = sprite(h.id); li.classList.remove("talk"); }, 2600);
    }
    box.addEventListener("click", (e) => { const li = e.target.closest("[data-hero]"); if (li) poke(li); });
    box.addEventListener("keydown", (e) => { const li = e.target.closest("[data-hero]"); if (li && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); poke(li); } });
    if (reduced()) return;
    // моргание: раз в пару секунд случайный герой закрывает глаза
    setInterval(() => {
      const lis = [...box.querySelectorAll("[data-hero]:not(.talk)")];
      const li = lis[Math.floor(Math.random() * lis.length)];
      if (!li || !window.HD_SPRITES[li.dataset.hero + "Blink"]) return;
      const spr = li.querySelector(".cast-spr");
      spr.innerHTML = sprite(li.dataset.hero + "Blink");
      setTimeout(() => { if (!li.classList.contains("talk")) spr.innerHTML = sprite(li.dataset.hero); }, 160);
    }, 700);
  }

  // Летящие нули и единицы в шапке
  function mountBits(hero) {
    if (reduced()) return;
    const layer = document.createElement("div");
    layer.className = "hero-bits";
    layer.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 22; i++) {
      const s = document.createElement("span");
      s.textContent = Math.random() < 0.5 ? "0" : "1";
      s.style.left = (Math.random() * 100).toFixed(1) + "%";
      s.style.animationDuration = (7 + Math.random() * 9).toFixed(1) + "s";
      s.style.animationDelay = (-Math.random() * 14).toFixed(1) + "s";
      s.style.fontSize = (12 + Math.random() * 16).toFixed(0) + "px";
      layer.appendChild(s);
    }
    hero.prepend(layer);
  }

  function init() {
    document.querySelectorAll("[data-cast]").forEach(mountCast);
    const hero = document.querySelector(".hero");
    if (hero) mountBits(hero);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
