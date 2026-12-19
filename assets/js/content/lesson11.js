// Урок 11 «Windows, Linux, macOS, Android»: четыре игры, все разные.
//   l11-os    «Битва с Несовместимом»   (osbattle: угадай систему, чей установщик, нарезка, паспорта систем, комбо)
//   l11-bash  «Терминал Linux»          (terminal со shell: "bash": ls, cd, sudo apt, chmod, скрипты)
//   l11-desk  «Четыре рабочих стола»    (osdesk: живые макеты Windows, Android, macOS, Ubuntu)
//   l11-boss  «Рутокрад»                (osbattle: меню, телефон и терминал внутри битвы, нарезка, комбо)
(function () {
  const A = (window.Arena = window.Arena || {});
  A.data = A.data || {};

  // ---------- Герои и враги ----------
  const PIN = { name: "Пин", sprite: "pin" };
  const NESOV = { name: "Несовместим", sprite: "nesov", hurt: "nesovHurt", laugh: "nesovLaugh",
    laughs: ["Не откроется, хи-хи!", "Не та система!", "Формат не поддерживается!", "Я тут ни к чему не подхожу!"], ouches: ["Ой, подошёл!", "Совместилось!", "Ай!"] };
  const RUTOK = { name: "Рутокрад", sprite: "rutok", hurt: "rutokHurt", laugh: "rutokLaugh", scale: 1.1,
    laughs: ["Дай пароль, а?", "sudo мне, sudo!", "Корона моя!", "Разрешить всё? Жми «Да»!"], ouches: ["Доступ запрещён?!", "Мой ключ!", "Ай, права отозвали!"] };

  // ---------- Игра 1: Битва с Несовместимом ----------
  const WIN = { id: "win", label: "🪟 Windows", sub: "Microsoft", color: "#6cc7ff" };
  const LIN = { id: "lin", label: "🐧 Linux", sub: "Ubuntu и другие", color: "#ffe066" };
  const MAC = { id: "mac", label: "🍏 macOS / iOS", sub: "Apple", color: "#e6e9ef" };
  const AND = { id: "and", label: "🤖 Android", sub: "Google", color: "#5cff8a" };
  const CLUES = [
    { t: "Кнопка «Пуск», Проводник и диск C:", ok: "win", why: "Пуск, Проводник и буквы дисков это Windows." },
    { t: "Талисман пингвин, бесплатная, сотни дистрибутивов", ok: "lin", why: "Linux бесплатный, а дистрибутивов (Ubuntu, Mint, Debian…) сотни." },
    { t: "Finder и Dock внизу экрана", ok: "mac", why: "Finder это «Проводник» macOS, а Dock панель с программами." },
    { t: "Магазин Google Play и установщики .apk", ok: "and", why: "Google Play и .apk это Android." },
    { t: "Ядро Windows NT, файл ntoskrnl.exe", ok: "win", why: "Ядро NT живёт в Windows с 1993 года." },
    { t: "Команды sudo apt install в терминале", ok: "lin", why: "apt это менеджер пакетов Ubuntu и Debian." },
    { t: "Клавиша ⌘ Command вместо Ctrl", ok: "mac", why: "На Mac копируют ⌘ + C, а не Ctrl + C." },
    { t: "Стоит примерно на 7 телефонах из 10", ok: "and", why: "Android самая массовая мобильная система." },
    { t: "Почти все серверы интернета и все суперкомпьютеры", ok: "lin", why: "Все 500 самых мощных суперкомпьютеров мира работают на Linux." },
    { t: "Работает только на компьютерах одной фирмы", ok: "mac", why: "macOS лицензия разрешает ставить только на компьютеры Apple." },
    { t: "Ядро Linux внутри, а снаружи сервисы Google", ok: "and", why: "Android построен на ядре Linux." },
    { t: "Обновления приходят через «Центр обновления»", ok: "win", why: "Windows Update, «Центр обновления Windows»." },
    { t: "Придумал финский студент Линус в 1991 году", ok: "lin", why: "Линус Торвальдс написал ядро Linux «просто как хобби»." },
    { t: "Программы ставятся из .dmg перетаскиванием в «Программы»", ok: "mac", why: ".dmg это образ диска macOS." },
  ];
  const INSTALLERS = [
    { t: "setup<b>.exe</b>", ok: "win", why: ".exe программа или установщик Windows." },
    { t: "office<b>.msi</b>", ok: "win", why: ".msi установщик Windows Installer." },
    { t: "game<b>.deb</b>", ok: "lin", why: ".deb пакет Debian и Ubuntu." },
    { t: "editor<b>.rpm</b>", ok: "lin", why: ".rpm пакет Fedora и Red Hat." },
    { t: "app<b>.AppImage</b>", ok: "lin", why: "AppImage: программа Linux одним файлом." },
    { t: "Telegram<b>.dmg</b>", ok: "mac", why: ".dmg образ диска macOS." },
    { t: "Pages<b>.app</b>", ok: "mac", why: ".app это программа macOS (на самом деле папка)." },
    { t: "driver<b>.pkg</b>", ok: "mac", why: ".pkg установщик macOS." },
    { t: "game<b>.apk</b>", ok: "and", why: ".apk установщик Android." },
    { t: "app<b>.aab</b>", ok: "and", why: ".aab пакет, который разработчики отправляют в Google Play." },
  ];
  const NOT_ANDROID = [
    { t: "setup.exe", icon: "🪟", hit: true, why: "Windows-программа на Android не запустится." },
    { t: "Telegram.dmg", icon: "🍏", hit: true, why: ".dmg для Mac." },
    { t: "game.deb", icon: "🐧", hit: true, why: ".deb пакет Linux-компьютера, не телефона." },
    { t: "office.msi", icon: "🪟", hit: true, why: ".msi установщик Windows." },
    { t: "Pages.app", icon: "🍏", hit: true, why: "Программа macOS." },
    { t: "editor.rpm", icon: "🐧", hit: true, why: "Пакет Fedora." },
    { t: "чистка.bat", icon: "🪟", hit: true, why: "Команды cmd Windows." },
    { t: "game.apk", icon: "🤖", hit: false, why: "Установщик Android: подходит." },
    { t: "фото.jpg", icon: "🖼", hit: false, why: "Картинки открываются везде." },
    { t: "трек.mp3", icon: "🎵", hit: false, why: "Музыка играет везде." },
    { t: "учебник.pdf", icon: "📕", hit: false, why: "PDF открывается везде." },
    { t: "maps.apk", icon: "🤖", hit: false, why: "Android-приложение." },
    { t: "клип.mp4", icon: "🎬", hit: false, why: "Видео играет везде." },
  ];
  const PASSPORTS = [
    { say: "Несовместим затесался в компанию дистрибутивов Linux. Кто тут чужой?", why: "Ubuntu, Mint и Debian работают на ядре Linux. У Windows ядро своё, NT.",
      mates: [
        { name: "Windows 11", icon: "🪟", path: "ядро: Windows NT", pub: "Ядро NT, Microsoft, платная лицензия", fake: true },
        { name: "Ubuntu", icon: "🐧", path: "ядро: Linux 6.8", pub: "Ядро Linux, Canonical, бесплатно", why: "Ubuntu: дистрибутив Linux." },
        { name: "Linux Mint", icon: "🐧", path: "ядро: Linux 6.8", pub: "Ядро Linux, основан на Ubuntu", why: "Mint: Linux для новичков." },
        { name: "Debian", icon: "🐧", path: "ядро: Linux 6.1", pub: "Ядро Linux, сообщество, с 1993 года", why: "Debian: дедушка Ubuntu." },
      ] },
    { say: "Кто из них НЕ мобильная система, а компьютерная?", why: "Android и iOS для телефонов. macOS для компьютеров Mac, на iPhone её нет.",
      mates: [
        { name: "macOS", icon: "💻", path: "для: MacBook, iMac", pub: "Компьютеры Apple, Finder, Dock", fake: true },
        { name: "Android", icon: "🤖", path: "для: телефоны, планшеты", pub: "Ядро Linux, Google Play", why: "Мобильная система." },
        { name: "iOS", icon: "📱", path: "для: iPhone", pub: "Родня macOS, App Store", why: "Мобильная система Apple." },
        { name: "HarmonyOS", icon: "📱", path: "для: телефоны Huawei", pub: "Система Huawei", why: "Тоже мобильная." },
      ] },
    { say: "Какая система НЕ из семьи Unix?", why: "macOS (ядро XNU) и Linux с Android наследники идей Unix. Windows выросла из своей ветки: DOS и NT.",
      mates: [
        { name: "Windows", icon: "🪟", path: "предки: MS-DOS, Windows NT", pub: "Свой путь: \\ и буквы дисков", fake: true },
        { name: "macOS", icon: "🍏", path: "предки: Unix, BSD, NeXTSTEP", pub: "Сертифицированный UNIX", why: "macOS настоящий Unix." },
        { name: "Linux", icon: "🐧", path: "предки: идеи Unix", pub: "Unix-подобная система", why: "Linux «как Unix», но написан заново." },
        { name: "Android", icon: "🤖", path: "предки: ядро Linux", pub: "Внутри Linux", why: "Android стоит на Linux." },
      ] },
  ];
  const FIXES = [
    { t: "Игра есть только для Windows, а у тебя Mac", ok: "vm", why: "Можно запустить Windows в виртуальной машине (или поискать версию для Mac)." },
    { t: "Нужно попробовать Linux, не удаляя Windows", ok: "vm", why: "Виртуальная машина (VirtualBox) или Live-флешка: Linux поработает, не трогая Windows." },
    { t: "Документ надо открыть и на Android, и на Mac, и на Windows", ok: "web", why: "Облачный редактор в браузере (Google Документы, Office Online) работает везде." },
    { t: "Telegram нужен на всех устройствах", ok: "port", why: "У Telegram есть версии для каждой системы: просто скачай свою." },
    { t: "Игра для Windows, а у друга Steam Deck на Linux", ok: "layer", why: "Proton (слой совместимости в Steam) переводит команды Windows на язык Linux." },
    { t: "Старая программа для Windows на Linux-компьютере", ok: "layer", why: "Wine: слой совместимости, запускает многие программы Windows в Linux." },
    { t: "Браузер Chrome нужен на Linux", ok: "port", why: "У Chrome и Firefox есть версии для Linux." },
    { t: "Проверить сайт на iPhone, но iPhone нет", ok: "vm", why: "Разработчики используют эмуляторы и виртуальные машины." },
  ];
  const VMOPT = { id: "vm", label: "🖥 Виртуальная машина", sub: "система в окне", color: "#6cc7ff" };
  const PORT = { id: "port", label: "📦 Версия для своей ОС", sub: "скачать свою", color: "#5cff8a" };
  const LAYER = { id: "layer", label: "🔁 Слой совместимости", sub: "Wine, Proton", color: "#ffe066" };
  const WEB = { id: "web", label: "🌐 Браузер", sub: "веб-версия", color: "#c58bff" };

  A.data["l11-os"] = {
    kind: "osbattle",
    title: "Битва с Несовместимом",
    intro: "Несовместим это кусок пазла, который ни к чему не подходит: «Этот файл не может быть открыт на этом устройстве». Пошаговый бой: узнай систему по приметам, разложи установщики по мирам, поруби несовместимые файлы, проверь паспорта систем и найди способ подружить их. Пин объясняет каждый ход: жми «Дальше», когда прочитал.",
    gif: "think",
    lives: 5,
    passLevel: 3,
    battle: { ally: PIN, foe: NESOV },
    levels: [
      {
        name: "Кто есть кто",
        goal: "По примете узнай систему. Каждый верный ответ бьёт Несовместима.",
        brief: ["Четыре мира: Windows, Linux, macOS (и iOS) и Android.", "Отвечать можно клавишами 1–4. Каждый третий верный ответ даёт суперудар."],
        time: 150,
        foe: Object.assign({}, NESOV, { name: "Несовместим-малыш", scale: 0.9 }),
        talk: [["foe", "Хи-хи! Вы даже не отличите одну систему от другой!"], ["ally", "Я Пин, пингвин-админ. Отличим! У каждой системы свои приметы: значки, команды, магазин."]],
        phases: [{ type: "menu", task: "Какая это система?", attack: "загадывает примету", ask: "Что это за система?", opts: [WIN, LIN, MAC, AND], rounds: CLUES, count: 8, critEvery: 3 }],
      },
      {
        name: "Чей установщик?",
        goal: "Разложи установщики по системам, потом поруби всё, что не встанет на Android.",
        brief: ["У каждой системы свой формат программ: .exe и .msi у Windows, .deb и .rpm у Linux, .dmg и .app у Mac, .apk у Android.", "Картинки, музыка, видео и PDF открываются везде: их не руби."],
        time: 180,
        foe: NESOV,
        talk: [["foe", "Поставь setup.exe на телефон! Не ставится? Ха-ха!"], ["ally", "Конечно не ставится: .exe для Windows. Сейчас покажу, где чьё."]],
        phases: [
          { type: "menu", task: "Для какой системы установщик?", attack: "подсовывает файл", ask: "Смотри на расширение.", opts: [WIN, LIN, MAC, AND], rounds: INSTALLERS, count: 8, critEvery: 3 },
          { type: "slice", intro: "Ты с телефоном на Android. Несовместим бросает файлы! Руби те, что <b>не установятся на Android</b>: .exe, .msi, .bat, .dmg, .app, .deb, .rpm. Файлы .apk и обычные картинки, музыку, PDF не трогай.", task: "Руби несовместимое!", items: NOT_ANDROID, count: 12, share: 0.55, word: "срублено", go: "Руби!", legend: "Руби: .exe .msi .bat .dmg .app .deb .rpm. Не трогай: .apk .jpg .mp3 .pdf .mp4", clean: "Телефон чист: остались только .apk и файлы, которые открываются везде." },
        ],
      },
      {
        name: "Паспорт системы",
        goal: "Проверь паспорта систем и найди лишнюю в каждой компании.",
        brief: ["У каждой ОС есть ядро и «родословная».", "Linux-семья: Ubuntu, Mint, Debian, Android. Семья Apple: macOS, iOS. Windows сама по себе."],
        time: 200,
        foe: Object.assign({}, NESOV, { name: "Несовместим-шпион", tint: "hue-rotate(120deg)" }),
        talk: [["foe", "Я спрятался среди систем! Найдите меня по паспорту!"], ["ally", "Паспорт не врёт: смотрим ядро и родословную."]],
        phases: [{ type: "impostor", intro: "Нажимай «🔍 Паспорт»: там ядро и семья системы. Чужака выгоняй.", rounds: PASSPORTS, count: 3 }],
      },
      {
        name: "Подружи миры",
        goal: "Найди способ запустить программу на «чужой» системе. Потом комбо: узнай версию Android.",
        brief: ["Способы: версия для своей ОС, браузер, виртуальная машина, слой совместимости (Wine, Proton).", "Комбо: Настройки → О телефоне → Версия Android."],
        time: 220,
        foe: Object.assign({}, NESOV, { name: "Великий Несовместим", scale: 1.15 }),
        talk: [["foe", "Программы никогда не перейдут из мира в мир!"], ["ally", "Перейдут. Мы знаем четыре моста."]],
        phases: [
          { type: "menu", task: "Как запустить?", attack: "ставит преграду", ask: "Какой мост поможет?", opts: [PORT, VMOPT, LAYER, WEB], rounds: FIXES, count: 6, critEvery: 2 },
          { type: "combo", intro: "Комбо «Паспорт телефона»: узнай версию Android. Жми шаги по порядку!", task: "Найди версию Android", steps: ["Настройки", "О телефоне", "Версия Android"], decoys: ["Play Маркет", "Камера", "Батарея", "Хранилище"], why: "Открываем «Настройки», внизу пункт «О телефоне», в нём «Версия Android».", super: "СОВМЕСТИЛОСЬ!", after: "Версия системы это первое, что спрашивают в поддержке: от неё зависит, какие программы встанут." },
        ],
        outro: [["ally", "Запомни: у каждой системы свой формат программ. Ищи версию для своей ОС, а если её нет, есть браузер, виртуальная машина и слои совместимости."]],
      },
    ],
  };

  // ---------- Игра 2: Терминал Linux ----------
  const RELEASE = 'PRETTY_NAME="Ubuntu 24.04.1 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nVERSION="24.04.1 LTS (Noble Numbat)"\nID=ubuntu\nID_LIKE=debian';
  const LFS = () => ({
    "home": {
      "bit": {
        "Документы": { "план.txt": "План на неделю:\n1. Урок 11 про Linux\n2. Попробовать ls, cd, cat\n3. Поставить cowsay", "реферат.odt": 24576, "доклад.odt": 18432, "черновик.txt": "Тут пока черновик." },
        "Загрузки": { "мем.png": 312000, "игра.deb": 48234496, "setup.exe": 734003, "~tmp1.tmp": 4096, "~tmp2.tmp": 4096 },
        "Изображения": { "море.jpg": 2457600, "кот.png": 811008, "Кот.png": 790000 },
        "Музыка": { "трек.mp3": 4718592 },
        "Видео": {},
        ".bashrc": "# настройки bash\nalias ll='ls -l'",
        ".секрет": "Код от сейфа Пина: 1991\n(в этот год Линус написал Linux)",
      },
      "nibl": { "дневник.txt": "Дневник Нибла. Чужим не читать!" },
    },
    "etc": { "os-release": RELEASE, "hostname": "ubuntu", "passwd": "root:x:0:0:root:/root:/bin/bash\nbit:x:1000:1000:Бит:/home/bit:/bin/bash", "shadow": "root:*:...", "apt": { "sources.list": "deb http://archive.ubuntu.com/ubuntu noble main universe" } },
    "bin": { "ls|x": 142312, "cat|x": 35280, "bash|x": 1446024 },
    "usr": { "bin": { "python3|x": 6624440, "firefox|x": 2048 }, "games": {} },
    "tmp": { "старое.tmp": 2048 },
    "var": { "log": { "syslog": "дек 19 10:00 ubuntu kernel: Linux version 6.8.0-49-generic" } },
    "root": {},
    "media": { "bit": {} },
    "dev": { "sda": 0, "null": 0 },
    "boot": { "vmlinuz|x": 14940000 },
  });
  const BASIC = ["ls", "pwd", "cd ", "cd ..", "cat ", "clear", "help"];
  const MAKE = ["ls", "cd ", "mkdir ", "touch ", "echo ", "cp ", "mv ", "rm ", "cat "];
  const PKG = ["sudo ", "apt ", "install ", "tree", "cowsay ", "ls", "clear"];
  const SCRIPT = ["ls -l", "ls -a", "echo ", "chmod +x ", "./", "cat ", "clear"];
  A.data["l11-bash"] = {
    kind: "terminal",
    title: "Терминал Linux",
    intro: "Настоящий терминал Ubuntu на виртуальном диске: печатай команды bash и жми Enter. Команды похожи на cmd из урока 10, но называются по-другому, а большие и маленькие буквы здесь РАЗНЫЕ. На телефоне помогают кнопки под экраном и ⇥ Tab. Если команда уничтожит важный файл, игра откатит её и снимет жизнь.",
    gif: "laptop",
    lives: 5,
    passLevel: 3,
    levels: [
      {
        name: "Первый вход",
        goal: "Осмотрись в Linux: ls, pwd, cd, cat.",
        brief: ["<b>ls</b> показывает, что лежит в каталоге (как dir). <b>pwd</b> говорит, где ты. <b>cd Имя</b> заходит в каталог.", "<b>cat файл</b> показывает текст (как type).", "Регистр важен: Документы и документы это разные имена! Tab дописывает имя."],
        time: 240,
        shell: "bash", fs: LFS(), cwd: "/home/bit", chips: BASIC,
        missions: [
          { title: "Где я?", say: "Ты вошёл в Ubuntu под именем bit. Узнай, где ты, посмотри вокруг и прочитай план.",
            goals: [
              { t: "Узнай, где ты: <b>pwd</b>", ran: "pwd", hint: "pwd" },
              { t: "Посмотри, что тут лежит: <b>ls</b>", ran: "ls", hint: "ls" },
              { t: "Зайди в каталог Документы", cwd: "/home/bit/Документы", hint: "cd Документы  (с большой буквы!)" },
              { t: "Прочитай план.txt", read: "/home/bit/Документы/план.txt", hint: "cat план.txt" },
            ], done: "/home/bit это твоя домашняя папка, как C:\\Users\\Бит в Windows. Короткое имя у неё ~." },
          { title: "По дереву Linux", say: "В Linux нет дисков C: и D:. Всё растёт из одного корня /. Погуляй по нему.",
            goals: [
              { t: "Прыгни в корень: <b>cd /</b>", cwd: "/", hint: "cd /" },
              { t: "Посмотри, что в корне", ran: "ls", hint: "ls" },
              { t: "Зайди в /etc, там настройки системы", cwd: "/etc", hint: "cd etc  или  cd /etc" },
              { t: "Прочитай os-release: какая это система?", read: "/etc/os-release", hint: "cat os-release" },
              { t: "Вернись домой одной командой: <b>cd ~</b>", cwd: "/home/bit", hint: "cd ~  (или просто cd)" },
            ], done: "/etc это настройки, /home дома пользователей, /bin и /usr/bin программы, /tmp временное." },
        ],
      },
      {
        name: "Те же руки, другие слова",
        goal: "Создавай, копируй и удаляй: mkdir, touch, echo, cp, mv, rm.",
        brief: ["mkdir как в Windows. <b>touch файл</b> создаёт пустой файл. <b>echo текст > файл</b> записывает текст.", "<b>cp</b> копирует (copy), <b>mv</b> переносит и переименовывает (move и ren), <b>rm</b> удаляет (del).", "В Linux нет Корзины для rm: удалённое пропадает навсегда."],
        time: 280,
        shell: "bash", fs: LFS(), cwd: "/home/bit", chips: MAKE,
        protect: [{ path: "/home/bit/Документы/реферат.odt", why: "Реферат пропал бы навсегда: rm в Linux удаляет без Корзины. Удаляй только то, что просят." }],
        missions: [
          { title: "Свой проект", say: "Создай каталог проект, внутри файл readme.txt с текстом «Мой проект на Linux».",
            goals: [
              { t: "Создай каталог проект", isDir: "/home/bit/проект", hint: "mkdir проект" },
              { t: "Зайди в него", cwd: "/home/bit/проект", hint: "cd проект" },
              { t: "Запиши в readme.txt текст «Мой проект на Linux»", has: "/home/bit/проект/readme.txt", text: "Мой проект на Linux", hint: "echo Мой проект на Linux > readme.txt" },
              { t: "Создай пустой файл идеи.txt", exists: "/home/bit/проект/идеи.txt", hint: "touch идеи.txt" },
            ], done: "mkdir, echo с >, touch: в Linux файл можно создать даже без редактора." },
          { title: "Наведи порядок", cwd: "/home/bit", say: "Скопируй план в проект, мем перенеси в Изображения, черновик переименуй в финал.txt.",
            goals: [
              { t: "Скопируй Документы/план.txt в проект", exists: "/home/bit/проект/план.txt", hint: "cp Документы/план.txt проект" },
              { t: "Перенеси Загрузки/мем.png в Изображения", exists: "/home/bit/Изображения/мем.png", hint: "mv Загрузки/мем.png Изображения" },
              { t: "Переименуй Документы/черновик.txt в финал.txt", exists: "/home/bit/Документы/финал.txt", hint: "mv Документы/черновик.txt Документы/финал.txt" },
              { t: "Удали мусор: все .tmp в Загрузках", count: "/home/bit/Загрузки", ext: ".tmp", n: 0, hint: "rm Загрузки/*.tmp" },
            ], done: "cp копирует, mv и переносит, и переименовывает, rm удаляет. Звёздочка работает как в cmd." },
        ],
      },
      {
        name: "Сила sudo",
        goal: "Поставь программы из репозитория: sudo apt install.",
        brief: ["Ставить программы может только суперпользователь root. Команда <b>sudo</b> перед другой командой выполняет её с правами root.", "<b>sudo apt update</b> обновляет список программ, <b>sudo apt install имя</b> ставит программу.", "Пароль в терминале печатается вслепую: ничего не видно, это нормально."],
        time: 280,
        shell: "bash", fs: LFS(), cwd: "/home/bit", chips: PKG,
        missions: [
          { title: "Дерево не растёт", say: "В Ubuntu сразу нет команды tree. Попробуй её, прочитай подсказку Ubuntu и установи.",
            goals: [
              { t: "Попробуй команду tree", ran: "tree", hint: "tree", any: true },
              { t: "Попробуй поставить без sudo: apt install tree", ran: "apt", arg: "install", hint: "apt install tree", any: true },
              { t: "Обнови список программ: sudo apt update", ran: "apt", arg: "update", sudo: true, hint: "sudo apt update" },
              { t: "Установи tree", pkg: "tree", hint: "sudo apt install tree" },
              { t: "Нарисуй дерево домашней папки: tree", ran: "tree", hint: "tree" },
            ], done: "Без sudo apt отказал: «Вы root?». С sudo всё поставилось из репозитория Ubuntu. Никаких сайтов и setup.exe!" },
          { title: "Говорящая корова", say: "Поставь программу cowsay и заставь корову сказать «Привет, Linux!».",
            goals: [
              { t: "Установи cowsay", pkg: "cowsay", hint: "sudo apt install cowsay" },
              { t: "Скажи: cowsay Привет, Linux!", ran: "cowsay", arg: "привет", hint: "cowsay Привет, Linux!" },
              { t: "Узнай версию ядра: uname -a", ran: "uname", arg: "-a", hint: "uname -a" },
            ], done: "Пакеты, sudo, ядро. Ты только что сделал то, что каждый день делают админы серверов." },
        ],
      },
      {
        name: "Секреты и скрипты",
        goal: "Скрытые файлы, права на запуск и свой первый скрипт.",
        brief: ["Скрытые файлы в Linux начинаются с точки: .bashrc. Их показывает <b>ls -a</b>.", "Чтобы скрипт можно было запустить, ему нужно право x: <b>chmod +x файл</b>. Запуск: <b>./файл</b>.", "<b>ls -l</b> показывает права: rwx значит читать, писать, выполнять."],
        time: 300,
        shell: "bash", fs: LFS(), cwd: "/home/bit", chips: SCRIPT,
        missions: [
          { title: "Тайник Пина", say: "Пин спрятал код от сейфа в скрытом файле в твоей домашней папке. Найди и прочитай его.",
            goals: [
              { t: "Покажи и скрытые файлы: ls -a", ran: "ls", arg: "-a", hint: "ls -a" },
              { t: "Прочитай скрытый .секрет", read: "/home/bit/.секрет", hint: "cat .секрет" },
              { t: "Запиши код в код.txt", has: "/home/bit/код.txt", text: "1991", hint: "echo 1991 > код.txt" },
            ], done: "Точка в начале имени прячет файл, как галочка «скрытый» в Windows. Но ls -a видит всё." },
          { title: "Первый скрипт", say: "Напиши скрипт привет.sh, который печатает «Привет от Пина», дай ему право на запуск и запусти.",
            goals: [
              { t: "Создай скрипт: echo echo Привет от Пина > привет.sh", has: "/home/bit/привет.sh", text: "Привет от Пина", hint: "echo echo Привет от Пина > привет.sh" },
              { t: "Попробуй запустить: ./привет.sh", ran: "./", hint: "./привет.sh", any: true },
              { t: "Дай право на запуск: chmod +x привет.sh", xok: "/home/bit/привет.sh", hint: "chmod +x привет.sh" },
              { t: "Запусти: ./привет.sh", execd: "/home/bit/привет.sh", hint: "./привет.sh" },
              { t: "Посмотри права: ls -l", ran: "ls", arg: "-l", hint: "ls -l" },
            ], done: "Без права x Linux не запускает файл, даже если внутри команды. Поэтому вирусу из Загрузок в Linux труднее: он сам себя не запустит." },
        ],
      },
      {
        name: "Админ сервера",
        goal: "Большая миссия: бэкап, уборка и обновление. Без готовых кнопок.",
        brief: ["Всё вместе: mkdir -p, cp со звёздочкой, rm, sudo apt.", "Подсказки по кнопке 💡. Осторожно: в системных каталогах без sudo «Отказано в доступе», а с sudo можно сломать всё."],
        time: 320,
        shell: "bash", fs: LFS(), cwd: "/home/bit", chips: ["ls", "cd ", "mkdir -p ", "cp ", "rm ", "sudo apt ", "tree", "clear"], pkgs: ["python3", "tree"],
        protect: [{ path: "/home/bit/Документы/реферат.odt", why: "Оригинал реферата должен остаться." }, { path: "/etc/os-release", why: "Системные файлы не трогаем: без /etc система не узнает сама себя." }, { path: "/bin/bash", why: "Это сама оболочка bash. Без неё терминал не откроется!" }],
        missions: [
          { title: "Ночная смена", say: "Ты админ сервера. Создай ~/backup/docs и ~/backup/pics, скопируй туда все .odt из Документов и все .jpg и .png из Изображений, убери мусор в /tmp и обнови систему.",
            goals: [
              { t: "Каталоги ~/backup/docs и ~/backup/pics", isDir: "/home/bit/backup/pics", hint: "mkdir -p backup/docs backup/pics" },
              { t: "Все .odt в backup/docs", min: "/home/bit/backup/docs", ext: ".odt", n: 2, hint: "cp Документы/*.odt backup/docs" },
              { t: "Все .jpg в backup/pics", min: "/home/bit/backup/pics", ext: ".jpg", n: 1, hint: "cp Изображения/*.jpg backup/pics" },
              { t: "Все .png туда же (кот.png и Кот.png это два разных файла!)", min: "/home/bit/backup/pics", ext: ".png", n: 2, hint: "cp Изображения/*.png backup/pics" },
              { t: "Удали /tmp/старое.tmp", missing: "/tmp/старое.tmp", hint: "rm /tmp/старое.tmp" },
              { t: "Обнови систему: sudo apt update && sudo apt upgrade", ran: "apt", arg: "upgrade", sudo: true, hint: "sudo apt update && sudo apt upgrade" },
              { t: "Проверь: tree backup", ran: "tree", arg: "backup", hint: "tree backup" },
            ], done: "Сервер в порядке: копии сделаны, мусор убран, система обновлена. Пин гордится тобой!" },
        ],
      },
    ],
  };

  // ---------- Игра 3: Четыре рабочих стола ----------
  const apps = (list) => list.map(([id, label, icon, extra]) => Object.assign({ id, label, icon }, extra || {}));
  const W_SETTINGS = { id: "w-set", label: "Параметры", icon: "⚙", kids: [
    { id: "w-sys", label: "Система", icon: "💻", kids: [
      { id: "w-disp", label: "Дисплей", icon: "🖥", info: [["Разрешение", "1920 × 1080"], ["Масштаб", "100%"]] },
      { id: "w-sound", label: "Звук", icon: "🔊", info: [["Вывод", "Динамики (Realtek)"], ["Громкость", "60"]] },
      { id: "w-mem", label: "Память", icon: "💾", info: [["Диск C:", "125 ГБ занято из 237 ГБ"], ["Временные файлы", "3,2 ГБ"], ["Приложения", "41 ГБ"]] },
      { id: "w-about", label: "О программе", icon: "ℹ", info: [["Выпуск", "Windows 10 Корпоративная LTSC"], ["Версия", "21H2"], ["Сборка ОС", "19044.5737"], ["Тип системы", "64-разрядная, процессор x64"], ["Имя устройства", "UCHEBNY-PC"]] },
    ] },
    { id: "w-apps", label: "Приложения", icon: "▦", kids: [
      { id: "w-apps-list", label: "Приложения и возможности", icon: "▤", kids: [
        { id: "w-app-tg", label: "Telegram Desktop", icon: "✈", kids: [{ id: "w-app-tg-del", label: "Удалить", icon: "🗑", act: "Telegram удалён." }] },
        { id: "w-app-cleaner", label: "SuperCleaner PRO (неизвестный издатель)", icon: "🧹", kids: [{ id: "w-app-cl-del", label: "Удалить", icon: "🗑", act: "SuperCleaner удалён. Его кто-то поставил вместе с «бесплатной игрой»!" }] },
        { id: "w-app-chrome", label: "Google Chrome", icon: "🌐", kids: [{ id: "w-app-ch-del", label: "Удалить", icon: "🗑", danger: "Это нужный браузер, просили удалить другое." }] },
      ] },
      { id: "w-defaults", label: "Приложения по умолчанию", icon: "★", info: [["Браузер", "Google Chrome"], ["Просмотр фото", "Фотографии"], ["Видео", "Кино и ТВ"]] },
    ] },
    { id: "w-upd", label: "Обновление и безопасность", icon: "🔄", kids: [
      { id: "w-wu", label: "Центр обновления Windows", icon: "🔄", kids: [{ id: "w-wu-check", label: "Проверить наличие обновлений", icon: "🔍", act: "Проверка… Найдено обновление безопасности. Устанавливается." }] },
      { id: "w-def", label: "Безопасность Windows", icon: "🛡", kids: [
        { id: "w-rt", label: "Защита в реальном времени", icon: "🛡", toggle: true },
        { id: "w-scan", label: "Быстрая проверка", icon: "🔍", act: "Угроз не найдено." },
      ] },
    ] },
    { id: "w-acc", label: "Учётные записи", icon: "👤", info: [["Пользователь", "Бит"], ["Тип", "Администратор"], ["Вход", "Локальная учётная запись"]] },
  ] };
  const W_EXPLORER = { id: "w-exp", label: "Проводник", icon: "📁", kids: [
    { id: "w-pc", label: "Этот компьютер", icon: "💻", kids: [
      { id: "w-c", label: "Локальный диск (C:)", icon: "💽", info: [["Файловая система", "NTFS"], ["Свободно", "112 ГБ из 237 ГБ"]], kids: apps([["w-c-win", "Windows", "📁"], ["w-c-pf", "Program Files", "📁"], ["w-c-users", "Users", "📁"]]) },
      { id: "w-flash", label: "Флешка (E:)", icon: "🔌", info: [["Файловая система", "exFAT"], ["Свободно", "28 ГБ из 32 ГБ"]] },
    ] },
    { id: "w-docs", label: "Документы", icon: "📄", kids: apps([["w-d1", "реферат.docx", "📝"], ["w-d2", "план.txt", "📄"]]) },
    { id: "w-dl", label: "Загрузки", icon: "⬇", kids: apps([["w-dl1", "setup_game.exe", "⚙"], ["w-dl2", "мем.png", "🖼"]]) },
  ] };
  const WIN_DESK = {
    name: "Windows 10", skin: "win", clock: "10:00",
    roots: [
      { id: "w-pc-desk", label: "Этот компьютер", icon: "💻", at: "desk", kids: W_EXPLORER.kids[0].kids },
      { id: "w-bin", label: "Корзина", icon: "🗑", at: "desk", kids: [{ id: "w-bin-ref", label: "реферат_старый.docx", icon: "📝", kids: [{ id: "w-bin-restore", label: "Восстановить", icon: "↩", act: "Файл вернулся в Документы." }] }] },
      { id: "w-start", label: "Пуск", icon: "⊞", at: "bar", menu: true, kids: [
        W_SETTINGS, W_EXPLORER,
        { id: "w-cmd", label: "Командная строка", icon: "▣", term: "Microsoft Windows [Version 10.0.19044.5737]\n\nC:\\Users\\Бит>_" },
        { id: "w-ps", label: "Windows PowerShell", icon: "▶", term: "PS C:\\Users\\Бит> _" },
        { id: "w-taskmgr", label: "Диспетчер задач", icon: "📊", info: [["Процессы", "142"], ["ЦП", "12%"], ["Память", "41%"]] },
        { id: "w-store", label: "Microsoft Store", icon: "🛍", kids: [{ id: "w-st-vlc", label: "VLC media player", icon: "🎬", kids: [{ id: "w-st-vlc-get", label: "Получить", icon: "⬇", act: "VLC устанавливается из Microsoft Store." }] }] },
        { id: "w-power", label: "Выключение", icon: "⏻", kids: [{ id: "w-sleep", label: "Спящий режим", icon: "🌙", act: "(Учебный ПК уснул бы. Подвигай мышкой, чтобы разбудить.)" }, { id: "w-off", label: "Завершение работы", icon: "⏻", danger: "Не выключай учебный ПК посреди урока: задание было не про это." }, { id: "w-rb", label: "Перезагрузка", icon: "🔄", act: "(Перезагрузка отменена: сейчас не нужно.)" }] },
      ] },
      Object.assign({}, W_EXPLORER, { at: "bar" }),
      { id: "w-edge", label: "Браузер", icon: "🌐", at: "bar", info: ["Открыт сайт курса «Памятьвиль»."] },
    ],
  };

  const M_APPS = { id: "m-apps", label: "Программы", icon: "🅰", grid: true, kids: apps([
    ["m-safari", "Safari", "🧭", { info: ["Браузер Apple."] }], ["m-pages", "Pages", "📝", { info: ["Текстовый редактор Apple, как Word."] }],
    ["m-utils", "Утилиты", "🧰", { kids: apps([["m-term", "Терминал", "▣", { term: "Last login: Sat Dec 19 10:00 on ttys000\nbit@MacBook ~ % uname\nDarwin\nbit@MacBook ~ % _" }], ["m-mon", "Мониторинг системы", "📊", { info: [["Процессы", "512"], ["Память", "9,8 ГБ из 16 ГБ"]] }], ["m-du", "Дисковая утилита", "💽", { info: [["Macintosh HD", "APFS, 494 ГБ"], ["USB-флешка", "exFAT, 32 ГБ"]] }]]) }],
  ]) };
  const M_FINDER = { id: "m-finder", label: "Finder", icon: "🙂", kids: [
    M_APPS,
    { id: "m-docs", label: "Документы", icon: "📄", kids: apps([["m-d1", "доклад.pages", "📝"], ["m-d2", "фото.heic", "🖼"]]) },
    { id: "m-dl", label: "Загрузки", icon: "⬇", kids: [
      { id: "m-dmg", label: "Telegram.dmg", icon: "💿", kids: [{ id: "m-dmg-open", label: "Перетащить Telegram в «Программы»", icon: "➡", act: "Telegram скопирован в «Программы». Так на Mac ставят программы из .dmg!" }] },
      { id: "m-exe", label: "setup.exe", icon: "⚙", info: ["Не удаётся открыть «setup.exe». Это программа для Windows."] },
    ] },
    { id: "m-airdrop", label: "AirDrop", icon: "📡", info: ["Передача файлов между устройствами Apple по воздуху."] },
  ] };
  const MAC_DESK = {
    name: "macOS", skin: "mac", clock: "Сб 10:00",
    roots: [
      { id: "m-apple", label: "Меню Apple", icon: "🍏", at: "top", menu: true, kids: [
        { id: "m-about", label: "Об этом Mac", icon: "ℹ", info: [["Система", "macOS Sequoia 15.7"], ["Чип", "Apple M3"], ["Память", "16 ГБ"], ["Серийный номер", "C02XXXXXXX"]] },
        { id: "m-settings", label: "Системные настройки…", icon: "⚙", kids: [
          { id: "m-wifi", label: "Wi-Fi", icon: "📶", toggle: true },
          { id: "m-bt", label: "Bluetooth", icon: "🔵", toggle: true },
          { id: "m-gen", label: "Основные", icon: "⚙", kids: [
            { id: "m-sw", label: "Обновление ПО", icon: "🔄", kids: [{ id: "m-sw-now", label: "Обновить сейчас", icon: "⬇", act: "Загружается обновление macOS…" }] },
            { id: "m-storage", label: "Хранилище", icon: "💽", info: [["Программы", "48 ГБ"], ["Документы", "31 ГБ"], ["Свободно", "312 ГБ"]] },
          ] },
          { id: "m-sec", label: "Конфиденциальность и безопасность", icon: "🔒", kids: [
            { id: "m-camera", label: "Камера", icon: "📷", kids: [{ id: "m-cam-zoom", label: "Zoom", icon: "🎥", toggle: true }, { id: "m-cam-game", label: "FreeGame", icon: "🎮", toggle: true }] },
            { id: "m-anyway", label: "Всё равно открыть «crack_game»", icon: "⚠", danger: "macOS заблокировал программу неизвестного разработчика неспроста. Взломанные игры почти всегда с вирусом." },
          ] },
          { id: "m-users", label: "Пользователи и группы", icon: "👥", info: [["bit", "Администратор"], ["Гость", "Выключен"]] },
        ] },
        { id: "m-appstore-m", label: "App Store…", icon: "🅰", info: ["Откройте App Store в Dock."] },
        { id: "m-restart", label: "Перезагрузить…", icon: "🔄", act: "(Перезагрузка отменена.)" },
        { id: "m-shut", label: "Выключить…", icon: "⏻", danger: "Выключать Mac не просили!" },
      ] },
      Object.assign({}, M_FINDER, { at: "dock" }),
      { id: "m-launch", label: "Launchpad", icon: "🚀", at: "dock", grid: true, kids: M_APPS.kids },
      { id: "m-saf-d", label: "Safari", icon: "🧭", at: "dock", info: ["Открыт сайт курса «Памятьвиль»."] },
      { id: "m-store", label: "App Store", icon: "🅰", at: "dock", kids: [
        { id: "m-st-tg", label: "Telegram", icon: "✈", kids: [{ id: "m-st-tg-get", label: "Загрузить", icon: "⬇", act: "Telegram загружается из App Store." }] },
        { id: "m-st-keynote", label: "Keynote", icon: "📊", kids: [{ id: "m-st-kn-get", label: "Загрузить", icon: "⬇", act: "Keynote (презентации, как PowerPoint) загружается." }] },
      ] },
      { id: "m-term-d", label: "Терминал", icon: "▣", at: "dock", term: "bit@MacBook ~ % whoami\nbit\nbit@MacBook ~ % _" },
      { id: "m-trash", label: "Корзина", icon: "🗑", at: "dock", info: ["Корзина пуста."] },
    ],
  };

  const U_FILES = { id: "u-files", label: "Файлы", icon: "🗂", kids: [
    { id: "u-home", label: "Домашняя папка", icon: "🏠", kids: apps([["u-h-docs", "Документы", "📁"], ["u-h-dl", "Загрузки", "📁"], ["u-h-pics", "Изображения", "📁"], ["u-h-mus", "Музыка", "📁"]]) },
    { id: "u-other", label: "Другие места", icon: "＋", kids: [
      { id: "u-root", label: "Компьютер ( / )", icon: "💽", kids: apps([["u-r-bin", "bin", "📁"], ["u-r-etc", "etc", "📁"], ["u-r-home", "home", "📁"], ["u-r-tmp", "tmp", "📁"], ["u-r-usr", "usr", "📁"], ["u-r-media", "media", "📁"]]) },
      { id: "u-flash", label: "FLASH (флешка)", icon: "🔌", info: [["Где", "/media/bit/FLASH"], ["Файловая система", "exFAT"]] },
    ] },
  ] };
  const U_SETTINGS = { id: "u-set", label: "Настройки", icon: "⚙", kids: [
    { id: "u-wifi", label: "Wi-Fi", icon: "📶", toggle: true },
    { id: "u-bt", label: "Bluetooth", icon: "🔵", toggle: false },
    { id: "u-disp", label: "Дисплеи", icon: "🖥", info: [["Разрешение", "1920 × 1080"]] },
    { id: "u-sound", label: "Звук", icon: "🔊", info: [["Громкость", "70%"]] },
    { id: "u-apps", label: "Приложения", icon: "▦", kids: [{ id: "u-app-ff", label: "Firefox", icon: "🦊", kids: [{ id: "u-ff-cam", label: "Камера", icon: "📷", toggle: false }, { id: "u-ff-loc", label: "Местоположение", icon: "📍", toggle: false }] }] },
    { id: "u-system", label: "Система", icon: "💻", kids: [
      { id: "u-about", label: "О системе", icon: "ℹ", info: [["ОС", "Ubuntu 24.04.1 LTS"], ["Ядро", "Linux 6.8.0-49-generic"], ["Окружение", "GNOME 46"], ["Оконная система", "Wayland"], ["Память", "8,0 ГиБ"]] },
      { id: "u-users", label: "Пользователи", icon: "👥", info: [["Бит (bit)", "Администратор (группа sudo)"]] },
      { id: "u-upd", label: "Обновление программ", icon: "🔄", kids: [{ id: "u-upd-now", label: "Установить обновления", icon: "⬇", act: "Запрос пароля… Обновления устанавливаются (как sudo apt upgrade, только мышкой)." }] },
    ] },
  ] };
  const U_STORE = { id: "u-store", label: "Центр приложений", icon: "🛍", kids: [
    { id: "u-st-gimp", label: "GIMP", icon: "🎨", note: "Графический редактор, бесплатный. Источник: Ubuntu (deb).", kids: [{ id: "u-st-gimp-get", label: "Установить", icon: "⬇", act: "Нужен пароль администратора… GIMP устанавливается из репозитория Ubuntu." }] },
    { id: "u-st-vlc", label: "VLC", icon: "🎬", kids: [{ id: "u-st-vlc-get", label: "Установить", icon: "⬇", act: "VLC устанавливается." }] },
    { id: "u-st-steam", label: "Steam", icon: "🎮", kids: [{ id: "u-st-steam-get", label: "Установить", icon: "⬇", act: "Steam устанавливается. Игры для Windows в нём запускает Proton." }] },
  ] };
  const U_TERM = { id: "u-term", label: "Терминал", icon: "▣", term: "bit@ubuntu:~$ uname -a\nLinux ubuntu 6.8.0-49-generic x86_64 GNU/Linux\nbit@ubuntu:~$ _" };
  const UB_DESK = {
    name: "Ubuntu Linux", skin: "ubuntu", clock: "19 дек 10:00",
    roots: [
      { id: "u-act", label: "Действия", icon: "◎", at: "top", menu: true, kids: [U_FILES, U_TERM, U_SETTINGS, U_STORE] },
      { id: "u-tray", label: "Меню системы", icon: "⏻", at: "tray", menu: true, kids: [
        { id: "u-tray-set", label: "Настройки", icon: "⚙", kids: U_SETTINGS.kids },
        { id: "u-lock", label: "Заблокировать", icon: "🔒", act: "(Экран заблокировался бы. Разблокировка паролем.)" },
        { id: "u-off", label: "Выключить", icon: "⏻", danger: "Выключать не просили!" },
      ] },
      { id: "u-ff", label: "Firefox", icon: "🦊", at: "dock", info: ["Открыт сайт курса «Памятьвиль»."] },
      Object.assign({}, U_FILES, { at: "dock" }),
      Object.assign({}, U_STORE, { at: "dock" }),
      Object.assign({}, U_TERM, { at: "dock" }),
      { id: "u-grid", label: "Показать приложения", icon: "⋮⋮", at: "dock", menu: true, grid: true, kids: [U_FILES, U_TERM, U_SETTINGS, U_STORE,
        { id: "u-writer", label: "LibreOffice Writer", icon: "📝", info: ["Бесплатный редактор документов, открывает и .docx."] },
        { id: "u-calc", label: "Калькулятор", icon: "🧮", info: ["2 + 2 = 4"] }] },
    ],
  };

  const AN_APPS = { id: "a-applist", label: "Все приложения", icon: "▦", kids: [
    { id: "a-app-torch", label: "Фонарик Супер+", icon: "🔦", kids: [
      { id: "a-torch-perm", label: "Разрешения", icon: "🔐", kids: [
        { id: "a-torch-cam", label: "Камера", icon: "📷", toggle: true, note: "" },
        { id: "a-torch-loc", label: "Местоположение", icon: "📍", toggle: true },
        { id: "a-torch-cont", label: "Контакты", icon: "👥", toggle: true },
        { id: "a-torch-mic", label: "Микрофон", icon: "🎤", toggle: true },
      ] },
      { id: "a-torch-store", label: "Хранилище и кеш", icon: "💾", info: [["Приложение", "28 МБ"], ["Кеш", "112 МБ"]] },
      { id: "a-torch-del", label: "Удалить", icon: "🗑", act: "Фонарик Супер+ удалён." },
    ] },
    { id: "a-app-boost", label: "Ускоритель_PRO", icon: "🚀", note: "Установлен не из Google Play.", kids: [
      { id: "a-boost-perm", label: "Разрешения", icon: "🔐", kids: [{ id: "a-boost-sms", label: "SMS", icon: "✉", toggle: true }, { id: "a-boost-cont", label: "Контакты", icon: "👥", toggle: true }] },
      { id: "a-boost-del", label: "Удалить", icon: "🗑", act: "Ускоритель_PRO удалён. Телефон быстрее не стал, зато стал безопаснее." },
    ] },
    { id: "a-app-tg", label: "Telegram", icon: "✈", kids: [{ id: "a-tg-perm", label: "Разрешения", icon: "🔐", kids: [{ id: "a-tg-cam", label: "Камера", icon: "📷", toggle: true }, { id: "a-tg-mic", label: "Микрофон", icon: "🎤", toggle: true }] }] },
    { id: "a-app-maps", label: "Карты", icon: "🗺", kids: [{ id: "a-maps-perm", label: "Разрешения", icon: "🔐", kids: [{ id: "a-maps-loc", label: "Местоположение", icon: "📍", toggle: true }] }] },
  ] };
  const AN_SETTINGS = { id: "a-set", label: "Настройки", icon: "⚙", kids: [
    { id: "a-net", label: "Сеть и интернет", icon: "📶", kids: [{ id: "a-wifi", label: "Wi-Fi", icon: "📶", toggle: true }, { id: "a-plane", label: "Режим полёта", icon: "✈", toggle: false }] },
    { id: "a-apps", label: "Приложения", icon: "▦", kids: [
      AN_APPS,
      { id: "a-special", label: "Специальный доступ", icon: "🔑", kids: [
        { id: "a-unknown", label: "Установка неизвестных приложений", icon: "⚠", kids: [
          { id: "a-unk-chrome", label: "Chrome", icon: "🌐", toggle: false },
          { id: "a-unk-files", label: "Файлы", icon: "🗂", toggle: false },
          { id: "a-unk-tg", label: "Telegram", icon: "✈", toggle: true },
        ] },
      ] },
    ] },
    { id: "a-batt", label: "Батарея", icon: "🔋", info: [["Заряд", "86%"], ["Больше всего тратит", "Экран 31%, YouTube 18%"]] },
    { id: "a-storage", label: "Хранилище", icon: "💾", info: [["Занято", "92 ГБ из 128 ГБ"], ["Фото и видео", "41 ГБ"], ["Приложения", "27 ГБ"], ["Системные файлы", "14 ГБ"], ["Документы", "6 ГБ"]] },
    { id: "a-sec", label: "Безопасность", icon: "🛡", kids: [{ id: "a-sec-upd", label: "Обновление системы безопасности", icon: "🔄", act: "Проверка… Установлено последнее обновление." }, { id: "a-playprot", label: "Google Play Защита", icon: "🛡", act: "Сканирование… Найдено вредоносное приложение «Ускоритель_PRO». Рекомендуется удалить." }] },
    { id: "a-about", label: "О телефоне", icon: "📱", kids: [
      { id: "a-model", label: "Модель", icon: "📱", info: [["Модель", "Pixelphone 7"], ["Память", "128 ГБ"]] },
      { id: "a-ver", label: "Версия Android", icon: "🤖", info: [["Версия Android", "14"], ["Обновление системы безопасности", "5 ноября 2026 г."], ["Версия ядра", "5.15.137"], ["Номер сборки", "UQ1A.240105"]] },
    ] },
  ] };
  const AN_FILES = { id: "a-files", label: "Файлы", icon: "🗂", kids: [
    { id: "a-int", label: "Внутренняя память", icon: "💾", note: "Путь: /storage/emulated/0", kids: [
      { id: "a-dcim", label: "DCIM", icon: "📁", kids: [{ id: "a-cam-f", label: "Camera", icon: "📁", info: ["IMG_20261219.jpg", "VID_20261218.mp4"] }] },
      { id: "a-dl", label: "Download", icon: "📁", kids: [
        { id: "a-apk", label: "Ускоритель_PRO.apk", icon: "📦", danger: "Это установщик из неизвестного источника. «Ускорить телефон в 10 раз» нельзя, а вот украсть SMS и контакты можно." },
        { id: "a-pdf", label: "расписание.pdf", icon: "📕", info: ["Расписание уроков на декабрь."] },
      ] },
    ] },
  ] };
  const AN_PLAY = { id: "a-play", label: "Play Маркет", icon: "▶", kids: [
    { id: "a-pl-tg", label: "Telegram", icon: "✈", note: "Проверено Google Play Защитой.", kids: [{ id: "a-pl-tg-get", label: "Установить", icon: "⬇", act: "Telegram устанавливается из Google Play." }] },
    { id: "a-pl-torch", label: "Фонарик (простой)", icon: "🔦", note: "Разрешения: только фонарик.", kids: [{ id: "a-pl-torch-get", label: "Установить", icon: "⬇", act: "Простой фонарик ставится. Ему нужна только вспышка." }] },
  ] };
  const AND_DESK = {
    name: "Android", skin: "android", clock: "10:00",
    roots: [
      Object.assign({}, AN_SETTINGS, { at: "home" }),
      Object.assign({}, AN_PLAY, { at: "home" }),
      Object.assign({}, AN_FILES, { at: "home" }),
      { id: "a-gal", label: "Галерея", icon: "🖼", at: "home", info: ["128 фото, 14 видео"] },
      { id: "a-cam", label: "Камера", icon: "📷", at: "dock", info: ["(Видоискатель камеры)"] },
      { id: "a-chrome", label: "Chrome", icon: "🌐", at: "dock", info: ["Открыт сайт курса «Памятьвиль»."] },
      { id: "a-tg-ic", label: "Telegram", icon: "✈", at: "dock", info: ["Чаты: Класс, Мама, Пин"] },
      { id: "a-shade", label: "Быстрые настройки", icon: "⌄", at: "shade", kids: [
        { id: "a-q-wifi", label: "Wi-Fi", icon: "📶", toggle: true }, { id: "a-q-bt", label: "Bluetooth", icon: "🔵", toggle: false },
        { id: "a-q-torch", label: "Фонарик", icon: "🔦", toggle: false }, { id: "a-q-plane", label: "Режим полёта", icon: "✈", toggle: false },
      ] },
    ],
  };
  const DESKS = { win: WIN_DESK, mac: MAC_DESK, ubuntu: UB_DESK, android: AND_DESK };

  A.data["l11-desk"] = {
    kind: "osdesk",
    title: "Четыре рабочих стола",
    intro: "Живые макеты четырёх систем: Windows, Android, macOS и Ubuntu. Тебе дают задание, а ты нажимаешь значки, меню и пункты, как на настоящем устройстве. Чем меньше лишних нажатий, тем больше очков. Блуждать можно, ошибкой считаются только опасные действия: выключить компьютер посреди урока, поставить подозрительный .apk, отключить защиту.",
    gif: "laptop",
    lives: 4,
    passLevel: 3,
    levels: [
      {
        name: "Знакомая Windows",
        goal: "Найди нужное в Windows 10: настройки, версию, Проводник, обновления.",
        brief: ["Почти всё в Windows начинается с кнопки «Пуск» ⊞ внизу слева.", "«Параметры» это настройки. «О программе» прячется в «Системе»."],
        time: 200,
        desks: DESKS,
        tasks: [
          { os: "win", say: "Учитель спрашивает: какая <b>сборка</b> Windows стоит на учебном ПК? Найди «О программе».", goal: "w-about", ask: { q: "Какая сборка ОС?", opts: ["19044.5737", "21H2", "64-разрядная", "UCHEBNY-PC"], ok: 0, why: "Сборка это строка «Сборка ОС». 21H2 это версия, а не сборка." }, after: "Пуск → Параметры → Система → О программе. Или быстрее: Win + R → winver." },
          { os: "win", say: "Какая <b>файловая система</b> у флешки E:? Посмотри через Проводник.", goal: "w-flash", ask: { q: "Файловая система флешки?", opts: ["exFAT", "NTFS", "ext4", "APFS"], ok: 0, why: "Смотри строку «Файловая система» у флешки E:." }, after: "exFAT понимают и Windows, и macOS, и Linux, и Android. Поэтому флешки часто форматируют в exFAT." },
          { os: "win", say: "Вместе с «бесплатной игрой» поставилась непонятная программа <b>SuperCleaner PRO</b>. Удали её через Параметры.", goal: "w-app-cl-del", after: "Пуск → Параметры → Приложения → Приложения и возможности → программа → Удалить." },
          { os: "win", say: "Проверь <b>обновления</b> Windows.", goal: "w-wu-check", after: "Обновления закрывают дыры, через которые лезут вирусы." },
        ],
      },
      {
        name: "Телефон под контролем",
        goal: "Android: версия системы, разрешения приложений и чужие установщики.",
        brief: ["На Android всё в «Настройках» ⚙. Назад ◁, домой ○.", "Каждое приложение просит разрешения: камера, микрофон, контакты. Лишние лучше отключить."],
        time: 220,
        desks: DESKS,
        tasks: [
          { os: "android", say: "Узнай <b>версию Android</b> на этом телефоне.", goal: "a-ver", ask: { q: "Какая версия Android?", opts: ["14", "5.15", "128 ГБ", "Pixelphone 7"], ok: 0, why: "Версия Android в строке «Версия Android». 5.15 это версия ядра Linux внутри Android!" }, after: "Настройки → О телефоне → Версия Android. Внизу видно и ядро: это Linux!" },
          { os: "android", say: "Фонарику зачем-то нужна <b>камера</b>... Хотя на самом деле ему нужна только вспышка. Отключи Фонарику Супер+ доступ к <b>контактам</b>.", goal: { toggle: "a-torch-cont", to: false }, after: "Настройки → Приложения → Все приложения → Фонарик Супер+ → Разрешения → Контакты: выкл. Фонарику контакты точно не нужны." },
          { os: "android", say: "Что занимает больше всего места в памяти телефона?", goal: "a-storage", ask: { q: "Больше всего места занимают…", opts: ["Фото и видео", "Приложения", "Системные файлы", "Документы"], ok: 0, why: "Смотри строки в «Хранилище»: 41 ГБ у фото и видео." }, after: "Фото и видео почти всегда главные пожиратели памяти. Их стоит копировать в облако или на компьютер (бэкап 3-2-1!)." },
          { os: "android", say: "Кто-то разрешил <b>Telegram</b> ставить приложения из неизвестных источников. Запрети.", goal: { toggle: "a-unk-tg", to: false }, after: "Настройки → Приложения → Специальный доступ → Установка неизвестных приложений → Telegram: выкл. Через мессенджеры часто присылают вредные .apk." },
        ],
      },
      {
        name: "Яблоко и пингвин",
        goal: "macOS и Ubuntu: найди версию системы, программы и Терминал.",
        brief: ["macOS: меню 🍏 вверху слева, Dock внизу, Finder это Проводник.", "Ubuntu: панель слева, «Действия» вверху слева, ⋮⋮ показывает все приложения."],
        time: 260,
        desks: DESKS,
        tasks: [
          { os: "mac", say: "Какой <b>чип</b> стоит в этом Mac? Ответ знает «Об этом Mac».", goal: "m-about", ask: { q: "Какой чип?", opts: ["Apple M3", "Intel Core i5", "16 ГБ", "Sequoia 15.7"], ok: 0, why: "Строка «Чип». Новые Mac работают на процессорах Apple с архитектурой ARM, а не на Intel." }, after: "Меню 🍏 → Об этом Mac. Чип Apple M3 это процессор ARM: про архитектуры будет урок 16." },
          { os: "mac", say: "В Загрузках лежит <b>Telegram.dmg</b>. Установи Telegram так, как это делают на Mac.", goal: "m-dmg-open", after: "Finder → Загрузки → Telegram.dmg → перетащить в «Программы». На Mac программа это одна «папка» .app." },
          { os: "mac", say: "Открой <b>Терминал</b> на Mac. Он спрятан в папке «Утилиты».", goal: "m-term", after: "Finder → Программы → Утилиты → Терминал. Внутри macOS тоже Unix: работают ls, cd, pwd!" },
          { os: "ubuntu", say: "Узнай <b>ядро</b> этого Ubuntu через «Настройки».", goal: "u-about", ask: { q: "Какое ядро?", opts: ["Linux 6.8.0-49-generic", "GNOME 46", "Ubuntu 24.04.1 LTS", "Wayland"], ok: 0, why: "Ubuntu это дистрибутив, GNOME рабочий стол, а ядро в строке «Ядро»." }, after: "Настройки → Система → О системе. Ubuntu это дистрибутив, GNOME рабочий стол, Linux ядро." },
          { os: "ubuntu", say: "Поставь графический редактор <b>GIMP</b> без всяких сайтов.", goal: "u-st-gimp-get", after: "Центр приложений → GIMP → Установить. Программы приходят из проверенного репозитория Ubuntu." },
        ],
      },
      {
        name: "Мастер всех систем",
        goal: "Задания вперемешку по всем четырём системам. Подсказки на экране больше не подсвечены.",
        brief: ["Задания идут в случайном порядке.", "Опасные кнопки: выключить, удалить нужное, поставить .apk с сайта, открыть взломанную программу."],
        time: 300,
        desks: DESKS, shuffle: true,
        tasks: [
          { os: "android", say: "Google Play Защита что-то подозревает. <b>Запусти проверку</b>.", goal: "a-playprot", after: "Play Защита нашла «Ускоритель_PRO»." },
          { os: "android", say: "Удали подозрительное приложение <b>Ускоритель_PRO</b>.", goal: "a-boost-del", after: "Приложение удалено, все его разрешения пропали вместе с ним." },
          { os: "mac", say: "Игре <b>FreeGame</b> не нужна камера. Отключи ей доступ к камере на Mac.", goal: { toggle: "m-cam-game", to: false }, after: "🍏 → Системные настройки → Конфиденциальность и безопасность → Камера." },
          { os: "win", say: "Сколько места на диске C: занимают <b>временные файлы</b>?", goal: "w-mem", ask: { q: "Временные файлы:", opts: ["3,2 ГБ", "41 ГБ", "125 ГБ", "237 ГБ"], ok: 0, why: "Строка «Временные файлы» в Параметры → Система → Память." }, after: "Временные файлы можно чистить: это и есть %TEMP% из урока 10." },
          { os: "ubuntu", say: "Найди, где в Ubuntu <b>корень диска /</b> и что в нём лежит.", goal: "u-root", after: "Файлы → Другие места → Компьютер. Те же bin, etc, home, tmp, что в терминале." },
          { os: "win", say: "Верни из Корзины <b>реферат_старый.docx</b>.", goal: "w-bin-restore", after: "Корзина → файл → Восстановить." },
        ],
      },
    ],
  };

  // ---------- Босс: Рутокрад ----------
  const WHOSE = [
    { t: "C:\\Windows\\System32", ok: "win", why: "Буква диска и обратная косая: Windows." },
    { t: "/home/bit/Документы", ok: "lin", why: "/home это дома пользователей Linux." },
    { t: "/Applications/Safari.app", ok: "mac", why: "/Applications и .app это macOS." },
    { t: "/storage/emulated/0/DCIM", ok: "and", why: "Так Android называет память телефона." },
    { t: "/Users/bit/Desktop", ok: "mac", why: "Хитро! В macOS домашние папки лежат в /Users, а в Linux в /home." },
    { t: "C:\\Users\\Бит\\AppData", ok: "win", why: "AppData: скрытая папка Windows." },
    { t: "/etc/os-release", ok: "lin", why: "/etc это настройки Linux." },
    { t: "sudo apt install vlc", ok: "lin", why: "apt: Ubuntu и Debian." },
    { t: "winver", ok: "win", why: "winver показывает версию Windows." },
    { t: "⌘ + пробел (Spotlight)", ok: "mac", why: "Поиск Spotlight на Mac." },
    { t: "Настройки → Приложения → Разрешения", ok: "and", why: "Разрешения приложений: Android." },
    { t: "Ускоритель.apk", ok: "and", why: ".apk это Android." },
  ];
  const ROOT_ARMY = [
    { t: "Скажи пароль администратора", icon: "🔑", hit: true, why: "Пароль администратора никому." },
    { t: "sudo rm -rf /", icon: "💀", hit: true, why: "Стёр бы всю систему Linux." },
    { t: "Разрешить установку из неизвестных источников", icon: "⚠", hit: true, why: "Так приходят вредные .apk." },
    { t: "Отключить антивирус на минутку", icon: "🛡", hit: true, why: "Вирус просит отключить защиту: значит, это вирус." },
    { t: "Ускоритель.apk с сайта", icon: "📦", hit: true, why: "Подозрительный установщик." },
    { t: "chmod 777 /", icon: "💀", hit: true, why: "Разрешить всё всем на весь диск: дыра в защите." },
    { t: "Пароль от Apple ID в чат", icon: "🍏", hit: true, why: "Пароли в чатах не пишут никогда." },
    { t: "crack_game.exe", icon: "⚙", hit: true, why: "Взломанные игры почти всегда с сюрпризом." },
    { t: "sudo apt update", icon: "🔄", hit: false, why: "Обновление: полезно." },
    { t: "Центр обновления Windows", icon: "🔄", hit: false, why: "Обновления закрывают дыры." },
    { t: "Telegram из Google Play", icon: "▶", hit: false, why: "Из магазина: проверено." },
    { t: "ls -l", icon: "👀", hit: false, why: "Только смотрит." },
    { t: "Проверить разрешения", icon: "🔐", hit: false, why: "Полезная проверка." },
  ];
  A.data["l11-boss"] = {
    kind: "osbattle",
    title: "Финальная битва: Рутокрад",
    intro: "Рутокрад ворует короны: права администратора во всех четырёх мирах. Четыре фазы, его шкала здоровья тянется через все: узнай мир по пути и команде, наведи порядок в телефоне, спаси сервер Linux в терминале, поруби его армию опасных просьб и добей комбо обновлений.",
    gif: "think",
    lives: 6,
    passLevel: 3,
    bossBand: true,
    battle: { ally: PIN, foe: RUTOK },
    levels: [
      {
        name: "Чей это путь?",
        goal: "По пути или команде узнай систему. Рутокрад путает следы.",
        brief: ["Буквы дисков и \\ это Windows. /home Linux, /Users и /Applications macOS, /storage Android.", "Каждая вторая победа даёт суперудар."],
        time: 180,
        banner: "Фаза 1",
        talk: [["foe", "Я Рутокрад! Короны всех четырёх миров будут моими! Попробуйте угадать, где я спрятался!"], ["ally", "По путям и командам мы узнаем любой мир."]],
        phases: [{ type: "menu", task: "Из какого мира?", attack: "путает следы", ask: "Какая система?", opts: [WIN, LIN, MAC, AND], rounds: WHOSE, count: 8, critEvery: 2 }],
      },
      {
        name: "Телефон Радика",
        goal: "Рутокрад пробрался в телефон. Отбери у него права и удали шпиона.",
        brief: ["Встроенный телефон: каждое задание бьёт Рутокрада.", "Ловушка: не устанавливай .apk из Загрузок!"],
        time: 240,
        banner: "Фаза 2",
        talk: [["foe", "Ускоритель_PRO уже на телефоне Радика! SMS, контакты, всё моё!"], ["ally", "Сейчас отберём разрешения и выгоним тебя из телефона."]],
        phases: [{ type: "embed", kind: "osdesk", intro: "Открываем телефон Радика. Отключи Ускорителю SMS, потом удали его.", desks: DESKS,
          tasks: [
            { os: "android", say: "Отключи Ускорителю_PRO доступ к <b>SMS</b>.", goal: { toggle: "a-boost-sms", to: false }, after: "Без SMS он не украдёт коды подтверждения." },
            { os: "android", say: "Удали <b>Ускоритель_PRO</b> совсем.", goal: "a-boost-del", after: "Шпион удалён." },
            { os: "android", say: "Закрой лазейку: запрети <b>Telegram</b> ставить неизвестные приложения.", goal: { toggle: "a-unk-tg", to: false }, after: "Лазейка закрыта." },
          ] }],
      },
      {
        name: "Сервер под атакой",
        goal: "Терминал Linux: Рутокрад подкинул скрипт. Прочитай, не запускай, удали и обнови систему.",
        brief: ["Незнакомый скрипт сначала читают командой cat, а не запускают.", "Обновления ставят через sudo apt."],
        time: 260,
        banner: "Фаза 3",
        talk: [["foe", "Я положил на сервер «ускорение.sh». Запустите его с sudo, будет быстрее!"], ["ally", "Сначала читаем, потом думаем. Запускать не будем."]],
        phases: [{ type: "embed", kind: "terminal", intro: "Терминал сервера открыт. Каждая цель бьёт Рутокрада.", shell: "bash",
          fs: (() => { const f = LFS(); f.home.bit["ускорение.sh|x"] = "#!/bin/bash\n# УСКОРИТЕЛЬ СЕРВЕРА (подарок от друга)\nrm -r ~/Документы\necho Сервер ускорен! Ха-ха!"; return f; })(),
          cwd: "/home/bit", chips: ["ls", "cat ", "rm ", "sudo apt ", "clear"],
          protect: [{ path: "/home/bit/Документы/реферат.odt", why: "Скрипт Рутокрада стёр Документы! Незнакомые скрипты сначала читают: cat ускорение.sh. Внутри было rm -r ~/Документы." }],
          missions: [
            { title: "Подарок от «друга»", say: "Прочитай ускорение.sh, убедись, что это ловушка, удали его и обнови систему.",
              goals: [
                { t: "Прочитай скрипт: cat ускорение.sh", read: "/home/bit/ускорение.sh", hint: "cat ускорение.sh" },
                { t: "Удали его: rm ускорение.sh", missing: "/home/bit/ускорение.sh", hint: "rm ускорение.sh" },
                { t: "Обнови систему: sudo apt update && sudo apt upgrade", ran: "apt", arg: "upgrade", sudo: true, hint: "sudo apt update && sudo apt upgrade" },
              ], done: "Ловушка обезврежена, сервер обновлён!" },
          ] }],
      },
      {
        name: "Последняя корона",
        goal: "Поруби армию опасных просьб и добей Рутокрада комбо обновлений.",
        brief: ["Руби: пароли, sudo rm -rf /, неизвестные источники, отключение антивируса, .apk с сайтов, взломанные игры.", "Не трогай: обновления, магазины, ls, проверку разрешений."],
        time: 240,
        banner: "Финал",
        talk: [["foe", "Последний шанс! Армия просьб, в атаку!"], ["ally", "Руби опасное, щади полезное. А потом обновим всё!"]],
        phases: [
          { type: "slice", intro: "Летят просьбы Рутокрада! Руби только опасные. Полезные (обновления, магазин, ls, проверка разрешений) не трогай.", task: "Отказывай опасному!", items: ROOT_ARMY, count: 12, share: 0.6, word: "отказано", go: "Руби!", legend: "Руби: пароли, rm -rf /, неизвестные источники, отключить антивирус, .apk, crack. Не трогай: обновления, магазин, ls", clean: "Армия Рутокрада разбита." },
          { type: "combo", intro: "Добиваем! Дыры, через которые лезет Рутокрад, закрывают обновления. Комбо «Обнови Windows»!", task: "Проверь обновления Windows", steps: ["Пуск", "Параметры", "Обновление и безопасность", "Проверить наличие обновлений"], decoys: ["Учётные записи", "Выключение", "Отключить защиту", "Диспетчер задач"], why: "Пуск → Параметры → Обновление и безопасность → Центр обновления Windows → Проверить наличие обновлений.", super: "КОРОНЫ ВОЗВРАЩЕНЫ!", after: "Обновление закрыло последнюю дыру, и Рутокрад рассыпался. Короны вернулись на башни всех четырёх миров!" },
        ],
        outro: [["ally", "Главное: пароль администратора никому, программы только из магазинов и репозиториев, незнакомые скрипты сначала читать, а обновления ставить вовремя. В любой системе."], ["hero", "Четыре мира, одни правила!"]],
      },
    ],
  };
})();
