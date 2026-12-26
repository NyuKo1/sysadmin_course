// Офлайн-режим: сохраняем весь сайт на устройство при первом заходе.
// При добавлении новых страниц допишите их в FILES и поднимите VERSION.
const VERSION = "v26";
const CACHE = "pamyatvil-" + VERSION;

const FILES = [
  "./",
  "./index.html",
  "./city.html",
  "./assets/css/city.css",
  "./assets/img/city-preview.png",
  "./assets/js/city/art.js",
  "./assets/js/city/buildings.js",
  "./assets/js/city/park-art.js",
  "./assets/js/city/world.js",
  "./assets/js/city/talk.js",
  "./assets/js/city/engine.js",
  "./assets/js/city/fun.js",
  "./assets/js/city/ui.js",
  "./turnir.html",
  "./assets/css/turnir.css",
  "./assets/js/turnir.js",
  "./assets/js/content/turnir-q.js",
  "./manifest.webmanifest",
  "./assets/icon.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable.png",
  "./assets/css/style.css",
  "./assets/js/app.js",
  "./assets/js/course.js",
  "./assets/js/forms.js",
  "./assets/js/lesson.js",
  "./assets/js/pixel.js",
  "./assets/js/sprites-hd.js",
  "./assets/js/sprites-s3.js",
  "./assets/js/os-widgets.js",
  "./assets/js/teacher-nav.js",
  "./assets/js/story.js",
  "./assets/js/games/engine.js",
  "./assets/js/games/types.js",
  "./assets/js/content/lesson02.js",
  "./assets/js/content/lesson03.js",
  "./assets/js/content/lesson04.js",
  "./assets/js/content/story02.js",
  "./assets/js/content/story03.js",
  "./assets/js/content/story04.js",
  "./assets/js/content/lesson05.js",
  "./assets/js/content/story05.js",
  "./assets/js/content/lesson06.js",
  "./assets/js/content/story06.js",
  "./assets/js/content/lesson07.js",
  "./assets/js/content/story07.js",
  "./assets/js/content/lesson08.js",
  "./assets/js/content/lesson09.js",
  "./assets/js/content/story08.js",
  "./assets/js/content/story09.js",
  "./assets/js/content/lesson10.js",
  "./assets/js/content/story10.js",
  "./assets/js/games/arena-files.js",
  "./assets/js/files-widgets.js",
  "./assets/js/content/lesson11.js",
  "./assets/js/content/story11.js",
  "./assets/js/games/arena-linux.js",
  "./assets/js/os11-widgets.js",
  "./assets/js/content/lesson12.js",
  "./assets/js/content/story12.js",
  "./assets/js/games/arena-game.js",
  "./assets/js/app12-widgets.js",
  "./assets/js/sprites-s3d.js",
  "./assets/js/sprites-s3c.js",
  "./assets/js/home-fx.js",
  "./assets/js/sprites-s3b.js",
  "./assets/js/games/arena-disk.js",
  "./assets/js/games/arena-win.js",
  "./assets/js/games/arena-os.js",
  "./assets/js/games/arena-battle.js",
  "./assets/js/diskcalc.js",
  "./assets/js/games/arena-bios.js",
  "./assets/js/glossary.js",
  "./assets/js/bootchain.js",
  "./assets/js/games/arena.js",
  "./assets/js/students.js",
  "./assets/js/leaderboard.js",
  "./assets/js/leaderboard-config.js",
  "./assets/gif/bit-angry.gif",
  "./assets/gif/bit-cool.gif",
  "./assets/gif/bit-dance.gif",
  "./assets/gif/bit-eat.gif",
  "./assets/gif/bit-facepalm.gif",
  "./assets/gif/bit-overheat.gif",
  "./assets/gif/bit-run.gif",
  "./assets/gif/bit-sleep.gif",
  "./assets/gif/bits.gif",
  "./assets/gif/glitch-glitch.gif",
  "./assets/gif/glitch-hurt.gif",
  "./assets/gif/glitch-idle.gif",
  "./assets/gif/glitch-laugh.gif",
  "./assets/gif/idle.gif",
  "./assets/gif/laptop.gif",
  "./assets/gif/mega-idle.gif",
  "./assets/gif/mega-story.gif",
  "./assets/gif/meme-10-types.gif",
  "./assets/gif/meme-47-tabs.gif",
  "./assets/gif/meme-dead-pixel.gif",
  "./assets/gif/meme-nibble-1023.gif",
  "./assets/gif/meme-ram-monster.gif",
  "./assets/gif/meme-router.gif",
  "./assets/gif/meme-this-is-fine.gif",
  "./assets/gif/meme-update-99.gif",
  "./assets/gif/meme-usb.gif",
  "./assets/gif/nibble-idle.gif",
  "./assets/gif/nibble-tease.gif",
  "./assets/gif/party.gif",
  "./assets/gif/sad.gif",
  "./assets/gif/think.gif",
  "./assets/gif/wave.gif",
  "./lessons/02.html",
  "./lessons/03.html",
  "./lessons/04.html",
  "./lessons/05.html",
  "./lessons/06.html",
  "./lessons/07.html",
  "./lessons/08.html",
  "./lessons/09.html",
  "./lessons/10.html",
  "./lessons/11.html",
  "./lessons/12.html",
  "./glossary.html",
  "./teacher/02.html",
  "./teacher/03.html",
  "./teacher/04.html",
  "./teacher/05.html",
  "./teacher/06.html",
  "./teacher/07.html",
  "./teacher/08.html",
  "./teacher/09.html",
  "./teacher/10.html",
  "./teacher/11.html",
  "./teacher/12.html",
  "./notes.html",
  "./notes/01.html",
  "./notes/02.html",
  "./notes/03.html",
  "./notes/04.html",
  "./notes/05.html",
  "./notes/06.html",
  "./notes/07.html",
  "./notes/08.html",
  "./notes/09.html",
  "./notes/10.html",
  "./notes/11.html",
  "./notes/12.html",
  "./teacher/home.html",
  "./teacher/index.html",
  "./tools/password.html",
  "./tools/story-preview.html",
];

async function cacheAll() {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES);
}

self.addEventListener("install", (e) => {
  e.waitUntil(cacheAll().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Сначала пробуем сеть, чтобы после обновления сайта HTML, CSS и JS были одной версии.
// Нет сети или она висит дольше 3 секунд: отдаём сохранённую копию, урок работает офлайн.
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const fresh = fetch(req, { cache: "no-cache" }).then((res) => {
        if (res.ok) cache.put(req, res.clone());
        return res;
      });
      if (!cached) return fresh;
      const timeout = new Promise((resolve) => setTimeout(() => resolve(cached), 3000));
      return Promise.race([fresh.catch(() => cached), timeout]);
    })
  );
});

self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "cache-all") {
    cacheAll().then(() => {
      self.clients.matchAll().then((clients) =>
        clients.forEach((c) => c.postMessage({ type: "cached" }))
      );
    });
  }
});
