// Сезон 3, урок 11 «Windows, Linux, macOS, Android». Новые герои в assets/js/sprites-s3c.js:
// Пин (пингвин-админ Linux, союзник), Несовместим (кусок пазла: «этот файл не открывается на этом устройстве»),
// Рутокрад (вор root-прав и паролей, босс урока). Новый фон в assets/js/story.js: worlds (площадь четырёх миров;
// rut, red, ok) и term:linux.
//
// Выборы (localStorage «story-choices»):
//   l11-os    (win | android | apple | linux)   какой системой пользуешься чаще               (intro)
//   l11-sudo  (yes | ask | no)                  дать ли незнакомцу пароль администратора       (g1)
//   l11-apk   (install | check | no)            ставить ли «Ускоритель.apk» с сайта             (g2)
//   l11-liked (yes | meh | no)                  понравился ли урок                              (finale)
(function () {
  const S = (window.STORIES = window.STORIES || {});
  const CAST = {
    pin: { name: "Пин", sprite: "pin", x: 64, scale: 1.2, color: "#8fb4ff", voice: "pin" },
    nesov: { name: "Несовместим", sprite: "nesov", x: 80, scale: 1.25, color: "#c58bff", voice: "nesov" },
    rutok: { name: "Рутокрад", sprite: "rutok", x: 80, scale: 1.75, color: "#ff4dcf", voice: "rutok" },
    konsol: { name: "Консоль", sprite: "konsol", x: 46, scale: 1.25, color: "#5cff8a", voice: "konsol" },
    kernel: { name: "Кернел", sprite: "kernel", x: 50, scale: 1.3, color: "#5ff3ff", voice: "kernel" },
    klava: { name: "Клава", sprite: "klava", x: 54, scale: 1.15, color: "#6cc7ff", voice: "klava" },
    radik: { name: "Радик", sprite: "radik", x: 84, scale: 1.25, color: "#ff8a5c", voice: "radik" },
    kvant: { name: "Квант", sprite: "kvant", x: 44, scale: 1.05, color: "#ffb020", voice: "kvant" },
  };

  // Перед теорией 1: какие бывают ОС
  S["l11-intro"] = {
    title: "Четыре мира",
    cast: CAST,
    beats: [
      { bg: "worlds", title: { kicker: "Сезон 3 · серия 3", text: "Четыре мира", sub: "Драйверная улица. Площадь у городских ворот." } },
      { show: { bit: { x: 20, sprite: "bitHappy" }, konsol: { x: 40, sprite: "konsolHappy" } },
        say: "После победы над Удалятором Консоль ведёт класс к воротам Памятьвиля. За ними видны четыре огромных города." },
      { who: "konsol",
        say: "Наш город живёт в Windows. Но в мире есть и другие операционные системы. Смотрите: вон небоскрёб Windows, ледяная гора Linux, серебряная башня macOS и зелёный город-телефон Android." },
      { do: "radik enter right 84; radik as radikHappy", who: "radik",
        say: "Ого! А мой телефон из какого города? И почему моя игра с компьютера не ставится на телефон?" },
      { fx: "glitch", sfx: "glitch", do: "nesov enter right 76; nesov as nesovLaugh", who: "nesov", tone: "shout",
        say: "Потому что Я тут! Несовместим! «Этот файл не может быть открыт на этом устройстве». Хи-хи! Программы Windows не пустим на Mac, а Mac на Android!" },
      { do: "bit as bitShock", who: "bit", to: "reader",
        say: "Подожди, Несовместим. Сначала скажи: а какой системой пользуешься чаще всего ты?",
        choice: [
          { label: "Windows на компьютере", go: "o-win", value: "win" },
          { label: "Android на телефоне", go: "o-and", value: "android" },
          { label: "iPhone или Mac", go: "o-app", value: "apple" },
          { label: "Linux, я уже пробовал", go: "o-lin", value: "linux" },
        ],
        remember: "l11-os", after: "pin" },
      { label: "o-win", who: "konsol", goto: "pin",
        say: "Как и большинство компьютеров на Земле: Windows стоит примерно на семи компьютерах из десяти." },
      { label: "o-and", who: "konsol", goto: "pin",
        say: "Android самая массовая система вообще: на нём работают миллиарды телефонов. А внутри у него, сюрприз, ядро Linux." },
      { label: "o-app", who: "konsol", goto: "pin",
        say: "Техника Apple. macOS и iOS родственники, обе выросли из старой системы Unix." },
      { label: "o-lin", who: "konsol", goto: "pin", do: "konsol as konsolHappy",
        say: "Ого, ты уже наш человек! Тогда тебе понравится мой друг." },
      { label: "pin", fx: "sparks:pin", sfx: "bolt", do: "pin enter left 58; pin as pinHappy", who: "pin",
        say: "Привет! Я Пин, пингвин-админ из ледяного города Linux. Мой город почти не виден, но он держит на себе весь интернет: сайты, серверы, суперкомпьютеры." },
      { do: "nesov as nesovHurt", who: "pin",
        say: "А ты, Несовместим, не задавайся. Системы разные, но устроены похоже: ядро, драйверы, файлы, пользователи. Кто это понимает, тот договорится с любой." },
      { fx: "smoke:76", do: "nesov exit right", who: "nesov", tone: "shout",
        say: "Посмотрим! Я спрячусь в установщиках!" },
      { bg: "worlds:ok", fx: "warp", sfx: "warp", mood: "core", who: "pin", sign: "ЗАДАЧА: УЗНАТЬ ЧЕТЫРЕ МИРА",
        say: "Начнём с истории: откуда взялись все эти системы и чем они родня друг другу." },
    ],
  };

  // После игры 1, перед теорией 2: Linux
  S["l11-g1"] = {
    title: "В гостях у пингвина",
    cast: CAST,
    beats: [
      { bg: "term:linux", fx: "warp", sfx: "warp", show: { bit: { x: 20, sprite: "bit" }, pin: { x: 62, sprite: "pinHappy" } },
        say: "Пин приводит класс в свой терминал. Окно не чёрное, а тёмно-фиолетовое, а вместо C:\\ странная строчка: bit@ubuntu:~$" },
      { who: "bit",
        say: "А где диск C? Где буквы дисков?" },
      { who: "pin",
        say: "В Linux их нет! Всё растёт из одного корня, он называется просто косая черта: /. Твоя домашняя папка: /home/bit. А тильда ~ это её короткое имя." },
      { do: "konsol enter left 40; konsol as konsolShock", who: "konsol",
        say: "Погоди, а dir? Я набрал dir, и... ну, сработало, но как-то не так." },
      { who: "pin",
        say: "У нас говорят ls. Команды похожи, названия другие: ls вместо dir, cat вместо type, cp вместо copy. И регистр важен: Documents и documents это разные папки!" },
      { fx: "glitch", do: "rutok enter right 82; rutok as rutokLaugh", who: "rutok", tone: "whisper",
        say: "Пс-с-с, ученик... Хочешь установить крутую игру? Просто скажи мне пароль администратора. Я сам всё сделаю. Через sudo." },
      { who: "bit", to: "reader",
        say: "Незнакомец в плаще просит пароль администратора. Что делаем?",
        choice: [
          { label: "Скажу, он же поможет", go: "s-yes", value: "yes" },
          { label: "Спрошу, зачем ему пароль", go: "s-ask", value: "ask" },
          { label: "Нет! Пароль никому", go: "s-no", value: "no" },
        ],
        remember: "l11-sudo", after: "who" },
      { label: "s-yes", fx: "shake flash", sfx: "alarm", mood: "alarm", do: "rutok as rutokLaugh", who: "rutok", tone: "shout", goto: "who",
        say: "Ха-ха! С паролем администратора я могу ВСЁ: ставить свои программы, читать чужие файлы, стирать систему!" },
      { label: "s-ask", who: "rutok", goto: "who",
        say: "Зачем-зачем... Для красоты! Ну дай, жалко, что ли?" },
      { label: "s-no", do: "pin as pinHappy", who: "pin", goto: "who",
        say: "Правильно! Пароль администратора это ключ от всего компьютера. Его не говорят никому, даже очень вежливым." },
      { label: "who", mood: null, do: "pin as pinShock", who: "pin", tone: "shout",
        say: "Это Рутокрад! Root по-английски корень: так в Linux зовут главного пользователя, которому можно всё. Рутокрад охотится за правами root." },
      { fx: "smoke:82", do: "rutok exit right", who: "rutok",
        say: "Я ещё вернусь. В каждом мире есть свой главный ключ..." },
      { do: "pin as pinHappy", who: "pin", sign: "ЗАДАЧА: ПОЗНАКОМИТЬСЯ С LINUX",
        say: "Давайте разберёмся, что такое Linux, кто такой root, что делает sudo и почему программы у нас ставятся одной командой." },
    ],
  };

  // После игры 2, перед теорией 3: macOS, iOS, Android
  S["l11-g2"] = {
    title: "Ускоритель телефона",
    cast: CAST,
    beats: [
      { bg: "worlds", show: { radik: { x: 22, sprite: "radik" }, klava: { x: 44, sprite: "klava" } },
        say: "Класс выходит к зелёному городу Android. У Радика в руках телефон, и он чем-то очень доволен." },
      { do: "radik jump", who: "radik",
        say: "Смотрите! На сайте написано: «Ускоритель_PRO.apk. Ускорит телефон в 10 раз! Бесплатно!». Сейчас скачаю и поставлю." },
      { who: "klava",
        say: "А телефон пишет: «Ваш телефон не может устанавливать неизвестные приложения из этого источника». Странно." },
      { who: "bit", to: "reader",
        say: "Что посоветуешь Радику?",
        choice: [
          { label: "Разрешить и поставить", go: "a-inst", value: "install" },
          { label: "Сначала поискать это приложение в Google Play", go: "a-check", value: "check" },
          { label: "Не ставить совсем", go: "a-no", value: "no" },
        ],
        remember: "l11-apk", after: "reveal" },
      { label: "a-inst", fx: "shake flash", sfx: "alarm", mood: "alarm", bg: "worlds:red", do: "rutok enter right 82; rutok as rutokLaugh", who: "rutok", tone: "shout", goto: "reveal",
        say: "Установлено! «Ускоритель» просит доступ к SMS, контактам и камере... Спасибо, Радик! Теперь твой телефон немножко мой!" },
      { label: "a-check", who: "klava", goto: "reveal",
        say: "В Google Play такого приложения нет. Магазин проверяет программы, а файлы с сайтов не проверяет никто. Подозрительно." },
      { label: "a-no", who: "klava", goto: "reveal", do: "klava jump",
        say: "Правильно: «ускорить телефон в 10 раз» нельзя. Это обычная приманка." },
      { label: "reveal", mood: null, bg: "worlds", fx: "scan", do: "pin enter left 64; rutok as rutokHurt", who: "pin",
        say: "Файл .apk это установщик Android. А «неизвестный источник» это любой сайт кроме магазина. Android специально не даёт ставить их без спроса." },
      { who: "rutok", do: "rutok as rutok", tone: "whisper",
        say: "Ничего, у меня есть и другие фокусы. На Mac, на iPhone, везде..." },
      { fx: "smoke:82", do: "rutok exit right", who: "pin", sign: "ЗАДАЧА: УЗНАТЬ MACOS, IOS И ANDROID",
        say: "Тогда разберёмся с мирами Apple и Android: где они живут, откуда берут программы и как защищают телефон разрешениями." },
    ],
  };

  // После практики, перед теорией 4: совместимость и права
  S["l11-raid"] = {
    title: "Похититель корон",
    cast: CAST,
    beats: [
      { bg: "worlds:rut", fx: "rumble", sfx: "alarm", mood: "alarm", show: { bit: { x: 18, sprite: "bitShock" }, pin: { x: 38, sprite: "pinShock" } },
        say: "Над четырьмя городами гаснут золотые короны. Это права администратора: кто-то их ворует!" },
      { fx: "shock:rutok", do: "rutok enter right 80; rutok as rutokLaugh", who: "rutok", tone: "shout",
        say: "Я Рутокрад! Корона Windows: «Администратор». Корона Linux: root. Корона Android: «рут-доступ». Соберу все, и любой компьютер будет мой!" },
      { fx: "glitch", do: "nesov enter right 62; nesov as nesovLaugh", who: "nesov", tone: "shout",
        say: "А я ему помогаю! Пока вы спорите, какая система лучше, и не знаете, как одна дружит с другой, мы заберём всё!" },
      { do: "kernel enter left 56", who: "kernel",
        say: "Вместе вы не страшны. Каждая система защищает корону: Windows спрашивает «Разрешить изменения?», Linux просит пароль для sudo, Android спрашивает разрешения." },
      { who: "pin",
        say: "А совместимость решается: версия программы для своей системы, браузер, виртуальная машина, флешка в exFAT. Несовместим, ты просто не всё знаешь." },
      { fx: "boom:nesov", do: "nesov as nesovHurt; rutok as rutokHurt", who: "nesov",
        say: "Ай! Ладно-ладно. Встретимся в финальной битве!" },
      { fx: "smoke:80", do: "rutok exit right; nesov exit right", mood: null, bg: "worlds", who: "pin", sign: "ЗАДАЧА: НАУЧИТЬ СИСТЕМЫ ДРУЖИТЬ",
        say: "Последний рывок: почему программы не переходят из системы в систему, как это обойти и как беречь корону администратора." },
    ],
  };

  // Финал перед домашним заданием
  S["l11-finale"] = {
    title: "Мосты между мирами",
    cast: CAST,
    beats: [
      { bg: "worlds:ok", fx: "confetti", sfx: "fanfare", show: { bit: { x: 18, sprite: "bitHappy" }, pin: { x: 40, sprite: "pinHappy" }, konsol: { x: 62, sprite: "konsolHappy" }, kernel: { x: 82, sprite: "kernelHappy" } },
        say: "Рутокрад разбит, короны вернулись на башни. Между четырьмя городами встали радужные мосты." },
      { who: "pin",
        say: "Теперь вы знаете четыре мира: Windows, Linux, macOS и Android. Разные снаружи, похожие внутри: ядро, драйверы, файлы, пользователи и права." },
      { if: { "l11-sudo": "yes" }, who: "pin",
        say: "И помните, кто чуть не отдал Рутокраду пароль администратора? Больше никогда, договорились?" },
      { if: { "l11-apk": "install" }, who: "radik",
        say: "Я удалил «Ускоритель» и отозвал у него все разрешения. Больше никаких .apk с сайтов!" },
      { who: "konsol",
        say: "А ещё вы теперь говорите на двух языках команд: cmd и bash. dir и ls, type и cat, copy и cp." },
      { do: "bit jump", who: "bit", to: "reader",
        say: "Как тебе урок?",
        choice: [
          { label: "Супер, хочу попробовать Linux!", go: "l-yes", value: "yes" },
          { label: "Нормально", go: "l-meh", value: "meh" },
          { label: "Сложновато", go: "l-no", value: "no" },
        ],
        remember: "l11-liked", after: "end2" },
      { label: "l-yes", do: "pin as pinHappy", who: "pin", goto: "end2",
        say: "Ура! Linux можно попробовать, ничего не устанавливая: в песочнице на сайте или с флешки. Спроси у взрослых!" },
      { label: "l-meh", who: "pin", goto: "end2",
        say: "Честно! Пройди «Четыре рабочих стола» ещё раз: руки запоминают быстрее головы." },
      { label: "l-no", who: "pin", goto: "end2",
        say: "Четыре системы за один урок это много. Конспект для дома всё разложит по полочкам." },
      { label: "end2", bg: "worlds", who: "kvant", do: "kvant enter right 84",
        say: "Тик-так! А в следующий раз узнаем, как устроены приложения и игры: из чего они сделаны и почему им нужны обновления." },
    ],
  };
})();
