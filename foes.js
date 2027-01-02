// The opponents when they fight back: three real 100-card decks, how each plays a turn, and combat in both directions.
// Ann has Millicent's Spirits, Bob has Strefan's Vampires, Cal has Lathril's Elves. s.fi is 1 in these games.
'use strict';
if (typeof require !== 'undefined' && (typeof MTG === 'undefined' || !MTG.FOE_CARDS)) { require('./engine.js'); require('./common.js'); require('./fynn.js'); require('./pantlaza.js'); require('./kefnet.js'); require('./foe-cards.js'); }
(function (M) {
  var K = M.KW, C = M.CARDS, F = M.F = {}, W = 1, U = 2, B = 4, R = 8, G = 16, SPI = 2, VAM = 4, ELF = 8, ME = -1;
  function k(n) { if (M.K[n] === undefined) throw new Error('no card ' + n); return M.K[n]; }
  function say(s, t) { if (s.log) s.log.push(t); }
  M.FOE_CARDS.forEach(function (r) { M.add(r[0], r[1], r[2], r[3], { kw: r[4], foe: 1 }); });
  [['Spirit', 'Spirit', '1/1', K.FLY, W], ['Elf Warrior', 'Elf Warrior', '1/1', 0, G], ['Vampire', 'Vampire', '2/2', K.FLY, B], ['Vampire Knight', 'Vampire', '1/1', K.LL, W | B], ['Elephant', 'Elephant', '3/3', 0, G], ['Illusion', 'Illusion', '0/0', 0, U]].forEach(function (r) { M.add(r[0], '', 'Token Creature — ' + r[1], r[2], { tok: 1, kw: r[3], sn: r[0] === 'Vampire Knight' ? 'Vampire' : r[0] }).col = r[4]; });
  M.add('Spider', '', 'Token Creature — Spider', '1/2', { tok: 1, kw: K.REACH, tx: 'A 1/2 with reach.' }).col = G; M.add('Blood', '', 'Token Artifact — Blood', '', { tok: 1 }); M.add('Clue', '', 'Token Artifact — Clue', '', { tok: 1 }); M.add('Lord of Lineage', '', 'Creature — Vampire', '5/5', { kw: K.FLY, lord: 2, lsub: VAM }).col = B;
  var SPIRIT = k('Spirit'), WARRIOR = k('Elf Warrior'), BLOOD = k('Blood'), CLUE = k('Clue');
  /* What a card does for an opponent. st: what is always true, read by the engine for either side. */
  function fx(n, x, st) { var d = C[k(n)]; d.fx = Object.assign(d.fx || {}, x || {}); if (st) Object.assign(d, st); return d; }

  // ---- looking things up. A player is -1 for you, 0 to 2 for them.
  function bf(s, i) { return i < 0 ? s.bf : s.opp[i].bf; }
  function lifeOf(s, i) { return i < 0 ? s.life : s.opp[i].l; }
  function others(s, i) { var r = [], j; if (i >= 0 && !F.alone) r.push(ME); for (j = 0; j < 3; j++) if (j !== i && !s.opp[j].out) r.push(j); return r; }
  function crs(s, i) { return bf(s, i).filter(M.isCreature); }
  function tribe(s, i, t) { var n = 0, l = bf(s, i); for (var j = 0; j < l.length; j++) if (C[l[j].k].tb & t) n++; return n; }
  function has(s, i, c) { var l = bf(s, i); for (var j = 0; j < l.length; j++) if (l[j].k === c) return l[j]; return null; }
  function on(s, p) { return M.side(s, p).indexOf(p) >= 0; }
  function own(p) { return (p.w | 0) - 1; }
  function nm(i) { return i < 0 ? 'you' : M.OPP[i]; }
  function best(l, f) { var b = null, v = -1e9; for (var i = 0; i < l.length; i++) { var q = f(l[i]); if (q > v) { v = q; b = l[i]; } } return b; }
  F.others = others;
  /* How each of them plays, set by measuring. bold: what they'll risk in an attack. calm: how much danger makes them stay home. */
  F.T = { bold: [0.8, 0.8, 0.8], swarm: [3.5, 3.5, 3.5], calm: [0.65, 0.65, 0.65], hunt: [0.006, 0.006, 0.006], you: { fynn: 1.6, pantlaza: 1.6, kefnet: 3, bumble: 1 } };
  M.foeCmd = function (i) { return k(M.FOE_LISTS[i].cmd); };
  var LISTS = [0, 1, 2].map(function (i) { var o = []; M.FOE_LISTS[i].l.forEach(function (x) { if (typeof x === 'string') o.push(k(x)); else for (var j = 0; j < x[1]; j++) o.push(k(x[0])); }); if (o.length !== 99) throw new Error('deck ' + i + ' has ' + o.length); return o; });
  F.LISTS = LISTS;

  // ---- starting a game: seven cards each, and a new hand if it has too few or too many lands
  F.setup = function (s) {
    s.fi = 1; s.fst = 0; s.lt = [0, 0, 0, 0]; s.cdt = [0, 0, 0]; s.fog = 0; s.blk = null;
    s.opp.forEach(function (o, i) { for (var t = 0; t < 4; t++) { o.lib = LISTS[i].slice(); o.hand = []; for (var j = 0; j < 7 - (t > 1 ? t - 1 : 0); j++) o.hand.push(pull(s, o)); var n = o.hand.filter(function (c) { return C[c].ty & 1; }).length; if (n > 2 && n < 6) break; } });
  };
  /* A game against one of them: the other two aren't there. */
  F.solo = function (s, i, life) { s.opp.forEach(function (o, j) { if (j === i) { if (life) o.l = life; return; } o.out = 99; o.hand = []; o.lib = []; o.bf = []; }); };
  /* How gentle they are (s.ez). 1: one card a turn, no board clears, nothing is stopped. 2: they also leave your cards alone and only start attacking later, a creature or two at a time. */
  function gentle(s, i) { return s.ez && s.opp[i].used.indexOf(-1) >= 0; }
  /* Their library is a bag: every draw is random, so nobody can know what comes. */
  function pull(s, o) { var j = Math.floor(M.rnd(s) * o.lib.length), c = o.lib[j]; o.lib[j] = o.lib[o.lib.length - 1]; o.lib.pop(); return c; }
  /* You don't know their hands: deal them again from what you haven't seen. */
  F.reshuffle = function (s) { s.opp.forEach(function (o) { var n = o.hand.length; if (!n) return; o.lib = o.lib.concat(o.hand); o.hand = []; while (n--) o.hand.push(pull(s, o)); }); };
  function draw(s, i, n) {
    if (i < 0) { M.draw(s, n); return; } var o = s.opp[i]; if (n > 1 && s.bf.some(function (p) { return C[p.k].alms; })) { n = 1; M.draw(s, 1, 'Alms Collector'); }
    for (; n > 0 && o.lib.length; n--) { o.hand.push(pull(s, o)); o.dr++; if (o.dr === 2) { var w = has(s, i, INVEST); if (w) F.tok(s, i, SPIRIT, 1); } if (M.theyDrew) M.theyDrew(s, i); }
  }
  var INVEST = k('Ethereal Investigator');

  // ---- life
  /* Someone loses life, by damage or otherwise. */
  function lose(s, j, n) {
    if (n <= 0 || s.over || (j >= 0 && s.opp[j].out)) return 0; var i, a = s.act;
    if (a >= 0 && a !== j && has(s, a, LETTER)) n *= 2; s.lt[j + 1] += n;
    if (j < 0) { s.life -= n; if (s.life <= 0) { s.over = -1; say(s, 'You ran out of life.'); return n; } } else { s.opp[j].l -= n; M.checkOut(s, s.opp[j]); }
    for (i = 0; i < 3; i++) if (i !== j && !s.opp[i].out && has(s, i, CONQ)) s.opp[i].l += n;
    return n;
  }
  F.lose = lose; var LETTER = k('Bloodletter of Aclazotz'), CONQ = k('Bloodthirsty Conqueror');
  function gain(s, i, n) { if (n > 0) { if (i < 0) M.gain(s, n); else s.opp[i].l += n; } }
  function eachLoses(s, i, n) { return others(s, i).reduce(function (z, j) { return z + lose(s, j, n); }, 0); }
  /* How dangerous a player looks: what is in play, and how healthy they are. */
  function threat(s, j) { var v = 0; bf(s, j).forEach(function (p) { if (!(C[p.k].ty & 1)) v += M.worthOf(s, p); }); return v + lifeOf(s, j) * 0.1; }
  F.threat = threat;
  function victim(s, i) { return best(others(s, i), function (j) { var l = lifeOf(s, j); return threat(s, j) * 0.1 + (l <= 6 ? 9 - l : 0) - l * 0.05 + M.rnd(s); }); }

  // ---- entering and leaving
  F.enter = function (s, i, ks, x) {
    x = x || {}; var o = s.opp[i], late = s.bf.some(function (p) { return C[p.k].slows; });
    var made = ks.map(function (c) { var d = C[c], p = M.enterFoe(s, i, c, x); if (M.isCreature(p) && late) p.tp = 1; if (d.fx && d.fx.tapped && d.fx.tapped(s, o, i)) p.tp = 1; if (x.c) addC(s, p, x.c); if (x.st) p.st = x.st; if (x.kw) p.kw |= x.kw; return p; });
    made.forEach(function (p) { if (!on(s, p)) return; var d = C[p.k], cr = M.isCreature(p), l = o.bf.slice(), w, f; if (d.fx && d.fx.etb) d.fx.etb(s, i, p, x); for (var j = 0; j < l.length; j++) { w = l[j]; f = C[w.k].fx; if (!f) continue; if (cr && f.ent) f.ent(s, i, w, p); if (f.land && (d.ty & 1)) f.land(s, i, w); } if (d.tb & ELF) s.opp.forEach(function (z, q) { if (q !== i && !z.out && has(s, q, VANG)) addC(s, has(s, q, VANG), 1); }); });
    if (made.some(function (p) { return C[p.k].ty & 1; }) && o.gr.indexOf(GHAST) >= 0) { o.gr.splice(o.gr.indexOf(GHAST), 1); if (s.log) say(s, M.OPP[i] + '\'s Bloodghast comes back.'); F.enter(s, i, [GHAST]); }
    return made;
  };
  var VANG = k('Elvish Vanguard'), GHAST = k('Bloodghast'), PROC = k('Anointed Procession');
  F.tok = function (s, i, c, n, x) { if (n <= 0 || s.opp[i].out) return []; if (has(s, i, PROC)) n *= 2; if (s.opp[i].bf.length > 60) return []; var l = []; while (n--) l.push(c); return F.enter(s, i, l, Object.assign({ tok: 1 }, x || {})); };
  /* A basic land for a player whose card was destroyed or exiled that way. */
  F.landFor = function (s, i, tapped) { var o = s.opp[i], j = -1; o.lib.forEach(function (c, q) { if (C[c].basic) j = q; }); if (j < 0) return; var c = o.lib.splice(j, 1)[0]; F.enter(s, i, [c], { tp: tapped ? 1 : 0 }); };
  function addC(s, p, n) { if (p.w && s.bf.some(function (q) { return C[q.k].dbl; })) n = Math.floor(n / 2); p.c += n; if (p.m) { var x = Math.min(p.m, p.c); p.m -= x; p.c -= x; } } // Vorinclex halves theirs
  F.addC = addC; var DROVER = k('Twilight Drover'), SANG = k('Sangromancer');
  /* A creature token left play, anybody's. */
  F.tokGone = function (s) { for (var i = 0; i < 3; i++) { var d = !s.opp[i].out && has(s, i, DROVER); if (d) addC(s, d, 1); } };
  /* Player j discarded a card. */
  F.discarded = function (s, j) { for (var i = 0; i < 3; i++) if (i !== j && !s.opp[i].out && has(s, i, SANG)) gain(s, i, 3); };
  /* One of your creatures entered. */
  F.yours = function (s, p) { if (C[p.k].tb & ELF) for (var i = 0; i < 3; i++) { var v = !s.opp[i].out && has(s, i, VANG); if (v) addC(s, v, 1); } };
  F.left = function (s, p, to) {
    var i = own(p), o = s.opp[i], f = C[p.k].fx, j, q; if (o.out) return;
    void j; void q; if (M.isTok(p) && M.isCreature(p)) F.tokGone(s);
    if (f && f.left) f.left(s, i, p); void to;
  };
  /* Creatures died: everyone who cares hears about each of them, the ones that died at the same moment too. was: the boards just before. */
  F.died = function (s, l, was) {
    l.forEach(function (p) {
      for (var i = 0; i < 3; i++) { if (s.opp[i].out) continue; var b = was[i], mine = own(p) === i; for (var j = 0; j < b.length; j++) { var w = b[j], f = C[w.k].fx; if (f && f.die && (w === p || on(s, w) || l.indexOf(w) >= 0)) f.die(s, i, w, p, mine); } if (mine && p.cl) { p.cl = 0; draw(s, i, 2); } }
    });
  };
  /* One of yours died. */
  F.mineDied = function (s, p) { F.died(s, [p], s.opp.map(function (o) { return o.bf.slice(); })); };
  /* Their answers to a board clear. */
  F.save = function (s, l) {
    for (var i = 0; i < 3; i++) { var o = s.opp[i], v = 0; if (o.out) continue; l.forEach(function (p) { if (own(p) === i) v += M.worthOf(s, p); }); if (v < 9 || l.length < 2) continue; var q = has(s, i, SELF);
      if (q) { M.leaveFoe(s, q, 'grave'); l.splice(l.indexOf(q) < 0 ? l.length : l.indexOf(q), 1); if (s.log) say(s, M.OPP[i] + ' sacrifices Selfless Spirit, so nothing else dies.'); crs(s, i).forEach(function (p) { p.kw |= K.IND; }); }
      else if (canPay(s, i, C[HEROIC].c) && o.hand.length && o.hand.concat(o.lib).indexOf(HEROIC) >= 0) { s.saw++; if (o.hand.indexOf(HEROIC) < 0) continue; pay(s, i, C[HEROIC].c); o.hand.splice(o.hand.indexOf(HEROIC), 1); o.gr.push(HEROIC); if (s.log) say(s, M.OPP[i] + ' answers with Heroic Intervention.'); o.bf.forEach(function (p) { p.kw |= K.IND | K.HEX; }); } }
  };
  var SELF = k('Selfless Spirit'), HEROIC = k('Heroic Intervention');

  // ---- mana. Colors are checked by counting what can make each one.
  function srcs(s, i) { var o = s.opp[i], r = [], j, p, d, f, a; for (j = 0; j < o.bf.length; j++) { p = o.bf[j]; if (p.tp) continue; d = C[p.k]; f = d.fx; if (d.ty & 1) { a = 1; } else { if (!f || !f.m) continue; if ((d.ty & 2) && !M.ready(s, p)) continue; a = typeof f.m[1] === 'function' ? f.m[1](s, i, p) : f.m[1]; if (a <= 0) continue; } r.push({ p: p, a: a, m: f && f.m ? f.m[0] : d.mm || 0, cr: d.ty & 2 ? 1 : 0 }); } return r; }
  function manaOf(s, i) { var n = s.opp[i].fl; srcs(s, i).forEach(function (x) { n += x.a; }); return n; }
  F.manaOf = manaOf;
  function canPay(s, i, c, l) { l = l || srcs(s, i); var n = s.opp[i].fl, j, q, need = c.g; for (q = 0; q < 5; q++) need += c.pips[q]; for (j = 0; j < l.length; j++) n += l[j].a; if (n < need) return false; for (q = 0; q < 5; q++) if (c.pips[q]) { var h = s.opp[i].fl > 1 ? 1 : 0; for (j = 0; j < l.length; j++) if (l[j].m & (1 << q)) h += l[j].a; if (h < c.pips[q]) return false; } return true; }
  function pay(s, i, c) { var o = s.opp[i], need = c.g, q, l = srcs(s, i); for (q = 0; q < 5; q++) need += c.pips[q]; var u = Math.min(need, o.fl); o.fl -= u; need -= u; l.sort(function (a, b) { return a.cr - b.cr || b.a - a.a; }); for (q = 0; q < l.length && need > 0; q++) { if (l[q].a > need && !l[q].cr && l.slice(q + 1).some(function (z) { return !z.cr && z.a <= need; })) continue; l[q].p.tp = 1; if (C[l[q].p.k].fx && C[l[q].p.k].fx.ouch) lose(s, i, 1); need -= l[q].a; } for (q = 0; q < l.length && need > 0; q++) if (!l[q].p.tp) { l[q].p.tp = 1; need -= l[q].a; } if (need < 0) o.fl -= need; }
  function costOf(s, i, c, cz) { var d = C[c], less = 0, o = s.opp[i], j, f; if (cz) less -= 2 * o.tax; if (d.fx && d.fx.less) less += d.fx.less(s, i); for (j = 0; j < o.bf.length; j++) { f = C[o.bf[j].k].fx; if (f && f.cheaper) less += f.cheaper(d); } if (!less) return d.c; return { g: Math.max(0, d.c.g - less), pips: d.c.pips }; }
  F.costOf = costOf;

  // ---- aiming at things
  /* Colors a card is protected from: 31 is all of them. */
  function pro(s, p) { var m = (M.kws(s, p) & K.PRO) ? 31 : 0, l, j; m |= (C[p.k].pro || 0) | (s.pm | 0); if (!p.w) { l = s.bf; for (j = 0; j < l.length; j++) if (l[j].at === p.i && C[l[j].k].proWU) m |= W | U; } return m; }
  F.pro = pro;
  function aimable(s, i, p, col) { if (own(p) === i) return !(M.kws(s, p) & K.SHR); if (p.w ? M.kws(s, p) & (K.HEX | K.SHR) : M.hexed(s, p)) return false; if ((C[p.k].ward || M.warded(s, p)) && !p.w) return false; return !(pro(s, p) & col); }
  /* The best thing to remove, over everybody else's boards. */
  function pickTarget(s, i, f, col) { var l = []; others(s, i).forEach(function (j) { var w = (0.9 + Math.min(0.35, threat(s, j) * 0.004)) * (j < 0 ? 0.6 + 0.4 * F.T.you[s.deck] : 1); bf(s, j).forEach(function (p) { if (!f(p) || !aimable(s, i, p, col)) return; l.push([p, M.worthOf(s, p) * w * (0.92 + 0.16 * M.rnd(s)) + (!p.w && C[p.k].engine ? 4 : 0)]); }); }); return best(l, function (x) { return x[1]; }); }
  /* A spell or ability of theirs hits one card. x: the entry in M.SPELLS. If it's yours you may answer first. */
  function zap(s, i, sp, p, src, amt) {
    var x = M.SPELLS[sp]; if (!p.w && s.ez === 2) return; if (!p.w) { if (s.log) say(s, M.OPP[i] + (x.abil ? ' uses ' : ' casts ') + x.n + ' on ' + C[p.k].n + '.'); if (!x.abil) M.aimed(s, p); s.pend.push({ k: 'respond', ev: M.isCreature(p) ? 'spot' : 'art', sp: sp, tg: p.i, who: i, src: src ? src.i : 0, amt: amt | 0 }); return; }
    if (s.log) say(s, M.OPP[i] + (x.abil ? ' uses ' : ' casts ') + x.n + ' on ' + M.OPP[own(p)] + '\'s ' + C[p.k].sn + '.'); F.zapped(s, i, sp, p, src, amt);
  }
  F.zapped = function (s, i, sp, p, src, amt) {
    var x = M.SPELLS[sp], j = own(p), v = Math.max(0, M.power(s, p)), mv = C[p.k].c.tot;
    if (x.shrink) { p.pw -= amt; p.tg -= amt; M.fallFoes(s); return; }
    M.killFoes(s, [p], x.exile ? 'exile' : x.bounce ? 'hand' : 'destroy');
    if (x.then === 'life') s.opp[j].l += v; if (x.then === 'land') F.landFor(s, j, 1); if (x.then === 'ready') F.landFor(s, j); if (x.then === 'grasp') lose(s, i, 2); if (x.then === 'feed') lose(s, i, mv); if (x.then === 'beast') F.tok(s, j, k('Beast'), 1); if (x.then === 'gift') F.tok(s, j, k('Elephant'), 1);
    if (x.then === 'apparition' && src && on(s, src)) { src.n = mv; src.st = j + 2; }
  };

  // ---- casting
  /* Whatever of yours watches what they cast. */
  function youNotice(s, i, c) {
    for (var j = 0, l = s.bf.slice(); j < l.length; j++) { var n = C[l[j].k].n; if (n === 'Rhystic Study') { if (manaOf(s, i) >= 1 && M.rnd(s) < 0.5) pay(s, i, M.cost('{1}')); else M.mayDraw(s, n); } else if (n === 'Mystic Remora' && !(C[c].ty & 2)) { if (manaOf(s, i) >= 6) pay(s, i, M.cost('{4}')); else M.mayDraw(s, n); } else if (n === 'Lurking Predators') s.pend.push({ k: 'pred' }); }
  }
  function youNoticeUse(s) { s.bf.slice().forEach(function (p) { if (C[p.k].n === 'Runic Armasaur') M.mayDraw(s, 'Runic Armasaur'); }); }
  /* Cast c. from: 'h' their hand, 'c' the command zone. x: the target, how much was paid extra. */
  F.cast = function (s, i, c, from, cost, x) {
    var o = s.opp[i], d = C[c], j, l, f, sp = d.sp; x = x || {}; pay(s, i, cost); if (from === 'c') { o.cz = 0; o.tax++; } else o.hand.splice(o.hand.indexOf(c), 1);
    if (d.ty & 1) return; l = o.bf.slice(); for (j = 0; j < l.length; j++) { f = C[l[j].k].fx; if (f && f.cast) f.cast(s, i, l[j], d, c); }
    youNotice(s, i, c); if (s.over) return; var y = M.SPELLS[sp], e = { k: 'respond', ev: 'big', sp: sp, who: i, c: c, x: x.x || 0, from: from };
    if (x.tg) { if (!(d.ty & 2)) o.gr.push(c); zap(s, i, sp, x.tg); return; }
    if (y.all) { if (s.log) say(s, M.OPP[i] + ' casts ' + d.n + '.'); e.ev = 'wrath'; s.pend.push(e); return; }
    if (s.log) say(s, M.OPP[i] + ' casts ' + d.n + '.');
    if (d.c.tot >= 4 || from === 'c' || y.fin) { if (s.pend.length || answers(s)) { s.pend.push(e); return; } } else if (s.pend.length) { s.pend.push({ k: 'fsp', c: c, i: i, x: x.x || 0 }); return; }
    F.resolve(s, i, c, x.x || 0);
  };
  function answers(s) { return s.hand.some(function (c) { return C[c].counters; }) || s.bf.some(function (p) { return C[p.k].casts || C[p.k].anyAnswer; }); }
  M.PEND.fsp = { auto: true, go: function (s, e) { F.resolve(s, e.i, e.c, e.x); } };
  F.resolve = function (s, i, c, x) { var d = C[c], o = s.opp[i]; if (o.out || s.over) return; if (d.ty & 48) { o.gr.push(c); d.fx.run(s, i, x); return; } var p = F.enter(s, i, [c], { cast: 1, c: x })[0]; void p; };
  /* Your answer worked: the card goes to its owner's graveyard, or back to their hand. */
  F.stopped = function (s, e, back) { var o = s.opp[e.who]; if (!e.c) { if (back && e.sp !== undefined && !M.SPELLS[e.sp].abil) { var j = o.gr.lastIndexOf(M.SPELLS[e.sp].c); if (j >= 0) o.hand.push(o.gr.splice(j, 1)[0]); } return; } if (back) { if (e.from === 'c') o.cz = 1; else o.hand.push(e.c); } else if (e.from === 'c') o.cz = 1; else o.gr.push(e.c); };
  /* A board clear goes off. */
  F.wipe = function (s, i, c) {
    var o = s.opp[i], y = C[c].fx.wipe, all = M.foes(s, M.isCreature), mine = M.myCreatures(s), n; if (s.log) say(s, C[c].n + ' clears the board.'); o.gr.push(c);
    if (y.up) { M.killFoes(s, M.foes(s, function (p) { return own(p) !== i && !(C[p.k].ty & 1); }), 'hand'); s.bf.slice().forEach(function (p) { if (!(C[p.k].ty & 1)) M.leave(s, p, 'hand'); }); return; }
    function out(p) { return !(y.but && (C[p.k].tb & y.but)); } all = all.filter(out); mine = mine.filter(out);
    if (y.shrink) { n = tribe(s, i, VAM); all.concat(mine).forEach(function (p) { p.pw -= n; p.tg -= n; }); M.fallFoes(s); M.fallAll(s); return; }
    if (y.dmg) { M.hitFoes(s, all.map(function (p) { return { p: p, n: y.dmg }; })); M.hitAll(s, mine.map(function (p) { return { p: p, n: y.dmg }; })); if (y.blood) F.tok(s, i, BLOOD, 1); return; }
    M.killFoes(s, all, 'destroy'); mine.forEach(function (p) { if (s.bf.indexOf(p) >= 0) M.destroy(s, p); });
  };
  /* Would they stop this spell of yours? Returns [player, card] or null. */
  /* Could anybody stop it, as far as you can tell? */
  F.mayCounter = function (s, c, x) { if (s.ez) return false; if (s.pend[0] && s.pend[0].k === 'respond' || !stoppable(s, c, x)) return false; var d = C[c]; return s.opp.some(function (o, i) { return !o.out && o.hand.length > 0 && o.hand.concat(o.lib).some(function (q) { var f = C[q].fx; return f && f.stops && !(f.stops === 2 && (d.ty & 2)) && canPay(s, i, C[q].c); }); }); };
  function stoppable(s, c, x) { var d = C[c]; if (d.nocounter || ((d.ty & 2) && s.bf.some(function (p) { return C[p.k].riot; }))) return 0; var v = d.turns ? 9 : d.c.tot + (d.engine ? 2 : 0) + ((x && x.x) | 0) + (c === M.DECKS[s.deck].cmd ? 2 : 0); return v < 4 ? 0 : v; }
  F.counter = function (s, c, x) {
    var d = C[c], v = stoppable(s, c, x); if (!v || s.ez) return null;
    for (var i = 0; i < 3; i++) { var o = s.opp[i]; if (o.out) continue; for (var j = 0; j < o.hand.length; j++) { var q = o.hand[j], f = C[q].fx; if (!f || !f.stops || (f.stops === 2 && (d.ty & 2)) || !canPay(s, i, C[q].c)) continue; if (v >= 5 || M.rnd(s) < 0.35) return [i, q]; } } return null;
  };

  // ---- combat
  function atkKw(s, p) { var m = M.kws(s, p), l = M.side(s, p), t = C[p.k].tb; for (var j = 0; j < l.length; j++) { var a = C[l[j].k].atkw; if (a && (!a[1] || (a[1] & t))) m |= a[0]; } if (!p.w && M.atkDT(s, p)) m |= 1; return m; }
  F.atkKw = atkKw;
  function canBlock(s, b, a) {
    if (b.tp || !M.isCreature(b)) return false; var kb = M.kws(s, b), ka, d = C[b.k]; if (kb & K.NB || (d.cant && !b.w && d.cant(s, b))) return false; ka = M.kws(s, a); if (ka & K.UNB) return false; if ((ka & K.FLY) && !(kb & (K.FLY | K.REACH))) return false; if ((kb & K.FOF) && !(ka & K.FLY)) return false;
    var q = pro(s, a); if (q && (q & (d.col || 0))) return false; d = C[a.k]; if (d.dodge && d.dodge(s, b)) return false; if (!a.w) for (var i = 0; i < s.bf.length; i++) if (C[s.bf[i].k].smallNo && M.power(s, b) < M.power(s, s.bf[i])) return false; return true;
  }
  F.canBlock = canBlock;
  /* Who dies if b blocks a: [a dies, b dies]. */
  function duel(s, a, b) {
    var ka = atkKw(s, a), kb = M.kws(s, b), pa = Math.max(0, M.power(s, a)), pb = Math.max(0, M.power(s, b)), sa = ka & 6144, sb = kb & 6144, colA = C[a.k].col || 0, colB = C[b.k].col || 0;
    if (pro(s, b) & colA) pa = 0; if (pro(s, a) & colB) pb = 0; if (!a.w && DOL(s)) pb = 0;
    var bd = pa > 0 && !(kb & 32) && ((ka & 1) || pa * (ka & 2048 ? 2 : 1) >= M.tough(s, b) - b.dm), ad = pb > 0 && !(ka & 32) && ((kb & 1) || pb >= M.tough(s, a) - a.dm);
    if (bd && ad) { if (sa && !sb && ((ka & 1) || pa >= M.tough(s, b) - b.dm)) ad = false; else if (sb && !sa) bd = false; } return [ad, bd];
  }
  F.duel = duel; function DOL(s) { return s.bf.some(function (p) { return C[p.k].n === 'Dolmen Gate'; }); }
  /* What an unblocked attacker would do to player j, in life. Poison counts four each. */
  function pain(s, a, j) { var n = Math.max(0, M.power(s, a)), kk = atkKw(s, a), v = n; if (kk & 2048) v *= 2; if (!a.w) { var po = 0, d = C[a.k]; if (kk & 2) { po += n; v = 0; } po += d.tox || 0; if ((kk & 1) && n > 0 && s.bf.some(function (p) { return C[p.k].venom; })) po += 2; if (s.bf.some(function (p) { return C[p.k].dbl; })) po *= 2; v += po * 4; } void j; return v; }
  function poisonIn(s, a) { var n = Math.max(0, M.power(s, a)), kk = atkKw(s, a), po = 0; if (a.w || n <= 0) return 0; if (kk & 2) po += n; po += C[a.k].tox || 0; if ((kk & 1) && s.bf.some(function (p) { return C[p.k].venom; })) po += 2; return s.bf.some(function (p) { return C[p.k].dbl; }) ? po * 2 : po; }
  /* Choose blocks for player j. at: the attackers. Returns {attacker number: [blockers]}. bold: how much losing life matters. */
  F.blocks = function (s, j, at) {
    var o = {}, life = lifeOf(s, j), pz = j < 0 ? 0 : s.opp[j].p, free = crs(s, j).filter(function (p) { return !p.tp; }), dmg = 0, po = 0, info = at.map(function (a) { var n = Math.max(0, M.power(s, a)) * (atkKw(s, a) & 2048 ? 2 : 1), p = poisonIn(s, a); if (atkKw(s, a) & 2) n = 0; dmg += n; po += p; return { a: a, v: pain(s, a, j), n: n, p: p, w: M.worthOf(s, a), men: M.kws(s, a) & K.MEN }; });
    if (!free.length) return o; info.sort(function (x, y) { return y.v + y.w * 0.3 - x.v - x.w * 0.3; }); var care = life <= 10 ? 0.9 : life <= 20 ? 0.45 : 0.28;
    function use(x, l) { o[x.a.i] = l.map(function (b) { return b.i; }); l.forEach(function (b) { free.splice(free.indexOf(b), 1); }); if (!(atkKw(s, x.a) & 4)) { dmg -= x.n; po -= x.p; } }
    info.forEach(function (x) { if (x.men) return; var bv = 0.35, bb = null; free.forEach(function (b) { if (!canBlock(s, b, x.a)) return; var d = duel(s, x.a, b), wb = M.worthOf(s, b), v = (d[0] ? x.w : 0) - (d[1] ? wb * (C[b.k].tok ? 0.8 : 1) : 0) + x.v * care * (atkKw(s, x.a) & 4 ? 0.4 : 1) - (C[b.k].fx && C[b.k].fx.stay ? 2 : 0); if (v > bv) { bv = v; bb = b; } }); if (bb) use(x, [bb]); });
    // about to lose: throw anything in the way
    info.forEach(function (x) { if (o[x.a.i] || (dmg < life && pz + po < 10) || !(x.n || x.p)) return; var l = free.filter(function (b) { return canBlock(s, b, x.a); }).sort(function (p, q) { return M.worthOf(s, p) - M.worthOf(s, q); }); if (l.length >= (x.men ? 2 : 1)) use(x, l.slice(0, x.men ? 2 : 1)); });
    return o;
  };
  /* Combat damage is dealt. l: [{p attacker, d the player it attacks, b its blockers}]. who: the attacking player. */
  F.combat = function (s, l, who) {
    F.now = l.map(function (e) { return e.p.i; }); // who is attacking, for cards that ask
    var i, step, double = l.some(function (e) { return [e.p].concat(e.b).some(function (p) { return (e.p === p ? atkKw(s, p) : M.kws(s, p)) & 6144; }); }), beast = s.bf.some(function (p) { return C[p.k].sure; }), dol = who < 0 && DOL(s);
    function off(p) { if (!p.w && beast) return false; return (s.fog & 4) || ((s.fog & 1) && !/Spider/.test(C[p.k].sub)) || ((s.fog & 2) && p.w); }
    function acts(kk) { return !double || (step === 0 ? (kk & 6144) > 0 : !(kk & 4096) || (kk & 2048) > 0); }
    for (step = double ? 0 : 1; step < 2 && s.over <= 0; step++) {
      var hits = [], mine = [], theirs = [], heal = {}, blood = [];
      l.forEach(function (e) {
        var a = e.p, kk = atkKw(s, a), n = Math.max(0, M.power(s, a)), col = C[a.k].col || 0, up = e.b.filter(function (b) { return on(s, b); }); if (!on(s, a)) n = 0; if (e.d >= 0 && s.opp[e.d].out) return;
        if (n && acts(kk) && !off(a)) {
          var left = n, dealt = 0; if (e.b.length) { up.sort(function (x, y) { return M.worthOf(s, y) - M.worthOf(s, x); }).forEach(function (b, q) { var safe = pro(s, b) & col, need = Math.max(1, (kk & 1) ? 1 : M.tough(s, b) - b.dm), g = Math.min(left, q === up.length - 1 && !(kk & 4) ? left : need); if (g <= 0) return; left -= g; if (safe) return; dealt += g; (b.w ? theirs : mine).push({ p: b, n: g, dt: kk & 1, inf: kk & 2 }); }); if (!(kk & 4)) left = 0; }
          if (left > 0) { hits.push({ p: a, o: e.d, n: left, dt: !!(kk & 1), inf: kk & 2 ? 1 : 0, tox: C[a.k].tox, tr: kk & 4 ? 1 : 0, ll: 0, dino: M.isDino(a) }); dealt += left; } if ((kk & 8192) && dealt) heal[own(a)] = (heal[own(a)] || 0) + dealt; if (dealt && C[a.k].fx && C[a.k].fx.dealt) blood.push([a, dealt]);
        }
        up.forEach(function (b) { var kb = M.kws(s, b), m = Math.max(0, M.power(s, b)); if (!m || !acts(kb) || off(b) || !on(s, a) || dol || (pro(s, a) & (C[b.k].col || 0))) return; (a.w ? theirs : mine).push({ p: a, n: m, dt: kb & 1, inf: kb & 2 }); if (kb & 8192) heal[own(b)] = (heal[own(b)] || 0) + m; if (C[b.k].fx && C[b.k].fx.dealt) blood.push([b, m]); });
      });
      var watch = who < 0 ? s.bf.slice() : s.opp[who].bf.slice(); if (who < 0) M.landHits(s, hits);
      else hits.forEach(function (h) { lose(s, h.o, h.n); if (h.p.o === M.foeCmd(who) && !M.isTok(h.p) && h.o < 0) { s.cdt[who] += h.n; if (s.cdt[who] >= 21 && !s.over) { s.over = -1; say(s, 'That was 21 damage from ' + C[h.p.k].sn + ', a commander. You lose.'); } } });
      if (who >= 0 && s.mon) hits.forEach(function (h) { if (s.mon === h.o + 2 && s.mon !== who + 2) { s.mon = who + 2; say(s, M.OPP[who] + ' hits the monarch, and is the monarch now.'); } });
      for (i in heal) gain(s, +i, heal[i]); if (s.over) return;
      var was = s.opp.map(function (o) { return o.bf.slice(); }); void was; if (theirs.length) M.hitFoes(s, theirs); if (mine.length) M.hitAll(s, joined(mine)); blood.forEach(function (x) { C[x[0].k].fx.dealt(s, own(x[0]), x[0], x[1]); });
      if (who < 0) M.hitTriggers(s, hits, watch); else hits.forEach(function (h) { watch.forEach(function (w) { var f = C[w.k].fx; if (f && f.hit) f.hit(s, who, w, h); }); });
    }
  };
  function joined(l) { var o = [], m = {}; l.forEach(function (x) { var q = m[x.p.i]; if (q && !x.inf && !q.inf) { q.n += x.n; q.dt = q.dt || x.dt; } else { q = { p: x.p, n: x.n, dt: x.dt, inf: x.inf }; m[x.p.i] = q; o.push(q); } }); return o; }
  /* You attacked: they choose their blocks. */
  F.theyBlock = function (s) {
    s.blk = {}; for (var j = 0; j < 3; j++) { var at = s.atk.filter(function (a) { return a[1] === j; }).map(function (a) { return M.byId(s, a[0]); }).filter(Boolean); if (!at.length || s.opp[j].out) continue; at.forEach(function (a) { if (M.kws(s, a) & K.FLY) for (var q = 0; q < 3; q++) if (!s.opp[q].out && has(s, q, WINDR)) draw(s, q, 1); });
      var b = F.blocks(s, j, at), kan = has(s, j, KANG); for (var i in b) { s.blk[i] = b[i]; if (kan && b[i].indexOf(kan.i) >= 0) crs(s, j).forEach(function (p) { if (Object.keys(b).some(function (z) { return b[z].indexOf(p.i) >= 0; }) && (M.kws(s, p) & K.FLY)) p.tg += 2; }); } kami(s, j, at, b); }
  };
  var WINDR = k('Windreader Sphinx'), KANG = k('Kangee, Sky Warden'), KAMI = k('Kami of False Hope');
  /* Kami of False Hope stops all combat damage when it would hurt badly. */
  function kami(s, j, at, b) { var q = has(s, j, KAMI), n = 0, po = 0; if (!q) return; at.forEach(function (a) { if (b[a.i]) return; n += Math.max(0, M.power(s, a)); po += poisonIn(s, a); }); if (n < s.opp[j].l * 0.45 && s.opp[j].p + po < 10) return; for (var i in b) b[i] = b[i].filter(function (z) { return z !== q.i; }); M.killFoes(s, [q], 'die'); s.fog |= 4; if (s.log) say(s, M.OPP[j] + ' sacrifices Kami of False Hope. No combat damage this turn.'); }
  F.yourDamage = function (s) { var l = s.atk.map(function (a) { return { p: M.byId(s, a[0]), d: a[1], b: ((s.blk || {})[a[0]] || []).map(function (i) { return M.ref(s, 'x' + i); }).filter(Boolean), was: (s.blk || {})[a[0]] }; }).filter(function (e) { if (e.p && e.was && !e.b.length) e.b = [GONE]; return e.p; }); F.combat(s, l, ME); };
  var GONE = { i: -1, k: SPIRIT, o: SPIRIT, w: 1, kw: 0, bf: 0 }; // was blocked, but the blocker is gone

  // ---- how they attack
  /* What attacking costs because of cards like Ghostly Prison, for each attacker. */
  F.tax = function (s, j) { var n = 0; bf(s, j).forEach(function (p) { n += C[p.k].tax || 0; }); return n; };
  function plan(s, i) {
    var o = s.opp[i], can = o.bf.filter(function (p) { return M.canAttack(s, p) && !(C[p.k].fx && C[p.k].fx.stay) && !(M.kws(s, p) & K.DEF); }), foe = others(s, i), worst = 0, res = null; if (!can.length) return null;
    foe.forEach(function (j) { var n = 0; crs(s, j).forEach(function (p) { n += Math.max(0, M.power(s, p)); }); worst = Math.max(worst, n); });
    foe.forEach(function (j) {
      var bl = crs(s, j).filter(function (p) { return !p.tp; }), tax = F.tax(s, j), budget = tax ? Math.floor(manaOf(s, i) / tax) : 99, life = lifeOf(s, j), all = 0, go = [], e = 0; if (!budget) return;
      can.forEach(function (a) { all += Math.max(0, M.power(s, a)); }); var swarm = can.length > bl.length * 1.6;
      can.forEach(function (a) { var n = Math.max(0, M.power(s, a)), wa = M.worthOf(s, a), risk = 0, open = true, f = C[a.k].fx; if (n <= 0 && !(f && f.atk)) return; if (f && f.m && !swarm && wa < 6) return; bl.forEach(function (b) { if (!canBlock(s, b, a)) return; open = false; var d = duel(s, a, b); if (d[0]) risk = Math.max(risk, wa - (d[1] ? M.worthOf(s, b) : 0)); }); if (!open && (M.kws(s, a) & K.MEN) && bl.length < 2) { open = true; risk = 0; } if (open || risk < F.T.bold[i] || (swarm && risk < F.T.swarm[i])) { go.push(a); e += open ? n : n * (swarm ? 0.55 : 0.4); } });
      var hold = bl.length; var kill = all - can.map(function (a) { return Math.max(0, M.power(s, a)); }).sort(function (x, y) { return y - x; }).slice(0, hold).reduce(function (x, y) { return x + y; }, 0) >= life; if (kill) { go = can.slice(); e = life + 5; }
      // stay home if an attack back could finish us
      if (!kill && worst >= o.l * F.T.calm[i]) { go.sort(function (x, y) { return M.worthOf(s, y) - M.worthOf(s, x); }); go = go.filter(function (a, q) { return (M.kws(s, a) & 16) || q % 2 === 0 && (M.kws(s, a) & K.FLY); }); e *= 0.5; }
      if (go.length > budget) go = go.slice(0, budget); if (!go.length) return; var v = e * (1 + Math.min(0.5, threat(s, j) * F.T.hunt[i])) * (0.75 + 0.5 * M.rnd(s)) * (j < 0 ? F.T.you[s.deck] * (s.ez ? 0.6 : 1) : 1) + (life < 12 ? (12 - life) * 0.4 : 0) - (tax ? go.length * 0.8 : 0); if (!res || v > res.v) res = { v: v, j: j, go: go, tax: tax };
    });
    return res && res.v >= 0.9 ? res : null;
  }
  function attack(s, i) {
    var o = s.opp[i]; if (s.ez === 2 && s.rd < 4) return; var a = plan(s, i); if (!a) return; if (s.ez) a.go = a.go.slice(0, s.ez === 2 ? (s.rd < 7 ? 1 : 2) : 3); var j = a.j, l; if (a.tax) pay(s, i, { g: a.tax * a.go.length, pips: [0, 0, 0, 0, 0] });
    a.go.forEach(function (p) { if (!(M.kws(s, p) & 16)) p.tp = 1; }); s.inc = { i: i, d: j, a: a.go.map(function (p) { return p.i; }) }; if (s.log) say(s, M.OPP[i] + ' attacks ' + nm(j) + ' with ' + M.group(a.go.map(function (p) { return C[p.k].sn; })) + '.');
    a.go.forEach(function (p) { var f = C[p.k].fx; if (f && f.atk) f.atk(s, i, p, j); if (M.kws(s, p) & K.FLY) for (var q = 0; q < 3; q++) if (!s.opp[q].out && has(s, q, WINDR)) draw(s, q, 1); });
    o.bf.slice().forEach(function (w) { var f = C[w.k].fx; if (f && f.atks) f.atks(s, i, w, s.inc.a.map(function (z) { return M.ref(s, 'x' + z); }).filter(Boolean), j); }); if (s.over || (j >= 0 && s.opp[j].out)) { s.inc = null; return; }
    if (j < 0) { s.pend.push({ k: 'block' }); return; }
    l = s.inc.a.map(function (z) { return M.ref(s, 'x' + z); }).filter(Boolean); var b = F.blocks(s, j, l); kami(s, j, l, b); fight(s, b);
  }
  /* The attack in s.inc is fought with these blocks. */
  function fight(s, b) { var c = s.inc; s.inc = null; if (!c) return; var l = c.a.map(function (z) { var p = M.ref(s, 'x' + z), q = (b[z] || []); return { p: p, d: c.d, b: q.map(function (y) { return c.d < 0 ? M.byId(s, y) : M.ref(s, 'x' + y); }).filter(Boolean) }; }).filter(function (e) { return e.p; }); var was = lifeOf(s, c.d); F.combat(s, l, c.i); if (s.log && c.d >= 0 && was > lifeOf(s, c.d)) say(s, M.OPP[c.d] + ' loses ' + (was - lifeOf(s, c.d)) + ' life.'); if (s.log && c.d < 0 && was > s.life) say(s, 'You lose ' + (was - s.life) + ' life.'); }
  F.fight = fight;

  // ---- how good is this position for you? The weights in odds.js were learned from thousands of finished games.
  /* The things that matter, as numbers, at the start of one of your turns. */
  F.view = function (s) {
    var x = [1], my = 0, myP = 0, lands = 0, other = 0, fly = 0, i, p, d, w, n = 0, life = 0, pz = 0, top = 0, all = 0, hit = 0, pzTop = 0, low = 99, eng = 0, cmd = 0, hc = 0, big = 0, P = M.PLAY[s.deck];
    for (i = 0; i < s.bf.length; i++) { p = s.bf[i]; d = C[p.k]; if ((d.ty & 1) && !p.an) { lands++; continue; } if (M.isCreature(p)) { w = M.worthOf(s, p); my += w; n = Math.max(0, M.power(s, p)); myP += n; if (M.kws(s, p) & 131200) fly += n; hc++; } else { other += d.c.tot; if (d.engine) eng++; } if (p.o === M.DECKS[s.deck].cmd) cmd = 1; } n = 0;
    s.opp.forEach(function (o) { if (o.out) return; n++; life += o.l; pz += o.p; pzTop = Math.max(pzTop, o.p); low = Math.min(low, o.l); var b = 0, h = 0; o.bf.forEach(function (q) { if (C[q.k].ty & 1) return; b += M.worthOf(s, q); if (M.isCreature(q)) h += Math.max(0, M.power(s, q)); }); all += b; hit += h; if (b > top) top = b; if (h > big) big = h; });
    var L = Math.max(0, Math.min(60, s.life)), est = P.est ? Math.min(12, P.est(s)) : 0;
    x.push(L / 40, Math.min(1, L / 12), Math.sqrt(my) / 5, my / 50, myP / 20, fly / 15, Math.min(lands, 8) / 8, Math.min(9, s.hand.length) / 7, other / 12, eng, cmd, hc / 8, n === 1 ? 1 : 0, n === 2 ? 1 : 0, life / 120, pz / 30, pzTop / 10, low / 40, Math.sqrt(all) / 10, top / 60, hit / 40, Math.min(3, hit / (L + 1)), Math.min(3, big / (L + 1)), Math.min(12, s.rd) / 10, est / 10, est ? 1 / est : 0, Math.min(3, myP * 3 / (life + 1)), s.xt ? 1 : 0); return x;
  };
  /* Which kind of game this is, for looking up what was learned about it: 1 and 2 are the gentle ones, x is one opponent at full strength, N is a casual table. */
  F.level = function (s) { var o = s.opp; return s.nice ? 'N' : s.ez || ((o[0].out === 99) + (o[1].out === 99) + (o[2].out === 99) === 2 ? 'x' : ''); };
  /* Your chance to win from here, 0 to 1. */
  F.odds = function (s) { if (s.over > 0) return 1; if (s.over < 0) return 0; var x = F.view(s), w = (M.ODDS || {})[s.deck + F.level(s)] || (M.ODDS || {})[s.deck], z = 0; if (!w) return 0.3; for (var i = 0; i < x.length; i++) z += x[i] * w[i]; return 1 / (1 + Math.exp(-z)); };

  // ---- how they play a turn
  function eot(s) { M.clearEOT(s); M.fallFoes(s); s.fog = 0; s.lt = [0, 0, 0, 0]; s.opp.forEach(function (o) { o.used = []; o.dr = 0; o.fl = 0; }); }
  F.newTurn = eot;
  /* Drumbellower untaps its owner's creatures in everybody's untap step. i: whose turn starts. */
  F.untapStep = function (s, i) { for (var j = 0; j < 3; j++) if (j !== i && !s.opp[j].out && has(s, j, DRUM)) crs(s, j).forEach(function (p) { p.tp = 0; }); }; var DRUM = k('Drumbellower'), RIDE = k('Wolverine Riders');
  F.upkeep = function (s) { for (var j = 0; j < 3; j++) if (!s.opp[j].out) { var n = s.opp[j].bf.filter(function (p) { return p.k === RIDE; }).length; if (n) F.tok(s, j, WARRIOR, n); } }; // each upkeep, yours too
  /* One step of the turn of player i. The caller comes back until it says it's done. */
  F.step = function (s) {
    var i = 3 - s.oi, o = s.opp[i], p, j; if (o.out) { s.oi--; s.fst = 0; return; } s.act = i;
    switch (s.fst) {
      case 0: eot(s); s.lg = 0; s.dr = []; s.sc = 0; s.tide = 0; s.used = []; say(s, '— ' + M.OPP[i] + '\'s turn —'); o.ld = 0; o.bf.forEach(function (q) { q.tp = 0; q.sk = 0; }); F.untapStep(s, i); F.upkeep(s); if (s.owe) { M.draw(s, s.owe, 'Arcane Denial'); s.owe = 0; } o.bf.slice().forEach(function (q) { var f = C[q.k].fx; if (f && f.up && !s.over) f.up(s, i, q); }); if (!o.out && !s.over) draw(s, i, 1); s.fst = 1; return;
      case 1: if (!playOne(s, i, 1)) { s.fst = 2; } return;
      case 2: s.fst = 3; o.fl = 0; o.bf.slice().forEach(function (q) { var f = C[q.k].fx; if (f && f.pre && on(s, q)) f.pre(s, i, q); }); attack(s, i); return;
      case 3: if (!playOne(s, i, 2)) s.fst = 4; return;
      default: o.fl = 0; o.bf.slice().forEach(function (q) { var f = C[q.k].fx; if (f && f.end && !s.over) f.end(s, i, q); }); M.theirEnd(s, i); while (o.hand.length > 7) { j = best(o.hand, function (c) { return (C[c].ty & 1 ? 5 : 0) + (C[c].c.tot > 6 ? 3 : 0) + M.rnd(s); }); o.hand.splice(o.hand.indexOf(j), 1); o.gr.push(j); F.discarded(s, i); } for (p = 0; p < 3; p++) s.opp[p].bf.forEach(function (q) { q.dm = 0; }); s.fst = 0; s.oi--; s.act = ME; return;
    }
  };
  var TYPES = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
  function landValue(s, i, c) { var d = C[c], f = d.fx, m = f && f.m ? f.m[0] : d.mm || 0, h = 0, v = 0, o = s.opp[i], q; o.bf.forEach(function (p) { if (C[p.k].ty & 1) h |= (C[p.k].fx && C[p.k].fx.m ? C[p.k].fx.m[0] : C[p.k].mm || 0); }); for (q = 0; q < 5; q++) if (m & (1 << q)) v += h & (1 << q) ? 0.3 : 3; if (f && f.tapped && f.tapped(s, o, i, 1)) v -= o.bf.length > 3 ? 1 : 0.4; return v; }
  /* Play a land, or the most useful card there is mana for, or use an ability. ph: 1 before attacking, 2 after. */
  function playOne(s, i, ph) {
    var o = s.opp[i], j, c, d, cost, v, bv = 0.5, bc = null, l; if (s.over || o.out) return false;
    if (!o.ld) { l = o.hand.filter(function (z) { return C[z].ty & 1; }); if (l.length) { c = best(l, function (z) { return landValue(s, i, z); }); o.ld = 1; o.hand.splice(o.hand.indexOf(c), 1); if (s.log) say(s, M.OPP[i] + ' plays ' + C[c].n + '.'); F.enter(s, i, [c]); return true; } }
    l = srcs(s, i); var tot = o.fl; l.forEach(function (x) { tot += x.a; }); if (!tot && !o.cz) return false; var keep = i === 0 && tot >= 5 && o.hand.some(function (z) { return C[z].fx && C[z].fx.stops; }) ? 2 : 0, seen = {};
    function look(c, from) {
      if (seen[c]) return; seen[c] = 1; d = C[c]; if (d.ty & 1) return; var f = d.fx || {}, x = {}; if (f.stops || f.wait) return; if (s.ez && (f.wipe || (s.ez === 2 && f.kill))) return; cost = costOf(s, i, c, from === 'c'); if (f.alt && !canPay(s, i, cost, l)) { var a = f.alt(s, i); if (a) { cost = a.cost; x = a.x; } } if (!canPay(s, i, cost, l)) return; if (cost.g + cost.pips.reduce(function (p, q) { return p + q; }, 0) > tot - keep && d.c.tot < 6) return;
      if (f.kill) { if (ph === 2 && !f.kill.late) { /* also fine after combat */ } var t = pickTarget(s, i, f.kill.f, d.col); if (!t || t[1] < (f.kill.min || 5)) return; v = t[1] * 0.9 - d.c.tot * 0.3 + 1; x.tg = t[0]; }
      else if (f.val) v = f.val(s, i, ph, tot, x); else if (d.ty & 2) v = d.c.tot + 1 + (d.lord ? 2 : 0) + (f.m && s.rd < 6 ? 3 : 0) + (from === 'c' ? 1.5 : 0); else if (f.m) v = s.rd < 7 ? 6.5 - d.c.tot * 0.5 : 1.2; else v = d.c.tot + (d.lord ? tribe(s, i, d.lsub || 255) * 0.6 : 0);
      if (v > bv) { bv = v; bc = { c: c, from: from, cost: cost, x: x }; }
    }
    if (!gentle(s, i)) { o.hand.forEach(function (z) { look(z, 'h'); }); if (o.cz) look(M.foeCmd(i), 'c'); }
    if (bc) { if (s.ez) o.used.push(-1); if (bc.x.kick) bc.cost = { g: bc.cost.g + 1 * bc.x.kick, pips: bc.cost.pips.map(function (n, q) { return n + (q === 4 ? bc.x.kick : 0); }) }; if (bc.x.tap) bc.x.tap.forEach(function (p) { p.tp = 1; }); F.cast(s, i, bc.c, bc.from, bc.cost, bc.x); return true; }
    // nothing left to cast: abilities
    l = o.bf.slice(); for (j = 0; j < l.length; j++) { c = C[l[j].k].fx; if (c && c.act && on(s, l[j]) && c.act(s, i, l[j], ph)) return true; } if (o.gr.indexOf(FORE) >= 0 && bloods(s, i).length >= 4 && canPay(s, i, M.cost('{B}'))) { pay(s, i, M.cost('{B}')); useBlood(s, i, 2); o.gr.splice(o.gr.indexOf(FORE), 1); F.enter(s, i, [FORE]); return true; }
    return false;
  }
  var FORE = k('Falkenrath Forebear');
  function used(s, i, p) { var o = s.opp[i]; if (o.used.indexOf(p.i) >= 0) return true; o.used.push(p.i); return false; }
  function ability(s, i, p, cost, tap, what) { if (tap && (p.tp || (M.isCreature(p) && !M.ready(s, p)))) return false; if (tap) p.tp = 1; if (!canPay(s, i, cost)) { if (tap) p.tp = 0; return false; } pay(s, i, cost); if (s.log && what) say(s, M.OPP[i] + ' uses ' + C[p.k].sn + ': ' + what + '.'); if (C[p.k].ty & 3) youNoticeUse(s); return true; }
  function bloods(s, i) { return bf(s, i).filter(function (p) { return p.k === BLOOD; }); }
  function useBlood(s, i, n) { bloods(s, i).slice(0, n).forEach(function (p) { M.leaveFoe(s, p, 'gone'); }); }
  F.api = { bf: bf, crs: crs, tribe: tribe, has: has, on: on, own: own, draw: draw, lose: lose, gain: gain, eachLoses: eachLoses, others: others, victim: victim, addC: addC, best: best, zap: zap, pickTarget: pickTarget, canPay: canPay, pay: pay, ability: ability, used: used, bloods: bloods, useBlood: useBlood, manaOf: manaOf, k: k, fx: fx, say: say, lifeOf: lifeOf, plan: plan, atkKw: atkKw, SPIRIT: SPIRIT, WARRIOR: WARRIOR, BLOOD: BLOOD, CLUE: CLUE, TYPES: TYPES, threat: threat };
})(MTG);
