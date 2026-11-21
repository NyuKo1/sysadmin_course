// Сезон 2, урок 7 «Диски и разделы»: Глюк.exe изгнан из прошивки и забрался в таблицы разделов.
// Герои те же, что в уроках 5–6 (спрайты в assets/js/sprites-hd.js): Матрёна Плата, Радик, Клава, Глюк.exe и Байты.
//
// Выборы (localStorage «story-choices»):
//   l07-split  (two | one | many)     как делить новый диск                      (intro)
//   l07-format (cancel | yes)         флешка RAW просит отформатировать           (g2)
//   l07-liked  (yes | meh | no)       понравился ли урок                          (finale)
// Финал вспоминает l07-format и l06-radik из прошлого урока.
(function () {
  const S = (window.STORIES = window.STORIES || {});
  const CAST2 = {
    plata: { name: "Матрёна Плата", sprite: "plata", x: 70, scale: 1.35, color: "#5cf29a", voice: "plata" },
    radik: { name: "Радик", sprite: "radik", x: 84, scale: 1.25, color: "#ff8a5c", voice: "radik" },
    klava: { name: "Клава", sprite: "klava", x: 54, scale: 1.15, color: "#6cc7ff", voice: "klava" },
    boss: { name: "Глюк.exe", sprite: "glitchBoss", x: 80, scale: 2.2, color: "#c58bff", voice: "boss", idle: "float" },
    px1: { name: "Битый пиксель", sprite: "deadPixel", x: 62, scale: 0.95, color: "#ff8a8a", voice: "glitch" },
  };

  // Перед теорией 1: пустой диск-склад
  S["l07-intro"] = {
    title: "Склад без стен",
    cast: CAST2,
    beats: [
      { bg: "warehouse", title: { kicker: "Сезон 2 · серия 3", text: "Склад без стен", sub: "BIOS готов загружать. Но куда?" } },
      { show: { bit: { x: 26, sprite: "bitHappy" }, klava: { x: 50, sprite: "klavaHappy" }, plata: { x: 72, sprite: "plata" } },
        say: "Порядок загрузки правильный, прошивка свежая. Класс поставил в компьютер новенький SSD на 1 ТБ и включил его." },
      { do: "radik enter right 88; radik as radikShock", who: "radik", tone: "shout",
        say: "Обман! На коробке терабайт, а Windows... то есть установщик пишет 931 гигабайт! Где мои 69 гигабайт? Я их не ел!" },
      { do: "klava as klava", who: "klava",
        say: "И вообще установщик говорит, что диск «не распределён». Это как?" },
      { who: "plata", do: "plata as plataHappy",
        say: "Новый диск как огромный пустой склад: ни стен, ни полок, ни описи. Положить туда ничего нельзя, пока не разметишь." },
      { fx: "glitch shake", sfx: "glitch", bg: "warehouse:wrong", do: "boss enter right 80; boss as glitchBossLaugh", who: "boss", tone: "shout",
        say: "А вот и я! Из прошивки вы меня выгнали, так я переехал в ТАБЛИЦЫ РАЗДЕЛОВ. Сотру опись, перепутаю буквы, и ни один файл Памятьвиля не найдётся!" },
      { fx: "smoke:80", do: "boss poof",
        say: "Глюк.exe рассыпался и утёк куда-то в первые секторы диска." },
      { do: "mega enter left 40", who: "mega",
        say: "Таблица разделов... В моё время был один диск на 40 мегабайт, и мы делили его на C: и D:, чтобы казалось, что дисков два. Солидно!" },
      { do: "bit as bit", who: "bit", to: "reader",
        say: "Слушай, а как бы ты поделил новый диск на 1 ТБ?",
        choice: [
          { label: "Два раздела: Windows и мои файлы", go: "s-two", value: "two" },
          { label: "Один большой, зачем делить", go: "s-one", value: "one" },
          { label: "Десять разделов, для порядка", go: "s-many", value: "many" },
        ],
        remember: "l07-split", after: "go" },
      { label: "s-two", do: "bit as bitHappy; bit jump", who: "plata", goto: "go",
        say: "Хороший выбор. Сломается Windows, переустановишь C:, а файлы на D: останутся целы." },
      { label: "s-one", who: "klava", goto: "go",
        say: "Тоже можно: так делает установщик Windows по умолчанию. Только служебные разделы он всё равно добавит сам. Увидишь какие." },
      { label: "s-many", do: "radik as radikHappy", who: "radik",
        say: "Десять! C:, D:, E:, F:... до M:! Красота!" },
      { who: "plata", goto: "go",
        say: "А потом на одном разделе кончится место, а на девяти других пусто. Делить надо с умом." },
      { label: "go", do: "plata as plata", who: "plata", sign: "ЗАДАЧА: РАЗОБРАТЬСЯ С ОПИСЬЮ",
        say: "Начнём с главного: из чего состоит диск, что такое раздел и куда делись гигабайты Радика." },
    ],
  };

  // После игры 1, перед теорией 2 (файловые системы)
  S["l07-g1"] = {
    title: "Флешка просит пощады",
    cast: CAST2,
    beats: [
      { bg: "lab:on", show: { bit: { x: 24, sprite: "bitCool" }, radik: { x: 70, sprite: "radikHappy" } },
        say: "Гигабайты Радика нашлись: просто их считали в разных единицах. Радик успокоился и решил скинуть друзьям фильм на 6 ГБ." },
      { who: "radik",
        say: "Флешка на 64 гигабайта, пустая! Копирую... «Файл слишком велик для конечной файловой системы». Да он же в десять раз меньше флешки!" },
      { sfx: "glitch", fx: "glitch", do: "px1 enter right 62", who: "px1",
        say: "Хи-хи. Твоя флешка в FAT32. А в FAT32 файл больше 4 гигабайт не помещается, хоть лопни." },
      { do: "nibble enter left 10; nibble as nibbleShock", who: "nibble",
        say: "А моя флешка вообще пишет: «Чтобы использовать диск, сначала отформатируйте его». Там проект для школы!" },
      { do: "bit as bitShock", who: "bit", to: "reader",
        say: "Нибл тянется к кнопке «Форматировать диск». Что ему сказать?",
        choice: [
          { label: "Стой! Отмена, сначала спасаем файлы", go: "f-cancel", value: "cancel" },
          { label: "Жми, раз Windows просит", go: "f-yes", value: "yes" },
        ],
        remember: "l07-format", after: "after" },
      { label: "f-cancel", do: "bit as bitHappy", who: "klava", goto: "after",
        say: "Правильно! Если Windows просит отформатировать диск с важными файлами, это не совет, а ловушка. Форматирование сотрёт оглавление насовсем." },
      { label: "f-yes", sfx: "sad", fx: "shake", do: "nibble as nibbleShock",
        say: "Нибл нажал. Полоска пробежала за две секунды. Флешка чистая и пустая. Проект исчез из оглавления." },
      { who: "plata", goto: "after",
        say: "Не плачь. Быстрое форматирование стирает только оглавление, сами файлы пока на месте. Ничего туда не пиши, и в конце урока попробуем их достать." },
      { label: "after", fx: "boom:px1", do: "px1 poof", sfx: "zap", who: "plata", sign: "ЗАДАЧА: ПОНЯТЬ ФАЙЛОВЫЕ СИСТЕМЫ",
        say: "Обе беды из-за одного и того же: файловой системы. Разберёмся, какие они бывают и с кем дружат." },
    ],
  };

  // После игры 2, перед теорией 3 (разметка под систему)
  S["l07-g2"] = {
    title: "Ненужные разделы",
    cast: CAST2,
    beats: [
      { bg: "monitor", show: { radik: { x: 72, sprite: "radik" }, mega: { x: 40, sprite: "mega" } },
        say: "Мегабайт открыл на своём компьютере «Управление дисками» и нахмурился." },
      { who: "mega",
        say: "Что за безобразие? Какой-то «Системный раздел EFI» на 100 мегабайт, «Раздел восстановления»... Я их не создавал! Это всё Глюк, удалю!" },
      { fx: "glitch", sfx: "glitch", do: "boss enter right 84; boss as glitchBossLaugh", who: "boss",
        say: "Да-да, удаляй! Это всё мусор! Особенно маленький, на 100 мегабайт. Он вообще ни на что не влияет. Честно-честно." },
      { do: "plata enter right 86; plata as plataShock", who: "plata", tone: "shout",
        say: "Стоп! В разделе EFI лежит загрузчик Windows. Удалишь его, и UEFI просто не найдёт, что запускать." },
      { fx: "smoke:84", do: "boss poof",
        say: "Глюк зашипел и спрятался обратно в секторы." },
      { who: "plata", sign: "ЗАДАЧА: РАЗМЕТИТЬ ПРАВИЛЬНО",
        say: "Установщик создаёт служебные разделы не просто так. Разберёмся, какие разделы нужны Windows на UEFI, на старом BIOS и когда на диске живут две системы." },
    ],
  };

  // После практики: перед теорией 4 и боссом
  S["l07-raid"] = {
    title: "Налёт на таблицы",
    cast: CAST2,
    beats: [
      { bg: "warehouse:wrong", mood: "dark", sfx: "alarm", fx: "flash",
        show: { plata: { x: 70, sprite: "plataShock" }, bit: { x: 26, sprite: "bitShock" }, klava: { x: 48, sprite: "klava" } },
        say: "Флешки вернули как были. Но по всему Памятьвилю загудели тревоги." },
      { do: "radik enter right 88; radik as radikShock", who: "radik",
        say: "У меня пропал диск с играми! Совсем! В Проводнике его нет, а в Управлении дисками чёрная полоса «Не распределена»!" },
      { do: "mega enter left 40; mega as megaHappy", who: "mega",
        say: "А мой старенький жёсткий диск щёлкает, как кузнечик. Там весь мой архив с девяносто восьмого года." },
      { fx: "glitch shake", sfx: "glitch", do: "boss enter right 80; boss as glitchBossLaugh", who: "boss", tone: "shout",
        say: "Это я! Стёр раздел, перепутал буквы, забил ваш C:. А сейчас вы сами в панике нажмёте «Форматировать» и доделаете мою работу!" },
      { do: "klava as klavaHappy", who: "klava",
        say: "Не нажмём. Удалённый раздел ещё можно вернуть, если ничего не записывать поверх. А щёлкающий диск сначала копируем, а потом лечим." },
      { who: "plata", sign: "ФИНАЛЬНАЯ БИТВА: УПРАВЛЕНИЕ ДИСКАМИ",
        say: "Сначала научимся пользоваться Управлением дисками и спасать файлы. Потом битва." },
    ],
  };

  // Финал: после победы над боссом
  S["l07-finale"] = {
    title: "Всё по полочкам",
    cast: CAST2,
    beats: [
      { bg: "warehouse", say: "Последняя таблица разделов записана. Глюк.exe вылетел из первого сектора, как пробка." },
      { bg: "lab:on", mood: null, fx: "confetti", sfx: "fanfare",
        show: { bit: { x: 26, sprite: "bitHappy" }, nibble: { x: 10, sprite: "nibbleHappy" }, plata: { x: 70, sprite: "plataHappy" }, klava: { x: 50, sprite: "klavaHappy" }, radik: { x: 86, sprite: "radikHappy" } },
        say: "Диск с играми Радика вернулся, архив Мегабайта спасён, а у каждого раздела своя буква." },
      { if: { "l07-format": "yes" }, who: "nibble",
        say: "А мой проект PhotoRec нашёл! Почти весь. Больше никогда не нажму «Форматировать» сгоряча." },
      { if: { "l07-format": "cancel" }, who: "nibble",
        say: "Ты не дал мне нажать «Форматировать», и проект спасли целиком. Спасибо!" },
      { if: { "l06-radik": "max" }, who: "radik",
        say: "И знаешь, после дыма от разгона и пропавшего диска я завёл бэкап. Даже два. По правилу 3-2-1!" },
      { who: "mega",
        say: "А я наконец понял, куда делись 69 гигабайт. Их никто не крал, их просто посчитали по-разному. Как мой возраст." },
      { do: "bit as bit", who: "bit", to: "reader",
        say: "Слушай, честно: тебе этот урок зашёл?",
        choice: [
          { label: "Да, было круто", go: "liked-yes", value: "yes" },
          { label: "Так себе", go: "liked-meh", value: "meh" },
          { label: "Скучно", go: "liked-no", value: "no" },
        ],
        remember: "l07-liked", after: "hook" },
      { label: "liked-yes", do: "bit as bitHappy; bit jump", who: "bit", goto: "hook",
        say: "Ура! Тогда дома открой Управление дисками со взрослыми и составь паспорт своих дисков. Только смотреть, ничего не удалять!" },
      { label: "liked-meh", who: "plata", goto: "hook",
        say: "Скажи учителю, что было интересно, а что нет. Так уроки становятся лучше." },
      { label: "liked-no", sfx: "sad", do: "bit as bitCry", who: "bit", goto: "hook",
        say: "Эх. Спасибо, что честно. Расскажи учителю, где было скучно. Это не жалоба, это баг-репорт." },
      { label: "hook", sign: "СЛЕДУЮЩАЯ СЕРИЯ: УСТАНОВКА WINDOWS", fx: "bits", do: "bit as bit",
        say: "BIOS настроен, диск размечен. Осталось поставить систему. Продолжение следует: «Установка Windows 10 LTSC и драйверы»." },
    ],
  };
})();
