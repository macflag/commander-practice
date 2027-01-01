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

  /* What to do about it, said at the end of a game. */
  R.TIPS = {
    combo: 'Before you end your turn, check which pieces you have and what finds the next one.', win: 'Start every turn by adding up what your attackers can do, and compare it with what each player has left.', knock: 'Before you attack, work out the fewest creatures that finish each player. The rest can go at someone else.',
    land: 'Play your land before anything else, unless you\'re about to draw.', landpick: 'Look at what you want to cast next turn, and play the land that pays for it.', attack: 'For each creature at home, ask who could block it. If nobody wants to, it should attack.', home: 'Before you attack, count what could hit you back, and keep enough at home.',
    block: 'For each block, ask two things: does yours live, and does theirs die?', hold: 'Leave the mana for one protection spell before you spend the rest.', save: 'Keep your answers for what would really set you back.', cast: 'Before you spend your mana, compare every way to use all of it.', wait: 'Before you cast something, ask what it does this turn. If nothing, there may be a better use for the mana.',
    ability: 'Before you end your turn, look over your side of the table for anything you haven\'t used.', aim: 'Before you pick a target, check what each one would do for you.', use: 'When a card has more than one use, ask which one matters right now.', order: 'Cast what helps the rest of the turn first, then the rest.', who: 'Before you attack, look at who can block well and who can\'t.',
    find: 'When you search, think about what wins soonest from here.', choice: 'When the app asks something, think one turn ahead before you answer.'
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

  // ---- the whole table in a result, so a turn can be looked at again exactly as it was
  var PILES = ['hand', 'lib', 'grave', 'exile', 'imp', 'gr'], RAW = ['pend', 'later', 'atk', 'blk', 'inc'], LISTS = ['hand', 'lib', 'grave', 'exile', 'bf', 'pend', 'later', 'dr', 'used', 'gone', 'imp', 'fore'], NUMS = 'tp sk c m at pw tg kw an dm tok sz st n my cp qr w dk sh'.split(' ');
  function two(k) { return (k < 36 ? '0' : '') + k.toString(36); } // a card in two letters
  function pile(l) { return l.map(two).join(''); } function unpile(t) { return (t.match(/../g) || []).map(function (x) { return parseInt(x, 36); }); }
  /* Something in play: its number, its card, then only what isn't zero: "3f,ck,tp1". The rare ones with cards under them stay as they are. */
  function perm(p) { if (p.im || p.hold) return JSON.stringify(p); var o = [p.i.toString(36), two(p.k)]; if (p.o !== p.k) o.push('o' + p.o); NUMS.forEach(function (k) { if (p[k]) o.push(k + p[k]); }); return o.join(','); }
  function unperm(t) { if (t.charAt(0) === '{') return JSON.parse(t); var l = t.split(','), p = { i: parseInt(l[0], 36), k: parseInt(l[1], 36), im: null, hold: null }; p.o = p.k; NUMS.forEach(function (k) { p[k] = 0; }); l.slice(2).forEach(function (x) { var m = /^([a-z]+)(-?\d+)$/.exec(x); p[m[1]] = +m[2]; }); return p; }
  function shut(v) { var o = {}; Object.keys(v).forEach(function (k) { var w = v[k]; if (RAW.indexOf(k) >= 0) { if (w && !(k === 'later' && !w.length)) o[k] = w; return; } if (!w || (Array.isArray(w) && !w.length)) return; o[k] = k === 'bf' || k === 'gone' ? w.map(perm).join(';') : PILES.indexOf(k) >= 0 ? pile(w) : k === 'opp' ? w.map(shut) : w; }); return o; }
  function open_(like, v) { var o = {}; Object.keys(like).concat(Object.keys(v)).forEach(function (k) { var w = v[k], z = like[k]; o[k] = w === undefined ? (Array.isArray(z) ? z.map(function () { return 0; }) : typeof z === 'number' ? 0 : typeof z === 'string' ? '' : null) : k === 'bf' || k === 'gone' ? w.split(';').map(unperm) : PILES.indexOf(k) >= 0 ? unpile(w) : w; }); return o; }
  R.pack = function (s) { return shut(MTG.clone(s)); };
  R.unpack = function (o) { var M = MTG, like = M.clone(M.newGame(o.deck, 1)), foe = like.opp[0]; LISTS.forEach(function (k) { like[k] = []; }); ['bf', 'hand', 'lib', 'gr', 'used'].forEach(function (k) { foe[k] = []; }); var t = open_(like, o); t.opp = o.opp.map(function (x) { return open_(foe, x); }); return M.clone(t); };
  /* Each opponent's side in words: "Ann 34 life: Millicent 4/4, 3 Spirits 1/1, 5 lands". */
  R.board = function (s) {
    var M = MTG, C = M.CARDS; return s.opp.map(function (o, i) {
      if (o.out) return M.OPP[i] + ' out'; var by = {}, l = [], lands = 0; o.bf.forEach(function (p) { if (C[p.k].ty & 1 && !M.isCreature(p)) { lands++; return; } var t = [C[p.k].n, (M.isCreature(p) ? ' ' + M.power(s, p) + '/' + M.tough(s, p) : '') + (p.tp ? ' tapped' : '')], q = t.join('|'); if (!by[q]) l.push(by[q] = { t: t, n: 0 }); by[q].n++; });
      l = l.map(function (x) { return (x.n > 1 ? x.n + ' ' + x.t[0] + (/s$/.test(x.t[0]) ? '' : 's') : x.t[0]) + x.t[1]; }); if (lands) l.push(lands + (lands > 1 ? ' lands' : ' land')); return M.OPP[i] + ' ' + o.l + ' life: ' + (l.join(', ') || 'nothing');
    });
  };
  /* The store takes 9000 characters for each result, and one that is too big would hold up all the others. What matters least goes first. */
  R.fit = function (r) { function big() { return JSON.stringify(r).length > 8600; } if (big()) delete r.pos; if (big()) delete r.foes; if (big() && r.parts) r.parts = r.parts.map(function (p) { p = Object.assign({}, p); delete p.tell; return p; }); return r; };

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

  /* One game's lesson: the turn that cost the most, and the mistake that came up in more than one turn. Null when there's nothing to say. */
  R.lesson = function (list) {
    var by = {}, often = null, top = null; list.filter(function (r) { return r.kind === 'turn' && r.parts && !r.redo && !(r.hint > 1); }).forEach(function (t) {
      if (t.score < 97 && (!top || t.loss > top.loss)) top = t; var here = {}; t.parts.forEach(function (p) { var k = (p.kinds || [])[0]; if (p.loss >= 0.1 && k && k !== 'other') here[k] = (here[k] || 0) + p.loss; }); Object.keys(here).forEach(function (k) { var c = by[k] = by[k] || { kind: k, label: R.KINDS[k], tip: R.TIPS[k], n: 0, loss: 0 }; c.n++; c.loss += here[k]; });
    });
    var part = top && top.parts.filter(function (p) { return p.loss > 0 && (p.best || []).length; }).sort(function (a, b) { return b.loss - a.loss; })[0]; if (!part) return null;
    Object.keys(by).forEach(function (k) { var c = by[k]; if (c.n > 1 && (!often || c.n > often.n || (c.n === often.n && c.loss > often.loss))) often = c; }); return { turn: top.turn, loss: top.loss, part: part, often: often };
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
