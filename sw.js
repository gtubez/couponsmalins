/* Coupons Malins — service worker (application gratuite / PWA)
   Déploiement sur couponsmalins.fr : copier ce fichier à la racine du site
   sous le nom sw.js (à côté de index.html) pour qu'il couvre tout le site.
   Stratégie : réseau d'abord pour la page (coupons toujours frais quand il y
   a du réseau), cache en secours hors ligne avec la dernière version vue. */
"use strict";
var CACHE = "coupons-malins-v1";
function rootUrl() {
  var scope = self.registration.scope;
  return scope.replace(/assets\/$/, "");
}
function precacheUrls() {
  var root = rootUrl();
  return [
    root,
    root + "index.html"
  ];
}
self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(precacheUrls()); })
      .then(function () { return self.skipWaiting(); })
      .catch(function () { return self.skipWaiting(); })
  );
});
self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(rootUrl(), copy); });
        return res;
      }).catch(function () {
        return caches.match(rootUrl()).then(function (hit) {
          return hit || caches.match(rootUrl() + "index.html");
        });
      })
    );
    return;
  }
  event.respondWith(
    caches.match(req).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});
