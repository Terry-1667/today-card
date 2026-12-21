/* 테리 워크룸 · 3.3% 계산기 — 오프라인 캐시 서비스워커 */
var CACHE = "tw-33calc-pwa-v6";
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
        return (k.indexOf("tw-33calc-pwa-") === 0 || k.indexOf("tw-calc33-pwa-") === 0) && k !== CACHE;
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
    caches.open(CACHE).then(function(cache) {
      return cache.match(req, { ignoreSearch: true }).then(function(cached) {
        if (cached) {
          /* 저장본을 바로 보여 주고, 새 버전이 있으면 뒤에서 갱신 */
          fetch(req).then(function(res) {
            if (res && res.ok) cache.put(req, res.clone());
          }).catch(function() {});
          return cached;
        }
        return fetch(req).then(function(res) {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }).catch(function() {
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
