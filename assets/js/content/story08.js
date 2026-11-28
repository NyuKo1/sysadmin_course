// Сезон 2, урок 8 «Установка Windows 10 LTSC и драйверы»: Глюк.exe выгнан из таблиц разделов и прячется в установщике.
// Герои те же, что в уроках 5–7 (спрайты в assets/js/sprites-hd.js): Матрёна Плата, Радик, Клава, Глюк.exe и Байты.
//
// Выборы (localStorage «story-choices»):
//   l08-edition (ltsc | w11 | pirate)  какую Windows ставить на учебный ПК       (intro)
//   l08-pack    (ven | pack)           что делать с восклицательными знаками      (g2)
//   l08-liked   (yes | meh | no)       понравился ли урок                         (finale)
// Финал вспоминает l08-pack и l07-split из прошлого урока.
(function () {
  const S = (window.STORIES = window.STORIES || {});
  const CAST2 = {
    plata: { name: "Матрёна Плата", sprite: "plata", x: 70, scale: 1.35, color: "#5cf29a", voice: "plata" },
    radik: { name: "Радик", sprite: "radik", x: 84, scale: 1.25, color: "#ff8a5c", voice: "radik" },
    klava: { name: "Клава", sprite: "klava", x: 54, scale: 1.15, color: "#6cc7ff", voice: "klava" },
    boss: { name: "Глюк.exe", sprite: "glitchBoss", x: 80, scale: 2.2, color: "#c58bff", voice: "boss", idle: "float" },
    px1: { name: "Битый пиксель", sprite: "deadPixel", x: 62, scale: 0.95, color: "#ff8a8a", voice: "glitch" },
  };

  // Перед теорией 1: пустой размеченный диск
  S["l08-intro"] = {
    title: "Дом без жильцов",
    cast: CAST2,
    beats: [
      { bg: "boot", title: { kicker: "Сезон 2 · серия 4", text: "Дом без жильцов", sub: "Диск размечен. Осталось заселить систему." } },
      { show: { bit: { x: 26, sprite: "bitHappy" }, klava: { x: 50, sprite: "klavaHappy" }, plata: { x: 72, sprite: "plata" } },
        say: "Учебный компьютер собран, BIOS настроен, диск размечен. Класс включает его, и на экране только одна строчка: «No bootable device»." },
      { do: "radik enter right 88; radik as radikShock", who: "radik", tone: "shout",
        say: "Опять сломалось?! Мы же всё сделали правильно!" },
      { who: "plata", do: "plata as plataHappy",
        say: "Ничего не сломалось. Склад размечен, полки стоят, а работать на складе некому. На диске нет операционной системы." },
      { fx: "glitch shake", sfx: "glitch", bg: "boot:flash", do: "boss enter right 80; boss as glitchBossLaugh", who: "boss", tone: "shout",
        say: "Ха! Из таблиц разделов вы меня выгнали, так я спрятался в УСТАНОВЩИКЕ. Подменю флешку, перепутаю диски, а драйверы вам дам свои. Особенные!" },
      { fx: "smoke:80", do: "boss poof",
        say: "Глюк рассыпался пикселями и утёк куда-то в образ Windows." },
      { do: "mega enter left 40", who: "mega",
        say: "Установить Windows... В моё время это были двадцать дискет и целый вечер. Если двенадцатая дискета не читалась, всё сначала!" },
      { do: "bit as bit", who: "bit", to: "reader",
        say: "Какую Windows поставим на учебный компьютер?",
        choice: [
          { label: "LTSC: долгая поддержка и ничего лишнего", go: "e-ltsc", value: "ltsc" },
          { label: "Самую новую Windows 11", go: "e-w11", value: "w11" },
          { label: "Сборку с торрента «Windows Ultimate Turbo»", go: "e-pirate", value: "pirate" },
        ],
        remember: "l08-edition", after: "go" },
      { label: "e-ltsc", do: "bit as bitHappy; bit jump", who: "plata", goto: "go",
        say: "Отличный выбор для класса. Годами не меняется, нет рекламы и Магазина, обновления безопасности приходят каждый месяц." },
      { label: "e-w11", who: "klava",
        say: "Windows 11 хорошая, но ей нужен TPM 2.0 и новый процессор. А в классе есть и старые компьютеры." },
      { who: "plata", goto: "go",
        say: "Посмотрим на железо и решим. Для учебного ПК удобнее LTSC, а Windows 11 разберём рядом." },
      { label: "e-pirate", sfx: "glitch", fx: "glitch", do: "radik as radikHappy", who: "radik",
        say: "Turbo! Там всё уже активировано и ускорено!" },
      { do: "plata as plataShock", who: "plata", goto: "go",
        say: "И неизвестно кем собрано. Такие сборки это пиратство, а внутри часто майнеры и шпионы. Именно туда Глюк и любит прятаться." },
      { label: "go", do: "plata as plata", who: "plata", sign: "ЗАДАЧА: ВЫБРАТЬ СИСТЕМУ",
        say: "Начнём с выбора: какие бывают Windows, что такое LTSC и хватит ли железа." },
    ],
  };

  // После игры 1, перед теорией 2 (флешка и установщик)
  S["l08-g1"] = {
    title: "Флешка с сюрпризом",
    cast: CAST2,
    beats: [
      { bg: "lab:on", show: { bit: { x: 24, sprite: "bitCool" }, radik: { x: 70, sprite: "radikHappy" } },
        say: "Систему выбрали: Windows 10 LTSC. Образ скачан с сайта Microsoft. Осталось сделать загрузочную флешку." },
      { who: "radik",
        say: "У меня есть флешка! Правда, на ней фотки с лета. Ну ничего, образ же просто рядом положится?" },
      { do: "klava enter left 50; klava as klavaShock", who: "klava",
        say: "Не положится. Rufus отформатирует флешку целиком. Сначала фото на компьютер, потом запись." },
      { sfx: "glitch", fx: "glitch", do: "px1 enter right 62", who: "px1",
        say: "Хи-хи. А в Rufus в списке устройств ещё и внешний диск с бэкапом. Выберете не то, и прощай бэкап!" },
      { fx: "boom:px1", do: "px1 poof", sfx: "zap", who: "plata", sign: "ЗАДАЧА: СДЕЛАТЬ ФЛЕШКУ И ПОСТАВИТЬ WINDOWS",
        say: "Поэтому сисадмин всегда смотрит на размер и название устройства. Разберёмся, как пишут флешку, как с неё загрузиться и что нажимать в установщике." },
    ],
  };

  // После игры 2, перед теорией 3 (драйверы)
  S["l08-g2"] = {
    title: "Восклицательные знаки",
    cast: CAST2,
    beats: [
      { bg: "monitor:broken", show: { radik: { x: 72, sprite: "radik" }, mega: { x: 40, sprite: "mega" } },
        say: "Windows установилась! Но картинка огромная и мутная, звука нет, а значок сети перечёркнут." },
      { who: "radik", do: "radik as radikShock",
        say: "Разрешение 800 на 600! Интернета нет! Мы что, поставили Windows из 1995 года?" },
      { who: "mega",
        say: "Это мне знакомо. Системе не хватает драйверов. В моё время их везли на дискетах в коробке с каждой деталью." },
      { fx: "glitch", sfx: "glitch", do: "boss enter right 84; boss as glitchBossLaugh", who: "boss",
        say: "Зачем мучиться? Вот мой драйвер-пак: тысяча драйверов в одном файле! Нажми «Установить всё», и готово. Честно-честно." },
      { do: "bit as bitShock", who: "bit", to: "reader",
        say: "Что делаем с восклицательными знаками?",
        choice: [
          { label: "Смотрим ИД оборудования и качаем у производителя", go: "p-ven", value: "ven" },
          { label: "Ставим драйвер-пак, так быстрее", go: "p-pack", value: "pack" },
        ],
        remember: "l08-pack", after: "after" },
      { label: "p-ven", do: "bit as bitHappy", who: "plata", goto: "after",
        say: "Верно. У каждого устройства есть паспорт, ИД оборудования. По нему видно, кто его сделал и где брать драйвер." },
      { label: "p-pack", sfx: "sad", fx: "shake",
        say: "Радик нажал «Установить всё». Через минуту в системе три тулбара, браузер-«ускоритель» и вентилятор воет: Глюк майнит на нашей видеокарте." },
      { who: "plata", goto: "after",
        say: "Ничего, откатимся точкой восстановления. А драйверы будем ставить правильно: от производителя." },
      { label: "after", fx: "smoke:84", do: "boss poof", who: "plata", sign: "ЗАДАЧА: ПОСТАВИТЬ ДРАЙВЕРЫ",
        say: "Разберёмся, что такое драйвер, как читать Диспетчер устройств и почему драйвер сети ставят первым." },
    ],
  };

  // После практики: перед теорией 4 и боссом
  S["l08-raid"] = {
    title: "Синий экран",
    cast: CAST2,
    beats: [
      { bg: "boot", mood: "dark", sfx: "alarm", fx: "flash",
        show: { plata: { x: 70, sprite: "plataShock" }, bit: { x: 26, sprite: "bitShock" }, klava: { x: 48, sprite: "klava" } },
        say: "Учебный ПК работает, все устройства без восклицательных знаков. Но по Памятьвилю снова тревога." },
      { do: "radik enter right 88; radik as radikShock", who: "radik",
        say: "У меня синий экран! «На вашем ПК возникла проблема». Перезагружается и снова синий!" },
      { do: "klava as klavaShock", who: "klava",
        say: "А я ставлю Windows на ноутбук, и установщик пишет, что дисков нет. Вообще! А SSD внутри есть, я проверяла." },
      { fx: "glitch shake", sfx: "glitch", do: "boss enter right 80; boss as glitchBossLaugh", who: "boss", tone: "shout",
        say: "Это я подложил Радику кривой драйвер, а у Клавы спрятал диск за контроллером. Без меня вы теперь никуда!" },
      { do: "plata as plata", who: "plata", sign: "ФИНАЛЬНАЯ БИТВА: ГЛЮК В УСТАНОВЩИКЕ",
        say: "Обойдёмся. Безопасный режим, откат драйвера и кнопка «Загрузить драйвер» в установщике. Сначала научимся, потом битва." },
    ],
  };

  // Финал: после победы над боссом
  S["l08-finale"] = {
    title: "Новоселье",
    cast: CAST2,
    beats: [
      { bg: "boot:uefi", say: "Последний драйвер встал на место. Глюк.exe вылетел из установщика вместе со своим драйвер-паком." },
      { bg: "lab:on", mood: null, fx: "confetti", sfx: "fanfare",
        show: { bit: { x: 26, sprite: "bitHappy" }, nibble: { x: 10, sprite: "nibbleHappy" }, plata: { x: 70, sprite: "plataHappy" }, klava: { x: 50, sprite: "klavaHappy" }, radik: { x: 86, sprite: "radikHappy" } },
        say: "На учебном ПК чистая Windows: ни одного восклицательного знака, картинка чёткая, звук есть." },
      { if: { "l08-pack": "pack" }, who: "radik",
        say: "Драйвер-паки больше никогда. Майнер Глюка съел половину видеокарты, пока мы его не выгнали." },
      { if: { "l08-pack": "ven" }, who: "radik",
        say: "Я теперь знаю коды наизусть: 10DE NVIDIA, 8086 Intel, 10EC Realtek. Спросите меня ночью!" },
      { if: { "l07-split": "two" }, who: "klava",
        say: "И хорошо, что на прошлом уроке ты делил диск на C: и D:. При переустановке D: даже не тронули." },
      { who: "mega",
        say: "Двадцать дискет против одной флешки и двадцати минут. Прогресс, однако." },
      { do: "bit as bit", who: "bit", to: "reader",
        say: "Слушай, честно: тебе этот урок зашёл?",
        choice: [
          { label: "Да, было круто", go: "liked-yes", value: "yes" },
          { label: "Так себе", go: "liked-meh", value: "meh" },
          { label: "Скучно", go: "liked-no", value: "no" },
        ],
        remember: "l08-liked", after: "hook" },
      { label: "liked-yes", do: "bit as bitHappy; bit jump", who: "bit", goto: "hook",
        say: "Ура! Тогда дома открой Диспетчер устройств со взрослыми и найди ИД оборудования своей видеокарты. Только смотреть!" },
      { label: "liked-meh", who: "plata", goto: "hook",
        say: "Скажи учителю, что было интересно, а что нет. Так уроки становятся лучше." },
      { label: "liked-no", sfx: "sad", do: "bit as bitCry", who: "bit", goto: "hook",
        say: "Эх. Спасибо, что честно. Расскажи учителю, где было скучно. Это не жалоба, это баг-репорт." },
      { label: "hook", sign: "ВПЕРЕДИ: ЭКЗАМЕН МЕСЯЦА И ДРАЙВЕРНАЯ УЛИЦА", fx: "bits", do: "bit as bit",
        say: "Сезон 2 позади: собрали, настроили, разметили и установили. Впереди экзамен месяца, а потом новая часть: «Что такое операционная система»." },
    ],
  };
})();
