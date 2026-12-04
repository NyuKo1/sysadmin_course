// Движки игр урока 9 «Что такое ОС». Подключаются к арене (assets/js/games/arena.js).
//
// kind "lanes": сортировщик. Карточка падает сверху, успей отправить её в нужную корзину
//   (кнопкой, клавишами 1–5 или смахнув карточку к корзине).
//   уровень: lanes: [{ id, label, sub, color }], cards: [{ t, lane, why }], count, fall (секунд падения),
//            gold: доля золотых карточек (очки ×2)
//
// kind "sched": планировщик. Процессы ждут в очереди, ты выдаёшь им ядра процессора.
//   уровень: cores, quantum (секунд на квант), procs: [{ id, name, icon, type, work, limit, at }]
//     type "ui":  интерактивный (музыка, игра): работы нет, но голодает за limit секунд → «заикание»
//     type "bg":  фоновый: work секунд процессора, потом готов
//     type "io":  ждёт диск: после кванта блокируется на block секунд, тратить на него ядро в это время нельзя
//     type "hog": Висяк: появляется в момент at, сам занимает ядро и не отдаёт; сними задачу нажатием на ядро
//   Уровень пройден, когда все bg и io закончили работу. Время уровня лучше делать жёстким (limit: true).
//
// kind "taskmgr": Диспетчер задач. Живые цифры, сортировка по столбцам, «Снять задачу», «Автозагрузка».
//   уровень: tasks: [{ say, procs: [...], startup: [...], fix: { end: "имя" } | { startup: ["имя"...] } | { wait: true }, done }]
//     процесс: { name, icon, cpu, mem, disk, net, sys: true (системный), note }
//     автозагрузка: { name, impact: "Высокое"|"Среднее"|"Низкое", need: true (нужен) , note }
//
// kind "osboss": битва с боссом. Каждый уровень это фаза: level.sub = "lanes" | "sched" | "taskmgr"
//   и поля этого движка. Сверху босс со шкалой здоровья: верные ходы бьют его, ошибки его смешат.
//   cfg.boss = { name, sprite, hurt, laugh, color }
(function () {
  const A = (window.Arena = window.Arena || { data: {}, kinds: {} });
  A.kinds = A.kinds || {};
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const fmt1 = (n) => String(Math.round(n * 10) / 10).replace(".", ",");

  function Timers() {
    const ids = new Set(), raf = new Set();
    return {
      after(ms, fn) { const id = setTimeout(() => { ids.delete(id); fn(); }, ms); ids.add(id); return id; },
      every(ms, fn) { const id = setInterval(fn, ms); ids.add(id); return id; },
      frame(fn) { const id = requestAnimationFrame((t) => { raf.delete(id); fn(t); }); raf.add(id); },
      clear() { ids.forEach((id) => { clearTimeout(id); clearInterval(id); }); raf.forEach(cancelAnimationFrame); ids.clear(); raf.clear(); },
    };
  }

  // ---------- спрайт героя (HD, 32 px) в SVG ----------
  function sprite(name, cls) {
    const S = window.HD_SPRITES && window.HD_SPRITES[name];
    if (!S) return "";
    const pal = Object.assign({}, (window.Pixel && window.Pixel.PALETTE) || {}, { k: "#14161c", W: "#ffffff" }, S.palette || {});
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
    return `<svg class="${cls || ""}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
  }
  A.sprite = sprite;

  // ---------- эффекты: всплывающие очки и искры из точки ----------
  function burst(host, el, color, n) {
    if (reduced() || !host || !el) return;
    const hb = host.getBoundingClientRect(), b = el.getBoundingClientRect();
    const x = b.left - hb.left + b.width / 2, y = b.top - hb.top + b.height / 2;
    for (let i = 0; i < (n || 12); i++) {
      const p = document.createElement("i");
      p.className = "os-spark";
      const a = Math.random() * Math.PI * 2, d = 24 + Math.random() * 46;
      p.style.left = x + "px"; p.style.top = y + "px";
      p.style.background = color || "#ffe066";
      p.style.setProperty("--dx", (Math.cos(a) * d).toFixed(0) + "px");
      p.style.setProperty("--dy", (Math.sin(a) * d).toFixed(0) + "px");
      host.appendChild(p);
      setTimeout(() => p.remove(), 700);
    }
  }
  function floatText(host, el, text, bad) {
    if (reduced() || !host || !el) return;
    const hb = host.getBoundingClientRect(), b = el.getBoundingClientRect();
    const p = document.createElement("span");
    p.className = "os-float" + (bad ? " bad" : "");
    p.textContent = text;
    p.style.left = b.left - hb.left + b.width / 2 + "px";
    p.style.top = b.top - hb.top + "px";
    host.appendChild(p);
    setTimeout(() => p.remove(), 900);
  }
  A.fx = { burst, floatText };

  // ============================================================
  // kind "lanes": сортировщик с падающими карточками
  // ============================================================
  A.kinds.lanes = {
    mount(root, L, api) {
      const T = Timers();
      const deck = shuffle(L.cards).slice(0, L.count || L.cards.length);
      const fall = (L.fall || 7) * 1000 * (L.easy ? 1.5 : 1);
      let i = 0, right = 0, cur = null, y0 = 0, locked = false, dead = false;

      root.innerHTML = `
        <div class="os-lanes">
          <div class="os-ln-top mono"><span data-n></span><span data-acc></span></div>
          <div class="os-shaft" data-shaft>
            <div class="os-ln-grid">${L.lanes.map((l) => `<i style="--c:${l.color}"></i>`).join("")}</div>
            <div class="os-danger">граница</div>
          </div>
          <div class="os-bins" style="--n:${L.lanes.length}">
            ${L.lanes.map((l, k) => `<button type="button" class="os-bin" data-lane="${l.id}" style="--c:${l.color}"><kbd>${k + 1}</kbd><b>${l.label}</b>${l.sub ? `<small>${l.sub}</small>` : ""}</button>`).join("")}
          </div>
        </div>`;
      const shaft = root.querySelector("[data-shaft]");
      const box = root.querySelector(".os-lanes");

      function hud() {
        root.querySelector("[data-n]").textContent = `Карточка ${Math.min(i + 1, deck.length)} из ${deck.length}`;
        root.querySelector("[data-acc]").textContent = `верно: ${right}`;
      }
      function spawn() {
        if (dead) return;
        if (i >= deck.length) {
          const acc = right / deck.length;
          api.done([{ label: `Точность ${Math.round(acc * 100)}%`, pts: Math.round(acc * 200 * (api.index + 1)) }]);
          return;
        }
        hud();
        const c = deck[i];
        const gold = Math.random() < (L.gold || 0);
        const el = document.createElement("div");
        el.className = "os-card" + (gold ? " gold" : "");
        el.innerHTML = `${gold ? '<span class="os-gold">×2</span>' : ""}<span>${c.t}</span>`;
        el.style.transform = "translate(-50%, 0)";
        shaft.appendChild(el);
        cur = { c, el, gold, t0: performance.now() };
        locked = false;
        T.frame(step);
      }
      function step(t) {
        if (!cur || locked || dead) return;
        const H = shaft.clientHeight - cur.el.offsetHeight - 6;
        const k = Math.min(1, (t - cur.t0) / fall);
        cur.el.style.transform = `translate(-50%, ${(k * H).toFixed(1)}px)`;
        cur.el.classList.toggle("late", k > 0.75);
        if (k >= 1) {
          locked = true;
          const lane = L.lanes.find((l) => l.id === cur.c.lane);
          cur.el.classList.add("crash");
          api.miss(`Не успел. «${strip(cur.c.t)}» это <b>${lane.label}</b>. ${cur.c.why || ""}`, { what: strip(cur.c.t) });
          next(1600);
          return;
        }
        T.frame(step);
      }
      function strip(h) { return String(h).replace(/<[^>]+>/g, ""); }
      function send(laneId) {
        if (!cur || locked || dead) return;
        locked = true;
        const { c, el } = cur;
        const bin = root.querySelector(`.os-bin[data-lane="${laneId}"]`);
        const ok = c.lane === laneId;
        const lane = L.lanes.find((l) => l.id === c.lane);
        // карточка летит в корзину
        const sb = shaft.getBoundingClientRect(), bb = bin.getBoundingClientRect(), cb = el.getBoundingClientRect();
        const dx = bb.left + bb.width / 2 - (cb.left + cb.width / 2);
        const dy = bb.top - cb.top;
        el.style.transition = "transform .28s cubic-bezier(.5,-0.3,.8,.6), opacity .28s";
        el.style.transform = `translate(calc(-50% + ${dx}px), ${(cb.top - sb.top + dy).toFixed(0)}px) scale(.35)`;
        el.style.opacity = ".2";
        bin.classList.remove("ok", "bad"); void bin.offsetWidth; bin.classList.add(ok ? "ok" : "bad");
        if (ok) {
          right++;
          const speed = Math.max(0, 1 - (performance.now() - cur.t0) / fall);
          const g = api.hit(Math.round((10 + 20 * speed) * (cur.gold ? 2 : 1)), c.why ? `${c.why}` : "");
          burst(box, bin, lane.color, cur.gold ? 22 : 12);
          floatText(box, bin, "+" + g);
          next(c.why ? 700 : 350);
        } else {
          api.miss(`«${strip(c.t)}» это <b>${lane.label}</b>. ${c.why || ""}`, { what: strip(c.t) });
          floatText(box, bin, "✕", true);
          next(1700);
        }
      }
      function next(ms) {
        T.after(ms, () => { if (cur) cur.el.remove(); cur = null; i++; spawn(); });
      }
      root.addEventListener("click", (e) => { const b = e.target.closest(".os-bin"); if (b) send(b.dataset.lane); });
      // смахнуть карточку влево-вправо к корзине
      let sx = null;
      shaft.addEventListener("pointerdown", (e) => { if (cur && e.target.closest(".os-card")) sx = e.clientX; });
      shaft.addEventListener("pointerup", (e) => {
        if (sx == null || !cur) return;
        const bins = [...root.querySelectorAll(".os-bin")];
        const x = e.clientX;
        sx = null;
        let best = null, bd = 1e9;
        bins.forEach((b) => { const r = b.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - x); if (d < bd) { bd = d; best = b; } });
        if (best && Math.abs(x - (shaft.getBoundingClientRect().left + shaft.clientWidth / 2)) > 30) send(best.dataset.lane);
      });
      const key = (e) => {
        const n = Number(e.key);
        if (n >= 1 && n <= L.lanes.length && root.isConnected) { e.preventDefault(); send(L.lanes[n - 1].id); }
      };
      document.addEventListener("keydown", key);
      T.after(400, spawn);
      return { destroy() { dead = true; T.clear(); document.removeEventListener("keydown", key); } };
    },
  };

  // ============================================================
  // kind "sched": планировщик процессов
  // ============================================================
  A.kinds.sched = {
    mount(root, L, api) {
      const T = Timers();
      const Q = L.quantum || 1.2;
      const ez = L.easy ? 1.5 : 1;
      const procs = L.procs.map((p, k) => Object.assign({ k, wait: 0, left: p.work || 0, blocked: 0, done: false, on: -1, here: !(p.at > 0) }, clone(p)));
      const cores = Array.from({ length: L.cores || 1 }, () => ({ p: null, left: 0 }));
      let t = 0, dead = false, stutters = 0, finished = false;

      root.innerHTML = `
        <div class="os-sched">
          <div class="os-cores" style="--n:${cores.length}">
            ${cores.map((c, i) => `<button type="button" class="os-core" data-core="${i}"><span class="os-core-n mono">Ядро ${i + 1}</span><div class="os-core-in" data-in></div><i class="os-q" data-q></i></button>`).join("")}
          </div>
          <p class="os-hint muted">Нажми на процесс в очереди, и он получит свободное ядро на ${fmt1(Q)} с. Интерактивным хватает коротких кусочков, фоновым нужно много времени.</p>
          <div class="os-queue" data-queue></div>
          <div class="os-legend mono"><span><i class="ui"></i>интерактивный: голодает</span><span><i class="bg"></i>фоновый: работа</span><span><i class="io"></i>ждёт диск</span></div>
        </div>`;
      const qEl = root.querySelector("[data-queue]");
      const box = root.querySelector(".os-sched");

      function card(p) {
        let bar = "", tag = "";
        if (p.type === "ui") { const h = Math.min(1, p.wait / (p.limit * ez)); bar = `<i class="os-bar hunger${h > 0.7 ? " hot" : ""}" style="--v:${h}"></i>`; tag = h > 0.7 ? "голодает!" : "интерактивный"; }
        else if (p.type === "hog") { tag = "не отвечает"; }
        else { bar = `<i class="os-bar work" style="--v:${1 - p.left / p.work}"></i>`; tag = p.blocked > 0 ? `ждёт диск ${fmt1(p.blocked)} с` : `осталось ${fmt1(p.left)} с`; }
        return `<span class="os-pi">${p.icon || "⚙"}</span><span class="os-pn">${esc(p.name)}</span><span class="os-pt">${tag}</span>${bar}`;
      }
      function render() {
        // очередь: те, кто здесь, не на ядре и не закончил
        const list = procs.filter((p) => p.here && !p.done && p.on < 0 && p.type !== "hog");
        const have = new Set(list.map((p) => String(p.k)));
        qEl.querySelectorAll(".os-proc").forEach((el) => { if (!have.has(el.dataset.k)) el.remove(); });
        list.forEach((p) => {
          let el = qEl.querySelector(`.os-proc[data-k="${p.k}"]`);
          if (!el) { el = document.createElement("button"); el.type = "button"; el.className = "os-proc t-" + p.type; el.dataset.k = p.k; qEl.appendChild(el); }
          el.classList.toggle("blocked", p.blocked > 0);
          el.classList.toggle("hungry", p.type === "ui" && p.wait / (p.limit * ez) > 0.7);
          el.innerHTML = card(p);
        });
        if (!list.length && !qEl.querySelector(".os-empty")) qEl.insertAdjacentHTML("beforeend", `<p class="os-empty muted">Очередь пуста</p>`);
        else if (list.length) qEl.querySelector(".os-empty")?.remove();
        cores.forEach((c, i) => {
          const el = root.querySelector(`[data-core="${i}"]`);
          el.classList.toggle("busy", !!c.p);
          el.classList.toggle("hog", !!(c.p && c.p.type === "hog"));
          el.querySelector("[data-in]").innerHTML = c.p ? (c.p.type === "hog" ? `${sprite("visyak", "os-hogspr")}<b>${esc(c.p.name)}</b><small>нажми: снять задачу</small>` : `<span class="os-pi big">${c.p.icon || "⚙"}</span><b>${esc(c.p.name)}</b>`) : `<small class="muted">свободно</small>`;
          const q = c.p && c.p.type !== "hog" ? c.left / c.full : 0;
          el.querySelector("[data-q]").style.setProperty("--v", q.toFixed(3));
        });
      }
      function assign(p) {
        if (p.blocked > 0) {
          api.miss(`«${p.name}» сейчас ждёт диск. Процессор ему не нужен, пока данные не придут: планировщик таких пропускает.`, { noLife: true, title: "Зря:" });
          return;
        }
        const i = cores.findIndex((c) => !c.p);
        if (i < 0) { api.info("Все ядра заняты. Подожди конца кванта: полоска внизу ядра покажет, сколько осталось.", "Нет свободных ядер."); return; }
        const c = cores[i];
        c.p = p; p.on = i;
        c.full = c.left = p.type === "ui" ? Math.min(Q, 0.5) : Q;
        const el = root.querySelector(`[data-core="${i}"]`);
        if (p.type === "ui") {
          const h = p.wait / (p.limit * ez);
          const g = api.hit(h > 0.6 ? 12 : 6);
          floatText(box, el, "+" + g);
        } else api.hit(4);
        render();
        burst(box, el, p.type === "ui" ? "#ff8fd8" : p.type === "io" ? "#6cc7ff" : "#5cf29a", 8);
      }
      function kill(i) {
        const c = cores[i];
        if (!c.p) return;
        if (c.p.type !== "hog") { api.info(`«${c.p.name}» честно работает свой квант и сам уйдёт в очередь. Снимать с ядра не нужно.`); return; }
        const el = root.querySelector(`[data-core="${i}"]`);
        c.p.done = true; c.p.on = -1; c.p = null;
        el.classList.add("zap"); T.after(500, () => el.classList.remove("zap"));
        burst(box, el, "#9fe0ff", 24);
        const g = api.hit(40, "Висяк снят с ядра. Зависшая программа держала процессор и ничего не делала: «Снять задачу» в Диспетчере задач.");
        floatText(box, el, "+" + g);
        render();
      }
      function tick() {
        if (dead || finished) return;
        const dt = 0.1;
        t += dt;
        // появление процессов
        procs.forEach((p) => {
          if (!p.here && t >= p.at) {
            p.here = true;
            if (p.type === "hog") {
              let i = cores.findIndex((c) => !c.p);
              if (i < 0) { i = cores.findIndex((c) => c.p && c.p.type !== "hog"); if (i >= 0) { cores[i].p.on = -1; cores[i].p = null; } }
              if (i >= 0) { cores[i].p = p; p.on = i; api.info("Висяк захватил ядро и не отдаёт его! Нажми на ядро, чтобы снять задачу.", "Тревога:"); }
            }
          }
        });
        cores.forEach((c, i) => {
          if (!c.p || c.p.type === "hog") return;
          const p = c.p;
          c.left -= dt;
          if (p.type !== "ui") p.left = Math.max(0, p.left - dt);
          if (p.type === "ui") p.wait = 0;
          if (c.left <= 0 || (p.type !== "ui" && p.left <= 0)) {
            c.p = null; p.on = -1;
            if (p.type !== "ui" && p.left <= 0) {
              p.done = true;
              const el = root.querySelector(`[data-core="${i}"]`);
              burst(box, el, "#ffe066", 18);
              const g = api.hit(30, `«${p.name}» закончил работу.`);
              floatText(box, el, "+" + g);
            } else if (p.type === "io") p.blocked = (p.block || 2) ;
          }
        });
        procs.forEach((p) => {
          if (!p.here || p.done) return;
          if (p.blocked > 0) p.blocked = Math.max(0, p.blocked - dt);
          if (p.type === "ui" && p.on < 0) {
            p.wait += dt;
            if (p.wait >= p.limit * ez) {
              stutters++;
              p.wait = -1.5;
              api.miss(`«${p.name}» заикается: ей не давали процессор ${fmt1(p.limit * ez)} с. Интерактивным процессам нужны частые короткие кванты, иначе человек видит рывки.`, { what: p.name });
            }
          }
        });
        const workDone = procs.filter((p) => p.type === "bg" || p.type === "io").every((p) => p.done);
        // работа закончена, а Висяки ещё не пришли: следующий врывается сразу
        if (workDone) { const h = procs.find((p) => p.type === "hog" && !p.here); if (h && !cores.some((c) => c.p && c.p.type === "hog")) h.at = Math.min(h.at, t + 0.5); }
        if (workDone && procs.filter((p) => p.type === "hog").every((p) => p.done)) {
          finished = true;
          render();
          T.after(400, () => api.done([{ label: stutters ? `Рывков: ${stutters}` : "Ни одного рывка", pts: stutters ? 0 : 150 * (api.index + 1) }]));
          return;
        }
        render();
      }
      root.addEventListener("click", (e) => {
        const pe = e.target.closest(".os-proc");
        if (pe) { const p = procs[Number(pe.dataset.k)]; if (p) assign(p); return; }
        const ce = e.target.closest(".os-core");
        if (ce) kill(Number(ce.dataset.core));
      });
      render();
      T.every(100, tick);
      return { destroy() { dead = true; T.clear(); } };
    },
  };

  // ============================================================
  // kind "taskmgr": Диспетчер задач
  // ============================================================
  const COLS = [["cpu", "ЦП", "%"], ["mem", "Память", " МБ"], ["disk", "Диск", " МБ/с"], ["net", "Сеть", " Мбит/с"]];
  A.kinds.taskmgr = {
    mount(root, L, api) {
      const T = Timers();
      const tasks = (L.shuffle === false ? L.tasks : shuffle(L.tasks)).slice(0, L.count || L.tasks.length);
      let ti = 0, task = null, procs = [], startup = [], sort = null, tab = "proc", sel = null, dead = false, busy = false;

      root.innerHTML = `
        <div class="os-tm">
          <div class="os-tm-say" data-say></div>
          <div class="os-tm-win">
            <div class="os-tm-bar"><span>Диспетчер задач</span><span class="mono" data-step></span></div>
            <div class="os-tm-meters" data-meters></div>
            <div class="os-tm-tabs" role="tablist">
              <button type="button" data-tab="proc" class="on">Процессы</button>
              <button type="button" data-tab="start">Автозагрузка</button>
            </div>
            <div class="os-tm-body" data-body></div>
            <div class="os-tm-act" data-act-row></div>
          </div>
        </div>`;
      const box = root.querySelector(".os-tm");

      function load() {
        if (ti >= tasks.length) { api.done([]); return; }
        task = clone(tasks[ti]);
        procs = task.procs.map((p) => Object.assign({ alive: true }, p));
        startup = (task.startup || []).map((s) => Object.assign({ on: true }, s));
        sel = null; sort = null; tab = "proc"; busy = false;
        root.querySelector("[data-say]").innerHTML = `<span class="os-tm-who">Заявка ${ti + 1}/${tasks.length}</span> ${task.say}`;
        root.querySelector("[data-step]").textContent = "";
        draw();
      }
      function val(p, k) { return p.alive ? p[k] * (p.jit ? p.jit[k] || 1 : 1) : 0; }
      function heatv(p, k) { const mx = k === "cpu" ? 100 : k === "mem" ? (task.ram || 8192) : k === "disk" ? 150 : 100; return Math.min(1, val(p, k) / mx).toFixed(2); }
      const show = (p, k) => (k === "mem" ? String(Math.round(val(p, k))) : fmt1(val(p, k)));
      // живые цифры: меняем только текст в ячейках, строки не пересоздаём и не переставляем,
      // иначе нажатие, попавшее на момент перерисовки, теряется
      function cells() {
        meters();
        if (tab !== "proc") return;
        const body = root.querySelector("[data-body]");
        procs.forEach((p) => {
          const tr = body.querySelector(`tr[data-p="${CSS.escape(p.name)}"]`);
          if (!tr) return;
          tr.querySelectorAll("td.mono").forEach((td, j) => { const k = COLS[j][0]; td.textContent = show(p, k); td.style.setProperty("--h", heatv(p, k)); });
        });
      }
      function totals() {
        const sum = (k) => procs.reduce((a, p) => a + val(p, k), 0);
        return { cpu: Math.min(100, sum("cpu")), mem: Math.min(100, (sum("mem") / (task.ram || 8192)) * 100), disk: Math.min(100, sum("disk") / 1.5), net: Math.min(100, sum("net")) };
      }
      function meters() {
        const t = totals();
        root.querySelector("[data-meters]").innerHTML = COLS.map(([k, n]) => {
          const v = Math.round(t[k]);
          return `<div class="os-m${v > 85 ? " hot" : v > 60 ? " warm" : ""}"><span>${n}</span><b class="mono">${v}%</b><i style="--v:${v / 100}"></i></div>`;
        }).join("");
      }
      function draw() {
        root.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
        meters();
        const body = root.querySelector("[data-body]");
        if (tab === "proc") {
          let list = procs.filter((p) => p.alive);
          if (sort) list = list.slice().sort((a, b) => val(b, sort) - val(a, sort));
          body.innerHTML = `<table class="os-tm-t"><thead><tr><th>Имя</th>${COLS.map(([k, n, u]) => `<th><button type="button" data-sort="${k}" class="${sort === k ? "on" : ""}">${n}${sort === k ? " ▼" : ""}<small>${u.trim()}</small></button></th>`).join("")}</tr></thead><tbody>
            ${list.map((p) => {
              const heat = (k) => `style="--h:${heatv(p, k)}"`;
              return `<tr data-p="${esc(p.name)}" class="${sel === p.name ? "sel" : ""}${p.sys ? " sys" : ""}"><td><span class="os-pi">${p.icon || "▫"}</span>${esc(p.name)}</td>
                <td class="mono" ${heat("cpu")}>${fmt1(val(p, "cpu"))}</td><td class="mono" ${heat("mem")}>${Math.round(val(p, "mem"))}</td>
                <td class="mono" ${heat("disk")}>${fmt1(val(p, "disk"))}</td><td class="mono" ${heat("net")}>${fmt1(val(p, "net"))}</td></tr>`;
            }).join("")}</tbody></table>`;
        } else {
          body.innerHTML = startup.length ? `<table class="os-tm-t st"><thead><tr><th>Имя</th><th>Состояние</th><th>Влияние на запуск</th></tr></thead><tbody>
            ${startup.map((s) => `<tr data-s="${esc(s.name)}" class="${sel === s.name ? "sel" : ""}"><td>${esc(s.name)}</td><td>${s.on ? "Включено" : '<span class="muted">Отключено</span>'}</td><td class="imp-${s.impact === "Высокое" ? "hi" : s.impact === "Среднее" ? "mid" : "lo"}">${s.impact}</td></tr>`).join("")}</tbody></table>`
            : `<p class="muted os-tm-empty">Здесь пусто: на этом компьютере в автозагрузке ничего нет.</p>`;
        }
        actions();
      }
      function actions() {
        const row = root.querySelector("[data-act-row]");
        let h = "";
        if (tab === "proc") {
          const p = sel && procs.find((x) => x.name === sel && x.alive);
          h += p ? `<span class="os-tm-sel">${p.icon || ""} <b>${esc(p.name)}</b>${p.note ? `<small>${p.note}</small>` : ""}</span><button type="button" class="btn" data-do="end">Снять задачу</button>`
            : `<span class="muted">Нажми на строку процесса. Нажми на заголовок столбца, чтобы отсортировать.</span>`;
        } else {
          const s = sel && startup.find((x) => x.name === sel);
          h += s ? `<span class="os-tm-sel"><b>${esc(s.name)}</b>${s.note ? `<small>${s.note}</small>` : ""}</span><button type="button" class="btn" data-do="toggle">${s.on ? "Отключить" : "Включить"}</button>`
            : `<span class="muted">Нажми на программу, чтобы её отключить или включить.</span>`;
          if (task.fix.startup) h += `<button type="button" class="btn ghost" data-do="reboot">Перезагрузить и проверить</button>`;
        }
        h += `<button type="button" class="btn ghost" data-do="wait">Всё нормально, подождать</button>`;
        row.innerHTML = h;
      }
      function solved(text) {
        busy = true;
        const w = root.querySelector(".os-tm-win");
        burst(box, w, "#5cf29a", 20);
        const g = api.hit(30 + 10 * api.index, api.pace ? "" : text || task.done || "Готово.");
        floatText(box, root.querySelector("[data-meters]"), "+" + g);
        // нагрузка падает
        procs.forEach((p) => { if (p.alive) { p.cpu = Math.min(p.cpu, 3 + Math.random() * 4); p.disk = Math.min(p.disk, 1); } });
        meters();
        root.querySelector("[data-step]").textContent = "✓ решено";
        const go = () => { if (!dead) { ti++; load(); } };
        // в битве пояснение показывает диалог, и ученик сам жмёт «Дальше»
        if (api.pace) api.pace(text || task.done || "Готово.", go); else T.after(2000, go);
      }
      function act(what) {
        if (busy) return;
        const f = task.fix;
        if (what === "wait") {
          if (f.wait) { solved(task.done); return; }
          api.miss(task.waitWhy || "Ждать бесполезно: кто-то действительно мешает. Отсортируй столбец, где нагрузка больше всего.", { what: "Подождать" });
          return;
        }
        if (what === "end") {
          const p = procs.find((x) => x.name === sel && x.alive);
          if (!p) return;
          if (p.sys) { api.miss(p.why || `«${p.name}» это часть Windows. Если снять его, система упадёт или выйдет из сеанса. Системные процессы не трогают.`, { what: p.name }); return; }
          if (f.end === p.name) {
            p.alive = false; sel = null;
            const tr = root.querySelector(`tr[data-p="${CSS.escape(p.name)}"]`);
            if (tr) { tr.classList.add("killed"); burst(box, tr, "#ff6b6b", 14); }
            T.after(350, () => { draw(); solved(task.done); });
            return;
          }
          if (p.need) { api.miss(p.why || `«${p.name}» нужен и ведёт себя нормально. Виновника выдают цифры: отсортируй по столбцу из жалобы.`, { what: p.name }); return; }
          p.alive = false; sel = null; draw();
          api.miss(p.why || `«${p.name}» закрыт, но жалоба не ушла. Посмотри, кто больше всех нагружает ${f.col || "систему"}.`, { what: p.name });
          return;
        }
        if (what === "toggle") {
          const s = startup.find((x) => x.name === sel);
          if (!s) return;
          if (s.on && s.need) { api.miss(s.why || `«${s.name}» нужен при каждом запуске (защита или драйвер). Его оставляют включённым.`, { what: s.name }); return; }
          s.on = !s.on;
          draw();
          return;
        }
        if (what === "reboot") {
          const want = f.startup || [];
          const bad = want.filter((n) => startup.find((x) => x.name === n).on);
          const extra = startup.filter((x) => !x.on && !want.includes(x.name));
          if (bad.length) { api.miss(`Компьютер всё ещё грузится долго: включено «${bad[0]}». Смотри на влияние на запуск: «Высокое».`, { what: "Автозагрузка" }); return; }
          if (extra.length) api.info(`Можно было и не трогать «${extra[0].name}», но хуже не стало.`);
          solved(task.done);
        }
      }
      root.addEventListener("click", (e) => {
        const tb = e.target.closest("[data-tab]");
        if (tb) { tab = tb.dataset.tab; sel = null; draw(); return; }
        const so = e.target.closest("[data-sort]");
        if (so) { sort = sort === so.dataset.sort ? null : so.dataset.sort; api.sound.play("click"); draw(); return; }
        const tr = e.target.closest("tr[data-p], tr[data-s]");
        if (tr) { sel = tr.dataset.p || tr.dataset.s; api.sound.play("pick"); draw(); return; }
        const d = e.target.closest("[data-do]");
        if (d) act(d.dataset.do);
      });
      // живые цифры
      T.every(900, () => {
        if (dead || !task) return;
        procs.forEach((p) => { p.jit = { cpu: 0.8 + Math.random() * 0.4, mem: 0.98 + Math.random() * 0.04, disk: 0.7 + Math.random() * 0.6, net: 0.7 + Math.random() * 0.6 }; if (p.grow && p.alive) p.mem += p.grow; });
        cells();
      });
      load();
      return { destroy() { dead = true; T.clear(); } };
    },
  };

  // ============================================================
  // kind "osboss": битва с Висяком
  // ============================================================
  A.kinds.osboss = {
    mount(root, L, api, cfg) {
      const B = cfg.boss || { name: "Висяк", sprite: "visyak" };
      const N = cfg.levels.length;
      const top = 1 - api.index / N, floor = 1 - (api.index + 1) / N;
      let hp = top, hits = 0;
      const need = L.hpHits || 10;
      root.innerHTML = `
        <div class="os-boss">
          <div class="os-boss-head">
            <div class="os-boss-spr" data-spr>${sprite(B.sprite)}</div>
            <div class="os-boss-info">
              <b>${esc(B.name)}</b> <span class="muted mono">фаза ${api.index + 1}/${N}</span>
              <div class="os-hp"><i data-hp style="--v:${hp}"></i><span class="mono" data-hpn>${Math.round(hp * 100)}%</span></div>
              <p class="os-boss-say" data-bsay>${L.taunt || ""}</p>
            </div>
          </div>
          <div class="os-boss-arena"></div>
        </div>`;
      const spr = root.querySelector("[data-spr]");
      const say = root.querySelector("[data-bsay]");
      const setSpr = (name, cls, ms) => {
        spr.innerHTML = sprite(name) || sprite(B.sprite);
        spr.classList.remove("hurt", "laugh"); void spr.offsetWidth; spr.classList.add(cls);
        clearTimeout(setSpr.t);
        setSpr.t = setTimeout(() => { spr.innerHTML = sprite(B.sprite); spr.classList.remove(cls); }, ms);
      };
      const upd = () => {
        root.querySelector("[data-hp]").style.setProperty("--v", hp.toFixed(3));
        root.querySelector("[data-hpn]").textContent = Math.round(hp * 100) + "%";
      };
      const LAUGH = L.laughs || ["Ха-ха! Процессор мой!", "Не отвечаю и не собираюсь!", "Кручу колёсико загрузки!", "Подождите... подождите... ХА!"];
      const OUCH = L.ouches || ["Ай! Квант отобрали!", "Эй, это моё ядро!", "Ох, меня сняли с задачи...", "Не может быть!"];
      const wrapped = Object.create(api);
      wrapped.hit = (pts, text) => {
        const g = api.hit(pts, text);
        if (!g) return g;
        hits++;
        hp = Math.max(floor + 0.01, top - (top - floor) * Math.min(0.95, hits / need));
        upd();
        setSpr(B.hurt || B.sprite, "hurt", 450);
        burst(root.querySelector(".os-boss"), spr, "#9fe0ff", 10);
        if (Math.random() < 0.35) say.textContent = OUCH[Math.floor(Math.random() * OUCH.length)];
        return g;
      };
      wrapped.miss = (why, o) => {
        api.miss(why, o);
        setSpr(B.laugh || B.sprite, "laugh", 900);
        say.textContent = LAUGH[Math.floor(Math.random() * LAUGH.length)];
      };
      wrapped.done = (extra) => {
        hp = floor; upd();
        const last = api.index + 1 >= N;
        setSpr(B.hurt || B.sprite, last ? "dead" : "hurt", 5000);
        const bx = root.querySelector(".os-boss");
        burst(bx, spr, "#ffe066", last ? 40 : 20);
        burst(bx, spr, "#9fe0ff", last ? 30 : 10);
        say.textContent = last ? (L.defeat || "Нееет... я... не... отвечаю...") : (L.phaseEnd || "Это ещё не конец!");
        api.sound.play(last ? "win" : "level");
        setTimeout(() => api.done(extra), last ? 1600 : 1000);
      };
      const sub = A.kinds[L.sub];
      const inner = sub.mount(root.querySelector(".os-boss-arena"), L, wrapped, cfg);
      return { destroy() { if (inner && inner.destroy) inner.destroy(); clearTimeout(setSpr.t); } };
    },
  };
})();
