// Сезон 3, урок 9 «Что такое ОС»: Драйверная улица, новые герои и новый злодей.
// Новые спрайты в assets/js/sprites-s3.js: Кернел (страж ядра), Квант (планировщик-секундомер),
// Висяк (зависшее окно «Не отвечает», злодей сезона) и Зомби-процессы. Старые герои тоже здесь.
// Новые фоны и эффекты сезона 3 описаны в шапке assets/js/story.js (kernel, desktop, cpu; freeze, shock, scan, bolt, warp, sparks).
//
// Выборы (localStorage «story-choices»):
//   l09-guess (boss | windows | wall)  что такое ОС, первая догадка             (intro)
//   l09-cores (one | all)               сколько программ работает на одном ядре   (g1)
//   l09-first (taskmgr | reboot | buy)  что делать, когда компьютер тормозит      (g2)
//   l09-liked (yes | meh | no)          понравился ли урок                        (finale)
(function () {
  const S = (window.STORIES = window.STORIES || {});
  const CAST3 = {
    kernel: { name: "Кернел", sprite: "kernel", x: 62, scale: 1.4, color: "#5ff3ff", voice: "kernel" },
    kvant: { name: "Квант", sprite: "kvant", x: 44, scale: 1.05, color: "#ffb020", voice: "kvant" },
    vis: { name: "Висяк", sprite: "visyak", x: 80, scale: 2.1, color: "#9fe0ff", voice: "visyak", idle: "float" },
    z1: { name: "Зомби-процесс", sprite: "zombie", x: 60, scale: 1, color: "#a3e635", voice: "zombie" },
    z2: { name: "Зомби-процесс", sprite: "zombie", x: 72, scale: 0.9, color: "#a3e635", voice: "zombie" },
    plata: { name: "Матрёна Плата", sprite: "plata", x: 70, scale: 1.35, color: "#5cf29a", voice: "plata" },
    radik: { name: "Радик", sprite: "radik", x: 84, scale: 1.25, color: "#ff8a5c", voice: "radik" },
    klava: { name: "Клава", sprite: "klava", x: 54, scale: 1.15, color: "#6cc7ff", voice: "klava" },
  };

  // Перед теорией 1
  S["l09-intro"] = {
    title: "Город, который не отвечает",
    cast: CAST3,
    beats: [
      { bg: "desktop", title: { kicker: "Сезон 3 · серия 1", text: "Город, который не отвечает", sub: "Драйверная улица. Внутри работающей Windows." } },
      { show: { bit: { x: 22, sprite: "bitHappy" }, radik: { x: 66, sprite: "radikHappy" } },
        say: "Учебный компьютер работает: Windows стоит, драйверы на месте. Класс впервые входит внутрь живой системы, на Драйверную улицу." },
      { who: "radik", do: "radik jump",
        say: "Окна, панель задач, часики в углу! Тут, наверное, живёт сама Windows?" },
      { fx: "freeze", sfx: "freeze", bg: "desktop:hang", mood: "frozen", do: "radik as radikShock; bit as bitShock",
        say: "И тут всё замерло. Окно игры побелело, курсор превратился в крутящееся колёсико." },
      { fx: "shock:vis", do: "vis enter right 82; vis as visyakLaugh; radik move 50", who: "vis", tone: "shout",
        say: "Не-е-е отвеча-а-аю! Я Висяк. Я сажусь на процессор и сижу. Ни работаю, ни ухожу. И скоро весь ваш город будет «Не отвечает»!" },
      { do: "z1 enter right 64", who: "z1",
        say: "Ыыы... мы процессы... нас закрыли... а мы остались..." },
      { fx: "scan bolt:vis", sfx: "bolt", do: "kernel enter left 36; kernel as kernelAngry; vis as visyakHurt", who: "kernel", tone: "shout",
        say: "Стоп. В этой системе процессор раздаю я. Кернел, страж ядра. Ни один процесс не будет сидеть на нём вечно." },
      { fx: "smoke:80", do: "vis poof; z1 poof", mood: null, bg: "desktop",
        say: "Висяк рассыпался ледяной крошкой, но пообещал вернуться." },
      { do: "kernel as kernel", who: "kernel",
        say: "Новенькие? Добро пожаловать в операционную систему. Я её сердце, ядро. А вы вообще знаете, что такое ОС?" },
      { do: "bit as bit", who: "bit", to: "reader",
        say: "Как думаешь, что такое операционная система?",
        choice: [
          { label: "Главная программа, которая управляет компьютером", go: "g-boss", value: "boss" },
          { label: "Это и есть Windows", go: "g-win", value: "windows" },
          { label: "Рабочий стол с обоями и значками", go: "g-wall", value: "wall" },
        ],
        remember: "l09-guess", after: "go" },
      { label: "g-boss", do: "kernel as kernelHappy", who: "kernel", goto: "go",
        say: "Точно. Главная программа: управляет железом и даёт работать всем остальным. Ты прирождённый сисадмин." },
      { label: "g-win", who: "kernel", goto: "go",
        say: "Windows одна из ОС. Ещё есть Linux, macOS, Android, iOS. И ОС есть даже в роутере, телевизоре и стиральной машине." },
      { label: "g-wall", do: "kernel as kernelShock", who: "kernel",
        say: "Обои? Рабочий стол это только витрина, верхушка айсберга. Под ним я, драйверы и десятки служб." },
      { who: "kernel", goto: "go", say: "Пойдём вниз, покажу, как всё устроено." },
      { label: "go", bg: "kernel", fx: "warp", sfx: "warp", mood: "core", do: "kernel as kernel; bit as bitCool", who: "kernel", sign: "ЗАДАЧА: ПОНЯТЬ, ЧТО ТАКОЕ ОС",
        say: "Это зал ядра. Кольца вокруг меня это слои системы. Сейчас разберём их по очереди." },
    ],
  };

  // После игры 1, перед теорией 2 (процессы и планировщик)
  S["l09-g1"] = {
    title: "Девочка-секундомер",
    cast: CAST3,
    beats: [
      { bg: "cpu", fx: "warp", sfx: "warp", show: { bit: { x: 22, sprite: "bit" }, kernel: { x: 74, sprite: "kernel" } },
        say: "Слои разобрали. Кернел ведёт класс в самое горячее место: внутрь процессора." },
      { fx: "sparks:kvant", sfx: "sparks", do: "kvant enter right 48; kvant as kvantHappy", who: "kvant",
        say: "Тик-так, тик-так! Привет! Я Квант, планировщик. Каждые 20 миллисекунд я решаю, кто сейчас работает на процессоре. Это 50 раз в секунду!" },
      { who: "bit", do: "bit as bitShock",
        say: "Пятьдесят раз в секунду?! А зачем так часто?" },
      { do: "kvant jump", who: "kvant",
        say: "Потому что программ сотни, а ядер у процессора всего несколько. Вот смотри: музыка, браузер, игра, антивирус. Все хотят считать!" },
      { do: "z1 enter right 86; z1 as zombie", who: "z1",
        say: "Ыыы... и мы хотим... дай квант..." },
      { do: "kvant as kvantShock", who: "kvant",
        say: "А вы вообще закрытые! Вас только почистить. Кыш!" },
      { fx: "boom:z1", do: "z1 poof", who: "kvant",
        say: "Так вот, вопрос на засыпку." },
      { do: "bit as bit", who: "bit", to: "reader",
        say: "Сколько программ одновременно работает на одном ядре процессора?",
        choice: [
          { label: "Одна, а остальные по очереди, очень быстро", go: "c-one", value: "one" },
          { label: "Все сразу", go: "c-all", value: "all" },
        ],
        remember: "l09-cores", after: "after" },
      { label: "c-one", do: "kvant as kvantHappy; kvant jump", who: "kvant", goto: "after",
        say: "Да! В каждое мгновение одна. Но я так быстро их меняю, что человеку кажется, будто все работают вместе." },
      { label: "c-all", do: "kvant as kvantShock", who: "kvant", goto: "after",
        say: "Кажется, что все, а на самом деле одна! Остальные ждут своей очереди. Это мой фокус. Сейчас покажу на карусели." },
      { label: "after", who: "kernel", sign: "ЗАДАЧА: РАЗОБРАТЬСЯ С ПРОЦЕССАМИ",
        say: "Программа, процесс, квант, многозадачность. Разберёмся, а потом ты сам станешь планировщиком." },
    ],
  };

  // После игры 2, перед теорией 3 (память и Диспетчер задач)
  S["l09-g2"] = {
    title: "Пожиратель памяти",
    cast: CAST3,
    beats: [
      { bg: "desktop", show: { radik: { x: 70, sprite: "radikShock" }, klava: { x: 46, sprite: "klava" } },
        say: "Тем временем у Радика дома компьютер ползёт как черепаха." },
      { who: "radik",
        say: "Открыл всего одну игру, браузер, музыку, ну ещё 40 вкладок. И Windows пишет: «Недостаточно памяти»!" },
      { fx: "freeze", sfx: "freeze", mood: "frozen", bg: "desktop:hang", do: "vis enter right 84; vis as visyakLaugh", who: "vis",
        say: "Хе-хе. Я тут тихонько ем память. По чуть-чуть, каждую секунду. Беру и не отдаю. Скоро займу всё!" },
      { do: "klava as klavaShock", who: "klava",
        say: "Это же утечка памяти! Программа берёт память и забывает её вернуть." },
      { do: "radik as radik", who: "radik", to: "reader",
        say: "Что делать? Что делаем первым?",
        choice: [
          { label: "Открыть Диспетчер задач и посмотреть", go: "f-tm", value: "taskmgr" },
          { label: "Выдернуть шнур из розетки", go: "f-pull", value: "reboot" },
          { label: "Купить новый компьютер", go: "f-buy", value: "buy" },
        ],
        remember: "l09-first", after: "after" },
      { label: "f-tm", fx: "scan", sfx: "scan", bg: "desktop:taskmgr", mood: null, do: "klava as klavaHappy", who: "klava", goto: "after",
        say: "Ctrl + Shift + Esc! Вот он, Диспетчер задач: видно, кто сколько ест процессора и памяти." },
      { label: "f-pull", fx: "shake", sfx: "thump", do: "radik as radikShock", who: "klava",
        say: "Стой! Выдернешь шнур, и всё несохранённое пропадёт, а Windows может испортить файлы на диске. Сначала смотрим, кто виноват." },
      { fx: "scan", sfx: "scan", bg: "desktop:taskmgr", mood: null, who: "klava", goto: "after",
        say: "Ctrl + Shift + Esc. Вот, Диспетчер задач." },
      { label: "f-buy", do: "radik as radikHappy", who: "radik",
        say: "Хотя… новый компьютер я бы не отказался." },
      { fx: "scan", sfx: "scan", bg: "desktop:taskmgr", mood: null, do: "klava as klavaAngry", who: "klava", goto: "after",
        say: "Висяк и в новом заведётся. Сначала найдём виновника: Ctrl + Shift + Esc, Диспетчер задач." },
      { label: "after", fx: "bolt:vis", sfx: "bolt", do: "vis as visyakHurt", who: "vis",
        say: "Ай! Меня видно в списке! Я ещё вернусь, и не один!" },
      { fx: "smoke:84", do: "vis poof", who: "kernel", sign: "ЗАДАЧА: ПАМЯТЬ И ДИСПЕТЧЕР ЗАДАЧ",
        name: "Кернел (из динамика)",
        say: "Разберёмся, как ОС делит память, что такое подкачка и как читать Диспетчер задач." },
    ],
  };

  // После практики, перед теорией 4 и боссом
  S["l09-raid"] = {
    title: "Штурм ядра",
    cast: CAST3,
    beats: [
      { bg: "kernel:alarm", mood: "alarm", sfx: "alarm", fx: "flash",
        show: { kernel: { x: 50, sprite: "kernelShock" }, kvant: { x: 30, sprite: "kvantShock" }, bit: { x: 14, sprite: "bitShock" } },
        say: "Тревога в зале ядра! Ядро горит красным." },
      { fx: "freeze shock:vis", sfx: "freeze", do: "vis enter right 80; vis as visyakLaugh; z1 enter right 64", who: "vis", tone: "shout",
        say: "Хватит сидеть в приложениях! Я иду в ЯДРО. Там полные права, вся память, всё железо. Заморожу всю систему разом!" },
      { do: "kernel as kernelAngry; kernel charge", fx: "bolt:vis", sfx: "bolt", who: "kernel", tone: "shout",
        say: "В ядро так просто не попадают! Обычные программы живут в режиме пользователя. Каждый их шаг в ядро проходит через мою проверку." },
      { fx: "sparks:z1", do: "z1 as zombie", who: "z1",
        say: "Ыыы... а мы... попросим у пользователя права администратора..." },
      { do: "kvant jump", who: "kvant",
        say: "Тогда выскочит окно «Разрешить изменения?». И кто нажмёт «Да» неизвестному издателю, тот сам впустит Висяка!" },
      { do: "bit as bitCool", who: "plata", name: "Матрёна Плата (по связи)",
        say: "Вот почему в Windows есть права пользователей и это окно. Разберитесь, как ОС защищает себя, и в бой." },
      { fx: "rumble", do: "vis as visyak", sign: "ФИНАЛЬНАЯ БИТВА: ВИСЯК",
        say: "Висяк уходит в лёд и собирает армию зомби-процессов. Финальная битва после последнего блока теории." },
    ],
  };

  // Финал: после победы над боссом
  S["l09-finale"] = {
    title: "Оттепель",
    cast: CAST3,
    beats: [
      { bg: "kernel:frozen", mood: "frozen", show: { vis: { x: 70, sprite: "visyakHurt" } },
        say: "Последний Висяк снят с задачи. Лёд на кольцах ядра трещит." },
      { fx: "shock:vis bolt:vis", sfx: "shock", do: "vis poof", bg: "kernel", mood: "core",
        say: "Бах! Висяк разлетается на снежинки, кольца снова крутятся." },
      { fx: "confetti", sfx: "fanfare",
        show: { bit: { x: 18, sprite: "bitHappy" }, kvant: { x: 36, sprite: "kvantHappy" }, kernel: { x: 56, sprite: "kernelHappy" }, radik: { x: 76, sprite: "radikHappy" }, klava: { x: 92, sprite: "klavaHappy" } },
        say: "Процессор свободен, память вернулась, музыка играет без рывков." },
      { if: { "l09-cores": "all" }, who: "kvant",
        say: "Ну что, теперь веришь, что на одном ядре в каждый миг работает одна программа? Тик-так!" },
      { if: { "l09-first": "reboot" }, who: "radik",
        say: "Шнур больше не выдёргиваю. Сначала Ctrl + Shift + Esc." },
      { if: { "l09-first": ["taskmgr", "buy"] }, who: "radik",
        say: "Я нашёл у себя виджет погоды с утечкой памяти. Компьютер теперь летает, и новый не нужен." },
      { who: "kernel", do: "kernel as kernelHappy",
        say: "Хорошо поработали. Запомните: ОС управляет железом, делит процессор и память и охраняет программы друг от друга." },
      { do: "bit as bit", who: "bit", to: "reader",
        say: "Слушай, честно: тебе этот урок зашёл?",
        choice: [
          { label: "Да, было круто", go: "liked-yes", value: "yes" },
          { label: "Так себе", go: "liked-meh", value: "meh" },
          { label: "Скучно", go: "liked-no", value: "no" },
        ],
        remember: "l09-liked", after: "hook" },
      { label: "liked-yes", do: "bit as bitHappy; bit jump", fx: "sparks:bit", who: "bit", goto: "hook",
        say: "Ура! Тогда дома нажми Ctrl + Shift + Esc при взрослых и найди, кто у тебя ест больше всего памяти. Только смотреть!" },
      { label: "liked-meh", who: "kernel", goto: "hook",
        say: "Скажи учителю, что было интересно, а что нет. Так уроки становятся лучше." },
      { label: "liked-no", sfx: "sad", do: "bit as bitCry", who: "bit", goto: "hook",
        say: "Эх. Спасибо, что честно. Расскажи учителю, где было скучно. Это не жалоба, это баг-репорт." },
      { label: "hook", sign: "ДАЛЬШЕ: ФАЙЛЫ, ПУТИ И КОМАНДНАЯ СТРОКА", fx: "bits", do: "bit as bit; kvant as kvant",
        say: "А в следующей серии Кернел откроет чёрное окно, где компьютером управляют одними словами: командную строку." },
    ],
  };
})();
