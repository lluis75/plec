// Plec · service worker
// Puja el número de versió quan canviïs les llibreries o les icones.
const CACHE = "plec-v1";
const CORE = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable.png", "apple-touch-icon.png", "favicon-32.png"];
// Llibreries de cdnjs (envien CORS): es desen a la instal·lació perquè Plec funcioni sense connexió.
const LIBS = [
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(CORE);
    // si el CDN falla no bloquegem la instal·lació: es desaran al primer ús
    await Promise.all(LIBS.map((u) => c.add(new Request(u, { mode: "cors" })).catch(() => {})));
  }));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  // la pàgina es busca primer a la xarxa (les actualitzacions arriben de seguida) i, sense connexió, a la memòria
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then((res) => {
      const c = res.clone(); caches.open(CACHE).then((k) => k.put("index.html", c)); return res;
    }).catch(() => caches.match("index.html")));
    return;
  }
  // la resta (llibreries, tipografies, icones): primer la memòria, si no, la xarxa i es desa
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
    if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  })));
});
