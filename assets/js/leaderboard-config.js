// Рейтинг класса. Учитель вставляет сюда URL веб-приложения Apps Script (см. tools/leaderboard.gs):
//   window.LEADERBOARD_URL = "https://script.google.com/macros/s/…/exec";
// Пока пусто, рейтинг работает только на этом устройстве (свои рекорды).
// URL не секрет: записать очки можно только с PIN ученика, а PIN живут только в Google Таблице.
window.LEADERBOARD_URL = "https://script.google.com/macros/s/AKfycbyfBD-uV4zO6oodTdFYmHOJ8ZIoMTN5Pak0iubrRveneEl3yOg5OkSrH2ewBC-T2Ew2/exec";

// Игры Луна-парка в городе (fun-stack, fun-run, fun-snake, fun-whack, fun-catch) живут в assets/js/city/fun.js,
// на сервере это «урок» fun (tools/leaderboard.gs). Сюда их не добавляем: памятник считает только уроки.
// Игры уроков для вкладок рейтинга (id как в Arena.data и в MAX_SCORE в tools/leaderboard.gs).
window.LEADERBOARD_GAMES = {
  l05: [
    { id: "l05-compat", title: "Совместимость" },
    { id: "l05-build", title: "Сборка" },
    { id: "l05-fix", title: "Диагностика" },
  ],
  l06: [
    { id: "l06-boot", title: "Загрузка" },
    { id: "l06-guard", title: "Secure Boot" },
    { id: "l06-uefi", title: "UEFI" },
    { id: "l06-boss", title: "Босс" },
  ],
  l07: [
    { id: "l07-units", title: "Гигабайты" },
    { id: "l07-fs", title: "Файловые системы" },
    { id: "l07-layout", title: "Разметка" },
    { id: "l07-boss", title: "Босс" },
  ],
  l08: [
    { id: "l08-pick", title: "Какая Windows" },
    { id: "l08-setup", title: "Установщик" },
    { id: "l08-drivers", title: "Драйверы" },
    { id: "l08-boss", title: "Босс" },
  ],
  l09: [
    { id: "l09-layers", title: "Слои ОС" },
    { id: "l09-sched", title: "Планировщик" },
    { id: "l09-tasks", title: "Диспетчер задач" },
    { id: "l09-boss", title: "Босс" },
  ],
  l10: [
    { id: "l10-ext", title: "Маскировщик" },
    { id: "l10-paths", title: "Лабиринт путей" },
    { id: "l10-term", title: "Терминал" },
    { id: "l10-boss", title: "Босс" },
  ],
  l11: [
    { id: "l11-os", title: "Несовместим" },
    { id: "l11-bash", title: "Терминал Linux" },
    { id: "l11-desk", title: "Рабочие столы" },
    { id: "l11-boss", title: "Босс" },
  ],
  l12: [
    { id: "l12-app", title: "Нетфайл" },
    { id: "l12-loop", title: "Собери игру" },
    { id: "l12-pc", title: "Доктор игр" },
    { id: "l12-boss", title: "Босс" },
  ],
};
