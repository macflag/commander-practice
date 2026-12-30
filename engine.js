// The rules. No screen code here: the page, the move-picker and the tests all use this file.
// State is plain data so it can be copied, saved and sent to the worker.
'use strict';
var MTG = (typeof globalThis !== 'undefined' ? globalThis : self).MTG = (typeof globalThis !== 'undefined' ? globalThis : self).MTG || {};
(function (M) {
  // ---- constants
  var KW = M.KW = { DT: 1, INF: 2, TR: 4, HA: 8, VI: 16, IND: 32, HEX: 64, FLY: 128, REACH: 256, DEF: 512, FLASH: 1024 };
  var TY = M.TY = { LAND: 1, CREA: 2, ART: 4, ENCH: 8, INST: 16, SORC: 32 };
  var COL = 'WUBRGC';
  M.CARDS = []; M.K = {}; M.DECKS = {};
  M.OPP = ['Ann', 'Bob', 'Cal'];

  // ---- card list
  M.cost = function (str) {
    var c = { g: 0, pips: [0, 0, 0, 0, 0, 0], tot: 0, x: 0, str: str || '' };
    (str || '').replace(/\{(\w+)\}/g, function (_, v) {
      if (v === 'X') c.x = 1;
      else if (/^\d+$/.test(v)) { c.g += +v; c.tot += +v; }
      else { c.pips[COL.indexOf(v)]++; c.tot++; }
    });
    return c;
  };
  var TYPE = { Land: 1, Creature: 2, Artifact: 4, Enchantment: 8, Instant: 16, Sorcery: 32 };
  /* add('Name', '{G}', 'Creature — Snake', '1/1', {extras}) */
  M.add = function (n, cost, type, pt, x) {
    if (M.K[n] !== undefined) return M.CARDS[M.K[n]];
    var d = Object.assign({}, x || {});
    d.n = n; d.sn = d.sn || (type.indexOf('Legendary') >= 0 ? n.split(',')[0] : n); d.k = M.CARDS.length; d.type = type; d.c = M.cost(cost); d.ty = 0;
    Object.keys(TYPE).forEach(function (t) { if (type.indexOf(t) >= 0) d.ty |= TYPE[t]; });
    d.leg = type.indexOf('Legendary') >= 0; d.basic = type.indexOf('Basic') >= 0; d.sub = type.split('—')[1] || '';
    d.kw = d.kw || 0; d.tox = d.tox || 0;
    if (pt) { d.p = +pt.split('/')[0]; d.t = +pt.split('/')[1]; }
    if (d.mana) { var m = 0; d.mana[0].split('').forEach(function (ch) { m |= 1 << COL.indexOf(ch); }); d.mm = m; d.ma = d.mana[1] || 1; }
    (d.ab || []).forEach(function (a) { a.c = M.cost(a.m); });
    if (d.hab) d.hab.c = M.cost(d.hab.m);
    M.CARDS.push(d); M.K[n] = d.k;
    return d;
  };
  var C = M.CARDS;

  // ---- random numbers (kept in the state, so a game can be replayed)
  function rnd(s) {
    var t = s.rs = (s.rs + 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  M.rnd = rnd;
  function shuf(s, a, from, to) { for (var i = to - 1; i > from; i--) { var j = from + Math.floor(rnd(s) * (i - from + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } }
  function shuffle(s) { shuf(s, s.lib, 0, s.lib.length); s.kt = 0; s.kb = 0; }
  M.shuffle = shuffle;
  /* The library's top is the end of the array. kt cards on top and kb on the bottom are known to the player.
     Everything between is unknown, so a trial sorts it and shuffles it again: the real order can't leak in. */
  M.reshuffleUnseen = function (s, seed) {
    s.rs = seed | 0;
    var a = s.kb, b = s.lib.length - s.kt;
    if (b - a > 1) { var u = s.lib.slice(a, b).sort(function (x, y) { return x - y; }); for (var i = 0; i < u.length; i++) s.lib[a + i] = u[i]; shuf(s, s.lib, a, b); }
  };

  // ---- a game
  M.newGame = function (deckId, seed, opt) {
    var D = M.DECKS[deckId], s = {
      deck: deckId, rs: seed | 0, turn: 0, ph: 'mull', life: 40, hand: [], lib: D.list.slice(), kt: 0, kb: 0, grave: [], exile: [],
      cz: 1, tax: 0, bf: [], opp: [], pool: [0, 0, 0, 0, 0, 0], ld: 0, nid: 1, pend: [], atk: null, went: 0, rev: 0, dr: [], saw: 0, mul: 0,
      tr: opt && opt.trouble ? 1 : 0, sp: 0, over: 0, log: null
    };
    for (var i = 0; i < 3; i++) s.opp.push({ l: 40, p: 0, cd: 0, out: 0, cr: [], ar: 0 });
    shuffle(s); deal(s);
    return s;
  };
  function deal(s) { s.lib = s.lib.concat(s.hand); s.hand = []; shuffle(s); for (var i = 0; i < 7; i++) s.hand.push(s.lib.pop()); }
  M.clone = function (s) {
    var bf = new Array(s.bf.length), i, p;
    for (i = 0; i < bf.length; i++) { p = s.bf[i]; bf[i] = { i: p.i, k: p.k, tp: p.tp, sk: p.sk, c: p.c, m: p.m, at: p.at, pw: p.pw, tg: p.tg, kw: p.kw, an: p.an, dm: p.dm }; }
    var opp = [];
    for (i = 0; i < s.opp.length; i++) { p = s.opp[i]; opp.push({ l: p.l, p: p.p, cd: p.cd, out: p.out, cr: p.cr.slice(), ar: p.ar }); }
    return {
      deck: s.deck, rs: s.rs, turn: s.turn, ph: s.ph, life: s.life, hand: s.hand.slice(), lib: s.lib.slice(), kt: s.kt, kb: s.kb,
      grave: s.grave.slice(), exile: s.exile.slice(), cz: s.cz, tax: s.tax, bf: bf, opp: opp, pool: s.pool.slice(), ld: s.ld, nid: s.nid,
      pend: s.pend.length ? JSON.parse(JSON.stringify(s.pend)) : [], atk: s.atk ? s.atk.map(function (a) { return a.slice(); }) : null,
      went: s.went, rev: s.rev, dr: s.dr.slice(), saw: s.saw, mul: s.mul, tr: s.tr, sp: s.sp | 0, over: s.over, log: null
    };
  };
  function say(s, t) { if (s.log) s.log.push(t); }
  M.say = say;

  // ---- looking things up
  function byId(s, id) { for (var i = 0; i < s.bf.length; i++) if (s.bf[i].i === id) return s.bf[i]; return null; }
  function on(s, k) { for (var i = 0; i < s.bf.length; i++) if (s.bf[i].k === k) return s.bf[i]; return null; }
  function isC(p) { return (C[p.k].ty & 2) || p.an ? true : false; }
  function alive(s) { return s.opp.filter(function (o) { return !o.out; }).length; }
  M.byId = byId; M.on = on; M.isCreature = isC; M.alive = alive;
  function kws(s, p) {
    var d = C[p.k], k = d.kw | p.kw; if (p.an) k |= d.ank || 0;
    for (var i = 0; i < s.bf.length; i++) if (s.bf[i].at === p.i) k |= C[s.bf[i].k].gkw || 0;
    return k;
  }
  function power(s, p) {
    var d = C[p.k], v = (p.an ? p.an : d.p || 0) + p.c - p.m + p.pw; if (d.plus) v += d.plus(s);
    for (var i = 0; i < s.bf.length; i++) if (s.bf[i].at === p.i) v += C[s.bf[i].k].gp || 0;
    return v;
  }
  function tough(s, p) {
    var d = C[p.k], v = (p.an ? p.an : d.t || 0) + p.c - p.m + p.tg; if (d.plus) v += d.plus(s);
    for (var i = 0; i < s.bf.length; i++) if (s.bf[i].at === p.i) v += C[s.bf[i].k].gt || 0;
    return v;
  }
  M.kws = kws; M.power = power; M.tough = tough;
  /* Deathtouch as it stands when p is attacking. */
  M.atkDT = function (s, p) {
    var k = kws(s, p); if (k & 1) return true;
    for (var i = 0; i < s.bf.length; i++) { var d = C[s.bf[i].k]; if (d.atkDT) return true; if (d.tapDT && s.bf[i].i !== p.i && !(k & 16)) return true; }
    return false;
  };
  function ready(s, p) { return !p.sk || (kws(s, p) & 8); }
  function canAttack(s, p) { return isC(p) && !p.tp && ready(s, p) && !(kws(s, p) & 512); }
  M.canAttack = canAttack; M.ready = ready;
  function hexed(s, p) {
    if (kws(s, p) & 64) return true;
    if (isC(p) && !p.tp) for (var i = 0; i < s.bf.length; i++) if (C[s.bf[i].k].untHex && s.bf[i].i !== p.i) return true;
    return false;
  }
  M.hexed = hexed;
  function myCreatures(s) { return s.bf.filter(isC); }
  M.myCreatures = myCreatures;
  M.graveTypes = function (s) { var t = 0, n = 0; s.grave.forEach(function (k) { t |= C[k].ty; }); for (; t; t &= t - 1) n++; return n; };

  // ---- mana
  /* Everything that could be tapped for mana now, least useful first. ex = a card to leave alone (it is paying with its own tap). */
  function sources(s, ex) {
    var out = [], all = false, i, p, d;
    for (i = 0; i < s.bf.length; i++) if (C[s.bf[i].k].cmana) all = true;
    for (i = 0; i < s.bf.length; i++) {
      p = s.bf[i]; if (p.tp || p.i === ex) continue; d = C[p.k];
      var cr = isC(p); if (!d.mm && !(all && cr)) continue; if (cr && !ready(s, p)) continue;
      var keep = d.keep || 0; if (cr) keep = (s.ph === 'm1' && !s.went && canAttack(s, p)) ? 8 : 2.5;
      out.push({ p: p, m: all && cr ? 63 : d.mm, a: d.mm ? d.ma : 1, k: keep });
    }
    return out.sort(function (a, b) { return a.k - b.k; });
  }
  M.sources = sources;
  function plan(s, c, ex, xv) {
    // returns the list of sources to tap, or null
    var gen = c.g + (xv || 0), pool = s.pool.slice(), pips = [], i, j;
    for (i = 0; i < 6; i++) for (j = 0; j < c.pips[i]; j++) { if (pool[i] > 0) pool[i]--; else pips.push(i); }
    for (i = 5; i >= 0 && gen > 0; i--) { var u = Math.min(gen, pool[i]); pool[i] -= u; gen -= u; }
    if (!pips.length && gen <= 0) return { tap: [], pool: pool };
    var src = sources(s, ex), used = [], total = 0;
    for (i = 0; i < src.length; i++) total += src[i].a;
    if (total < pips.length + gen) return null;
    // coloured part: try the least useful source first, step back if that leaves another colour short
    var pick = [];
    (function go(n) {
      if (n === pips.length) return true;
      for (var q = 0; q < src.length; q++) if (!used[q] && (src[q].m & (1 << pips[n]))) { used[q] = 1; pick.push(q); if (go(n + 1)) return true; used[q] = 0; pick.pop(); }
      return false;
    })(0);
    if (pick.length < pips.length) return null;
    var tap = pick.map(function (q) { if (src[q].a > 1) pool[5] += 0; return src[q].p; });
    for (i = 0; i < src.length && gen > 0; i++) if (!used[i]) {
      if (src[i].a > gen) { // would waste mana: only if nothing single is left
        for (j = i + 1; j < src.length; j++) if (!used[j] && src[j].a <= gen && src[j].k <= 2.5) break;
        if (j < src.length && gen === 1) continue;
      }
      used[i] = 1; tap.push(src[i].p); if (src[i].a > gen) { pool[5] += src[i].a - gen; gen = 0; } else gen -= src[i].a;
    }
    if (gen > 0) for (i = 0; i < src.length && gen > 0; i++) if (!used[i]) { used[i] = 1; tap.push(src[i].p); if (src[i].a > gen) { pool[5] += src[i].a - gen; gen = 0; } else gen -= src[i].a; }
    return gen > 0 ? null : { tap: tap, pool: pool };
  }
  function canPay(s, c, ex, xv) { return plan(s, c, ex, xv) !== null; }
  function pay(s, c, ex, xv) {
    var pl = plan(s, c, ex, xv); if (!pl) throw new Error('cannot pay ' + c.str);
    pl.tap.forEach(function (p) { p.tp = 1; }); s.pool = pl.pool;
  }
  M.canPay = canPay;
  M.manaLeft = function (s) { var n = 0; sources(s).forEach(function (x) { n += x.a; }); s.pool.forEach(function (x) { n += x; }); return n; };
  function emptyPool(s) { s.pool = [0, 0, 0, 0, 0, 0]; }

  // ---- things that happen
  function draw(s, n, why) {
    for (var i = 0; i < n; i++) {
      if (!s.lib.length) { s.over = s.over || -1; say(s, 'You had no cards left to draw, so you lose.'); return; }
      if (s.kt > 0) s.kt--; else s.saw++;
      var k = s.lib.pop(); s.kb = Math.min(s.kb, s.lib.length); s.hand.push(k); s.dr.push(k); say(s, 'You draw ' + C[k].n + (why ? ' (' + why + ')' : '') + '.');
    }
  }
  function vor(s) { for (var i = 0; i < s.bf.length; i++) if (C[s.bf[i].k].dbl) return 2; return 1; }
  function checkOut(s, o) {
    if (!o.out && (o.p >= 10 || o.l <= 0 || o.cd >= 21)) { o.out = s.turn; say(s, M.OPP[s.opp.indexOf(o)] + ' is out.'); if (!alive(s) && !s.over) { s.over = s.turn; say(s, 'Everyone is out. You win on turn ' + s.turn + '.'); } }
  }
  function poison(s, o, n) { if (o.out || n <= 0) return; o.p += n * vor(s); checkOut(s, o); }
  function hurt(s, o, n) { if (o.out || n <= 0) return; o.l -= n; checkOut(s, o); }
  function addC(s, p, n) { p.c += n * vor(s); if (p.m) { var x = Math.min(p.m, p.c); p.m -= x; p.c -= x; } }
  /* Always picks everything worth adding to: opponents with poison, your +1/+1 counters, their -1/-1 counters. */
  function proliferate(s, times) {
    for (var t = 0; t < (times || 1); t++) {
      var v = vor(s), i;
      for (i = 0; i < s.opp.length; i++) { var o = s.opp[i]; if (o.out) continue; if (o.p > 0) { o.p += v; } for (var j = 0; j < o.cr.length; j++) if (o.cr[j] < 2) o.cr[j] -= v; o.cr = o.cr.filter(function (x) { return x > 0; }); checkOut(s, o); }
      for (i = 0; i < s.bf.length; i++) if (s.bf[i].c > 0) s.bf[i].c += v;
    }
    say(s, 'Proliferate' + (times === 2 ? ' twice' : '') + ': ' + oppPoison(s) + '.');
  }
  function oppPoison(s) { return s.opp.map(function (o, i) { return M.OPP[i] + ' ' + (o.out ? 'out' : o.p); }).join(', '); }
  function life(s, n) { s.life += n; if (s.life <= 0 && !s.over) { s.over = -1; say(s, 'You ran out of life.'); } }
  M.draw = draw; M.poison = poison; M.hurt = hurt; M.addC = addC; M.proliferate = proliferate; M.gain = life;

  function perm(s, k) { return { i: s.nid++, k: k, tp: 0, sk: 1, c: 0, m: 0, at: 0, pw: 0, tg: 0, kw: 0, an: 0, dm: 0 }; }
  /* One or more cards enter together, then everything that watches for it happens. */
  function enter(s, ks, o) {
    var made = ks.map(function (k) {
      var p = perm(s, k), d = C[k]; if (d.tapped && d.tapped(s, p)) p.tp = 1; if (o && o.tp) p.tp = 1; if (d.enterC) { var n = d.enterC(s); if (n) addC(s, p, n); } return p;
    });
    made.forEach(function (p) { s.bf.push(p); });
    made.forEach(function (p) {
      var d = C[p.k], watch = s.bf.slice();
      if (d.etb) d.etb(s, p);
      watch.forEach(function (w) {
        var wd = C[w.k];
        if (wd.onLand && (d.ty & 1)) wd.onLand(s, w, p);
        if (wd.onEnter && (d.ty & 2)) wd.onEnter(s, w, p);
      });
    });
    return made;
  }
  M.enter = enter;
  function leave(s, p, to) {
    var i = s.bf.indexOf(p); if (i < 0) return; s.bf.splice(i, 1); s.rev = 1; var d = C[p.k];
    if (s.atk) s.atk = s.atk.filter(function (a) { return a[0] !== p.i; });
    s.bf.slice().forEach(function (q) { if (q.at === p.i) { if (C[q.k].aura) leave(s, q, 'grave'); else q.at = 0; } });
    if (d.tok) return;
    if (p.k === M.DECKS[s.deck].cmd) { s.cz = 1; say(s, d.n + ' goes back to the command zone.'); return; }
    if (to === 'hand' || (to === 'grave' && d.back)) { s.hand.push(p.k); if (d.back) say(s, d.n + ' returns to your hand.'); } else (to === 'exile' ? s.exile : s.grave).push(p.k);
  }
  M.leave = leave;
  function destroy(s, p) { if (kws(s, p) & 32) { say(s, C[p.k].n + ' can\'t be destroyed.'); return false; } say(s, C[p.k].n + ' is destroyed.'); leave(s, p, 'grave'); return true; }
  M.destroy = destroy;
  /* Damage to one of your own creatures (a fight, or Longbow on Hornet Nest). */
  function hit(s, p, n, dt) {
    if (n <= 0) return; p.dm += n; var d = C[p.k]; if (d.onHurt) d.onHurt(s, p, n);
    if (s.bf.indexOf(p) >= 0 && (dt || p.dm >= tough(s, p))) destroy(s, p);
  }
  M.hit = hit;
  /* Damage to a plain creature an opponent has. Each is 2/2; the number stored is what toughness is left. */
  function hitTheirs(s, oi, n, dt, inf) {
    var o = s.opp[oi]; if (!o.cr.length || n <= 0) return;
    if (dt || n >= o.cr[0]) { o.cr.shift(); say(s, M.OPP[oi] + '\'s creature dies.'); } else if (inf) o.cr[0] -= n;
  }
  M.hitTheirs = hitTheirs;
  /* A spell of yours aims at one of your creatures. */
  function aimed(s, p) { if (p && isC(p)) s.bf.slice().forEach(function (w) { if (C[w.k].onAim) C[w.k].onAim(s, w, p); }); }

  function tutorDone(s, k) { var i = s.lib.indexOf(k); if (i >= 0) s.lib.splice(i, 1); return i >= 0; }
  M.takeFromLib = tutorDone;

  // ---- combat
  function attack(s, as) {
    s.atk = as.map(function (a) { return a.slice(); }); s.went = 1;
    s.atk.forEach(function (a) { var p = byId(s, a[0]); if (!(kws(s, p) & 16)) p.tp = 1; });
    say(s, 'You attack: ' + attackText(s, s.atk) + '.');
    s.atk.slice().forEach(function (a) { var p = byId(s, a[0]); if (p && C[p.k].onAtk) C[p.k].onAtk(s, p); });
    s.ph = 'cb';
  }
  function damage(s) {
    var hits = [], i, o;
    s.atk.forEach(function (a) {
      var p = byId(s, a[0]); if (!p) return; var n = power(s, p); if (n <= 0) return;
      hits.push({ p: p, o: a[1], n: n, dt: M.atkDT(s, p), inf: (kws(s, p) & 2) ? 1 : 0, tox: C[p.k].tox });
    });
    // all damage lands at once
    var v = vor(s);
    hits.forEach(function (h) {
      o = s.opp[h.o]; if (h.inf) o.p += h.n * v; else { o.l -= h.n; if (h.p.k === M.DECKS[s.deck].cmd) o.cd += h.n; }
      if (h.tox) o.p += h.tox * v;
    });
    var there = s.opp.map(function (x) { return !x.out; });
    s.opp.forEach(function (x) { checkOut(s, x); });
    // then everything that happens because of it, poison first so proliferate counts it
    var watch = s.bf.slice();
    for (var pass = 0; pass < 2 && s.over <= 0; pass++) {
      hits.forEach(function (h) { watch.forEach(function (w) { var d = C[w.k]; if (d.onHit && (d.late ? 1 : 0) === pass) d.onHit(s, w, h); }); });
      if (pass === 1) watch.forEach(function (w) { var d = C[w.k]; if (d.onHits && hits.length) d.onHits(s, w, hits); });
    }
    if (hits.length) say(s, 'After the attack: ' + s.opp.map(function (x, q) { return M.OPP[q] + (there[q] && !x.out ? ' ' + x.p + ' poison' : ' out'); }).join(', ') + '.');
    s.atk = null; emptyPool(s); s.ph = 'm2';
  }

  // ---- turns
  function startTurn(s) {
    s.turn++; s.ph = 'up'; s.ld = 0; s.went = 0; s.rev = 0; s.dr = []; s.atk = null; emptyPool(s); clearEOT(s);
    s.bf.forEach(function (p) { p.tp = 0; p.sk = 0; });
    say(s, '— Turn ' + s.turn + ' —');
  }
  function clearEOT(s) { s.bf.forEach(function (p) { p.pw = 0; p.tg = 0; p.kw = 0; p.an = 0; p.dm = 0; }); }
  /* What the three opponents have, by round. They never attack, block or answer. */
  var CR = [[2, 3, 5, 7], [2, 4, 6], [3, 5, 8]], AR = [1, 2, 3];
  function others(s) {
    for (var i = 0; i < 3; i++) { var o = s.opp[i]; if (o.out) continue; if (CR[i].indexOf(s.turn) >= 0) o.cr.push(2); if (AR[i] === s.turn) o.ar = 1; }
    if (!s.tr || s.turn < 3) return;
    s.saw++; // whether something happens is news to the player
    // every player still in adds to the danger, and each spell can be used once a game: only one copy is allowed in a deck
    var r = rnd(s), n = alive(s), one = 0.0735 * n, all = 0.05 * s.opp.filter(function (o, q) { return !o.out && SPELLS.some(function (x) { return x.all && x.who === q; }); }).length;
    var left = function (f) { return SPELLS.map(function (x, q) { return q; }).filter(function (q) { var x = SPELLS[q]; return !(s.sp & (1 << q)) && !s.opp[x.who].out && f(x); }); }, pick;
    if (r < one) {
      var t = null, best = -1; myCreatures(s).forEach(function (p) {
        if (hexed(s, p) || p.an || C[p.k].ward) return; var v = p.k === M.DECKS[s.deck].cmd ? 99 : C[p.k].c.tot + power(s, p) / 10; if (v > best) { best = v; t = p; }
      });
      if (!t) return; pick = left(function (x) { return !x.all && (x.exile || !(kws(s, t) & 32)); }); if (!pick.length) return; pick = pick[Math.floor(rnd(s) * pick.length)];
      s.sp |= 1 << pick; s.pend.push({ k: 'respond', ev: 'spot', sp: pick, tg: t.i, who: SPELLS[pick].who }); say(s, M.OPP[SPELLS[pick].who] + ' casts ' + SPELLS[pick].n + ' on ' + C[t.k].n + '.');
    } else if (r < one + all && myCreatures(s).length >= 2) {
      pick = left(function (x) { return x.all; }); if (!pick.length) return; pick = pick[Math.floor(rnd(s) * pick.length)];
      s.sp |= 1 << pick; s.pend.push({ k: 'respond', ev: 'wrath', sp: pick, who: SPELLS[pick].who }); say(s, M.OPP[SPELLS[pick].who] + ' casts ' + SPELLS[pick].n + '.');
    }
  }
  /* What the opponents have. Ann is white and blue, Bob black and red, Cal black and green. */
  var SPELLS = M.SPELLS = [
    { n: 'Swords to Plowshares', who: 0, exile: 1, then: 'life', t: 'It would be exiled, and you\'d gain life equal to its power.' }, { n: 'Path to Exile', who: 0, exile: 1, then: 'land', t: 'It would be exiled, and you\'d get a basic land from your library, tapped.' },
    { n: 'Infernal Grasp', who: 1, then: 'grasp', t: 'It would be destroyed.' }, { n: 'Terminate', who: 1, t: 'It would be destroyed.' },
    { n: 'Beast Within', who: 2, then: 'beast', t: 'It would be destroyed, and you\'d get a 3/3 Beast.' }, { n: 'Assassin\'s Trophy', who: 2, then: 'ready', t: 'It would be destroyed, and you\'d get a basic land from your library.' },
    { n: 'Wrath of God', who: 0, all: 1, t: 'Every creature would be destroyed.' }, { n: 'Damnation', who: 1, all: 1, t: 'Every creature would be destroyed.' }];
  function spellOf(e) { return SPELLS[e.sp !== undefined ? e.sp : e.ev === 'wrath' ? 6 : 0]; }
  function troubleHits(s, e) {
    var x = spellOf(e); if (e.ev === 'wrath') { s.opp.forEach(function (o) { o.cr = []; }); myCreatures(s).forEach(function (q) { if (s.bf.indexOf(q) >= 0) destroy(s, q); }); return; }
    var p = byId(s, e.tg); if (!p || hexed(s, p)) { say(s, x.n + ' does nothing.'); return; }
    if (x.exile) { say(s, C[p.k].n + ' is exiled.'); if (x.then === 'life') life(s, power(s, p)); leave(s, p, 'exile'); } else destroy(s, p);
    if (x.then === 'grasp') hurt(s, s.opp[e.who], 2);
    if (x.then === 'beast') { say(s, 'You get a 3/3 Beast.'); enter(s, [M.K.Beast]); }
    // the land is optional: not worth shuffling away a card you put on top
    if ((x.then === 'land' || x.then === 'ready') && !s.kt && s.lib.indexOf(M.K.Forest) >= 0) { tutorDone(s, M.K.Forest); shuffle(s); say(s, 'You get a Forest.'); enter(s, [M.K.Forest], { tp: x.then === 'land' }); }
  }
  M.troubleHits = troubleHits;
  /* Moves on by itself until the player has something to decide. */
  function run(s) {
    for (var guard = 0; guard < 200; guard++) {
      if (s.over || s.pend.length) break;
      if (s.ph === 'up') { s.ph = 'dr'; s.bf.slice().forEach(function (p) { if (C[p.k].onUp) C[p.k].onUp(s, p); }); }
      else if (s.ph === 'dr') { s.ph = 'm1'; draw(s, 1); s.bf.slice().forEach(function (p) { if (C[p.k].onDraw) C[p.k].onDraw(s, p); }); }
      else if (s.ph === 'cb') { if (rushes(s).length) break; damage(s); }
      else if (s.ph === 'e1') { s.ph = 'e2'; s.bf.slice().forEach(function (p) { if (C[p.k].onEnd) C[p.k].onEnd(s, p); }); }
      else if (s.ph === 'e2') { if (s.hand.length > 7) { s.pend.push({ k: 'discard' }); break; } clearEOT(s); emptyPool(s); s.ph = 'ot'; others(s); }
      else break;
    }
    // Elven Chorus: you always know your top card
    if (!s.over && s.kt === 0 && s.lib.length && s.bf.some(function (p) { return C[p.k].peek; })) { s.kt = 1; s.saw++; }
  }

  // ---- what you are allowed to do
  function rushes(s) {
    var out = [];
    uniq(s.hand).forEach(function (k) { var h = C[k].hab; if (h && h.rush && canPay(s, h.c)) s.atk.forEach(function (a) { out.push({ t: 'hab', k: k, tg: a[0] }); }); });
    return out;
  }
  function uniq(a) { var o = []; for (var i = 0; i < a.length; i++) if (o.indexOf(a[i]) < 0) o.push(a[i]); return o; }
  M.uniq = uniq;
  function castCost(s, k, from) {
    var c = C[k].c; if (C[k].free && C[k].free(s)) return M.cost('');
    if (from === 'c' && s.tax) { c = Object.assign({}, c, { g: c.g + 2 * s.tax, tot: c.tot + 2 * s.tax }); }
    return c;
  }
  M.castCost = castCost;
  /* Targets are ids of your cards, or 'o0'..'o2' for something an opponent has. */
  function castable(s, k, from, out, instOnly) {
    var d = C[k]; if (d.ty & 1) return;
    var fast = (d.ty & 16) || (d.kw & 1024); if (instOnly && !fast) return;
    if (from === 't' && !(d.ty & 2)) return;
    if (!canPay(s, castCost(s, k, from))) return;
    var base = { t: 'cast', k: k, f: from }, opts = d.opts ? d.opts(s) : [{}];
    opts.forEach(function (o) { out.push(Object.assign({}, base, o)); });
  }
  function abilities(s, p, out, instOnly) {
    (C[p.k].ab || []).forEach(function (a, i) {
      if (a.sorc && instOnly) return; if (a.tap && p.tp) return; if (a.tap && isC(p) && !ready(s, p)) return;
      if (a.ok && !a.ok(s, p)) return; if (a.life && s.life <= a.life) return;
      if (a.x) { for (var x = 1; x <= 20 && canPay(s, a.c, p.i, x); x++) out.push({ t: 'ab', p: p.i, a: i, x: x }); return; }
      if (!canPay(s, a.c, a.tap || a.self ? p.i : 0)) return;
      (a.opts ? a.opts(s, p) : [{}]).forEach(function (o) { out.push(Object.assign({ t: 'ab', p: p.i, a: i }, o)); });
    });
  }
  M.mustAttack = function (s) { return s.bf.filter(function (p) { return C[p.k].must && canAttack(s, p); }); };
  /* Every legal choice right now. Attacks are listed as one entry with the creatures that may attack. */
  M.legal = function (s) {
    var out = []; if (s.over) return out;
    if (s.pend.length) return M.choices(s, s.pend[0]);
    if (s.ph === 'mull') return s.mul < 6 ? [{ t: 'keep' }, { t: 'mull' }] : [{ t: 'keep' }];
    if (s.ph === 'cb') return rushes(s).concat([{ t: 'dmg' }]);
    var main = s.ph === 'm1' || s.ph === 'm2', hand = uniq(s.hand);
    if (!main && s.ph !== 'ot') return out;
    if (main && !s.ld) hand.forEach(function (k) { if (C[k].ty & 1) out.push({ t: 'land', k: k }); });
    hand.forEach(function (k) {
      castable(s, k, 'h', out, !main);
      var h = C[k].hab; if (h && !h.rush && canPay(s, h.cf ? h.cf(s) : h.c)) (h.opts ? h.opts(s) : [{}]).forEach(function (o) { out.push(Object.assign({ t: 'hab', k: k }, o)); });
    });
    if (s.cz && main) castable(s, M.DECKS[s.deck].cmd, 'c', out);
    if (s.kt > 0 && s.lib.length && s.bf.some(function (p) { return C[p.k].peek; })) castable(s, s.lib[s.lib.length - 1], 't', out, !main);
    s.bf.forEach(function (p) { abilities(s, p, out, !main); });
    if (s.ph === 'm1') { var can = s.bf.filter(function (p) { return canAttack(s, p); }); if (can.length && alive(s)) out.push({ t: 'atk', can: can.map(function (p) { return p.i; }) }); }
    if (main) { if (!(s.ph === 'm1' && M.mustAttack(s).length)) out.push({ t: 'end' }); } else out.push({ t: 'next' });
    return out;
  };
  /* Options for something waiting on an answer. Cards can add their own kinds through M.PEND. */
  M.PEND = {
    discard: { ask: function () { return 'You have more than seven cards. Choose one to discard.'; }, opts: function (s) { return uniq(s.hand).map(function (k) { return { k: k }; }); }, go: function (s, e, a) { s.hand.splice(s.hand.indexOf(a.k), 1); s.grave.push(a.k); say(s, 'You discard ' + C[a.k].n + '.'); } },
    bottom: { ask: function (s, e) { return 'Choose ' + (e.n > 1 ? e.n + ' cards' : 'a card') + ' to put on the bottom.'; }, opts: function (s) { return uniq(s.hand).map(function (k) { return { k: k }; }); }, go: function (s, e, a) { s.hand.splice(s.hand.indexOf(a.k), 1); s.lib.unshift(a.k); s.kb++; if (e.n > 1) s.pend.unshift({ k: 'bottom', n: e.n - 1 }); else startTurn(s); } },
    respond: {
      ask: function (s, e) { var x = spellOf(e), p = byId(s, e.tg); return M.OPP[e.who] + ' casts ' + x.n + (e.ev === 'wrath' ? '' : ' on ' + (p ? C[p.k].n : 'a creature')) + '. ' + x.t; },
      opts: function (s, e) {
        var out = [{ v: 'pass' }], all = [];
        uniq(s.hand).forEach(function (k) { if (C[k].saves) castable(s, k, 'h', all, true); });
        s.bf.forEach(function (p) { if (C[p.k].sacNow && isC(p) && (e.ev === 'wrath' || e.tg === p.i)) abilities(s, p, all, true); });
        all.forEach(function (a) { out.push({ act: a }); }); return out;
      },
      go: function (s, e, a) { if (a.v === 'pass') troubleHits(s, e); else { s.pend.unshift(e); act(s, a.act); } }
    }
  };
  M.choices = function (s, e) { return M.PEND[e.k].opts(s, e).map(function (o) { return Object.assign({ t: 'ch' }, o); }); };
  M.ask = function (s) { return s.pend.length ? M.PEND[s.pend[0].k].ask(s, s.pend[0]) : ''; };

  // ---- doing it
  function act(s, a) {
    var d, p, i;
    switch (a.t) {
      case 'keep': s.mul = Math.max(0, s.mul); say(s, 'You keep ' + s.hand.map(function (x) { return C[x].n; }).join(', ') + '.'); if (s.mul > 1) s.pend.push({ k: 'bottom', n: s.mul - 1 }); else startTurn(s); break;
      case 'mull': s.mul++; deal(s); break;
      case 'land': s.hand.splice(s.hand.indexOf(a.k), 1); s.ld = 1; say(s, 'You play ' + C[a.k].n + '.'); enter(s, [a.k]); break;
      case 'cast':
        d = C[a.k]; pay(s, castCost(s, a.k, a.f));
        if (a.f === 'h') s.hand.splice(s.hand.indexOf(a.k), 1); else if (a.f === 't') { s.lib.pop(); s.kt--; } else { s.cz = 0; s.tax++; }
        p = typeof a.tg === 'number' && !d.inGrave ? byId(s, a.tg) : null;
        say(s, 'You cast ' + d.n + (p ? ' on ' + C[p.k].n : '') + '.');
        if (d.ty & 2) s.bf.slice().forEach(function (w) { if (C[w.k].onCastC) C[w.k].onCastC(s, w); });
        if (p) aimed(s, p);
        if (d.ty & (16 | 32)) { d.run(s, a, p); s.grave.push(a.k); }
        else { var q = enter(s, [a.k])[0]; if (d.aura) q.at = a.tg; }
        break;
      case 'ab':
        p = byId(s, a.p); d = C[p.k].ab[a.a]; pay(s, d.c, d.tap || d.self || d.x ? p.i : 0, a.x); if (d.tap) p.tp = 1; if (d.life) life(s, -d.life);
        say(s, C[p.k].n + ': ' + (typeof d.n === 'function' ? d.n(s, p, a) : d.n) + '.');
        if (d.sac) leave(s, p, 'grave'); d.run(s, p, a); break;
      case 'hab':
        d = C[a.k].hab; pay(s, d.cf ? d.cf(s) : d.c); s.hand.splice(s.hand.indexOf(a.k), 1); s.grave.push(a.k); say(s, 'You discard ' + C[a.k].n + ' for ' + d.n + '.'); d.run(s, a); break;
      case 'tap': p = byId(s, a.p); d = C[p.k]; i = a.c === undefined ? (d.mm ? 31 - Math.clz32(d.mm & 31 ? d.mm & 31 : d.mm) : 4) : a.c; p.tp = 1; s.pool[i] += d.mm ? d.ma : 1; break;
      case 'atk': attack(s, a.as); break;
      case 'dmg': damage(s); break;
      case 'end': s.ph = 'e1'; emptyPool(s); break;
      case 'next': startTurn(s); break;
      case 'ch': var e = s.pend.shift(); M.PEND[e.k].go(s, e, a); break;
      default: throw new Error('unknown action ' + a.t);
    }
  }
  M.apply = function (s, a) { act(s, a); run(s); return s; };
  M.startTurn = startTurn;

  // ---- a short label for each choice
  M.label = function (s, a) {
    function nm(id) { if (typeof id === 'string') return M.OPP[+id[1]]; var p = byId(s, id); return p ? C[p.k].n : 'it'; }
    var d;
    switch (a.t) {
      case 'keep': return 'Keep'; case 'mull': return 'New hand';
      case 'land': return 'Play ' + C[a.k].n;
      case 'cast': d = C[a.k]; return 'Cast ' + d.n + (a.mode !== undefined && d.modes ? ': ' + d.modes[a.mode] : '') + (a.tg === undefined || a.tg === null ? '' : (d.inGrave ? ', return ' + C[a.tg].n : ' on ' + nm(a.tg))) + (a.o === undefined ? '' : ', ' + M.OPP[a.o]);
      case 'ab': d = C[byId(s, a.p) ? byId(s, a.p).k : a.k || 0]; return d.n + ': ' + (typeof d.ab[a.a].n === 'function' ? d.ab[a.a].n(s, byId(s, a.p), a) : d.ab[a.a].n) + (a.tg === undefined || a.tg === null ? '' : ' (' + nm(a.tg) + ')');
      case 'hab': return 'Discard ' + C[a.k].n + ': ' + C[a.k].hab.n + (a.tg === undefined ? '' : ' (' + nm(a.tg) + ')');
      case 'tap': return 'Tap ' + nm(a.p) + ' for mana';
      case 'atk': return a.as ? 'Attack: ' + attackText(s, a.as) : 'Attack';
      case 'dmg': return 'Deal damage'; case 'end': return 'End turn'; case 'next': return 'Pass';
      case 'ch': var e = s.pend[0]; if (a.act) return M.label(s, a.act); if (a.v === 'pass') return 'Let it happen'; return M.PEND[e.k].lab ? M.PEND[e.k].lab(s, e, a) : C[a.k].n;
    }
    return a.t;
  };
  function attackText(s, as) {
    var by = {}; as.forEach(function (x) { (by[x[1]] = by[x[1]] || []).push(C[byId(s, x[0]).k].sn); });
    return Object.keys(by).map(function (o) { return group(by[o]) + ' at ' + M.OPP[o]; }).join('; ');
  }
  function group(ns) { var c = {}; ns.forEach(function (n) { c[n] = (c[n] || 0) + 1; }); var l = Object.keys(c).map(function (n) { return c[n] > 1 ? c[n] + ' ' + n + 's' : n; }); return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]; }
  M.group = group;
})(MTG);
if (typeof module !== 'undefined') module.exports = MTG;
