// The screens. All rules are in engine.js; all ratings come from worker.js.
'use strict';
(function () {
  var M = MTG, C = M.CARDS, X = M.EXPLAIN, R = M.RESULTS, Z = M.COMBO, $ = function (id) { return document.getElementById(id); };
  var PIC = 'https://cards.scryfall.io/normal/front/';
  var DECKS = [
    { id: 'fynn', n: 'Fynn', t: 'Mono-green poison. Learn this one first.', pic: 'Fynn, the Fangbearer' },
    { id: 'pantlaza', n: 'Pantlaza', t: 'Dinosaurs that bring free cards.', pic: 'Pantlaza, Sun-Favored' },
    { id: 'kefnet', n: 'Kefnet', t: 'Extra turns and combos. The hardest one.', pic: 'God-Eternal Kefnet' }];
  DECKS.forEach(function (d) { if (!M.DECKS[d.id] || !M.PLAY[d.id]) { d.soon = 1; d.pic = ''; d.t = 'Not built yet.'; } });
  function D() { return M.DECKS[G.s.deck]; }
  function myDeck() { var d = set.deck || 'fynn'; return M.DECKS[d] && M.PLAY[d] ? d : 'fynn'; }
  var set = load('cp-set', { tr: 0 }), G = load('cp-game', null), view = 'home', sheet = null, tab = null, jobs = {}, sure = 0, steps = false, zoom = '', zoomAt = 0; // zoom: a card opened over the attack or block screen

  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode or full: the game still plays */ } }
  function save() { store('cp-game', G); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---- the coach runs in the background; if the phone can't do that, it runs here
  var W = null, nid = Date.now() % 1e9, local = {};
  try { W = new Worker('worker.js'); W.onmessage = function (e) { done(e.data); }; W.onerror = function () { W = null; Object.keys(jobs).forEach(function (id) { here(jobs[id].m); }); }; } catch (e) { W = null; }
  function done(d) { var j = jobs[d.id]; if (!j) return; delete jobs[d.id]; j.cb(d.ok || null, d.err); }
  function here(m) { setTimeout(function () { try { if (m.cmd === 'look') local[m.id] = M.BRAIN.analyze(m.start, 1, m.ms); else done({ id: m.id, ok: m.cmd === 'hint' ? X.hint(local[m.seg] || M.BRAIN.analyze(m.start, 1, 4000)) : m.cmd === 'hand' ? X.hand(m.s, m.kept) : X.stretch(local[m.id] || M.BRAIN.analyze(m.start, 1), m.you) }); } catch (e) { done({ id: m.id, err: String(e) }); } }, 30); }
  function ask(m, cb) { if (cb) jobs[m.id] = { m: m, cb: cb }; if (W) W.postMessage(m); else here(m); }
  // ---- how big the screen is, and how big the cards can be on it
  function big() { return set.scr === 'big' || (set.scr !== 'phone' && Math.min(innerWidth, innerHeight) >= 700); }
  function wide() { return big() && innerWidth > innerHeight * 1.1; }
  var TALL = 680 / 488, sevenW = 0, shape = '';
  function across(W, n, gap) { return Math.floor((W - gap * (n - 1)) / n); }
  function room(n, w, W, gap, lab) { return n ? Math.ceil(n / Math.max(1, Math.floor((W + gap) / (w + gap)))) * (w * TALL + lab + gap) : 0; } // height that n cards take
  function inside(e) { var c = getComputedStyle(e); return { w: e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), h: e.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom) }; }
  /* Height a group takes when it wraps. sizes: 1 for a full card, less for a land. */
  function flow(sizes, w, W, gap, lab) { var x = 0, tall = 0, sum = 0; sizes.forEach(function (z) { var c = Math.floor(z * w); if (x && x + c > W) { sum += tall + gap; x = tall = 0; } x += c + gap; tall = Math.max(tall, c * TALL + lab); }); return sizes.length ? sum + tall + gap : 0; }
  /* Even rows: four and three, not six and one. */
  function even(n, w, W, gap) { var most = Math.max(1, Math.floor((W + gap) / (w + gap))), c = Math.ceil(n / Math.ceil(n / most)); return Math.max(0, Math.floor((W - c * (w + gap) + gap - 1) / 2)); }
  /* Makes the cards as large as they can be with everything still in view. */
  function fit() {
    var b = big(), t = document.querySelector('.seven'), p = document.querySelector('.play'), gap = b ? 12 : 8, x, y;
    if (t) {
      t.style.padding = '0'; var i = inside(t.parentNode), n = t.children.length;
      if (!(tab && tab.r && sevenW)) {
        var used = 0, one = across(i.w, n, gap); [].forEach.call(t.parentNode.children, function (e) { if (e !== t) used += e.offsetHeight + 12; });
        var low = across(i.w, b ? 7 : 4, gap); for (x = b ? 340 : across(i.w, 3, gap); x > low && room(n, x, i.w, gap, 0) > i.h - used; x--); sevenW = b && one > x * 0.88 ? one : x;
      }
      t.style.setProperty('--w', sevenW + 'px'); t.style.padding = '0 ' + even(n, sevenW, i.w, gap) + 'px';
    }
    if (!p) return;
    var bd = p.querySelector('.board'), hd = p.querySelector('.hand'), nh = hd.children.length, small = b ? 0.76 : 0.62, best = null, lab = 18, extra = bd.querySelector('.empty');
    p.style.setProperty('--hw', '10px'); hd.style.paddingLeft = hd.style.paddingRight = ''; var W = inside(bd).w, HW = inside(hd).w, H = inside(bd).h + inside(hd).h - 4 - (extra ? extra.offsetHeight : 0);
    var zs = [].map.call(bd.querySelectorAll('.zone'), function (z) { return [].map.call(z.children, function (q) { return q.classList.contains('land') ? small : 1; }); });
    var top = b ? 340 : across(W, 3, gap), low = b ? (p.classList.contains('real') ? 78 : 104) : across(W, p.classList.contains('real') ? 6 : 5, gap);
    for (x = top; x >= low; x--) { var left = H - room(nh, x, HW, gap, 0); for (y = Math.min(top, Math.round(x * 1.35)); y >= low; y--) { var need = 0; zs.forEach(function (z) { need += flow(z, y, W, gap, lab); }); if (need <= left) { var v = 2 * Math.min(x, y) + x + y; if (!best || v > best.v) best = { v: v, x: x, y: y }; break; } } }
    if (!best) best = { x: b ? 130 : across(W, nh > 4 ? 5 : 4, gap), y: b ? 130 : across(W, 4, gap) }; // too much on the table to fit: the table scrolls
    p.style.setProperty('--hw', best.x + 'px'); p.style.setProperty('--bw', best.y + 'px'); p.style.setProperty('--lw', Math.floor(best.y * small) + 'px');
    var side = even(nh, best.x, HW, gap); if (side) { hd.style.paddingLeft = parseFloat(getComputedStyle(hd).paddingLeft) + side + 'px'; hd.style.paddingRight = parseFloat(getComputedStyle(hd).paddingRight) + side + 'px'; }
  }
  function plain(s) { var c = M.clone(s); return c; }

  // ---- sending results to Claude: off until switched on, and the address is typed in once on each device
  function sendSet() { var S = R.sending; if (!set.dev) { set.dev = (Date.now().toString(36) + Math.random().toString(36).slice(2) + '000000').slice(0, 18).replace(/[^a-z0-9]/g, 'x'); store('cp-set', set); } S.on = !!set.send && !!set.addr; S.url = set.addr || ''; S.dev = set.dev; }
  function sendNote() { if (!set.send || !set.addr) return 'Off. Nothing leaves this device.'; var n = R.waiting().length; return R.sending.trouble || (n ? many(n, 'result') + ' on the way' : 'On. Everything is sent.'); }
  R.changed = function () { var e = document.getElementById('sendnote'); if (e) e.textContent = sendNote(); };
  sendSet(); addEventListener('online', function () { R.send(); }); document.addEventListener('visibilitychange', function () { if (!document.hidden) R.send(); });

  // ---- keeping results
  function gid() { return Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
  function names(ks) { return ks.length ? M.group(ks.map(function (k) { return C[k].n; })) : 'nothing'; }
  function landsIn(ks) { return ks.filter(function (k) { return C[k].ty & 1; }).length; }
  /* Once every part of a turn is rated, keep it. Each try is kept; only the first counts. */
  function logTurn() {
    if (!G || !G.fin || !G.segs.length || G.segs.some(function (g) { return !g.res; })) return; var id = G.start.turn + '.' + G.tries; if (G.kept === id) return; G.kept = id; save();
    var s = G.start, l = total(); R.add(R.fit({ kind: 'turn', game: G.gid, deck: s.deck, tr: s.tr, fi: s.fi | 0, cas: s.nice | 0, turn: s.turn, redo: G.tries, hint: G.hint | 0, score: X.score(l, s.fi), loss: +l.toFixed(3), hand: names(s.hand), table: s.bf.length ? names(s.bf.map(function (p) { return p.k; })) : '', life: s.life, poison: s.opp.map(function (o, i) { return M.OPP[i] + ' ' + (o.out ? 'out' : D().goal === 'poison' ? o.p : o.l + ' life'); }).join(', '), foes: R.board(s), pos: where(),
      parts: G.segs.map(function (g) { var r = g.res; return { you: r.you, best: r.loss > 0 ? r.best : [], why: r.why, tell: r.tell && r.loss > 0.1 ? Object.assign({}, r.tell, { k: r.tell.k === undefined ? undefined : C[r.tell.k].n }) : undefined, kinds: r.kinds || [], missed: r.missed || [], loss: +r.loss.toFixed(3), combo: r.lesson ? r.lesson.n : '', more: r.more, ev: r.ev || '', err: r.err ? 1 : 0 }; }) }));
  }
  /* The part of the turn that cost the most, to look at again: which one, the position it began from, and exactly what you did. */
  function where() { var i = G.segs.reduce(function (b, g, j) { return g.res.loss > G.segs[b].res.loss ? j : b; }, 0), g = G.segs[i]; return { part: i, s: R.pack(g.start), acts: g.acts }; }
  function logHand(kind, s, kept, r) { R.add({ kind: kind, game: kind === 'hand' ? G.gid : '', deck: s.deck, tr: s.tr, fi: s.fi | 0, hand: names(s.hand.slice().sort(byCost)), lands: landsIn(s.hand), mul: s.mul, kept: kept, keep: r.keep, close: r.close, score: r.score, loss: +r.loss.toFixed(3), inTen: r.inTen, why: r.why }); }
  /* Results from before this version: only the scores were kept. */
  function moveOld() {
    if (load('cp-moved', 0)) return; store('cp-moved', 1); var old = load('cp-log', []);
    if (G && !G.gid) G.gid = gid(); if (G) { G.hist.forEach(function (h, i) { R.add({ kind: 'turn', game: G.gid, deck: G.s.deck, tr: G.s.tr, turn: h.t, redo: 0, score: h.s, loss: h.l, at: Date.now() - 1000 * (G.hist.length - i) }); }); save(); }
    old.slice().reverse().forEach(function (g, i) { var cur = G && G.logged && i === old.length - 1; R.add({ kind: 'end', game: cur ? G.gid : 'old' + g.d, deck: g.deck, tr: g.tr, won: g.t, avg: g.a, at: g.d }); });
  }

  // ---- playing
  function newGame() { G = { v: 1, s: M.newGame(myDeck(), (Math.random() * 2147483647) | 0, { trouble: set.tr, fight: !set.q, nice: set.cas !== 0 }), segs: [], hist: [], hands: [], undo: [], news: [], log: [], tries: 0, gid: gid() }; view = 'hand'; sheet = null; save(); draw(); }
  function seg() { return G.segs[G.segs.length - 1]; }
  function openSeg() { var g = { id: ++nid, start: plain(G.s), acts: [], states: [], shut: 0, res: null, before: G.news.slice(-3) }; G.segs.push(g); ask({ cmd: 'look', id: g.id, start: g.start, ms: patience(G.segs.length) }); }
  /* How long the coach may think about part n of a turn, in ms: less for later parts, and less when it's still busy with earlier ones. */
  var busyTill = 0; function patience(n) { var now = Date.now(), lag = Math.max(0, busyTill - now), ms = [9000, 5000, 3000, 2200][n - 1] || 1600; if (lag > 1500) ms = Math.max(1000, ms - lag / 2); busyTill = now + lag + ms; return Math.round(ms); }
  /* next: the part of the turn that follows. The coach has looked at it by then, so it knows what you could still do. */
  function shut(g, next) { g.shut = 1; var ms = 2000; if (next) { var now = Date.now(); if (busyTill - now > 4000) ms = 700; busyTill = Math.max(now, busyTill) + ms; } ask({ cmd: 'rate', id: g.id, start: g.start, you: { acts: g.acts, states: g.states }, next: next ? next.id : 0, ms: ms }, function (r, err) { g.res = r || { loss: 0, you: [], best: [], why: [], err: err || 1 }; save(); logTurn(); if (view === 'review') draw(); }); }
  function rec(s, a) { s.log = []; M.apply(s, a); var l = s.log; s.log = null; G.log = G.log.concat(l); G.news = l; }
  /* Cards the player has saved for other people's turns. Their mana is set aside, not locked. */
  function held() { return (G.hold || []).filter(function (k) { return G.s.hand.indexOf(k) >= 0; }); }
  function heldMana() { return held().reduce(function (n, k) { return n + C[k].c.tot; }, 0); }
  function canHold(s, k) { var d = C[k]; return (s.ph === 'm1' || s.ph === 'm2') && !!((d.ty & 16) || (d.kw & 1024)) && (s.fi || !/Arachnogenesis|Obscuring Haze/.test(d.n)) && (!d.saves || !!s.tr) && s.hand.indexOf(k) >= 0 && (held().indexOf(k) >= 0 || heldMana() + d.c.tot <= M.manaLeft(s)); }
  function keepHeld() { // spent the mana after all?
    var s = G.s; G.hold = held(); if (s.ph !== 'm1' && s.ph !== 'm2') return; var lost = []; while (G.hold.length && heldMana() > M.manaLeft(s)) lost.unshift(G.hold.pop());
    if (lost.length) G.news = ['You no longer have the mana saved for ' + M.group(lost.map(function (k) { return C[k].sn; })) + '.'];
  }
  /* The moment has come: bring the saved card up, once. */
  function bringUp() { var s = G.s; if (s.ph !== 'ot' || s.pend.length) return; var L = M.legal(s), k = held().filter(function (c) { return !C[c].saves && L.some(function (a) { return a.t === 'cast' && a.k === c; }); })[0]; if (k !== undefined) { G.hold = held().filter(function (c) { return c !== k; }); sheet = { t: 'card', k: k, from: 'h', now: 1 }; } }
  /* On other people's turns, stop only if there is something worth stopping for. */
  function windowOpen(s) { var h = held(); return s.ph === 'ot' && !s.pend.length && M.legal(s).some(function (a) { return a.t !== 'next' && (M.PLAY[s.deck].worthTrying(s, a) || (a.t === 'cast' && !C[a.k].saves && h.indexOf(a.k) >= 0)); }); }
  function turnBegins() { G.fin = 0; G.hint = 0; G.start = plain(G.s); G.segs = []; G.undo = []; G.tries = 0; G.hold = []; openSeg(); view = 'play'; }
  function go(a) {
    var s = G.s, g = seg(), w = s.saw; sheet = null; tab = null;
    if (a.t === 'next') { g.acts.push(a); g.states.push(plain(s)); shut(g); finish(); return; }
    G.undo.push({ s: plain(s), n: g.acts.length, log: G.log.length });
    g.acts.push(a); g.states.push(plain(s)); rec(s, a);
    if (s.saw !== w || s.over || a.t === 'end') { G.undo = []; if (s.over || (s.ph === 'xt' && !s.pend.length) || !(s.ph !== 'ot' || s.pend.length || windowOpen(s))) { shut(g); finish(); return; } openSeg(); shut(g, seg()); }
    else if ((s.ph === 'xt' || s.ph === 'ot') && !s.pend.length && !windowOpen(s)) { g.acts.push({ t: 'next' }); g.states.push(plain(s)); shut(g); finish(); return; }
    if (s.fi && s.ph === 'cb' && !s.pend.length && !Object.keys(s.blk || {}).length && M.legal(s).length === 1) { go({ t: 'dmg' }); return; }
    keepHeld(); bringUp(); save(); draw();
  }
  function finish() { G.fin = 1; G.undo = []; view = 'review'; sheet = null; save(); draw(); }
  function undo() { var u = G.undo.pop(), g = seg(); if (!u) return; G.s = u.s; g.acts.length = u.n; g.states.length = u.n; G.log.length = u.log; G.news = []; save(); draw(); }
  function redo() { record(); G.fin = 0; G.s = plain(G.start); G.segs = []; G.undo = []; G.tries++; G.hold = []; G.news = ['Same cards, same turn. Try again.']; openSeg(); view = 'play'; save(); draw(); }
  function total() { var l = G.segs.reduce(function (n, g) { return n + (g.res ? g.res.loss : 0); }, 0); return G.s.fi ? Math.min(10, l) : l; } // 10 is every game there is
  /* Only the first try at a turn counts. */
  function record() { if (G.hist.length && G.hist[G.hist.length - 1].t === G.start.turn) return; var l = total(); G.hist.push({ t: G.start.turn, l: +l.toFixed(3), s: X.score(l, G.s.fi), h: G.hint > 1 ? 1 : 0 }); }
  function nextTurn() {
    record(); if (G.s.over) { over(); return; }
    rec(G.s, { t: 'next' }); if (G.s.over) { over(); return; } turnBegins(); save(); draw();
  }
  function average(h) { var own = h.filter(function (x) { return !x.h; }); if (own.length) h = own; return Math.round(h.reduce(function (n, x) { return n + x.s; }, 0) / Math.max(1, h.length)); }
  function over() { view = 'over'; if (!G.logged) { G.logged = 1; R.add({ kind: 'end', game: G.gid, deck: G.s.deck, tr: G.s.tr, fi: G.s.fi | 0, won: G.s.over, avg: average(G.hist) }); } save(); draw(); }

  // ---- opening hand
  function handPick(kept) {
    var id = ++nid; tab = { wait: 1, kept: kept }; draw();
    ask({ cmd: 'hand', id: id, s: plain(G.s), kept: kept }, function (r) { tab = { r: r, kept: kept }; if (r) { G.hands.push({ s: r.score, kept: kept }); logHand('hand', G.s, kept, r); } save(); draw(); });
  }
  function handOn() {
    var k = tab.kept; tab = null; rec(G.s, { t: k ? 'keep' : 'mull' });
    if (k) { if (G.s.pend.length) { view = 'bottom'; G.start = plain(G.s); } else turnBegins(); } save(); draw();
  }
  function bottom(a) { rec(G.s, a); if (!G.s.pend.length || G.s.turn) turnBegins(); save(); draw(); }

  // ---- pieces
  function card(k) { var d = C[k]; if (!M.PICS[d.n]) return '<span class="card"><span>' + esc(d.n) + '<br>' + esc(costText(d)) + '</span></span>'; return '<span class="card"><span>' + esc(d.n) + '<br>' + esc(costText(d)) + '</span><img src="' + PIC + M.PICS[d.n] + '" alt="' + esc(d.n) + '" crossorigin="anonymous" draggable="false" onerror="this.remove()"></span>'; }
  /* Your commander's cost right now, with two more for each time before. long: also say how it adds up. */
  function cmdCost(s, long) { var d = C[M.DECKS[s.deck].cmd], n = M.castCost(s, d.k, 'c').tot, ex = 2 * s.tax, t = n + ' mana' + (long && ex && n === d.c.tot + ex ? ' (' + d.c.tot + ' + ' + ex + ' extra)' : ''); return ex ? '<b class="up">' + t + '</b>' : t; }
  function costText(d) { return (d.ty & 1) ? 'Land' : (d.c.x ? 'X + ' : '') + d.c.tot + ' mana' + (d.p !== undefined ? ', ' + d.p + '/' + d.t : ''); }
  function btn(act, t, cls, arg, dis) { return '<button class="btn ' + (cls || '') + '" data-do="' + act + '"' + (arg !== undefined ? ' data-arg="' + esc(arg) + '"' : '') + (dis ? ' disabled' : '') + '>' + t + '</button>'; }
  function whose(s, r) { if (r[0] === 'o') return M.OPP[+r[1]]; var p = M.ref(s, r); return p ? M.OPP[p.w - 1] + '\'s ' + C[p.k].sn : 'it'; }
  function many(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  function going() { return !!G && !G.logged; }
  var GEAR = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="6.4"/><circle cx="12" cy="12" r="2.3"/><path d="M12 2.6v2M12 19.4v2M2.6 12h2M19.4 12h2M5.35 5.35l1.45 1.45M17.2 17.2l1.45 1.45M5.35 18.65l1.45-1.45M17.2 6.8l1.45-1.45"/></svg>';
  /* From top to bottom: the game you're in, pick a deck, what you can do with that deck, how you've been doing. One bright button at a time. */
  function home() {
    var log = R.games(R.list).slice(-5).reverse(), on = going(), d = DECKS.filter(function (x) { return x.id === myDeck(); })[0];
    return '<div class="scroll text home"><div class="hd"><h1>Commander Practice</h1><button class="gear" data-do="settings" aria-label="Settings">' + GEAR + '</button></div>' +
      (on ? '<button class="carry go" data-do="resume"><span>Carry on<small>' + D().sn + ', ' + (G.s.turn ? 'turn ' + G.s.turn : 'choosing a hand') + '</small></span><i aria-hidden="true">›</i></button>' : '') +
      '<div class="decks">' + DECKS.map(function (x) { var me = x === d; return '<button class="deck' + (me ? ' on' : '') + '" data-do="deck" data-arg="' + x.id + '" aria-pressed="' + me + '"' + (x.soon ? ' disabled' : '') + '>' + (x.pic ? card(M.K[x.pic]) : '<span class="card"><span>' + x.n + '</span></span>') + '<b>' + x.n + '</b></button>'; }).join('') + '</div><p class="mut about">' + d.t + '</p>' +
      '<div class="stack">' + btn('new', on && sure ? 'Tap again to give up the game you\'re in' : 'New game with ' + d.n, 'main ' + (!on ? 'go' : sure ? 'no' : '')) + btn('guide', 'Deck guide', '', d.id + ',-1') + '</div>' + (set.q ? '<p class="mut sm about">Quiet opponents are on. Settings has the switch.</p>' : '') +
      (R.list.length ? '<div class="sec"><h2>Your last games</h2><button data-do="habits">Your habits ›</button></div>' + (log.length ? gameTable(log) : '') : '') + '</div>';
  }
  /* Everything you set once, and how the app works. */
  function settingsView() {
    return head('Settings') + '<div class="scroll text"><div class="stack">' +
      '<div class="sw"><span>Opponents<br><span class="mut sm">' + (set.q ? 'They do nothing. Good for learning a combo.' : 'Real decks. They attack, block and cast spells.') + '</span></span><span class="seg">' + [['0', 'Real'], ['1', 'Quiet']].map(function (o) { return '<button class="' + (String(set.q ? 1 : 0) === o[0] ? 'on' : '') + '" data-do="quiet" data-arg="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</span></div>' +
      '<button class="sw" role="switch" aria-checked="' + (set.cas !== 0) + '" data-do="casual"><span>Casual table<br><span class="mut sm">' + (set.cas !== 0 ? 'Spread the attacks, and nobody goes out early. Scores and hints follow that.' : 'Off: every play is judged by winning alone.') + (going() && (G.s.nice ? 1 : 0) !== (set.cas !== 0 ? 1 : 0) ? ' Starts with your next game.' : '') + '</span></span><i></i></button>' +
      (!set.q ? '' : '<button class="sw" role="switch" aria-checked="' + !!set.tr + '" data-do="trouble"><span>Trouble<br><span class="mut sm">Now and then someone removes a creature or clears the board</span></span><i></i></button>') +
      '<button class="sw" role="switch" aria-checked="' + (!!set.send && !!set.addr) + '" data-do="sendsw"><span>Send results to Claude<br><span class="mut sm" id="sendnote">' + esc(sendNote()) + '</span></span><i></i></button>' +
      '<div class="sw"><span>Screen</span><span class="seg">' + [['auto', 'Automatic'], ['phone', 'Phone'], ['big', 'Big']].map(function (o) { return '<button class="' + ((set.scr || 'auto') === o[0] ? 'on' : '') + '" data-do="screen" data-arg="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</span></div>' + '</div>' +
      '<h3>How it works</h3><div class="sm mut"><p>Ann plays Millicent\'s Spirits, Bob plays Strefan\'s Vampires and Cal plays Lathril\'s Elves. Each is a real 100-card deck at the same power level as yours. They play lands, cast what they can afford, attack you or each other, and block. They don\'t bluff, and apart from Ann\'s counterspells they cast nothing on your turn.</p><p>The coach lists the sensible ways to play your turn, then plays on from each one hundreds of times with random draws, and picks the one that wins most often. With quiet opponents it picks the one that wins soonest.</p><p>It never looks at your next card. It only knows what you know.</p><p>It doesn\'t know what is in their hands either.</p><p>Quiet opponents build a plain board so your cards have targets. They never attack, block or answer you.</p><p>Vorinclex doubles Fynn\'s poison in this app. No official ruling confirms that, so agree on it with your table.</p><p>Card pictures come from Scryfall. This is unofficial fan content, not made or approved by Wizards of the Coast.</p></div></div>';
  }

  function sevenView(s, act) { return '<div class="seven">' + s.hand.slice().sort(byCost).map(function (k) { return '<button data-do="see" data-arg="' + k + '" aria-label="' + esc(C[k].n) + '">' + card(k) + '</button>'; }).join('') + '</div>'; }
  function byCost(a, b) { return (C[a].ty & 1 ? 0 : 1) - (C[b].ty & 1 ? 0 : 1) || C[a].c.tot - C[b].c.tot || a - b; }
  function verdict(t) {
    var r = t.r; if (!r) return '<p>That hand couldn\'t be rated.</p>';
    var head = r.close ? 'Close call. Either is fine.' : r.loss === 0 ? (t.kept ? 'Right, keep it.' : 'Right, that one goes back.') : (r.keep ? 'This one was a keep.' : 'Better to take a new hand.');
    return '<div class="rate">' + ring(r.score) + '<div><h2>' + head + '</h2><div class="mut sm">' + (r.inTen <= 0 ? 'About as weak as opening hands get.' : r.inTen >= 10 ? 'About as good as opening hands get.' : 'Better than about ' + r.inTen + ' in 10 opening hands.') + (r.first && !r.keep && !r.close ? ' Your first new hand is free.' : '') + '</div></div></div><ul class="why">' + r.why.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>';
  }
  function ring(n) { return '<div class="ring" style="--v:' + n + ';--c:' + (n >= 75 ? 'var(--go)' : n >= 55 ? 'var(--warn)' : 'var(--bad)') + '" role="img" aria-label="' + n + ' out of 100"><b>' + n + '</b></div>'; }
  function handView() {
    var s = G.s, m = s.mul, how = m === 0 ? 'Your first new hand is free.' : m === 1 ? 'That was the free one. Next time you\'d go down to six cards.' : 'If you keep, you put ' + many(m - 1, 'card') + ' on the bottom.';
    return head('Opening hand') + '<div class="scroll"><p class="mut">' + how + ' ' + D().sn + ' is always available. Tap a card to read it.</p>' + (tab && !tab.wait ? verdict(tab) : '') + sevenView(s) + '</div><div class="foot">' + (tab ? (tab.wait ? btn('', 'Rating your choice…', 'go wait', undefined, 1) : btn('handon', tab.kept ? (m > 1 ? 'Go on' : 'Start turn 1') : 'Deal a new hand', 'go')) : btn('mull', 'New hand', '', undefined, m >= 4) + btn('keep', 'Keep', 'go')) + '</div>';
  }
  function bottomView() { return head('Opening hand') + '<div class="scroll"><h2>' + esc(M.ask(G.s)) + '</h2><div class="pick">' + M.legal(G.s).map(function (a, i) { return '<button data-do="bottom" data-arg="' + i + '">' + card(a.k) + '</button>'; }).join('') + '</div></div>'; }

  function head(t, right) { return '<div class="top"><button data-do="home" aria-label="Home">‹ Home</button><span class="sp"></span><b>' + t + '</b><span class="sp"></span>' + (right || '<span style="min-width:44px"></span>') + '</div>'; }

  /* What an opponent has, the same cards together, the most important first. */
  function foeGroups(s, i, f) { var m = {}, o = []; s.opp[i].bf.filter(f).forEach(function (p) { var c = M.isCreature(p), k = [p.k, p.tp, p.n && C[p.k].lord ? p.n : '', c ? M.power(s, p) + '/' + M.tough(s, p) : '', p.at ? p.i : ''].join(); if (!m[k]) { m[k] = []; o.push(m[k]); } m[k].push(p); }); return o.sort(function (a, b) { return M.worthOf(s, b[0]) - M.worthOf(s, a[0]); }); }
  function notLand(p) { return !(C[p.k].ty & 1) && !M.isCreature(p); }
  function pic(k) { return M.PICS[C[k].n] ? '<img src="' + PIC + M.PICS[C[k].n] + '" alt="" crossorigin="anonymous" draggable="false" onerror="this.remove()">' : ''; }
  function mini(s, ps, open) { var p = ps[0], n = ps.length > 1 ? '<u>×' + ps.length + '</u>' : '', z = M.power(s, p) + '/' + M.tough(s, p); return big() && M.PICS[C[p.k].n] ? '<i class="fc' + (p.tp ? ' tp' : '') + '"' + (open ? zoomable(p) : '') + '>' + card(p.k) + n + '<b>' + z + '</b></i>' : '<i class="mi' + (p.tp ? ' tp' : '') + '"' + (open ? zoomable(p) : '') + '>' + pic(p.k) + n + '<b>' + z + '</b></i>'; }
  function minis(s, i, f, most, open) { var g = foeGroups(s, i, f), more = g.length > most ? g.slice(most - 1).reduce(function (n, x) { return n + x.length; }, 0) : 0; if (more) g = g.slice(0, most - 1); return g.map(function (x) { return mini(s, x, open); }).join('') + (more ? '<i class="mi more"><b>+' + more + '</b></i>' : ''); }
  function rest(s, i) { var l = s.opp[i].bf.filter(function (p) { return C[p.k].ty & 1; }).length, o = s.opp[i].bf.filter(notLand), c = o.length; return s.fi ? many(l, 'land') + (c ? ', ' + c + ' other' : '') : c ? many(c, 'artifact') : 'No artifacts'; }
  function opps(s) {
    return '<div class="opps">' + s.opp.map(function (o, i) {
      var tox = D().goal === 'poison', p = tox ? Math.min(10, o.p) : 10 - Math.ceil(Math.max(0, Math.min(40, o.l)) / 4), u = ''; for (var j = 0; j < 10; j++) u += '<u class="' + (j < p ? (p >= 7 ? 'w' : 'f') : '') + '"></u>';
      var say = M.OPP[i] + ', ' + (o.out ? 'out' : o.l + ' life' + (tox ? ', ' + o.p + ' of 10 poison' : '') + ', ' + many(M.foeCreatures(s, i).length, 'creature')) + '. Tap to see their cards.';
      return '<button class="opp' + (o.out ? ' out' : '') + '" data-do="foe" data-arg="' + i + '" aria-label="' + esc(say) + '"' + (o.out ? ' disabled' : '') + '><span class="n"><span>' + M.OPP[i] + '</span><span>' + (o.out ? 'Out' : tox && !s.fi ? o.p : o.l) + '</span></span><span class="pips">' + u + '</span>' + (o.out ? '<small>Turn ' + o.out + '</small>' : '<span class="mis">' + (minis(s, i, M.isCreature, big() ? (wide() ? Math.max(3, Math.floor((innerWidth * 0.78 / 3 - 40) / 66)) : Math.max(3, Math.floor((innerWidth / 3 - 36) / 66))) : 6) || '<small>No creatures</small>') + '</span><small>' + rest(s, i) + '</small>') + '</button>';
    }).join('') + '</div>';
  }
  var WHOSE = ['Spirits', 'Vampires', 'Elves'];
  function foeSheet(i) {
    var s = G.s, o = s.opp[i], h = '<h2>' + M.OPP[i] + ' <span class="mut plain">' + o.l + ' life' + (o.p ? ', ' + o.p + ' poison' : '') + '</span></h2>'; function tile(ps) { var p = ps[0], cr = M.isCreature(p), sub = []; if (cr) { if (p.tp) sub.push('tapped, can\'t block'); else if (M.kws(s, p) & 262144) sub.push('can\'t block'); else if (s.fi) sub.push('can block'); if (p.c) sub.push('+' + p.c); } else if (p.at) { var q = M.ref(s, 'x' + p.at); if (q) sub.push('on ' + C[q.k].sn); } else if (p.tp && !(C[p.k].ty & 1)) sub.push('tapped'); return '<button class="perm' + (C[p.k].ty & 1 ? ' land' : '') + (p.tp ? ' tp' : '') + '" data-do="foecard" data-arg="' + p.k + ',' + i + '" aria-label="' + esc(C[p.k].n) + (ps.length > 1 ? ', ' + ps.length : '') + '">' + (ps.length > 1 ? '<i class="tag">×' + ps.length + '</i>' : '') + (cr ? face(s, p) : card(p.k)) + '<em>' + esc(sub.join(', ')) + '</em></button>'; }
    function zone(f) { var g = foeGroups(s, i, f); return g.length ? '<div class="zone">' + g.map(tile).join('') + '</div>' : ''; }
    h += (s.fi ? '<p class="mut sm">' + WHOSE[i] + ', led by ' + esc(C[M.foeCmd(i)].sn) + (o.cz ? ' (not in play)' : '') + '. ' + many(o.hand.length, 'card') + ' in hand.</p>' : '') + '<div class="foe">' + (zone(M.isCreature) || '<p class="mut">No creatures.</p>') + zone(notLand) + zone(function (p) { return C[p.k].ty & 1; }) + '</div>'; return show(h, btn('close', 'Close'));
  }
  // ---- combat, as pairs
  /* For a card picture that isn't a button already: a click opens it full size, over whatever is on the screen. what: a card in play, or a card number. */
  function zoomable(what) { var p = typeof what === 'object' ? what : null; return ' data-do="zoom" data-arg="' + (p ? (p.w ? 'x' : 'p') + p.i : 'k' + what) + '" role="button" tabindex="0" aria-label="' + esc(C[p ? p.k : what].n) + ', full size"'; }
  function zoomSheet() {
    var s = G && G.s, p = zoom[0] === 'x' ? M.ref(s, zoom) : zoom[0] === 'p' ? M.byId(s, +zoom.slice(1)) : null, k = p ? p.k : +zoom.slice(1), d = C[k], z = p && M.isCreature(p) ? M.power(s, p) + '/' + M.tough(s, p) : '';
    return show('<div class="big">' + card(k) + '<div class="t"><h2>' + esc(d.n) + '</h2><p class="mut sm">' + esc(d.type.replace('—', '·')) + '<br>' + esc(costText(d)) + '</p>' + (z && z !== d.p + '/' + d.t ? '<p class="sm"><b>' + z + ' right now</b></p>' : '') + '<p>' + esc(d.tx || '') + '</p></div></div>', btn('close', 'Back'));
  }
  function face(s, p, on, open) { return '<span class="fc2' + (on ? ' on' : '') + '"' + (open ? zoomable(p) : '') + '>' + card(p.k) + '<i class="pt">' + M.power(s, p) + '/' + M.tough(s, p) + '</i></span>'; }
  /* A small magnifier on a card you can pick: it opens the card full size, and only a tap beside it picks the card. what: see zoomable. */
  function mag(what) { return '<span class="mag"' + zoomable(what) + '>🔍</span>'; }
  function pickCard(k) { return '<span class="fc2">' + card(k) + mag(k) + '</span>'; }
  function pickPerm(s, p) { return M.isCreature(p) ? face(s, p).replace(/<\/span>$/, function () { return mag(p) + '</span>'; }) : '<span class="fc2">' + card(p.k) + mag(p) + '</span>'; }
  function own(p) { return p.w ? M.OPP[p.w - 1] + '\'s ' + C[p.k].sn : 'Your ' + C[p.k].sn; }
  /* What happens between an attacker and its blockers, in a few words. [headline, detail, good even or bad] */
  function clash(s, a, bl) {
    var F = M.F, b = bl[0], u, n = Math.max(0, M.power(s, a)), kk = F.atkKw(s, a), over = 0; if (s.fog & 4) return ['No damage', 'All combat damage is stopped', 'even']; if ((s.fog & 2) && a.w) return ['No damage', 'Their damage is stopped', 'good'];
    if (bl.length > 1) { var k = bl.filter(function (x) { return F.duel(s, a, x)[0]; }).length, hurt = bl.reduce(function (z, x) { return z + Math.max(0, M.power(s, x)); }, 0) >= M.tough(s, a) - a.dm || k; return [hurt ? own(a) + ' dies' : 'Nobody kills it', 'Blocked by ' + bl.length, a.w ? (hurt ? 'good' : 'even') : hurt ? 'bad' : 'even']; }
    u = F.duel(s, a, b); if (kk & 4) over = Math.max(0, n - ((kk & 1) ? 1 : Math.max(0, M.tough(s, b) - b.dm))); var t = over ? over + ' more tramples over' : '', why = (M.kws(s, b) & 1) && u[0] && M.power(s, b) < M.tough(s, a) ? C[b.k].sn + ' has deathtouch' : (kk & 1) && u[1] && n < M.tough(s, b) ? C[a.k].sn + ' has deathtouch' : '';
    if (u[0] && u[1]) return ['Both die', t || why, 'even']; if (u[1]) return [own(b) + ' dies', t || why || own(a) + ' lives', a.w ? 'bad' : 'good']; if (u[0]) return [own(a) + ' dies', t || why || own(b) + ' lives', a.w ? 'good' : 'bad']; return ['Nobody dies', t, 'even'];
  }
  function fightRow(left, mid, right, c) { return '<div class="fi">' + left + '<span class="vs" aria-hidden="true">' + mid + '</span>' + right + '<div class="ft2 ' + (c[2] || '') + '"><b>' + esc(c[0]) + '</b>' + (c[1] ? '<small>' + esc(c[1]) + '</small>' : '') + '</div></div>'; }
  /* You attacked and they have chosen their blocks. */
  function clashSheet() {
    var s = G.s, P = M.PLAY[s.deck], h = '<h2 class="hh">' + (Object.keys(s.blk || {}).length ? 'They choose blocks' : 'Nobody blocks') + (M.legal(s).length > 1 ? HINTB : '') + '</h2>';
    s.atk.forEach(function (a) { var p = M.byId(s, a[0]); if (!p) return; var bl = ((s.blk || {})[p.i] || []).map(function (i) { return M.ref(s, 'x' + i); }).filter(Boolean), n = P.hitFor(s, p), who = M.OPP[a[1]]; if (bl.length) h += fightRow(face(s, p, 0, 1), '⚔', face(s, bl[0], 0, 1), clash(s, p, bl)); else h += fightRow(face(s, p, 0, 1), '→', '<span class="fc2 none">Not<br>blocked</span>', s.fog & 4 ? ['No damage', 'All combat damage is stopped', 'even'] : D().goal === 'poison' ? [who + ': ' + (n ? n + ' more poison' : 'loses ' + Math.max(0, M.power(s, p))), '', 'good'] : [who + ' loses ' + n, '', 'good']); });
    return show(h, '<div class="row">' + (M.legal(s).length > 1 ? btn('peek', 'Use a card first') : '') + btn('act', 'Deal damage', 'go', JSON.stringify({ t: 'dmg' })) + '</div>' + (G.undo.length ? '<div style="margin-top:10px">' + btn('undo', 'Undo the attack') + '</div>' : ''));
  }
  /* Someone attacks you: tap to choose who blocks. */
  function chosen() { var s = G.s, o = {}, b = G.bl || {}; for (var i in b) { var l = b[i].filter(function (x) { return M.byId(s, x); }); if (l.length && M.ref(s, 'x' + i)) o[i] = l; } return (G.bl = o); }
  function short(s, a, l) { return (M.kws(s, a) & 65536) && l && l.length === 1; } // menace: one blocker isn't enough
  function blockSheet() {
    var s = G.s, P = M.PEND.block, at = P.at(s), b = chosen(), L = M.legal(s), tricks = L.filter(function (a) { return a.act; }), used = [], lose = 0, h, i; for (i in b) used = used.concat(b[i]);
    if (sheet && sheet.t === 'tricks') return show('<h2>Use which card?</h2><div class="stack">' + tricks.map(function (a) { return btn('act', esc(M.label(s, a)), 'go', JSON.stringify(a)); }).join('') + '</div>', btn('close', 'Back'));
    if (sheet && sheet.t === 'pickb') { var q = M.ref(s, 'x' + sheet.a), l = q ? M.myCreatures(s).filter(function (p) { return M.F.canBlock(s, p, q); }) : [], mine = b[sheet.a] || []; if (q) return show('<h2>Who blocks ' + esc(C[q.k].sn) + '?</h2><p class="mut sm">' + ((M.kws(s, q) & 65536) ? 'It has menace, so it takes two blockers.' : 'You can choose more than one.') + '</p><div class="pick">' + l.map(function (p) { var on = mine.indexOf(p.i) >= 0, busy = !on && used.indexOf(p.i) >= 0, c = clash(s, q, [p]); return '<button data-do="setb" data-arg="' + sheet.a + ',' + p.i + '" class="' + (on ? 'on' : '') + '">' + face(s, p, on) + '<span>' + (busy ? 'blocking another one' : esc(c[0])) + '</span></button>'; }).join('') + '</div>', btn('close', mine.length ? 'Done' : 'Nobody', mine.length ? 'go' : '')); }
    h = '<h2 class="hh">' + M.OPP[s.inc.i] + ' attacks you' + (L.length > 1 ? HINTB : '') + '</h2><p class="mut sm">You have ' + s.life + ' life. ' + (at.some(function (a) { return M.myCreatures(s).some(function (p) { return M.F.canBlock(s, p, a); }); }) ? 'Tap a space to choose who blocks.' : 'None of your creatures can block.') + '</p>';
    at.forEach(function (a) { var l = (b[a.i] || []).map(function (x) { return M.byId(s, x); }), n = Math.max(0, M.power(s, a)) * (M.kws(s, a) & 2048 ? 2 : 1), can = M.myCreatures(s).some(function (p) { return M.F.canBlock(s, p, a); }), off = short(s, a, l), stop = (s.fog & 6) || ((s.fog & 1) && !/Spider/.test(C[a.k].sub)); if (stop) n = 0; if (!l.length || off) lose += n; else if (M.F.atkKw(s, a) & 4) lose += Math.max(0, n - l.reduce(function (z, p) { return z + M.tough(s, p); }, 0));
      var fl = M.kws(s, a) & 128, c = off ? ['Needs two blockers', 'It has menace', 'even'] : l.length ? clash(s, a, l) : [n ? 'You lose ' + n : 'No damage', can ? '' : fl ? 'It flies. Only flying or reach can block it' : 'Nobody can block it', ''];
      h += fightRow(face(s, a, 0, 1), l.length ? '⚔' : '→', can ? '<button class="slot" data-do="pickb" data-arg="' + a.i + '" aria-label="Choose who blocks ' + esc(C[a.k].sn) + '">' + (l.length ? face(s, l[0], 1) + (l.length > 1 ? '<i class="tag">+' + (l.length - 1) + '</i>' : '') : '<span class="fc2 none">Tap to<br>block</span>') + '</button>' : '<span class="fc2 none off">Can\'t<br>block</span>', c); });
    var before = lately(s.inc.i).filter(function (x) { return !/attacks you/i.test(x); }); if (before.length) h += '<p class="mut sm" style="margin:10px 0 0">This turn: ' + esc(before.join(' ')) + '</p>';
    return show(h, '<div class="row">' + (tricks.length ? btn('tricks', 'Use a card first') : btn('peek', 'Look at the table')) + btn('doblock', lose ? (used.length ? 'Done: lose ' : 'Lose ') + lose + ' life' : 'Done: no damage', 'go') + '</div>' + (lose >= s.life ? '<p class="why2" style="margin:10px 0 0">That would be the end of the game.</p>' : ''));
  }
  /* What an opponent did in their latest turn, in short sentences. */
  function lately(i) { var a = -1, m = '— ' + M.OPP[i] + '\'s turn —'; G.log.forEach(function (x, j) { if (x === m) a = j; }); if (a < 0) return []; var o = []; for (var j = a + 1; j < G.log.length && G.log[j][0] !== '—'; j++) o.push(G.log[j].indexOf(M.OPP[i] + ' ') === 0 ? cap(G.log[j].slice(M.OPP[i].length + 1)) : G.log[j]); return o; }
  function recap(l) { var h = ''; l.forEach(function (i) { if (G.log.indexOf('— ' + M.OPP[i] + '\'s turn —') < 0 || (G.s.opp[i].out && !lately(i).length)) return; var x = lately(i); h += '<p class="sm"><b>' + M.OPP[i] + '</b> <span class="mut">' + (x.length ? esc(x.join(' ')) : 'Does nothing.') + '</span></p>'; }); return h; }
  function mineNow() { var a = -1; G.log.forEach(function (x, j) { if (/^— Turn/.test(x)) a = j; }); var l = G.log.slice(a + 1), e = l.findIndex(function (x) { return x[0] === '—'; }); if (e >= 0) l = l.slice(0, e); return l.slice(-7).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + (G.s.turn > 1 || G.s.ph === 'ot' ? '<b>Their last turns</b>' : ''); }
  function theirs() { var s = G.s, last = 0; if (!s.fi) return ''; G.log.forEach(function (x, j) { if (/^— Turn/.test(x)) last = j; }); var seen = G.log.slice(last), h = recap([0, 1, 2].filter(function (i) { return seen.indexOf('— ' + M.OPP[i] + '\'s turn —') >= 0; })); return h ? '<h3>What they did</h3>' + h : ''; }
  function permView(s, ps, legal) {
    var p = ps[0], d = C[p.k], act = legal.some(function (a) { return a.t === 'ab' && ps.some(function (q) { return q.i === a.p; }); }), cr = M.isCreature(p), sub = [];
    if (cr && p.sk && !(M.kws(s, p) & 8)) sub.push('new'); if (p.at) { var at = M.byId(s, p.at); if (at) sub.push('on ' + C[at.k].sn); } if (p.c) sub.push('+' + p.c); if (p.st && p.tp) sub.push('stunned'); else if (p.tp) sub.push('tapped'); if (p.tok && !C[p.k].tok) sub.push('copy'); if (p.im && p.im.length) sub.push(d.engine ? p.im.map(function (x) { return C[x].sn; }).join(', ') : 'hidden card'); if ((d.ty & 64) || d.counts) sub.push((d.counts || 'loyalty') + ' ' + p.n);
    return '<button class="perm' + ((d.ty & 1) && !cr ? ' land' : '') + (p.tp ? ' tp' : '') + (act ? ' act' : '') + '" data-do="perm" data-arg="' + ps[0].i + '" aria-label="' + esc(d.n) + (ps.length > 1 ? ', ' + ps.length : '') + (p.tp ? ', tapped' : '') + '">' + (ps.length > 1 ? '<i class="tag">×' + ps.length + '</i>' : '') + card(p.k) + (cr ? '<i class="pt">' + M.power(s, p) + '/' + M.tough(s, p) + '</i>' : '') + '<em>' + esc(sub.join(', ')) + '</em></button>';
  }
  function groups(s, f) { var m = {}, o = []; s.bf.filter(f).forEach(function (p) { var k = [p.k, p.o, p.tok, p.sz, p.st, p.n, p.im ? p.im.join('_') : '', p.tp, p.sk, p.c, p.at, p.an, p.pw, M.isCreature(p) && s.bf.some(function (q) { return q.at === p.i; }) ? p.i : ''].join(); if (!m[k]) { m[k] = []; o.push(m[k]); } m[k].push(p); }); return o; }
  function playView() {
    var s = G.s, L = s.pend.length ? [] : M.legal(s), can = {}, main = s.ph === 'm1' || s.ph === 'm2', mana = M.manaLeft(s), keep = main ? heldMana() : 0, must = s.ph === 'm1' ? M.mustAttack(s) : [], atk = L.filter(function (a) { return a.t === 'atk' || a.t === 'combat'; })[0], end = L.filter(function (a) { return a.t === 'end'; })[0];
    L.forEach(function (a) { if ((a.t === 'cast' && a.f === 'h') || (a.t === 'land' && a.f !== 'e') || a.t === 'hab') can[a.k] = 1; });
    var top = s.kt && s.bf.some(function (p) { return C[p.k].peek; }) ? s.lib[s.lib.length - 1] : -1, cmdOk = L.some(function (a) { return a.t === 'cast' && a.f === 'c'; }), z = '';
    function tiles(f) { return groups(s, f).map(function (ps) { return permView(s, ps, L); }).join(''); }
    function zone(t) { return t ? '<div class="zone">' + t + '</div>' : ''; }
    z += zone(tiles(M.isCreature)) + zone((s.cz ? '<button class="perm' + (cmdOk ? ' act' : '') + '" data-do="cmd" aria-label="' + esc(D().sn) + ', your commander, not in play, costs ' + M.castCost(s, M.DECKS[s.deck].cmd, 'c').tot + ' mana">' + card(M.DECKS[s.deck].cmd) + '<em class="cc">commander · <span>' + cmdCost(s) + '</span></em></button>' : '') + tiles(function (p) { return !M.isCreature(p) && !(C[p.k].ty & 1); }) + tiles(function (p) { return !M.isCreature(p) && (C[p.k].ty & 1); }));
    var bar;
    if (s.ph === 'ot') bar = btn('act', 'Go to my next turn', 'go', JSON.stringify({ t: 'next' }));
    else if (s.ph === 'cb') bar = btn('act', 'Deal damage', 'go', JSON.stringify({ t: 'dmg' }));
    else if (s.ph === 'da') bar = (atk ? btn('attack', 'Attack', 'go') : '') + (L.some(function (a) { return a.t === 'noatk'; }) ? btn('act', 'No attack', atk ? '' : 'go', JSON.stringify({ t: 'noatk' })) : '');
    else bar = (atk ? btn(atk.t === 'combat' ? 'act' : 'attack', atk.t === 'combat' ? 'Go to combat' : 'Attack', 'go', atk.t === 'combat' ? JSON.stringify({ t: 'combat' }) : undefined) : '') + btn('end', !end && must.length ? esc(C[must[0].k].sn) + ' has to attack' : 'End turn', atk ? '' : 'go', undefined, !end);
    var phase = s.ph === 'ot' ? 'Just before your next turn. You have ' + mana + ' mana for flash, instants and abilities.' : s.ph === 'cb' ? 'You\'re attacking. Tap a card to use it now, or deal damage.' : s.ph === 'da' ? 'Combat: choose your attackers' : s.ph === 'm1' ? 'Your turn' + (atk ? ', before attacking' : '') : 'Your turn, after attacking';
    var news = G.news.filter(function (t) { return t[0] !== '—' && t.indexOf('You keep') !== 0; }).slice(-3).join(' ');
    return '<div class="play' + (wide() ? ' wide' : '') + (s.fi ? ' real' : '') + '"><div class="top"><button data-do="home" aria-label="Home">‹</button><b>Turn ' + s.turn + '</b><span class="mut sm">' + s.life + ' life</span><span class="sp"></span>' + '<button data-do="guide" data-arg="' + s.deck + ',-1">Guide</button>' + (s.over ? '' : HINTB) + (G.undo.length ? '<button data-do="undo">Undo</button>' : '') + '<button data-do="more">More</button></div>' + opps(s) +
      '<div class="news">' + (wide() ? '<p><b>' + esc(phase) + '</b></p>' + (s.fi ? mineNow() + recap([0, 1, 2]) : G.log.slice(-16).map(function (t) { return t[0] === '—' ? '<b>' + esc(t.replace(/—/g, '').trim()) + '</b>' : '<p>' + esc(t) + '</p>'; }).join('')) : s.ph === 'ot' ? '<b class="now">' + esc(phase) + '</b>' : esc(news || phase)) + '</div><div class="board">' + z + (s.bf.length ? '' : '<div class="empty">Tap a land in your hand to start.</div>') + '</div>' +
      '<div class="bar"><div class="mana">' + (mana - keep) + ' mana<small>' + (keep ? '+' + keep + ' saved' : s.ph === 'm1' && news ? 'before attacking' : s.ph === 'm2' ? 'after attacking' : 'ready') + '</small></div>' + bar + '</div>' +
      '<div class="hand">' + (top >= 0 ? '<button class="' + (L.some(function (a) { return a.f === 't'; }) ? 'act' : '') + '" data-do="topc" aria-label="Top of your library: ' + esc(C[top].n) + '">' + card(top) + '</button>' : '') +
      ['imp', 'fore'].map(function (zn) { return (s[zn] || []).map(function (e) { var k = zn === 'imp' ? e : e[0], f = zn === 'imp' ? 'e' : 'f'; return '<button class="' + (L.some(function (a) { return a.k === k && a.f === f; }) ? 'act' : '') + '" data-do="zone" data-arg="' + k + ',' + f + '" aria-label="' + esc(C[k].n) + '">' + card(k) + '<i class="later">' + (f === 'e' ? 'this turn' : 'set aside') + '</i></button>'; }).join(''); }).join('') +
      s.hand.slice().sort(byCost).map(function (k) { return '<button class="' + (can[k] ? 'act' : '') + '" data-do="card" data-arg="' + k + '" aria-label="' + esc(C[k].n) + (keep && held().indexOf(k) >= 0 ? ', saved' : '') + '">' + card(k) + (keep && held().indexOf(k) >= 0 ? '<i class="later">saved</i>' : '') + '</button>'; }).join('') + '</div></div>';
  }

  // ---- the deck guides: written in guides.js, read from the first page, during a game, or while you search your library
  var NAMES = {};
  /* Every card of a deck by name, also by the part before the comma when only one card has it. Basic lands stay plain text. */
  function cardNames(d) {
    if (NAMES[d]) return NAMES[d]; var by = {}, twice = {}; M.uniq([M.DECKS[d].cmd].concat(M.DECKS[d].list)).forEach(function (k) { var c = C[k]; if (c.basic) return; by[c.n] = k; var s = c.n.split(',')[0]; if (s !== c.n) { if (by[s] !== undefined) twice[s] = 1; by[s] = k; } }); Object.keys(twice).forEach(function (s) { delete by[s]; });
    var l = Object.keys(by).sort(function (a, b) { return b.length - a.length; }).map(function (n) { return n.replace(/[.*+?^$()|[\]\\]/g, '\\$&'); }); return (NAMES[d] = { by: by, re: new RegExp('(^|[^A-Za-z])(' + l.join('|') + ')(?![A-Za-z])', 'g') });
  }
  /* A line of a guide: bold where it says so, and every card in it opens when you tap it. */
  function gtext(t, d) {
    var N = cardNames(d), seen = {}; return t.split('**').map(function (x, i) { var o = '', at = 0, m; N.re.lastIndex = 0; while ((m = N.re.exec(x))) { var a = m.index + m[1].length, k = N.by[m[2]]; o += esc(x.slice(at, a)) + (seen[k] ? esc(m[2]) : '<u' + zoomable(k) + '>' + esc(m[2]) + '</u>'); seen[k] = 1; at = a + m[2].length; N.re.lastIndex = at; } o += esc(x.slice(at)); return i % 2 ? '<b>' + o + '</b>' : o; }).join('');
  }
  function gtable(b, d) {
    var H = b.head, f = function (x) { return gtext(x, d); }, tight = H.length > 1 && b.rows.every(function (r) { return r.slice(1).every(function (c) { return c.length < 15; }) && r[0].length < 60; });
    if (tight) return '<table><tr>' + H.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr>' + b.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + f(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
    return b.rows.map(function (r) { return '<div class="gr"><b>' + (/^\d+$/.test(r[0]) ? esc(H[0]) + ' ' : '') + f(r[0]) + '</b>' + r.slice(1).map(function (c, i) { var h = H[i + 1]; return !c || c === '—' ? '' : h === 'Take' ? '<div class="take">' + f(c) + '</div>' : '<div>' + (H.length < 3 || h === 'Why' ? '' : '<i>' + esc(h) + '</i>') + f(c) + '</div>'; }).join('') + '</div>'; }).join('');
  }
  function gblocks(l, d) { return '<div class="gd">' + l.map(function (b) { return b.t === 'h' ? '<h3>' + esc(b.x) + '</h3>' : b.t === 'p' ? '<p>' + gtext(b.x, d) + '</p>' : b.t === 'table' ? gtable(b, d) : '<' + b.t + '>' + b.l.map(function (x) { return '<li>' + gtext(x, d) + '</li>'; }).join('') + '</' + b.t + '>'; }).join('') + '</div>'; }
  /* The part of the guide for the choice on the screen: which card you're searching with, or a free card to cast or keep. */
  function guideHelp(s) {
    var e = s.pend[0], g = M.GUIDES[s.deck], out = null; if (!e || !g || (e.k !== 'find' && !(e.k === 'offer' && e.els === 'hand'))) return null; if (e.k === 'find' && M.uniq(M.legal(s).map(function (a) { return a.k; }).filter(function (k) { return k !== undefined; })).length < 2) return null; // nothing to choose between
    var n = e.k === 'find' ? e.ask.split(':')[0] : 'Cast it or keep it';
    g.s.forEach(function (x, i) { var at = -1; x.b.forEach(function (b, j) { if (b.t === 'h' && b.x.indexOf(n) >= 0) at = j; }); if (at >= 0) { var l = x.b.slice(at + 1), end = l.findIndex(function (b) { return b.t === 'h'; }); out = { i: i, t: x.b[at].x, b: end < 0 ? l : l.slice(0, end) }; } });
    if (!out && /^(basic|forest|heath|farseek)$/.test(e.ok)) g.s.forEach(function (x, i) { if (x.h === 'Which land to get') out = { i: i, t: x.h, b: x.b }; });
    return out && { i: out.i, t: out.t, b: out.b, ask: e.k === 'find' ? 'What should I look for?' : 'Cast it or keep it?' };
  }
  function guideSheet() {
    var a = sheet.a.split(','), d = a[0], i = a[1], g = M.GUIDES[d], n = M.DECKS[d].sn, x;
    if (i === 'now') { x = guideHelp(G.s); if (x) return show('<h2>' + esc(x.t) + '</h2>' + gblocks(x.b, d), '<div class="row">' + btn('guide', 'Whole guide', '', d + ',-1') + btn('close', 'Back to the choice', 'go') + '</div>'); i = -1; }
    i = +i; if (i < 0) return show('<h2>How to play ' + esc(n) + '</h2><p>' + gtext(cap(g.plan), d) + '</p><div class="topics">' + g.s.map(function (z, j) { return btn('guide', esc(z.h), '', d + ',' + j); }).join('') + '</div>', btn('close', view === 'play' ? 'Back to the game' : 'Close'));
    return show('<h2>' + esc(g.s[i].h) + '</h2>' + gblocks(g.s[i].b, d), '<div class="stack"><div class="flip"><button class="btn" data-do="guide" data-arg="' + d + ',' + (i - 1) + '" aria-label="Topic before"' + (i ? '' : ' disabled') + '>‹</button>' + btn('guide', 'All topics', '', d + ',-1') + '<button class="btn" data-do="guide" data-arg="' + d + ',' + (i + 1) + '" aria-label="Next topic"' + (g.s[i + 1] ? '' : ' disabled') + '>›</button></div>' + btn('close', view === 'play' ? 'Back to the game' : 'Close') + '</div>');
  }

  // ---- combos: a hint while playing, a lesson after the turn
  function lesson(l, had) {
    return '<div class="lesson"><h3>The pieces</h3><ul class="have">' + l.pieces.map(function (p) { return '<li class="' + (p.ok ? '' : 'no') + '"><b>' + (p.ok ? '✓' : '○') + '</b><div>' + esc(p.n) + '<br><span class="sm">' + esc(p.at.charAt(0).toUpperCase() + p.at.slice(1)) + '</span></div></li>'; }).join('') + '</ul>' +
      l.find.map(function (f) { return '<p class="sm" style="margin:8px 0 0">To get ' + esc(f.n) + ': ' + (f.many ? f.many + ' are left in your library' + (f.by.length ? ', and these find one: ' : '.') : f.by.length ? 'these find it: ' : 'only drawing it.') + esc(f.by.join(', ')) + (f.by.length ? '.' : '') + '</p>'; }).join('') +
      (l.setup.length ? '<h3>Putting it together</h3><ul>' + l.setup.map(function (t) { return '<li>' + esc(t.when) + ': ' + esc(t.what.map(function (w, i) { return i ? w.charAt(0).toLowerCase() + w.slice(1) : w; }).join(', then ')) + '.</li>'; }).join('') + '</ul>' : '') +
      '<h3>Then the loop</h3><ol>' + l.loop.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' + (l.each ? '<p class="sm" style="margin:10px 0 0">You ' + (had ? 'had' : 'have') + ' ' + l.mana + ' mana a turn. Each lap needs ' + l.each + '.</p>' : '') + (l.watch ? '<h3>Watch out</h3><p style="margin:0">' + esc(l.watch) + '</p>' : '') + '</div>';
  }
  var HINTB = '<button data-do="hint" class="hintb">Hint</button>';
  /* Kefnet's hint is about his combos. Everything else, and any fight, gets where you stand and a push in the right direction. */
  function comboHint() { var e = G.s.pend[0]; return !!D().combo && !(e && e.k === 'block') && G.s.ph !== 'cb'; }
  function getHint(sh) { var g = seg(); ask({ cmd: 'hint', id: ++nid, start: plain(G.s), seg: g && !g.shut && !g.acts.length ? g.id : 0 }, function (r) { sh.got = r || { bad: 1 }; if (sh.play) sh.play = r || { wait: 0 }; if (sheet === sh) draw(); }); }
  function hintSheet() {
    var h = sheet, w = X.plan(G.s), o = '<h2>Hint</h2>' + (comboHint() ? '<p>' + esc(Z.nudge(G.s)) + '</p>' : (w ? '<p>' + esc(w) + '</p>' : '') + (h.play && h.play.steps ? '' : h.got ? h.got.nudge ? '<ul class="why">' + h.got.nudge.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="mut">That couldn\'t be worked out.</p>' : h.play ? '' : '<p class="mut">Looking at your turn…</p>'));
    if (h.play) o += h.play.steps ? '<div class="cmp best"><h4><span>Do this</span></h4><ol>' + h.play.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + (h.play.more ? '<li class="mut">See what you drew, then decide</li>' : '') + '</ol></div><ul class="why">' + h.play.why.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>' : '<p class="mut">' + (h.play.wait ? 'Working it out…' : 'That couldn\'t be worked out.') + '</p>';
    if (h.how) o += '<h2>' + esc(h.how.n) + '</h2>' + lesson(h.how); return show(o, '<div class="stack">' + (h.play ? '' : btn('hintplay', 'Show me the play', 'go')) + (h.how || !comboHint() ? '' : btn('hinthow', 'How this combo works')) + btn('close', 'Close') + '</div>' + (h.play ? '' : '<p class="mut sm" style="margin:10px 0 0;text-align:center">If you look at the play, this turn won\'t count in your average.</p>'));
  }

  // ---- after the turn
  function review() {
    var wait = G.segs.some(function (g) { return g.shut && !g.res; }), s = G.s, o = head('Turn ' + s.turn) + '<div class="scroll text">';
    if (wait) return o + '<div class="wait">Playing your turn forward…<br><span class="sm">This takes a few seconds.</span></div></div>';
    var l = total(), sc = X.score(l, s.fi), bad = G.segs.filter(function (g) { return g.res && g.res.loss > 0; }), tried = Math.max.apply(null, G.segs.map(function (g) { return g.res ? g.res.tried || 1 : 1; }));
    if (G.segs.some(function (g) { return g.res && g.res.err; })) o += '<p class="mut">Part of this turn couldn\'t be rated.</p>';
    if (bad.length && bad.every(function (g) { return g.res.tell; })) o += story(bad, sc, l); else {
    o += '<div class="rate">' + ring(sc) + '<div><h2>' + (l === 0 ? (tried > 1 ? 'Best play' : 'Only one play') : X.word(sc)) + '</h2><div class="mut sm">' + (l === 0 ? (tried > 1 ? 'Nothing beat it. The coach compared ' + tried + ' ways to play this.' : 'There was nothing else to do.') : X.cost(l, s.fi)) + '</div></div></div>'; var od = s.fi && G.segs[0].res && G.segs[0].res.odds; if (od !== undefined && od !== false && od !== null && s.over === 0) o += '<p class="sm mut">From where you started this turn, the best play wins about ' + od + ' games in 100.</p>';
    if (!bad.length) { var y = []; G.segs.forEach(function (g) { y = y.concat(g.res.you); }); o += list('What you did', y, '', null); }
    bad.forEach(function (g) {
      var r = g.res, i = G.segs.indexOf(g), t = r.ev ? r.ev : r.ph === 'ot' ? 'Before your next turn' : i > 0 ? 'After you saw new cards' : bad.length > 1 ? 'Start of your turn' : '';
      if (t) o += '<h3>' + esc(t) + '</h3>'; o += '<div class="pair">' + list('Best', r.best, 'best', r.gainBest, r.more) + list('You', r.you, '', r.gainYou) + '</div><ul class="why">' + r.why.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>';
    }); }
    o += early();
    var miss = bad.filter(function (g) { return g.res.lesson; })[0]; if (miss) o += '<h2 style="margin-top:20px">The combo you missed: ' + esc(miss.res.lesson.n) + '</h2>' + lesson(miss.res.lesson, 1); else if (D().combo && !s.over) o += btn('building', 'What am I building toward?') + '<p></p>';
    var lp = s.ph === 'xt' && !s.over ? M.loop && M.loop(s) : null; if (lp) o += '<div class="cmp best"><h4><span>You have a loop</span></h4><p style="margin:0">You can take another turn every turn from here. At a table, show it and offer to end the game. You can do that now, or keep playing it out for practice.</p></div>';
    o += theirs();
    if (G.hint > 1) o += '<p class="mut sm">You looked at the play, so this turn doesn\'t count in your average.</p>';
    if (G.tries) o += '<p class="mut sm">Your first try is the one that counts in the game\'s average.</p>';
    return o + '</div><div class="foot">' + btn('redo', 'Redo the turn') + (lp ? btn('claim', 'Show the loop and win', 'go') : '') + btn('nextturn', s.over ? 'See the game' : s.ph === 'xt' ? 'Extra turn' : 'Turn ' + (s.turn + 1), lp ? '' : 'go') + '</div>';
  }
  /* The turn in full sentences: the part that cost the most first, then the rest in a line each, then every step for who wants it. bad: the parts that lost something. */
  function story(bad, sc, l) {
    var by = bad.slice().sort(function (a, b) { return b.res.loss - a.res.loss; }), t = by[0].res.tell, also = t.also.slice(), fi = G.s.fi; by.slice(1).forEach(function (g) { also.push({ head: g.res.tell.head, why: g.res.tell.why.split('. ')[0].replace(/\.?$/, '.') }); });
    return '<div class="hl">' + ring(sc) + '<div><h2>' + esc(t.head) + '</h2><div class="mut">' + esc(M.TELL.weight(l, fi)) + '</div></div></div>' + boxes(t, when(by[0], bad)) + (also.length ? '<h3>Also this turn</h3><ul class="alsos">' + also.slice(0, 4).map(function (a) { return '<li><b>' + esc(a.head) + '.</b> <span class="mut">' + esc(a.why) + '</span></li>'; }).join('') + '</ul>' : '') +
      '<details class="steps"' + (steps ? ' open' : '') + '><summary>Show every step</summary>' + bad.map(function (g) { var w = when(g, bad); return (w ? '<h3>' + esc(w) + '</h3>' : '') + both(g.res); }).join('') + (fi && G.segs[0].res && G.segs[0].res.odds && G.s.over === 0 ? '<p class="sm mut">With the best play, you\'d win about ' + G.segs[0].res.odds + ' games in 100 from the start of this turn.</p>' : '') + '</details>';
  }
  function when(g, bad) { var r = g.res, i = G.segs.indexOf(g); return r.ev ? r.ev : r.ph === 'ot' ? 'Before your next turn' : i > 0 ? 'After you saw new cards' : bad.length > 1 ? 'Start of your turn' : ''; }
  /* The four boxes. t: from tell.js; its card can be a number, or a name in an older result. */
  function boxes(t, when_) { var k = typeof t.k === 'string' ? M.K[t.k] : t.k; return (when_ ? '<p class="mut sm" style="margin:0 0 8px">' + esc(when_) + '</p>' : '') + '<div class="st"><div><h3>What you did</h3><p>' + esc(t.did) + '</p></div></div><div class="st b">' + (k !== undefined ? '<span class="zc"' + zoomable(k) + '>' + card(k) + '</span>' : '') + '<div><h3>What was better</h3><p>' + esc(t.better) + '</p></div></div><div class="st"><div><h3>Why</h3><p>' + esc(t.why) + '</p></div></div><div class="st r"><div><h3>Remember</h3><p>' + esc(t.idea) + '</p></div></div>'; }
  /* Both lines of play, with the steps that only one of them has marked. */
  function both(r) { return '<div class="pair">' + list('Best', r.best, 'best', r.gainBest, r.more, r.you) + list('You', r.you, '', r.gainYou, 0, r.best) + '</div>'; }
  /* At a casual table: a word, not a cost, when you put someone out early. */
  function early() {
    var s = G.start, e = null; if (!s || !s.nice || !s.fi || !M.NICE) return ''; G.segs.forEach(function (g) { g.states.forEach(function (x, i) { if (x.ph !== 'ot') e = x; }); }); if (!e || !M.NICE.rude(s, e)) return ''; var l = [0, 1, 2].filter(function (j) { return !s.opp[j].out && e.opp[j].out; }).map(function (j) { return M.OPP[j]; });
    return '<p class="mut sm">You put ' + esc(M.group(l)) + ' out early. It doesn\'t cost you anything here, but at a casual table you might leave them in.</p>';
  }
  function list(t, a, cls, gain, more, other) { return '<div class="cmp ' + cls + '"><h4><span>' + t + '</span>' + (gain ? '<span>' + gain + (D().goal === 'poison' ? ' poison' : ' damage') + '</span>' : '') + '</h4><ol>' + a.map(function (x) { return '<li' + (other && other.indexOf(x) < 0 ? ' class="df"' : '') + '>' + esc(x) + '</li>'; }).join('') + (more ? '<li class="mut">See what you drew, then decide</li>' : '') + '</ol></div>'; }
  /* What this game teaches: the costliest turn, both plays side by side, and what came up more than once. */
  function lessonOf(l) {
    var p = l.part, top = '<h3>Turn ' + l.turn + ' cost you the most</h3>', o = p.tell ? top + '<h2 style="margin:0 0 4px">' + esc(p.tell.head) + '</h2><p class="mut sm">' + esc(M.TELL.weight(l.loss, G.s.fi)) + '</p>' + boxes(p.tell, p.ev) + '<details class="steps"><summary>Show every step</summary>' + both(p) + '</details>' : top + '<p class="mut sm">' + X.cost(l.loss, G.s.fi) + (p.ev ? ' ' + esc(p.ev) : '') + '</p><div class="pair">' + list('Best', p.best, 'best', 0, p.more) + list('You', p.you, '') + '</div><ul class="why">' + p.why.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>';
    return o + (l.often ? '<h3>What came up most</h3><p><b>' + esc(l.often.label) + '</b>, on ' + l.often.n + ' turns. ' + esc(l.often.tip) + '</p>' : '');
  }
  function overView() {
    var les = R.lesson(R.list.filter(function (r) { return r.game === G.gid; })), h = G.hist, low = h.slice().sort(function (a, b) { return a.s - b.s; })[0];
    return head('Game over') + '<div class="scroll text"><div class="rate">' + ring(average(h)) + '<div><h2>' + (G.s.over > 0 ? 'You won on turn ' + G.s.over + (M.when(G.s) < G.s.over ? ', round ' + M.when(G.s) : '') : 'You lost' + (G.s.fi ? ' in round ' + M.when(G.s) : '')) + '</h2><div class="mut sm">Average rating per turn.' + (!les && low && low.s < 97 ? ' Turn ' + low.t + ' cost you the most.' : '') + '</div></div></div>' + (les ? lessonOf(les) + '<h3>Every turn</h3>' : '') + '<table class="hist"><tr><th>Turn</th><th></th><th>Rating</th></tr>' +
      G.hands.map(function (x) { return '<tr><td>Opening hand</td><td class="mut">' + (x.kept ? 'Kept' : 'New hand') + '</td><td>' + x.s + '</td></tr>'; }).join('') + h.map(function (x) { return '<tr><td>' + x.t + '</td><td class="mut">' + X.word(x.s) + '</td><td>' + x.s + '</td></tr>'; }).join('') + '</table><p></p><div class="row">' + btn('home', 'Home') + btn('new', 'New game', 'go') + '</div></div>';
  }

  // ---- your habits
  function shortDay(t) { return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); }
  function bar(n, of) { return '<span class="meter"><u style="width:' + Math.max(2, Math.round(100 * n / Math.max(of, 0.001))) + '%"></u></span>'; }
  function gameTable(l) { var many = M.uniq(l.map(function (g) { return g.deck; })).length > 1; return '<table class="hist"><tr><th>Game</th><th>Result</th><th colspan="2">Average rating</th></tr>' + l.map(function (g) { return '<tr><td>' + shortDay(g.at) + (many && M.DECKS[g.deck] ? ', ' + M.DECKS[g.deck].sn : '') + (g.fi ? '' : g.tr ? ', trouble' : ', quiet') + '</td><td>' + (g.won ? 'Won, turn ' + g.won : g.lost ? 'Lost' : 'Not finished') + '</td><td class="grow">' + (g.avg === null ? '' : bar(g.avg, 100)) + '</td><td>' + (g.avg === null ? '–' : g.avg) + '</td></tr>'; }).join('') + '</table>'; }
  var habMode = null; // real games and quiet ones are scored differently, so they are never mixed
  function fresh() { return R.list.filter(function (r) { return !r.copied; }); }
  function habits() {
    var decks = M.uniq(R.list.map(function (r) { return r.deck || 'fynn'; })), now = decks.indexOf(habDeck) >= 0 ? habDeck : decks.indexOf(myDeck()) >= 0 ? myDeck() : decks[0], mineOnly = R.list.filter(function (r) { return (r.deck || 'fynn') === now; });
    var both = [0, 1].filter(function (z) { return mineOnly.some(function (y) { return (y.fi | 0) === z; }); }), mode = habMode !== null && both.indexOf(habMode) >= 0 ? habMode : both.length === 1 ? both[0] : set.q ? 0 : 1;
    var s = R.summary(mineOnly = mineOnly.filter(function (z) { return (z.fi | 0) === mode; })), top = s.costs.length ? s.costs[0].loss : 1, h = s.hands, f = fresh().length, o = head('Your habits') + '<div class="scroll text">' + (both.length > 1 ? '<div class="seg wide3">' + [[1, 'Real games'], [0, 'Quiet games']].map(function (z) { return '<button class="' + (mode === z[0] ? 'on' : '') + '" data-do="habmode" data-arg="' + z[0] + '">' + z[1] + '</button>'; }).join('') + '</div>' : '');
    if (decks.length > 1) o += '<div class="seg wide3">' + decks.map(function (d) { return '<button class="' + (d === now ? 'on' : '') + '" data-do="habdeck" data-arg="' + d + '">' + (M.DECKS[d] ? M.DECKS[d].sn : d) + '</button>'; }).join('') + '</div>';
    if (R.failed) o += '<p class="why2">This device isn\'t letting the app save. New results last only until you close it.</p>';
    if (!s.turns && !h.n) return o + '<p class="mut">Nothing rated yet. Play a game or rate ten hands first.</p></div>';
    if (s.turns) {
      o += '<div class="rate">' + ring(s.average) + '<div><h2>Your average turn</h2><div class="mut sm">' + many(s.turns, 'turn') + ' rated in ' + many(s.games.filter(function (g) { return g.turns.length; }).length, 'game') + '. ' + s.best + ' were the best play.' + (s.later === null ? '' : ' First half ' + s.earlier + ', second half ' + s.later + '.') + '</div></div></div>';
      if (s.costs.length) o += '<h3>What costs you the most</h3><ul class="costs">' + s.costs.slice(0, 6).map(function (c) { return '<li><div><b>' + esc(c.label) + '</b><span>' + many(c.n, 'time') + ', ' + (mode ? 'about ' + many(Math.max(1, Math.round(c.loss * 10)), 'game') + ' in 100' : (c.loss < 0.1 ? 'under 0.1' : c.loss.toFixed(1)) + ' turns lost') + '</span></div>' + bar(c.loss, top) + (c.last && c.last.why ? '<p class="mut sm">Last: ' + esc(c.last.why) + '</p>' : '') + '</li>'; }).join('') + '</ul>';
      else if (s.detailed) o += '<p>No mistakes yet. Keep going.</p>';
      if (s.cards.length) o += '<h3>Cards you overlook</h3><p>' + s.cards.slice(0, 6).map(function (c) { return esc(c.name) + (c.n > 1 ? ' (' + c.n + ')' : ''); }).join(', ') + '</p>';
    }
    if (h.n) o += '<h3>Opening hands</h3><p>' + h.right + ' of ' + h.n + ' right.' + (h.keptWeak ? ' You kept ' + many(h.keptWeak, 'weak hand') + '.' : '') + (h.sentGood ? ' You sent back ' + many(h.sentGood, 'good hand') + '.' : '') + '</p><table class="hist"><tr><th>Lands in hand</th><th>Hands</th><th>Right</th></tr>' + h.byLands.map(function (l) { return '<tr><td>' + l.lands + '</td><td>' + l.n + '</td><td>' + l.right + '</td></tr>'; }).join('') + '</table>';
    if (s.byTurn.length > 1) o += '<h3>By turn</h3><table class="hist"><tr><th>Turn</th><th>Times</th><th colspan="2">Average rating</th></tr>' + s.byTurn.map(function (t) { return '<tr><td>' + t.turn + '</td><td>' + t.n + '</td><td class="grow">' + bar(t.avg, 100) + '</td><td>' + t.avg + '</td></tr>'; }).join('') + '</table>';
    if (s.games.length) o += '<h3>Games</h3>' + gameTable(s.games.slice(-12).reverse());
    return o + '<p class="mut sm">Only your first try at each turn counts. ' + (R.sending.on ? 'Results from this device are also sent to Claude.' : 'Everything here stays on this device unless you copy it.') + '</p></div><div class="foot">' + btn('copyall', 'Copy everything') + btn('copynew', copied || (f ? 'Copy new results (' + f + ')' : 'No new results'), 'go', undefined, !f && !copied) + '</div>';
  }
  var copied = '', habDeck = '';
  function copy(l) {
    if (!l.length) return; var t = R.text(l), said = function (ok) { copied = ok ? 'Copied. Paste it to Claude' : 'Couldn\'t copy'; if (ok) { l.forEach(function (r) { r.copied = 1; }); R.update(l); } draw(); setTimeout(function () { copied = ''; if (view === 'habits') draw(); }, 4000); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { said(true); }, function () { said(old(t)); }); else said(old(t));
    function old(t) { var a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = 0; document.body.appendChild(a); a.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } a.remove(); return ok; }
  }

  // ---- sheets
  function show(html, foot) { return '<div class="shade" data-do="close"></div><div class="sheet" role="dialog"><div class="in">' + html + '</div><div class="ft">' + (foot || btn('close', 'Close')) + '</div></div>'; }
  function why(s, k, from) { // why can't this be played?
    return M.CANT.cast(s, k, from);
  }
  /* What can't be used on this card right now, and why. */
  function cants(l) { l = l.filter(function (x) { return x.n; }); return l.length ? '<ul class="cant">' + l.map(function (x) { return '<li><b>' + esc(cap(x.n)) + ':</b> ' + esc(x.why) + '</li>'; }).join('') + '</ul>' : ''; }
  function cap(t) { return t.replace(/^./, function (c) { return c.toUpperCase(); }); }
  function plainAb(s, a, d) { var h = a.t === 'hab' ? d.hab : d.ab[a.a]; return typeof h.n === 'function' ? h.n(s, M.byId(s, a.p), Object.assign({}, a, { x: 0 })) : h.n; }
  /* Under a button that proliferates: who gets what. */
  function pros(s, a, t) { var n = M.proBy(s, a); return under(t, n ? (/prolif/i.test(t) ? '' : 'Proliferate: ') + M.proSay(s, n) : ''); }
  function under(t, x) { return x ? '<span>' + t + '<small>' + esc(x) + '</small></span>' : t; }
  function cardSheet(k, from, perm) {
    var s = G.s, d = C[k], L = view === 'play' && !s.pend.length ? M.legal(s) : [], acts = [], bs = '';
    if (perm) acts = L.filter(function (a) { return a.t === 'ab' && a.p === perm.i; }); else if (from) acts = L.filter(function (a) { return a.k === k && (a.t === 'cast' ? a.f === from : a.t === 'land' ? (a.f || 'h') === from : from === 'h'); });
    var by = {}, order = []; acts.forEach(function (a) { var key = [a.t, a.a, a.mode, a.alt, a.pay, a.back, a.dh !== undefined, a.t === 'ab' && a.tg === undefined].join(); if (!by[key]) { by[key] = []; order.push(key); } by[key].push(a); });
    order.forEach(function (key) {
      var g = by[key], a = g[0], base = Object.assign({}, a); delete base.tg; delete base.o; delete base.x; delete base.dh; delete base.d;
      if (g.length === 1) bs += btn('act', under(pros(s, a, esc(a.t === 'land' ? 'Play it' + (a.pay ? ' and pay 2 life' : a.pay === 0 ? ' tapped' : '') : a.t === 'cast' ? M.label(s, a) : M.label(s, a).replace(d.n + ': ', '').replace(/^./, function (c) { return c.toUpperCase(); }))), a.back ? 'It comes back to your hand.' : ''), 'go', JSON.stringify(a));
      else { var t = a.x ? (a.t === 'cast' ? 'Cast it' : cap(plainAb(s, a, d))) + ': choose X' : a.dh !== undefined ? 'Cast it by discarding a card' + (a.back ? ' and sacrificing three Islands' : '') : a.t === 'cast' ? 'Cast it' + (a.alt && d.altn ? ' ' + d.altn[a.alt] : '') + (d.modes ? ': ' + d.modes[a.mode] : '') + ': choose what to aim at' : a.t === 'ab' ? cap(plainAb(s, a, d)) + ': choose on what' : M.label(s, base).replace(d.n + ': ', '').replace(/^./, function (c) { return c.toUpperCase(); }) + ': choose on what'; bs += btn('targets', pros(s, a, esc(t)), 'go', JSON.stringify(g)); }
    });
    if (perm && view === 'play' && !s.pend.length && s.ph !== 'cb' && !C[perm.k].signet) M.sources(s).filter(function (x) { return x.p.i === perm.i; }).forEach(function (x) { var cs = [0, 1, 2, 3, 4, 5].filter(function (q) { return (x.m & (1 << q)) && (q === 5 || (D().mask & (1 << q))); }); if (cs.length > 1) cs = cs.filter(function (q) { return q !== 5; }); if (!cs.length) cs = [5]; cs.forEach(function (q) { bs += btn('act', 'Tap for ' + (x.a > 1 ? x.a + ' ' : '') + ['white', 'blue', 'black', 'red', 'green', 'colorless'][q] + ' mana now', '', JSON.stringify({ t: 'tap', p: perm.i, c: q })); }); });
    if (from === 'h' && view === 'play' && !s.pend.length && canHold(s, k)) bs += btn('hold', held().indexOf(k) >= 0 ? 'Don\'t save it after all' : d.saves ? 'Keep mana for it on other turns' : 'Save for just before my next turn', '', k);
    var note = !acts.length && from && view === 'play' && !s.pend.length ? why(s, k, from) : ''; if (perm && M.isCreature(perm) && perm.sk && !(M.kws(s, perm) & 8)) note = 'New this turn, so it can\'t attack or tap yet.'; if (from === 'c' && s.tax) note += ' Costs ' + 2 * s.tax + ' more, because ' + D().sn + ' has left play before.';
    if (sheet && sheet.now) note = 'You saved this for now. Your next turn starts after this.'; else if (from === 'h' && view === 'play' && held().indexOf(k) >= 0 && s.ph !== 'ot') note = 'Saved. Tap End turn when you\'re done, and ' + (d.saves ? 'you can use it if someone goes after your creatures.' : 'it comes back up just before your next turn.');
    var w = sheet && sheet.row, many1 = w && w.l.length > 1, copies = w && w.l[w.i].n > 1 ? ' <span class="mut plain">×' + w.l[w.i].n + '</span>' : '';
    return show('<div class="big">' + card(k) + '<div class="t">' + (many1 ? '<p class="mut sm cnt">' + (w.i + 1) + ' of ' + w.l.length + '</p>' : '') + '<h2>' + esc(d.n) + copies + '</h2><p class="mut sm">' + esc(d.type.replace('—', '·')) + (d.ty & 1 ? '' : '<br>' + (from === 'c' ? esc(costText(d)).replace(/^\d+ mana/, function () { return cmdCost(s, 1); }) : esc(costText(d)))) + '</p><p>' + esc(d.tx || '') + '</p>' + (note ? '<p class="mut sm">' + esc(note) + '</p>' : '') + (view === 'play' && !s.pend.length && /^(m1|m2|ot|cb)$/.test(s.ph) ? cants(perm ? M.CANT.table(s, perm) : from ? M.CANT.hand(s, k, from) : []) : '') + '</div></div>', '<div class="stack">' + bs + (many1 ? '<div class="flip">' + arrow(-1, w.i === 0) + btn('close', 'Close') + arrow(1, w.i === w.l.length - 1) + '</div>' : btn('close', 'Close')) + '</div>');
  }
  function arrow(d, off) { return '<button class="btn" data-do="flip" data-arg="' + d + '" aria-label="' + (d < 0 ? 'Previous' : 'Next') + ' card"' + (off ? ' disabled' : '') + '>' + (d < 0 ? '‹' : '›') + '</button>'; }
  /* The cards beside the one you tapped: your hand, the opening hand, your table or an opponent's. Copies count once. */
  var OPENS = { card: 1, topc: 1, zone: 1, perm: 1, cmd: 1, see: 1, foecard: 1 }, side = 0;
  function rowOf(b) {
    var box = OPENS[b.dataset.do] && b.closest('.hand,.seven,.board,.foe'), by = {}, l = []; if (!box) return null; function id(x) { return x.dataset.do + ' ' + (x.dataset.arg || ''); }
    box.querySelectorAll('[data-do]').forEach(function (x) { if (!OPENS[x.dataset.do]) return; var e = by[id(x)]; if (e) e.n++; else l.push(by[id(x)] = { d: x.dataset.do, a: x.dataset.arg, n: 1 }); }); return { l: l, i: l.indexOf(by[id(b)]) };
  }
  function targetSheet(acts) {
    var s = G.s, xs = M.uniq(acts.map(function (a) { return a.x || 0; }));
    if (xs.length > 1) return show('<h2>How much is X?</h2><div class="stack">' + xs.map(function (n) { var l = acts.filter(function (a) { return (a.x || 0) === n; }), arg = l.length === 1 ? 'act" data-arg="' + esc(JSON.stringify(l[0])) : 'targets" data-arg="' + esc(JSON.stringify(l)); return '<button class="btn" data-do="' + arg + '">' + n + '</button>'; }).join('') + '</div>');
    var dh = M.uniq(acts.map(function (a) { return a.dh; })), cost = dh.length === 1 && dh[0] !== undefined ? '<p class="mut">You discard ' + esc(C[dh[0]].n) + ' to cast it.</p>' : '';
    if (dh.length > 1) return show('<h2>Which card do you discard?</h2><div class="pick">' + dh.map(function (h) { var l = acts.filter(function (a) { return a.dh === h; }); return '<button data-do="' + (l.length > 1 ? 'targets' : 'act') + '" data-arg="' + esc(JSON.stringify(l.length > 1 ? l.map(function (a) { return a; }) : l[0])) + '">' + card(h) + esc(C[h].sn) + '</button>'; }).join('') + '</div>');
    var key = function (a) { return a.tg === undefined ? '' : String(a.tg); }, first = M.uniq(acts.map(key)), fights = acts.some(function (a) { return a.foe !== undefined; }), whom = fights && first.length === 1; // a fight: first which of yours, then whom
    function tile(l) {
      var a = l[0], r = whom ? a.foe : a.tg, inG = a.t === 'cast' && C[a.k].inGrave && !whom, p = inG || r === undefined ? null : M.ref(s, r), said = inG ? C[r].n : p ? (p.w ? whose(s, r) : C[p.k].sn) + (p.tp ? ', tapped' : '') : r ? whose(s, r) : whom ? 'Don\'t fight' : cap(M.label(s, a).replace(/^[^:]*: /, ''));
      return '<button data-do="' + (l.length > 1 ? 'targets' : 'act') + '" data-arg="' + esc(JSON.stringify(l.length > 1 ? l : a)) + '">' + (inG ? pickCard(r) : p ? pickPerm(s, p) : '<span class="card"><span>' + esc(said) + '</span></span>') + '<span>' + esc(said) + '</span></button>';
    }
    return show('<h2>' + (whom ? 'Against whom?' : fights ? 'Which of your creatures?' : 'On what?') + '</h2>' + cost + '<div class="pick">' + (fights && !whom ? first.map(function (f) { return acts.filter(function (a) { return key(a) === f; }); }) : acts.map(function (a) { return [a]; })).map(tile).join('') + '</div>');
  }
  function pendSheet() {
    if (G.s.pend[0].k === 'block') return blockSheet();
    var s = G.s, e = s.pend[0], L = M.legal(s), cards = L.filter(function (a) { return a.k !== undefined && !a.act; }).length > 1, html = '<h2>' + esc(M.ask(s)) + '</h2>';
    function b(a) { return '<button class="btn' + (a.v === 'y' || a.act ? ' go' : '') + '" data-do="act" data-arg="' + esc(JSON.stringify(a)) + '">' + pros(s, a, esc(M.label(s, a))) + '</button>'; }
    var see = e.card !== undefined ? [e.card] : e.k === 'scry' ? [e.cards[0]] : e.k === 'predkeep' || e.k === 'topcard' ? [s.lib[s.lib.length - 1]] : e.k === 'first' || e.k === 'kef' ? [e.c] : e.k === 'respond' && s.fi && M.SPELLS[e.sp].c !== undefined ? [M.SPELLS[e.sp].c] : []; if (see.length) html += '<div class="see">' + see.map(card).join('') + '</div>';
    if (e.k === 'syl2') html += '<div class="pick" style="margin-bottom:12px">' + s.dr.map(function (k) { return '<span>' + card(k) + '</span>'; }).join('') + '</div>';
    if (e.k === 'respond') { html += '<p class="mut">You have ' + many(M.manaLeft(s), 'mana').replace('manas', 'mana') + ' left.' + (L.length === 1 ? ' You have nothing to answer with.' : '') + '</p>'; }
    if (cards) { L.sort(function (a, b2) { return a.k === undefined ? -1 : b2.k === undefined ? 1 : byCost(a.k, b2.k); }); html += '<div class="stack" style="margin-bottom:10px">' + L.filter(function (a) { return a.k === undefined; }).map(b).join('') + '</div><div class="pick">' + L.filter(function (a) { return a.k !== undefined; }).map(function (a) { return '<button data-do="act" data-arg="' + esc(JSON.stringify(a)) + '">' + pickCard(a.k) + '<span>' + esc(M.label(s, a)) + '</span></button>'; }).join('') + '</div>'; }
    else html += '<div class="stack">' + L.slice().sort(function (a, b2) { return (a.v === 'pass' ? 1 : 0) - (b2.v === 'pass' ? 1 : 0); }).map(b).join('') + '</div>';
    var help = guideHelp(s); return show(html, (help ? '<div style="margin-bottom:10px">' + btn('guide', help.ask, '', s.deck + ',now') + '</div>' : '') + '<div class="row">' + btn('hint', 'Hint') + (G.undo.length ? btn('undo', 'Undo') : '') + btn('peek', 'Look at the table') + '</div>');
  }
  function attackSheet() {
    var s = G.s, a = sheet.as, al = [0, 1, 2].filter(function (i) { return !s.opp[i].out; }), must = M.mustAttack(s).map(function (p) { return p.i; }), add = [0, 0, 0], n = 0, P = M.PLAY[s.deck];
    sheet.can.forEach(function (id) { if (a[id] >= 0) { add[a[id]] += P.hitFor(s, M.byId(s, id)); n++; } });
    var due = M.atkCost(s, sheet.can.filter(function (id) { return a[id] >= 0; }).map(function (id) { return [id, a[id]]; })), poor = due > 0 && !M.canPay(s, M.cost('{' + due + '}')), tax = s.fi ? al.filter(function (i) { return M.F.tax(s, i); }) : [];
    return show('<h2>Who attacks whom?</h2><p class="mut sm">' + (s.fi ? 'They choose blocks next. A creature that attacks can\'t block for you until your next turn.' : 'Nobody blocks. Attacking taps a creature, so it can\'t make mana afterwards.') + '</p>' + (s.fi ? '<div class="opps can">' + al.map(function (i) { return '<div class="opp"><span class="n"><span>' + M.OPP[i] + '</span></span><span class="mis">' + (minis(s, i, function (p) { return M.isCreature(p) && !p.tp && !(M.kws(s, p) & 262144); }, big() ? 3 : 6, 1) || '<small>Nobody</small>') + '</span><small>can block</small></div>'; }).join('') + '</div>' : '') + tax.map(function (i) { return '<p class="sm" style="margin:0 0 8px">Attacking ' + M.OPP[i] + ' costs ' + M.F.tax(s, i) + ' mana for each creature.</p>'; }).join('') + '<div class="row" style="margin-bottom:8px">' + al.map(function (i) { return btn('all', 'All at ' + M.OPP[i], '', i); }).join('') + '</div>' +
      sheet.can.map(function (id) { var p = M.byId(s, id); return '<div class="atk"><span class="zc"' + zoomable(p) + '>' + card(p.k) + '</span><div class="nm">' + esc(C[p.k].sn) + '<small>' + M.power(s, p) + '/' + M.tough(s, p) + (D().goal === 'poison' ? ', ' + (P.hitFor(s, p) || 'no') + ' poison' : (M.kws(s, p) & 2048) ? ', hits twice' : '') + '</small></div><div class="seg">' + (must.indexOf(id) < 0 ? '<button class="stay' + (a[id] < 0 ? ' on' : '') + '" data-do="aim" data-arg="' + id + ',-1">Stay</button>' : '') + al.map(function (i) { return '<button class="' + (a[id] === i ? 'on' : '') + '" data-do="aim" data-arg="' + id + ',' + i + '">' + M.OPP[i] + '</button>'; }).join('') + '</div></div>'; }).join('') +
      '<p class="sm" style="margin:12px 0 0">' + al.map(function (i) { return M.OPP[i] + ' ' + (D().goal === 'poison' ? s.opp[i].p + (add[i] ? ' → ' + (s.opp[i].p + add[i]) : '') : s.opp[i].l + (add[i] ? ' → ' + Math.max(0, s.opp[i].l - add[i]) : '')); }).join(' &nbsp; ') + (D().goal === 'poison' ? ' poison' : ' life') + '</p>', '<div class="row">' + btn('close', 'Back') + btn('doatk', poor ? 'You need ' + due + ' mana' : 'Attack with ' + n + (due ? ' for ' + due + ' mana' : ''), 'go', undefined, !n || poor) + '</div>');
  }
  function sendSheet() { return show('<h2>Send results to Claude</h2><p>Paste the address Claude gave you. On an iPhone or iPad, do this in the app on your Home Screen: Safari keeps its own settings, so it wouldn\'t count here.</p><input id="addr" type="url" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="commander-results…" value="' + esc(sheet.was || '') + '" aria-label="Address">' + (sheet.bad ? '<p class="why2" style="margin-top:10px">That isn\'t the address. It starts with commander-results and ends with workers.dev.</p>' : '') + '<p class="mut sm" style="margin-top:10px">It sends every rated hand and turn, including the ones already saved here: the cards on the table, your plays, the scores and a random device number. No name.</p>', '<div class="row">' + btn('close', 'Cancel') + btn('sendsave', 'Turn on', 'go') + '</div>'); }
  function moreSheet() {
    var s = G.s; function names(a) { return a.length ? M.group(a.map(function (k) { return C[k].n; })) : 'Nothing'; }
    return show('<h2>This game</h2><p class="sm"><b>Graveyard</b><br><span class="mut">' + esc(names(s.grave)) + '</span></p>' + (s.exile.length ? '<p class="sm"><b>Exiled</b><br><span class="mut">' + esc(names(s.exile)) + '</span></p>' : '') + '<p class="sm"><b>Library</b><br><span class="mut">' + many(s.lib.length, 'card') + (s.kt ? '. Top card: ' + esc(C[s.lib[s.lib.length - 1]].n) : '') + '</span></p><h3>What happened</h3><div class="log">' + G.log.slice(-60).map(function (t) { return t[0] === '—' ? '<b>' + esc(t.replace(/—/g, '').trim()) + '</b>' : esc(t) + '<br>'; }).join('') + '</div>',
      '<div class="stack">' + btn('guide', 'Deck guide', '', s.deck + ',-1') + btn('restart', sure ? 'Tap again to give up this game' : 'New game', sure ? 'no' : '') + btn('close', 'Close') + '</div>');
  }

  // ---- drawing the screen
  /* From the Home Screen an iPhone sometimes says the screen is shorter than it is, by the height of the clock bar, and leaves that strip empty at the bottom.
     A page that only scrolls is made that much taller, with the same room under its last line. Pages with buttons at the bottom end above the strip. */
  function bottom_() {
    var gap = navigator.standalone === true && innerHeight > innerWidth ? screen.height - innerHeight : 0, r = document.documentElement.style, a = $('app'); r.setProperty('--sb', gap > 20 ? '6px' : 'env(safe-area-inset-bottom)'); r.setProperty('--gap', gap > 20 && gap < 120 ? gap + 'px' : '0px'); a.className = a.querySelector('.scroll') && !a.querySelector('.foot,.play') ? 'full' : ''; if (scrollY) scrollTo(0, 0);
  }
  function draw() {
    var keepS = document.querySelector('.hand'), x = keepS ? keepS.scrollTop : 0, b = document.querySelector('.board'), y = b ? b.scrollTop : 0, h;
    h = view === 'home' ? home() : view === 'settings' ? settingsView() : view === 'habits' ? habits() : view === 'hand' ? handView() : view === 'bottom' ? bottomView() : view === 'review' ? review() : view === 'over' ? overView() : playView();
    document.body.className = big() ? 'xl' : ''; shape = big() + '' + wide(); $('app').innerHTML = h; bottom_(); fit(); if ((keepS = document.querySelector('.hand'))) keepS.scrollTop = x; if ((b = document.querySelector('.board'))) b.scrollTop = y;
    var o = '', inner = document.querySelector('.sheet .in'), sy = inner ? inner.scrollTop : 0, was = $('over').dataset.k || '', kind = '';
    if (zoom) { o = zoomSheet(); kind = 'zoom'; }
    else if (view === 'play' && G.s.pend.length && !(sheet && (sheet.t === 'peek' || sheet.t === 'hint' || sheet.t === 'card' || sheet.t === 'foe' || sheet.t === 'guide'))) { o = pendSheet(); kind = 'p' + G.s.pend[0].k + (sheet ? sheet.t : ''); }
    else if (view === 'play' && G.s.fi && G.s.ph === 'cb' && !sheet) { o = clashSheet(); kind = 'cb'; }
    else if (sheet && sheet.t !== 'peek') { kind = sheet.t + (sheet.a === undefined ? '' : sheet.a); o = sheet.t === 'guide' ? guideSheet() : sheet.t === 'foe' ? foeSheet(sheet.i) : sheet.t === 'hint' ? hintSheet() : sheet.t === 'lesson' ? show('<h2>' + esc(sheet.l.n) + '</h2><p class="mut">The combo you\'re closest to.</p>' + lesson(sheet.l)) : sheet.t === 'card' ? cardSheet(sheet.k, sheet.from, sheet.perm ? M.byId(G.s, sheet.perm) : null) : sheet.t === 'targets' ? targetSheet(sheet.acts) : sheet.t === 'attack' ? attackSheet() : sheet.t === 'send' ? sendSheet() : moreSheet(); }
    else if (sheet && view === 'play') o = '<div style="position:fixed;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom) + 12px);z-index:12;max-width:528px;margin:0 auto">' + btn('close', 'Back to the choice', 'go') + '</div>';
    $('over').className = was === kind || (/^(guide|zoom)/.test(was) && kind.indexOf('guide') === 0) ? 'still' : ''; $('over').innerHTML = o; $('over').dataset.k = kind; document.documentElement.style.background = (o && !big()) || view === 'play' ? 'var(--pan)' : 'var(--bg)'; if (o && was === kind && (inner = document.querySelector('.sheet .in'))) inner.scrollTop = side ? 0 : sy; if (was === 'zoom' && !zoom && (inner = document.querySelector('.sheet .in'))) inner.scrollTop = zoomAt;
    if (side && (inner = document.querySelector('.sheet .big'))) inner.classList.add(side > 0 ? 'fromr' : 'froml'); side = 0;
  }

  var DO = {
    home: function () { view = 'home'; sheet = null; tab = null; }, resume: function () { view = G.back || 'play'; tab = null; if (G.s.ph === 'mull') view = 'hand'; else if (!G.s.turn) view = 'bottom'; else { view = roundOver() ? 'review' : 'play'; if (roundOver()) { G.fin = 1; logTurn(); } revive(); } },
    deck: function (a) { set.deck = a; store('cp-set', set); }, sendsw: function () { if (set.send && set.addr) set.send = 0; else if (set.addr) set.send = 1; else { sheet = { t: 'send' }; return; } store('cp-set', set); sendSet(); R.send(); },
    sendsave: function () { var u = R.address(($('addr') || {}).value); if (!u) { sheet = { t: 'send', bad: 1, was: ($('addr') || {}).value }; return; } set.addr = u; set.send = 1; store('cp-set', set); sendSet(); sheet = null; R.send(); },
    screen: function (x) { set.scr = x; sevenW = 0; store('cp-set', set); }, quiet: function (a) { set.q = +a; store('cp-set', set); }, trouble: function () { set.tr = set.tr ? 0 : 1; store('cp-set', set); }, casual: function () { set.cas = set.cas === 0 ? 1 : 0; store('cp-set', set); }, 'new': function () { if (view === 'home' && going() && G.s.turn && !sure) { sure = 1; return; } sure = 0; newGame(); },
    hint: function () { G.hint = Math.max(G.hint | 0, 1); sheet = { t: 'hint' }; save(); if (!comboHint()) getHint(sheet); }, hinthow: function () { sheet.how = Z.lesson(G.s); }, building: function () { sheet = { t: 'lesson', l: Z.lesson(G.s) }; }, claim: function () { record(); rec(G.s, { t: 'claim' }); over(); },
    hintplay: function () { G.hint = 2; save(); var sh = sheet; if (sh.got && sh.got.steps) { sh.play = sh.got; return; } sh.play = { wait: 1 }; if (!comboHint()) { if (sh.got) getHint(sh); return; } ask({ cmd: 'hint', id: ++nid, start: plain(G.s) }, function (r) { sh.play = r || { wait: 0 }; if (sheet === sh) draw(); }); },
    habdeck: function (a) { habDeck = a; }, habmode: function (a) { habMode = +a; }, habits: function () { view = 'habits'; copied = ''; }, settings: function () { view = 'settings'; }, copynew: function () { copy(fresh()); }, copyall: function () { copy(R.list); },
    keep: function () { handPick(true); }, mull: function () { handPick(false); }, handon: handOn, bottom: function (a) { bottom(M.legal(G.s)[+a]); },

    flip: function (a) { var w = sheet && sheet.row, i = w ? w.i + +a : -1; if (!w || !w.l[i]) return; DO[w.l[i].d](w.l[i].a); sheet.row = { l: w.l, i: i }; side = +a; },
    see: function (a) { sheet = { t: 'card', k: +a }; }, card: function (a) { sheet = { t: 'card', k: +a, from: 'h' }; }, cmd: function () { sheet = { t: 'card', k: M.DECKS[G.s.deck].cmd, from: 'c' }; }, topc: function () { sheet = { t: 'card', k: G.s.lib[G.s.lib.length - 1], from: 't' }; },
    zone: function (a) { a = a.split(','); sheet = { t: 'card', k: +a[0], from: a[1] }; }, perm: function (a) { var p = M.byId(G.s, +a); sheet = { t: 'card', k: p.k, perm: p.i }; }, targets: function (a) { sheet = { t: 'targets', acts: JSON.parse(a) }; },
    hold: function (a) { var k = +a, h = held(); G.hold = h.indexOf(k) >= 0 ? h.filter(function (c) { return c !== k; }) : h.concat([k]); sheet = null; save(); },
    foe: function (a) { sheet = { t: 'foe', i: +a }; }, foecard: function (a) { a = a.split(','); sheet = { t: 'card', k: +a[0], foe: +a[1] }; }, pickb: function (a) { sheet = { t: 'pickb', a: +a }; }, tricks: function () { sheet = { t: 'tricks' }; },
    setb: function (a) { a = a.split(',').map(Number); var b = chosen(), l = b[a[0]] || [], on = l.indexOf(a[1]) >= 0; for (var i in b) b[i] = b[i].filter(function (x) { return x !== a[1]; }); if (!on) b[a[0]] = (b[a[0]] || []).concat([a[1]]); G.bl = b; if (!on && !short(G.s, M.ref(G.s, 'x' + a[0]), b[a[0]])) sheet = null; save(); },
    doblock: function () { var b = chosen(), l = [], s = G.s; for (var i in b) { var q = M.ref(s, 'x' + i); if (!short(s, q, b[i])) b[i].forEach(function (x) { l.push([x, +i]); }); } l.sort(function (x, y) { return x[0] - y[0]; }); G.bl = null; go({ t: 'ch', bl: l }); },
    act: function (a) { go(JSON.parse(a)); }, end: function () { go({ t: 'end' }); }, undo: undo, zoom: function (a) { var e = document.querySelector('.sheet .in'); zoomAt = e ? e.scrollTop : 0; zoom = a; }, close: function () { if (zoom) return; sheet = sheet && sheet.t === 'card' && sheet.foe !== undefined ? { t: 'foe', i: sheet.foe } : view === 'play' && G.s.pend.length && sheet && (sheet.t === 'card' || sheet.t === 'foe') ? { t: 'peek' } : null; sure = 0; }, peek: function () { sheet = { t: 'peek' }; }, more: function () { sheet = { t: 'more' }; }, guide: function (a) { sheet = { t: 'guide', a: a }; },
    attack: function () { var c = M.legal(G.s).filter(function (a) { return a.t === 'atk'; })[0].can, must = M.mustAttack(G.s).map(function (p) { return p.i; }), al = [0, 1, 2].filter(function (i) { return !G.s.opp[i].out; }), as = {}; c.forEach(function (id) { as[id] = al.length === 1 && !(G.s.fi && M.F.tax(G.s, al[0])) ? al[0] : must.indexOf(id) >= 0 ? al.filter(function (i) { return !G.s.fi || !M.F.tax(G.s, i); })[0] : -1; }); sheet = { t: 'attack', can: c, as: as }; },
    aim: function (a) { a = a.split(','); sheet.as[+a[0]] = +a[1]; }, all: function (a) { sheet.can.forEach(function (id) { sheet.as[id] = +a; }); }, doatk: function () { var as = sheet.can.filter(function (id) { return sheet.as[id] >= 0; }).map(function (id) { return [id, sheet.as[id]]; }); go({ t: 'atk', as: as }); },
    redo: function () { steps = false; redo(); }, nextturn: function () { steps = false; nextTurn(); }, restart: function () { if (!sure) { sure = 1; return; } sure = 0; newGame(); }
  };
  function roundOver() { return G.segs.length && G.segs.every(function (g) { return g.shut; }); }
  /* After the app was closed: ask again for ratings that never came back. */
  function revive() { G.segs.forEach(function (g) { if (g.res || jobs[g.id]) return; g.id = ++nid; if (g.shut) shut(g); else ask({ cmd: 'look', id: g.id, start: g.start }); }); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-do]'); if (!b || b.disabled) return; var f = DO[b.dataset.do]; if (!f) return; if (!/^(restart|new)$/.test(b.dataset.do)) sure = 0;
    var w = rowOf(b); f(b.dataset.arg); if (b.dataset.do !== 'zoom') zoom = ''; if (w && sheet && sheet.t === 'card') sheet.row = w; draw();
  });
  document.addEventListener('toggle', function (e) { if (e.target.classList && e.target.classList.contains('steps')) steps = e.target.open; }, true); // stays open when a card is opened and closed
  // Swipe through the cards; the card follows the finger, and a swipe never counts as a tap. Fingers go through touch events:
  // with the CSS way (touch-action) Chrome loses a quick tap right after a swipe.
  (function () {
    var p = null, o = $('over'), swiped = 0; function row() { return sheet && sheet.t === 'card' && sheet.row && sheet.row.l.length > 1 ? sheet.row : null; } function big1() { return o.querySelector('.sheet .big'); } function back() { var g = big1(); if (g) { g.style.transition = 'transform .15s'; g.style.transform = ''; } }
    function start(x, y, at, el) { p = row() && el.closest('.sheet') ? { x: x, y: y, at: at, on: 0 } : null; }
    function move(x, y) { // true: this is a swipe, so the page must not scroll
      if (!p) return false; var w = row(), dx = x - p.x, dy = y - p.y, g = big1(); if (!w || !g) { p = null; return false; }
      if (!p.on) { if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { p = null; return false; } if (Math.abs(dx) < 8) return false; p.on = 1; } g.style.transition = 'none'; g.style.transform = 'translateX(' + Math.round(dx * (w.l[w.i + (dx < 0 ? 1 : -1)] ? 0.9 : 0.2)) + 'px)'; return true;
    }
    function end(x, at) {
      var q = p, w = row(), dx = q ? x - q.x : 0, d = dx < 0 ? 1 : -1; p = null; if (!q || !q.on) return false; swiped = 1; setTimeout(function () { swiped = 0; }, 30);
      if (w && w.l[w.i + d] && (Math.abs(dx) > 60 || (Math.abs(dx) > 25 && at - q.at < 250))) { DO.flip(d); draw(); } else back(); return true;
    }
    function stop() { if (p && p.on) back(); p = null; }
    o.addEventListener('touchstart', function (e) { if (e.touches.length > 1) return stop(); start(e.touches[0].clientX, e.touches[0].clientY, e.timeStamp, e.target); }, { passive: true });
    o.addEventListener('touchmove', function (e) { if (move(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault(); }, { passive: false });
    o.addEventListener('touchend', function (e) { if (end(e.changedTouches[0].clientX, e.timeStamp) && e.cancelable) e.preventDefault(); }, { passive: false }); o.addEventListener('touchcancel', stop);
    o.addEventListener('mousedown', function (e) { if (!e.button) start(e.clientX, e.clientY, e.timeStamp, e.target); }); addEventListener('mousemove', function (e) { if (p) move(e.clientX, e.clientY); }); addEventListener('mouseup', function (e) { end(e.clientX, e.timeStamp); });
    document.addEventListener('click', function (e) { if (swiped) { e.stopPropagation(); e.preventDefault(); } }, true);
    addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute && e.target.getAttribute('role') === 'button') { e.preventDefault(); e.target.click(); return; } if (row() && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { DO.flip(e.key === 'ArrowLeft' ? -1 : 1); draw(); } });
  })();
  var sized; addEventListener('resize', function () { clearTimeout(sized); sized = setTimeout(function () { sevenW = 0; bottom_(); if (shape !== big() + '' + wide()) draw(); else fit(); }, 80); });
  if (G && (G.v !== 1 || !G.s || !M.DECKS[G.s.deck])) G = null;
  if (G) try { // a game saved by an older version: fill in what it didn't know about
    G.s = M.clone(G.s); if (G.start) G.start = M.clone(G.start); (G.undo || []).forEach(function (u) { u.s = M.clone(u.s); }); (G.segs || []).forEach(function (g) { g.start = M.clone(g.start); g.states = g.states.map(M.clone); });
  } catch (e) { G = null; }
  draw();
  if (G && G.s && G.s.fi) G.hist.forEach(function (h) { h.s = X.score(h.l, 1); }); // a game begun before the gentler scale
  R.open().then(function () { moveOld(); R.send(); if (view === 'home' || view === 'settings') draw(); }); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').then(function () { return caches.open('commander-pics'); }).then(function (c) { // keep every picture on the phone, one at a time
    var l = Object.keys(M.PICS), i = 0, miss = 0;
    (function next() { if (i >= l.length || miss > 3) return; var u = PIC + M.PICS[l[i++]]; c.match(u).then(function (hit) { return hit || fetch(u, { mode: 'cors', credentials: 'omit' }).then(function (r) { if (r.ok) return c.put(u, r); }); }).catch(function () { miss++; }).then(next); })();
  }).catch(function () { });
  window.CP = { help: guideHelp, state: function () { return { G: G, view: view, sheet: sheet, jobs: Object.keys(jobs).length }; } };
})();
