// Сезон 3, урок 12 «Как устроены приложения и игры» (финал сезона). Новые герои в assets/js/sprites-s3d.js:
// Джой (робот-геймпад, игродел, союзник), Нетфайл (призрак потерянного файла: «не найден MSVCP140.dll»),
// Лагозавр (пиксельный динозавр лагов и вылетов, босс). Новый фон в assets/js/story.js: arcade (студия Джоя; lag, ok).
//
// Выборы (localStorage «story-choices»):
//   l12-game  (craft | shoot | race | puzzle)   любимый жанр игр                               (intro)
//   l12-dll   (site | official | reinstall)     где взять пропавшую DLL                         (g1)
//   l12-boost (yes | check | no)                ставить ли «FPS Booster x10»                    (g2)
//   l12-liked (yes | meh | no)                  понравился ли урок                              (finale)
(function () {
  const S = (window.STORIES = window.STORIES || {});
  const CAST = {
    joy: { name: "Джой", sprite: "joy", x: 64, scale: 1.2, color: "#9aa6ff", voice: "joy" },
    netf: { name: "Нетфайл", sprite: "netf", x: 80, scale: 1.2, color: "#dfe6f0", voice: "netf" },
    lagoz: { name: "Лагозавр", sprite: "lagoz", x: 80, scale: 1.8, color: "#8fe388", voice: "lagoz" },
    pin: { name: "Пин", sprite: "pin", x: 46, scale: 1.2, color: "#8fb4ff", voice: "pin" },
    konsol: { name: "Консоль", sprite: "konsol", x: 46, scale: 1.25, color: "#5cff8a", voice: "konsol" },
    kernel: { name: "Кернел", sprite: "kernel", x: 50, scale: 1.3, color: "#5ff3ff", voice: "kernel" },
    klava: { name: "Клава", sprite: "klava", x: 54, scale: 1.15, color: "#6cc7ff", voice: "klava" },
    radik: { name: "Радик", sprite: "radik", x: 84, scale: 1.25, color: "#ff8a5c", voice: "radik" },
    kvant: { name: "Квант", sprite: "kvant", x: 44, scale: 1.05, color: "#ffb020", voice: "kvant" },
  };

  // Перед теорией 1: из чего сделана программа
  S["l12-intro"] = {
    title: "Студия Джоя",
    cast: CAST,
    beats: [
      { bg: "arcade", title: { kicker: "Сезон 3 · серия 4 · финал сезона", text: "Студия Джоя", sub: "Драйверная улица, дом 12. Подвал, где делают игры." } },
      { show: { bit: { x: 20, sprite: "bitHappy" }, pin: { x: 40, sprite: "pinHappy" } },
        say: "Пин ведёт класс на конец Драйверной улицы. Из подвала доносится пиканье: там светятся игровые автоматы и огромный экран." },
      { who: "pin",
        say: "Знакомьтесь, мой друг. Он живёт во всех четырёх мирах сразу, потому что делает игры для всех систем." },
      { fx: "sparks:joy", sfx: "bolt", do: "joy enter right 64; joy as joyHappy", who: "joy",
        say: "Привет! Я Джой, игродел. Наполовину робот, наполовину геймпад. Каждая игра, в которую вы играли, сделана из тех же кирпичиков, что и любая программа." },
      { do: "radik enter right 84; radik as radikHappy", who: "radik",
        say: "Игра это же просто один файл, который скачал и запустил. Разве нет?" },
      { who: "joy",
        say: "Ха! Открой папку любой игры: там тысячи файлов. Код, библиотеки, картинки, звуки, уровни, настройки. А твои сохранения вообще лежат в другой папке." },
      { who: "joy", to: "reader",
        say: "Кстати, а какие игры ты любишь больше всего?",
        choice: [
          { label: "Строить и выживать", go: "g-craft", value: "craft" },
          { label: "Стрелялки и битвы", go: "g-shoot", value: "shoot" },
          { label: "Гонки", go: "g-race", value: "race" },
          { label: "Головоломки", go: "g-puzzle", value: "puzzle" },
        ],
        remember: "l12-game", after: "boo" },
      { label: "g-craft", who: "joy", goto: "boo",
        say: "Миры из кубиков! Там каждый блок это данные, а мир сохраняется в файлы региона на диске. Сегодня увидишь, где они лежат." },
      { label: "g-shoot", who: "joy", goto: "boo",
        say: "Там важны два числа: FPS и пинг. К концу урока ты будешь знать, чем они отличаются." },
      { label: "g-race", who: "joy", goto: "boo",
        say: "Гонки! Наш учебный пример сегодня как раз гоночная игра PixelRace." },
      { label: "g-puzzle", who: "joy", goto: "boo",
        say: "Головоломки любят игроделы: у них самый чистый игровой цикл. Скоро соберёшь свой." },
      { label: "boo", fx: "glitch", sfx: "glitch", bg: "arcade:lag", do: "netf enter right 80; netf as netfLaugh", who: "netf", tone: "shout",
        say: "Бу-у-у! Я Нетфайл! «Не найден файл MSVCP140.dll»! «Текстура не найдена»! Утащу из игры один файлик, и она не запустится, хи-хи!" },
      { do: "bit as bitShock", who: "bit",
        say: "Один файлик? Из тысячи? И всё сломается?" },
      { mood: null, bg: "arcade", do: "joy as joyShock", who: "joy",
        say: "Если это нужный файл, да. Поэтому надо знать, из чего сделана программа и где живёт каждая её часть." },
      { fx: "smoke:80", do: "netf exit right; joy as joyHappy", who: "joy", sign: "ЗАДАЧА: РАЗОБРАТЬ ПРОГРАММУ НА ЧАСТИ",
        say: "Начнём с вскрытия! Посмотрим, что лежит внутри игры, что делает установщик и куда программа прячет твои настройки." },
    ],
  };

  // После игры 1, перед теорией 2: запуск, библиотеки, ошибки
  S["l12-g1"] = {
    title: "Пропавшая библиотека",
    cast: CAST,
    beats: [
      { bg: "arcade", show: { bit: { x: 20, sprite: "bit" }, joy: { x: 62, sprite: "joy" }, klava: { x: 40, sprite: "klava" } },
        say: "Клава запускает новую игру, и вместо заставки выскакивает серое окошко с ошибкой." },
      { who: "klava",
        say: "«Не удаётся продолжить выполнение кода, поскольку система не обнаружила MSVCP140.dll». Что это вообще?" },
      { fx: "glitch", do: "netf enter right 80; netf as netfLaugh", who: "netf", tone: "shout",
        say: "Это я спрятал! Без этой библиотеки игра как машина без колёс. Хи-хи!" },
      { who: "joy", to: "reader",
        say: "Где правильно взять пропавшую библиотеку?",
        choice: [
          { label: "Скачать msvcp140.dll с первого сайта в поиске", go: "d-site", value: "site" },
          { label: "Поставить официальный пакет Microsoft Visual C++", go: "d-off", value: "official" },
          { label: "Переустановить игру", go: "d-re", value: "reinstall" },
        ],
        remember: "l12-dll", after: "ok" },
      { label: "d-site", fx: "shake flash", sfx: "alarm", mood: "alarm", bg: "arcade:lag", do: "netf as netfLaugh", who: "netf", tone: "shout", goto: "ok",
        say: "Отличный выбор! На сайте «dll-free-download» лежит моя личная dll. Старая, чужая и с маленьким сюрпризом внутри!" },
      { label: "d-off", do: "joy as joyHappy", who: "joy", goto: "ok",
        say: "Правильно! MSVCP140.dll входит в пакет Microsoft Visual C++ Redistributable. Его берут на сайте Microsoft, он ставит все нужные библиотеки сразу." },
      { label: "d-re", who: "joy", goto: "ok",
        say: "Иногда помогает: многие игры при установке ставят и свои библиотеки. Но надёжнее поставить официальный пакет Microsoft Visual C++." },
      { label: "ok", mood: null, bg: "arcade", fx: "boom:netf", do: "netf as netfHurt", who: "kernel",
        say: "Это мой участок. Когда программа запускается, я, ядро, гружу её в память и подтягиваю все библиотеки, которые она просит. Нет библиотеки, и я не могу продолжить." },
      { fx: "smoke:80", do: "netf exit right", who: "joy", sign: "ЗАДАЧА: УЗНАТЬ, КАК ЗАПУСКАЕТСЯ ПРОГРАММА",
        say: "Давайте посмотрим по шагам, что происходит после двойного щелчка. И научимся читать ошибки: в каждой написано, как её лечить." },
    ],
  };

  // После игры 2, перед теорией 3: как устроена игра
  S["l12-g2"] = {
    title: "Ускоритель кадров",
    cast: CAST,
    beats: [
      { bg: "arcade", show: { radik: { x: 22, sprite: "radik" }, joy: { x: 60, sprite: "joyHappy" } },
        say: "Радик играет в гонки на старом ноутбуке. Машинка дёргается, как в слайд-шоу." },
      { who: "radik",
        say: "Пятнадцать FPS! А в рекламе написано: «FPS Booster x10. Удесятерит кадры одной кнопкой!». Ставлю?" },
      { who: "joy", to: "reader",
        say: "Что скажешь Радику?",
        choice: [
          { label: "Ставь, хуже не будет", go: "b-yes", value: "yes" },
          { label: "Сначала посмотри настройки графики в игре", go: "b-check", value: "check" },
          { label: "Не ставь, это обман", go: "b-no", value: "no" },
        ],
        remember: "l12-boost", after: "roar" },
      { label: "b-yes", fx: "shake", sfx: "alarm", who: "radik", goto: "roar",
        say: "Поставил... Ой. Теперь 9 FPS, а вентилятор воет, как самолёт." },
      { label: "b-check", do: "joy as joyHappy", who: "joy", goto: "roar",
        say: "Вот это по-игроделовски! Тени с «Ультра» на «Средние», и уже 35 FPS. Никаких чудо-программ." },
      { label: "b-no", who: "joy", goto: "roar",
        say: "Верно. Программа не может сделать видеокарту быстрее. Такие «ускорители» обычно сами грузят компьютер." },
      { label: "roar", fx: "rumble", sfx: "alarm", mood: "alarm", bg: "arcade:lag", do: "lagoz enter right 80; lagoz as lagozLaugh", who: "lagoz", tone: "shout",
        say: "Р-Р-Р-ЛАГ! Я Лагозавр! Я ем кадры на завтрак и пинг на обед! Это я сижу внутри «ускорителей»!" },
      { do: "joy as joyShock", who: "joy",
        say: "Лагозавр! Он питается всем, что тормозит игры. Чтобы его победить, надо понимать, как игра рисует кадр." },
      { fx: "smoke:80", mood: null, bg: "arcade", do: "lagoz exit right; joy as joyHappy", who: "joy", sign: "ЗАДАЧА: ПОНЯТЬ, КАК УСТРОЕНА ИГРА",
        say: "Движок, кадры, FPS, видеокарта, текстуры, системные требования. Поехали!" },
    ],
  };

  // После практики, перед теорией 4: онлайн, обновления, безопасность
  S["l12-raid"] = {
    title: "Атака лагов",
    cast: CAST,
    beats: [
      { bg: "arcade:lag", fx: "rumble", sfx: "alarm", mood: "alarm", show: { bit: { x: 18, sprite: "bitShock" }, joy: { x: 38, sprite: "joyShock" } },
        say: "Экраны студии рвутся на полосы. Счётчик пишет: FPS 7, пинг 900. Онлайн-матч класса превращается в кашу." },
      { fx: "shock:lagoz", do: "lagoz enter right 80; lagoz as lagozLaugh", who: "lagoz", tone: "shout",
        say: "Лаг-лаг-лаг! Ваши враги телепортируются, ваши выстрелы опаздывают! И это я ещё не трогал вашу видеокарту!" },
      { do: "netf enter right 62; netf as netfLaugh", who: "netf", tone: "shout",
        say: "А я раздаю «бесплатные робуксы» и «читы на бессмертие»! Скачайте, введите пароль, хи-хи!" },
      { do: "pin enter left 58", who: "pin",
        say: "Стоп. Телепортирующиеся враги это не FPS, это пинг: данные идут до сервера и обратно слишком долго. Компьютер тут ни при чём." },
      { who: "joy",
        say: "А «бесплатная валюта» и читы это ловушки для аккаунтов. Сейчас всё объясню, и мы будем готовы к битве." },
      { fx: "boom:netf", do: "netf as netfHurt; lagoz as lagozHurt", who: "netf",
        say: "Ай! Ладно! Встретимся в финальной битве!" },
      { fx: "smoke:80", do: "lagoz exit right; netf exit right", mood: null, bg: "arcade", who: "joy", sign: "ЗАДАЧА: ОНЛАЙН, ОБНОВЛЕНИЯ, БЕЗОПАСНОСТЬ",
        say: "Последний рывок: сервер и пинг, патчи и лаунчеры, моды и читы, и как не потерять аккаунт." },
    ],
  };

  // Финал перед домашним заданием и экзаменом сезона
  S["l12-finale"] = {
    title: "Шестьдесят кадров",
    cast: CAST,
    beats: [
      { bg: "arcade:ok", fx: "confetti", sfx: "fanfare", show: { bit: { x: 16, sprite: "bitHappy" }, joy: { x: 36, sprite: "joyHappy" }, pin: { x: 56, sprite: "pinHappy" }, konsol: { x: 76, sprite: "konsolHappy" } },
        say: "Лагозавр рассыпался на пиксели. Экраны студии показывают ровные 60 FPS, а с потолка сыплются золотые монетки." },
      { who: "joy",
        say: "Теперь вы знаете, что внутри любой программы: код, библиотеки, ресурсы, настройки и данные. А игра это всё то же самое плюс цикл, который крутится 60 раз в секунду." },
      { if: { "l12-dll": "site" }, who: "joy",
        say: "И никаких DLL с подозрительных сайтов, договорились? Только официальные пакеты." },
      { if: { "l12-boost": "yes" }, who: "radik",
        say: "Я удалил «FPS Booster». Снизил тени, закрыл браузер, и стало 40 FPS. Честно!" },
      { do: "kernel enter right 88", who: "kernel",
        say: "Это был последний урок третьего сезона. ОС, файлы, четыре мира, приложения. Вы прошли путь от ядра до игр." },
      { do: "bit jump", who: "bit", to: "reader",
        say: "Как тебе урок?",
        choice: [
          { label: "Супер, хочу делать игры!", go: "l-yes", value: "yes" },
          { label: "Нормально", go: "l-meh", value: "meh" },
          { label: "Сложновато", go: "l-no", value: "no" },
        ],
        remember: "l12-liked", after: "end2" },
      { label: "l-yes", do: "joy as joyHappy", who: "joy", goto: "end2",
        say: "Ура! Игры делают в движках: Godot бесплатный, Scratch для начала. Когда-нибудь твоя игра будет у меня в студии!" },
      { label: "l-meh", who: "joy", goto: "end2",
        say: "Пройди «Собери игру» ещё раз: когда сам укладываешь кадр в бюджет, всё становится понятно." },
      { label: "l-no", who: "joy", goto: "end2",
        say: "Тут много нового. Конспект для дома разложит всё по шагам." },
      { label: "end2", bg: "arcade", who: "kvant", do: "kvant enter right 84", sign: "ВПЕРЕДИ: ЭКЗАМЕН СЕЗОНА 3",
        say: "Тик-так! Впереди экзамен по урокам 9–12, а потом сезон 4: как из нулей и единиц получается картинка на экране." },
    ],
  };
})();
