// The rules. No screen code here: the page, the move-picker and the tests all use this file.
// State is plain data so it can be copied, saved and sent to the worker.
'use strict';
var MTG = (typeof globalThis !== 'undefined' ? globalThis : self).MTG = (typeof globalThis !== 'undefined' ? globalThis : self).MTG || {};
(function (M) {
  // ---- constants
  var KW = M.KW = { DT: 1, INF: 2, TR: 4, HA: 8, VI: 16, IND: 32, HEX: 64, FLY: 128, REACH: 256, DEF: 512, FLASH: 1024, DS: 2048, FS: 4096, LL: 8192, SHR: 16384, PRO: 32768, MEN: 65536, UNB: 131072, NB: 262144, FOF: 524288 };
  var TY = M.TY = { LAND: 1, CREA: 2, ART: 4, ENCH: 8, INST: 16, SORC: 32, PW: 64 };
  var COL = 'WUBRGC';
  M.CARDS = []; M.K = {}; M.DECKS = {};
  M.OPP = ['Ann', 'Bob', 'Cal'];

  // ---- card list
  M.cost = function (str) {
    var c = { g: 0, pips: [0, 0, 0, 0, 0, 0], tot: 0, x: 0, str: str || '' };
    (str || '').replace(/\{([\w/]+)\}/g, function (_, v) {
      if (v === 'X') c.x = 1; else if (v === 'G/W') { c.hy = (c.hy | 0) + 1; c.tot++; }
      else if (/^\d+$/.test(v)) { c.g += +v; c.tot += +v; }
      else { c.pips[COL.indexOf(v)]++; c.tot++; }
    });
    return c;
  };
  var TYPE = { Land: 1, Creature: 2, Artifact: 4, Enchantment: 8, Instant: 16, Sorcery: 32, Planeswalker: 64 };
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
    d.col = 0; d.c.pips.forEach(function (x, i) { if (x) d.col |= 1 << i; }); d.dino = d.sub.indexOf('Dinosaur') >= 0; d.tb = (d.dino ? 1 : 0) | (/Spirit/.test(d.sub) ? 2 : 0) | (/Vampire/.test(d.sub) ? 4 : 0) | (/\bElf\b/.test(d.sub) ? 8 : 0);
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
  function shuffle(s) { shuf(s, s.lib, 0, s.lib.length); s.kt = 0; s.kb = 0; s.gk = 0; }
  M.shuffle = shuffle;
  /* The library's top is the end of the array. kt cards on top and kb on the bottom are known to the player.
     Everything between is unknown, so a trial sorts it and shuffles it again: the real order can't leak in. */
  M.reshuffleUnseen = function (s, seed) {
    s.rs = seed | 0; if (s.fi) M.F.reshuffle(s);
    var a = s.kb, b = s.lib.length - s.kt, god = -1; if (s.gk) { god = s.lib.indexOf(M.DECKS[s.deck].cmd); if (god < a || god >= b) god = -1; else { s.lib.splice(god, 1); b--; } } // you know where you put your commander
    if (b - a > 1) { var u = s.lib.slice(a, b).sort(function (x, y) { return x - y; }); for (var i = 0; i < u.length; i++) s.lib[a + i] = u[i]; shuf(s, s.lib, a, b); }
    if (god >= 0) s.lib.splice(god, 0, M.DECKS[s.deck].cmd);
  };

  // ---- a game
  M.newGame = function (deckId, seed, opt) {
    var D = M.DECKS[deckId], s = {
      deck: deckId, rs: seed | 0, turn: 0, ph: 'mull', life: 40, hand: [], lib: D.list.slice(), kt: 0, kb: 0, grave: [], exile: [],
      cz: 1, tax: 0, bf: [], opp: [], pool: [0, 0, 0, 0, 0, 0], ld: 0, nid: 1, pend: [], later: [], atk: null, went: 0, rev: 0, dr: [], saw: 0, mul: 0,
      tr: opt && opt.trouble ? 1 : 0, sp: 0, over: 0, rd: 0, xt: 0, xn: 0, sc: 0, tide: 0, used: [], gone: [], oi: 0, fi: 0, fst: 0, lt: [0, 0, 0, 0], cdt: [0, 0, 0], fog: 0, blk: null, inc: null, act: -1, owe: 0, bless: 0, imp: [], fore: [], nomax: 0, md: 0, gk: 0, lg: 0, mon: 0, pm: 0, ez: opt && opt.ease | 0, nice: opt && opt.nice ? 1 : 0, log: null
    };
    for (var i = 0; i < 3; i++) s.opp.push({ l: 40, p: 0, cd: 0, out: 0, bf: [], hand: [], lib: [], gr: [], cz: 1, tax: 0, ld: 0, lost: 0, dr: 0, fl: 0, ex: 0, used: [] });
    if (opt && opt.fight) { M.F.setup(s); s.tr = 1; if (opt.only !== undefined) M.F.solo(s, opt.only, opt.foeLife); }
    shuffle(s); deal(s);
    return s;
  };
  function deal(s) { s.lib = s.lib.concat(s.hand); s.hand = []; shuffle(s); for (var i = 0; i < 7; i++) s.hand.push(s.lib.pop()); }
  /* How many real cards there are, wherever they are. Always 100. */
  M.count = function (s) {
    function held(e) { return e.k === 'spell' ? (e.copy || e.f === 'free0' ? 0 : 1) : e.k === 'stack' ? held(Object.assign({ k: 'spell' }, e.e)) : (e.got ? e.got.length : 0) + (e.card !== undefined ? 1 : 0) + (e.cards ? e.cards.length : 0) + (e.put ? e.put.length : 0) + (e.k === 'god' ? 1 : 0); }
    return s.bf.concat(s.gone || []).reduce(function (n, p) { return n + (isTok(p) ? 0 : 1) + (p.im ? p.im.length : 0); }, 0) + s.hand.length + s.lib.length + s.grave.length + s.exile.length + s.cz + (s.imp || []).length + (s.fore || []).length + s.pend.concat(s.later || []).reduce(function (n, e) { return n + held(e); }, 0);
  };
  function copyPerms(l) {
    var bf = new Array(l.length), i, p;
    for (i = 0; i < bf.length; i++) { p = l[i]; bf[i] = { i: p.i, k: p.k, o: p.o === undefined ? p.k : p.o, tp: p.tp, sk: p.sk, c: p.c, m: p.m, at: p.at, pw: p.pw, tg: p.tg, kw: p.kw, an: p.an, dm: p.dm, tok: p.tok | 0, sz: p.sz | 0, st: p.st | 0, n: p.n | 0, im: p.im ? p.im.slice() : null, my: p.my | 0, cp: p.cp | 0, qr: p.qr | 0, w: p.w | 0, dk: p.dk | 0, sh: p.sh | 0, hold: p.hold ? p.hold.map(function (h) { return h.slice(); }) : null }; }
    return bf;
  }
  M.clone = function (s) {
    var bf = copyPerms(s.bf), i, p, opp = [];
    for (i = 0; i < s.opp.length; i++) { p = s.opp[i]; opp.push({ l: p.l, p: p.p, cd: p.cd, out: p.out, bf: p.bf ? copyPerms(p.bf) : [], hand: p.hand ? p.hand.slice() : [], lib: p.lib ? p.lib.slice() : [], gr: p.gr ? p.gr.slice() : [], cz: p.cz === undefined ? 1 : p.cz, tax: p.tax | 0, ld: p.ld | 0, lost: p.lost | 0, dr: p.dr | 0, fl: p.fl | 0, ex: p.ex | 0, used: p.used ? p.used.slice() : [] }); }
    return {
      deck: s.deck, rs: s.rs, turn: s.turn, ph: s.ph, life: s.life, hand: s.hand.slice(), lib: s.lib.slice(), kt: s.kt, kb: s.kb,
      grave: s.grave.slice(), exile: s.exile.slice(), cz: s.cz, tax: s.tax, bf: bf, opp: opp, pool: s.pool.slice(), ld: s.ld, nid: s.nid,
      pend: s.pend.length ? JSON.parse(JSON.stringify(s.pend)) : [], later: s.later && s.later.length ? JSON.parse(JSON.stringify(s.later)) : [], atk: s.atk ? s.atk.map(function (a) { return a.slice(); }) : null,
      went: s.went, rev: s.rev, dr: s.dr.slice(), saw: s.saw, mul: s.mul, tr: s.tr, sp: s.sp | 0, over: s.over, rd: s.rd === undefined ? Math.max(0, s.turn - 1) : s.rd, xt: s.xt | 0, xn: s.xn | 0, sc: s.sc | 0, tide: s.tide | 0, used: s.used ? s.used.slice() : [], gone: s.gone && s.gone.length ? copyPerms(s.gone) : [], oi: s.oi | 0, fi: s.fi | 0, fst: s.fst | 0, lt: s.lt ? s.lt.slice() : [0, 0, 0, 0], cdt: s.cdt ? s.cdt.slice() : [0, 0, 0], fog: s.fog | 0, blk: s.blk ? JSON.parse(JSON.stringify(s.blk)) : null, inc: s.inc ? { i: s.inc.i, d: s.inc.d, a: s.inc.a.slice() } : null, act: s.act === undefined ? -1 : s.act, owe: s.owe | 0, bless: s.bless | 0, imp: s.imp ? s.imp.slice() : [], fore: s.fore ? s.fore.map(function (x) { return x.slice(); }) : [], nomax: s.nomax | 0, md: s.md | 0, gk: s.gk | 0, lg: s.lg | 0, mon: s.mon | 0, pm: s.pm | 0, ez: s.ez | 0, nice: s.nice | 0, log: null
    };
  };
  function say(s, t) { if (s.log) s.log.push(t); }
  M.say = say;

  // ---- looking things up
  function byId(s, id) { for (var i = 0; i < s.bf.length; i++) if (s.bf[i].i === id) return s.bf[i]; return null; }
  function on(s, k) { for (var i = 0; i < s.bf.length; i++) if (s.bf[i].k === k) return s.bf[i]; return null; }
  function isC(p) { return (C[p.k].ty & 2) || p.an ? true : false; }
  function isDino(p) { return isC(p) && C[p.k].dino; }
  function isTok(p) { return !!(p.tok || C[p.o === undefined ? p.k : p.o].tok); } // a real card that copies a token is still a real card
  function hasCmd(s) { var c = M.DECKS[s.deck].cmd; return s.bf.some(function (p) { return (p.o === undefined ? p.k : p.o) === c && !isTok(p); }); } // the card itself, not something that copies it
  M.hasCmd = hasCmd;
  M.real = function (p) { return !isTok(p) || p.tok === 2 || !!C[p.k].real; }; // not a token, as far as other cards care
  function alive(s) { return s.opp.filter(function (o) { return !o.out; }).length; }
  M.isDino = isDino; M.isTok = isTok;
  M.byId = byId; M.on = on; M.isCreature = isC; M.alive = alive;
  function side(s, p) { return p.w ? s.opp[p.w - 1].bf : s.bf; } // p.w: whose it is, 0 for you, 1 to 3 for them
  M.side = side;
  function kws(s, p) {
    var d = C[p.k], k = d.kw | p.kw, i, q, g, bf = side(s, p); if (p.an) k |= d.ank || 0; if (p.an === 99) k |= 8; if (p.w && p.st === 99) k |= 128; if (p.sh) k |= 32; if (d.kwf) k |= d.kwf(s, p);
    for (i = 0; i < bf.length; i++) { q = bf[i]; g = C[q.k]; if (q.at === p.i) k |= g.gkw || 0; if (g.lkw && q !== p && (!g.lsub || (d.tb & g.lsub)) && (!g.lif || g.lif(p, d, s))) k |= g.lkw; if (g.allkw) k |= g.allkw; }
    return k;
  }
  function base(p, d, which) { return p.an === 99 ? 0 : p.an ? p.an : p.sz ? p.sz : d[which] || 0; }
  function size(s, p, which, up, eq, lp) {
    var d = C[p.k], v = base(p, d, which) + p.c - p.m + p[up], i, q, g, bf = side(s, p); if (d.plus) v += d.plus(s, p);
    for (i = 0; i < bf.length; i++) { q = bf[i]; g = C[q.k]; if (q.at === p.i) v += g[eq] || 0; if (g.lord && q !== p && (!g.lsub || (d.tb & g.lsub)) && (!g.lif || g.lif(p, d, s))) v += typeof g.lord === 'number' ? g.lord : g.lord(s, q); }
    return v;
  }
  function power(s, p) { return size(s, p, 'p', 'pw', 'gp'); }
  function tough(s, p) { return size(s, p, 't', 'tg', 'gt'); }
  M.kws = kws; M.power = power; M.tough = tough;
  /* Deathtouch as it stands when p is attacking. */
  M.atkDT = function (s, p) {
    var k = kws(s, p); if (k & 1) return true;
    for (var i = 0; i < s.bf.length; i++) { var d = C[s.bf[i].k]; if (d.atkDT) return true; if (d.tapDT && s.bf[i].i !== p.i && !(k & 16)) return true; }
    return false;
  };
  function ready(s, p) { return !p.sk || (kws(s, p) & 8); }
  function canAttack(s, p) { return isC(p) && !p.tp && ready(s, p) && !(kws(s, p) & 512) && !(C[p.k].cant && C[p.k].cant(s, p)); }
  M.canAttack = canAttack; M.ready = ready;
  function hexed(s, p) {
    if (kws(s, p) & (64 | 16384 | 32768)) return true;
    if (!p.w && isC(p) && !p.tp) for (var i = 0; i < s.bf.length; i++) if (C[s.bf[i].k].untHex && s.bf[i].i !== p.i) return true;
    return false;
  }
  M.hexed = hexed;
  /* May your own spell or ability aim at it? Shroud says no. So does protection from each color, unless what aims is colorless. */
  M.canAim = function (s, p, plain) { return !(kws(s, p) & (plain ? 16384 : 16384 | 32768)); };
  /* Protection from white and blue keeps the white player's spells off. */
  function guarded(s, p, who) { return who === 0 && s.bf.some(function (q) { return q.at === p.i && C[q.k].proWU; }); }
  /* Deathtouch right now, attacking or not: Saryth gives it to whatever is tapped. */
  M.hasDT = function (s, p) { return !!(kws(s, p) & 1) || (p.tp && isC(p) && s.bf.some(function (q) { return C[q.k].tapDT && q.i !== p.i; })); };
  function myCreatures(s) { return s.bf.filter(isC); }
  M.myCreatures = myCreatures;
  M.graveTypes = function (s) { var t = 0, n = 0; s.grave.forEach(function (k) { t |= C[k].ty; }); for (; t; t &= t - 1) n++; return n; };

  // ---- mana
  /* Everything that could be tapped for mana now, least useful first. ex = a card to leave alone (it is paying with its own tap).
     use = the card being cast, for lands that care. A Signet needs another mana to work, so it only counts beside one. */
  function sources(s, ex, use) {
    var out = [], all = false, i, p, d, m, a, any = 0, xl = null;
    for (i = 0; i < s.bf.length; i++) { d = C[s.bf[i].k]; if (d.cmana) all = true; if (d.landMana) any |= d.landMana; if (d.xm && s.bf[i].at) (xl = xl || []).push(s.bf[i]); }
    for (i = 0; i < s.bf.length; i++) {
      p = s.bf[i]; if (p.tp || p.i === ex) continue; d = C[p.k];
      var cr = isC(p); m = d.mm; a = d.ma || 1; if (d.manaNow) { var q = d.manaNow(s, p); m = q[0]; a = q[1]; } if (!m && !(all && cr)) continue; if (cr && !ready(s, p) && !d.anytime) continue;
      if (d.dinoMana) m = use && use.dino && (!use.abil || d.dinoMana === 2) ? 63 : 32;
      if (d.crMana) m = 32 | (use && (use.ty & 2) && !use.abil ? d.crMana : 0); if (any && (d.ty & 1) && m) m |= any;
      if (s.tide && (d.sub.indexOf('Island') >= 0)) a += s.tide;
      var keep = d.keep || 0; if (cr && !d.anytime) keep = (s.ph === 'm1' && !s.went && canAttack(s, p)) ? 8 : 2.5;
      var o = { p: p, m: all && cr ? 63 : m, a: m ? a : 1, k: keep, sig: d.signet ? 1 : 0 }; if (xl) for (var z = 0; z < xl.length; z++) if (xl[z].at === p.i) { o.a++; (o.x = o.x || []).push(C[xl[z].k].xm(xl[z])); } out.push(o);
    }
    return out.sort(function (a, b) { return a.k - b.k; });
  }
  M.sources = sources;
  var PM = [1, 2, 4, 8, 16, 32, 17]; // what can pay for each kind of mana; the last one is green or white
  function unitMask(x, j) { return x.x && j >= x.a - x.x.length ? x.x[j - (x.a - x.x.length)] : x.m; }
  var BITS = []; for (var bi = 0; bi < 64; bi++) { var bn = 0; for (var bj = bi; bj; bj &= bj - 1) bn++; BITS.push(bn); }
  /* When really paying: tap the colours the rest of your hand needs least. */
  function spare(s, src, use) {
    var need = [0, 0, 0, 0, 0, 0], i, big = 0; function add(k) { if (use && use.k === k) return; C[k].c.pips.forEach(function (n, q) { if (n > need[q]) need[q] = n; need[q] += n * 0.1; }); }
    s.hand.forEach(add); s.imp.forEach(add); if (s.cz) add(M.DECKS[s.deck].cmd); for (i = 0; i < 5; i++) big = Math.max(big, need[i]); if (!big) return;
    src.forEach(function (x) { if (x.m === 32) return; var n = 0; for (var q = 0; q < 5; q++) if (x.m & (1 << q)) n = Math.max(n, need[q]); x.k += 0.6 * n / big; }); src.sort(function (a, b) { return a.k - b.k; });
  }
  function plan(s, c, ex, xv, use, paying) {
    // returns the cards to tap and what is left floating, or null
    var gen = c.g + (xv || 0), pool = s.pool, pips = [], i, j, copied = false;
    for (i = 0; i < 6; i++) for (j = 0; j < c.pips[i]; j++) { if (pool[i] > 0) { if (!copied) { pool = pool.slice(); copied = true; } pool[i]--; } else pips.push(i); }
    for (j = 0; j < (c.hy | 0); j++) { i = pool[4] > 0 ? 4 : pool[0] > 0 ? 0 : -1; if (i >= 0) { if (!copied) { pool = pool.slice(); copied = true; } pool[i]--; } else pips.push(6); }
    for (i = 5; i >= 0 && gen > 0; i--) if (pool[i] > 0) { if (!copied) { pool = pool.slice(); copied = true; } var u = Math.min(gen, pool[i]); pool[i] -= u; gen -= u; }
    if (!pips.length && gen <= 0) return { tap: [], pool: copied ? pool : pool.slice() };
    var src = sources(s, ex, use), total = 0, plainMana = 0; if (paying && BITS[M.DECKS[s.deck].mask] > 1) spare(s, src, use); for (i = 0; i < src.length; i++) { total += src[i].a; if (!src[i].sig) plainMana += src[i].a; }
    if (total < pips.length + gen) return null; var floating = 0; for (i = 0; i < 6; i++) floating += s.pool[i];
    if (!plainMana && !floating) return null;
    var units = [], used = [], pick = []; for (i = 0; i < src.length; i++) for (j = 0; j < src[i].a; j++) units.push({ s: i, m: src[i].x ? unitMask(src[i], j) : src[i].m });
    var order = units.map(function (x, q) { return q; }); if (pips.length && src.length > 1) order.sort(function (a, b) { return (src[units[a].s].k + BITS[units[a].m] * 0.3) - (src[units[b].s].k + BITS[units[b].m] * 0.3) || a - b; });
    if (pips.length > 1) pips.sort(function (a, b) { var na = 0, nb = 0; for (var q = 0; q < units.length; q++) { if (units[q].m & PM[a]) na++; if (units[q].m & PM[b]) nb++; } return na - nb; });
    function go(n) {
      if (n === pips.length) return true; var last = -1;
      for (var q = 0; q < order.length; q++) { var z = order[q]; if (used[z] || !(units[z].m & PM[pips[n]])) continue; if (last >= 0 && units[last].m === units[z].m && src[units[last].s].k === src[units[z].s].k) continue; last = z; used[z] = 1; pick.push(z); if (go(n + 1)) return true; used[z] = 0; pick.pop(); }
      return false;
    }
    if (!go(0)) { // a Signet can also turn one other mana into its colours
      var done = false, sg = src.filter(function (x) { return x.sig; }); if (!sg.length || !pips.length) return null;
      for (var g = 0; g < sg.length && !done; g++) for (j = 0; j < units.length && !done; j++) { if (src[units[j].s].sig) continue; var was = units[j].m; units[j].m = was | sg[g].m; used = []; pick = []; if (go(0)) { var mine = pick.map(function (z, n) { return [z, pips[n]]; }), a1 = null, a2 = null; mine.forEach(function (x) { if (x[0] === j) a1 = x[1]; if (units[x[0]].s === src.indexOf(sg[g])) a2 = x[1]; }); if (a1 !== null && !(was & PM[a1]) && a2 === a1) { units[j].m = was; continue; } done = true; } else units[j].m = was; }
      if (!done) return null;
    }
    var open = {}, tapOrder = []; pick.forEach(function (z) { if (!open[units[z].s]) { open[units[z].s] = 1; tapOrder.push(units[z].s); } });
    for (i = 0; i < units.length && gen > 0; i++) if (!used[i] && open[units[i].s]) { used[i] = 1; gen--; } // the rest of what is already tapped
    for (i = 0; i < src.length && gen > 0; i++) {
      if (open[i]) continue; if (src[i].sig && !plainMana && !floating) continue;
      if (src[i].a > gen) { for (j = i + 1; j < src.length; j++) if (!open[j] && src[j].a <= gen && src[j].k <= 2.5) break; if (j < src.length && gen === 1) continue; }
      open[i] = 1; tapOrder.push(i); for (j = 0; j < units.length && gen > 0; j++) if (units[j].s === i && !used[j]) { used[j] = 1; gen--; }
    }
    for (i = 0; i < src.length && gen > 0; i++) if (!open[i]) { open[i] = 1; tapOrder.push(i); for (j = 0; j < units.length && gen > 0; j++) if (units[j].s === i && !used[j]) { used[j] = 1; gen--; } }
    if (gen > 0) return null;
    if (tapOrder.length && !floating && tapOrder.every(function (q) { return src[q].sig; })) { for (i = 0; i < src.length; i++) if (!open[i] && !src[i].sig) { open[i] = 1; tapOrder.push(i); break; } if (i === src.length) return null; }
    if (!copied) pool = pool.slice(); for (i = 0; i < units.length; i++) if (!used[i] && open[units[i].s] && !src[units[i].s].sig) pool[units[i].m & 32 ? 5 : 31 - Math.clz32(units[i].m)]++;
    return { tap: tapOrder.map(function (q) { return src[q].p; }), pool: pool };
  }
  function canPay(s, c, ex, xv, use) { return plan(s, c, ex, xv, use) !== null; }
  function pay(s, c, ex, xv, use) {
    var pl = plan(s, c, ex, xv, use, true); if (!pl) throw new Error('cannot pay ' + c.str); s.pool = pl.pool;
    pl.tap.forEach(function (p) { tapFor(s, p); }); return pl.tap;
  }
  /* Tap it, and see what that sets off. */
  function tapIt(s, p) { if (p.tp) return; p.tp = 1; if (p.qr && isC(p)) s.pend.push({ k: 'reflex', i: p.i }); }
  M.tapIt = tapIt;
  function tapFor(s, p) { var d = C[p.k]; tapIt(s, p); if (d.onMana) d.onMana(s, p); if (d.sacMana) { leave(s, p, 'grave'); } }
  M.canPay = canPay; M.pay = pay;
  M.manaLeft = function (s) { var n = 0, plain = 0; sources(s).forEach(function (x) { n += x.a; if (!x.sig) plain++; }); s.pool.forEach(function (x) { n += x; plain += x; }); return plain ? n : 0; };
  function emptyPool(s) { s.pool = [0, 0, 0, 0, 0, 0]; }

  // ---- things that happen
  function draw(s, n, why) {
    for (var i = 0; i < n; i++) {
      if (!s.lib.length) { if (s.bf.some(function (p) { return C[p.k].emptyWins; })) { win(s, 'You draw from an empty library with Laboratory Maniac out.'); return; } s.over = s.over || -1; say(s, 'You had no cards left to draw, so you lose.'); return; }
      if (s.kt > 0) s.kt--; else s.saw++;
      var k = s.lib.pop(), first = !s.dr.length; s.kb = Math.min(s.kb, s.lib.length); s.hand.push(k); s.dr.push(k); say(s, 'You draw ' + C[k].n + (why ? ' (' + why + ')' : '') + '.');
      if (first) for (var j = 0; j < s.bf.length; j++) if (C[s.bf[j].k].onFirst) C[s.bf[j].k].onFirst(s, s.bf[j], k); if (first && C[k].miracle) C[k].miracle(s, k);
    }
  }
  M.mayDraw = function (s, why) { if (s.lib.length || s.bf.some(function (p) { return C[p.k].emptyWins; })) draw(s, 1, why); };
  function win(s, t) { if (s.over) return; say(s, t); s.opp.forEach(function (o) { if (!o.out) o.out = when(s); }); s.over = s.turn; say(s, 'You win.'); }
  M.win = win;
  /* Time is counted in rounds: extra turns are free. */
  function when(s) { return s.rd === undefined ? s.turn : s.fi && s.act >= 0 ? s.rd : s.rd + 1; } // their turns belong to the round your turn began
  M.when = when;
  function vor(s) { for (var i = 0; i < s.bf.length; i++) if (C[s.bf[i].k].dbl) return 2; return 1; }
  function checkOut(s, o) {
    if (!o.out && (o.p >= 10 || o.l <= 0 || o.cd >= 21)) { o.out = when(s); say(s, M.OPP[s.opp.indexOf(o)] + ' is out.'); if (!alive(s) && !s.over) { s.over = s.turn; say(s, 'Everyone is out. You win on turn ' + s.turn + '.'); } }
  }
  M.checkOut = checkOut;
  function poison(s, o, n) { if (o.out || n <= 0) return; o.p += n * vor(s); checkOut(s, o); }
  function hurt(s, o, n) { if (o.out || n <= 0) return; if (s.fi) { M.F.lose(s, s.opp.indexOf(o), n); return; } o.l -= n; checkOut(s, o); }
  function addC(s, p, n) { p.c += n * vor(s); if (p.m) { var x = Math.min(p.m, p.c); p.m -= x; p.c -= x; } if (n > 0 && !p.w) for (var i = 0, l = s.bf.slice(); i < l.length; i++) { var f = C[l[i].k].onCounter1; if (f) f(s, l[i], p); } }
  function wants(s) { return s.bf.some(function (p) { return C[p.k].wantsCr; }); } // you'd rather they kept their creatures
  M.wants = wants;
  // ---- what the opponents have. A choice names one of their cards as 'x' and its number, and a player as 'o' and theirs.
  function foes(s, f) { var r = []; s.opp.forEach(function (o) { if (!o.out) o.bf.forEach(function (p) { if (!f || f(p)) r.push(p); }); }); return r; }
  M.foes = foes;
  M.foeCreatures = function (s, i) { return s.opp[i].bf.filter(isC); };
  M.ref = function (s, r) { if (typeof r === 'number') return byId(s, r); if (!r || r[0] !== 'x') return null; var id = +r.slice(1), i, j; for (i = 0; i < 3; i++) for (j = 0; j < s.opp[i].bf.length; j++) if (s.opp[i].bf[j].i === id) return s.opp[i].out ? null : s.opp[i].bf[j]; return null; };
  /* What you can aim at, one of each kind, the biggest first. */
  M.refs = function (s, f) {
    var seen = {}; return foes(s, function (p) { if (f && !f(p)) return false; if (kws(s, p) & (64 | 16384 | 32768)) return false; var key = [p.w, p.k, p.tp, p.at, isC(p) ? power(s, p) + '/' + tough(s, p) : ''].join(); if (seen[key]) return false; seen[key] = 1; return true; })
      .sort(function (a, b) { return worthOf(s, b) - worthOf(s, a); }).map(function (p) { return 'x' + p.i; });
  };
  M.isAE = function (p) { return (C[p.k].ty & 12) > 0; };
  /* How much a card in play matters, either side's: for choosing what to remove, block with or give up. */
  function worthOf(s, p) { var d = C[p.k], k, v; if (!isC(p)) return (d.c.tot || 0.5) + (d.worth || 0); k = kws(s, p); v = Math.max(0, power(s, p)) + tough(s, p) * 0.4 + d.c.tot * 0.5 + (k & 128 ? 1.2 : 0) + (k & 1 ? 1.5 : 0) + (k & 2 ? 2 : 0) + (k & 8192 ? 0.8 : 0) + (k & 2048 ? 2 : 0) + (d.lord ? 2 : 0) + (d.worth || 0); if ((p.o === undefined ? p.k : p.o) === (p.w ? M.foeCmd && M.foeCmd(p.w - 1) : M.DECKS[s.deck].cmd)) v += 2; return v; }
  M.worthOf = worthOf;
  function enterFoe(s, i, k, o) { o = o || {}; var p = perm(s, k); p.w = i + 1; if (o.tok) p.tok = 1; if (o.sz) p.sz = o.sz; if (o.tp) p.tp = 1; s.opp[i].bf.push(p); return p; }
  M.enterFoe = enterFoe;
  function leaveFoe(s, p, to) {
    var o = s.opp[p.w - 1], i = o.bf.indexOf(p), k = p.o; if (i < 0) return; o.bf.splice(i, 1); o.bf.forEach(function (q) { if (q.at === p.i) { q.at = 0; if (q.k === M.K.Skullclamp) p.cl = 1; } });
    if (!isTok(p)) { if (M.foeCmd && k === M.foeCmd(p.w - 1)) o.cz = 1; else if (to === 'hand') o.hand.push(k); else if (to === 'lib') o.lib.push(k); else if (to === 'grave') o.gr.push(k); }
    if (s.fi) M.F.left(s, p, to);
  }
  M.leaveFoe = leaveFoe;
  /* Several of them go at once. how: destroy, die (nothing can save it), exile, hand, lib. */
  function killFoes(s, l, how) {
    if (how === 'destroy') { if (s.fi) M.F.save(s, l); l = l.filter(function (p) { return !(kws(s, p) & 32); }); } if (!l.length) return; var was = s.fi ? s.opp.map(function (o) { return o.bf.slice(); }) : null, died = l.filter(isC);
    l.forEach(function (p) { leaveFoe(s, p, how === 'destroy' || how === 'die' ? 'grave' : how); if (s.log && (how === 'destroy' || how === 'die')) say(s, M.OPP[p.w - 1] + '\'s ' + C[p.k].sn + (isC(p) ? ' dies.' : ' is destroyed.')); });
    if (s.fi && (how === 'destroy' || how === 'die')) M.F.died(s, died, was); if (s.fi) fallFoes(s);
  }
  M.killFoes = killFoes;
  M.wreck = function (s, r) { var p = M.ref(s, r); if (p) killFoes(s, [p], 'destroy'); };
  /* Damage to their creatures, all at once. l: [{p, n, dt, inf}] */
  function hitFoes(s, l) { l.forEach(function (x) { if (x.n <= 0 || side(s, x.p).indexOf(x.p) < 0 || (kws(s, x.p) & 32768)) return; if (x.inf) x.p.m += x.n * vor(s); else x.p.dm += x.n; if (x.dt) x.p.dk = 1; }); fallFoes(s); }
  M.hitFoes = hitFoes;
  M.hitFoe = function (s, p, n, dt, inf) { if (p) hitFoes(s, [{ p: p, n: n, dt: dt, inf: inf }]); };
  function fallFoes(s) {
    for (var g = 0; g < 9; g++) { var a = [], b = []; foes(s, function (p) { if (!isC(p)) return; var t = tough(s, p); if (t <= 0) a.push(p); else if ((p.dk || p.dm >= t && p.dm > 0) && !(kws(s, p) & 32)) b.push(p); }); if (!a.length && !b.length) return; if (a.length) killFoes(s, a, 'die'); if (b.length) killFoes(s, b, 'destroy'); }
  }
  M.fallFoes = fallFoes;
  M.shrink = function (s, i, n) { M.foeCreatures(s, i).forEach(function (p) { p.m += n; }); fallFoes(s); };
  /* Always picks everything worth adding to: opponents with poison, your +1/+1 counters, their -1/-1 counters. */
  function proliferate(s, times) {
    for (var t = 0; t < (times || 1); t++) {
      var v = vor(s), i, spare = s.nice && M.NICE ? M.NICE.spare(s, v) : []; // at a casual table you leave out someone it would put out too early
      for (i = 0; i < s.opp.length; i++) { var o = s.opp[i]; if (o.out) continue; if (o.p > 0 && spare.indexOf(i) < 0) { o.p += v; } if (!wants(s)) o.bf.forEach(function (p) { if (p.m > 0) p.m += v; }); checkOut(s, o); }
      fallFoes(s);
      for (i = 0; i < s.bf.length; i++) if (s.bf[i].c > 0) s.bf[i].c += v;
    }
    say(s, 'Proliferate' + (times === 2 ? ' twice' : '') + ': ' + oppPoison(s) + '.' + (spare.length ? ' You leave ' + M.group(spare.map(function (j) { return M.OPP[j]; })) + ' out of it, so nobody goes out early.' : ''));
  }
  /* What proliferating now would do to each player's poison, for the buttons that do it. */
  M.proSay = function (s, times) {
    var c = M.clone(s), up = [], none = [], stay = []; proliferate(c, times);
    s.opp.forEach(function (o, i) { if (o.out) return; var to = c.opp[i].p; if (!o.p) none.push(M.OPP[i]); else if (to === o.p) stay.push(M.OPP[i] + ' stays at ' + o.p); else up.push(M.OPP[i] + ' ' + o.p + ' → ' + to); });
    if (!up.length && !stay.length) return 'Nobody has poison yet.'; var l = up.length ? [up.join(', ')] : []; if (stay.length) l.push(M.group(stay) + ', so nobody goes out early'); if (none.length) l.push(M.group(none) + (none.length > 1 ? ' have' : ' has') + ' none yet'); return l.join('. ') + (l.length > 1 || !up.length ? '.' : '');
  };
  /* How many times a choice proliferates by itself. */
  M.proBy = function (s, a) {
    if (a.act) a = a.act; var p, d; if (a.t === 'ab') { p = byId(s, a.p); d = p && C[p.k].ab[a.a]; return d && d.pro && a.tg === undefined ? d.pro : 0; }
    d = a.t === 'cast' ? C[a.k] : a.t === 'ch' && s.pend.length ? M.PEND[s.pend[0].k] : null; return d && d.proBy ? d.proBy(a) | 0 : 0;
  };
  function oppPoison(s) { return s.opp.map(function (o, i) { return M.OPP[i] + ' ' + (o.out ? 'out' : o.p); }).join(', '); }
  function life(s, n) { if (n < 0 && s.fi) { M.F.lose(s, -1, -n); return; } s.life += n; if (n > 0) s.lg += n; if (s.life <= 0 && !s.over) { s.over = -1; say(s, 'You ran out of life.'); } }
  M.draw = draw; M.poison = poison; M.hurt = hurt; M.addC = addC; M.proliferate = proliferate; M.gain = life;

  function perm(s, k) { return { i: s.nid++, k: k, o: k, tp: 0, sk: 1, c: 0, m: 0, at: 0, pw: 0, tg: 0, kw: 0, an: 0, dm: 0, tok: 0, sz: 0, st: 0, n: 0, im: null, my: 0, cp: 0, qr: 0, w: 0, dk: 0, sh: 0, hold: null }; }
  /* Where a card goes from your hand or library: your commander to the command zone, Nexus of Fate back into the library. */
  function bin(s, k, to) { if (k === M.DECKS[s.deck].cmd) { s.cz = 1; say(s, C[k].n + ' goes to the command zone.'); } else if (to === 'exile') s.exile.push(k); else if (C[k].toLib) { s.lib.push(k); shuffle(s); say(s, C[k].n + ' is shuffled into your library.'); } else s.grave.push(k); }
  M.bin = bin;
  /* One or more cards enter together, then everything that watches for it happens.
     o: tp tapped, cast it was cast, hand it was cast from hand, tok it is a token copy, sz its size, atk the player it attacks, like the permanent it copies. */
  function enter(s, ks, o) {
    o = o || {}; var riot = s.bf.some(function (w) { return C[w.k].riot; });
    var made = ks.map(function (k) {
      var p = perm(s, k), d = C[k]; if (o.tok) p.tok = o.tok; if (o.like) { p.o = o.like.o; p.cp = o.like.cp; p.sz = o.like.sz; } if (o.sz) p.sz = o.sz; if (d.tapped && d.tapped(s, p, o)) p.tp = 1; if (o.tp) p.tp = 1; if (d.enterC) { var n = d.enterC(s); if (n) addC(s, p, n); } if (o.cast && (d.ty & 2)) s.bf.forEach(function (w) { if (C[w.k].brew && w.n) addC(s, p, w.n); }); if (d.starts) p.n = d.starts;
      if (o.atk !== undefined && o.atk !== null) { p.tp = 1; p.my = o.stay ? 0 : 1; s.atk.push([p.i, o.atk]); } return p;
    });
    made.forEach(function (p) { s.bf.push(p); });
    var ask = riot ? made.filter(function (p) { return isC(p) && M.real(p); }) : [];
    if (ask.length) { ask.forEach(function (p) { s.pend.push({ k: 'riot', i: p.i }); }); s.pend.push({ k: 'entered', ids: made.map(function (p) { return p.i; }), o: { cast: o.cast, hand: o.hand, alt: o.alt } }); }
    else entered(s, made, o);
    return made;
  }
  function entered(s, made, o) {
    var pws = made.map(function (p) { return isC(p) ? power(s, p) : 0; }); // as they entered, before anything else happens
    made.forEach(function (p, n) {
      if (s.bf.indexOf(p) < 0) return; var d = C[p.k], watch = s.bf.slice(); if (s.fi && isC(p)) M.F.yours(s, p);
      if (d.etb && !d.etbLast) d.etb(s, p, o || {});
      watch.forEach(function (w) {
        var wd = C[w.k];
        if (wd.onLand && (d.ty & 1)) wd.onLand(s, w, p);
        if (wd.onEnter && (d.ty & 2)) wd.onEnter(s, w, p, pws[n]);
      });
      if (d.etb && d.etbLast) s.pend.push({ k: 'etb', i: p.i, c: p.k });
    });
    s.bf.slice().forEach(function (w) { var f = C[w.k].onBatch; if (f && s.bf.indexOf(w) >= 0) f(s, w, made, pws); }); // once for everything that arrived together
    blessing(s);
  }
  function blessing(s) { if (!s.bless && s.bf.filter(function (p) { return C[p.k].ty; }).length >= 10 && s.bf.some(function (p) { return C[p.k].ascend; })) { s.bless = 1; say(s, 'You have the city\'s blessing.'); } }
  M.blessing = blessing;
  M.entered = entered;
  M.enter = enter;
  function leave(s, p, to) {
    var i = s.bf.indexOf(p); if (i < 0) return; s.bf.splice(i, 1); s.rev = 1; var d = C[p.k], k = p.o === undefined ? p.k : p.o, od = C[k];
    if (s.atk) s.atk = s.atk.filter(function (a) { return a[0] !== p.i; });
    s.bf.slice().forEach(function (q) { if (q.at === p.i) { if (C[q.k].aura) leave(s, q, 'grave'); else q.at = 0; } });
    if (p.im && p.im.length) s.exile = s.exile.concat(p.im);
    if (p.hold) p.hold.forEach(function (h) { if (!s.opp[h[0]].out) { if (s.fi) M.F.enter(s, h[0], [h[1]]); else enterFoe(s, h[0], h[1]); } }); // what it was holding goes back
    if (to === 'grave' && isC(p) && d.onDie) d.onDie(s, p);
    if (d.lord) fall(s);
    var dead = s.fi && to === 'grave' && isC(p); if (isTok(p)) { if (s.fi && isC(p)) M.F.tokGone(s); if (dead) M.F.mineDied(s, p); return; }
    if (k === M.DECKS[s.deck].cmd && to !== 'hand') { if (od.godEternal && (to === 'grave' || to === 'exile')) { s.pend.push({ k: 'god', c: k }); if (dead) M.F.mineDied(s, p); return; } s.cz = 1; say(s, od.n + ' goes back to the command zone.'); if (dead) M.F.mineDied(s, p); return; }
    if (to === 'lib') s.lib.push(k); else if (to === 'hand' || (to === 'grave' && od.back)) { s.hand.push(k); if (od.back) say(s, od.n + ' returns to your hand.'); } else (to === 'exile' ? s.exile : s.grave).push(k);
    if (dead) M.F.mineDied(s, p);
  }
  M.leave = leave;
  /* Whoever has more damage than toughness left dies, and again if that took a bonus away from the others. */
  function fall(s) {
    for (var again = true; again;) {
      again = false; s.bf.slice().forEach(function (p) { if (s.bf.indexOf(p) < 0 || !isC(p) || (!p.dm && !p.m && p.tg >= 0)) return; var t = tough(s, p); if (t <= 0) { say(s, C[p.k].n + ' dies.'); leave(s, p, 'grave'); again = true; } else if (p.dm >= t && !(kws(s, p) & 32)) { destroy(s, p); again = true; } });
    }
  }
  M.fall = fall; M.fallAll = function (s) { s.bf.slice().forEach(function (p) { if (s.bf.indexOf(p) >= 0 && isC(p) && tough(s, p) <= 0) { say(s, C[p.k].n + ' dies.'); leave(s, p, 'grave'); } }); fall(s); };
  function destroy(s, p) { if (kws(s, p) & 32) { say(s, C[p.k].n + ' can\'t be destroyed.'); return false; } say(s, C[p.k].n + ' is destroyed.'); leave(s, p, 'grave'); return true; }
  M.destroy = destroy;
  /* Damage to your own creatures, all at once: everyone takes it, then the dead leave, then what it set off happens. */
  function hitAll(s, l) {
    var hurt = []; l.forEach(function (x) {
      var p = x.p, n = x.n; if (n <= 0 || s.bf.indexOf(p) < 0 || (kws(s, p) & 32768)) return; // every source of damage here has a color
      if (n > 1 && isDino(p) && s.bf.some(function (w) { return C[w.k].soften && w !== p; })) n = 1;
      if (x.inf) { p.m += n * vor(s); addC(s, p, 0); } else p.dm += n; hurt.push({ p: p, n: n, dt: x.dt, dino: isDino(p), k: p.k });
    });
    var watch = s.bf.filter(function (w) { return C[w.k].onDinoHurt; });
    hurt.forEach(function (h) { if (s.bf.indexOf(h.p) >= 0 && (h.dt || h.p.dm >= tough(s, h.p))) h.dead = 1; });
    hurt.forEach(function (h) { if (h.dead && s.bf.indexOf(h.p) >= 0) destroy(s, h.p); }); fall(s);
    hurt.forEach(function (h) { var d = C[h.k]; if (d.onHurt) d.onHurt(s, h.p, h.n); if (h.dino) watch.forEach(function (w) { C[w.k].onDinoHurt(s, w, h.n); }); });
  }
  function hit(s, p, n, dt, inf) { hitAll(s, [{ p: p, n: n, dt: dt, inf: inf }]); } // infect: -1/-1 counters instead
  M.hitAll = hitAll;
  M.hit = hit;
  /* Your creature and one of theirs deal damage to each other. */
  M.fight = function (s, p, r) { var q = M.ref(s, r), n, m, k; if (!q || s.bf.indexOf(p) < 0) return; n = power(s, p); m = power(s, q); k = kws(s, q); if (kws(s, p) & 8192 && n > 0) life(s, n); if (k & 8192 && m > 0) s.opp[q.w - 1].l += m; M.hitFoe(s, q, n, M.hasDT(s, p), kws(s, p) & 2); hit(s, p, m, k & 1); };
  /* A spell aims at one of your creatures, whoever cast it. */
  M.aimed = function (s, p) { aimed(s, p); };
  function aimed(s, p) { if (p && isC(p)) s.bf.slice().forEach(function (w) { if (C[w.k].onAim) C[w.k].onAim(s, w, p); }); }

  function tutorDone(s, k) { var i = s.lib.indexOf(k); if (i >= 0) { s.lib.splice(i, 1); s.kt = Math.min(s.kt, s.lib.length - i); s.kb = Math.min(s.kb, i); } return i >= 0; }
  M.takeFromLib = tutorDone;

  // ---- combat
  function attack(s, as) {
    if (s.fi) { var due = M.atkCost(s, as); if (due) { pay(s, M.cost('{' + due + '}')); say(s, 'You pay ' + due + ' to attack.'); as = as.filter(function (a) { return !byId(s, a[0]).tp; }); } }
    s.atk = as.map(function (a) { return a.slice(); }); s.went = 1; emptyPool(s);
    s.atk.forEach(function (a) { var p = byId(s, a[0]); if (!(kws(s, p) & 16)) tapIt(s, p); });
    say(s, 'You attack: ' + attackText(s, s.atk) + '.');
    s.atk.slice().forEach(function (a) { var p = byId(s, a[0]); if (p && (C[p.k].onAtk || p.cp)) (p.cp ? M.CARDS[p.o] : C[p.k]).onAtk(s, p, a[1]); if (p && p.cp && C[p.k].onAtk && p.k !== p.o) C[p.k].onAtk(s, p, a[1]); });
    if (s.atk.length) s.bf.slice().forEach(function (w) { if (C[w.k].onAttack) C[w.k].onAttack(s, w); });
    s.ph = 'cb'; if (s.fi) s.blk = null; // they choose blocks once everything the attack set off is done
  }
  /* What it costs to attack players who have something like Ghostly Prison. */
  M.atkCost = function (s, as) { var n = 0; if (s.fi) as.forEach(function (a) { n += M.F.tax(s, a[1]); }); return n; };
  M.canPayAttack = function (s, as) { var n = M.atkCost(s, as); return !n || canPay(s, M.cost('{' + n + '}')); };
  /* Damage from your attackers lands on the players. */
  function landHits(s, hits) {
    var v = vor(s), o; hits.forEach(function (h) {
      o = s.opp[h.o]; if (h.inf) { o.p += h.n * v; } else if (s.fi) M.F.lose(s, h.o, h.n); else o.l -= h.n; if ((h.p.o === undefined ? h.p.k : h.p.o) === M.DECKS[s.deck].cmd && !isTok(h.p)) o.cd += h.n;
      if (h.tox) o.p += h.tox * v; if (h.ll) life(s, h.n); if (s.mon === h.o + 2) { s.mon = 1; say(s, 'You\'re the monarch now.'); }
    });
    s.opp.forEach(function (x) { checkOut(s, x); });
  }
  /* Then everything that happens because of it, poison first so proliferate counts it. */
  function hitTriggers(s, hits, watch) {
    if (!hits.length) return; for (var pass = 0; pass < 2 && s.over <= 0; pass++) {
      hits.forEach(function (h) { watch.forEach(function (w) { var d = C[w.k]; if (d.onHit && (d.late ? 1 : 0) === pass) d.onHit(s, w, h); }); });
      if (pass === 1) watch.forEach(function (w) { var d = C[w.k]; if (d.onHits) d.onHits(s, w, hits); });
    }
  }
  M.landHits = landHits; M.hitTriggers = hitTriggers;
  function damage(s) {
    var there = s.opp.map(function (x) { return !x.out; }), any = false, double = s.atk.some(function (a) { var p = byId(s, a[0]); return p && (kws(s, p) & 6144); });
    if (s.fi) { any = s.atk.length > 0; if (!s.blk) M.F.theyBlock(s); M.F.yourDamage(s); s.blk = null; }
    else for (var step = double ? 0 : 1; step < 2 && s.over <= 0; step++) {
      var hits = [];
      s.atk.forEach(function (a) {
        var p = byId(s, a[0]); if (!p || s.opp[a[1]].out) return; var kk = kws(s, p), n = power(s, p); if (n <= 0) return;
        if (double && (step === 0 ? !(kk & 6144) : (kk & 4096) && !(kk & 2048))) return;
        hits.push({ p: p, o: a[1], n: n, dt: M.atkDT(s, p), inf: (kk & 2) ? 1 : 0, tox: C[p.k].tox, tr: (kk & 4) ? 1 : 0, ll: (kk & 8192) ? 1 : 0, dino: isDino(p) });
      });
      if (!hits.length) continue; any = true; landHits(s, hits); hitTriggers(s, hits, s.bf.slice());
    }
    if (any) say(s, 'After the attack: ' + s.opp.map(function (x, q) { return M.OPP[q] + (there[q] && !x.out ? (M.DECKS[s.deck].goal === 'poison' ? ' ' + x.p + ' poison' : ' ' + x.l + ' life') : ' out'); }).join(', ') + '.');
    s.bf.slice().forEach(function (p) { if (p.my) leave(s, p, 'exile'); }); // copies made for this attack go away
    s.atk = null; emptyPool(s); s.ph = 'm2';
  }

  // ---- turns
  function startTurn(s) {
    s.turn++; s.ph = 'up'; s.ld = 0; s.lg = 0; s.went = 0; s.rev = 0; s.dr = []; s.sc = 0; s.tide = 0; s.used = []; s.nomax = 0; s.oi = 0; s.atk = null; emptyPool(s); clearEOT(s); if (s.fi) { s.act = -1; s.inc = null; s.blk = null; s.fst = 0; M.F.newTurn(s); M.F.untapStep(s, -1); }
    if (s.gone && s.gone.length) { s.bf = s.gone.concat(s.bf); s.gone = []; say(s, 'Everything you had is back.'); }
    s.bf.forEach(function (p) { if (p.st) { if (p.tp) p.st--; else p.tp = 0; } else p.tp = 0; p.sk = 0; if (C[p.k].ty & 64) p.st = 0; if (p.sh === 1) p.sh = 0; });
    say(s, '— Turn ' + s.turn + (s.xn ? ', extra turn' : '') + ' —');
  }
  M.clearEOT = clearEOT;
  function clearEOT(s) {
    s.pm = 0;
    s.bf.forEach(function (p) { p.pw = 0; p.tg = 0; p.kw = 0; p.qr = 0; if (p.an !== 99) p.an = 0; p.dm = 0; });
    s.opp.forEach(function (o) { o.bf.forEach(function (p) { p.pw = 0; p.tg = 0; p.kw = 0; p.dm = 0; p.dk = 0; }); });
    s.bf.slice().forEach(function (q) { var p = q.at && byId(s, q.at); if (p && !isC(p) && !C[q.k].onLandA) { if (C[q.k].aura) leave(s, q, 'grave'); else q.at = 0; } }); // a land that stops being a creature
  }
  /* What the three opponents have, by round. They never attack, block or answer. */
  var CR = [[2, 3, 5, 7], [2, 4, 6], [3, 5, 8]], AR = [1, 2, 3];
  /* One opponent's turn. Each is a turn of its own, for cards that count what happens in a turn. s.oi: how many are still to come. */
  function theirTurn(s) {
    var i = 3 - s.oi--, o = s.opp[i], n = 0, q; if (o.out) return; for (q = 0; q < i; q++) if (!s.opp[q].out) n++;
    s.dr = []; s.sc = 0; s.tide = 0; s.used = []; s.lg = 0; clearEOT(s); if (CR[i].indexOf(s.rd) >= 0) enterFoe(s, i, M.K['Plain creature']); if (AR[i] === s.rd) enterFoe(s, i, M.K['Plain artifact']);
    s.bf.slice().forEach(function (p) { if (C[p.k].onOthers && s.bf.indexOf(p) >= 0) C[p.k].onOthers(s, p, n, alive(s)); }); M.theirEnd(s, i);
    for (q = i + 1; q < 3; q++) if (!s.opp[q].out) return; trouble(s); // whatever goes wrong comes in the last one's turn
  }
  /* The end of an opponent's turn: your cards that care, and the monarch draws. */
  M.theirEnd = function (s, i) { s.bf.slice().forEach(function (p) { var f = C[p.k].onTheirEnd; if (f && s.bf.indexOf(p) >= 0 && !s.over) f(s, p); }); if (s.mon === i + 2) { if (s.opp[i].out) s.mon = 1; else if (s.fi) M.F.api.draw(s, i, 1); } };
  /* An Aura that makes it cost more to aim at. The app treats that as safe from their spells, like ward printed on a card. */
  M.warded = function (s, p) { return !p.w && s.bf.some(function (q) { return q.at === p.i && C[q.k].gward; }); };
  /* What color their spell is, for protection. */
  var SCOL = { 'Swords to Plowshares': 1, 'Path to Exile': 1, 'Infernal Grasp': 4, 'Terminate': 12, 'Beast Within': 16, 'Assassin\'s Trophy': 20, 'Disenchant': 1, 'Vandalblast': 8, 'Nature\'s Claim': 16 };
  M.spellCol = function (x) { return x.c !== undefined && C[x.c] ? C[x.c].col : SCOL[x.n] || 0; };
  function trouble(s) {
    if (!s.tr || s.rd < 3) return;
    s.saw++; // whether something happens is news to the player
    // every player still in adds to the danger, and each spell can be used once a game: only one copy is allowed in a deck
    var r = rnd(s), n = alive(s), one = 0.0735 * n, all = 0.05 * s.opp.filter(function (o, q) { return !o.out && SPELLS.slice(0, 11).some(function (x) { return x.all && x.who === q; }); }).length;
    var left = function (f) { return SPELLS.slice(0, 11).map(function (x, q) { return q; }).filter(function (q) { var x = SPELLS[q]; return !(s.sp & (1 << q)) && !s.opp[x.who].out && f(x); }); }, pick;
    var gear = s.bf.filter(function (p) { return C[p.k].engine && (C[p.k].ty & 4); });
    if (gear.length && rnd(s) < 0.035 * n) {
      pick = left(function (x) { return x.art; }); if (pick.length) { pick = pick[Math.floor(rnd(s) * pick.length)]; var gt = gear[Math.floor(rnd(s) * gear.length)]; s.sp |= 1 << pick; s.pend.push({ k: 'respond', ev: 'art', sp: pick, tg: gt.i, who: SPELLS[pick].who }); say(s, M.OPP[SPELLS[pick].who] + ' casts ' + SPELLS[pick].n + ' on ' + C[gt.k].n + '.'); return; }
    }
    if (r < one) {
      var t = null, best = -1; myCreatures(s).forEach(function (p) {
        if (hexed(s, p) || p.an || C[p.k].ward || M.warded(s, p)) return; var v = (p.o === undefined ? p.k : p.o) === M.DECKS[s.deck].cmd ? 99 : C[p.k].c.tot + power(s, p) / 10; if (v > best) { best = v; t = p; }
      });
      if (!t) return; pick = left(function (x) { return !x.all && !x.art && (x.exile || !(kws(s, t) & 32)) && !guarded(s, t, x.who); }); if (!pick.length) return; pick = pick[Math.floor(rnd(s) * pick.length)];
      s.sp |= 1 << pick; say(s, M.OPP[SPELLS[pick].who] + ' casts ' + SPELLS[pick].n + ' on ' + C[t.k].n + '.'); aimed(s, t); s.pend.push({ k: 'respond', ev: 'spot', sp: pick, tg: t.i, who: SPELLS[pick].who });
    } else if (r < one + all && myCreatures(s).length >= 2) {
      pick = left(function (x) { return x.all; }); if (!pick.length) return; pick = pick[Math.floor(rnd(s) * pick.length)];
      s.sp |= 1 << pick; s.pend.push({ k: 'respond', ev: 'wrath', sp: pick, who: SPELLS[pick].who }); say(s, M.OPP[SPELLS[pick].who] + ' casts ' + SPELLS[pick].n + '.');
    }
  }
  /* What the opponents have. Ann is white and blue, Bob black and red, Cal black and green. */
  var SPELLS = M.SPELLS = [
    { n: 'Swords to Plowshares', mv: 1, who: 0, exile: 1, then: 'life', t: 'It would be exiled, and you\'d gain life equal to its power.' }, { n: 'Path to Exile', mv: 1, who: 0, exile: 1, then: 'land', t: 'It would be exiled, and you\'d get a basic land from your library, tapped.' },
    { n: 'Infernal Grasp', mv: 2, who: 1, then: 'grasp', t: 'It would be destroyed.' }, { n: 'Terminate', mv: 2, who: 1, t: 'It would be destroyed.' },
    { n: 'Beast Within', mv: 3, who: 2, then: 'beast', t: 'It would be destroyed, and you\'d get a 3/3 Beast.' }, { n: 'Assassin\'s Trophy', mv: 2, who: 2, then: 'ready', t: 'It would be destroyed, and you\'d get a basic land from your library.' },
    { n: 'Wrath of God', mv: 4, who: 0, all: 1, t: 'Every creature would be destroyed.' }, { n: 'Damnation', mv: 4, who: 1, all: 1, t: 'Every creature would be destroyed.' },
    { n: 'Disenchant', mv: 2, who: 0, art: 1, t: 'It would be destroyed.' }, { n: 'Vandalblast', mv: 1, who: 1, art: 1, t: 'It would be destroyed.' }, { n: 'Nature\'s Claim', mv: 1, who: 2, art: 1, t: 'It would be destroyed, and you\'d gain 4 life.' }];
  function spellOf(e) { return SPELLS[e.sp !== undefined ? e.sp : e.ev === 'wrath' ? 6 : 0]; }
  function troubleHits(s, e) {
    var x = spellOf(e); if (s.fi) {
      if (e.stop) { say(s, x.n + (e.back ? ' goes back to hand.' : ' is stopped.')); M.F.stopped(s, e, e.back); return; } if (e.ev === 'big') { M.F.resolve(s, e.who, e.c, e.x); return; } if (e.ev === 'wrath') { M.F.wipe(s, e.who, e.c); return; }
      if (e.ev === 'ctr') { (UNDER || s.pend).forEach(function (z) { if ((z.k === 'spell' ? z.id : z.k === 'stack' ? z.e.id : 0) === e.hits) { if (z.k === 'stack') { var y = z.e; delete z.e; Object.assign(z, y); } z.k = 'spell'; z.fz = 1; } }); if (x.n === 'Arcane Denial') { s.owe += 2; M.F.api.draw(s, e.who, 1); } return; }
    }
    if (e.ev === 'wrath' && e.stop) { say(s, x.n + ' is stopped.'); return; } if (e.ev === 'wrath') { killFoes(s, foes(s, isC), 'destroy'); myCreatures(s).forEach(function (q) { if (s.bf.indexOf(q) >= 0) destroy(s, q); }); return; }
    var p = byId(s, e.tg); if (!p || e.stop || hexed(s, p) || (s.pm && isC(p) && (s.pm & M.spellCol(x)))) { say(s, x.n + (e.stop ? ' is stopped.' : ' does nothing.')); return; }
    var from = s.pend.length;
    if (x.art) { if (destroy(s, p) && x.who === 2) life(s, 4); return; } var was = Math.max(0, power(s, p)), mv = C[p.k].c.tot; if (x.shrink) { mv = e.amt; p.pw -= mv; p.tg -= mv; M.fallAll(s); return; }
    if (x.exile) { say(s, C[p.k].n + ' is exiled.'); if (x.then === 'life') life(s, power(s, p)); leave(s, p, 'exile'); } else destroy(s, p); void was;
    if (x.then === 'grasp') hurt(s, s.opp[e.who], 2); if (x.then === 'feed') hurt(s, s.opp[e.who], mv); if (x.then === 'gift') { say(s, 'You get a 3/3 Elephant.'); enter(s, [M.K.Elephant]); }
    if (x.then === 'apparition') { var src = M.ref(s, 'x' + e.src); if (src) { src.n = mv; src.st = 1; } }
    if (x.then === 'beast') { say(s, 'You get a 3/3 Beast.'); enter(s, [M.K.Beast]); }
    if (x.then === 'land' || x.then === 'ready') { var rest = s.pend.splice(from); M.search(s, { to: x.then === 'land' ? 'bft' : 'bf', left: 1, ok: 'basic', auto: 1, may: 1, ask: x.n + ': which basic land do you get?' }); s.pend = s.pend.concat(rest); } // before anything that waits for your creature leaving
  }
  M.troubleHits = troubleHits;
  /* Things waiting to happen are kept in line in s.pend. Most need an answer; the ones marked auto don't. What one of them
     sets off goes in front of the rest, as on the stack. s.later holds what has to wait until the current effect is finished. */
  var UNDER = null; // what waits below the thing being settled
  function settle(s, a) { var e = s.pend[0], rest = s.pend.slice(1), P = M.PEND[e.k]; s.pend = []; UNDER = rest; P.go(s, e, a || {}); UNDER = null; s.pend = s.pend.concat(s.later || [], rest); s.later = []; }
  /* Some questions answer themselves (nothing to choose). skip does the work and says so. */
  function skipped(s) { var e = s.pend[0], rest = s.pend.slice(1), P = M.PEND[e.k]; if (!P.skip) return false; s.pend = []; UNDER = rest; var done = P.skip(s, e); UNDER = null; if (!done) { s.pend = [e].concat(rest); return false; } s.pend = s.pend.concat(s.later || [], rest); s.later = []; return true; }
  /* An opponent's spell that is still waiting to happen, under whatever is being settled now. */
  M.theirSpell = function (s) { return (UNDER || s.pend.slice(1)).filter(function (e) { return e.k === 'respond' && !e.stop; })[0]; };
  M.canStop = function (s, k, e) { var x = SPELLS[e.sp | 0]; return !x.abil && !x.nostop && C[k].counters(x, s, e); };
  function combatStep(s) { return s.bf.some(function (p) { return C[p.k].onCombat && C[p.k].onCombat(s, p, true); }); }
  /* Moves on by itself until the player has something to decide. */
  function run(s) {
    for (var guard = 0; guard < 600; guard++) {
      if (s.later && s.later.length) { s.pend = s.pend.concat(s.later); s.later = []; }
      if (s.over) break; for (var q = 0; q < s.bf.length; q++) if (s.bf[q].dm || s.bf[q].m || s.bf[q].tg < 0) { fall(s); break; }
      if (s.fi) { fallFoes(s); if (s.over) break; }
      if (s.pend.length) { var P = M.PEND[s.pend[0].k]; if (P.auto) { settle(s); continue; } if (skipped(s)) continue; break; }
      if (s.ph === 'up') { s.ph = 'dr'; if (s.fi) M.F.upkeep(s); if (s.owe) { draw(s, s.owe, 'Arcane Denial'); s.owe = 0; } s.bf.slice().forEach(function (p) { if (C[p.k].onUp) C[p.k].onUp(s, p); }); }
      else if (s.ph === 'dr') { s.ph = 'pm'; draw(s, 1); s.bf.slice().forEach(function (p) { if (C[p.k].onDraw) C[p.k].onDraw(s, p); }); }
      else if (s.ph === 'pm') { s.ph = 'm1'; emptyPool(s); if (s.md) { s.pool[5] += s.md; say(s, 'Mana Drain adds ' + s.md + ' mana.'); s.md = 0; } s.bf.slice().forEach(function (p) { if (C[p.k].onMain) C[p.k].onMain(s, p); }); }
      else if (s.ph === 'bc') { s.ph = 'da'; emptyPool(s); s.bf.slice().forEach(function (p) { if (C[p.k].onCombat) C[p.k].onCombat(s, p); }); }
      else if (s.ph === 'cb') { if (s.fi && !s.blk) { M.F.theyBlock(s); continue; } if (s.fi ? !s.fast : rushes(s).length) break; damage(s); }
      else if (s.ph === 'e1') { s.ph = 'e2'; s.bf.slice().forEach(function (p) { if (C[p.k].onEnd) C[p.k].onEnd(s, p); }); if (s.mon === 1) draw(s, 1, 'you\'re the monarch'); }
      else if (s.ph === 'e2') {
        clearEOT(s); if (s.fi) fallFoes(s);
        if (s.hand.length > 7 && !s.nomax && !s.bf.some(function (p) { return C[p.k].noMax; })) { s.pend.push({ k: 'discard' }); continue; }
        emptyPool(s); if (s.imp && s.imp.length) { s.exile = s.exile.concat(s.imp); s.imp = []; }
        if (s.xt > 0) { s.xt--; s.xn = (s.xn | 0) + 1; s.ph = 'xt'; if (s.fast && M.loop && M.loop(s)) win(s, ''); } else { s.xn = 0; s.ph = 'ot'; s.rd++; s.oi = 3; }
      }
      else if (s.ph === 'ot' && s.oi > 0) { if (s.fi) { s.saw++; M.F.step(s); } else theirTurn(s); }
      else break;
    }
    // Elven Chorus: you always know your top card
    if (!s.over && s.kt === 0 && s.lib.length && s.bf.some(function (p) { return C[p.k].peek; })) { s.kt = 1; s.saw++; }
  }
  M.settle = settle;

  // ---- what you are allowed to do
  function rushes(s) {
    var out = [];
    uniq(s.hand).forEach(function (k) { var h = C[k].hab; if (h && h.rush && canPay(s, h.c)) s.atk.forEach(function (a) { out.push({ t: 'hab', k: k, tg: a[0] }); }); });
    return out;
  }
  function uniq(a) { var o = []; for (var i = 0; i < a.length; i++) if (o.indexOf(a[i]) < 0) o.push(a[i]); return o; }
  M.uniq = uniq;
  /* What it costs right now. a: the action, for spells with more than one way to pay. from 'k' is a copy made by Kefnet. */
  function castCost(s, k, from, a) {
    var d = C[k], c = d.c, less = 0, i, w; if (from === 'free') return M.cost(''); if (a && a.dh !== undefined) c = M.cost(''); else if (d.free && d.free(s, a)) return M.cost(''); else if (a && a.alt && d.alts) c = d.alts[a.alt]; if (from === 'm' && d.mir) c = d.mir; if (from === 'f' && d.fcost) c = d.fcost;
    if (from === 'c' && s.tax) less -= 2 * s.tax; if (from === 'k') less += 2; if (d.less) less += d.less(s);
    for (i = 0; i < s.bf.length; i++) { w = C[s.bf[i].k]; if (w.cheaper) less += w.cheaper(d, s); }
    var xs = c.x && a ? (a.x | 0) * (d.xx || 1) : 0; if (!less && !xs) return c; var g = Math.max(0, c.g + xs - less) - (c.x && a ? a.h | 0 : 0); return g === c.g ? c : { g: g, pips: c.pips, tot: c.tot - c.g + g, x: c.x, str: c.str, hy: c.hy }; // X counts before anything makes it cheaper; what your artifacts pay (h) comes off last
  }
  M.castCost = castCost;
  /* Every way to cast it: targets are ids of your cards, or 'o0'..'o2' for something an opponent has. */
  function ways(s, k, from) { var d = C[k]; return (d.opts ? d.opts(s, from) : [{}]); }
  M.ways = ways;
  function castable(s, k, from, out, instOnly) {
    var d = C[k]; if (d.ty & 1) return;
    var fast = (d.ty & 16) || (d.kw & 1024); if (instOnly && !fast) return;
    if (from === 't' && !(d.ty & 2)) return; if (d.needs && !d.needs(s)) return;
    var base = { t: 'cast', k: k, f: from }, plainOk = null;
    ways(s, k, from).forEach(function (o) {
      var a = Object.assign({}, base, o); if (a.alt || a.x || (d.free && d.freeWay)) { if (!canPay(s, castCost(s, k, from, a), 0, 0, d)) return; } else { if (plainOk === null) plainOk = canPay(s, castCost(s, k, from, a), 0, 0, d); if (!plainOk) return; } out.push(a);
    });
    // Dream Halls: discard a card of the same colour instead
    if (d.col && from !== 'm' && from !== 'f' && s.bf.some(function (p) { return C[p.k].halls; }) && (!s.tax || from !== 'c' || canPay(s, castCost(s, k, from, { dh: -1 }), 0, 0, d))) uniq(s.hand).forEach(function (h) { if ((C[h].col & d.col) && (h !== k || from !== 'h' || s.hand.filter(function (z) { return z === k; }).length > 1)) ways(s, k, from).forEach(function (o) { if (!o.alt && !o.x && o.pitch === undefined) out.push(Object.assign({}, base, o, { dh: h })); }); });
  }
  M.castable = castable;
  function abilities(s, p, out, instOnly) {
    var d = C[p.k];
    (d.ab || []).forEach(function (a, i) {
      if (a.sorc && instOnly) return; if (a.tap && p.tp) return; if (a.tap && isC(p) && !ready(s, p)) return;
      if (a.ok && !a.ok(s, p)) return; if (a.life && s.life <= a.life) return;
      if (a.x) { for (var x = a.x0 === undefined ? 1 : a.x0; x <= 20 && canPay(s, a.c, p.i, x); x++) (a.opts ? a.opts(s, p, x) : [{}]).forEach(function (o) { out.push(Object.assign({ t: 'ab', p: p.i, a: i, x: x }, o)); }); return; }
      if (!canPay(s, a.c, a.tap || a.self ? p.i : 0, 0, d.dino ? { dino: true, abil: true } : null)) return;
      (a.opts ? a.opts(s, p) : [{}]).forEach(function (o) { out.push(Object.assign({ t: 'ab', p: p.i, a: i }, o)); });
    });
  }
  /* Nobody is ever forced to pay for an attack, so a creature that has to attack may stay home if every player left costs mana. */
  M.mustAttack = function (s) { if (s.fi && !s.opp.some(function (o, j) { return !o.out && !M.F.tax(s, j); })) return []; return s.bf.filter(function (p) { return C[p.k].must && canAttack(s, p); }); };
  function handUse(k) { return C[k].dino ? { dino: true, abil: true } : null; } // Secluded Courtyard pays for a Dinosaur's ability from hand too
  function landWays(k) { return C[k].shock ? [{ pay: 1 }, { pay: 0 }] : [{}]; }
  /* Every legal choice right now. Attacks are listed as one entry with the creatures that may attack. */
  M.legal = function (s) {
    var out = []; if (s.over) return out;
    if (s.pend.length) return M.choices(s, s.pend[0]);
    if (s.ph === 'mull') return s.mul < 6 ? [{ t: 'keep' }, { t: 'mull' }] : [{ t: 'keep' }];
    if (s.ph === 'cb') { if (s.fi) { uniq(s.hand).forEach(function (k) { if (!C[k].counters) castable(s, k, 'h', out, true); }); s.bf.forEach(function (p) { if (!C[p.k].engine) abilities(s, p, out, true); }); } return rushes(s).concat(out, [{ t: 'dmg' }]); }
    if (s.ph === 'xt') return M.loop && M.loop(s) ? [{ t: 'next' }, { t: 'claim' }] : [{ t: 'next' }];
    if (s.ph === 'da') { var at = s.bf.filter(function (p) { return canAttack(s, p); }), l = at.length && alive(s) ? [{ t: 'atk', can: at.map(function (p) { return p.i; }) }] : []; return M.mustAttack(s).length ? l : l.concat([{ t: 'noatk' }]); }
    var main = s.ph === 'm1' || s.ph === 'm2', hand = uniq(s.hand);
    if (!main && s.ph !== 'ot') return out;
    if (main && (s.ld < 1 || s.ld < 1 + s.bf.filter(function (p) { return C[p.k].extraLand; }).length)) { hand.forEach(function (k) { if (C[k].ty & 1) landWays(k).forEach(function (o) { out.push(Object.assign({ t: 'land', k: k }, o)); }); }); (s.imp || []).forEach(function (k) { if (C[k].ty & 1) landWays(k).forEach(function (o) { out.push(Object.assign({ t: 'land', k: k, f: 'e' }, o)); }); }); }
    hand.forEach(function (k) {
      castable(s, k, 'h', out, !main);
      var h = C[k].hab; if (h && !h.rush && canPay(s, h.cf ? h.cf(s) : h.c, 0, 0, handUse(k))) if ((!h.sorc || main) && !(h.x)) (h.opts ? h.opts(s) : [{}]).forEach(function (o) { out.push(Object.assign({ t: 'hab', k: k }, o)); });
      if (h && h.x) for (var hx = h.x0 === undefined ? 1 : h.x0; hx <= 15 && canPay(s, h.c, 0, hx); hx++) out.push({ t: 'hab', k: k, x: hx });
    });
    if (s.cz && main) castable(s, M.DECKS[s.deck].cmd, 'c', out);
    uniq(s.imp || []).forEach(function (k) { castable(s, k, 'e', out, !main); });
    if (main) (s.fore || []).forEach(function (x) { if (x[1] < s.turn) castable(s, x[0], 'f', out); });
    if (s.kt > 0 && s.lib.length && s.bf.some(function (p) { return C[p.k].peek; })) castable(s, s.lib[s.lib.length - 1], 't', out, !main);
    s.bf.forEach(function (p) { abilities(s, p, out, !main); });
    if (s.ph === 'm1') { var can = s.bf.filter(function (p) { return canAttack(s, p); }); if (combatStep(s)) out.push({ t: 'combat' }); else if (can.length && alive(s)) out.push({ t: 'atk', can: can.map(function (p) { return p.i; }) }); }
    if (main) { if (!(s.ph === 'm1' && M.mustAttack(s).length)) out.push({ t: 'end' }); } else out.push({ t: 'next' });
    return out;
  };
  /* Options for something waiting on an answer. Cards can add their own kinds through M.PEND. */
  M.PEND = {
    entered: { auto: true, go: function (s, e) { entered(s, e.ids.map(function (i) { return byId(s, i); }).filter(Boolean), e.o); } },
    spell: { auto: true, go: function (s, e) { if (e.fz) { say(s, C[e.c].n + ' is stopped.'); if (!e.copy) bin(s, e.c); return; } finishSpell(s, e.c, e.a, e.f, e.copy); } },
    /* Someone attacks you. A choice is a list of [your blocker, their attacker], or something you do first. */
    block: {
      at: function (s) { return s.inc ? s.inc.a.map(function (i) { return M.ref(s, 'x' + i); }).filter(Boolean) : []; },
      ask: function (s) { return M.OPP[s.inc.i] + ' attacks you.'; },
      tricks: function (s) { var l = [], o = []; uniq(s.hand).forEach(function (k) { if (!C[k].counters) castable(s, k, 'h', l, true); }); if (s.kt > 0 && s.lib.length && s.bf.some(function (p) { return C[p.k].peek; })) castable(s, s.lib[s.lib.length - 1], 't', l, true); s.bf.forEach(function (p) { if (!C[p.k].engine) abilities(s, p, l, true); }); l.forEach(function (a) { o.push({ act: a }); }); return o; },
      opts: function (s) {
        var at = this.at(s), o = [{ bl: [] }], seen = { '[]': 1 }, b = M.F.blocks(s, -1, at), l = [], q = []; function add(x) { var z = JSON.stringify(x.slice().sort()); if (!seen[z]) { seen[z] = 1; o.push({ bl: x }); } }
        for (var i in b) b[i].forEach(function (z) { l.push([z, +i]); }); if (l.length) add(l); at.forEach(function (a) { myCreatures(s).forEach(function (p) { if (M.F.canBlock(s, p, a) && !(kws(s, a) & 65536)) q.push([p.i, a.i]); }); }); q.slice(0, 16).forEach(function (z) { add([z]); });
        q.slice(0, 16).forEach(function (z) { if (l.length && !l.some(function (y) { return y[0] === z[0]; })) add(l.filter(function (y) { return y[1] !== z[1]; }).concat([z])); }); l.forEach(function (z) { if (l.length > 1) add(l.filter(function (y) { return y !== z; })); }); return o.concat(this.tricks(s));
      },
      skip: function (s) { var at = this.at(s); if (!s.inc) return true; if (at.length && (s.bf.some(function (p) { return at.some(function (a) { return M.F.canBlock(s, p, a); }); }) || (s.pend = [{ k: 'block' }], at = this.tricks(s), s.pend = [], at.length))) return false; M.F.fight(s, {}); return true; },
      go: function (s, e, a) { if (a.act) { act(s, a.act); s.pend.push(e); return; } var b = {}; (a.bl || []).forEach(function (x) { (b[x[1]] = b[x[1]] || []).push(x[0]); }); for (var i in b) { var p = M.ref(s, 'x' + i); if (!p || ((kws(s, p) & 65536) && b[i].length < 2)) delete b[i]; } M.F.fight(s, b); },
      lab: function (s, e, a) { if (!a.bl.length) return 'Don\'t block'; return a.bl.map(function (x) { var p = byId(s, x[0]), q = M.ref(s, 'x' + x[1]); return (p ? C[p.k].sn : 'it') + ' blocks ' + (q ? C[q.k].sn : 'it'); }).join(', '); }
    },
    discard: { ask: function () { return 'You have more than seven cards. Choose one to discard.'; }, opts: function (s) { return uniq(s.hand).map(function (k) { return { k: k }; }); }, go: function (s, e, a) { s.hand.splice(s.hand.indexOf(a.k), 1); say(s, 'You discard ' + C[a.k].n + '.'); bin(s, a.k); if (s.fi) M.F.discarded(s, -1); } },
    etb: { auto: true, go: function (s, e) { C[e.c].etb(s, byId(s, e.i) || { i: e.i, k: e.c }, {}); } },
    bottom: { ask: function (s, e) { return 'Choose ' + (e.n > 1 ? e.n + ' cards' : 'a card') + ' to put on the bottom.'; }, opts: function (s) { return uniq(s.hand).map(function (k) { return { k: k }; }); }, go: function (s, e, a) { s.hand.splice(s.hand.indexOf(a.k), 1); s.lib.unshift(a.k); s.kb++; if (e.n > 1) s.pend.unshift({ k: 'bottom', n: e.n - 1 }); else startTurn(s); } },
    respond: {
      ask: function (s, e) { var x = spellOf(e), p = byId(s, e.tg); if (e.ev === 'ctr') return M.OPP[e.who] + ' casts ' + x.n + '. ' + x.t; if (e.ev === 'big') return M.OPP[e.who] + ' casts ' + x.n + '. ' + (x.t || ''); if (x.abil) return M.OPP[e.who] + ' uses ' + x.n + ' on ' + (p ? C[p.k].n : 'a creature') + '. ' + x.t; return M.OPP[e.who] + ' casts ' + x.n + (e.ev === 'wrath' ? '' : ' on ' + (p ? C[p.k].n : 'a creature')) + '. ' + x.t; },
      opts: function (s, e) {
        var out = [{ v: 'pass' }], all = [];
        var x = SPELLS[e.sp | 0], only = e.ev === 'big' || e.ev === 'ctr', any = !x.abil && s.bf.some(function (p) { return C[p.k].anyAnswer; }), t = byId(s, e.tg); // Hullbreaker Horror turns every spell into an answer
        uniq(s.hand).forEach(function (k) { var h = C[k].hab; if (any || C[k].counters || (!only && (C[k].saves || C[k].resp))) castable(s, k, 'h', all, true); if (h && h.saves && t && M.canAim(s, t, true) && canPay(s, h.cf ? h.cf(s) : h.c)) all.push({ t: 'hab', k: k, tg: t.i }); });
        s.bf.forEach(function (p) { if (C[p.k].sacNow && isC(p) && (e.ev === 'wrath' || e.tg === p.i)) abilities(s, p, all, true); if (C[p.k].answers) C[p.k].answers(s, p, all, e); if (any && C[p.k].casts) abilities(s, p, all, true); });
        all = all.filter(function (a) { return a.t !== 'cast' || !C[a.k].counters || (any && a.mode === 2) || M.canStop(s, a.k, e); });
        all.forEach(function (a) { out.push({ act: a }); }); return out;
      },
      go: function (s, e, a) { if (a.v === 'pass') { troubleHits(s, e); return; } var by = a.act.t === 'cast' && C[a.act.k].counters ? a.act.k : a.act.stop; if (by !== undefined) e.stop = 1; if (a.act.to !== undefined) e.tg = a.act.to; act(s, a.act); if (by !== undefined) stopped(s, by, e); s.pend.push(e); }
    }
  };
  /* Their spell e has been answered with the card by. */
  function stopped(s, by, e) { e.stop = 1; if (C[by].takes) e.back = 1; s.pend.push({ k: C[by].takes ? 'taken' : 'countered', c: by, sp: e.sp, who: e.who }); }
  M.stopped = stopped;
  M.PEND.respond.skip = function (s, e) { if (!e.stop) { if (!s.fi) return false; s.pend = [e]; var n = this.opts(s, e).length; s.pend = []; if (n > 1) return false; } troubleHits(s, e); return true; }; // nothing to answer with: it just happens
  M.PEND.countered = { auto: true, go: function (s, e) { s.bf.slice().forEach(function (p) { if (C[p.k].onCounter) C[p.k].onCounter(s, p, e); }); if (C[e.c].onCounterSelf) C[e.c].onCounterSelf(s, e.who === undefined ? M.SPELLS[e.sp | 0] : Object.assign({}, M.SPELLS[e.sp | 0], { who: e.who })); } };
  M.choices = function (s, e) { return M.PEND[e.k].opts(s, e).map(function (o) { return Object.assign({ t: 'ch' }, o); }); };
  M.ask = function (s) { return s.pend.length ? M.PEND[s.pend[0].k].ask(s, s.pend[0]) : ''; };

  // ---- doing it
  function act(s, a) {
    var d, p, i;
    switch (a.t) {
      case 'keep': s.mul = Math.max(0, s.mul); say(s, 'You keep ' + s.hand.map(function (x) { return C[x].n; }).join(', ') + '.'); if (s.mul > 1) s.pend.push({ k: 'bottom', n: s.mul - 1 }); else startTurn(s); break;
      case 'mull': s.mul++; deal(s); break;
      case 'land': if (a.f === 'e') s.imp.splice(s.imp.indexOf(a.k), 1); else s.hand.splice(s.hand.indexOf(a.k), 1); s.ld = (s.ld | 0) + 1; say(s, 'You play ' + C[a.k].n + (a.pay ? ' and pay 2 life' : '') + '.'); if (a.pay) life(s, -2); enter(s, [a.k], { pay: a.pay }); break;
      case 'cast':
        d = C[a.k]; var paid = pay(s, castCost(s, a.k, a.f, a), 0, 0, d);
        if (a.dh !== undefined) { s.hand.splice(s.hand.indexOf(a.dh), 1); say(s, 'You discard ' + C[a.dh].n + ' to Dream Halls.'); bin(s, a.dh); if (s.fi) M.F.discarded(s, -1); }
        if (d.free && d.payFree && d.free(s, a)) d.payFree(s, a);
        if (a.f === 'h' || a.f === 'm') s.hand.splice(s.hand.indexOf(a.k), 1); else if (a.f === 't') { s.lib.pop(); s.kt--; } else if (a.f === 'e') s.imp.splice(s.imp.indexOf(a.k), 1); else if (a.f === 'f') s.fore = s.fore.filter(function (x) { return x[0] !== a.k; }); else if (a.f === 'c') { s.cz = 0; s.tax++; }
        paid.forEach(function (q) { if (C[q.k].onSpent) C[q.k].onSpent(s, q, d); });
        cast(s, a.k, a, a.f, a.f === 'k' ? 1 : 0); break;
      case 'ab':
        p = byId(s, a.p); d = C[p.k].ab[a.a]; pay(s, d.c, d.tap || d.self || d.x ? p.i : 0, a.x, C[p.k].dino && !d.x ? { dino: true, abil: true } : null); if (d.tap) tapIt(s, p); if (d.life) life(s, -d.life);
        say(s, C[p.k].n + ': ' + (typeof d.n === 'function' ? d.n(s, p, a) : d.n) + '.');
        if (d.sac) leave(s, p, 'grave'); d.run(s, p, a); break;
      case 'hab':
        d = C[a.k].hab; pay(s, d.cf ? d.cf(s) : d.c, 0, a.x, handUse(a.k)); s.hand.splice(s.hand.indexOf(a.k), 1); if (!d.aside) s.grave.push(a.k); say(s, d.aside ? 'You set ' + C[a.k].n + ' aside.' : 'You discard ' + C[a.k].n + ' for ' + d.n + '.'); if (s.fi && !d.aside) M.F.discarded(s, -1); d.run(s, a); break;
      case 'tap': p = byId(s, a.p); var so = sources(s).filter(function (x) { return x.p === p; })[0]; i = a.c === undefined ? 31 - Math.clz32(so.m & 31 ? so.m & 31 : so.m) : a.c; tapFor(s, p); if (so.x) { so.x.forEach(function (m) { s.pool[31 - Math.clz32(m)]++; }); so.a -= so.x.length; } s.pool[i] += so.a; break;
      case 'atk': attack(s, a.as); break; case 'combat': s.ph = 'bc'; break; case 'noatk': s.ph = 'm2'; s.went = 1; break;
      case 'dmg': damage(s); break;
      case 'end': s.ph = 'e1'; emptyPool(s); break;
      case 'next': startTurn(s); break; case 'claim': win(s, 'You show the table your loop.'); break;
      case 'ch': settle(s, a); break;
      default: throw new Error('unknown action ' + a.t);
    }
  }
  /* A spell has been cast (or a copy of one). First what that sets off, then the spell itself. f: where it came from. */
  function cast(s, k, a, f, copy) {
    var d = C[k], p = typeof a.tg === 'number' && !d.inGrave ? byId(s, a.tg) : null; s.sc = (s.sc | 0) + 1;
    say(s, 'You cast ' + (copy ? 'a copy of ' : '') + d.n + (p ? ' on ' + C[p.k].n : '') + (a.x ? ', X is ' + a.x : '') + '.');
    s.bf.slice().forEach(function (w) { var x = C[w.k]; if (s.bf.indexOf(w) < 0) return; if ((d.ty & 2) && x.onCastC) x.onCastC(s, w); if (x.onCast) x.onCast(s, w, k, a); });
    if (p) aimed(s, p);
    var e = { k: 'spell', c: k, a: a, f: f, copy: copy ? 1 : 0 }, ct = s.fi && !(s.pend[0] && s.pend[0].k === 'respond') ? M.F.counter(s, k, a) : null; if (s.fi && !ct && M.F.mayCounter(s, k, a)) s.saw++; // that nobody stopped it is news too
    if (ct) { e.id = s.nid++; var ox = s.opp[ct[0]], cc = C[ct[1]]; M.F.api.pay(s, ct[0], cc.c); ox.hand.splice(ox.hand.indexOf(ct[1]), 1); ox.gr.push(ct[1]); say(s, M.OPP[ct[0]] + ' casts ' + cc.n + ' on your ' + d.n + '.'); s.saw++; s.pend.push({ k: 'respond', ev: 'ctr', sp: cc.sp, who: ct[0], hits: e.id }); }
    if ((d.ty & 48) && M.PEND.stack && M.PEND.stack.want(s, e)) { s.pend.push({ k: 'stack', e: e }); return; }
    if (s.pend.length) s.pend.push(e); else finishSpell(s, k, a, f, copy);
  }
  M.cast = cast;
  function finishSpell(s, k, a, f, copy) {
    var d = C[k], p = typeof a.tg === 'number' && !d.inGrave ? byId(s, a.tg) : null;
    if (d.ty & 48) { var gone = typeof a.tg === 'number' && !d.inGrave && !p; if (gone) say(s, d.n + ' has nothing to aim at any more.'); else d.run(s, a, p, f); if (!copy) after(s, k, a); return; }
    if (d.aura && !p) { say(s, d.n + ' has nothing to go on any more.'); bin(s, k); return; }
    var q = enter(s, [k], { cast: 1, hand: f === 'h', alt: a.alt })[0]; if (d.aura) { q.at = a.tg; if (d.onAttach) d.onAttach(s, q, a); }
  }
  function after(s, k, a) { var d = C[k]; if (a.back) s.hand.push(k); else if (d.exiles) s.exile.push(k); else if (d.toLib || d.home) { s.lib.push(k); shuffle(s); } else s.grave.push(k); } // home: back into the library once it has done its work
  M.after = after;
  M.apply = function (s, a) { act(s, a); run(s); return s; };
  M.startTurn = startTurn; M.act = act;

  // ---- a short label for each choice
  M.label = function (s, a) {
    function nm(id) { if (typeof id === 'string') { if (id[0] === 'o') return M.OPP[+id[1]]; var q = M.ref(s, id); return q ? M.OPP[q.w - 1] + '\'s ' + C[q.k].sn : 'it'; } var p = byId(s, id); return p ? C[p.k].n : 'it'; }
    var d;
    switch (a.t) {
      case 'keep': return 'Keep'; case 'mull': return 'New hand';
      case 'land': return 'Play ' + C[a.k].n + (a.pay ? ', pay 2 life' : a.pay === 0 ? ' tapped' : '');
      case 'combat': return 'Go to combat'; case 'noatk': return 'No attack';
      case 'cast': d = C[a.k]; return 'Cast ' + (a.f === 'k' ? 'a copy of ' : '') + d.n + (a.alt && d.altn ? ' ' + d.altn[a.alt] : '') + (a.x ? ', X is ' + a.x : '') + (a.dh !== undefined ? ' by discarding ' + C[a.dh].n : '') + (a.pitch !== undefined && d.pitchn ? ' ' + d.pitchn + ' ' + C[a.pitch].n : '') + (a.back ? ' and ' + (a.dh !== undefined ? 'sacrificing' : 'sacrifice') + ' three Islands' : '') + (a.mode !== undefined && d.modes ? ': ' + d.modes[a.mode] : '') + (a.tg === undefined || a.tg === null ? '' : (d.inGrave ? ', return ' + C[a.tg].n : a.mode !== undefined && d.modes ? ' (' + nm(a.tg) + ')' : ' on ' + nm(a.tg))) + (a.foe === undefined ? '' : ', ' + nm(a.foe));
      case 'ab': d = C[byId(s, a.p) ? byId(s, a.p).k : a.k || 0]; return d.n + ': ' + (typeof d.ab[a.a].n === 'function' ? d.ab[a.a].n(s, byId(s, a.p), a) : d.ab[a.a].n) + (a.tg === undefined || a.tg === null ? '' : ' (' + nm(a.tg) + ')');
      case 'hab': return 'Discard ' + C[a.k].n + ': ' + C[a.k].hab.n + (a.tg === undefined ? '' : ' (' + nm(a.tg) + ')');
      case 'tap': return 'Tap ' + nm(a.p) + ' for mana';
      case 'atk': return a.as ? 'Attack: ' + attackText(s, a.as) : 'Attack';
      case 'dmg': return 'Deal damage'; case 'end': return 'End turn'; case 'claim': return 'Show the loop and win'; case 'next': return s.ph === 'xt' ? 'Take the extra turn' : 'Pass';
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
