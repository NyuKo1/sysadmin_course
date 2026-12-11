# Собирает публичные конспекты для дома из teacher/home.html (единственный источник текста):
#   notes.html        список уроков со ссылками и кнопками PDF
#   notes/NN.html     отдельная страница конспекта (без пароля учителя)
# PDF (notes/pdf/urok-NN.pdf) печатает Chrome по этим страницам, см. tools/notes_pdf.js.
# Запуск из корня репозитория: python tools/build_notes.py
import re, os, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, "teacher", "home.html"), encoding="utf-8").read()


def sections(text):
    out = []
    for m in re.finditer(r'<section class="konspekt" id="l(\d+)">', text):
        start, depth, i = m.start(), 0, m.start()
        while True:
            o = text.find("<section", i + 1 if i != start else start + 1)
            c = text.find("</section>", i + 1)
            if o != -1 and o < c:
                depth += 1
                i = o
            else:
                if depth == 0:
                    out.append((int(m.group(1)), text[start:c + len("</section>")]))
                    break
                depth -= 1
                i = c
    return out


secs = sections(src)
nums = [n for n, _ in secs]
os.makedirs(os.path.join(ROOT, "notes", "pdf"), exist_ok=True)

def title_of(body):
    return html.unescape(re.sub(r"<[^>]+>", "", re.search(r"<h2>(.*?)</h2>", body, re.S).group(1))).strip()

HEAD = """<!doctype html>
<html lang="ru" data-root="{root}"{print_attr}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{desc}">
  <meta name="theme-color" content="#0d1210">
  <link rel="manifest" href="{root}manifest.webmanifest">
  <link rel="icon" href="{root}assets/icon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="{root}assets/css/style.css">
</head>
<body>
  <header class="top">
    <div class="wrap">
      <a class="logo" href="{root}index.html"><span data-px="bit"></span>Памятьвиль</a>
      <nav>
        <a href="{root}index.html">Курс</a>
        <a href="{root}notes.html">Конспекты</a>
        <a href="{root}glossary.html">Словарик</a>
      </nav>
    </div>
  </header>
"""

FOOT = """
  <footer>
    <div class="wrap">Курс «От железа до софта» · <a href="{root}index.html">Все уроки</a> · <a href="{root}notes.html">Конспекты</a> · <a href="{root}glossary.html">Словарик</a></div>
  </footer>

  <script src="{root}assets/js/course.js"></script>
  <script src="{root}assets/js/pixel.js"></script>
  <script src="{root}assets/js/glossary.js"></script>
  <script>
    // «Распечатать»: на бумаге ответы на вопросы видны сразу
    document.addEventListener("click", (e) => {{
      const b = e.target.closest("[data-ks-print]");
      if (!b) return;
      const closed = [...document.querySelectorAll("details:not([open])")];
      closed.forEach((d) => (d.open = true));
      const done = () => {{ closed.forEach((d) => (d.open = false)); window.removeEventListener("afterprint", done); }};
      window.addEventListener("afterprint", done);
      window.print();
    }});
  </script>
</body>
</html>
"""

for k, (n, body) in enumerate(secs):
    t = title_of(body)
    body = body.replace('<section class="konspekt"', '<section class="konspekt ks-on"', 1)
    # кнопка печати из учительской версии заменяется панелью сверху
    body = re.sub(r'<button class="btn ghost" type="button" data-ks-print="l\d+">Распечатать</button>', "", body)
    body = body.replace('href="../', 'href="../')  # пути уже относительно папки teacher/, глубина та же
    body = body.replace(
        '<h2>', f'<p class="ks-print-title">Курс «От железа до софта» · конспект для дома</p>\n        <h2>', 1)
    prev = f'<a class="btn ghost" href="{nums[k-1]:02d}.html">← Урок {nums[k-1]}</a>' if k > 0 else "<span></span>"
    nxt = f'<a class="btn ghost" href="{nums[k+1]:02d}.html">Урок {nums[k+1]} →</a>' if k + 1 < len(nums) else "<span></span>"
    lesson_link = f'<a class="btn ghost" href="../lessons/{n:02d}.html">Открыть урок на сайте</a>' if n > 1 else ""
    page = HEAD.format(root="../", print_attr=f' data-ks-print="l{n}"', title=f"Урок {n}. {t}: конспект для дома",
                       desc=f"Подробный конспект урока {n} «{t}» для повторения дома с родителями: всё по темам, слова урока, задания и вопросы с ответами.")
    page += f"""
  <main class="wrap">
    <div class="notes-bar">
      <a class="btn" href="pdf/urok-{n:02d}.pdf" download>⬇ Скачать PDF</a>
      <button class="btn ghost" type="button" data-ks-print="l{n}">Распечатать</button>
      {lesson_link}
    </div>
    {body}
    <nav class="notes-nav" aria-label="Другие конспекты">{prev}<a class="btn ghost" href="../notes.html">Все конспекты</a>{nxt}</nav>
  </main>
"""
    page += FOOT.format(root="../")
    open(os.path.join(ROOT, "notes", f"{n:02d}.html"), "w", encoding="utf-8").write(page)

items = "\n".join(
    f"""      <li><span class="n">Урок {n}</span><b>{html.escape(title_of(b))}</b>
        <span class="row"><a class="btn" href="notes/{n:02d}.html">Читать</a><a class="btn ghost" href="notes/pdf/urok-{n:02d}.pdf" download>⬇ PDF</a></span></li>"""
    for n, b in secs)
index = HEAD.format(root="", print_attr="", title="Конспекты для дома",
                    desc="Подробные конспекты каждого урока для повторения дома с родителями. Каждый урок можно скачать отдельным PDF.")
index += f"""
  <main class="wrap">
    <div class="lesson-head">
      <p class="kicker">Для учеников и родителей</p>
      <h1>Конспекты для дома</h1>
      <p class="muted">Подробный конспект каждого урока: всё, что прошли, по темам, слова урока, что попробовать вместе и вопросы для проверки с ответами. По нему можно разобрать урок, даже если ребёнок его пропустил. Каждый урок скачивается отдельным PDF.</p>
    </div>
    <div class="panel ks-parents">
      <h3>Как заниматься</h3>
      <ul>
        <li>Читайте вместе 15–20 минут. Ребёнок объясняет своими словами, взрослый следит по тексту.</li>
        <li>Непонятное слово ищите в <a href="glossary.html">словарике</a>: там все термины простыми словами.</li>
        <li>Пропустили урок? Прочитайте «Что прошли на уроке» по одной теме за вечер, потом пройдите игры урока на сайте.</li>
        <li>Вопросы для проверки задаёт взрослый. Ответы спрятаны, откройте после ответа ребёнка (в PDF они сразу видны).</li>
        <li>Задания «Попробуйте вместе» безопасны. Внутрь включённого компьютера не лезем, BIOS и команды удаления без взрослого не трогаем.</li>
      </ul>
    </div>
    <ul class="notes-list">
{items}
    </ul>
  </main>
"""
index += FOOT.format(root="")
open(os.path.join(ROOT, "notes.html"), "w", encoding="utf-8").write(index)
print("ok:", ", ".join(f"{n:02d}" for n in nums))
