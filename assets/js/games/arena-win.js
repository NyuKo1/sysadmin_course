// Движки игр урока 8 «Установка Windows 10 LTSC и драйверы». Подключаются к арене (assets/js/games/arena.js).
// Блиц (kind "rapid") берётся из arena-disk.js.
//
// kind "setup": установщик Windows по шагам. Каждое задание это цепочка экранов.
//   уровень: tasks: [{ say, goalText, short, steps: [шаг…] }]
//   шаг { t: "pick", screen: "boot" | "setup" | "oobe" | "rufus", title, text, opts: [{ t, ok, why }], many, hint }
//       один верный вариант, а при many: true надо отметить все верные и нажать «Далее».
//   шаг { t: "disk", fw: "UEFI" | "Legacy", disks: [{ id, size, table, name, parts: [...] }], check(st, target) → текст ошибки | "" }
//       экран «Где вы хотите установить Windows?»: Удалить, Форматировать, Далее, Shift + F10 (diskpart).
//       раздел: { id, label, size, free (ГБ свободно), type, fs, precious: true, what }; незанятое место: { id, unalloc: true, size }
//   шаг { t: "drivers", …как задание devmgr } — Диспетчер устройств внутри цепочки (для босса).
//
// kind "devmgr": Диспетчер устройств. Найди устройства без драйвера и поставь правильный.
//   уровень: tasks: [{ say, goalText, short, devices: [...], usb: [драйверы на флешке], sites: [сайты], goal(st) }]
//   устройство: { id, cat, name, raw (имя без драйвера), hw (ИД оборудования), state: "none" | "basic" | "ok" | "bad" | "off",
//                 net: true (сетевая карта: без неё нет интернета), wu: "ok" | "basic" | "none" (что найдёт Центр обновления),
//                 need: "site" (годится только драйвер с сайта производителя), prev: true (есть что откатить), bad: текст поломки }
//   драйвер на флешке: { id, t, for: id устройства, why: почему не подходит другим }
//   сайт: { t, for: [id устройств], trap: "текст", why }
(function () {
  const A = (window.Arena = window.Arena || { data: {}, kinds: {} });
  A.kinds = A.kinds || {};
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const gb = (n) => A.diskSize ? A.diskSize(n) : n + " ГБ";

  function Timers() {
    const ids = new Set();
    return {
      after(ms, fn) { const id = setTimeout(() => { ids.delete(id); fn(); }, ms); ids.add(id); return id; },
      clear() { ids.forEach((id) => clearTimeout(id)); ids.clear(); },
    };
  }

  // Справочник производителей по коду VEN (PCI) и VID (USB)
  const VEN = (A.venTable = {
    "8086": "Intel", "10DE": "NVIDIA", "1002": "AMD", "1022": "AMD", "10EC": "Realtek",
    "14E4": "Broadcom", "168C": "Qualcomm Atheros", "8087": "Intel", "0BDA": "Realtek", "046D": "Logitech", "1B21": "ASMedia",
  });
  const venOf = (hw) => { const m = /(?:VEN|VID)_([0-9A-F]{4})/i.exec(hw || ""); return m ? m[1].toUpperCase() : ""; };
  A.venOf = venOf;

  // Окошко с вариантами. options: [{ t, … }], cb(option)
  function ask(api, holder, title, text, options, cb) {
    if (holder.menu) holder.menu.close();
    holder.menu = api.modal(`<h3>${title}</h3>${text ? `<p>${text}</p>` : ""}<div class="choices dk-ask">${options.map((o, i) => `<button type="button" class="choice" data-i="${i}">${o.t}</button>`).join("")}</div>
      <div class="game-row"><button type="button" class="btn ghost" data-close>Отмена</button></div>`, { closable: true });
    holder.menu.el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-i]");
      if (!b) return;
      const o = options[Number(b.dataset.i)];
      holder.menu.close();
      holder.menu = null;
      cb(o);
    });
  }

  // ============================================================
  // Экран: Диспетчер устройств (используется в devmgr и в шаге drivers)
  // ============================================================
  const CAT_ORDER = ["Другие устройства", "Видеоадаптеры", "Сетевые адаптеры", "Звуковые, игровые и видеоустройства", "Системные устройства", "Bluetooth", "Контроллеры USB", "Мыши и иные указывающие устройства", "Дисковые устройства"];

  function devScreen(root, task, api, L, onSolved) {
    const T = Timers();
    const holder = { menu: null };
    let st, sel = null, stopped = false;

    function reset(again) {
      st = { devs: clone(task.devices), usb: clone(task.usb || []), log: [], adware: false };
      sel = null;
      draw(again);
    }
    const dev = (id) => st.devs.find((d) => d.id === id);
    const online = () => st.devs.some((d) => d.net && d.state === "ok") || !!task.online;
    st = null;

    function label(d) {
      if (d.state === "none") return d.raw || "Неизвестное устройство";
      if (d.state === "basic") return d.basicName || "Базовый видеоадаптер (Майкрософт)";
      return d.name;
    }
    function icon(d) {
      if (d.state === "none" || d.state === "bad") return `<span class="wn-warn" aria-label="ошибка">!</span>`;
      if (d.state === "off") return `<span class="wn-off" aria-label="отключено">↓</span>`;
      if (d.state === "basic") return `<span class="wn-basic" aria-label="базовый драйвер">~</span>`;
      return `<span class="wn-okic" aria-hidden="true"></span>`;
    }
    function catOf(d) { return d.state === "none" ? "Другие устройства" : d.cat; }

    function draw(again) {
      const groups = {};
      st.devs.forEach((d) => { (groups[catOf(d)] = groups[catOf(d)] || []).push(d); });
      const cats = CAT_ORDER.filter((c) => groups[c]).concat(Object.keys(groups).filter((c) => !CAT_ORDER.includes(c)));
      const bad = st.devs.filter((d) => d.state !== "ok").length;
      root.innerHTML = `
        <div class="wn-dmwrap">
          <div class="dk-order"><span class="mono">${esc(task.short || "Задание")}</span><p>${task.say}</p>
            ${task.goalText ? `<p class="dk-goal">🎯 ${task.goalText}</p>` : ""}${again ? `<p class="ar-again">${again}</p>` : ""}</div>
          <div class="dk-win wn-dm">
            <div class="dk-wtitle"><span>Диспетчер устройств</span><span class="muted">devmgmt.msc</span></div>
            <div class="wn-net ${online() ? "on" : ""}">${online() ? "Интернет: есть" : "Интернет: нет (сетевой карте нужен драйвер)"}${st.usb.length ? " · вставлена флешка с драйверами" : ""}</div>
            <div class="wn-tree">
              <p class="wn-pc mono">▾ DESKTOP-PAMYAT</p>
              ${cats.map((c) => `<div class="wn-cat"><p class="wn-cname">▾ ${esc(c)}</p>${groups[c].map((d) => `
                <button type="button" class="wn-dev${sel === d.id ? " sel" : ""}${d.state !== "ok" ? " " + d.state : ""}" data-dev="${d.id}">${icon(d)}<span>${esc(label(d))}</span></button>`).join("")}</div>`).join("")}
            </div>
            <p class="wn-status muted small">${bad ? `Устройств, которым нужна помощь: ${bad}` : "Все устройства работают"}</p>
          </div>
          ${task.ven ? `<details class="wn-ven"${L.easy ? " open" : ""}><summary>Справочник: коды производителей</summary><p class="mono small">${Object.keys(VEN).filter((k) => !["8087", "0BDA", "046D", "1B21"].includes(k) || task.venAll).map((k) => `VEN_${k} = ${VEN[k]}`).join(" · ")}</p></details>` : ""}
          <div class="dk-acts" data-acts></div>
        </div>`;
      drawActions();
    }
    function drawActions() {
      const box = root.querySelector("[data-acts]");
      const d = sel && dev(sel);
      if (!d) { box.innerHTML = `<p class="muted">Нажми на устройство, чтобы открыть его меню. В Windows это правая кнопка мыши.</p>`; return; }
      const acts = [["props", "Свойства: ИД оборудования"]];
      if (d.state === "off") acts.push(["enable", "Включить устройство"]);
      else {
        acts.push(["wu", "Обновить драйвер: автоматический поиск"]);
        if (st.usb.length) acts.push(["usb", "Обновить драйвер: с флешки (папка Drivers)"]);
        if (task.sites && task.sites.length) acts.push(["site", "Скачать драйвер с сайта…"]);
        if (d.prev && d.state === "bad") acts.push(["rollback", "Откатить драйвер"]);
        acts.push(["remove", "Удалить устройство"]);
      }
      const why = d.state === "none" ? "Драйвер не установлен (код 28)." : d.state === "bad" ? (d.bad || "Устройство работает с ошибками.") : d.state === "off" ? "Устройство отключено (код 22)." : d.state === "basic" ? "Работает на базовом драйвере Microsoft: без ускорения и с низким разрешением." : "Устройство работает нормально.";
      box.innerHTML = `<p class="dk-acts-h">${esc(label(d))}</p><p class="muted small">Состояние: ${why}</p>
        <div class="dk-alist">${acts.map((a) => `<button type="button" class="choice${a[0] === "remove" ? " dk-danger" : ""}" data-act-k="${a[0]}">${a[1]}</button>`).join("")}</div>`;
    }

    function fixed(d, src, text) {
      d.state = "ok";
      d.src = src;
      api.hit(src === "site" || src === "usb" ? 80 : 60, text || `${d.name}: драйвер установлен.`);
      st.log.push(src + ":" + d.id);
    }

    function act(kind) {
      const d = sel && dev(sel);
      if (!d) return;
      const what = task.short || "Драйверы";
      if (kind === "props") {
        const v = venOf(d.hw);
        api.info(`<span class="mono">${esc(d.hw)}</span>${L.easy && v && VEN[v] ? `<br>Подсказка: ${v} это ${VEN[v]}.` : ""}`, "ИД оборудования:");
        st.log.push("props:" + d.id);
        return;
      }
      if (kind === "enable") { d.state = d.prevState || "ok"; api.hit(40, "Устройство снова включено."); return after(); }
      if (kind === "rollback") {
        d.state = "ok"; d.prev = false;
        api.hit(80, d.rollbackText || "Вернули прошлую версию драйвера, всё снова работает.");
        st.log.push("rollback:" + d.id);
        return after();
      }
      if (kind === "remove") {
        if (d.state === "bad" && d.prev) { api.miss("Удаление сносит драйвер совсем, и устройство останется без него. Когда проблема началась после обновления, есть кнопка проще: «Откатить драйвер».", { what, noLife: true, title: "Можно лучше:" }); }
        d.state = "none"; d.src = null;
        if (d.net && !online()) api.info("Сетевая карта осталась без драйвера, и интернет пропал.", "Ой.");
        return after();
      }
      if (kind === "wu") {
        if (!online()) { api.info("Центру обновления нужен интернет, а у сетевой карты ещё нет драйвера. Сначала поставь драйвер сети с флешки.", "Нет подключения."); return; }
        if (d.state === "bad") { api.info("Центр обновления говорит, что «наиболее подходящий драйвер уже установлен». Он и сломал устройство. Попробуй откатить.", "Без изменений."); return; }
        const r = d.wu || "none";
        if (r === "ok" && d.need !== "site") return (fixed(d, "wu", `Центр обновления Windows нашёл драйвер: ${d.name}.`), after());
        if (r === "ok" && d.need === "site") { d.state = "basic"; d.basicName = d.name + " (старый драйвер из Центра обновления)"; api.info("Центр обновления поставил старую версию драйвера. Для игр и программ нужна свежая с сайта производителя видеокарты.", "Почти."); return after(); }
        if (r === "basic") { d.state = "basic"; api.info("Windows нашла только базовый драйвер. Работать будет, но медленно. Нужен настоящий.", "Почти."); return after(); }
        api.info("Windows не нашла драйвер для этого устройства. Ищи по ИД оборудования у производителя.", "Не найдено.");
        return;
      }
      if (kind === "usb") {
        ask(api, holder, "Драйверы на флешке", "Папка Drivers, которую подготовили заранее. Выбери подходящий.", st.usb.map((u) => ({ t: esc(u.t), u })), (o) => {
          const u = o.u;
          if (u.for === d.id) return (fixed(d, "usb", u.ok || `Установлен с флешки: ${u.t}.`), after());
          api.miss(u.why || `Этот драйвер для другого устройства. Сверь ИД оборудования: ${d.hw}.`, { what, title: "Не подходит:" });
        });
        return;
      }
      if (kind === "site") {
        if (!online()) { api.info("Без интернета сайты не открываются. Сначала драйвер сетевой карты, его заранее кладут на флешку.", "Нет подключения."); return; }
        ask(api, holder, "Откуда скачать драйвер?", "Открой браузер. Какой сайт выбрать?", shuffle(task.sites).map((s) => ({ t: s.t, s })), (o) => {
          const s = o.s;
          if (s.trap) {
            st.adware = true;
            api.miss(s.trap, { what, title: "Ловушка:" });
            return;
          }
          if ((s.for || []).includes(d.id)) return (fixed(d, "site", s.ok || `Скачан с сайта производителя и установлен: ${d.name}.`), after());
          api.miss(s.why || `На этом сайте нет драйвера для этого устройства. Сверь код VEN в ИД оборудования: ${d.hw}.`, { what, title: "Не тот сайт:" });
        });
      }
    }

    function solved() {
      if (task.goal) return task.goal(st, dev);
      return st.devs.every((d) => d.state === "ok" && (d.need !== "site" || d.src === "site"));
    }
    function after() {
      draw();
      if (stopped || !solved()) return;
      stopped = true;
      root.querySelectorAll("button").forEach((b) => (b.disabled = true));
      api.hit(task.pts || 150, task.ok || "Все устройства работают!");
      T.after(1500, () => { if (api.alive) onSolved(); });
    }

    root.addEventListener("click", (e) => {
      if (stopped) return;
      const a = e.target.closest("[data-act-k]");
      if (a) { act(a.dataset.actK); return; }
      const v = e.target.closest("[data-dev]");
      if (v) { sel = v.dataset.dev; api.sound.play("pick"); draw(); }
    });
    reset();
    return { destroy() { stopped = true; T.clear(); if (holder.menu) holder.menu.close(); } };
  }

  // ============================================================
  // Экран: «Где вы хотите установить Windows?»
  // ============================================================
  function diskScreen(root, step, api, L, onSolved, fail) {
    const T = Timers();
    const holder = { menu: null };
    let st, sel = null, stopped = false, uid = 0;
    const nid = () => "u" + (++uid);

    function reset(again) {
      st = { disks: clone(step.disks), lost: [] };
      st.disks.forEach((d) => { if (!d.parts.length) d.parts.push({ id: nid(), unalloc: true, size: d.size }); });
      sel = null;
      draw(again);
    }
    function merge(d) {
      const out = [];
      d.parts.forEach((p) => { const l = out[out.length - 1]; if (p.unalloc && l && l.unalloc) l.size += p.size; else out.push(p); });
      d.parts = out;
    }
    const find = (pid) => { for (const d of st.disks) { const p = d.parts.find((x) => x.id === pid); if (p) return { d, p }; } return null; };
    function rowName(d, p) {
      if (p.unalloc) return `Незанятое пространство на диске ${d.id}`;
      const n = d.parts.filter((x) => !x.unalloc).indexOf(p) + 1;
      return `Диск ${d.id} Раздел ${n}${p.label ? ": " + esc(p.label) : ""}`;
    }
    function draw(again) {
      root.innerHTML = `
        <div class="wn-screen wn-setup">
          <div class="wn-bar"><span>Установка Windows</span></div>
          <div class="wn-body">
            <h4>Где вы хотите установить Windows?</h4>
            ${again ? `<p class="ar-again">${again}</p>` : ""}
            <div class="wn-plist" role="listbox">
              <div class="wn-prow wn-phead"><span>Имя</span><span>Размер</span><span>Тип</span></div>
              ${st.disks.map((d) => d.parts.map((p) => `
                <button type="button" class="wn-prow${sel === p.id ? " sel" : ""}${p.unalloc ? " un" : ""}" data-p="${p.id}">
                  <span class="wn-pname"><i class="wn-hdd" aria-hidden="true"></i>${rowName(d, p)}</span>
                  <span class="mono">${gb(p.size)}${p.unalloc ? "" : ` <i>своб. ${gb(p.free == null ? p.size : p.free)}</i>`}</span>
                  <span>${p.unalloc ? "" : esc(p.type || "Основной")}</span>
                </button>`).join("")).join("")}
            </div>
            <p class="wn-dnames muted small">${st.disks.map((d) => `Диск ${d.id}: ${esc(d.name || "")} · ${d.table ? d.table : "пустой"}`).join("<br>")}</p>
            <div class="wn-tools">
              <button type="button" class="linkbtn" data-k="delete" ${sel && !find(sel).p.unalloc ? "" : "disabled"}>✕ Удалить</button>
              <button type="button" class="linkbtn" data-k="format" ${sel && !find(sel).p.unalloc ? "" : "disabled"}>▤ Форматировать</button>
              <button type="button" class="linkbtn" data-k="info" ${sel && !find(sel).p.unalloc ? "" : "disabled"}>ⓘ Что на разделе</button>
              <button type="button" class="linkbtn" data-k="cmd">⌨ Shift + F10</button>
            </div>
            <div class="wn-foot"><button type="button" class="btn" data-k="next" ${sel ? "" : "disabled"}>Далее</button></div>
          </div>
        </div>`;
    }
    function lose(p, how) {
      if (!p.precious) return false;
      stopped = true;
      api.miss(`${how} На разделе были ${p.what || "важные файлы"}, и копии нет.`, { what: step.short || "Разделы", title: "Данные потеряны:" });
      T.after(2300, () => { if (api.alive) { stopped = false; reset("Глюк отмотал время назад. Попробуй ещё раз, теперь не трогая чужие файлы."); } });
      return true;
    }
    function act(k) {
      if (k === "cmd") {
        const opts = [];
        st.disks.forEach((d) => {
          opts.push({ t: `Диск ${d.id} (${gb(d.size)}): clean и convert gpt`, d, to: "GPT" });
          opts.push({ t: `Диск ${d.id} (${gb(d.size)}): clean и convert mbr`, d, to: "MBR" });
        });
        ask(api, holder, "Командная строка: diskpart", `<span class="mono">list disk</span> показывает диски по номерам. <b>clean</b> стирает таблицу разделов выбранного диска целиком, без вопросов.`, opts, (o) => {
          const pre = o.d.parts.find((p) => p.precious);
          if (pre && lose(pre, `clean стёр всю таблицу разделов диска ${o.d.id}.`)) return;
          o.d.table = o.to;
          o.d.parts = [{ id: nid(), unalloc: true, size: o.d.size }];
          sel = null;
          api.sound.play("pick");
          draw();
        });
        return;
      }
      const f = sel && find(sel);
      if (!f) return;
      const { d, p } = f;
      if (k === "info") { api.info(p.what || (p.type && p.type !== "Основной" ? "Служебный раздел старой системы." : "Тут файлы старой Windows."), rowName(d, p) + ":"); return; }
      if (k === "delete") {
        if (lose(p, "Раздел удалён.")) return;
        const i = d.parts.indexOf(p);
        d.parts[i] = { id: nid(), unalloc: true, size: p.size };
        merge(d);
        sel = d.parts[Math.min(i, d.parts.length - 1)].id;
        api.sound.play("pick");
        draw();
        return;
      }
      if (k === "format") {
        if (lose(p, "Форматирование стёрло раздел.")) return;
        p.free = p.size;
        p.formatted = true;
        api.info("Раздел отформатирован и пуст. Но удобнее удалить старые разделы и поставить Windows в незанятое место: установщик сам создаст все служебные разделы.", "Готово.");
        draw();
        return;
      }
      if (k === "next") {
        if (!p.unalloc) {
          const e = step.check && step.check(st, { d, p });
          api.miss(e || (p.type && p.type !== "Основной"
            ? "Это служебный раздел, Windows туда не ставят. Выбери незанятое пространство."
            : "При чистой установке на старый раздел старая Windows уедет в папку Windows.old и займёт десятки гигабайт, а служебные разделы останутся старые. Удали разделы старой системы и выбери незанятое место."),
          { what: step.short || "Разделы", title: "Не туда:" });
          return;
        }
        const used = d.parts.some((x) => !x.unalloc);
        if (step.fw !== "Legacy" && d.table === "MBR" && used) {
          api.info("«Установка Windows на данный диск невозможна. На выбранном диске находится таблица MBR-разделов. В системах EFI Windows можно установить только на GPT-диск». Компьютер загрузился в режиме UEFI. Чтобы сделать GPT, на диске не должно остаться разделов.", "Ошибка установщика:");
          return;
        }
        if (step.fw === "Legacy" && d.table === "GPT" && used) {
          api.info("«Установка Windows на данный диск невозможна. Выбранный диск имеет стиль разделов GPT». Старый BIOS грузится только с MBR.", "Ошибка установщика:");
          return;
        }
        if (p.size < 20) { api.miss("Мало места: Windows 10 нужно минимум 20 ГБ, а для жизни 100 ГБ и больше.", { what: step.short || "Разделы", noLife: true, title: "Мало места:" }); return; }
        const e = step.check && step.check(st, { d, p });
        if (e) { api.miss(e, { what: step.short || "Разделы", title: "Не туда:" }); return; }
        if (!used) d.table = step.fw === "Legacy" ? "MBR" : "GPT";
        stopped = true;
        root.querySelectorAll("button").forEach((b) => (b.disabled = true));
        api.hit(step.pts || 120, step.ok || `Windows ставится на диск ${d.id}. Установщик сам создаёт ${step.fw === "Legacy" ? "«Зарезервировано системой» и C:" : "EFI, MSR, C: и раздел восстановления"} в таблице ${d.table}.`);
        T.after(1400, () => { if (api.alive) onSolved(); });
      }
    }
    root.addEventListener("click", (e) => {
      if (stopped) return;
      const b = e.target.closest("[data-k]");
      if (b && !b.disabled) { act(b.dataset.k); return; }
      const r = e.target.closest("[data-p]");
      if (r) { sel = r.dataset.p; api.sound.play("pick"); draw(); }
    });
    reset();
    return { destroy() { stopped = true; T.clear(); if (holder.menu) holder.menu.close(); } };
  }

  // ============================================================
  // Экран: выбор варианта (загрузочное меню, установщик, OOBE, Rufus)
  // ============================================================
  const BAR = { boot: "Boot Menu", setup: "Установка Windows", oobe: "Настройка Windows", rufus: "Rufus 4" };
  function pickScreen(root, step, api, L, onSolved, task) {
    const T = Timers();
    let stopped = false, chosen = new Set();
    const opts = step.keep ? step.opts : shuffle(step.opts);
    function draw() {
      const sc = step.screen || "setup";
      root.innerHTML = `
        <div class="wn-screen wn-${sc}">
          <div class="wn-bar"><span>${esc(step.bar || BAR[sc] || "")}</span></div>
          <div class="wn-body">
            <h4>${step.title}</h4>
            ${step.text ? `<p class="wn-text">${step.text}</p>` : ""}
            ${L.easy && step.hint ? `<p class="wn-hint">Подсказка: ${step.hint}</p>` : ""}
            <div class="choices wn-opts">${opts.map((o, i) => `<button type="button" class="choice${chosen.has(i) ? " sel" : ""}" data-i="${i}">${step.many ? `<span class="wn-box">${chosen.has(i) ? "✓" : ""}</span>` : ""}${o.t}</button>`).join("")}</div>
            ${step.many ? `<div class="wn-foot"><button type="button" class="btn" data-next>Далее</button></div>` : ""}
          </div>
        </div>`;
    }
    function win(text) {
      stopped = true;
      root.querySelectorAll("button").forEach((b) => (b.disabled = true));
      api.hit(step.pts || 50, text);
      T.after(step.fast ? 700 : 1100, () => { if (api.alive) onSolved(); });
    }
    root.addEventListener("click", (e) => {
      if (stopped) return;
      if (e.target.closest("[data-next]")) {
        const wrong = opts.filter((o, i) => chosen.has(i) && !o.ok);
        const missed = opts.filter((o, i) => !chosen.has(i) && o.ok);
        if (wrong.length) { api.miss(wrong[0].why || "Этот вариант лишний.", { what: task.short || step.title }); return; }
        if (missed.length) { api.miss(missed[0].why || "Отмечено не всё нужное.", { what: task.short || step.title, title: "Не хватает:" }); return; }
        win(step.ok || "Верно!");
        return;
      }
      const b = e.target.closest("[data-i]");
      if (!b) return;
      const i = Number(b.dataset.i);
      const o = opts[i];
      if (step.many) { if (chosen.has(i)) chosen.delete(i); else chosen.add(i); api.sound.play("pick"); draw(); return; }
      if (o.ok) { b.classList.add("right"); win(o.why || step.ok || "Верно!"); }
      else { b.classList.add("wrong"); b.disabled = true; api.miss(o.why || "Не то.", { what: task.short || step.title }); }
    });
    draw();
    return { destroy() { stopped = true; T.clear(); } };
  }

  // ============================================================
  // kind "setup": цепочка экранов
  // ============================================================
  A.kinds.setup = {
    mount(root, L, api) {
      let k = 0, s = 0, cur = null, stopped = false;
      function header(task) {
        const steps = task.steps;
        return `<div class="dk-order"><span class="mono">Задание ${k + 1} из ${L.tasks.length}</span><p>${task.say}</p>
          ${task.goalText ? `<p class="dk-goal">🎯 ${task.goalText}</p>` : ""}
          <div class="wn-steps" aria-label="Шаги">${steps.map((x, i) => `<span class="${i < s ? "done" : i === s ? "now" : ""}" title="${esc(x.name || "")}">${esc(x.name || i + 1)}</span>`).join("")}</div></div>`;
      }
      function show() {
        if (cur) { cur.destroy(); cur = null; }
        const task = L.tasks[k];
        if (s >= task.steps.length) {
          api.hit(task.pts || 150, task.ok || "Задание выполнено!");
          k++; s = 0;
          if (k >= L.tasks.length) { stopped = true; api.done([]); return; }
          setTimeout(() => { if (api.alive) show(); }, 900);
          return;
        }
        const step = task.steps[s];
        root.innerHTML = `<div class="wn-run">${step.t === "drivers" ? "" : header(task)}<div data-scr></div></div>`;
        const host = root.querySelector("[data-scr]");
        const next = () => { s++; show(); };
        if (step.t === "disk") cur = diskScreen(host, Object.assign({ short: task.short }, step), api, L, next);
        else if (step.t === "drivers") cur = devScreen(host, Object.assign({ short: task.short, say: task.say }, step), api, L, next);
        else cur = pickScreen(host, step, api, L, next, task);
      }
      show();
      return { destroy() { stopped = true; if (cur) cur.destroy(); } };
    },
  };

  // ============================================================
  // kind "devmgr": только Диспетчер устройств
  // ============================================================
  A.kinds.devmgr = {
    mount(root, L, api) {
      let k = 0, cur = null;
      function show() {
        if (cur) { cur.destroy(); cur = null; }
        if (k >= L.tasks.length) { api.done([]); return; }
        const t = Object.assign({ short: `Компьютер ${k + 1} из ${L.tasks.length}`, ven: L.ven }, L.tasks[k]);
        root.innerHTML = `<div data-scr></div>`;
        cur = devScreen(root.querySelector("[data-scr]"), t, api, L, () => { k++; show(); });
      }
      show();
      return { destroy() { if (cur) cur.destroy(); } };
    },
  };
})();
