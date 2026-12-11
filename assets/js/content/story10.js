// Сезон 3, урок 10 «Файлы, пути, командная строка». Новые герои в assets/js/sprites-s3b.js:
// Консоль (живой терминал, союзник), Маскировщик (файл-подделка котик.jpg.exe), Удалятор (шредер, босс урока).
// Новые фоны в assets/js/story.js: files (зал файлового дерева; shred, mask), term (мир командной строки; red, ok).
//
// Выборы (localStorage «story-choices»):
//   l10-open (yes | look | no)       открыть ли «котик.jpg.exe»                  (intro)
//   l10-way  (map | ask | random)    как искать потерянный файл                   (g1)
//   l10-fear (brave | scared)        страшно ли в чёрном окне командной строки    (g2)
//   l10-liked (yes | meh | no)       понравился ли урок                           (finale)
(function () {
  const S = (window.STORIES = window.STORIES || {});
  const CAST = {
    konsol: { name: "Консоль", sprite: "konsol", x: 64, scale: 1.3, color: "#5cff8a", voice: "konsol" },
    maska: { name: "Маскировщик", sprite: "maska", x: 80, scale: 1.25, color: "#c58bff", voice: "maska" },
    udal: { name: "Удалятор", sprite: "udal", x: 80, scale: 1.9, color: "#ff6b6b", voice: "udal" },
    kernel: { name: "Кернел", sprite: "kernel", x: 50, scale: 1.3, color: "#5ff3ff", voice: "kernel" },
    kvant: { name: "Квант", sprite: "kvant", x: 44, scale: 1.05, color: "#ffb020", voice: "kvant" },
    radik: { name: "Радик", sprite: "radik", x: 84, scale: 1.25, color: "#ff8a5c", voice: "radik" },
    klava: { name: "Клава", sprite: "klava", x: 54, scale: 1.15, color: "#6cc7ff", voice: "klava" },
  };

  // Перед теорией 1: что такое файл
  S["l10-intro"] = {
    title: "Котик, который не котик",
    cast: CAST,
    beats: [
      { bg: "desktop", title: { kicker: "Сезон 3 · серия 2", text: "Котик, который не котик", sub: "Драйверная улица. Склады данных." } },
      { show: { bit: { x: 22, sprite: "bitHappy" }, klava: { x: 46, sprite: "klava" } },
        say: "После победы над Висяком класс отдыхает на рабочем столе. Клава листает «Загрузки»." },
      { who: "klava", do: "klava jump",
        say: "Ой, смотрите! Мне прислали «котик.jpg». Наверное, милый котик. Открою!" },
      { fx: "glitch", sfx: "glitch", bg: "files:mask", do: "maska enter right 78; maska as maskaLaugh", who: "maska", tone: "shout",
        say: "Хи-хи-хи! Я и есть котик! Ну, почти. Щёлкни по мне два раза, и узнаешь, какой я пушистый!" },
      { who: "bit", do: "bit as bitShock", to: "reader",
        say: "Подозрительный котик. Что сделаешь ты?",
        choice: [
          { label: "Открыть, это же котик!", go: "o-yes", value: "yes" },
          { label: "Сначала посмотреть свойства файла", go: "o-look", value: "look" },
          { label: "Не открывать и удалить", go: "o-no", value: "no" },
        ],
        remember: "l10-open", after: "reveal" },
      { label: "o-yes", fx: "shake flash", sfx: "alarm", mood: "alarm", who: "maska", tone: "shout", goto: "reveal",
        say: "Ха-ха! Двойной щелчок, и я запустился! Я же не картинка, я ПРОГРАММА!" },
      { label: "o-look", who: "bit", goto: "reveal", do: "bit as bitCool",
        say: "Правой кнопкой → «Свойства»... Тип файла: «Приложение». Какой же это котик?" },
      { label: "o-no", who: "klava", goto: "reveal",
        say: "Удалить правильно. Но как ты понял, что это не котик? Давай разберёмся." },
      { label: "reveal", fx: "scan", sfx: "bolt", mood: null, do: "konsol enter left 60; konsol as konsolAngry; maska as maskaHurt", who: "konsol", tone: "shout",
        say: "Стоп! Показать расширения! Вот твоё настоящее имя: котик.jpg<b>.exe</b>. Последнее расширение не врёт." },
      { fx: "smoke:78", do: "maska exit right", who: "maska", tone: "shout",
        say: "Раскусили! Ну ничего, у меня тысяча масок. Ещё встретимся!" },
      { do: "konsol as konsolHappy", who: "konsol",
        say: "Привет, я Консоль. Чёрное окно с мигающим курсором. Я знаю про каждый файл на этом диске. Хотите, покажу, как они устроены?" },
      { do: "bit as bitHappy", who: "bit",
        say: "Хотим! А что вообще такое файл?" },
      { bg: "files", fx: "warp", sfx: "warp", mood: "core", who: "konsol", sign: "ЗАДАЧА: ПОНЯТЬ, ЧТО ТАКОЕ ФАЙЛ",
        say: "Это зал файлового дерева. Внизу корень C:\\, наверху папки, на ветках файлы. Начнём с того, из чего состоит имя файла." },
    ],
  };

  // После игры 1, перед теорией 2: пути
  S["l10-g1"] = {
    title: "Потерянный реферат",
    cast: CAST,
    beats: [
      { bg: "files", show: { bit: { x: 22, sprite: "bit" }, konsol: { x: 70, sprite: "konsolHappy" } },
        say: "Маскировщик сбежал. Класс бродит по залу файлового дерева." },
      { fx: "shake", do: "radik enter right 84; radik as radikShock", who: "radik", tone: "shout",
        say: "Беда! Мой реферат пропал! Я его сохранил... куда-то. Там было 20 страниц!" },
      { do: "konsol as konsol", who: "konsol",
        say: "Файлы не пропадают просто так. У каждого есть адрес: путь. Как ты будешь искать?" },
      { who: "bit", to: "reader",
        say: "Как бы ты искал потерянный файл?",
        choice: [
          { label: "Пойду по папкам, как по карте", go: "w-map", value: "map" },
          { label: "Спрошу у Консоли путь", go: "w-ask", value: "ask" },
          { label: "Буду открывать всё подряд", go: "w-rnd", value: "random" },
        ],
        remember: "l10-way", after: "path" },
      { label: "w-map", who: "konsol", goto: "path", do: "konsol as konsolHappy",
        say: "Правильно: дерево папок и есть карта. Диск, потом папка, в ней папка, в ней файл." },
      { label: "w-ask", who: "konsol", goto: "path",
        say: "Спросить не стыдно. Я отвечу путём, а ты научишься его читать." },
      { label: "w-rnd", who: "konsol", goto: "path", do: "konsol as konsolShock",
        say: "Так можно искать до вечера! На диске сотни тысяч файлов. Нужна система." },
      { label: "path", fx: "scan", sign: "C:\\Users\\Радик\\Documents\\реферат.docx", who: "konsol",
        say: "Вот адрес реферата. Читаем слева направо: диск C, папка Users, папка Радика, Documents, и сам файл." },
      { do: "radik as radikHappy; radik jump", who: "radik",
        say: "Нашёлся! Он был в Documents, а я искал на рабочем столе!" },
      { who: "konsol", sign: "ЗАДАЧА: НАУЧИТЬСЯ ЧИТАТЬ И ПИСАТЬ ПУТИ",
        say: "Путь это адрес файла. Сейчас научимся читать полные и относительные пути. И узнаем, что значат две точки «..»." },
    ],
  };

  // После игры 2, перед теорией 3: командная строка
  S["l10-g2"] = {
    title: "Чёрное окно",
    cast: CAST,
    beats: [
      { bg: "term", fx: "warp", sfx: "warp", show: { bit: { x: 22, sprite: "bit" }, konsol: { x: 66, sprite: "konsol" } },
        say: "Консоль приводит класс в свой дом: чёрный экран, зелёные буквы, мигающий курсор." },
      { do: "bit as bitShock", who: "bit",
        say: "Тут нет ни кнопок, ни значков. Как этим пользоваться?" },
      { do: "konsol as konsolHappy", who: "konsol",
        say: "Словами! Пишешь команду, жмёшь Enter, я выполняю. Так управляли компьютерами до окон, и так до сих пор работают сисадмины." },
      { do: "kernel enter left 46", who: "kernel",
        say: "Подтверждаю. Серверы, на которых живут сайты, часто вообще без экрана. Только командная строка." },
      { who: "bit", to: "reader",
        say: "А тебе как, страшно в чёрном окне?",
        choice: [
          { label: "Нет, выглядит как в фильмах про хакеров!", go: "f-brave", value: "brave" },
          { label: "Немного страшно что-то сломать", go: "f-scared", value: "scared" },
        ],
        remember: "l10-fear", after: "cmd" },
      { label: "f-brave", who: "konsol", goto: "cmd", do: "konsol as konsolHappy",
        say: "Хакеры в фильмах печатают ерунду. А мы будем печатать настоящие команды." },
      { label: "f-scared", who: "konsol", goto: "cmd",
        say: "Бояться правильно, но немножко. Команды dir и cd ничего не ломают. Опасные я покажу отдельно." },
      { label: "cmd", fx: "sparks:konsol", sign: "C:\\Users\\Бит> dir", who: "konsol",
        say: "Первая команда: dir. Покажет, что лежит в папке. Вторая: cd. Перенесёт в другую папку." },
      { fx: "shake", sfx: "alarm", bg: "term:red", mood: "alarm", who: "udal", name: "??? (из динамика)", tone: "shout",
        say: "Хрум... хрум... del... *.* ... Скоро я доберусь до ваших файлов..." },
      { mood: null, bg: "term", do: "konsol as konsolAngry", who: "konsol", sign: "ЗАДАЧА: ОСВОИТЬ КОМАНДНУЮ СТРОКУ",
        say: "Слышали? Это Удалятор. Быстрее учимся: кто владеет командной строкой, тот спасёт файлы." },
    ],
  };

  // После практики, перед теорией 4: опасные команды
  S["l10-raid"] = {
    title: "Удалятор",
    cast: CAST,
    beats: [
      { bg: "files:shred", fx: "rumble", sfx: "alarm", mood: "alarm", show: { bit: { x: 20, sprite: "bitShock" }, konsol: { x: 42, sprite: "konsolShock" } },
        say: "Зал файлового дерева дрожит. Сверху сыплются бумажные ленточки." },
      { fx: "shock:udal", do: "udal enter right 80; udal as udalLaugh", who: "udal", tone: "shout",
        say: "Я УДАЛЯТОР! Я набираю del, и файлы исчезают. Не в Корзину, а навсегда! Хрум-хрум!" },
      { who: "bit", tone: "shout",
        say: "Навсегда?! А как же Корзина?" },
      { do: "konsol as konsolAngry", who: "konsol",
        say: "Корзина есть только у Проводника. Удалил мышкой, и файл полежит в Корзине. А del в командной строке удаляет сразу, мимо неё." },
      { fx: "boom:udal", do: "udal shake; udal as udalHurt", who: "kernel", name: "Кернел (издалека)",
        say: "Держитесь! Есть защита: бэкап, права на файлы и голова на плечах. Перед del всегда смотри dir!" },
      { do: "udal as udal", who: "udal",
        say: "Посмотрим, как вы запоёте в финальной битве! Хрум!" },
      { fx: "smoke:80", do: "udal exit right", mood: null, bg: "files", who: "konsol", sign: "ЗАДАЧА: НАУЧИТЬСЯ НЕ ТЕРЯТЬ ФАЙЛЫ",
        say: "Ушёл копить злость. Давайте разберём опасные команды, звёздочки, Корзину и бэкапы. Тогда он нам ничего не сделает." },
    ],
  };

  // Финал перед домашним заданием
  S["l10-finale"] = {
    title: "Бэкап спасает всех",
    cast: CAST,
    beats: [
      { bg: "term:ok", fx: "confetti", sfx: "fanfare", show: { bit: { x: 22, sprite: "bitHappy" }, konsol: { x: 50, sprite: "konsolHappy" }, kernel: { x: 76, sprite: "kernelHappy" } },
        say: "Удалятор разлетелся на бумажные ленточки. Все файлы целы, бэкап лежит на диске D:." },
      { who: "konsol",
        say: "Теперь вы знаете: имя и расширение, пути, папки, команды dir, cd, mkdir, copy, move, ren, del. И главное: не верь имени, верь расширению." },
      { who: "kernel",
        say: "А я напоминаю: Маскировщик ещё бегает. Включите дома показ расширений, вместе со взрослыми." },
      { do: "bit jump", who: "bit", to: "reader",
        say: "Как тебе урок?",
        choice: [
          { label: "Супер, хочу ещё командную строку!", go: "l-yes", value: "yes" },
          { label: "Нормально", go: "l-meh", value: "meh" },
          { label: "Сложновато", go: "l-no", value: "no" },
        ],
        remember: "l10-liked", after: "end2" },
      { label: "l-yes", do: "konsol as konsolHappy", who: "konsol", goto: "end2",
        say: "Ура! Дома открой cmd и попробуй dir и tree. Только del без взрослых не трогай." },
      { label: "l-meh", who: "konsol", goto: "end2",
        say: "Честно! Пройди игры ещё раз: команды запоминаются руками." },
      { label: "l-no", who: "konsol", goto: "end2",
        say: "Командная строка у всех сначала сложная. Конспект урока поможет: там всё по шагам." },
      { label: "end2", bg: "desktop", who: "kvant", do: "kvant enter right 84",
        say: "Тик-так! А на следующем уроке поговорим про разные ОС: Windows, Linux, macOS и Android. У каждой свои пути и свои команды!" },
    ],
  };
})();
