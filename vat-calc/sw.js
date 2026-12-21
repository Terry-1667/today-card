/* 테리 워크룸 · 부가세 계산기 — 오프라인 캐시 서비스워커 */
var CACHE = "tw-vatcalc-public-v1";
var ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./icons/apple-touch-icon.png"];

self.addEventListener("install", function(event) {
  event.waitUntil(
    caches.open(CACHE).then(function(cache) { return cache.addAll(ASSETS); }).then(function() { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(keys.filter(function(k) {
        return k.indexOf("tw-vatcalc-public-") === 0 && k !== CACHE;
      }).map(function(k) { return caches.delete(k); }));
    }).then(function() { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function(event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  var scopePath = new URL(self.registration.scope).pathname;
  if (url.pathname.indexOf(scopePath) !== 0) return;

  event.respondWith(
    fetch(req).then(function(res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function(cache) { cache.put(req, copy); }).catch(function() {});
      }
      return res;
    }).catch(function() {
      return caches.open(CACHE).then(function(cache) {
        return cache.match(req, { ignoreSearch: true }).then(function(cached) {
          if (cached) return cached;
          if (req.mode === "navigate") {
            return cache.match("./index.html").then(function(fb) {
              return fb || new Response("오프라인 상태예요.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
            });
          }
          return new Response("", { status: 503 });
        });
      });
    })
  );
});
