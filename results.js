// Keeps every rated hand and turn on this device, and turns them into habits and a text to copy.
// Uses the browser's database, not localStorage: other apps share this web address and its small localStorage.
'use strict';
var MTG = (typeof globalThis !== 'undefined' ? globalThis : self).MTG = (typeof globalThis !== 'undefined' ? globalThis : self).MTG || {};
(function (M) {
  var R = M.RESULTS = { list: [], ready: false }, db = null;

  // ---- the kinds of mistake (explain.js names the kind; the first reason given is the one that counts)
  R.KINDS = {
    combo: 'Missed a step of a combo', win: 'Missed a win', knock: 'Missed knocking someone out', land: 'Didn\'t play a land', landpick: 'Played the wrong land', attack: 'Left attackers at home', home: 'Attacked with a creature that should have stayed home', block: 'Blocked badly',
    hold: 'Didn\'t keep mana for protection', save: 'Answered trouble badly', cast: 'Cast the wrong card, or missed one', wait: 'Cast something that could wait', ability: 'Didn\'t use an ability', aim: 'Aimed a card at the wrong thing',
    use: 'Used a card the wrong way', order: 'Right cards, wrong order', who: 'Attacked the wrong player', find: 'Searched for the wrong card', choice: 'Gave the weaker answer to a question', other: 'Small differences'
  };

  // ---- the database
  function req(r) { return new Promise(function (ok, no) { r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; }); }
  R.open = function () {
    if (typeof indexedDB === 'undefined') { R.ready = true; return Promise.resolve(R.list); }
    var o = indexedDB.open(R.db || 'commander-practice', 1); o.onupgradeneeded = function () { o.result.createObjectStore('results', { keyPath: 'n', autoIncrement: true }); };
    return req(o).then(function (d) { db = d; return req(db.transaction('results').objectStore('results').getAll()); }).then(function (l) { var early = R.list; R.list = l.map(R.fresh); R.ready = true; early.forEach(R.add); return R.list; }, function () { R.ready = true; R.failed = true; return R.list; });
  };
  R.add = function (r) { r.at = r.at || Date.now(); R.list.push(r); if (!db) return Promise.resolve(r); var t = db.transaction('results', 'readwrite'); return req(t.objectStore('results').add(r)).then(function (n) { r.n = n; R.send(); return r; }, function () { R.failed = true; return r; }); };
  R.update = function (rs) { if (!db) return Promise.resolve(); var s = db.transaction('results', 'readwrite').objectStore('results'); return Promise.all(rs.filter(function (r) { return r.n; }).map(function (r) { return req(s.put(r)); })); };

  // ---- sending (off unless the player turns it on and gives the address)
  var busy = false, again = false;
  R.sending = { on: false, url: '', dev: '', trouble: '' }; R.changed = function () { };
  R.address = function (t) { var m = /^\s*(?:https:\/\/)?(commander-results\.[a-z0-9-]+\.workers\.dev)\/?\s*$/i.exec(t || ''); return m ? 'https://' + m[1].toLowerCase() : ''; };
  R.waiting = function () { return R.list.filter(function (r) { return r.n && !r.sent; }); };
  R.send = function () {
    var S = R.sending; if (!S.on || !S.url || !db) return Promise.resolve(); if (busy) { again = true; return Promise.resolve(); }
    var l = R.waiting().slice(0, 20); if (!l.length) { S.trouble = ''; return Promise.resolve(); } busy = true;
    var body = JSON.stringify({ dev: S.dev, items: l.map(function (r) { var o = Object.assign({}, r); delete o.sent; delete o.copied; return o; }) }), stop = typeof AbortController !== 'undefined' ? new AbortController() : null, t = stop && setTimeout(function () { stop.abort(); }, 15000);
    return fetch(S.url + '/add', { method: 'POST', mode: 'cors', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: body, signal: stop ? stop.signal : undefined, keepalive: body.length < 60000 }).then(function (q) { return q.json().then(function (j) { if (!q.ok) throw Error(j.error || q.status); return j; }); }).then(function (j) {
      var done = l.filter(function (r) { return j.ok.indexOf(r.n) >= 0; }); done.forEach(function (r) { r.sent = 1; }); S.trouble = ''; again = again || (done.length > 0 && R.waiting().length > 0); return R.update(done);
    }).catch(function (e) { S.trouble = /enough for today/.test(e.message) ? 'The daily limit is reached. The rest goes tomorrow.' : 'Couldn\'t reach it. It tries again by itself.'; again = false; }).then(function () { clearTimeout(t); busy = false; R.changed(); if (again) { again = false; return R.send(); } });
  };

  /* Results against real opponents from before the gentler scale (Dec 30, 2026) are shown on it. The same numbers as X.score in explain.js. */
  R.fresh = function (r) { if (r.fi && typeof r.loss === 'number' && (r.kind === 'turn' || r.kind === 'hand' || r.kind === 'quick')) r.score = Math.max(1, Math.min(100, Math.round(100 * Math.exp(-r.loss / 2.5)))); return r; };

  // ---- habits
  function avg(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; }
  R.games = function (list) {
    var by = {}, o = []; list.forEach(function (r) { if (r.kind === 'quick' || !r.game) return; var g = by[r.game]; if (!g) { g = by[r.game] = { game: r.game, deck: r.deck, at: r.at, tr: r.tr, fi: r.fi | 0, turns: [], hands: [], won: null, lost: false, avg: null }; o.push(g); } if (r.kind === 'turn') g.turns.push(r); else if (r.kind === 'hand') g.hands.push(r); else if (r.kind === 'end') { g.end = r; if (r.won > 0) g.won = r.won; else g.lost = true; } });
    o.forEach(function (g) { var f = g.turns.filter(function (t) { return !t.redo && !(t.hint > 1); }); g.avg = f.length ? Math.round(avg(f.map(function (t) { return t.score; }))) : g.end && g.end.avg !== undefined ? g.end.avg : null; }); return o.sort(function (a, b) { return a.at - b.at; });
  };
  R.summary = function (list) {
    var turns = list.filter(function (r) { return r.kind === 'turn' && !r.redo && !(r.hint > 1); }), // a turn played from the answer doesn't count
       hands = list.filter(function (r) { return r.kind === 'hand' || r.kind === 'quick'; }), games = R.games(list), costs = {}, cards = {}, by = {}, lands = {};
    turns.forEach(function (t) {
      var b = by[t.turn] = by[t.turn] || { turn: t.turn, n: 0, sum: 0 }; b.n++; b.sum += t.score;
      (t.parts || []).forEach(function (p) { if (!(p.loss > 0)) return; var k = (p.kinds || [])[0] || 'other', c = costs[k] = costs[k] || { kind: k, label: R.KINDS[k] || k, n: 0, loss: 0 }; c.n++; c.loss += p.loss; if (!c.last || t.at >= c.last.at) c.last = { at: t.at, turn: t.turn, why: (p.why || [])[0] }; (p.missed || []).forEach(function (n) { cards[n] = (cards[n] || 0) + 1; }); });
    });
    hands.forEach(function (h) { var l = lands[h.lands] = lands[h.lands] || { lands: h.lands, n: 0, right: 0 }; l.n++; if (!(h.loss > 0)) l.right++; });
    var half = Math.floor(turns.length / 2);
    return {
      turns: turns.length, average: Math.round(avg(turns.map(function (t) { return t.score; }))), games: games, finished: games.filter(function (g) { return g.won; }),
      earlier: half >= 10 ? Math.round(avg(turns.slice(0, half).map(function (t) { return t.score; }))) : null, later: half >= 10 ? Math.round(avg(turns.slice(half).map(function (t) { return t.score; }))) : null,
      best: turns.filter(function (t) { return !(t.loss > 0); }).length, detailed: turns.filter(function (t) { return t.parts; }).length,
      costs: Object.keys(costs).map(function (k) { return costs[k]; }).sort(function (a, b) { return b.loss - a.loss; }),
      cards: Object.keys(cards).map(function (n) { return { name: n, n: cards[n] }; }).sort(function (a, b) { return b.n - a.n || (a.name < b.name ? -1 : 1); }),
      byTurn: Object.keys(by).map(function (k) { return { turn: by[k].turn, n: by[k].n, avg: Math.round(by[k].sum / by[k].n) }; }).sort(function (a, b) { return a.turn - b.turn; }),
      hands: { n: hands.length, right: hands.filter(function (h) { return !(h.loss > 0); }).length, keptWeak: hands.filter(function (h) { return h.loss > 0 && h.kept; }).length, sentGood: hands.filter(function (h) { return h.loss > 0 && !h.kept; }).length, byLands: Object.keys(lands).map(function (k) { return lands[k]; }).sort(function (a, b) { return a.lands - b.lands; }) }
    };
  };

  // ---- the text to copy
  function day(t) { return new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
  function price(x, fi) { return fi ? Math.max(1, Math.round(x * 10)) + ' games in 100' : x.toFixed(2) + ' of a turn'; }
  function handLine(h) { return '  Hand: ' + h.hand + '\n  ' + (h.kept ? 'Kept' : 'Sent back') + '. ' + h.score + (h.loss > 0 ? '. The coach would ' + (h.keep ? 'keep it' : 'take a new hand') + ' (cost ' + price(h.loss, h.fi) + ')' : h.close ? '. Close call' : '') + '. ' + (h.why || []).join(' '); }
  function turnLine(t) {
    var o = 'Turn ' + t.turn + (t.redo ? ', try ' + (t.redo + 1) : '') + (t.hint ? t.hint > 1 ? ', saw the answer' : ', used a hint' : '') + ': ' + t.score; if (!t.parts) return o + ' (no details kept)';
    if (!(t.loss > 0)) return o + '. ' + t.parts.map(function (p) { return p.you.join(' > '); }).join(' > ');
    o += ' (cost ' + price(t.loss, t.fi) + ')\n  Hand: ' + t.hand + '\n  Table: ' + (t.table || 'nothing') + '\n  Opponents: ' + t.poison + '. Your life ' + t.life;
    t.parts.forEach(function (p) { if (p.ev) o += '\n  ' + p.ev; o += '\n  Did: ' + p.you.join(' > '); if (p.loss > 0) o += '\n  Best: ' + p.best.join(' > ') + (p.more ? ' > then decide' : '') + '\n  Why: ' + p.why.join(' ') + (p.combo ? ' (combo: ' + p.combo + ')' : '') + ' [' + (p.kinds || []).join(', ') + ', ' + price(p.loss, t.fi) + ']'; }); return o;
  }
  R.lines = function (r) { return r.kind === 'turn' ? turnLine(r) : r.kind === 'end' ? (r.won > 0 ? 'Won on turn ' + r.won : 'Lost') + (r.avg !== undefined ? ', average ' + r.avg : '') : 'Opening hand\n' + handLine(r); };
  R.text = function (list) {
    var s = R.summary(list), o = ['Commander Practice results, copied ' + day(Date.now()), s.turns + ' rated turns, average ' + s.average + ', ' + s.best + ' best plays. Opening hands: ' + s.hands.right + ' of ' + s.hands.n + ' right.'];
    if (s.costs.length) o.push('What cost the most: ' + s.costs.slice(0, 6).map(function (c) { return c.label + ' (' + c.n + ' times)'; }).join('; ') + '.');
    s.games.forEach(function (g) { o.push('\n== ' + (g.deck || 'fynn') + ', ' + day(g.at) + (g.fi ? ', real opponents' : g.tr ? ', trouble on' : ', quiet') + ' =='); g.hands.concat(g.turns).sort(function (a, b) { return a.at - b.at; }).forEach(function (r) { o.push(R.lines(r)); }); o.push(g.end ? R.lines(g.end) : 'Not finished'); });
    var q = list.filter(function (r) { return r.kind === 'quick'; }); if (q.length) { o.push('\n== Ten-hands practice =='); q.forEach(function (h) { o.push(handLine(h)); }); }
    return o.join('\n');
  };
})(MTG);
if (typeof module !== 'undefined') module.exports = MTG;
