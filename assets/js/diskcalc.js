// Урок 7: калькулятор «сколько гигабайт покажет Windows». <div data-dk-calc>…</div>
(function () {
  function mount(box) {
    const inp = box.querySelector("[data-dk-in]");
    const unit = box.querySelector("[data-dk-u]");
    const out = box.querySelector("[data-dk-out]");
    function upd() {
      const bytes = Math.max(0, Number(inp.value) || 0) * Number(unit.value) * 1e9;
      const gib = bytes / 1073741824;
      const txt = gib >= 1024
        ? (Math.floor((gib / 1024) * 100) / 100).toString().replace(".", ",") + " ТБ"
        : Math.floor(gib) + " ГБ";
      out.textContent = txt + (bytes ? ` (на ${Math.round((1 - 1e9 / 1073741824) * 100)} % меньше цифр с коробки)` : "");
    }
    inp.addEventListener("input", upd);
    unit.addEventListener("change", upd);
    upd();
  }
  document.addEventListener("DOMContentLoaded", () => document.querySelectorAll("[data-dk-calc]").forEach(mount));
})();
