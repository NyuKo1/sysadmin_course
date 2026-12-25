// Город Памятьвиль: окна поверх города. Диалоги, испытания, рюкзак, карта, выбор героя,
// терминал с секретными командами, мини-игра «Ловец битов», фото, памятник чемпиону.
(function () {
  "use strict";
  const A = window.CityArt, City = window.City, D = window.CityTalk;
  const root = document.querySelector("[data-city]");
  if (!root || !City || !City.world) return;
  const S = City.S, Wd = City.world, SND = City.sound, T = A.T;
  const ROOT = document.documentElement.dataset.root || "./";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const heroDef = (id) => (D.HEROES || []).find((h) => h.id === id);
  const npcById = (id) => City.npcs.find((n) => n.id === id);
  const lessonOf = (n) => (window.COURSE || []).flatMap((m) => m.lessons).find((l) => l.n === n);
  const doorOf = (n) => Wd.hot.find((h) => h.kind === "door" && h.lesson === n);
  const badgeCount = () => Object.keys(S.badges).length;
  const bitCount = () => Object.keys(S.bits).length;

  // ---------- разметка ----------
  root.insertAdjacentHTML("beforeend", `
    <div class="cy-top">
      <a class="cy-btn" href="${ROOT}index.html" aria-label="На главную" title="На главную">←</a>
      <button class="cy-chip" type="button" data-cy="bag" title="Рюкзак: значки уроков и биты"><b data-cy="nb">★ 0/12</b><b data-cy="nt">◆ 0/8</b></button>
      <span class="cy-sp"></span>
      <button class="cy-btn" type="button" data-cy="photo" aria-label="Сделать фото" title="Фото">📷</button>
      <button class="cy-btn" type="button" data-cy="menu" aria-label="Меню" title="Меню">☰</button>
    </div>
    <canvas class="cy-mini" width="200" height="184" data-cy="mini" aria-label="Карта города" title="Карта (M)"></canvas>
    <div class="cy-title" aria-live="polite"><b></b><span></span></div>
    <div class="cy-toasts" aria-live="polite"></div>
    <button class="cy-act" type="button" hidden data-cy="act">Говорить</button>
    <div class="cy-dlg" hidden role="dialog" aria-live="polite">
      <div class="cy-dlg-ava"></div>
      <div class="cy-dlg-body"><b class="cy-dlg-name"></b><p class="cy-dlg-text"></p><div class="cy-dlg-opts"></div></div>
      <button class="cy-dlg-next" type="button" aria-label="Дальше">▶</button>
    </div>
    <div class="cy-panel" hidden role="dialog"><div class="cy-card"><button class="cy-x" type="button" aria-label="Закрыть">✕</button><div class="cy-card-in"></div></div></div>
    <div class="cy-flash" hidden></div>`);
  const $ = (s) => root.querySelector(s);
  const dlg = $(".cy-dlg"), panel = $(".cy-panel"), card = $(".cy-card-in"), act = $("[data-cy=act]");

  // ---------- счётчики ----------
  function hud() {
    $("[data-cy=nb]").textContent = "★ " + badgeCount() + "/12";
    $("[data-cy=nt]").textContent = "◆ " + bitCount() + "/8";
  }
  hud();

  // ---------- всплывашки и заголовки ----------
  function toast(text, kind) {
    const box = $(".cy-toasts"), el = document.createElement("div");
    el.className = "cy-toast " + (kind || "");
    el.textContent = text;
    box.appendChild(el);
    setTimeout(() => el.classList.add("out"), 2600);
    setTimeout(() => el.remove(), 3200);
    hud();
  }
  let titleT = 0;
  function title(main, sub) {
    const el = $(".cy-title");
    el.querySelector("b").textContent = main; el.querySelector("span").textContent = sub || "";
    el.classList.remove("show"); void el.offsetWidth; el.classList.add("show");
    clearTimeout(titleT); titleT = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // ---------- диалог ----------
  let Q = [], qi = 0, typing = null, full = "", shown = 0, onEnd = null, curWho = null;
  function ava(sprite) { return sprite ? A.spriteSVG(sprite) : ""; }
  function say(steps, done) {
    Q = steps.filter(Boolean); qi = 0; onEnd = done || null;
    dlg.hidden = false; SND.play("open");
    step();
  }
  function step() {
    const s = Q[qi];
    if (!s) { closeDlg(); return; }
    curWho = s;
    const av = dlg.querySelector(".cy-dlg-ava");
    av.innerHTML = ava(s.sprite); av.hidden = !s.sprite;
    dlg.querySelector(".cy-dlg-name").textContent = s.name || "";
    dlg.querySelector(".cy-dlg-name").style.color = s.color || "";
    const opts = dlg.querySelector(".cy-dlg-opts");
    opts.innerHTML = "";
    full = String(s.text || ""); shown = 0;
    const tEl = dlg.querySelector(".cy-dlg-text");
    tEl.textContent = "";
    dlg.querySelector(".cy-dlg-next").hidden = !!s.opts;
    clearInterval(typing);
    const pitch = 300 + (A.hash((s.name || "").length, (s.name || "x").charCodeAt(0), 3) * 500);
    const speed = reduced() ? 400 : 1;
    typing = setInterval(() => {
      shown = Math.min(full.length, shown + speed);
      tEl.textContent = full.slice(0, shown);
      if (shown % 3 === 1 && full[shown - 1] !== " ") SND.play("blip", pitch);
      if (shown >= full.length) finishType();
    }, 24);
  }
  function finishType() {
    clearInterval(typing); typing = null;
    dlg.querySelector(".cy-dlg-text").textContent = full;
    const s = Q[qi];
    if (s && s.opts) {
      const opts = dlg.querySelector(".cy-dlg-opts");
      opts.innerHTML = s.opts.map((o, i) => `<button type="button" class="cy-opt${o.cls ? " " + o.cls : ""}" data-i="${i}"><kbd>${i + 1}</kbd>${esc(o.t)}</button>`).join("");
      const b = opts.querySelector("button"); if (b && !City.coarse) b.focus({ preventScroll: true });
    }
  }
  function next() {
    if (typing) { finishType(); return; }
    const s = Q[qi];
    if (s && s.opts) return;
    qi++;
    step();
  }
  function choose(i) {
    const s = Q[qi];
    if (!s || !s.opts || typing) return;
    const o = s.opts[i];
    if (!o) return;
    SND.play("blip", 700);
    if (o.f) { const r = o.f(); if (r === "keep") return; if (Array.isArray(r)) { say(r, onEnd); return; } if (r === "close") { closeDlg(); return; } }
    qi++; step();
  }
  function closeDlg() {
    clearInterval(typing); typing = null;
    dlg.hidden = true; Q = []; SND.play("close");
    const f = onEnd; onEnd = null;
    if (f) f();
    hud();
  }
  dlg.addEventListener("click", (e) => {
    const b = e.target.closest(".cy-opt");
    if (b) { choose(Number(b.dataset.i)); return; }
    next();
  });

  // ---------- кнопка действия (телефон) ----------
  const ACT = { npc: "Говорить", door: "Войти", statue: "Смотреть", board: "Читать", kiosk: "Терминал", arcade: "Играть", mailbox: "Почта", lot: "Читать", gate: "Читать", bin: "Открыть", fountain: "Желание", gift: "Подарок" };
  let lastNear = null;
  function near(o) {
    const hide = !o || busy();
    if (o === lastNear && act.hidden === hide) return;
    lastNear = o;
    act.hidden = hide;
    if (o) act.textContent = ACT[o.kind] || "Нажать";
  }
  act.addEventListener("click", () => { if (lastNear) City.interact(lastNear); });

  // ---------- кто я: выбор героя ----------
  function who(first) {
    const studs = City.students();
    const guests = ["bit", "nibble", "pin", "joy", "klava", "radik", "konsol", "kvant"].filter((id) => window.HD_SPRITES[id]);
    openPanel(`
      <h2>${first ? "Кто ты?" : "Сменить героя"}</h2>
      <p class="muted">Найди себя: у каждого ученика в Памятьвиле есть свой дом. Твой герой тот же, что в рейтинге и в битве урока 5.</p>
      <div class="cy-who">${studs.map((s) => `<button type="button" class="cy-whob${S.me === s.id ? " on" : ""}" data-me="${esc(s.id)}" style="--c:${esc(s.color || "#e0a458")}"><span class="cy-ava">${A.spriteSVG(s.sprite || s.id)}</span><b>${esc(s.nick)}</b>${s.teacher ? "<i>учитель</i>" : ""}</button>`).join("")}</div>
      <h3>Или гость</h3>
      <div class="cy-guest">
        <input type="text" maxlength="14" placeholder="Твоё имя" value="${esc((S.guest && S.guest.nick) || "")}" data-cy="gname" aria-label="Имя гостя">
        <div class="cy-who small">${guests.map((g) => `<button type="button" class="cy-whob" data-guest="${g}"><span class="cy-ava">${A.spriteSVG(g)}</span></button>`).join("")}</div>
      </div>`, "who");
    card.addEventListener("click", function h(e) {
      const b = e.target.closest("[data-me],[data-guest]");
      if (!b) return;
      card.removeEventListener("click", h);
      if (b.dataset.me) { S.me = b.dataset.me; S.guest = null; }
      else { S.me = null; const nm = (card.querySelector("[data-cy=gname]").value || "").trim().slice(0, 14) || "Гость"; S.guest = { nick: nm, sprite: b.dataset.guest, color: "#e0a458" }; }
      S.x = null; S.y = null; S.pet = S.pet === (City.me().sprite) ? null : S.pet;
      City.save(); City.applyMe(); City.spawnStudents();
      const hs = Wd.houses.find((x) => x.s.id === S.me);
      if (hs) City.place(hs.door[0], hs.door[1] + 8); else City.place(656, 600);
      closePanel();
      const m = City.me();
      if (!S.seen.intro) intro(); else toast("Привет, " + m.nick + "!" + (hs ? " Ты у своего дома." : ""));
    });
  }
  function intro() {
    S.seen.intro = 1; S.seen["hi-bit"] = 1; City.save();
    const m = City.me(), hs = Wd.houses.find((x) => x.s.id === S.me);
    say([
      { sprite: "bitHappy", name: "Бит", text: `Мяу, ${m.nick}! Добро пожаловать в Памятьвиль, город внутри компьютера.` },
      hs ? { sprite: "bit", name: "Бит", text: "Это твой дом! Тут живёт весь класс: у каждого свой домик на улицах Драйверной." } : null,
      { sprite: "bit", name: "Бит", text: City.coarse ? "Нажми на землю, и герой пойдёт туда. Протяни пальцем, и он побежит. Нажми на жителя, чтобы поговорить." : "Ходи стрелками или WASD, Shift ускоряет. Говорить: E или пробел. Можно и мышкой: нажми, куда идти." },
      { sprite: "bit", name: "Бит", text: "У каждого урока своё здание. Поговори с героем у входа и пройди испытание: получишь значок. Всего их 12." },
      { sprite: "glitchLaugh", name: "Глюк", text: "Хе-хе! А я рассыпал по городу 8 битов. Ни за что не найдёшь!" },
      { sprite: "bitCool", name: "Бит", text: "Найдём. Спрашивай ребят на улице, они всё видят. Удачи!" },
    ]);
  }

  // ---------- взаимодействие ----------
  function interact(o) {
    if (busy()) return;
    if (o.kind === "npc") return talk(o.npc);
    if (o.kind === "door") return door(o);
    if (o.kind === "statue") return statue();
    if (o.kind === "board") return board();
    if (o.kind === "kiosk") return term();
    if (o.kind === "arcade") return arcade();
    if (o.kind === "mailbox") return mailbox(o.student);
    if (o.kind === "lot") return say([{ name: "Табличка", text: "Свободный участок. Скоро здесь появится дом нового ученика. Строители обещают успеть к следующему сезону." }]);
    if (o.kind === "gate") return say(D.gateText(o.district).map((t, i) => ({ sprite: i === 2 ? "glitch" : null, name: i === 2 ? "Строитель" : "Застава", text: t })));
    if (o.kind === "bin") return bin();
    if (o.kind === "gift") return gift();
    if (o.kind === "fountain") return say([{ name: "Фонтан данных", text: "Ты бросаешь в фонтан монетку-бит и загадываешь желание: " + pick(D.WISHES) + "." }]);
  }

  function talk(n) {
    S.met[n.id] = 1; City.save();
    const steps = [];
    const sp = n.sprite;
    if (n.kind === "student") {
      const st = n.st || {};
      const hint = bitHint();
      const r = Math.random();
      let line = r < 0.35 && st.line ? st.line : r < 0.7 && hint ? hint : pick(D.STUDENT_LINES);
      steps.push({ sprite: sp, name: n.name, color: st.color, text: line });
      steps.push({ sprite: sp, name: n.name, color: st.color, text: "Что дальше?", opts: [
        S.pet === sp ? { t: "Спасибо, что погулял(а) со мной!", f: () => { S.pet = null; City.save(); toast(n.name + " пошёл(шла) домой"); } } : { t: "Пойдём гулять вместе!", f: () => { S.pet = sp; City.save(); toast(n.name + " теперь гуляет с тобой"); } },
        { t: "Пока!" },
      ] });
      return say(steps, () => (n.talking = false));
    }
    if (n.kind === "teacher") {
      steps.push({ sprite: sp, name: n.name, color: n.color, text: pick(D.TEACHER.lines) });
      return say(steps, () => (n.talking = false));
    }
    const def = n.def || {};
    if (def.special === "visyak") return visyak(n);
    if (def.special === "rutok") return rutok(n);
    if (!S.seen["hi-" + n.id] && def.first) { S.seen["hi-" + n.id] = 1; def.first.forEach((t) => steps.push({ sprite: sp, name: n.name, text: t })); }
    else steps.push({ sprite: sp, name: n.name, text: pick(def.lines || ["…"]) });
    if (def.special === "glitch" && !S.bits[6]) steps.push({ sprite: "glitchLaugh", name: n.name, text: "Хочешь бит? Отгадай загадку! Я 8 бит, но не осьминог. Кто я?", opts: [
      { t: "Байт", f: () => { City.giveBit(6); return [{ sprite: "glitchHurt", name: n.name, text: "Ар-р! Угадал. Держи свой бит. Всё равно я ещё 7 спрятал… то есть 6… в общем, ищи!" }]; } },
      { t: "Килобайт", f: () => [{ sprite: "glitchLaugh", name: n.name, text: "Не-а! Килобайт это 1024 байта. Приходи, когда подучишь." }] },
      { t: "Пиксель", f: () => [{ sprite: "glitchLaugh", name: n.name, text: "Хи-хи, мимо! Пиксель это точка на экране." }] },
    ] });
    const opts = [];
    if (def.quiz && !S.badges[def.quiz]) opts.push({ t: `Пройти испытание урока ${def.quiz}`, cls: "main", f: () => quizSteps(def.quiz, n) });
    if (def.quiz && S.badges[def.quiz]) opts.push({ t: `Ещё раз испытание урока ${def.quiz}`, f: () => quizSteps(def.quiz, n) });
    if (def.friend) opts.push(S.pet === n.sprite ? { t: "Спасибо, можешь отдыхать", f: () => { S.pet = null; City.save(); toast(n.name + " отдыхает"); } } : { t: "Пойдём со мной!", f: () => { S.pet = n.sprite; City.save(); toast(n.name + " теперь гуляет с тобой"); return [{ sprite: n.sprite + (window.HD_SPRITES[n.sprite + "Happy"] ? "Happy" : ""), name: n.name, text: "Ура, гулять! Я буду идти следом." }]; } });
    if (opts.length) { opts.push({ t: "Пока!" }); steps.push({ sprite: sp, name: n.name, text: def.quiz && !S.badges[def.quiz] ? `Хочешь значок урока ${def.quiz}? Ответь на три вопроса.` : "Что дальше?", opts }); }
    say(steps, () => (n.talking = false));
  }

  function bitHint() {
    const left = Wd.bits.filter((b) => !S.bits[b.id]);
    if (!left.length) return null;
    const b = pick(left);
    S.heard = S.heard || {}; S.heard[b.id] = 1; City.save();
    return "Говорят, один бит спрятан " + b.hint + ".";
  }

  function visyak(n) {
    say([{ sprite: "visyak", name: "Висяк", text: "(Не отвечает)", opts: [
      { t: "Подождать", f: () => [{ sprite: "visyakBlink", name: "Висяк", text: "…" }, { sprite: "visyak", name: "Висяк", text: "(Всё ещё не отвечает. Программа думает очень долго.)" }] },
      { t: "Снять задачу", cls: "main", f: () => { n.hiddenUntil = Date.now() + 60000; SND.play("boom"); City.burst(n.x, n.y - 20, ["#c9ced8", "#9aa0ad"], 20); return [{ name: "Диспетчер задач", text: "Процесс «Висяк» завершён. Через минуту он запустится снова: так бывает с программами в автозагрузке." }]; } },
    ] }], () => (n.talking = false));
  }
  function rutok(n) {
    say([{ sprite: "rutokLaugh", name: "Рутокрад", text: "Привет-привет! Я тут проверяю безопасность. Скажи мне свой пароль, а?", opts: [
      { t: "Сказать пароль", f: () => [{ sprite: "rutokLaugh", name: "Рутокрад", text: "Ха! Вот так легко и крадут пароли. Никогда никому не говори свой пароль, даже «проверяющим»!" }, { sprite: "pinHappy", name: "Пин", text: "Настоящий администратор никогда не спрашивает твой пароль." }] },
      { t: "Не скажу!", cls: "main", f: () => [{ sprite: "rutokHurt", name: "Рутокрад", text: "Эх, умный попался. Пин бы тобой гордился." }] },
    ] }], () => (n.talking = false));
  }

  // ---------- испытания ----------
  function quizSteps(n, host) {
    const pool = shuffle(D.QUIZ[n] || []).slice(0, 3);
    const sp = host ? host.sprite : "bit", name = host ? host.name : "Бит";
    const out = [{ sprite: sp, name, text: `Испытание урока ${n}: «${(lessonOf(n) || {}).title || ""}». Три вопроса. Поехали!` }];
    let ok = 0;
    function ask(i) {
      const q = pool[i];
      const opts = shuffle(q.o.map((t, k) => ({ t, k })));
      return { sprite: sp, name, text: `Вопрос ${i + 1} из 3. ${q.q}`, opts: opts.map((o) => ({ t: o.t, f: () => {
        if (o.k === 0) {
          SND.play("ok"); ok++;
          const res = [{ sprite: sp + (window.HD_SPRITES[sp + "Happy"] ? "Happy" : ""), name, text: "Верно! " + q.why }];
          if (i + 1 < pool.length) res.push(ask(i + 1));
          else res.push(win());
          return res;
        }
        SND.play("bad");
        return [{ sprite: sp, name, text: "Не совсем. " + q.why + " Попробуй ещё раз!" }, ask(i)];
      } })) };
    }
    function win() {
      const had = !!S.badges[n];
      S.badges[n] = S.badges[n] || Date.now(); City.save();
      setTimeout(() => { SND.play("badge"); City.burst(City.player.x, City.player.y - 30, ["#ffe066", "#5cf29a", "#ff8fe0", "#8fdcff"], 34); toast(had ? `Испытание урока ${n} пройдено снова!` : `Значок урока ${n} получен! ★ ${badgeCount()}/12`, "badge"); if (!had && badgeCount() === 12) setTimeout(allBadges, 1200); }, 50);
      return { sprite: sp + (window.HD_SPRITES[sp + "Happy"] ? "Happy" : ""), name, text: had ? "Отлично, ты всё помнишь!" : `Молодец! Держи значок урока ${n}. Он теперь в твоём рюкзаке.` };
    }
    out.push(ask(0));
    return out;
  }
  function allBadges() {
    S.allDone = S.allDone || Date.now(); City.save();
    City.fireworks(10); SND.play("fanfare");
    say([
      { sprite: "bitCool", name: "Бит", text: "Все 12 значков! Ты прошёл испытания трёх районов Памятьвиля." },
      { sprite: "kernelHappy", name: "Кернел", text: "Объявляю тебя Сисадмином Памятьвиля. Права администратора: на минутку, как положено." },
      { sprite: "joyHappy", name: "Джой", text: "Сделай фото на память! Кнопка с фотоаппаратом наверху." },
    ]);
  }
  function byteDone() {
    S.crown = 1; City.save();
    City.fireworks(8); SND.play("fanfare");
    say([
      { sprite: "bitHappy", name: "Бит", text: "Все 8 битов! Это целый байт: 11111111, то есть 255." },
      { sprite: "glitchHurt", name: "Глюк", text: "Ар-р-р! Нашёл все мои биты?! Ладно, держи корону Байта. Заслужил." },
      { sprite: "nibbleHappy", name: "Нибл", text: "Корона теперь у тебя над головой. Всем видно!" },
    ]);
  }
  City.ui = { busy, key, interact, near, toast, title, say, byteDone, map: () => mapPanel(), who };

  // ---------- двери ----------
  function door(h) {
    SND.play("door");
    if (h.home) {
      const mine = h.home === S.me;
      if (mine) return myHome();
      const st = h.student || {};
      SND.play("knock");
      const rk = City.rankOf(st.id);
      return say([{ name: "Дом: " + st.nick, text: `Тук-тук! Никто не открывает. ${st.nick} гуляет где-то рядом: поищи на улице.` + (rk && rk <= 3 ? ` На крыше флажок: ${rk} место в общем рейтинге уроков!` : "") }]);
    }
    if (h.talk === "ram") return say([{ name: "RAM-дом", text: "Здесь живут данные запущенных программ. Выключи свет, и все разбегутся: оперативная память без питания всё забывает." }]);
    if (h.talk === "school") return say([{ sprite: "bitCool", name: "Школа сисадминов", text: "Здесь проходят наши уроки. Звонок через… ну, когда учитель скажет." }]);
    const n = h.lesson, L = lessonOf(n) || {};
    const host = City.npcs.find((x) => x.def && x.def.quiz === n);
    const opts = [];
    if (h.url) opts.push({ t: n === 1 ? "Открыть конспект урока 1" : `Войти в урок ${n}`, cls: "main", f: () => { go(h.url); return "close"; } });
    if (!S.badges[n] && host) opts.push({ t: `Испытание урока ${n} (${host.name})`, f: () => quizSteps(n, host) });
    opts.push({ t: "Потом" });
    say([{ name: h.label, text: `Урок ${n}: «${L.title || ""}».` + (S.badges[n] ? " Значок урока у тебя уже есть ★" : host ? ` Значок урока даёт ${host.name}: найди у входа.` : ""), opts }]);
  }
  function go(url) {
    S.x = Math.round(City.player.x); S.y = Math.round(City.player.y + 6); City.save();
    flash(); setTimeout(() => { location.href = ROOT + url; }, 180);
  }
  function myHome() {
    const me = City.me();
    const lines = [];
    (window.COURSE || []).forEach((m) => m.lessons.forEach((l) => {
      const games = (window.LEADERBOARD_GAMES || {})["l" + String(l.n).padStart(2, "0")] || [];
      const best = games.reduce((s, g) => s + (Number(localStorage.getItem("best-" + g.id)) || 0), 0);
      if (best) lines.push(`Урок ${l.n}: ${String(best).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} очков в играх`);
    }));
    say([
      { sprite: me.sprite, name: "Твой дом", color: me.color, text: `Дом, милый дом! Значков: ${badgeCount()} из 12, битов: ${bitCount()} из 8.` },
      { sprite: me.sprite, name: "Твой дом", color: me.color, text: lines.length ? "На стене висят рекорды: " + lines.slice(-4).join("; ") + "." : "На стене пока пусто. Пройди игры уроков, и тут появятся рекорды!" },
    ]);
  }
  function mailbox(st) {
    if (st.id === S.me) return myHome();
    say([{ name: "Почтовый ящик: " + st.nick, color: st.color, sprite: st.sprite || st.id, text: st.line ? `В ящике открытка от ${st.nick}: «${st.line}»` : `Почтовый ящик ${st.nick}. Пока пусто.` }]);
  }
  function board() {
    const left = 12 - badgeCount();
    say([{ name: "Доска объявлений", text: `Жителям Памятьвиля! 1. Собери 12 значков уроков: у каждого здания свой герой с испытанием (осталось ${left}). 2. Найди 8 битов, которые рассыпал Глюк (найдено ${bitCount()}). 3. Терминал у Папки C:\\ понимает команды. Начни с help.` },
      { name: "Доска объявлений", text: "4. Памятник на площади ставим лучшему игроку сезона по рейтингу уроков, а на домах тройки лидеров висят флажки. Хочешь свой памятник? Играй в игры уроков!" },
      Wd.winter ? { name: "Доска объявлений", text: "5. С Новым годом! На площади стоит ёлка, под ней подарок для каждого жителя. Не забудь забрать свой." } : null]);
  }
  const NY = [
    "На ёлке 12 огоньков: по одному на каждый урок. Горят по очереди, как биты в счётчике.",
    "Звезду на макушку повесил Кернел. С правами администратора, конечно.",
    "Глюк хотел утащить гирлянду, но Висяк завис прямо на ней. Пришлось снимать задачу.",
    "Под ёлкой нашёлся бэкап прошлого года. Удалятор очень расстроился.",
    "Лагозавр поздравил всех с Новым годом. Поздравление дошло только к Рождеству.",
  ];
  function gift() {
    const m = City.me();
    if (!S.gift) {
      S.gift = 1; S.hat = 1; City.save();
      SND.play("badge"); City.burst(City.player.x, City.player.y - 30, ["#ff3b3b", "#ffffff", "#5cf29a", "#ffe066"], 36); City.fireworks(4);
      return say([
        { name: "Подарок под ёлкой", text: `Под ёлкой коробка, на ней написано: «${m.nick}». Внутри новогодняя шапка! Теперь ты гуляешь по городу в ней.` },
        { sprite: "bitHappy", name: "Бит", text: `С Новым годом, ${m.nick}! Пусть в новом году компьютеры не зависают, пинг будет маленьким, а бэкап всегда под рукой.` },
      ]);
    }
    say([{ name: "Новогодняя ёлка", text: pick(NY), opts: [
      { t: S.hat ? "Снять шапку" : "Надеть шапку", f: () => { S.hat = S.hat ? 0 : 1; City.save(); toast(S.hat ? "Шапка снова на тебе" : "Шапка в рюкзаке"); return "close"; } },
      { t: "Устроить салют!", cls: "main", f: () => { City.fireworks(6); SND.play("fanfare"); return "close"; } },
      { t: "Пока!" },
    ] }]);
  }
  function bin() {
    if (!S.bits[2]) return say([{ name: "Корзина", text: "В Корзине лежат удалённые файлы: " + D.BIN.join(", ") + ". И ещё что-то блестящее…", opts: [
      { t: "Восстановить блестящее", cls: "main", f: () => { City.giveBit(2); return [{ name: "Корзина", text: "Восстановлено: бит! Вот зачем нужна Корзина: удалённое можно вернуть, пока её не очистили." }]; } },
      { t: "Оставить как есть" },
    ] }]);
    say([{ name: "Корзина", text: "В Корзине остались только " + D.BIN.slice(0, 2).join(" и ") + ". Второй лучше не восстанавливать." }]);
  }

  // ---------- памятник чемпиону ----------
  function statue() {
    const c = Wd.statue.champ;
    if (!c) return say([{ sprite: "bit", name: "Памятник", text: "Пока тут стоит золотой Бит. Как только в рейтинге уроков появится лидер, здесь встанет его памятник!" }]);
    const top = (City.champTop || []).slice(0, 3).map((x, i) => `${i + 1}. ${x.nick}: ${fmt(x.score)}`).join("; ");
    say([{ sprite: c.sprite, name: "Памятник чемпиону", text: `Лидер общего рейтинга всех уроков с играми: ${c.nick}, ${fmt(c.score)} очков.` + (c.id === S.me ? " Это же ты! Поздравляем!" : " Обгонишь?") }, top ? { name: "Табличка", text: "Тройка лидеров: " + top + "." } : null]);
  }
  City.rankOf = (id) => { const L = City.champTop || []; const i = L.findIndex((x) => x.id === id); return i >= 0 && L[i].score > 0 ? i + 1 : 0; };
  const fmt = (n) => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  function loadChamp() {
    const ids = Object.keys(window.LEADERBOARD_GAMES || { l09: 1, l10: 1, l11: 1, l12: 1 });
    const teacherIds = City.students().filter((s) => s.teacher).map((s) => s.id);
    const tot = {};
    const add = (res) => { if (res && res.total) res.total.forEach((r) => { if (teacherIds.includes(r.id)) return; const t = tot[r.id] || (tot[r.id] = { id: r.id, nick: r.nick, score: 0 }); t.score += r.score; }); };
    const apply = () => {
      const list = Object.values(tot).sort((a, b) => b.score - a.score);
      City.champTop = list;
      const top = list[0];
      if (!top || !top.score) return;
      const st = City.students().find((s) => s.id === top.id);
      Wd.statue.champ = { id: top.id, nick: top.nick, score: top.score, sprite: (st && (st.sprite || st.id)) || "bit" };
    };
    ids.forEach((l) => { try { const v = JSON.parse(localStorage.getItem("lb-cache:" + l)); if (v && v.data) add(v.data); } catch (e) { /* нет кэша */ } });
    apply();
    const url = String(window.LEADERBOARD_URL || "").trim();
    if (!url || !navigator.onLine) return;
    Object.keys(tot).forEach((k) => delete tot[k]);
    Promise.all(ids.map((l) => fetch(url + (url.includes("?") ? "&" : "?") + "lesson=" + l, { redirect: "follow" }).then((r) => r.json()).then((res) => { if (res && res.ok) { add(res); try { localStorage.setItem("lb-cache:" + l, JSON.stringify({ data: res, at: Date.now() })); } catch (e) { /* нет места */ } } }).catch(() => {})))
      .then(apply);
  }

  // ---------- панели ----------
  let panelKind = null;
  function openPanel(html, kind) {
    card.innerHTML = html; panel.hidden = false; panelKind = kind;
    panel.className = "cy-panel cy-p-" + kind;
    SND.play("open");
  }
  function closePanel() {
    if (panelKind === "arcade" && arc) arc.stop();
    panel.hidden = true; card.innerHTML = ""; panelKind = null; SND.play("close"); hud();
    City.view().screen.focus({ preventScroll: true });
  }
  panel.querySelector(".cy-x").addEventListener("click", () => { if (panelKind === "who" && !S.me && !S.guest) return; closePanel(); });
  panel.addEventListener("click", (e) => { if (e.target === panel && !(panelKind === "who" && !S.me && !S.guest)) closePanel(); });
  function busy() { return !dlg.hidden || !panel.hidden; }
  function key(e) {
    if (!dlg.hidden) {
      if (e.code === "Escape") { closeDlg(); return true; }
      const s = Q[qi];
      if (s && s.opts && !typing && /^Digit[1-9]$/.test(e.code)) { choose(Number(e.code.slice(5)) - 1); return true; }
      if (e.code === "KeyE" || e.code === "Space" || e.code === "Enter") {
        const f = document.activeElement;
        if (f && f.classList && f.classList.contains("cy-opt") && !typing) { f.click(); return true; }
        next(); return true;
      }
      if (/^Arrow|^Key[WASD]$/.test(e.code)) return true;
      return false;
    }
    if (!panel.hidden) {
      if (e.code === "Escape") { if (panelKind === "who" && !S.me && !S.guest) return true; closePanel(); return true; }
      if (panelKind === "arcade" && arc) return arc.key(e);
      if (panelKind === "map" && e.code === "KeyM") { closePanel(); return true; }
      return /^Arrow/.test(e.code);
    }
    return false;
  }

  // рюкзак
  function bag() {
    const L = (n) => doorOf(n);
    const pets = [];
    (D.HEROES || []).forEach((h) => { if (h.friend && S.met[h.id]) pets.push([h.id, h.name]); });
    City.npcs.forEach((n) => { if (n.kind === "student" && S.met[n.id]) pets.push([n.sprite, n.name]); });
    openPanel(`
      <h2>Рюкзак</h2>
      <h3>Значки уроков · ${badgeCount()}/12</h3>
      <div class="cy-badges">${Array.from({ length: 12 }, (_, i) => i + 1).map((n) => { const d = L(n); const has = S.badges[n]; return `<button type="button" class="cy-badge${has ? " on" : ""}" data-go="${n}" title="${esc(d ? d.label : "")}"><b>${n}</b><span>${esc(d ? d.label : "")}</span>${has ? "<i>★</i>" : ""}</button>`; }).join("")}</div>
      <h3>Биты Глюка · ${bitCount()}/8</h3>
      <div class="cy-bits">${Wd.bits.map((b) => `<span class="cy-bit${S.bits[b.id] ? " on" : ""}" title="${esc(S.bits[b.id] ? "Найден" : (S.heard && S.heard[b.id]) ? b.hint : "Спроси у ребят на улице")}">${S.bits[b.id] ? "1" : "0"}</span>`).join("")}</div>
      <ul class="cy-hints">${(() => { const left = Wd.bits.filter((b) => !S.bits[b.id]), heard = left.filter((b) => S.heard && S.heard[b.id]), rest = left.length - heard.length; return heard.map((b) => `<li>Бит спрятан ${esc(b.hint)}.</li>`).join("") + (rest ? `<li>${heard.length ? "Ещё" : "Пока неизвестно, где"} ${rest} ${rest === 1 ? "бит" : rest < 5 ? "бита" : "битов"}${heard.length ? " без подсказки" : ""}. Спрашивай ребят на улице: они видели, куда Глюк их спрятал.</li>` : ""); })()}</ul>
      ${S.crown ? '<p class="cy-crown">👑 Корона Байта у тебя!</p>' : ""}
      <h3>Кто гуляет с тобой</h3>
      <div class="cy-who small">${pets.length ? pets.map(([sp, nm]) => `<button type="button" class="cy-whob${S.pet === sp ? " on" : ""}" data-pet="${esc(sp)}" title="${esc(nm)}"><span class="cy-ava">${A.spriteSVG(sp)}</span><b>${esc(nm)}</b></button>`).join("") + `<button type="button" class="cy-whob${!S.pet ? " on" : ""}" data-pet=""><b>Один</b></button>` : '<p class="muted">Поговори с героями и ребятами: их можно позвать гулять с собой.</p>'}</div>`, "bag");
  }
  card.addEventListener("click", (e) => {
    const g = e.target.closest("[data-go]");
    if (g && panelKind === "bag") { const d = doorOf(Number(g.dataset.go)); closePanel(); if (d) { City.walkTo(d.x, d.y + 4); toast("Идём: " + d.label); } return; }
    const p = e.target.closest("[data-pet]");
    if (p && panelKind === "bag") { S.pet = p.dataset.pet || null; City.save(); bag(); return; }
    const m = e.target.closest("[data-m]");
    if (m && panelKind === "menu") menuAct(m.dataset.m);
  });

  // карта
  function mapPanel() {
    if (panelKind === "map") { closePanel(); return; }
    openPanel(`<h2>Карта Памятьвиля</h2><p class="muted">Нажми на номер урока, и герой пойдёт к зданию.</p><div class="cy-map"><canvas width="${Wd.W * 4}" height="${Wd.H * 4}"></canvas><div class="cy-pins"></div></div>`, "map");
    const cv = card.querySelector("canvas"), g = cv.getContext("2d");
    g.drawImage(miniBase(4), 0, 0);
    const me = City.player;
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc((me.x / T) * 4, (me.y / T) * 4, 6, 0, 7); g.fill();
    g.fillStyle = "#ff3df0"; g.beginPath(); g.arc((me.x / T) * 4, (me.y / T) * 4, 4, 0, 7); g.fill();
    const pins = card.querySelector(".cy-pins");
    Wd.districts.forEach((d) => { pins.insertAdjacentHTML("beforeend", `<span class="cy-dname${d.open ? "" : " off"}" style="left:${(((d.x0 + d.x1) / 2) / Wd.W) * 100}%;top:${(((d.y0 + d.y1) / 2) / Wd.H) * 100}%">${esc(d.name)}${d.open ? "" : "<i>месяц " + d.month + "</i>"}</span>`); });
    Wd.hot.filter((h) => h.kind === "door" && h.lesson).forEach((h) => pins.insertAdjacentHTML("beforeend", `<button type="button" class="cy-pin${S.badges[h.lesson] ? " on" : ""}" data-pin="${h.lesson}" style="left:${(h.x / (Wd.W * T)) * 100}%;top:${(h.y / (Wd.H * T)) * 100}%" title="${esc(h.label)}">${h.lesson}</button>`));
    const mine = Wd.houses.find((x) => x.s.id === S.me);
    if (mine) pins.insertAdjacentHTML("beforeend", `<button type="button" class="cy-pin home" data-home="1" style="left:${(mine.door[0] / (Wd.W * T)) * 100}%;top:${(mine.door[1] / (Wd.H * T)) * 100}%" title="Твой дом">⌂</button>`);
    pins.addEventListener("click", (e) => {
      const b = e.target.closest("[data-pin],[data-home]");
      if (!b) return;
      const d = b.dataset.home ? { x: mine.door[0], y: mine.door[1], label: "Твой дом" } : doorOf(Number(b.dataset.pin));
      closePanel();
      if (d) { City.walkTo(d.x, d.y + 4); toast("Идём: " + d.label); }
    });
  }
  let miniCache = {};
  function miniBase(k) {
    if (miniCache[k]) return miniCache[k];
    const c = A.cnv(Wd.W * k, Wd.H * k), g = c.getContext("2d");
    const col = { g: "#3f8f4c", f: "#4f9f5a", p: "#d6c39b", P: "#e6dcc4", r: "#c27a3a", b: "#1d5a46", a: "#4b4f63", w: "#1f548a", B: "#9a6233", s: "#c8a46a", x: "#3a3943" };
    for (let y = 0; y < Wd.H; y++) for (let x = 0; x < Wd.W; x++) { g.fillStyle = col[Wd.ground[y * Wd.W + x]] || "#333"; g.fillRect(x * k, y * k, k, k); }
    Wd.objs.forEach((o) => { if (o.t !== "bld") return; g.fillStyle = o.locked ? "rgba(90,90,110,0.8)" : o.home ? "#c9a27a" : o.lesson ? "#f2c14e" : "#9aa0ad"; g.fillRect((o.x / T) * k, ((o.y + o.h * 0.35) / T) * k, (o.w / T) * k, ((o.h * 0.65) / T) * k); });
    return (miniCache[k] = c);
  }
  const mini = $("[data-cy=mini]"), mg = mini.getContext("2d");
  mini.addEventListener("click", () => { if (!busy()) mapPanel(); });
  setInterval(() => {
    if (document.hidden) return;
    mg.clearRect(0, 0, mini.width, mini.height);
    mg.drawImage(miniBase(2), 0, 0);
    const v = City.view(), cam = City.cam;
    mg.strokeStyle = "rgba(255,255,255,0.7)"; mg.lineWidth = 1;
    mg.strokeRect((cam.x / T) * 2 + 0.5, (cam.y / T) * 2 + 0.5, (v.VW / T) * 2, (v.VH / T) * 2);
    mg.fillStyle = "#ff3df0"; mg.fillRect((City.player.x / T) * 2 - 2, (City.player.y / T) * 2 - 3, 4, 4);
  }, 250);

  // меню
  function menu() {
    const L = { auto: "Авто (по часам)", day: "Всегда день", night: "Всегда ночь" };
    const Z = ["Обычный", "Дальше", "Ближе"];
    openPanel(`
      <h2>Меню</h2>
      <div class="cy-menu">
        <button type="button" class="btn" data-m="who">Сменить героя</button>
        <button type="button" class="btn ghost" data-m="light">Время суток: ${L[S.light] || L.auto}</button>
        <button type="button" class="btn ghost" data-m="zoom">Масштаб: ${Z[S.zoom || 0]}</button>
        <button type="button" class="btn ghost" data-m="sound">Звук: ${SND.on ? "включён" : "выключен"}</button>
        <button type="button" class="btn ghost" data-m="full">Во весь экран</button>
        <button type="button" class="btn ghost" data-m="map">Карта (M)</button>
        <button type="button" class="btn ghost" data-m="help">Как играть</button>
        <button type="button" class="btn ghost danger" data-m="reset">Начать заново</button>
      </div>`, "menu");
  }
  function menuAct(m) {
    if (m === "who") return who(false);
    if (m === "light") { S.light = { auto: "day", day: "night", night: "auto" }[S.light || "auto"]; City.save(); return menu(); }
    if (m === "zoom") { S.zoom = ((S.zoom || 0) + 1) % 3; City.save(); City.resize(); return menu(); }
    if (m === "sound") { SND.set(!SND.on); return menu(); }
    if (m === "full") { closePanel(); const el = root; (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el); return; }
    if (m === "map") { closePanel(); return mapPanel(); }
    if (m === "help") { closePanel(); S.seen.intro = 0; return intro(); }
    if (m === "reset") {
      if (!confirm("Стереть значки, биты и спутников в городе? Очки в играх уроков останутся.")) return;
      const me = S.me, guest = S.guest;
      Object.keys(S).forEach((k) => delete S[k]);
      Object.assign(S, { v: 1, me, guest, x: null, y: null, badges: {}, bits: {}, met: {}, pet: null, light: "auto", zoom: 0, arcade: 0, seen: { intro: 1 } });
      City.save(); location.reload();
    }
  }
  $("[data-cy=menu]").addEventListener("click", () => { if (!busy()) menu(); });
  $("[data-cy=bag]").addEventListener("click", () => { if (!busy()) bag(); });

  // ---------- фото ----------
  function flash() { const f = $(".cy-flash"); f.hidden = false; f.classList.remove("go"); void f.offsetWidth; f.classList.add("go"); setTimeout(() => (f.hidden = true), 500); }
  $("[data-cy=photo]").addEventListener("click", () => {
    if (busy()) return;
    const v = City.view(), sc = v.screen, k = v.dpr;
    const pad = Math.round(44 * k);
    const c = A.cnv(sc.width, sc.height + pad), g = c.getContext("2d");
    g.drawImage(sc, 0, 0);
    g.fillStyle = "#14161c"; g.fillRect(0, sc.height, c.width, pad);
    g.fillStyle = "#e0a458"; g.font = `700 ${Math.round(16 * k)}px system-ui, sans-serif`; g.textBaseline = "middle";
    const d = new Date();
    g.fillText(`Памятьвиль · ${City.me().nick} · ★ ${badgeCount()}/12 · ◆ ${bitCount()}/8 · ${d.toLocaleDateString("ru-RU")}`, Math.round(14 * k), sc.height + pad / 2);
    flash(); SND.play("pick");
    c.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b); a.download = "pamyatvil-" + d.toISOString().slice(0, 10) + ".png";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast("Фото сохранено!");
    }, "image/png");
  });

  // ---------- терминал ----------
  let hist = [], hi = 0;
  function term() {
    openPanel(`<div class="cy-term"><div class="cy-out" aria-live="polite"></div><label class="cy-in"><span class="cy-ps"></span><input type="text" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Команда"></label></div>`, "term");
    const out = card.querySelector(".cy-out"), inp = card.querySelector("input"), ps = card.querySelector(".cy-ps");
    const who = (City.me().nick || "гость").toLowerCase().replace(/\s+/g, "_");
    const prompt = () => `${who}@памятьвиль:${here()}$ `;
    ps.textContent = prompt();
    const print = (t, cls) => { const p = document.createElement("pre"); if (cls) p.className = cls; p.textContent = t; out.appendChild(p); out.scrollTop = out.scrollHeight; };
    print("Памятьвиль OS 12.0 (Драйверная улица)\nНабери help, чтобы увидеть команды.", "dim");
    inp.focus();
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const cmd = inp.value; inp.value = "";
        print(prompt() + cmd, "cmd");
        if (cmd.trim()) { hist.push(cmd); hi = hist.length; }
        run(cmd.trim(), print, out);
        ps.textContent = prompt();
        e.preventDefault();
      } else if (e.key === "ArrowUp") { if (hi > 0) { hi--; inp.value = hist[hi] || ""; } e.preventDefault(); }
      else if (e.key === "ArrowDown") { if (hi < hist.length) { hi++; inp.value = hist[hi] || ""; } e.preventDefault(); }
      else if (e.key === "Tab") { e.preventDefault(); const v = inp.value; const c = CMDS.find((x) => x.startsWith(v) && v); if (c) inp.value = c + " "; }
      else if (e.key === "Escape") { closePanel(); }
      e.stopPropagation();
    });
  }
  function here() {
    const p = City.player, tx = Math.floor(p.x / T), ty = Math.floor(p.y / T);
    const d = Wd.districts.find((x) => tx >= x.x0 && tx <= x.x1 && ty >= x.y0 && ty <= x.y1);
    return "~/" + (d ? d.name.replace(/\s+/g, "_") : "");
  }
  const CMDS = ["help", "ls", "ls -a", "cd", "cat", "pwd", "whoami", "neofetch", "top", "kill", "ping", "sudo", "matrix", "party", "rain", "fireworks", "day", "night", "auto", "fps", "date", "uptime", "echo", "catsay", "sl", "clear", "exit", "home"];
  function run(cmd, print, out) {
    const low = cmd.toLowerCase();
    const [c0, ...rest] = low.split(/\s+/);
    const arg = rest.join(" ");
    const open = Wd.districts.filter((d) => d.open), shut = Wd.districts.filter((d) => !d.open);
    if (!cmd) return;
    if (/^(rm\s+-rf\s+(\/|\*)|sudo\s+rm\s+-rf|del\s+\*\.\*|format\s+c)/.test(low)) {
      print("Удаляю Памятьвиль…", "err");
      City.fx.shake = 1.6; SND.play("boom");
      const u = City.npcs.find((n) => n.id === "udal"); if (u) { u.x = City.player.x + 30; u.y = City.player.y; }
      setTimeout(() => { print("Шутка! У Памятьвиля есть бэкап, всё на месте.\nУдалятор: «Эх! Опять бэкап!»", "ok"); }, 1400);
      return;
    }
    switch (c0) {
      case "help": case "помощь":
        print("Команды:\n  ls, ls -a      что тут лежит (с -a видно скрытые файлы)\n  cat ФАЙЛ       показать файл\n  cd РАЙОН       перейти в район (cd ~ домой)\n  pwd, whoami    где я, кто я\n  neofetch       сведения о системе\n  top            процессы города\n  kill ИМЯ       завершить процесс\n  ping ИМЯ       проверить пинг\n  date, uptime   время\n  catsay ТЕКСТ   кот скажет текст\n  matrix, party, rain, fireworks, sl   сюрпризы\n  day, night, auto   время суток\n  fps            счётчик кадров\n  clear, exit"); break;
      case "ls": case "dir":
        print(open.map((d) => d.name.replace(/\s+/g, "_") + "/").join("  ") + "\n" + shut.map((d) => d.name.replace(/\s+/g, "_") + "/ (строится)").join("  ") + (/-a/.test(arg) && !S.bits[5] ? "\n.бит  (скрытый файл)" : "") + (c0 === "dir" ? "\nКонсоль: «dir это из cmd, но я пойму»." : "")); break;
      case "cat": case "type":
        if (/\.?бит/.test(arg)) { if (S.bits[5]) print("Файл пуст: бит уже у тебя."); else { print("01100010 ← нашёлся бит!", "ok"); City.giveBit(5); } }
        else if (!arg) print("cat: укажи файл. Подсказка: ls -a");
        else print(`cat: ${arg}: нет такого файла`, "err");
        break;
      case "cd": {
        if (!arg || arg === "~" || arg === "home" || arg === "..") { const hs = Wd.houses.find((x) => x.s.id === S.me); const p = hs ? [hs.door[0], hs.door[1] + 8] : [656, 600]; tp(p[0], p[1]); print(hs ? "Перемещаюсь домой…" : "Перемещаюсь на площадь…", "ok"); break; }
        const d = Wd.districts.find((x) => x.name.toLowerCase().replace(/\s+/g, "_").startsWith(arg.replace(/\/$/, "").replace(/\s+/g, "_")) || x.id === arg);
        if (!d) { print(`cd: ${arg}: нет такого района. Набери ls`, "err"); break; }
        if (!d.open) { print(`cd: ${d.name}: доступ запрещён, район строится (месяц ${d.month})`, "err"); break; }
        const spot = { center: [656, 600], proc: [1296, 552], drv: [656, 1000] }[d.id];
        tp(spot[0], spot[1]); print("Перемещаюсь: " + d.name, "ok"); break;
      }
      case "home": tp(...(() => { const hs = Wd.houses.find((x) => x.s.id === S.me); return hs ? [hs.door[0], hs.door[1] + 8] : [656, 600]; })()); print("Дом, милый дом.", "ok"); break;
      case "pwd": print("C:\\Памятьвиль\\" + here().slice(2)); break;
      case "whoami": print(City.me().nick + (S.me ? " (" + S.me + ")" : " (гость)")); break;
      case "hostname": print("pamyatvil"); break;
      case "neofetch":
        print(`   /\\_/\\      ${City.me().nick}@памятьвиль\n  ( o.o )     ОС: Памятьвиль OS 12.0\n   > ^ <      Ядро: Кернел\n  /|   |\\     Район: ${here().slice(2).replace(/_/g, " ")}\n (_|   |_)    Значки: ${badgeCount()}/12  Биты: ${bitCount()}/8\n              Жителей: ${City.npcs.length + 1}  Время: ${new Date().toLocaleTimeString("ru-RU")}`); break;
      case "top": case "tasklist": {
        const rows = City.npcs.filter((n) => !n.hidden).slice(0, 14).map((n) => {
          const cpu = n.id === "lagoz" ? 99 : n.act === "frozen" ? 0 : n.id === "kvant" ? 42 : Math.floor(Math.random() * 9);
          return `${String(1000 + Math.floor(A.hash(n.x | 0, 1, 2) * 8999)).padEnd(6)} ${n.name.padEnd(18)} ${String(cpu).padStart(3)}%  ${n.act === "frozen" ? "не отвечает" : n.id === "zombie" ? "зомби" : "работает"}`;
        });
        print("PID    ИМЯ                 CPU  СОСТОЯНИЕ\n" + rows.join("\n")); break;
      }
      case "kill": case "taskkill": {
        const name = arg.replace(/^\/f\s+\/im\s+/, "").replace(/^-9\s+/, "");
        const n = City.npcs.find((x) => !x.hidden && (x.name.toLowerCase().startsWith(name) || x.id === name));
        if (!name) { print("kill: укажи процесс. Подсказка: top", "err"); break; }
        if (!n) { print(`kill: процесс «${name}» не найден`, "err"); break; }
        const bad = ["visyak", "zombie", "lagoz", "netf", "udal", "maska", "rutok", "nesov", "glitch"];
        if (n.kind === "student" || n.kind === "teacher") { print(`kill: «${n.name}» это ученик, а не процесс!`, "err"); break; }
        if (!bad.includes(n.id)) { print(`kill: отказано. «${n.name}» важный системный процесс.`, "err"); break; }
        n.hiddenUntil = Date.now() + 60000; SND.play("boom");
        print(`Процесс «${n.name}» завершён. Через минуту он снова запустится.`, "ok"); break;
      }
      case "ping": {
        const lag = /лаг|lag/.test(arg);
        const host = arg || "памятьвиль";
        let i = 0;
        const iv = setInterval(() => { if (!out.isConnected) { clearInterval(iv); return; } print(`Ответ от ${host}: время=${lag ? 900 + Math.floor(Math.random() * 99) : 1 + Math.floor(Math.random() * 20)} мс`); if (++i >= 4) { clearInterval(iv); print(lag ? "Лагозавр: «Л-л-лаг! Это у тебя пинг!»" : "Потерь нет. Отличный пинг!", lag ? "err" : "ok"); } }, 350);
        break;
      }
      case "sudo":
        if (/sandwich|бутерброд/.test(arg)) print("Держи бутерброд. С байтами.", "ok");
        else print("Пин: «sudo это корона на минутку». Пароль администратора спрашивать не буду: у гостей города прав root нет. И не давай свой пароль Рутокраду!"); break;
      case "matrix": City.fx.matrix = 7; print("Проснись, " + City.me().nick + "…", "ok"); setTimeout(closePanel, 500); break;
      case "party": case "дискотека": City.fx.party = 12; print("Дискотека! Все пляшут.", "ok"); party(); setTimeout(closePanel, 500); break;
      case "rain": case "дождь": City.fx.rain = 25; print("Пошёл дождь из битов.", "ok"); setTimeout(closePanel, 500); break;
      case "fireworks": case "салют": City.fireworks(6); print("Салют!", "ok"); setTimeout(closePanel, 400); break;
      case "day": case "night": case "auto": S.light = c0; City.save(); print({ day: "Теперь всегда день.", night: "Теперь всегда ночь. Смотри, как светятся окна!", auto: "Время суток как на часах." }[c0], "ok"); break;
      case "fps": City.fx.fps = !City.fx.fps; print(City.fx.fps ? "Счётчик кадров включён (внизу слева)." : "Счётчик кадров выключен.", "ok"); break;
      case "date": case "time": print(new Date().toLocaleString("ru-RU")); break;
      case "uptime": { const f = S.first || (S.first = Date.now()); City.save(); const dd = Math.floor((Date.now() - f) / 864e5); print(`Ты в Памятьвиле уже ${dd} дн. Город работает без перезагрузки с самого первого урока.`); break; }
      case "echo": print(cmd.slice(5)); break;
      case "catsay": case "cowsay": { const t = cmd.slice(c0.length).trim() || "Мяу!"; const line = "-".repeat(Math.min(40, t.length) + 2); print(` ${line}\n< ${t.slice(0, 40)} >\n ${line}\n    \\   /\\_/\\\n     \\ ( o.o )\n        > ^ <`); break; }
      case "sl": sl(print, out); break;
      case "clear": case "cls": out.innerHTML = ""; break;
      case "exit": case "quit": closePanel(); break;
      case "konami": print("↑↑↓↓←→←→BA… Хм, здесь это не работает. А в Аркаде?", "dim"); break;
      default: print(`${c0}: команда не найдена. Набери help`, "err");
    }
  }
  function tp(x, y) { setTimeout(() => { closePanel(); flash(); City.place(x, y); SND.play("door"); }, 300); }
  function party() { let i = 0; const notes = [523, 659, 784, 659, 523, 784, 1047, 784]; const iv = setInterval(() => { if (City.fx.party <= 0 || i > 80) { clearInterval(iv); return; } SND.tone(notes[i % notes.length], 0.12, "square", 0.04); if (i % 2 === 0) SND.tone(notes[i % notes.length] / 2, 0.1, "triangle", 0.05); i++; }, 160); }
  function sl(print, out) {
    const pre = document.createElement("pre"); pre.className = "cy-sl"; out.appendChild(pre);
    const train = ["      ====        ________                ___________ ", "  _D _|  |_______/        \\__I_I_____===__|_________| ", "   |(_)---  |   H\\________/ |   |        =|___ ___|   ", "   /     |  |   H  |  |     |   |         ||_| |_||   ", "  |      |  |   H  |__--------------------| [___] |   ", "  | ________|___H__/__|_____/[][]~\\_______|       |   ", "  |/ |   |-----------I_____I [][] []  D   |=======|__ ", "__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__ ", " |/-=|___|=    ||    ||    ||    |_____/~\\___/        ", "  \\_/      \\O=====O=====O=====O_/      \\_/            "];
    let x = 60;
    const iv = setInterval(() => { if (!pre.isConnected) { clearInterval(iv); return; } x -= 2; pre.textContent = train.map((l) => (x >= 0 ? " ".repeat(x) + l : l.slice(-x))).join("\n"); out.scrollTop = out.scrollHeight; if (x < -60) { clearInterval(iv); pre.remove(); } }, 50);
  }

  // ---------- мини-игра «Ловец битов» ----------
  let arc = null;
  function arcade() {
    openPanel(`<div class="cy-arc"><div class="cy-arc-top"><b>Ловец битов</b><span data-a="score">Очки: 0</span><span data-a="best">Рекорд: ${S.arcade || 0}</span></div><canvas width="240" height="300" aria-label="Игра: лови биты в регистр"></canvas><div class="cy-arc-reg" data-a="reg"></div><p class="muted cy-arc-help">Лови биты 0 и 1: восемь подряд складываются в байт. Глюков не лови! ${City.coarse ? "Води пальцем по экрану." : "Стрелки ← → или мышь."}</p><button type="button" class="btn" data-a="go">Играть</button></div>`, "arcade");
    arc = mkArcade(card.querySelector(".cy-arc"));
  }
  function mkArcade(box) {
    const cv = box.querySelector("canvas"), g = cv.getContext("2d");
    const W = 240, H = 300;
    let st = null, raf = 0, last = 0, keysA = { l: 0, r: 0 };
    function reset() { st = { x: 120, items: [], t: 0, spawn: 0, score: 0, lives: 3, reg: [], bytes: 0, over: false, flash: 0, msg: "" }; }
    function draw() {
      g.fillStyle = "#0b0f1a"; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 30; i++) { g.fillStyle = "#1a2040"; g.fillRect((i * 53) % W, ((i * 97 + (st ? st.t * 20 : 0)) % H), 1, 1); }
      if (!st) { A.text(g, "НАЖМИ ИГРАТЬ", 84, 140, "#ffe066"); return; }
      st.items.forEach((it) => {
        if (it.k === "g") { const c = A.sprite("glitch"); if (c) g.drawImage(c, Math.round(it.x - c.width / 2), Math.round(it.y - c.height / 2)); else { g.fillStyle = "#ff6b6b"; g.fillRect(it.x - 8, it.y - 8, 16, 16); } }
        else {
          const x = Math.round(it.x), y = Math.round(it.y);
          g.fillStyle = it.k === "1" ? "#a8741f" : "#2f6f9f"; g.fillRect(x - 9, y - 10, 18, 21);
          g.fillStyle = it.k === "1" ? "#ffe066" : "#6cc7ff"; g.fillRect(x - 8, y - 10, 16, 19);
          g.fillStyle = "#ffffff"; g.fillRect(x - 8, y - 10, 16, 2);
          g.save(); g.translate(x - 3, y - 5); g.scale(2, 2); A.text(g, it.k, 0, 0, it.k === "1" ? "#7a4c12" : "#14304a"); g.restore();
        }
      });
      // корзинка-регистр
      g.fillStyle = st.flash > 0 ? "#ff6b6b" : "#5cf29a"; g.fillRect(Math.round(st.x - 20), H - 22, 40, 6);
      g.fillStyle = "#2f7a50"; g.fillRect(Math.round(st.x - 20), H - 16, 40, 4);
      g.fillStyle = "#ffffff"; A.text(g, "♥".repeat ? "" : "", 4, 4, "#fff");
      for (let i = 0; i < 3; i++) { g.fillStyle = i < st.lives ? "#ff6b6b" : "#3a3f4a"; g.fillRect(6 + i * 10, 6, 7, 6); }
      if (st.msg) { const w = A.textW(st.msg); g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(120 - w / 2 - 4, 120, w + 8, 11); A.text(g, st.msg, 120 - w / 2, 123, "#ffe066"); }
      if (st.over) { g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(0, 0, W, H); A.text(g, "ИГРА ОКОНЧЕНА", 80, 130, "#ff6b6b"); A.text(g, "ОЧКИ: " + st.score, 96, 145, "#ffe066"); }
    }
    function regHTML() { const r = st.reg; return `<span class="cy-reg">${Array.from({ length: 8 }, (_, i) => `<i class="${r[i] == null ? "" : r[i] ? "one" : "zero"}">${r[i] == null ? "·" : r[i]}</i>`).join("")}</span>` + (st.last != null ? `<span class="cy-dec">${st.lastBin}₂ = ${st.last}</span>` : ""); }
    function loop(now) {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
      if (st && !st.over) {
        st.t += dt;
        const sp = 170;
        if (keysA.l) st.x -= sp * dt; if (keysA.r) st.x += sp * dt;
        st.x = Math.max(20, Math.min(W - 20, st.x));
        st.spawn -= dt;
        const lvl = 1 + st.t / 25;
        if (st.spawn <= 0) { st.spawn = Math.max(0.28, 0.8 - st.t / 90); const r = Math.random(); st.items.push({ x: 14 + Math.random() * (W - 28), y: -10, v: (60 + Math.random() * 50) * lvl, k: r < 0.18 + Math.min(0.15, st.t / 300) ? "g" : r < 0.6 ? "1" : "0" }); }
        for (let i = st.items.length - 1; i >= 0; i--) {
          const it = st.items[i]; it.y += it.v * dt;
          if (it.y > H - 26 && it.y < H - 10 && Math.abs(it.x - st.x) < 24) {
            st.items.splice(i, 1);
            if (it.k === "g") { st.lives--; st.flash = 0.4; SND.play("bad"); st.reg = []; if (st.lives <= 0) end(); }
            else {
              st.reg.push(it.k === "1" ? 1 : 0); st.score += 1; SND.play("blip", it.k === "1" ? 880 : 660);
              if (st.reg.length === 8) { const bin = st.reg.join(""); st.last = parseInt(bin, 2); st.lastBin = bin; st.bytes++; st.score += 10; st.reg = []; st.msg = "БАЙТ! +10"; setTimeout(() => { if (st) st.msg = ""; }, 900); SND.play("coin"); }
            }
            box.querySelector("[data-a=reg]").innerHTML = regHTML();
            box.querySelector("[data-a=score]").textContent = "Очки: " + st.score;
            continue;
          }
          if (it.y > H + 10) st.items.splice(i, 1);
        }
        if (st.flash > 0) st.flash -= dt;
      }
      draw();
      raf = requestAnimationFrame(loop);
    }
    function end() {
      st.over = true; SND.play("lose" in {} ? "bad" : "boom");
      if (st.score > (S.arcade || 0)) { S.arcade = st.score; City.save(); box.querySelector("[data-a=best]").textContent = "Рекорд: " + st.score; toast("Новый рекорд Аркады: " + st.score + "!", "badge"); }
      const b = box.querySelector("[data-a=go]"); b.hidden = false; b.textContent = "Ещё раз";
    }
    function startGame() { reset(); box.querySelector("[data-a=go]").hidden = true; box.querySelector("[data-a=reg]").innerHTML = regHTML(); box.querySelector("[data-a=score]").textContent = "Очки: 0"; SND.play("open"); }
    box.querySelector("[data-a=go]").addEventListener("click", startGame);
    const posFromEvent = (e) => { const r = cv.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * W; };
    cv.addEventListener("pointerdown", (e) => { if (!st || st.over) return; st.x = posFromEvent(e); try { cv.setPointerCapture(e.pointerId); } catch (err) { /* нет */ } });
    cv.addEventListener("pointermove", (e) => { if (!st || st.over) return; if (e.buttons || e.pointerType !== "mouse" || true) st.x = posFromEvent(e); });
    last = performance.now(); raf = requestAnimationFrame(loop);
    return {
      stop() { cancelAnimationFrame(raf); st = null; },
      key(e) {
        const down = e.type !== "keyup";
        if (e.code === "ArrowLeft" || e.code === "KeyA") { keysA.l = 1; setTimeout(() => (keysA.l = 0), 120); return true; }
        if (e.code === "ArrowRight" || e.code === "KeyD") { keysA.r = 1; setTimeout(() => (keysA.r = 0), 120); return true; }
        if ((e.code === "Space" || e.code === "Enter") && (!st || st.over)) { startGame(); return true; }
        return down && /^Arrow/.test(e.code);
      },
    };
  }

  function reduced() { return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }

  // ---------- старт ----------
  function boot() {
    City.start();
    loadChamp();
    if (!S.me && !S.guest) {
      // уже входил в рейтинг? тогда сразу он
      let lb = null;
      try { lb = JSON.parse(localStorage.getItem("lb-me")); } catch (e) { lb = null; }
      const st = lb && City.students().find((s) => s.id === lb.id);
      if (st) { S.me = st.id; City.save(); City.applyMe(); City.spawnStudents(); const hs = Wd.houses.find((x) => x.s.id === S.me); if (hs) City.place(hs.door[0], hs.door[1] + 8); intro(); }
      else who(true);
    } else if (!S.seen.intro) intro();
    else setTimeout(() => toast("С возвращением, " + City.me().nick + "!"), 400);
    if (Wd.winter && !S.gift) setTimeout(() => toast("В Памятьвиле Новый год! Под ёлкой на площади ждёт подарок.", "bit"), 3200);
    root.classList.add("ready");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
