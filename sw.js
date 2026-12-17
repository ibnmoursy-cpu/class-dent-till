/* خزنة كلاس دينت — service worker */
var CACHE = 'classdent-till-v1';
var ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-192-maskable.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(ASSETS.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { if (k !== CACHE) return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      new Promise(function (resolve) {
        var done = false;
        var timer = setTimeout(function () {
          if (done) return;
          caches.match('./index.html').then(function (c) { if (c && !done) { done = true; resolve(c); } });
        }, 3000);
        fetch(req).then(function (res) {
          clearTimeout(timer);
          if (done) return;
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
            done = true; resolve(res);
          } else {
            throw new Error('bad response');
          }
        }).catch(function () {
          clearTimeout(timer);
          if (done) return;
          caches.match('./index.html').then(function (c) {
            done = true;
            resolve(c || new Response('<!doctype html><meta charset=utf-8><p style="font-family:sans-serif;padding:24px">محتاج نت أول مرة عشان التطبيق يتحمل.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
          });
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
