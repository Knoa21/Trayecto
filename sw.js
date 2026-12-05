// Guarda la app y los audios en el celular para que abra rápido y funcione con mala señal.
var V = "trayecto-v12";
var CORE = ["./", "index.html", "app.js", "banco.js", "guias.js", "pron.js", "shell.js", "config.js", "manifest.webmanifest", "icons/app-192.png", "icons/app-512.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (/\/audios\//.test(u.pathname)) {
    // audios: primero el caché (no cambian)
    e.respondWith(caches.match(e.request).then(function (r) {
      return r || fetch(e.request).then(function (res) { if (res.ok && res.status === 200) { var cl = res.clone(); caches.open(V).then(function (c) { c.put(e.request, cl); }); } return res; });
    }));
    return;
  }
  // código: primero la red (para recibir actualizaciones), si no hay señal usa el caché
  e.respondWith(fetch(e.request).then(function (res) {
    if (res.ok) { var cl = res.clone(); caches.open(V).then(function (c) { c.put(e.request, cl); }); }
    return res;
  }).catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match("index.html"); }); }));
});
