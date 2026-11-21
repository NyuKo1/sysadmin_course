// Движки игр урока 7 «Диски и разделы». Подключаются к арене (assets/js/games/arena.js).
//
// kind "rapid": блиц. Карточки по одной, у каждой свой таймер, ответ кнопкой или клавишами 1–5.
//   уровень: cards: [{ t, sub, a, opts, why }], count (сколько карточек), per (секунд на карточку),
//            opts: варианты по умолчанию для всех карточек уровня
//
// kind "layout": разметчик. Выбери таблицу разделов и сложи разделы из палитры, потом «Применить».
//   уровень: tasks: [{ say, disk: { name, size }, fw: "UEFI" | "Legacy", palette: [id блоков],
//            check(state) → [тексты ошибок] }]
//   state = { table: "GPT" | "MBR" | null, parts: [{ id, label, fs, size, role }], disk, fw, free }
//
// kind "mgmt": «Управление дисками». Нажми на раздел или свободное место и выбери действие.
//   уровень: tasks: [{ say, disks: [...], goal(state) → true, goalText, precious: [id разделов] }]
//   диск: { id, name, size, table, smart: "ok" | "warn" | "bad", ext: true (внешний), parts: [...] }
//   раздел: { id, size, fs, letter, label, sys: "efi" | "msr" | "win" | "rec", data (ГБ файлов), photos }
//   свободное место: { free: true, size, lost: { …раздел, который можно вернуть TestDisk } }
(function () {
  const A = (window.Arena = window.Arena || { data: {}, kinds: {} });
  A.kinds = A.kinds || {};
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  // Размер для людей: 0,1 → 100 МБ, 1500 → 1,5 ТБ
  function gb(n) {
    if (n < 1) return Math.round(n * 1000) + " МБ";
    if (n >= 1000) return String(Math.round(n / 100) / 10).replace(".", ",") + " ТБ";
    return String(Math.round(n * 10) / 10).replace(".", ",") + " ГБ";
  }
  A.diskSize = gb;

  function Timers() {
    const ids = new Set(), raf = new Set();
    return {
      after(ms, fn) { const id = setTimeout(() => { ids.delete(id); fn(); }, ms); ids.add(id); return id; },
      every(ms, fn) { const id = setInterval(fn, ms); ids.add(id); return id; },
      frame(fn) { const id = requestAnimationFrame((t) => { raf.delete(id); fn(t); }); raf.add(id); },
      clear() { ids.forEach((id) => { clearTimeout(id); clearInterval(id); }); raf.forEach(cancelAnimationFrame); ids.clear(); raf.clear(); },
    };
  }

  // Цвета файловых систем: одни и те же во всех играх урока
  const FS_COLOR = { NTFS: "#3d7bd9", FAT32: "#e0a458", exFAT: "#c58bff", ext4: "#5cf29a", APFS: "#ff8fa3", swap: "#7d8a83", RAW: "#ff6b6b", MSR: "#55606a" };
  A.fsColor = FS_COLOR;

  // ============================================================
  // kind "rapid": блиц-карточки
  // ============================================================
  A.kinds.rapid = {
    mount(root, L, api) {
      const T = Timers();
      const deck = shuffle(L.cards).slice(0, L.count || L.cards.length);
      const per = (L.per || 15) * 1000 * (L.easy ? 1.6 : 1);
      let i = 0, right = 0, t0 = 0, locked = false, stopped = false;

      root.innerHTML = `
        <div class="dk-rapid">
          <div class="dk-rp-top"><span class="mono" data-n></span><span class="mono" data-acc></span></div>
          <div class="dk-rp-card" data-card></div>
          <div class="dk-rp-time"><i data-t></i></div>
          <div class="choices dk-rp-opts" data-opts></div>
          <p class="muted small">Можно отвечать клавишами 1–${Math.max(...deck.map((c) => (c.opts || L.opts).length))}.</p>
        </div>`;
      const card = root.querySelector("[data-card]");
      const opts = root.querySelector("[data-opts]");
      const bar = root.querySelector("[data-t]");
      const nEl = root.querySelector("[data-n]");
      const accEl = root.querySelector("[data-acc]");

      function show() {
        if (i >= deck.length) { finish(); return; }
        const c = deck[i];
        locked = false;
        nEl.textContent = `Карточка ${i + 1} из ${deck.length}`;
        accEl.textContent = `верно ${right}`;
        card.innerHTML = `<b>${c.t}</b>${c.sub ? `<span>${c.sub}</span>` : ""}`;
        card.classList.remove("dk-in");
        if (!reduced()) { void card.offsetWidth; card.classList.add("dk-in"); }
        const list = c.opts || L.opts;
        const order = c.keep || L.keep ? list : shuffle(list);
        opts.innerHTML = order.map((o, k) => `<button type="button" class="choice" data-o="${esc(o)}"><span class="dk-key">${k + 1}</span> ${o}</button>`).join("");
        t0 = performance.now();
        T.frame(loop);
      }
      function loop(now) {
        if (stopped || locked || !api.alive) return;
        const p = Math.min(1, (now - t0) / per);
        bar.style.width = (100 - p * 100) + "%";
        bar.classList.toggle("low", p > 0.7);
        if (p >= 1) { answer(null); return; }
        T.frame(loop);
      }
      function answer(val, btn) {
        if (locked || stopped) return;
        locked = true;
        const c = deck[i];
        const ok = val !== null && String(val) === String(c.a);
        opts.querySelectorAll(".choice").forEach((b) => {
          b.disabled = true;
          if (b.dataset.o === String(c.a)) b.classList.add("right");
        });
        if (ok) {
          right++;
          const left = Math.max(0, 1 - (performance.now() - t0) / per);
          api.hit(30 + Math.round(left * 40), c.why);
        } else {
          if (btn) btn.classList.add("wrong");
          api.miss((val === null ? "Время вышло. " : "") + "Правильно: " + c.a + ". " + (c.why || ""), { what: stripTags(c.t) });
        }
        i++;
        T.after(ok ? 1100 : 2600, () => { if (api.alive) show(); });
      }
      function finish() {
        if (stopped) return;
        stopped = true;
        const acc = deck.length ? right / deck.length : 0;
        T.after(400, () => api.done([{ label: `Точность ${Math.round(acc * 100)} %`, pts: Math.round(acc * 150 * (api.index + 1)) }]));
      }
      function stripTags(h) { return String(h).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(); }

      opts.addEventListener("click", (e) => {
        const b = e.target.closest(".choice");
        if (b && !b.disabled) answer(b.dataset.o, b);
      });
      function key(e) {
        if (!root.isConnected || e.target.closest("input, textarea")) return;
        const k = Number(e.key);
        if (k >= 1 && k <= 9) {
          const b = opts.querySelectorAll(".choice")[k - 1];
          if (b && !b.disabled) { e.preventDefault(); answer(b.dataset.o, b); }
        }
      }
      document.addEventListener("keydown", key);
      show();
      return { destroy() { stopped = true; T.clear(); document.removeEventListener("keydown", key); } };
    },
  };

  // ============================================================
  // kind "layout": разметчик диска
  // ============================================================
  // Блоки палитры. size: число ГБ или "rest" (всё оставшееся место).
  const BLK = (A.diskBlocks = {
    efi: { label: "EFI", fs: "FAT32", size: 0.1, role: "efi", tip: "Системный раздел EFI, 100 МБ: загрузчики для UEFI" },
    efi2: { label: "EFI ещё один", fs: "FAT32", size: 0.1, role: "efi", tip: "Второй раздел EFI" },
    msr: { label: "MSR", fs: "MSR", size: 0.016, role: "msr", tip: "Служебный раздел Microsoft, 16 МБ, без файловой системы" },
    winRest: { label: "C: Windows", fs: "NTFS", size: "rest", role: "win", tip: "Раздел Windows, всё оставшееся место" },
    win300: { label: "C: Windows 300 ГБ", fs: "NTFS", size: 300, role: "win", tip: "Раздел Windows на 300 ГБ" },
    win400: { label: "C: Windows 400 ГБ", fs: "NTFS", size: 400, role: "win", tip: "Раздел Windows на 400 ГБ" },
    winFat: { label: "C: Windows (FAT32)", fs: "FAT32", size: "rest", role: "win", tip: "Windows на FAT32" },
    rec: { label: "Восстановление", fs: "NTFS", size: 1, role: "rec", tip: "Раздел восстановления Windows, около 1 ГБ" },
    sysres: { label: "Зарезервировано системой", fs: "NTFS", size: 0.5, role: "sysres", tip: "500 МБ, активный: загрузчик для старого BIOS" },
    dataRest: { label: "D: Данные", fs: "NTFS", size: "rest", role: "data", tip: "Раздел для файлов, всё оставшееся место" },
    linuxRest: { label: "Linux /", fs: "ext4", size: "rest", role: "linux", tip: "Корень Linux, всё оставшееся место" },
    linuxNtfs: { label: "Linux / (NTFS)", fs: "NTFS", size: "rest", role: "linux", tip: "Linux на NTFS" },
    swap: { label: "swap 8 ГБ", fs: "swap", size: 8, role: "swap", tip: "Раздел подкачки Linux" },
    allFat: { label: "Весь диск FAT32", fs: "FAT32", size: "rest", role: "data" },
    allExfat: { label: "Весь диск exFAT", fs: "exFAT", size: "rest", role: "data" },
    allNtfs: { label: "Весь диск NTFS", fs: "NTFS", size: "rest", role: "data" },
    allExt4: { label: "Весь диск ext4", fs: "ext4", size: "rest", role: "data" },
    allApfs: { label: "Весь диск APFS", fs: "APFS", size: "rest", role: "data" },
    half1Fat: { label: "8 ГБ FAT32", fs: "FAT32", size: 8, role: "data" },
    halfExfat: { label: "Остаток exFAT", fs: "exFAT", size: "rest", role: "data" },
  });

  // Помощники для проверок разметки (используются в content/lesson07.js)
  A.layoutHelp = {
    has: (st, role) => st.parts.filter((p) => p.role === role),
    fsOf: (st, role) => (st.parts.find((p) => p.role === role) || {}).fs,
  };

  function layoutState(task) {
    return { table: null, parts: [], disk: task.disk, fw: task.fw || "UEFI", free: task.disk.size };
  }
  function sizes(st) {
    const fixed = st.parts.filter((p) => p.size !== "rest").reduce((a, p) => a + p.size, 0);
    const rest = st.parts.filter((p) => p.size === "rest");
    const cap = st.table === "MBR" ? Math.min(st.disk.size, 2199) : st.disk.size;
    const left = Math.max(0, cap - fixed);
    st.parts.forEach((p) => { p.real = p.size === "rest" ? (rest.length ? left / rest.length : 0) : p.size; });
    st.free = rest.length ? 0 : Math.max(0, cap - fixed);
    st.lostMbr = st.table === "MBR" && st.disk.size > 2199 ? st.disk.size - 2199 : 0;
    st.over = fixed > cap;
    return st;
  }

  function diskBar(st) {
    sizes(st);
    const total = st.disk.size;
    const seg = (w, cls, color, txt, title) =>
      `<div class="dk-seg ${cls}" style="flex:${Math.max(w, total * 0.06)} 1 0;${color ? `--c:${color}` : ""}" title="${esc(title || txt)}"><span>${txt}</span></div>`;
    let h = st.parts.map((p) => seg(p.real, "dk-p", FS_COLOR[p.fs] || "#888", `<b>${esc(p.label)}</b><i>${gb(p.real)} · ${p.fs === "MSR" ? "без ФС" : p.fs}</i>`, p.label)).join("");
    if (st.free > 0.01) h += seg(st.free, "dk-free", "", `<b>Не распределено</b><i>${gb(st.free)}</i>`);
    if (st.lostMbr) h += seg(st.lostMbr, "dk-lost", "", `<b>Недоступно в MBR</b><i>${gb(st.lostMbr)}</i>`);
    return `<div class="dk-bar">${h}</div>`;
  }

  A.kinds.layout = {
    mount(root, L, api) {
      const T = Timers();
      const tasks = L.tasks;
      let k = 0, st = null, misses = 0, stopped = false;

      function load() {
        const t = tasks[k];
        st = layoutState(t);
        misses = 0;
        draw();
      }
      function draw() {
        const t = tasks[k];
        root.innerHTML = `
          <div class="dk-layout">
            <div class="dk-order"><span class="mono">Заказ ${k + 1} из ${tasks.length}</span><p>${t.say}</p></div>
            <div class="dk-diskhead">
              <span class="dk-disk-ico" aria-hidden="true"></span>
              <div><b>${esc(t.disk.name)}</b><span class="muted mono">${gb(t.disk.size)} · прошивка ${st.fw === "UEFI" ? "UEFI" : "старый BIOS (Legacy)"}</span></div>
            </div>
            ${diskBar(st)}
            <div class="dk-row">
              <span class="dk-lbl">Таблица разделов:</span>
              <button type="button" class="dk-tbl${st.table === "GPT" ? " on" : ""}" data-tbl="GPT">GPT</button>
              <button type="button" class="dk-tbl${st.table === "MBR" ? " on" : ""}" data-tbl="MBR">MBR</button>
              ${st.table ? "" : `<span class="muted small">сначала выбери</span>`}
            </div>
            <div class="dk-row dk-pal">
              <span class="dk-lbl">Добавить раздел:</span>
              ${t.palette.map((id) => { const b = BLK[id]; return `<button type="button" class="dk-blk" data-add="${id}" style="--c:${FS_COLOR[b.fs] || "#888"}" ${st.table ? "" : "disabled"} title="${esc(b.tip || b.label)}"><b>${esc(b.label)}</b><i>${b.size === "rest" ? "остаток" : gb(b.size)} · ${b.fs === "MSR" ? "без ФС" : b.fs}</i></button>`; }).join("")}
            </div>
            <ol class="dk-plist">${st.parts.map((p, i) => `<li><span class="dk-dot" style="--c:${FS_COLOR[p.fs] || "#888"}"></span>${esc(p.label)} <span class="muted mono">${gb(p.real)} · ${p.fs}</span><button type="button" class="linkbtn" data-up="${i}" ${i ? "" : "disabled"} aria-label="выше">↑</button><button type="button" class="linkbtn" data-del="${i}" aria-label="убрать">✕</button></li>`).join("") || `<li class="muted">Разделов пока нет</li>`}</ol>
            <div class="game-row">
              <button type="button" class="btn" data-apply ${st.parts.length && st.table ? "" : "disabled"}>Применить разметку</button>
              <button type="button" class="btn ghost" data-clear>Стереть всё</button>
            </div>
          </div>`;
      }
      function apply() {
        const t = tasks[k];
        sizes(st);
        const errs = [];
        if (st.over) errs.push("Разделы не помещаются на диск: сумма больше его размера.");
        if (st.table === "MBR" && st.parts.length > 4) errs.push("В MBR помещается только 4 основных раздела.");
        if (st.parts.filter((p) => p.size === "rest").length > 1) errs.push("Два раздела «на всё оставшееся место» делят его пополам. Так никто не делает: выбери, кому достанется остаток.");
        errs.push(...(t.check(st, A.layoutHelp) || []));
        if (!errs.length) {
          const bar = root.querySelector(".dk-bar");
          if (bar) bar.classList.add("dk-ok");
          api.hit(misses ? 120 : 220, t.ok || "Разметка верная!");
          k++;
          T.after(1500, () => {
            if (!api.alive) return;
            if (k >= tasks.length) { stopped = true; api.done([]); } else load();
          });
          root.querySelectorAll("button").forEach((b) => (b.disabled = true));
        } else {
          misses++;
          api.miss(errs[0], { what: "Заказ " + (k + 1) });
        }
      }
      root.addEventListener("click", (e) => {
        if (stopped) return;
        const b = e.target.closest("button");
        if (!b || b.disabled) return;
        if (b.dataset.tbl) { st.table = b.dataset.tbl; api.sound.play("pick"); draw(); }
        else if (b.dataset.add) {
          const src = BLK[b.dataset.add];
          st.parts.push(Object.assign({ id: b.dataset.add }, clone(src)));
          api.sound.play("pick");
          draw();
        } else if (b.dataset.del !== undefined) { st.parts.splice(Number(b.dataset.del), 1); draw(); }
        else if (b.dataset.up !== undefined) { const i = Number(b.dataset.up); [st.parts[i - 1], st.parts[i]] = [st.parts[i], st.parts[i - 1]]; draw(); }
        else if (b.hasAttribute("data-clear")) { st.parts = []; st.table = null; draw(); }
        else if (b.hasAttribute("data-apply")) apply();
      });
      load();
      return { destroy() { stopped = true; T.clear(); } };
    },
  };

  // ============================================================
  // kind "mgmt": симулятор «Управления дисками»
  // ============================================================
  const LETTERS = "CDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  function freeLetter(st, prefer) {
    const used = new Set();
    st.disks.forEach((d) => d.parts.forEach((p) => { if (p.letter) used.add(p.letter); }));
    if (prefer && !used.has(prefer)) return prefer;
    return LETTERS.find((l) => !used.has(l)) || "";
  }
  function merge(d) {
    const out = [];
    d.parts.forEach((p) => {
      const last = out[out.length - 1];
      if (p.free && last && last.free && !p.dead === !last.dead) { last.size += p.size; last.lost = last.lost || p.lost; }
      else out.push(p);
    });
    d.parts = out.filter((p) => !p.free || p.size > 0.005);
  }
  let uid = 0;
  const nid = () => "n" + (++uid);

  A.mgmtHelp = {
    part: (st, id) => { for (const d of st.disks) for (const p of d.parts) if (p.id === id) return p; return null; },
    byLetter: (st, l) => { for (const d of st.disks) for (const p of d.parts) if (p.letter === l) return p; return null; },
    disk: (st, id) => st.disks.find((d) => d.id === id),
  };

  A.kinds.mgmt = {
    mount(root, L, api) {
      const T = Timers();
      const H = A.mgmtHelp;
      let k = 0, st = null, sel = null, stopped = false, menu = null;

      function load(again) {
        const t = L.tasks[k];
        st = { disks: clone(t.disks), saved: {}, smart: {}, log: [], lostData: [] };
        sel = null;
        draw(again);
      }
      function partBox(d, p) {
        const isSel = sel && sel.d === d.id && sel.p === p.id;
        const w = Math.max(p.size, d.size * 0.07);
        if (p.free) {
          return `<button type="button" class="dk-vol dk-vfree${isSel ? " sel" : ""}" style="flex:${w} 1 0" data-d="${d.id}" data-p="${p.id}">
            <b>${gb(p.size)}</b><i>${p.dead ? "Недоступно в MBR" : "Не распределена"}</i></button>`;
        }
        const color = p.raw ? FS_COLOR.RAW : FS_COLOR[p.fs] || "#888";
        const name = p.sys === "efi" ? "Системный раздел EFI" : p.sys === "msr" ? "Зарезервировано (MSR)" : p.sys === "rec" ? "Раздел восстановления" : (p.label || "Новый том");
        const fill = p.data && p.size ? Math.min(100, (p.data / p.size) * 100) : 0;
        return `<button type="button" class="dk-vol${isSel ? " sel" : ""}${p.raw ? " raw" : ""}" style="flex:${w} 1 0;--c:${color}" data-d="${d.id}" data-p="${p.id}">
          <b>${p.letter ? p.letter + ": " : ""}${esc(name)}</b>
          <i>${gb(p.size)} ${p.raw ? "RAW" : p.fs || ""}</i>
          ${p.sys ? `<i class="dk-sys">${p.sys === "win" ? "Загрузка, система" : p.sys === "efi" ? "EFI" : p.sys === "rec" ? "Восстановление" : "Служебный"}</i>` : ""}
          ${p.data ? `<span class="dk-fill"><em style="width:${fill}%"></em></span><i>занято ${gb(p.data)}${st.saved[p.id] ? " · есть копия ✓" : ""}</i>` : ""}
        </button>`;
      }
      function draw(again) {
        const t = L.tasks[k];
        const smartTxt = (d) => st.smart[d.id] ? ` · SMART: <b class="dk-smart ${d.smart || "ok"}">${d.smart === "bad" ? "плохо" : d.smart === "warn" ? "тревога" : "хорошо"}</b>` : "";
        root.innerHTML = `
          <div class="dk-mgmt">
            <div class="dk-order"><span class="mono">Заявка ${k + 1} из ${L.tasks.length}</span><p>${t.say}</p>
              ${t.goalText ? `<p class="dk-goal">🎯 ${t.goalText}</p>` : ""}${again ? `<p class="ar-again">${again}</p>` : ""}</div>
            <div class="dk-win">
              <div class="dk-wtitle"><span>Управление дисками</span><span class="muted">diskmgmt.msc</span></div>
              ${st.disks.map((d) => `
                <div class="dk-drow">
                  <button type="button" class="dk-dhead${sel && sel.d === d.id && !sel.p ? " sel" : ""}" data-d="${d.id}">
                    <b>Диск ${esc(d.id)}</b><i>${d.ext ? "Съёмный" : "Основной"}</i><i>${gb(d.size)}</i>
                    <i>${d.table ? d.table : "Не проинициализирован"}</i>
                  </button>
                  <div class="dk-vols">${d.table ? d.parts.map((p) => partBox(d, p)).join("") : `<div class="dk-vol dk-vnone" style="flex:1"><b>${gb(d.size)}</b><i>Не распределена · диск не проинициализирован</i></div>`}</div>
                </div>
                <p class="dk-dname muted mono">${esc(d.name)}${smartTxt(d)}</p>`).join("")}
            </div>
            <div class="dk-acts" data-acts></div>
          </div>`;
        drawActions();
      }
      function regionOf() {
        if (!sel) return null;
        const d = H.disk(st, sel.d);
        if (!sel.p) return { d };
        return { d, p: d.parts.find((x) => x.id === sel.p) };
      }
      function drawActions() {
        const box = root.querySelector("[data-acts]");
        const r = regionOf();
        if (!r) { box.innerHTML = `<p class="muted">Нажми на диск (слева) или на раздел, чтобы увидеть действия. Как правой кнопкой мыши в настоящей Windows.</p>`; return; }
        const acts = [];
        if (!r.p) {
          if (!r.d.table) acts.push(["initGPT", "Инициализировать диск: GPT"], ["initMBR", "Инициализировать диск: MBR"]);
          acts.push(["smart", "Проверить здоровье диска (SMART)"]);
          if (r.d.table && !r.d.parts.some((p) => p.sys)) acts.push(["clean", "Очистить диск целиком (diskpart clean)"]);
        } else if (r.p.free) {
          acts.push(["create", "Создать простой том…"], ["testdisk", "Искать потерянный раздел (TestDisk)"]);
          if (r.p.dead) acts.length = 0, acts.push(["create", "Создать простой том…"]);
        } else {
          if (r.p.data) acts.push(["open", "Открыть: что на разделе?"]);
          if (r.p.data && !st.saved[r.p.id]) acts.push(["backup", r.p.raw ? "Спасти файлы программой PhotoRec на другой диск" : "Скопировать все файлы на другой диск"]);
          acts.push(["format", "Форматировать…"], ["letter", "Изменить букву диска…"], ["extend", "Расширить том…"], ["shrink", "Сжать том…"], ["delete", "Удалить том"]);
        }
        box.innerHTML = `<p class="dk-acts-h">${r.p ? (r.p.free ? "Свободное место " + gb(r.p.size) : (r.p.letter ? r.p.letter + ": " : "") + esc(r.p.label || r.p.sys || "раздел")) : "Диск " + esc(r.d.id)}</p>
          <div class="dk-alist">${acts.map((a) => `<button type="button" class="choice${["delete", "format", "clean"].includes(a[0]) ? " dk-danger" : ""}" data-act-k="${a[0]}">${a[1]}</button>`).join("")}</div>`;
      }

      // ---------- вопрос с вариантами в окошке ----------
      function ask(title, text, options, cb) {
        if (menu) menu.close();
        menu = api.modal(`<h3>${title}</h3>${text ? `<p>${text}</p>` : ""}<div class="choices dk-ask">${options.map((o, i) => `<button type="button" class="choice" data-i="${i}">${o.t}</button>`).join("")}</div>
          <div class="game-row"><button type="button" class="btn ghost" data-close>Отмена</button></div>`, { closable: true });
        const box = menu.el;
        box.addEventListener("click", (e) => {
          const b = e.target.closest("[data-i]");
          if (!b) return;
          const o = options[Number(b.dataset.i)];
          menu.close();
          menu = null;
          cb(o);
        });
      }

      // ---------- действия ----------
      function lose(p, how) {
        if (!p.data) return false;
        if (st.saved[p.id]) return false;
        const precious = (L.tasks[k].precious || []).includes(p.id) || p.photos;
        if (precious) {
          st.lostData.push(p.id);
          api.miss(`${how} Файлы на разделе ${p.letter ? p.letter + ":" : ""} (${gb(p.data)}) стёрты, а копии не было. Сначала копия, потом любые опасные действия.`, { what: L.tasks[k].short || "Заявка " + (k + 1), title: "Данные потеряны:" });
          return true;
        }
        return false;
      }
      function act(kind) {
        const r = regionOf();
        if (!r) return;
        const t = L.tasks[k];
        const d = r.d, p = r.p;
        const deny = t.deny && t.deny[kind] && t.deny[kind](st, d, p);
        if (deny) { api.miss(deny, { what: t.short || "Заявка " + (k + 1) }); return; }

        if (kind === "initGPT" || kind === "initMBR") {
          d.table = kind === "initGPT" ? "GPT" : "MBR";
          const cap = d.table === "MBR" ? Math.min(d.size, 2199) : d.size;
          d.parts = [{ id: nid(), free: true, size: cap }];
          if (d.size > cap) d.parts.push({ id: nid(), free: true, size: d.size - cap, dead: true });
          if (d.size > 2199 && d.table === "MBR") api.miss(`MBR видит только 2 ТБ. Остальные ${gb(d.size - cap)} останутся недоступными. Для дисков больше 2 ТБ нужна GPT.`, { what: "Инициализация", title: "Потеряно место:" });
          log(kind);
          return after();
        }
        if (kind === "smart") {
          st.smart[d.id] = true;
          const s = d.smart || "ok";
          api.info(s === "bad" ? "Переназначенных секторов сотни, есть нестабильные. Диск умирает: срочно копировать данные и менять диск. Никаких форматирований и проверок «на всякий случай»." : s === "warn" ? "Есть переназначенные сектора, счётчик растёт. Пока работает, но пора сделать копию и готовить замену." : "Состояние хорошее, ошибок нет.", "SMART:");
          log("smart:" + d.id);
          return after();
        }
        if (kind === "clean") {
          if (d.parts.some((x) => !x.free && lose(x, "Очистка стирает всю таблицу разделов."))) return after(true);
          d.parts = [{ id: nid(), free: true, size: d.size }];
          d.table = null;
          log("clean:" + d.id);
          return after();
        }
        if (kind === "open") {
          api.info(p.what || `Тут ${gb(p.data)} файлов.`, (p.letter ? p.letter + ":" : "Раздел") + " ");
          log("open:" + p.id);
          return;
        }
        if (kind === "backup") {
          const need = p.data;
          const target = [];
          st.disks.forEach((dd) => { if (dd.id === d.id) return; dd.parts.forEach((x) => { if (!x.free && !x.sys && !x.raw && x.fs && x.size - (x.data || 0) >= need) target.push({ dd, x }); }); });
          if (!target.length) { api.info(`Нужен другой диск, где есть ${gb(need)} свободного места. Копия на тот же диск не спасёт, если он сломается.`, "Некуда копировать."); return; }
          ask("Куда скопировать?", `Нужно ${gb(need)}. Копия должна лежать на другом диске.`, target.map((o) => ({ t: `${o.x.letter ? o.x.letter + ": " : ""}${esc(o.x.label || "")} (${o.dd.ext ? "внешний" : "диск " + o.dd.id}, свободно ${gb(o.x.size - (o.x.data || 0))})`, o })), (o) => {
            if (d.smart === "bad" && !st.smart[d.id]) { /* копировать можно и без проверки */ }
            o.o.x.data = (o.o.x.data || 0) + need;
            st.saved[p.id] = true;
            api.hit(60, `Скопировано ${gb(need)} на ${o.o.x.letter || "другой диск"}:. Теперь у файлов есть копия.`);
            log("backup:" + p.id);
            after();
          });
          return;
        }
        if (kind === "format") {
          if (p.sys) { api.miss(p.sys === "win" ? "Windows не даст отформатировать диск, на котором работает. И правильно: это убило бы систему." : "Служебные разделы не форматируют: без них Windows не загрузится или не восстановится.", { what: "Форматирование" }); return; }
          const big = p.size > 32;
          ask("Форматирование", `Том ${p.letter ? p.letter + ":" : ""} ${gb(p.size)}. Все файлы на нём исчезнут.`, ["NTFS", "exFAT", "FAT32"].map((f) => ({ t: f + (f === "FAT32" && big ? " (Windows предложит только до 32 ГБ)" : ""), f })), (o) => {
            if (o.f === "FAT32" && big) { api.info("Windows не даёт форматировать в FAT32 тома больше 32 ГБ. Выбери другую систему или раздел поменьше.", "Нельзя."); return; }
            if (lose(p, "Форматирование создаёт пустую файловую систему.")) { p.data = 0; p.raw = false; p.fs = o.f; return after(true); }
            p.fs = o.f; p.raw = false; p.data = 0;
            log("format:" + p.id + ":" + o.f);
            after();
          });
          return;
        }
        if (kind === "letter") {
          const opts = [];
          const used = new Set();
          st.disks.forEach((dd) => dd.parts.forEach((x) => { if (x.letter && x !== p) used.add(x.letter); }));
          ["D", "E", "F", "G", "S", "X", "Z"].forEach((l) => { if (!used.has(l) && l !== p.letter) opts.push({ t: l + ":", l }); });
          if (p.letter === "C" || p.sys === "win") { api.miss("Букву системного диска C: поменять нельзя: Windows и все программы ищут себя по этому пути.", { what: "Буква диска" }); return; }
          ask("Изменить букву", p.letter ? `Сейчас ${p.letter}:` : "Сейчас буквы нет, поэтому раздел не виден в Проводнике.", opts, (o) => { p.letter = o.l; log("letter:" + p.id + ":" + o.l); after(); });
          return;
        }
        if (kind === "extend") {
          const i = d.parts.indexOf(p);
          const next = d.parts[i + 1];
          if (!next || !next.free || next.dead) {
            api.info("Расширить можно, только если <b>сразу справа</b> от тома есть нераспределённое место. Windows не умеет перепрыгивать через другие разделы.", "Кнопка серая.");
            log("extend-fail");
            return;
          }
          if (p.fs !== "NTFS") { api.info("Windows расширяет на месте только тома NTFS.", "Кнопка серая."); return; }
          const opts = [{ t: `На всё свободное место (+${gb(next.size)})`, v: next.size }];
          if (next.size > 20) opts.push({ t: `Только на половину (+${gb(next.size / 2)})`, v: next.size / 2 });
          ask("Расширить том", `Справа ${gb(next.size)} нераспределённого места.`, opts, (o) => {
            p.size += o.v; next.size -= o.v; merge(d); log("extend:" + p.id); after();
          });
          return;
        }
        if (kind === "shrink") {
          if (p.fs !== "NTFS") { api.info("Сжимать на месте Windows умеет только NTFS.", "Кнопка серая."); return; }
          const can = Math.max(0, (p.size - (p.data || 0)) * 0.8);
          if (can < 1) { api.info("Свободного места внутри тома почти нет, сжимать нечего.", "Нельзя."); return; }
          const opts = [{ t: `Сжать на ${gb(Math.floor(can))}`, v: Math.floor(can) }];
          if (can > 40) opts.push({ t: `Сжать на ${gb(Math.floor(can / 2))}`, v: Math.floor(can / 2) });
          ask("Сжать том", `Внутри тома свободно около ${gb(p.size - (p.data || 0))}. Освободившееся место появится справа от тома.`, opts, (o) => {
            const i = d.parts.indexOf(p);
            p.size -= o.v;
            d.parts.splice(i + 1, 0, { id: nid(), free: true, size: o.v });
            merge(d); log("shrink:" + p.id); after();
          });
          return;
        }
        if (kind === "delete") {
          if (p.sys) { api.miss(p.sys === "win" ? "Это раздел с работающей Windows. Удалить его изнутри нельзя, а если бы и можно было, компьютер больше не загрузится." : "Служебный раздел (EFI, MSR, восстановление) нельзя удалять: без EFI Windows не загрузится.", { what: "Удаление тома" }); return; }
          const had = clone(p);
          if (lose(p, "Удалили том с файлами без копии.")) return after(true);
          const i = d.parts.indexOf(p);
          d.parts[i] = { id: nid(), free: true, size: p.size, lost: st.saved[p.id] ? null : had };
          merge(d); sel = null; log("delete:" + had.id); after();
          return;
        }
        if (kind === "create") {
          if (p.dead) { api.info("Это место за пределом 2 ТБ. Таблица MBR его не видит, создать тут том нельзя. Нужна GPT.", "Недоступно."); return; }
          const fsOpts = ["NTFS", "exFAT"].concat(p.size <= 32 ? ["FAT32"] : []);
          if (p.lost) {
            // создание тома поверх удалённого затирает шанс на восстановление
            const lostP = p.lost;
            if (lostP.data && !st.saved[lostP.id] && ((L.tasks[k].precious || []).includes(lostP.id) || lostP.photos)) {
              st.lostData.push(lostP.id);
              api.miss("Новый том записал свою файловую систему поверх удалённого раздела. Шанс вернуть фото почти исчез. Сначала TestDisk, потом всё остальное.", { what: L.tasks[k].short || "Спасение", title: "Затёрли:" });
              return after(true);
            }
          }
          ask("Мастер создания простого тома", `Том займёт всё свободное место: ${gb(p.size)}. Какая файловая система?`, fsOpts.map((f) => ({ t: f, f })), (o) => {
            const letter = freeLetter(st, "D");
            const i = d.parts.indexOf(p);
            d.parts[i] = { id: nid(), size: p.size, fs: o.f, letter, label: "Новый том", data: 0 };
            merge(d); log("create:" + o.f + ":" + d.id); sel = { d: d.id, p: d.parts[i].id }; after();
          });
          return;
        }
        if (kind === "testdisk") {
          if (p.lost) {
            const back = Object.assign(clone(p.lost), { size: Math.min(p.lost.size, p.size) });
            const i = d.parts.indexOf(p);
            const rest = p.size - back.size;
            d.parts.splice(i, 1, back);
            if (rest > 0.01) d.parts.splice(i + 1, 0, { id: nid(), free: true, size: rest });
            merge(d);
            sel = { d: d.id, p: back.id };
            api.hit(150, `TestDisk нашёл старую запись раздела и вернул её в таблицу. ${back.letter ? back.letter + ":" : "Раздел"} снова на месте, файлы целы.`);
            log("testdisk:" + back.id);
            return after();
          }
          api.info("TestDisk просканировал свободное место: потерянных разделов тут нет.", "Пусто.");
          log("testdisk-none");
          return;
        }
      }
      function log(x) { st.log.push(x); }
      function after(bad) {
        const t = L.tasks[k];
        if (bad && t.resetOnLoss !== false) {
          T.after(2200, () => { if (api.alive) load("Глюк отмотал время назад: попробуй ещё раз, теперь без потерь."); });
          draw();
          return;
        }
        draw();
        if (!st.lostData.length && t.goal(st, H)) {
          api.hit(t.pts || 200, t.ok || "Заявка выполнена!");
          root.querySelectorAll("button").forEach((b) => (b.disabled = true));
          k++;
          T.after(1700, () => {
            if (!api.alive) return;
            if (k >= L.tasks.length) { stopped = true; api.done([]); } else load();
          });
        }
      }

      root.addEventListener("click", (e) => {
        if (stopped) return;
        const a = e.target.closest("[data-act-k]");
        if (a) { act(a.dataset.actK); return; }
        const v = e.target.closest("[data-d]");
        if (v && root.contains(v)) {
          sel = { d: v.dataset.d, p: v.dataset.p || null };
          api.sound.play("pick");
          draw();
        }
      });
      load();
      return { destroy() { stopped = true; T.clear(); if (menu) menu.close(); } };
    },
  };
})();
