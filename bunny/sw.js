// Lets the app open with no signal. The network goes first; the saved copy is used when it fails or is very slow.
// A new file the app needs has to be added to FILES. Card pictures are kept once they have been seen.
'use strict';
var CACHE = 'bunny-app', PICS = 'bunny-pics'; // other apps share this web address: only ever open these two
var FILES = ['./', '../engine.js', '../common.js', '../fynn.js', '../pantlaza.js', '../kefnet.js', '../foe-cards.js', '../foes.js', '../foe-fx.js', '../odds.js', '../play-core.js', '../bunny.js', '../bunny-play.js', '../bunny-odds.js', '../brain.js', '../hands.js', '../explain.js', '../cant.js', '../results.js', '../pics.js', 'pics.js', 'names.js', 'words.js', 'theirs.js', 'guide.js', 'why.js', 'book.js', 'reasons.js', 'art.js', 'app.js', 'worker.js', 'manifest.json', 'icon.png'], ROOT = new URL('../', self.location.href);
var SLOW = 4000, HOME = new URL('./', self.location.href), useSaved = 0;
function save() { return caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(new URL(f, HOME), { cache: 'no-cache' }); })); }); }
function saved(f) { return caches.open(CACHE).then(function (c) { return c.match(new URL(f, HOME)); }).then(function (r) { return r && give(r); }); }
function give(r) { return r.arrayBuffer().then(function (b) { return new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type'), 'Cache-Control': 'no-cache' } }); }); }
function fileFor(req) {
  var u = new URL(req.url); if (req.method !== 'GET' || u.origin !== HOME.origin || u.pathname.indexOf(ROOT.pathname) !== 0) return null; if (u.pathname.indexOf(HOME.pathname) !== 0) { var g = '../' + u.pathname.slice(ROOT.pathname.length); return FILES.indexOf(g) > 0 ? g : null; }
  var f = u.pathname.slice(HOME.pathname.length); if (f === '' || f === 'index.html') return './'; return FILES.indexOf(f) > 0 ? f : null;
}
function picture(req) {
  return caches.open(PICS).then(function (c) { return c.match(req.url).then(function (hit) { return hit || fetch(req.url, { mode: 'cors', credentials: 'omit' }).then(function (r) { if (r.ok) c.put(req.url, r.clone()); return r; }); }); });
}
self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(save()); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (e.request.url.indexOf('https://cards.scryfall.io/') === 0) { e.respondWith(picture(e.request)); return; }
  var file = fileFor(e.request), page = file === './'; if (!file) return;
  if (page) useSaved = 0; else if (Date.now() < useSaved) { e.respondWith(saved(file).then(function (r) { return r || fetch(e.request); })); return; }
  var net = fetch(e.request.url, { cache: 'no-cache', redirect: page ? 'manual' : 'follow' }).then(function (r) { if (r.type === 'opaqueredirect') return r; if (!r.ok) throw r; return give(r); });
  e.respondWith(new Promise(function (done) {
    function fallBack(last) { saved(file).catch(function () { }).then(function (r) { if (r && page) useSaved = Date.now() + 10000; if (r || last) done(r || last); }); }
    var timer = setTimeout(fallBack, SLOW);
    net.then(function (r) { clearTimeout(timer); done(r); }, function (err) { clearTimeout(timer); fallBack(err instanceof Response ? err : Response.error()); });
  }));
  if (page) e.waitUntil(net.then(save).catch(function () { }));
});
