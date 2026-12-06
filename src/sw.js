/* 离线缓存：首次联网打开后，断网也能继续考试 */
const CACHE = "nrm-exam-v1";
const ASSETS = [
  "./",
  "index.html",
  "monitor.html",
  "css/style.css",
  "js/data.js",
  "js/grading.js",
  "js/store.js",
  "js/exam.js",
  "js/teacher.js",
  "manifest.json",
  "assets/img/1.png",
  "assets/img/2.png",
  "assets/img/3.png",
  "assets/img/4.png",
  "assets/img/5.png",
  "assets/img/6.png",
  "assets/img/7.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()).catch(() => { }));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.pathname.indexOf("/api/") > -1) return;

  e.respondWith(
    caches.match(e.request).then((hit) => {
      if (hit) return hit;
      return fetch(e.request).then((res) => {
        if (res && res.status === 200 && url.origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => { });
        }
        return res;
      }).catch(() => caches.match("index.html"));
    })
  );
});