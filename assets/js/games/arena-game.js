// Движок «gameloop» (урок 12 «Как устроены приложения и игры»): ученик собирает маленькую игру по шагам
// и сразу в неё играет. Подключается к арене после arena.js. Работает и внутри битвы (osbattle, фаза embed).
//
// Arena.data[id] = { kind: "gameloop", levels: [{ name, goal, brief, time, stages: [...] }] }
// шаги (stages), идут по порядку:
//   { type: "order", title, say, blocks: [{ id, label, icon, sub }], answer: [id, ...], why }
//       собери игровой цикл: нажимай блоки по порядку, потом «Запустить цикл».
//   { type: "budget", title, say, pc, fps, items: [{ id, label, icon, ms, need, on, why }] }
//       бюджет кадра: включай и выключай работу так, чтобы кадр успел за 1000 / fps мс. need: без этого игры нет.
//   { type: "assets", title, say, slots: [{ id, label, icon, ok, why }], files: ["имя", ...] }
//       разложи файлы игры по местам: нажми файл, потом место (или наоборот).
//   { type: "bugs", title, say, bugs: [{ t, code, opts: [...], ok, why }] }
//       найди исправление ошибки в коде игры.
//   { type: "play", title, say, secs, goal, fps, tex, speed }
//       сыграй! fps: число или "budget" (сколько получилось в шаге бюджета), tex: false (текстуры потеряны)
//       или "assets" (есть, если шаг ресурсов пройден).
(function () {
  const A = window.Arena;
  if (!A || !A.kinds) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const strip = (h) => String(h).replace(/<[^>]+>/g, "");
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const tone = (...a) => { if (A.sound && A.sound.tone) A.sound.tone(...a); };
  const FX = {
    tap: () => tone(660, 0.04, "square", 0.03),
    ok: () => { tone(784, 0.06, "square", 0.05); tone(1175, 0.1, "square", 0.05, 0, 0.06); },
    err: () => tone(180, 0.18, "sawtooth", 0.05, 90),
    coin: () => { tone(988, 0.05, "square", 0.04); tone(1319, 0.08, "square", 0.04, 0, 0.05); },
    jump: () => tone(400, 0.08, "square", 0.03, 760),
    ouch: () => tone(160, 0.2, "sawtooth", 0.05, 60),
  };
  const ms = (x) => (Math.round(x * 10) / 10).toString().replace(".", ",");

  // Маленький пиксельный герой мини-игры (Джой): 10 x 12, буквы палитры.
  const HERO = [
    "....hh....",
    "...bbbb...",
    "..bccccb..",
    "..bcgcgb..",
    "..bccccb..",
    "...bbbb...",
    "bbbbbbbbbb",
    "bdbbbbbrbb",
    "bbbbbbbbbb",
    ".bb....bb.",
    ".ff....ff.",
    ".kk....kk.",
  ];
  const HPAL = { h: "#ffe066", b: "#5b6cff", c: "#1a1f3a", g: "#5cff8a", d: "#14161c", r: "#ff5c7a", f: "#3340b8", k: "#14161c" };

  A.kinds.gameloop = {
    units: (L) => (L.stages || []).length,
    mount(root, L, api) {
      let dead = false, si = 0, S = null, lockd = false;
      const timers = [];
      const later = (ms0, f) => { const id = setTimeout(() => { if (!dead) f(); }, reduced() ? Math.min(ms0, 80) : ms0); timers.push(id); };
      const mem = { fps: 60, assets: false };
      const stages = L.stages || [];
      let stop = null; // остановить мини-игру
      root.innerHTML = `
        <div class="gl">
          <div class="gl-head"><span class="gl-tag" data-tag></span><b data-title></b></div>
          <p class="gl-say" data-say></p>
          <div class="gl-body" data-body></div>
          <div class="gl-msg" data-msg aria-live="polite"></div>
        </div>`;
      const $ = (s) => root.querySelector(s);
      const body = $("[data-body]");
      function msg(html, cls) { const m = $("[data-msg]"); m.className = "gl-msg " + (cls || ""); m.innerHTML = html; }

      function next() {
        if (dead) return;
        if (si + 1 < stages.length) start(si + 1);
        else api.done([]);
      }
      function passed(pts, text) {
        lockd = true;
        FX.ok();
        api.hit(pts);
        msg(`<b>Готово!</b> ${text || ""}`, "ok");
        root.querySelector(".gl").classList.remove("gl-win"); void root.offsetWidth; root.querySelector(".gl").classList.add("gl-win");
        if (api.pace) later(450, () => api.pace(strip(text || "Шаг пройден!"), next));
        else later(1300, next);
      }
      function wrong(why, what) {
        FX.err();
        const g = root.querySelector(".gl");
        g.classList.remove("gl-shake"); void g.offsetWidth; g.classList.add("gl-shake");
        msg(`<b>Не так.</b> ${why}`, "bad");
        api.miss(strip(why), { what: what || S.title || L.name });
      }

      function start(k) {
        if (stop) { stop(); stop = null; }
        si = k; S = stages[k]; lockd = false;
        $("[data-tag]").textContent = `Шаг ${k + 1}/${stages.length}`;
        $("[data-title]").textContent = S.title || "";
        $("[data-say]").innerHTML = S.say || "";
        msg("", "");
        (MODES[S.type] || MODES.order)();
      }

      const MODES = {};

      // ---------- собери цикл ----------
      MODES.order = function () {
        const pool = shuffle(S.blocks);
        let seq = [];
        function draw() {
          body.innerHTML = `
            <div class="gl-loop">${S.answer.map((_, i) => {
              const b = seq[i] && S.blocks.find((x) => x.id === seq[i]);
              return `<button type="button" class="gl-slot${b ? " full" : ""}" data-slot="${i}" ${b ? "" : "disabled"}><span class="gl-n">${i + 1}</span>${b ? `<span class="gl-bi">${b.icon || ""}</span><span>${esc(b.label)}</span>` : "<span class='muted'>?</span>"}</button>${i < S.answer.length - 1 ? '<span class="gl-arr">→</span>' : '<span class="gl-arr gl-back" title="и снова">↺</span>'}`;
            }).join("")}</div>
            <div class="gl-pool">${pool.map((b) => `<button type="button" class="gl-blk" data-blk="${esc(b.id)}" ${seq.includes(b.id) ? "disabled" : ""}><span class="gl-bi">${b.icon || ""}</span><b>${esc(b.label)}</b>${b.sub ? `<small>${esc(b.sub)}</small>` : ""}</button>`).join("")}</div>
            <div class="gl-btns"><button type="button" class="btn" data-run ${seq.length === S.answer.length ? "" : "disabled"}>▶ Запустить цикл</button><button type="button" class="btn ghost" data-clear>Сбросить</button></div>`;
        }
        draw();
        msg("Нажимай блоки по порядку. Нажатие на заполненное место убирает блок.", "info");
        let tries = 0;
        body.onclick = (e) => {
          if (lockd) return;
          const b = e.target.closest("[data-blk]");
          if (b && seq.length < S.answer.length) { FX.tap(); seq.push(b.dataset.blk); draw(); return; }
          const s = e.target.closest("[data-slot]");
          if (s) { seq.splice(+s.dataset.slot, 1); FX.tap(); draw(); return; }
          if (e.target.closest("[data-clear]")) { seq = []; draw(); return; }
          if (e.target.closest("[data-run]")) {
            const ok = S.answer.every((id, i) => seq[i] === id);
            if (!ok) {
              tries++;
              const bad = S.answer.findIndex((id, i) => seq[i] !== id);
              const exp = S.blocks.find((x) => x.id === S.answer[bad]);
              wrong(`${S.why || ""} ${tries > 1 && exp ? `Подсказка: на месте ${bad + 1} должен быть блок «${esc(exp.label)}».` : ""}`, "Порядок цикла");
              seq = seq.slice(0, bad); draw();
              return;
            }
            lockd = true;
            // покажем, как цикл крутится
            const slots = body.querySelectorAll(".gl-slot");
            let t = 0;
            const spin = () => { slots.forEach((x, i) => x.classList.toggle("hot", i === t % slots.length)); t++; if (t < slots.length * 3) later(160, spin); else { slots.forEach((x) => x.classList.remove("hot")); passed(Math.max(60, 150 - tries * 30), S.done || "Цикл крутится!"); } };
            spin();
          }
        };
      };

      // ---------- бюджет кадра ----------
      MODES.budget = function () {
        const fps = S.fps || 60, budget = 1000 / fps;
        const on = {};
        S.items.forEach((it) => { on[it.id] = it.on != null ? !!it.on : true; });
        let tries = 0;
        const total = () => S.items.reduce((a, it) => a + (on[it.id] ? it.ms : 0), 0);
        function draw() {
          const t = total(), over = t > budget + 1e-6, real = Math.min(fps * 2, Math.floor(1000 / Math.max(t, 0.1)));
          body.innerHTML = `
            <div class="gl-pc"><span>🖥 ${esc(S.pc || "Компьютер")}</span><span>Цель: <b>${fps} FPS</b> → на кадр <b>${ms(budget)} мс</b></span></div>
            <div class="gl-bar${over ? " over" : ""}"><i style="width:${Math.min(100, (t / budget) * 100).toFixed(1)}%"></i><span>${ms(t)} мс из ${ms(budget)} мс${over ? ` · игра пойдёт на ~${real} FPS` : ""}</span></div>
            <div class="gl-items">${S.items.map((it) => `<button type="button" class="gl-it${on[it.id] ? " on" : ""}" data-it="${esc(it.id)}" role="switch" aria-checked="${on[it.id]}"><span class="gl-bi">${it.icon || ""}</span><span class="gl-il">${esc(it.label)}${it.need ? ' <small class="gl-need">нужно</small>' : ""}</span><span class="gl-ms mono">${ms(it.ms)} мс</span><span class="od-sw${on[it.id] ? " on" : ""}"><i></i></span></button>`).join("")}</div>
            <div class="gl-btns"><button type="button" class="btn" data-check>✔ Проверить кадр</button></div>`;
        }
        draw();
        msg("Выключай лишнее, пока полоска не станет зелёной. Помеченное «нужно» без игры не бывает. Чем больше красоты влезет в бюджет, тем больше очков.", "info");
        body.onclick = (e) => {
          if (lockd) return;
          const b = e.target.closest("[data-it]");
          if (b) { on[b.dataset.it] = !on[b.dataset.it]; FX.tap(); draw(); return; }
          if (e.target.closest("[data-check]")) {
            const miss = S.items.find((it) => it.need && !on[it.id]);
            if (miss) { tries++; wrong(miss.why || `Без «${esc(miss.label)}» игры не будет.`, miss.label); return; }
            const t = total();
            if (t > budget + 1e-6) { tries++; wrong(`Кадр считается ${ms(t)} мс, а при ${fps} FPS на него есть только ${ms(budget)} мс. Игра пойдёт на ${Math.floor(1000 / t)} FPS и будет дёргаться. Выключи что-нибудь тяжёлое.`, "Бюджет кадра"); return; }
            const extra = S.items.filter((it) => !it.need && on[it.id]).reduce((a, it) => a + it.ms, 0);
            const room = budget - S.items.filter((it) => it.need).reduce((a, it) => a + it.ms, 0);
            const q = room > 0 ? Math.min(1, extra / room) : 1;
            mem.fps = fps;
            passed(Math.max(50, Math.round(80 + q * 80 - tries * 20)), (S.done || `Кадр за ${ms(t)} мс: успеваем ${fps} раз в секунду!`) + (q > 0.75 ? " И красиво получилось!" : ""));
          }
        };
      };

      // ---------- ресурсы ----------
      MODES.assets = function () {
        const files = shuffle(S.files);
        const placed = {};
        let sel = null, selSlot = null, errs = 0;
        function draw() {
          body.innerHTML = `
            <div class="gl-slots">${S.slots.map((s) => `<button type="button" class="gl-as${placed[s.id] ? " full" : ""}${selSlot === s.id ? " sel" : ""}" data-as="${esc(s.id)}" ${placed[s.id] ? "disabled" : ""}><span class="gl-bi">${s.icon || "📦"}</span><span class="gl-al">${esc(s.label)}</span><span class="gl-af mono">${placed[s.id] ? esc(placed[s.id]) : "пусто"}</span></button>`).join("")}</div>
            <p class="muted small">Файлы в папке игры:</p>
            <div class="gl-files">${files.map((f) => `<button type="button" class="gl-file mono${sel === f ? " sel" : ""}" data-f="${esc(f)}" ${Object.values(placed).includes(f) ? "disabled" : ""}>${esc(f)}</button>`).join("")}</div>`;
        }
        draw();
        msg("Нажми файл, потом место, куда он нужен. Лишние файлы останутся.", "info");
        function tryPut(slotId, f) {
          const s = S.slots.find((x) => x.id === slotId);
          sel = null; selSlot = null;
          if (s.ok === f || (Array.isArray(s.ok) && s.ok.includes(f))) {
            placed[s.id] = f; FX.coin(); api.hit(25); msg(`${esc(f)}: ${s.why || "на месте!"}`, "ok");
            draw();
            if (S.slots.every((x) => placed[x.id])) { mem.assets = true; passed(Math.max(40, 100 - errs * 15), S.done || "Все ресурсы на месте!"); }
          } else {
            errs++; draw();
            const hint = (S.wrong && S.wrong[f]) || "";
            wrong(`«${esc(f)}» не подходит для места «${esc(s.label)}». ${hint}`, f);
          }
        }
        body.onclick = (e) => {
          if (lockd) return;
          const f = e.target.closest("[data-f]");
          if (f) { FX.tap(); if (selSlot) tryPut(selSlot, f.dataset.f); else { sel = sel === f.dataset.f ? null : f.dataset.f; draw(); } return; }
          const s = e.target.closest("[data-as]");
          if (s) { FX.tap(); if (sel) tryPut(s.dataset.as, sel); else { selSlot = selSlot === s.dataset.as ? null : s.dataset.as; draw(); } }
        };
      };

      // ---------- баги ----------
      MODES.bugs = function () {
        let bi = 0, errs = 0;
        const list = S.bugs;
        function draw() {
          const b = list[bi];
          if (!b.order) b.order = shuffle(b.opts.map((_, k) => k));
          body.innerHTML = `
            <div class="gl-bug"><p class="gl-sym">🐞 <b>Баг ${bi + 1}/${list.length}:</b> ${b.t}</p>
            ${b.code ? `<pre class="gl-code mono">${esc(b.code)}</pre>` : ""}
            <div class="gl-opts">${b.order.map((k) => `<button type="button" class="btn ghost gl-opt" data-o="${k}">${esc(b.opts[k])}</button>`).join("")}</div></div>`;
        }
        draw();
        msg("Выбери, как исправить. В коде слева сначала имя, потом «=», потом новое значение.", "info");
        body.onclick = (e) => {
          if (lockd) return;
          const o = e.target.closest("[data-o]");
          if (!o) return;
          const b = list[bi], k = +o.dataset.o;
          if (k === b.ok) {
            o.classList.add("ok"); FX.ok(); api.hit(40);
            msg(`<b>Исправлено!</b> ${b.why || ""}`, "ok");
            lockd = true;
            later(reduced() ? 100 : 1500, () => {
              lockd = false;
              if (bi + 1 < list.length) { bi++; draw(); msg("Следующий баг.", "info"); }
              else passed(Math.max(30, 90 - errs * 15), S.done || "Все баги исправлены!");
            });
          } else {
            errs++; o.classList.add("bad"); o.disabled = true;
            wrong(b.no || "Это не лечит баг. Подумай, что именно ломается.", b.opts[k]);
          }
        };
      };

      // ---------- сыграй ----------
      MODES.play = function () {
        const fps = S.fps === "budget" ? mem.fps : S.fps || 60;
        const tex = S.tex === "assets" ? mem.assets : S.tex !== false;
        const secs = S.secs || 15, goal = S.goal || 8, speed = S.speed || 95;
        body.innerHTML = `
          <div class="gl-game"><canvas width="320" height="128" data-cv aria-label="Мини-игра: прыгай и собирай монеты"></canvas>
          <div class="gl-over" data-over><button type="button" class="btn" data-go>▶ Старт</button><p class="small">Прыжок: пробел, ↑ или нажатие на экран. Собери ${goal} монет за ${secs} с, шипы отнимают монету.</p></div></div>
          <div class="gl-btns"><button type="button" class="btn ghost gl-jump" data-jump>⤒ Прыжок</button><span class="muted small">Игра идёт на <b>${fps} FPS</b>${tex ? "" : ", текстуры потеряны"}</span></div>`;
        const cv = body.querySelector("[data-cv]"), cx = cv.getContext("2d");
        cx.imageSmoothingEnabled = false;
        const G0 = 108;
        let h, objs, coins, t0, acc, last, lastR, running = false, raf = 0, spawnT, inv, jumpQ;
        function reset() { h = { y: G0 - 12, vy: 0 }; objs = []; coins = 0; acc = 0; spawnT = 0.6; inv = 0; jumpQ = false; }
        reset();
        function px(x, y, w, hh, c) { cx.fillStyle = c; cx.fillRect(Math.round(x), Math.round(y), w, hh); }
        function checker(x, y, w, hh) { for (let yy = 0; yy < hh; yy += 3) for (let xx = 0; xx < w; xx += 3) px(x + xx, y + yy, Math.min(3, w - xx), Math.min(3, hh - yy), ((xx + yy) / 3) % 2 ? "#ff00ff" : "#000000"); }
        function render(now) {
          const sc = (now / 1000) * speed;
          px(0, 0, 320, 128, "#10163a");
          for (let i = 0; i < 12; i++) px(((i * 53 - sc * 0.3) % 340 + 340) % 340 - 10, 10 + (i * 37) % 60, 2, 2, "#3a4a8a");
          for (let i = 0; i < 6; i++) { const x = ((i * 70 - sc * 0.6) % 420 + 420) % 420 - 50; px(x, 70, 40, G0 - 70, "#1c2a5a"); px(x + 6, 76, 6, 6, "#ffe066"); px(x + 22, 84, 6, 6, "#2c3a7a"); }
          px(0, G0, 320, 20, tex ? "#2a7a3a" : "#ff00ff");
          if (tex) for (let x = -((sc) % 16); x < 320; x += 16) px(x, G0, 8, 3, "#5cff8a"); else checker(0, G0, 320, 20);
          objs.forEach((o) => {
            if (o.k === "c") { if (tex) { px(o.x, o.y, 8, 8, "#ffd84a"); px(o.x + 2, o.y + 2, 4, 4, "#c9971a"); px(o.x + 1, o.y + 1, 2, 2, "#fff3b0"); } else checker(o.x, o.y, 8, 8); }
            else { if (tex) { for (let i = 0; i < 3; i++) { px(o.x + i * 4, G0 - 3 - (i % 2 ? 6 : 3), 3, (i % 2 ? 9 : 6), "#c9d1de"); } px(o.x, G0 - 2, 12, 2, "#7a8597"); } else checker(o.x, G0 - 9, 12, 9); }
          });
          if (!(inv > 0 && Math.floor(now / 80) % 2)) {
            if (tex) HERO.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== ".") px(40 + x, h.y + y, 1, 1, HPAL[r[x]]); });
            else checker(40, h.y, 10, 12);
          }
          const left = Math.max(0, secs - (now - t0) / 1000);
          cx.font = "8px monospace"; cx.fillStyle = "#e6fff0";
          cx.fillText(`FPS ${fps}  монеты ${coins}/${goal}  ${left.toFixed(1)} с`, 6, 10);
          if (!tex) { cx.fillStyle = "#ff8fd8"; cx.fillText("ТЕКСТУРА НЕ НАЙДЕНА: hero.png", 6, 22); }
        }
        function step(dt) {
          if (jumpQ && h.y >= G0 - 12 - 0.01) { h.vy = -190; FX.jump(); }
          jumpQ = false;
          h.vy += 520 * dt; h.y += h.vy * dt;
          if (h.y > G0 - 12) { h.y = G0 - 12; h.vy = 0; }
          if (inv > 0) inv -= dt;
          spawnT -= dt;
          if (spawnT <= 0) {
            spawnT = 0.55 + Math.random() * 0.6;
            if (Math.random() < 0.62) objs.push({ k: "c", x: 322, y: Math.random() < 0.5 ? G0 - 12 : G0 - 44 });
            else objs.push({ k: "s", x: 322 });
          }
          objs.forEach((o) => { o.x -= speed * dt; });
          objs = objs.filter((o) => {
            if (o.x < -14) return false;
            const hx = 40, hy = h.y;
            if (o.k === "c" && o.x < hx + 10 && o.x + 8 > hx && o.y < hy + 12 && o.y + 8 > hy) { coins++; FX.coin(); return false; }
            if (o.k === "s" && inv <= 0 && o.x + 2 < hx + 10 && o.x + 10 > hx && hy + 12 > G0 - 8) { coins = Math.max(0, coins - 1); inv = 1; FX.ouch(); return true; }
            return true;
          });
        }
        function loop(now) {
          if (!running || dead) return;
          let dt = Math.min(0.1, (now - last) / 1000); last = now;
          acc += dt;
          // игровой цикл: ввод → логика (шагами по 1/60 с) → отрисовка (столько раз в секунду, сколько FPS)
          if (now - lastR >= 1000 / fps - 2) {
            while (acc >= 1 / 60) { step(1 / 60); acc -= 1 / 60; }
            render(now); lastR = now;
          }
          if ((now - t0) / 1000 >= secs) { end(); return; }
          raf = requestAnimationFrame(loop);
        }
        function end() {
          running = false;
          const ov = body.querySelector("[data-over]");
          if (coins >= goal) {
            ov.innerHTML = `<p><b>🪙 ${coins} монет!</b></p>`; ov.hidden = false;
            passed(60 + coins * 12, S.done || `Собрано ${coins} монет. Игра работает!`);
          } else {
            ov.innerHTML = `<p>Собрано ${coins} из ${goal}.</p><button type="button" class="btn" data-go>↻ Ещё раз</button>`; ov.hidden = false;
            FX.err();
            msg(`Монет маловато: ${coins} из ${goal}. Попробуй ещё раз: прыгай заранее, до шипа.`, "bad");
            api.miss(`Собрано ${coins} монет из ${goal}`, { noLife: true });
          }
        }
        function go() {
          reset(); running = true;
          body.querySelector("[data-over]").hidden = true;
          t0 = last = performance.now(); lastR = -1e9;
          msg(fps < 30 ? "Заметь: при маленьком FPS картинка дёргается, а кнопка срабатывает с опозданием." : "Прыгай и собирай монеты!", "info");
          raf = requestAnimationFrame(loop);
        }
        const jump = () => { if (running) jumpQ = true; };
        const onKey = (e) => {
          if (!running || dead) return;
          if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") { e.preventDefault(); jump(); }
        };
        window.addEventListener("keydown", onKey);
        body.onclick = (e) => {
          if (e.target.closest("[data-go]")) { if (!lockd) go(); return; }
          if (e.target.closest("[data-jump]")) jump();
        };
        cv.addEventListener("pointerdown", (e) => { e.preventDefault(); jump(); });
        cv._st = () => ({ objs, h, running, coins }); // для автотестов
        render(performance.now()); t0 = performance.now();
        stop = () => { running = false; cancelAnimationFrame(raf); window.removeEventListener("keydown", onKey); };
      };

      start(0);
      return { destroy() { dead = true; if (stop) stop(); timers.forEach(clearTimeout); } };
    },
  };
})();
