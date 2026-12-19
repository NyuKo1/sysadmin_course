// Движок «osbattle» (урок 9): пошаговая битва с врагом. Подключается к арене после arena-os.js.
// Ученик сам задаёт темп: после каждого хода диалог с пояснением и кнопкой «Дальше» (Enter, пробел).
//
// Arena.data[id] = { kind: "osbattle", battle: { hero, ally, foe }, bossBand: true|false, levels: [...] }
//   hero/ally/foe: { name, sprite, hurt, win, laugh, scale, tint }   (спрайты из HD_SPRITES)
//   bossBand: шкала здоровья врага делится на уровни (босс переживает фазы и падает в последней)
// уровень: { name, goal, brief, time, foe: {...}, talk: [["ally"|"foe"|"hero", "текст"], ...], phases: [...] }
// фазы:
//   { type: "menu", task, attack, ask, opts: [{ id, label, sub, color }], rounds: [{ t, ok, why }], count, critEvery }
//       враг бросает карточку, выбираешь команду. Каждый critEvery-й верный ответ: шкала суперудара.
//   { type: "slice", task, intro, legend, items: [{ t, icon, hit: true|false, why }], count, gap }
//       процессы летят по дуге: руби (свайп или нажатие) только hit: true, остальные не трогай.
//   { type: "sched", intro: [[кто, текст]], cores, turns, procs: [{ name, icon, type: ui|bg|io|hog, limit, work, at }] }
//       пошаговый планировщик: расставь процессы по ядрам и жми «Такт».
//   { type: "impostor", rounds: [{ say, why, mates: [{ name, icon, path, pub, fake, why }] }] }
//       проверь паспорта процессов и выгони подделку.
//   { type: "taskmgr", task, tasks, count, shuffle }  движок Диспетчера задач из arena-os.js
//   { type: "embed", kind: "terminal"|"pathquest", intro, task, ...поля уровня этого движка }  (урок 10)
//   { type: "combo", intro, task, steps: [...], decoys: [...], why, super, after }
//       нажми кнопки в правильном порядке: суперудар.
(function () {
  const A = window.Arena;
  if (!A || !A.kinds) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const strip = (h) => String(h).replace(/<[^>]+>/g, "");
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const spr = (name, cls) => (A.sprite ? A.sprite(name, cls) : "");
  const hasSpr = (name) => !!(window.HD_SPRITES && window.HD_SPRITES[name]);

  // ---------- звуки битвы ----------
  const SND = A.sound;
  const tone = (...a) => { if (SND && SND.tone) SND.tone(...a); };
  const FX = {
    slash: () => { tone(1500, 0.09, "sawtooth", 0.05, 220); },
    crit: () => { tone(880, 0.06, "square", 0.06); tone(1320, 0.08, "square", 0.06, 0, 0.06); tone(1760, 0.2, "square", 0.06, 0, 0.13); },
    boom: () => { tone(150, 0.32, "sawtooth", 0.09, 45); tone(90, 0.35, "square", 0.05, 30, 0.04); },
    whoosh: () => tone(320, 0.16, "triangle", 0.05, 1400),
    blip: () => tone(980, 0.025, "square", 0.025),
    zap: () => { tone(1700, 0.05, "square", 0.05, 420); tone(2300, 0.06, "square", 0.04, 600, 0.05); },
    freeze: () => { tone(2400, 0.25, "sine", 0.05, 1800); tone(3100, 0.3, "sine", 0.035, 2600, 0.08); },
    charge: () => tone(180, 0.7, "sawtooth", 0.05, 1600),
    ko: () => { [784, 659, 523, 392].forEach((f, i) => tone(f, 0.18, "square", 0.06, 0, i * 0.12)); tone(110, 0.6, "sawtooth", 0.08, 40, 0.5); },
    step: (n) => tone(440 * Math.pow(1.122, n || 0), 0.1, "square", 0.05),
    eject: () => tone(640, 0.8, "sine", 0.06, 60),
    scan: () => { tone(500, 0.08, "triangle", 0.05, 1500); tone(1500, 0.08, "triangle", 0.04, 500, 0.09); },
    run: () => tone(220, 0.5, "triangle", 0.04, 440),
  };
  const sfx = (n, a) => { try { if (FX[n]) { if (SND.on) FX[n](a); } else SND.play(n, a); } catch (e) { /* звук не обязателен */ } };

  function Timers() {
    const ids = new Set(), raf = new Set();
    return {
      after(ms, fn) { const id = setTimeout(() => { ids.delete(id); fn(); }, ms); ids.add(id); return id; },
      every(ms, fn) { const id = setInterval(fn, ms); ids.add(id); return id; },
      frame(fn) { const id = requestAnimationFrame((t) => { raf.delete(id); fn(t); }); raf.add(id); return id; },
      clear() { ids.forEach((id) => { clearTimeout(id); clearInterval(id); }); raf.forEach(cancelAnimationFrame); ids.clear(); raf.clear(); },
    };
  }

  function pixels(name) {
    const S = window.HD_SPRITES && window.HD_SPRITES[name];
    if (!S) return null;
    const pal = Object.assign({}, (window.Pixel && window.Pixel.PALETTE) || {}, { k: "#14161c", W: "#ffffff" }, S.palette || {});
    const px = [];
    S.rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const c = pal[row[x]]; if (row[x] !== "." && c) px.push({ x, y, c }); } });
    return { w: S.rows[0].length, h: S.rows.length, px };
  }

  const LAUGH = ["Ха-ха! Мимо!", "Не-е-е отвеча-а-аю!", "Холодно? Это я!", "Ещё разок, ха!", "Кручу колёсико!"];
  const OUCH = ["Ай!", "Ой-ой!", "Эй, больно!", "Не может быть!", "Уф!"];

  // ============================================================
  A.kinds.osbattle = {
    mount(root, L, api, cfg) {
      const T = Timers();
      let dead = false, keyFn = null;
      const destroyers = [];
      const BT = Object.assign({}, cfg.battle || {});
      const hero = Object.assign({ name: "Бит", sprite: "bit", hurt: "bitShock", win: "bitHappy" }, BT.hero || {}, L.hero || {});
      const ally = Object.assign({ name: "Кернел", sprite: "kernel" }, BT.ally || {}, L.ally || {});
      const foe = Object.assign({ name: "Зомби-процесс", sprite: "zombie" }, BT.foe || {}, L.foe || {});
      const N = cfg.levels.length, LI = api.index;
      const band = cfg.bossBand ? [1 - LI / N, 1 - (LI + 1) / N] : [1, 0];
      const finalKO = !cfg.bossBand || LI === N - 1;
      const easy = !!L.easy;
      const stats = { crits: 0, cuts: 0 };

      // заранее готовим фазы, чтобы знать, сколько ударов нужно до нуля
      const phases = L.phases.map((ph) => PREP[ph.type](clone(ph), L));
      const units = phases.reduce((a, ph) => a + ph.units, 0) || 1;
      let dealt = 0;

      root.innerHTML = `
        <div class="ob">
          <div class="ob-scene" data-scene>
            <div class="ob-bg"><i class="ob-stars"></i><i class="ob-ring r1"></i><i class="ob-ring r2"></i><i class="ob-grid"></i></div>
            <div class="ob-hud">
              <div class="ob-hud-box hero"><b>${esc(hero.name)}</b><span class="ob-hearts" data-hearts></span></div>
              <div class="ob-hud-box foe"><b>${esc(foe.name)}</b><div class="ob-hpbar" data-hpbar><i data-hp></i></div><span class="mono ob-hpn" data-hpn></span></div>
            </div>
            <div class="ob-unit ob-hero enter-l" data-hero><div class="ob-body">${spr(hero.sprite)}</div></div>
            <div class="ob-unit ob-foe enter-r" data-foe style="${foe.scale ? `--s:${foe.scale};` : ""}${foe.tint ? `--tint:${foe.tint};` : ""}"><div class="ob-body">${spr(foe.sprite)}</div></div>
            <canvas class="ob-px" data-px></canvas>
            <div class="ob-flash" data-flash></div>
            <div class="ob-banner" data-banner></div>
          </div>
          <div class="ob-panel" data-panel></div>
          <div class="ob-dlg" data-dlg hidden>
            <div class="ob-ava" data-ava></div>
            <div class="ob-txt"><b class="ob-who" data-who></b><p class="ob-say" data-say></p></div>
            <button type="button" class="btn ob-next" data-next>Дальше ▶</button>
          </div>
        </div>`;
      const box = root.querySelector(".ob");
      const scene = root.querySelector("[data-scene]");
      const heroEl = root.querySelector("[data-hero]");
      const foeEl = root.querySelector("[data-foe]");
      const panel = root.querySelector("[data-panel]");
      const dlg = root.querySelector("[data-dlg]");
      const flashEl = root.querySelector("[data-flash]");
      const bannerEl = root.querySelector("[data-banner]");
      const $ = (s, r) => (r || root).querySelector(s);

      const wait = (ms) => new Promise((res) => T.after(reduced() ? Math.min(ms, 120) : ms, res));
      const hang = () => new Promise(() => {});
      const anim = (el, cls, ms) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); T.after(ms, () => el.classList.remove(cls)); };

      // ---------- спрайты: моргание и смена выражения ----------
      const face = { hero: hero.sprite, foe: foe.sprite };
      const lock = { hero: 0, foe: 0 };
      function setFace(who, name, ms) {
        const el = who === "hero" ? heroEl : foeEl;
        const base = who === "hero" ? hero.sprite : foe.sprite;
        const nm = name && hasSpr(name) ? name : base;
        el.querySelector(".ob-body").innerHTML = spr(nm);
        lock[who] = ms ? performance.now() + ms : 0;
        face[who] = nm;
        if (ms) T.after(ms, () => { if (lock[who] && performance.now() >= lock[who] - 5) { el.querySelector(".ob-body").innerHTML = spr(base); face[who] = base; lock[who] = 0; } });
      }
      T.every(2900, () => {
        ["hero", "foe"].forEach((who) => {
          if (lock[who] || Math.random() < 0.35) return;
          const base = who === "hero" ? hero.sprite : foe.sprite;
          if (!hasSpr(base + "Blink")) return;
          const el = (who === "hero" ? heroEl : foeEl).querySelector(".ob-body");
          el.innerHTML = spr(base + "Blink");
          T.after(150, () => { if (!lock[who]) el.innerHTML = spr(base); });
        });
      });

      // ---------- HUD ----------
      function hearts() {
        const n = Math.max(0, api.lives || 0), m = api.maxLives || n;
        $("[data-hearts]").textContent = "♥".repeat(n) + "♡".repeat(Math.max(0, m - n));
      }
      function hpv() { return Math.max(band[1], band[0] - (band[0] - band[1]) * Math.min(1, dealt / units)); }
      function hpDraw(v) {
        const val = v == null ? Math.max(band[1] + (finalKO ? 0.04 : 0.02), hpv()) : v;
        $("[data-hp]").style.setProperty("--v", val.toFixed(3));
        $("[data-hpn]").textContent = Math.round(val * 100) + "%";
        $("[data-hpbar]").classList.toggle("low", val < 0.3);
      }
      hearts(); hpDraw(band[0]);

      // ---------- координаты внутри .ob ----------
      function center(el) {
        const b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
        return { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2, w: r.width, h: r.height };
      }
      function reach() {
        const h = heroEl.getBoundingClientRect(), f = foeEl.getBoundingClientRect();
        scene.style.setProperty("--reach", Math.max(60, f.left - h.left - h.width * 0.55) + "px");
      }

      // ---------- эффекты ----------
      function flash(cls) { flashEl.className = "ob-flash " + (cls || ""); void flashEl.offsetWidth; flashEl.classList.add("on"); }
      function shake(big) { anim(scene, big ? "shake2" : "shake", big ? 500 : 320); }
      function num(el, text, cls) {
        if (reduced()) return;
        const c = center(el);
        const n = document.createElement("span");
        n.className = "ob-num " + (cls || "");
        n.textContent = text;
        n.style.left = c.x + rnd(-14, 14) + "px";
        n.style.top = c.y - c.h * 0.35 + "px";
        box.appendChild(n);
        T.after(1000, () => n.remove());
      }
      function slash(crit) {
        if (reduced()) return;
        const c = center(foeEl);
        const s = document.createElement("div");
        s.className = "ob-slash" + (crit ? " crit" : "");
        s.style.left = c.x + "px"; s.style.top = c.y + "px";
        s.innerHTML = `<svg viewBox="0 0 100 100"><path d="M12 82 Q 46 8 92 22" pathLength="1"/>${crit ? '<path d="M10 24 Q 56 30 88 88" pathLength="1"/>' : ""}</svg>`;
        box.appendChild(s);
        T.after(600, () => s.remove());
      }
      function sparks(el, color, n) { if (A.fx && A.fx.burst) A.fx.burst(box, el, color, n); }
      function bubble(text) {
        const old = scene.querySelector(".ob-bub");
        if (old) old.remove();
        const b = document.createElement("div");
        b.className = "ob-bub";
        b.textContent = text;
        scene.appendChild(b);
        T.after(1700, () => b.remove());
      }
      function banner(text, cls, ms) {
        bannerEl.innerHTML = `<span class="${cls || ""}">${text}</span>`;
        anim(bannerEl, "on", ms || 1300);
        return wait(ms || 1300);
      }
      function bolt(fromEl, color) {
        if (reduced() || !fromEl || !fromEl.isConnected) return wait(60);
        const a = center(fromEl), b = center(foeEl);
        const o = document.createElement("i");
        o.className = "ob-bolt";
        o.style.setProperty("--c", color || "#5ff3ff");
        o.style.left = a.x + "px"; o.style.top = a.y + "px";
        box.appendChild(o);
        const dx = b.x - a.x, dy = b.y - a.y;
        const mid = `translate(${dx * 0.5 + rnd(-40, 40)}px, ${dy * 0.5 - 40}px) scale(1.2)`;
        try {
          o.animate([{ transform: "translate(0,0) scale(.5)" }, { transform: mid, offset: 0.5 }, { transform: `translate(${dx}px, ${dy}px) scale(1)` }], { duration: 430, easing: "ease-in" });
        } catch (e) { /* без анимации */ }
        return new Promise((res) => T.after(420, () => { o.remove(); res(); }));
      }

      // враг получает урон: n единиц здоровья
      function hurtFoe(n, crit) {
        dealt += n;
        hpDraw();
        anim(foeEl, "hit", 360);
        setFace("foe", foe.hurt, 450);
        num(foeEl, (crit ? "КРИТ! −" : "−") + Math.round(n * rnd(31, 58) * (crit ? 2 : 1)), crit ? "crit" : "");
        sparks(foeEl, crit ? "#ffe066" : "#9fe0ff", crit ? 22 : 12);
        shake(crit);
        if (crit) flash("white");
        if (Math.random() < 0.3) bubble(pick(foe.ouches || OUCH));
      }
      async function heroAttack(n, o) {
        o = o || {};
        reach();
        anim(heroEl, "atk", 520);
        sfx("whoosh");
        await wait(200);
        sfx(o.crit ? "crit" : "slash");
        slash(o.crit);
        hurtFoe(n, o.crit);
        if (o.pts) api.hit(o.pts);
        await wait(420);
      }
      async function foeAttack(why, o) {
        o = o || {};
        reach();
        anim(foeEl, "atk", 480);
        sfx("whoosh");
        await wait(210);
        sfx("boom");
        anim(heroEl, "hurt", 520);
        setFace("hero", hero.hurt, 700);
        flash("red");
        shake(true);
        if (!o.noLife) num(heroEl, "−♥", "bad");
        api.miss(why, { what: o.what, noLife: o.noLife, title: o.title });
        if (dead) return hang();
        hearts();
        setFace("foe", foe.laugh, 900);
        bubble(pick(foe.laughs || LAUGH));
        await wait(420);
        await talk("ally", `<b>${o.title || (o.noLife ? "Осторожно." : "Ошибка.")}</b> ${why}`, { tone: "bad", btn: "Понятно" });
      }

      // ---------- диалог: ученик сам жмёт «Дальше» ----------
      function talk(who, html, o) {
        o = o || {};
        if (dead) return hang();
        const sp = who === "foe" ? foe : who === "hero" ? hero : ally;
        dlg.hidden = false;
        box.classList.add("talking");
        dlg.className = "ob-dlg " + (o.tone || "") + " who-" + who;
        $("[data-ava]").innerHTML = spr(o.face || sp.sprite, "ob-ava-svg");
        $("[data-who]").textContent = sp.name;
        $("[data-say]").innerHTML = html;
        const btn = $("[data-next]");
        btn.textContent = (o.btn || "Дальше") + " ▶";
        anim(dlg, "pop", 300);
        sfx("blip");
        // показываем диалог, если он ушёл за край экрана
        const r = dlg.getBoundingClientRect();
        if (r.bottom > innerHeight || r.top < 0) { try { dlg.scrollIntoView({ block: "nearest", behavior: reduced() ? "auto" : "smooth" }); } catch (e) { /* ничего */ } }
        try { btn.focus({ preventScroll: true }); } catch (e) { /* ничего */ }
        return new Promise((res) => {
          const t0 = performance.now();
          const finish = () => {
            if (performance.now() - t0 < 250) return; // защита от двойного нажатия
            btn.removeEventListener("click", finish);
            keyFn = prevKey;
            dlg.hidden = true;
            box.classList.remove("talking");
            sfx("click");
            res();
          };
          const prevKey = keyFn;
          keyFn = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); finish(); } };
          btn.addEventListener("click", finish);
        });
      }
      async function talks(lines) { for (const [who, t, f] of lines || []) await talk(who, t, f ? { face: f } : {}); }

      // ---------- клавиатура ----------
      const onKey = (e) => {
        if (!keyFn || !root.isConnected) return;
        const t = e.target;
        if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
        const r = root.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        keyFn(e);
      };
      document.addEventListener("keydown", onKey);

      function setPanel(html, cls) {
        panel.className = "ob-panel " + (cls || "");
        panel.innerHTML = html;
        anim(panel, "in", 300);
        return panel;
      }
      function choose(btns) {
        btns = [...btns];
        return new Promise((res) => {
          const go = (k) => { keyFn = null; btns.forEach((b) => (b.disabled = true)); sfx("click"); res(k); };
          btns.forEach((b, k) => b.addEventListener("click", () => go(k), { once: true }));
          keyFn = (e) => { const n = Number(e.key); if (n >= 1 && n <= btns.length) { e.preventDefault(); go(n - 1); } };
        });
      }

      // ---------- шкала суперудара ----------
      function qte(host) {
        const w = easy ? 0.3 : 0.2, a = rnd(0.12, 0.88 - w);
        const q = document.createElement("div");
        q.className = "ob-qte";
        q.innerHTML = `<p><b>⚡ Суперудар!</b> Жми «Удар», когда белая стрелка в жёлтой зоне.</p>
          <div class="ob-qbar" style="--a:${a.toFixed(3)};--w:${w}"><i class="ob-qzone"></i><i class="ob-qneedle"></i></div>
          <button type="button" class="btn ob-qbtn">Удар!</button>`;
        host.appendChild(q);
        try { q.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) { /* ничего */ }
        const needle = q.querySelector(".ob-qneedle"), bar = q.querySelector(".ob-qbar");
        let p = 0, t0 = performance.now(), on = true;
        const speed = easy ? 0.75 : 1.05; // циклов в секунду
        const loop = (t) => {
          if (!on) return;
          p = (1 - Math.cos(((t - t0) / 1000) * speed * Math.PI * 2)) / 2;
          bar.style.setProperty("--p", p.toFixed(4));
          T.frame(loop);
        };
        T.frame(loop);
        sfx("charge");
        return new Promise((res) => {
          const hit = () => {
            if (!on) return;
            on = false; keyFn = null;
            const ok = p >= a - 0.015 && p <= a + w + 0.015;
            q.classList.add(ok ? "good" : "meh");
            q.querySelector("p").innerHTML = ok ? "<b>КРИТ!</b> Двойной урон." : "<b>Почти!</b> Обычный удар.";
            q.querySelector(".ob-qbtn").disabled = true;
            if (ok) stats.crits++;
            T.after(450, () => { q.remove(); res(ok); });
          };
          q.querySelector(".ob-qbtn").addEventListener("click", hit);
          bar.addEventListener("pointerdown", hit);
          keyFn = (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); hit(); } };
        });
      }

      // ---------- финал уровня ----------
      async function ko() {
        hpDraw(band[1]);
        setFace("foe", foe.hurt, 4000);
        anim(foeEl, "dying", 900);
        sfx("charge");
        await wait(800);
        const P = pixels(face.foe) || pixels(foe.sprite);
        const cv = root.querySelector("[data-px]");
        if (P && !reduced()) {
          const sb = scene.getBoundingClientRect(), fb = foeEl.querySelector("svg").getBoundingClientRect();
          cv.width = sb.width; cv.height = sb.height;
          const g = cv.getContext("2d");
          const ps = fb.width / P.w;
          const parts = P.px.map((p) => ({ x: fb.left - sb.left + p.x * ps, y: fb.top - sb.top + p.y * ps, c: p.c, vx: rnd(-1, 1) * 260 + 60, vy: rnd(-1.2, 0.3) * 300, r: rnd(-6, 6) }));
          foeEl.style.visibility = "hidden";
          let t0 = 0;
          const fly = (t) => {
            if (!t0) t0 = t;
            const k = (t - t0) / 1000;
            g.clearRect(0, 0, cv.width, cv.height);
            g.globalAlpha = Math.max(0, 1 - k / 1.3);
            parts.forEach((p) => { g.fillStyle = p.c; g.fillRect(p.x + p.vx * k, p.y + p.vy * k + 380 * k * k, ps * 0.92, ps * 0.92); });
            if (k < 1.3) T.frame(fly); else g.clearRect(0, 0, cv.width, cv.height);
          };
          T.frame(fly);
        } else foeEl.style.visibility = "hidden";
        flash("white");
        shake(true);
        sfx("ko");
        setFace("hero", hero.win, 3000);
        anim(heroEl, "jump", 900);
        await banner("K.O.!", "ko", 1700);
      }
      async function retreat() {
        hpDraw(band[1]);
        setFace("foe", foe.hurt, 2000);
        bubble(L.flee || "Это ещё не конец!");
        await wait(700);
        anim(foeEl, "flee", 900);
        sfx("whoosh");
        setFace("hero", hero.win, 2000);
        await banner("Фаза пройдена!", "", 1400);
      }

      // контекст для фаз
      const B = { api, L, T, box, scene, panel, heroEl, foeEl, foe, hero, ally, easy, stats, wait, talk, talks, setPanel, choose, qte, heroAttack, foeAttack, hurtFoe, bolt, banner, bubble, sparks, num, sfx, setFace, anim, flash, shake,
        get dead() { return dead; }, set key(f) { keyFn = f; }, onDestroy(f) { destroyers.push(f); } };

      // вход героев проигрываем один раз, иначе другие анимации перезапускают его
      T.after(900, () => { heroEl.classList.remove("enter-l"); foeEl.classList.remove("enter-r"); });
      async function main() {
        reach();
        await wait(500);
        await banner(L.banner || `Раунд ${LI + 1}`, "round", 1200);
        if (L.talk) await talks(L.talk);
        for (let k = 0; k < phases.length; k++) {
          if (dead) return;
          await RUN[phases[k].type](B, phases[k]);
        }
        if (dead) return;
        if (finalKO) await ko(); else await retreat();
        if (dead) return;
        if (L.outro) await talks(L.outro);
        const extra = [];
        if (stats.crits) extra.push({ label: `Крит-удары: ${stats.crits}`, pts: stats.crits * 40 });
        api.done(extra);
      }
      main().catch((e) => { if (!dead) console.error(e); });

      return {
        destroy() {
          dead = true;
          T.clear();
          document.removeEventListener("keydown", onKey);
          destroyers.forEach((f) => { try { f(); } catch (e) { /* ничего */ } });
        },
      };
    },
  };

  // ============================================================
  // Подготовка фаз: выборка карточек и число ударов до победы
  // ============================================================
  const PREP = {
    menu(ph) { ph.deck = shuffle(ph.rounds).slice(0, ph.count || ph.rounds.length); ph.units = ph.deck.length; return ph; },
    slice(ph, L) {
      const hits = shuffle(ph.items.filter((x) => x.hit)), safe = shuffle(ph.items.filter((x) => !x.hit));
      const n = ph.count || ph.items.length, nh = Math.min(hits.length, Math.round(n * (ph.share || 0.65)));
      ph.deck = shuffle(hits.slice(0, nh).concat(safe.slice(0, n - nh)));
      ph.units = nh;
      ph.easy = !!L.easy;
      return ph;
    },
    sched(ph, L) {
      ph.procs = ph.procs.map((p, k) => Object.assign({ k, hunger: 0, blocked: 0, done: false, here: !(p.at > 0), left: p.work || 0 }, p));
      ph.units = ph.procs.reduce((a, p) => a + (p.type === "hog" ? 2 : p.work || 0), 0);
      ph.turns = (ph.turns || 10) + (L.easy ? 3 : 0);
      return ph;
    },
    impostor(ph) { ph.deck = (ph.shuffle === false ? ph.rounds : shuffle(ph.rounds)).slice(0, ph.count || ph.rounds.length); ph.units = ph.deck.length * 2; return ph; },
    taskmgr(ph) { ph.units = (ph.count || ph.tasks.length) * 2; return ph; },
    combo(ph) { ph.units = 3; return ph; },
    // любой движок арены внутри битвы (урок 10: terminal, pathquest)
    embed(ph) { const k = A.kinds[ph.kind]; ph.units = k && k.units ? Math.max(1, k.units(ph)) : 4; return ph; },
  };

  // ============================================================
  // Фазы
  // ============================================================
  const RUN = {};

  // ---------- меню команд ----------
  RUN.menu = async function (B, ph) {
    if (ph.intro) await B.talk("ally", ph.intro, { btn: "В бой" });
    for (let r = 0; r < ph.deck.length; r++) {
      if (B.dead) return;
      const c = ph.deck[r];
      const crit = ph.critEvery && r % ph.critEvery === ph.critEvery - 1;
      const P = B.setPanel(`
        <p class="ob-task"><span>${ph.task || "Выбери команду"}</span><span class="mono ob-cnt">${r + 1}/${ph.deck.length}${crit ? " · ⚡" : ""}</span></p>
        <div class="ob-threat"><span class="ob-threat-tag">${B.foe.name}: ${ph.attack || "атака"}</span><b>${c.t}</b></div>
        <p class="ob-ask">${ph.ask || "Что это?"}</p>
        <div class="ob-menu n${ph.opts.length}">${ph.opts.map((o, k) => `<button type="button" class="ob-cmd" style="--c:${o.color || "#5ff3ff"}"><kbd>${k + 1}</kbd><b>${o.label}</b>${o.sub ? `<small>${o.sub}</small>` : ""}</button>`).join("")}</div>`, "menu");
      B.anim(B.foeEl, "cast", 500);
      B.sfx("whoosh");
      const btns = P.querySelectorAll(".ob-cmd");
      const k = await B.choose(btns);
      const okId = c.ok != null ? c.ok : c.lane;
      const o = ph.opts[k], right = ph.opts.find((x) => x.id === okId);
      const ri = ph.opts.indexOf(right);
      btns[ri].classList.add("ok");
      if (o.id === okId) {
        let cr = false;
        if (crit) cr = await B.qte(P);
        B.bolt(btns[ri], right.color);
        await B.heroAttack(1, { crit: cr, pts: cr ? 40 : 20 });
        await B.talk("ally", `<b>${cr ? "Критический удар!" : "Верно!"}</b> «${strip(c.t)}»: ${right.label}.${c.why ? " " + c.why : ""}`, { tone: "ok" });
      } else {
        btns[k].classList.add("bad");
        await B.foeAttack(`«${strip(c.t)}» это <b>${right.label}</b>. ${c.why || ""}`, { what: strip(c.t) });
      }
    }
  };

  // ---------- руби налетающие процессы ----------
  RUN.slice = async function (B, ph) {
    await B.talk("ally", ph.intro || "Сейчас полетят процессы. Руби нужные пальцем или мышкой, остальные не трогай.", { btn: "Поехали" });
    if (B.dead) return;
    const P = B.setPanel(`
      <p class="ob-task"><span>${ph.task}</span><span class="mono ob-cnt" data-cnt></span></p>
      <div class="ob-field" data-field><canvas class="ob-trail" data-trail></canvas><div class="ob-go-txt" data-gotxt>Готов?</div></div>
      <p class="ob-legend">${ph.legend || ""}</p>`, "slice");
    const field = P.querySelector("[data-field]"), cv = P.querySelector("[data-trail]"), g = cv.getContext("2d");
    const cnt = P.querySelector("[data-cnt]");
    const total = ph.deck.filter((x) => x.hit).length;
    let cut = 0, gone = 0, spawned = 0, paused = false, last = 0, nextAt = 600, clock = 0, lastCut = 0, combo = 0, over = false;
    const live = [];
    const trail = [];
    const word = ph.word || "зарублено";
    const draw = () => { cnt.textContent = `${word} ${cut} из ${total}`; };
    draw();
    try { field.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) { /* ничего */ }
    await B.wait(500);
    const gt = P.querySelector("[data-gotxt]");
    gt.textContent = ph.go || "Руби!"; B.anim(gt, "go", 700);
    await B.wait(500);
    gt.remove();
    const W = () => field.clientWidth, H = () => field.clientHeight;
    const up = (B.easy ? 1.85 : 1.5) * (ph.slow || 1); // секунд до верхней точки
    const gap = (ph.gap || 1.05) * (B.easy ? 1.35 : 1) * 1000;

    function spawn() {
      const it = ph.deck[spawned++];
      const el = document.createElement("div");
      el.className = "ob-fly";
      el.innerHTML = `<span class="i">${it.icon || "⚙"}</span>${esc(it.t)}`;
      field.appendChild(el);
      const w = el.offsetWidth, h = el.offsetHeight;
      const apex = H() * rnd(0.12, 0.38);
      const y0 = H() + 6, x0 = rnd(0.08, 0.92) * (W() - w);
      const dist = y0 - apex;
      const gr = (2 * dist) / (up * up);
      const vx = ((W() - w) / 2 - x0) / (up * 2) * rnd(0.5, 1.1);
      live.push({ it, el, w, h, x: x0, y: y0, vx, vy: -gr * up, gr, rot: rnd(-12, 12), cut: false });
    }
    function sliceIt(o) {
      if (o.cut || paused) return;
      o.cut = true;
      if (o.it.hit) {
        cut++; draw();
        const now = performance.now();
        combo = now - lastCut < 700 ? combo + 1 : 1;
        lastCut = now;
        B.sfx("slash");
        // две половинки разлетаются
        [0, 1].forEach((side) => {
          const hf = o.el.cloneNode(true);
          hf.className = "ob-fly half " + (side ? "r" : "l");
          hf.style.transform = o.el.style.transform;
          field.appendChild(hf);
          try {
            hf.animate([{ transform: o.el.style.transform, opacity: 1 }, { transform: `translate(${o.x + (side ? 60 : -60)}px, ${o.y + 140}px) rotate(${side ? 40 : -40}deg)`, opacity: 0 }], { duration: 650, easing: "ease-in", fill: "forwards" });
          } catch (e) { /* без анимации */ }
          B.T.after(660, () => hf.remove());
        });
        B.sparks(o.el, "#ffe066", 12);
        if (combo >= 2) B.num(o.el, `×${combo} КОМБО`, "combo");
        B.api.hit(15 + (combo >= 2 ? 5 * combo : 0));
        const from = document.createElement("i");
        from.className = "ob-anchor";
        from.style.left = o.x + o.w / 2 + "px"; from.style.top = o.y + o.h / 2 + "px";
        field.appendChild(from);
        B.bolt(from, "#ffe066").then(() => { from.remove(); if (!B.dead) B.hurtFoe(1); });
        o.el.remove();
        B.stats.cuts++;
      } else {
        // задели нужный процесс: стоп, объясняем
        paused = true;
        o.el.classList.add("wrong");
        B.foeAttack(o.it.why || `«${o.it.t}» трогать нельзя.`, { what: o.it.t }).then(() => {
          o.el.remove();
          paused = false; last = 0;
        });
      }
    }
    // свайп и нажатие
    let down = false, px = 0, py = 0;
    const pos = (e) => { const r = field.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    // если процессы перекрылись, задеваем тот, чей центр ближе к пальцу
    function test(x, y) {
      let best = null, bd = 1e9;
      for (const o of live) {
        if (o.cut) continue;
        if (x >= o.x - 8 && x <= o.x + o.w + 8 && y >= o.y - 8 && y <= o.y + o.h + 8) {
          const d = Math.hypot(x - (o.x + o.w / 2), y - (o.y + o.h / 2));
          if (d < bd) { bd = d; best = o; }
        }
      }
      if (best) sliceIt(best);
    }
    function seg(x0, y0, x1, y1) {
      const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 10));
      for (let k = 0; k <= n; k++) test(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n);
    }
    const pd = (e) => { if (paused || over) return; down = true; [px, py] = pos(e); trail.push({ x: px, y: py, t: performance.now() }); test(px, py); try { field.setPointerCapture(e.pointerId); } catch (er) { /* ничего */ } };
    const pm = (e) => { if (!down || paused) return; const [x, y] = pos(e); trail.push({ x, y, t: performance.now() }); seg(px, py, x, y); px = x; py = y; };
    const pu = () => { down = false; };
    field.addEventListener("pointerdown", pd);
    field.addEventListener("pointermove", pm);
    field.addEventListener("pointerup", pu);
    field.addEventListener("pointercancel", pu);

    await new Promise((res) => {
      const loop = (t) => {
        if (B.dead) return;
        const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
        last = t;
        if (!paused) {
          clock += dt * 1000;
          if (spawned < ph.deck.length && clock >= nextAt) { spawn(); nextAt = clock + gap * rnd(0.8, 1.2); }
          for (let k = live.length - 1; k >= 0; k--) {
            const o = live[k];
            if (o.cut) { if (!o.el.isConnected) live.splice(k, 1); continue; }
            o.vy += o.gr * dt; o.x += o.vx * dt; o.y += o.vy * dt;
            o.el.style.transform = `translate(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px) rotate(${(o.rot * Math.sin(o.y / 60)).toFixed(1)}deg)`;
            if (o.vy > 0 && o.y > H() + 10) {
              if (o.it.hit) { gone++; B.num(o.el, "ушёл", "gone"); }
              o.el.remove(); live.splice(k, 1);
            }
          }
        }
        // след от свайпа
        const now = performance.now();
        while (trail.length && now - trail[0].t > 180) trail.shift();
        if (cv.width !== field.clientWidth) { cv.width = field.clientWidth; cv.height = field.clientHeight; }
        g.clearRect(0, 0, cv.width, cv.height);
        if (trail.length > 1) {
          g.lineCap = "round"; g.lineJoin = "round";
          for (let k = 1; k < trail.length; k++) {
            const a = trail[k - 1], b = trail[k], f = 1 - (now - b.t) / 180;
            g.strokeStyle = `rgba(255,240,150,${(0.9 * f).toFixed(2)})`;
            g.lineWidth = 2 + 9 * f;
            g.shadowColor = "#ffe066"; g.shadowBlur = 12;
            g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
          }
        }
        if (spawned >= ph.deck.length && !live.length && !paused) { over = true; res(); return; }
        B.T.frame(loop);
      };
      B.T.frame(loop);
    });
    if (B.dead) return;
    await B.talk("ally", cut === total ? `<b>Чисто!</b> ${ph.clean || `Все ${total} пойманы, лишнего не тронули.`}` : `${word[0].toUpperCase() + word.slice(1)} ${cut} из ${total}. ${gone ? "Кто-то ускользнул, но лишнего ты не тронул." : ""}`, { tone: "ok" });
  };

  // ---------- пошаговый планировщик ----------
  RUN.sched = async function (B, ph) {
    if (ph.intro) await B.talks(ph.intro);
    if (B.dead) return;
    const cores = Array.from({ length: ph.cores || 1 }, () => ({ p: null }));
    const procs = ph.procs;
    let turn = 1, maxT = ph.turns, busy = false, hogTalked = false, finished = false;
    const P = B.setPanel(`
      <p class="ob-task"><span>Поставь процессы на ядра и жми «Такт».</span><span class="mono ob-cnt">такт <b data-t></b> из <b data-tm></b></span></p>
      <div class="ob-cores n${cores.length}">${cores.map((c, i) => `<button type="button" class="ob-core" data-core="${i}"><small class="n mono">Ядро ${i + 1}</small><div class="ob-slot-in" data-in></div></button>`).join("")}</div>
      <div class="ob-go-row"><button type="button" class="btn ob-go" data-go>▶ Такт</button></div>
      <p class="ob-tip" data-tip aria-live="polite"></p>
      <div class="ob-q" data-q></div>
      <p class="ob-legend"><span class="lg ui">интерактивный: голодает без процессора</span> <span class="lg bg">фоновый: делает работу</span> <span class="lg io">диск: после кванта ждёт</span></p>`, "sched");
    const qEl = P.querySelector("[data-q]"), tipEl = P.querySelector("[data-tip]");
    const coreEl = (i) => P.querySelector(`[data-core="${i}"]`);
    const tip = (t, warn) => { tipEl.innerHTML = t; tipEl.classList.toggle("warn", !!warn); if (warn) B.anim(tipEl, "nudge", 400); };

    const dots = (p) => { let h = ""; for (let k = 0; k < p.limit; k++) h += `<i class="${k < p.hunger ? "on" : ""}"></i>`; return `<span class="ob-dots">${h}</span>`; };
    const pips = (p) => `<span class="ob-pips">${"<i></i>".repeat(Math.max(0, p.left))}</span>`;
    function status(p) {
      if (p.type === "ui") { const left = p.limit - p.hunger; return left <= 1 ? `<b class="hot">голод ${dots(p)} заикнётся!</b>` : `голод ${dots(p)}`; }
      if (p.blocked > 0) return "⏳ ждёт диск";
      return `работа ${pips(p)}${p.type === "io" ? " · потом ждёт диск" : ""}`;
    }
    const ready = (p) => p.here && !p.done && p.type !== "hog" && !cores.some((c) => c.p === p);
    function render() {
      P.querySelector("[data-t]").textContent = Math.min(turn, maxT);
      P.querySelector("[data-tm]").textContent = maxT;
      cores.forEach((c, i) => {
        const el = coreEl(i), p = c.p;
        el.classList.toggle("busy", !!p && p.type !== "hog");
        el.classList.toggle("hog", !!p && p.type === "hog");
        el.querySelector("[data-in]").innerHTML = !p ? `<small class="muted">свободно</small>`
          : p.type === "hog" ? `<span class="ob-hogspr">${spr("visyak")}</span><b>${esc(p.name)}</b><small>нажми: снять задачу</small>`
          : `<span class="ob-pi big">${p.icon || "⚙"}</span><b>${esc(p.name)}</b><small>нажми: убрать</small>`;
      });
      const list = procs.filter(ready);
      qEl.innerHTML = list.length ? list.map((p) => `<button type="button" class="ob-proc t-${p.type}${p.blocked > 0 ? " blocked" : ""}${p.type === "ui" && p.limit - p.hunger <= 1 ? " hot" : ""}" data-k="${p.k}"><span class="ob-pi">${p.icon || "⚙"}</span><span class="ob-pn">${esc(p.name)}</span><span class="ob-pt">${status(p)}</span></button>`).join("")
        : `<p class="muted">Очередь пуста.</p>`;
      const free = cores.filter((c) => !c.p).length;
      const canRun = list.filter((p) => !(p.blocked > 0)).length;
      const hogs = cores.filter((c) => c.p && c.p.type === "hog").length;
      if (hogs) tip(`<b>Висяк держит ядро!</b> Нажми на него, чтобы снять задачу.`, true);
      else if (free && canRun) tip(`Свободных ядер: <b>${free}</b>. Нажми на процесс в очереди, чтобы дать ему квант. Розовым нужен процессор почаще, зелёным побольше.`);
      else tip(`Ядра расставлены. Жми <b>▶ Такт</b>: каждое ядро отработает один квант.`);
    }
    async function arriveHogs() {
      for (const p of procs) {
        if (p.type !== "hog" || p.here || p.at > turn) continue;
        p.here = true;
        let i = cores.findIndex((c) => !c.p);
        if (i < 0) i = cores.findIndex((c) => c.p && c.p.type !== "hog");
        if (i < 0) { p.here = false; continue; }
        cores[i].p = p;
        render();
        B.sfx("freeze");
        B.anim(coreEl(i), "frozen", 700);
        B.bubble(pick(["Ядро моё!", "Замораживаю!", "Не отдам!"]));
        B.setFace("foe", B.foe.laugh, 800);
        await B.wait(500);
        if (!hogTalked) {
          hogTalked = true;
          await B.talk("ally", "Висяк сел на ядро! Зависший процесс держит процессор и ничего не делает. Нажми на ядро с Висяком: это «Снять задачу» в Диспетчере задач.", { tone: "info", btn: "Сниму" });
        }
      }
      render();
    }
    function killHog(i) {
      const c = cores[i];
      const p = c.p;
      p.done = true; c.p = null;
      const el = coreEl(i);
      B.anim(el, "zap", 500);
      B.sfx("zap");
      B.sparks(el, "#9fe0ff", 20);
      B.api.hit(40);
      B.bolt(el, "#9fe0ff").then(() => { if (!B.dead) B.hurtFoe(2); });
      render();
      tip("<b>Висяк снят!</b> Ядро снова свободно.");
    }
    await arriveHogs();
    render();

    await new Promise((resolve) => {
      async function step() {
        if (busy || B.dead) return;
        busy = true;
        P.classList.add("busy");
        const running = cores.map((c, i) => ({ c, i, p: c.p })).filter((x) => x.p && x.p.type !== "hog");
        const idle = cores.filter((c) => !c.p).length && procs.some((p) => ready(p) && !(p.blocked > 0));
        running.forEach((x) => B.anim(coreEl(x.i), "run", 700));
        cores.forEach((c, i) => { if (c.p && c.p.type === "hog") B.anim(coreEl(i), "frozen", 700); });
        if (running.length) B.sfx("run");
        await B.wait(720);
        if (B.dead) return;
        for (const x of running) {
          const p = x.p, el = coreEl(x.i);
          if (p.type === "ui") { p.hunger = 0; B.num(el, "♪ плавно", "ok"); continue; }
          p.left--;
          B.api.hit(10);
          B.bolt(el, p.type === "io" ? "#6cc7ff" : "#5cf29a").then(() => { if (!B.dead) B.hurtFoe(1); });
          if (p.left <= 0) { p.done = true; B.sparks(el, "#ffe066", 18); B.num(el, "готово!", "ok"); }
          else if (p.type === "io") p.blocked = 2;
        }
        // кто не работал, голодает; диск отвечает
        procs.forEach((p) => {
          if (!p.here || p.done || p.type === "hog") return;
          const ran = running.some((x) => x.p === p);
          if (p.type === "ui" && !ran) p.hunger++;
          if (p.blocked > 0) p.blocked--;
        });
        cores.forEach((c) => { if (c.p && c.p.type !== "hog") c.p = null; });
        render();
        if (cores.some((c) => c.p && c.p.type === "hog")) { B.setFace("foe", B.foe.laugh, 700); B.bubble("Хе-хе, ядро простаивает!"); }
        else if (idle) tip("Одно ядро простаивало, хотя в очереди были процессы. Так работа идёт медленнее.", true);
        await B.wait(450);
        // заикания
        for (const p of procs) {
          if (p.type === "ui" && p.here && p.hunger >= p.limit) {
            p.hunger = 0;
            await B.foeAttack(`«${p.name}» заикается: ей не давали процессор ${p.limit} ${p.limit === 1 ? "такт" : p.limit < 5 ? "такта" : "тактов"} подряд. Интерактивным процессам нужны частые кванты, иначе человек видит и слышит рывки.`, { what: p.name });
            render();
          }
        }
        if (B.dead) return;
        turn++;
        const workDone = procs.filter((p) => p.type === "bg" || p.type === "io").every((p) => p.done);
        if (workDone) {
          // Висяки, которые ещё не пришли, врываются сразу
          procs.forEach((p) => { if (p.type === "hog" && !p.here) p.at = Math.min(p.at, turn); });
        }
        await arriveHogs();
        if (workDone && procs.filter((p) => p.type === "hog").every((p) => p.done)) {
          finished = true;
          busy = false;
          P.classList.remove("busy");
          resolve();
          return;
        }
        if (turn > maxT) {
          await B.foeAttack(`Тактов не хватило: работа не закончена. Держи все ядра занятыми и не трать кванты зря. Даю ещё 3 такта.`, { what: "Планировщик" });
          maxT += 3;
        }
        busy = false;
        P.classList.remove("busy");
        render();
      }
      P.addEventListener("click", (e) => {
        if (busy || finished || B.dead) return;
        const ce = e.target.closest("[data-core]");
        if (ce) {
          const i = Number(ce.dataset.core), c = cores[i];
          if (!c.p) { tip("Ядро свободно. Нажми на процесс в очереди, и он встанет сюда."); return; }
          if (c.p.type === "hog") { killHog(i); return; }
          c.p = null; B.sfx("drop"); render(); return;
        }
        const pe = e.target.closest("[data-k]");
        if (pe) {
          const p = procs[Number(pe.dataset.k)];
          if (p.blocked > 0) { tip(`«${esc(p.name)}» ждёт ответа от диска. Процессор ему сейчас не нужен: планировщик таких пропускает.`, true); B.sfx("miss"); return; }
          const i = cores.findIndex((c) => !c.p);
          if (i < 0) { tip("Все ядра заняты. Нажми на процесс на ядре, чтобы убрать его, или жми ▶ Такт.", true); P.querySelectorAll(".ob-core").forEach((x) => B.anim(x, "nudge", 400)); return; }
          cores[i].p = p;
          B.sfx("pick");
          render();
          B.anim(coreEl(i), "place", 300);
          return;
        }
        if (e.target.closest("[data-go]")) step();
      });
      B.key = (e) => { if (e.key === "Enter" && !busy) { e.preventDefault(); step(); } };
    });
    B.key = null;
    if (B.dead) return;
    await B.talk("ally", ph.after || "Вся работа сделана, и никто не заикался зря. Так планировщик и работает: тысячи таких тактов в секунду.", { tone: "ok" });
  };

  // ---------- найди подделку ----------
  RUN.impostor = async function (B, ph) {
    if (ph.intro) await B.talk("ally", ph.intro, { btn: "Ищем" });
    for (let r = 0; r < ph.deck.length; r++) {
      if (B.dead) return;
      const R = ph.deck[r];
      const mates = shuffle(R.mates);
      const P = B.setPanel(`
        <p class="ob-task"><span>${R.say}</span><span class="mono ob-cnt">${r + 1}/${ph.deck.length}</span></p>
        <p class="ob-tip">Нажми «🔍 Паспорт», чтобы увидеть, где лежит файл и кто издатель. Потом выгони подделку.</p>
        <div class="ob-crew">${mates.map((m, k) => `
          <div class="ob-mate" data-m="${k}">
            <span class="ob-mate-i">${m.icon || "⚙"}</span><b class="ob-mate-n">${esc(m.name)}</b>
            <div class="ob-pass" hidden>Файл: <code>${esc(m.path)}</code><br>Издатель: ${esc(m.pub)}</div>
            <div class="ob-mate-btns"><button type="button" class="btn ghost" data-check="${k}">🔍 Паспорт</button><button type="button" class="btn" data-eject="${k}">Выгнать</button></div>
          </div>`).join("")}</div>`, "imp");
      await new Promise((res) => {
        let lockd = false;
        P.addEventListener("click", async (e) => {
          if (lockd || B.dead) return;
          const ch = e.target.closest("[data-check]");
          if (ch) {
            const card = P.querySelector(`[data-m="${ch.dataset.check}"]`), pass = card.querySelector(".ob-pass");
            pass.hidden = !pass.hidden;
            B.sfx("scan");
            B.anim(card, "scan", 600);
            return;
          }
          const ej = e.target.closest("[data-eject]");
          if (!ej) return;
          const k = Number(ej.dataset.eject), m = mates[k], card = P.querySelector(`[data-m="${k}"]`);
          lockd = true;
          if (m.fake) {
            card.querySelector(".ob-pass").hidden = false;
            B.sfx("eject");
            card.classList.add("ejected");
            try { card.animate([{ transform: "none", opacity: 1 }, { transform: "translate(0,-30px) rotate(-20deg) scale(1.05)", opacity: 1, offset: 0.25 }, { transform: "translate(140%, -260px) rotate(540deg) scale(.2)", opacity: 0 }], { duration: 1100, easing: "ease-in", fill: "forwards" }); } catch (er) { /* без анимации */ }
            B.api.hit(60);
            await B.banner(`${esc(m.name)}: подделка!`, "eject", 1200);
            B.bolt(card, "#ff8fd8");
            await B.heroAttack(2, {});
            await B.talk("ally", `<b>Выгнали!</b> ${R.why || m.why || ""}`, { tone: "ok" });
            res();
          } else {
            card.classList.add("cleared");
            card.querySelector(".ob-pass").hidden = false;
            await B.foeAttack(m.why || `«${m.name}» настоящий: файл лежит там, где должен, и издатель Microsoft.`, { what: m.name });
            lockd = false;
          }
        });
      });
    }
  };

  // ---------- Диспетчер задач внутри битвы ----------
  RUN.taskmgr = async function (B, ph) {
    if (ph.intro) await B.talk("ally", ph.intro, { btn: "Открыть" });
    if (B.dead) return;
    const P = B.setPanel(`${ph.task ? `<p class="ob-task"><span>${ph.task}</span></p>` : ""}<div data-tm></div>`, "tm");
    await new Promise((res) => {
      const proxy = Object.create(B.api);
      proxy.hit = (pts) => { const g = B.api.hit(pts); B.bolt(P.querySelector(".os-tm-win"), "#5cf29a").then(() => { if (!B.dead) B.hurtFoe(2); }); return g; };
      proxy.miss = (why, o) => { B.foeAttack(why, o); };
      proxy.info = (t) => { B.talk("ally", t, { tone: "info" }); };
      proxy.pace = (text, go) => { B.heroAttack(0, {}).then(() => B.talk("ally", text, { tone: "ok" })).then(go); };
      let inst = null;
      proxy.done = () => { if (inst && inst.destroy) inst.destroy(); res(); };
      const sub = Object.assign({}, ph, { easy: B.easy });
      inst = A.kinds.taskmgr.mount(P.querySelector("[data-tm]"), sub, proxy, B.api.cfg);
      B.onDestroy(() => inst && inst.destroy && inst.destroy());
    });
  };

  // ---------- любой движок внутри битвы ----------
  RUN.embed = async function (B, ph) {
    if (ph.intro) await B.talk("ally", ph.intro, { btn: ph.btn || "Начали" });
    if (B.dead) return;
    const P = B.setPanel(`${ph.task ? `<p class="ob-task"><span>${ph.task}</span></p>` : ""}<div data-emb></div>`, "emb");
    await new Promise((res) => {
      const proxy = Object.create(B.api);
      const from = () => P.querySelector(".tx-win, .pq-room, .od-scr, [data-emb]");
      proxy.hit = (pts) => { const g = B.api.hit(pts); B.bolt(from(), "#5cff8a").then(() => { if (!B.dead) B.hurtFoe(1); }); return g; };
      proxy.miss = (why, o) => { if (o && o.noLife) B.talk("ally", why, { tone: "info", btn: "Понятно" }); else B.foeAttack(why, o); };
      proxy.info = () => {};
      proxy.pace = (text, go) => { B.heroAttack(0, {}).then(() => B.talk("ally", text, { tone: "ok" })).then(go); };
      let inst = null;
      proxy.done = () => { if (inst && inst.destroy) inst.destroy(); res(); };
      const sub = Object.assign({}, ph, { easy: B.easy });
      inst = A.kinds[ph.kind].mount(P.querySelector("[data-emb]"), sub, proxy, B.api.cfg);
      B.onDestroy(() => inst && inst.destroy && inst.destroy());
    });
  };

  // ---------- комбо-добивание ----------
  RUN.combo = async function (B, ph) {
    if (ph.intro) await B.talk("ally", ph.intro, { btn: "Комбо!" });
    if (B.dead) return;
    const keys = shuffle(ph.steps.concat(ph.decoys || []));
    const P = B.setPanel(`
      <p class="ob-task"><span>${ph.task || "Нажми кнопки по порядку"}</span></p>
      <div class="ob-seq" data-seq>${ph.steps.map((s, k) => `${k ? '<i class="ob-arr">→</i>' : ""}<span class="ob-slot" data-s="${k}">?</span>`).join("")}</div>
      <div class="ob-keys">${keys.map((s) => `<button type="button" class="ob-key" data-key="${esc(s)}">${esc(s)}</button>`).join("")}</div>
      <p class="ob-tip" data-tip></p>`, "combo");
    const seq = P.querySelector("[data-seq]"), tipEl = P.querySelector("[data-tip]");
    let pos = 0, wrong = 0;
    await new Promise((res) => {
      P.addEventListener("click", (e) => {
        const b = e.target.closest("[data-key]");
        if (!b || b.disabled || B.dead) return;
        const want = ph.steps[pos];
        if (b.dataset.key === want) {
          const sl = P.querySelector(`[data-s="${pos}"]`);
          sl.textContent = want; sl.classList.add("on");
          b.disabled = true; b.classList.add("used");
          B.sfx("step", pos);
          B.heroEl.classList.add("charge");
          pos++;
          P.querySelectorAll(".ob-key.hint").forEach((x) => x.classList.remove("hint"));
          if (pos >= ph.steps.length) { res(); return; }
        } else {
          wrong++;
          B.sfx("miss");
          B.anim(seq, "bad", 400);
          if (wrong === 1) B.api.miss(ph.why || "Не тот порядок.", { noLife: true, title: "Сбился:" });
          tipEl.innerHTML = `<b>Сбился, комбо сначала.</b> ${ph.why || ""}`;
          pos = 0;
          P.querySelectorAll(".ob-slot").forEach((s) => { s.textContent = "?"; s.classList.remove("on"); });
          P.querySelectorAll(".ob-key").forEach((x) => { x.disabled = false; x.classList.remove("used"); });
          B.heroEl.classList.remove("charge");
          if (wrong >= 2) { const h = P.querySelector(`.ob-key[data-key="${CSS.escape(ph.steps[0])}"]`); if (h) h.classList.add("hint"); tipEl.innerHTML += " Подсказка: первая кнопка мигает."; }
        }
      });
    });
    if (B.dead) return;
    // суперудар
    B.sfx("charge");
    B.anim(B.heroEl, "power", 1100);
    await B.banner(ph.super || "СУПЕРУДАР!", "super", 1100);
    B.heroEl.classList.remove("charge");
    P.querySelectorAll(".ob-slot").forEach((s, k) => B.T.after(k * 90, () => B.bolt(s, "#ffe066")));
    await B.wait(ph.steps.length * 90 + 380);
    B.flash("white");
    B.api.hit(wrong ? 80 : 150);
    await B.heroAttack(3, { crit: true });
    if (ph.after) await B.talk("ally", ph.after, { tone: "ok" });
  };
})();
