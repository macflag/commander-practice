// How a sensible player plays the Pantlaza deck: mana first, then a tough Dinosaur every turn, everything attacks.
'use strict';
if (typeof require !== 'undefined' && (typeof MTG === 'undefined' || !MTG.CORE)) { require('./engine.js'); require('./common.js'); require('./fynn.js'); require('./pantlaza.js'); require('./play-core.js'); }
(function (M) {
  var C = M.CARDS, K = M.K, KW = M.KW, X = M.CORE; function k(n) { if (K[n] === undefined) throw new Error('no card ' + n); return K[n]; }
  var PAN = k('Pantlaza, Sun-Favored'), P = M.PANT_P = { base: 7, disc: 0.66, pan: 3.4, mana: 20, card: 3, haste: 1.5, lord: 1, hold: 6, col: 3 };
  function look(s) {
    var x = { pan: 0, pw: 0, big: 0, cr: 0, dn: 0, lands: 0, ramp: 0, haste: 0, hd: 0, hc: 0, a: 0, need: 0, up: 0, can: 0 }, i, p, d, n;
    for (i = 0; i < s.bf.length; i++) { p = s.bf[i]; d = C[p.k]; if (d.ty & 1) x.lands++; else if (d.mm || d.manaNow) x.ramp += d.ma || 1; if (d.lkw & 8 || d.riot) x.haste = 1; if (p.k === PAN) x.pan = 1; if (d.onEnter && (d.ty & 12)) x.up = 1; if (M.isCreature(p)) { x.cr++; if (d.dino) x.dn++; n = Math.max(0, M.power(s, p)); x.big = Math.max(x.big, n); if (!(d.cant && d.cant(s, p)) && !(M.kws(s, p) & 512)) x.pw += n; if (M.canAttack(s, p)) x.can += n; } }
    for (i = 0; i < s.opp.length; i++) if (!s.opp[i].out) { x.a++; x.need += s.opp[i].l; }
    s.hand.forEach(function (c) { if (C[c].dino) x.hd++; if (C[c].ty & 2) x.hc++; });
    if (s.lib.length < 22) x.low = 1;
    x.L = Math.min(6, Math.max(0.5, x.need / (x.pw + P.base))); return x;
  }
  function vl(x) { return Math.max(0.25, x.L - 1); }
  function disc(s, x, t) { return x.pan && M.canDiscover(s) ? P.disc * Math.min(t, 9) * vl(x) * 1.3 : 0; }
  var V = {}; function val(n, f) { V[k(n)] = f; }
  C.forEach(function (d) { if ((d.ty & 2) && !d.tok) V[d.k] = function (s, x) { var fast = (d.kw & 8) || (d.dino && x.haste), can = !(d.cant && d.cant(s)), v = (can ? d.p : d.p * 0.45) * (fast && can ? x.L * P.haste : vl(x)); return v + (d.dino ? disc(s, x, d.t) : 0) + (x.up && d.p >= 4 ? P.card : 0); }; });
  function plus(n, f) { var b = V[k(n)]; val(n, function (s, x) { return b(s, x) + f(s, x); }); }
  function rampV(n) { return function (s, x) { return P.mana * n * Math.max(0.15, (7 - x.lands - x.ramp) / 5) * Math.min(1, x.L / 2); }; }
  ['Sol Ring'].forEach(function (n) { val(n, rampV(1.7)); }); ['Arcane Signet', 'Gruul Signet', 'Selesnya Signet', 'Nature\'s Lore', 'Three Visits', 'Farseek', 'Rampant Growth'].forEach(function (n) { val(n, rampV(1)); }); ['Cultivate', 'Kodama\'s Reach'].forEach(function (n) { val(n, rampV(1.35)); });
  plus('Otepec Huntmaster', function (s, x) { return rampV(1)(s, x) * 0.9 + Math.min(3, x.hd); }); plus('Hulking Raptor', rampV(1.4)); plus('Topiary Stomper', rampV(1)); plus('Wayward Swordtooth', function (s, x) { return s.hand.filter(function (c) { return C[c].ty & 1; }).length > 1 ? rampV(1)(s, x) : 0; });
  plus('Pantlaza, Sun-Favored', function (s, x) { return P.disc * 4 * vl(x) * 1.3 * (x.pan ? 0 : 1) + P.pan * Math.min(4, x.hd + 1) * vl(x); });
  plus('Devil Dinosaur', function (s, x) { return P.lord * x.dn * x.L; }); plus('Regal Imperiosaur', function (s, x) { return P.lord * x.dn * x.L; });
  plus('Regisaur Alpha', function (s, x) { return 3 * x.L; }); plus('Palani\'s Hatcher', function (s, x) { return 3 * x.L; });
  plus('Bonehoard Dracosaur', function (s, x) { return P.card * 2.2 * vl(x); }); plus('Curator of Sun\'s Creation', function (s, x) { return x.pan ? 4 * vl(x) : 0.5; }); plus('Curious Altisaur', function (s, x) { return P.card * 0.7 * x.dn * vl(x); });
  plus('Earthshaker Dreadmaw', function (s, x) { return P.card * x.dn; }); plus('Etali, Primal Conqueror', function (s, x) { return 3 * x.a * vl(x) + 4 * vl(x); }); plus('Etali, Primal Storm', function (s, x) { return 5 * vl(x) * vl(x); }); plus('Gishath, Sun\'s Avatar', function (s, x) { return 11 * vl(x); });
  plus('Ghalta, Stampede Tyrant', function (s, x) { return s.hand.reduce(function (n, c) { return n + ((C[c].ty & 2) && c !== k('Ghalta, Stampede Tyrant') ? C[c].p : 0); }, 0) * vl(x); }); plus('Kogla and Yidaro', function () { return 7; }); plus('Quartzwood Crasher', function (s, x) { return 6 * vl(x); }); plus('Scion of Calamity', function (s, x) { return 5 * (x.a - 1) * vl(x); }); plus('Trumpeting Carnosaur', function (s, x) { return P.disc * 5 * vl(x) * 1.3; }); plus('Vaultborn Tyrant', function (s, x) { return P.card * 1.6; }); plus('Polyraptor', function () { return 1; });
  val('Garruk\'s Uprising', function (s, x) { return P.card * ((x.big >= 4 ? 1 : 0) + 0.8 * Math.min(3, x.hd) * Math.min(1, vl(x))); }); val('The Great Henge', function (s, x) { return rampV(1.7)(s, x) + P.card * Math.min(3, x.hc) * Math.min(1, vl(x)); }); val('Rhythm of the Wild', function (s, x) { return 3 * Math.min(3, x.hd); }); val('Lurking Predators', function (s, x) { return x.a * 0.4 * 5 * vl(x) * vl(x); }); val('Descendants\' Path', function (s, x) { return 0.4 * 6 * vl(x); });
  val('Return of the Wildspeaker', function (s, x) { return P.card * x.big; }); val('Sensei\'s Divining Top', function (s, x) { return 2 * Math.min(2, vl(x)); });
  val('Akroma\'s Will', function (s, x) { return s.ph === 'm1' || s.ph === 'da' ? x.can * (x.can * 2 >= x.need ? 5 : 1) - 4 : 0; }); val('Chandra\'s Ignition', function (s, x) { return x.big * x.a - Math.max(0, x.pw - x.big) * vl(x) * 0.8; });
  val('Blasphemous Act', function (s, x) { return M.on(s, k('Wrathful Raptors')) && !M.on(s, k('Temple Altisaur')) ? 13 * x.dn - x.pw * vl(x) * 0.7 : -5; });
  var DRAWS = {}; ['Return of the Wildspeaker', 'The Great Henge', 'Garruk\'s Uprising', 'Curious Altisaur', 'Earthshaker Dreadmaw', 'Vaultborn Tyrant', 'Runic Armasaur'].forEach(function (n) { DRAWS[k(n)] = 1; });
  function worth(s, c, x) { var f = V[c]; if (x.low && DRAWS[c]) return -1; return f ? f(s, x) : C[c].saves && s.tr ? P.hold : (C[c].ty & 1) ? (x.lands < 6 ? 6 : 1) : 0.3; }
  function keepVal(s, c, x) { if (C[c].ty & 1) { var n = x.lands + s.hand.filter(function (h) { return C[h].ty & 1; }).length; return n <= 5 ? 20 : n <= 7 ? 6 : 1; } var v = worth(s, c, x), t = M.castCost(s, c, 'h').tot; return t > x.lands + x.ramp + 3 ? v * 0.4 : v; }

  // ---- lands: ready ones when the mana matters, colours you lack first
  function colours(s) { var m = 0; s.bf.forEach(function (p) { var d = C[p.k]; if (d.ty & 1) m |= d.dinoMana ? 25 : d.mm || 0; }); return m; }
  function landVal(s, c, x, o) {
    var d = C[c], have = colours(s), mm = d.dinoMana ? 25 : d.mm || (d.n === 'Windswept Heath' ? 25 : 0), v = 5, i, tap = d.tapped && (d.shock ? !(o && o.pay) : d.tapped(s, { i: -1 }, o || {}));
    for (i = 0; i < 5; i++) if ((25 & (1 << i)) && (mm & (1 << i))) v += (have & (1 << i)) ? 0.15 : i === 4 ? P.col + 2 : P.col; if (!(mm & 25)) v -= 2; if (d.dinoMana && x.lands < 2) v -= 1.5;
    if (tap) { var m = M.manaLeft(s) + 1, use = s.hand.some(function (h) { return !(C[h].ty & 1) && M.castCost(s, h, 'h').tot === m; }) || (s.cz && 5 + 2 * s.tax === m); v += use ? -4 : 1.5; } if (o && o.pay) v -= 0.6; return v;
  }
  function splits(s, ids, first) {
    var at = ids.map(function (id) { var p = M.byId(s, id), n = Math.max(0, M.power(s, p)) * ((M.kws(s, p) & KW.DS) ? 2 : 1); return { id: id, q: n }; }), al = []; s.opp.forEach(function (o, i) { if (!o.out) al.push({ i: i, left: o.l }); }); al.sort(function (a, b) { return a.left - b.left; });
    return X.splits(at, al, first ? look(s).pw + P.base : 0);
  }

  // ---- answering questions
  function pick(o, f) { var b = o[0], v = -1e9; o.forEach(function (a) { var q = f(a); if (q > v) { v = q; b = a; } }); return b; }
  function answer(s, x) {
    var e = s.pend[0], o = M.choices(s, e); if (o.length === 1) return o[0];
    switch (e.k) {
      case 'find': return pick(o, function (a) { return a.v ? (e.may && s.kt ? 1e6 : -99) : (C[a.k].ty & 1) ? landVal(s, a.k, x, a) + (e.to === 'split' && e.got.length ? 0 : 0) : worth(s, a.k, x); });
      case 'pant': var t = M.PEND.pant.x(s, e), more = s.ph !== 'ot' && s.hand.some(function (c) { return C[c].dino && C[c].t > t + 1 && M.canPay(s, M.castCost(s, c, 'h'), 0, 0, C[c]); }); return o[t >= 3 && !more || t >= 5 ? 0 : (t >= 2 && !more) || s.ph === 'ot' ? 0 : 1];
      case 'offer': return pick(o, function (a) { var c = e.card, d = C[c]; if (a.v === 'no') return e.els === 'hand' ? (d.saves ? 5 : 2) : 0; if (d.ty & 2) return 50; if (d.saves) return c === k('Akroma\'s Will') && s.ph === 'm1' && x.can * 2 >= x.need * 0.8 ? 9 + (a.mode === 2 ? 1 : 0) : -5; if (d.n === 'Swords to Plowshares' || d.n === 'Path to Exile') return -5; if (c === k('Return of the Wildspeaker')) return a.mode === 0 ? x.big * 2 : -1; if (c === k('Chandra\'s Ignition')) { var p = M.byId(s, a.tg); return worth(s, c, x) * (M.power(s, p) / Math.max(1, x.big)); } if (c === k('Blasphemous Act')) return worth(s, c, x); return 10; });
      case 'fight': return o[x.dn && o.length > 1 ? 0 : o.length - 1]; case 'burn': return pick(o, function (a) { var l = s.opp[a.o].l; return l <= e.n ? 100 + l : 50 - l; });
      case 'imit': return pick(o, function (a) { if (a.v) return 3; var p = M.byId(s, a.tg); return C[p.k].p === undefined ? 0 : (p.sz || C[p.k].p) + (C[p.k].cant && C[p.k].cant(s, p) ? -1 : 0); });
      case 'stamp': return o[0]; case 'kogla': return s.ph === 'm1' ? o[0] : o[o.length - 1]; case 'frill': return o[0]; case 'riot': return s.ph === 'm1' || s.ph === 'bc' ? o[0] : o[1];
      case 'hide': return pick(o, function (a) { return (C[a.k].ty & 1) ? 0 : C[a.k].c.tot + ((C[a.k].ty & 2) ? 2 : 0); }); case 'predkeep': return (C[s.lib[s.lib.length - 1]].ty & 1) && x.lands > 5 ? o[0] : o[M.choices(s, e).length - 1];
      case 'arrange': return pick(o, function (a) { return keepVal(s, a.k, x) + ((C[a.k].ty & 1) && x.lands < 5 && !s.hand.some(function (h) { return C[h].ty & 1; }) ? 20 : 0); }); case 'scry': return o[keepVal(s, e.cards[0], x) >= 6 ? 0 : 1];
      case 'discard': case 'bottom': return pick(o, function (a) { return -keepVal(s, a.k, x); });
      case 'respond': return respond(s, x, e, o); default: return o[0];
    }
  }
  function respond(s, x, e, o) {
    if (e.ev === 'big' || e.ev === 'ctr' || e.ev === 'art') return o[0];
    if (e.ev !== 'wrath') { var aim = M.byId(s, e.tg); if (!aim || M.hexed(s, aim)) return o[0]; } else if (M.myCreatures(s).every(function (p) { return M.kws(s, p) & KW.IND; })) return o[0];
    var worthy = e.ev === 'wrath' ? x.pw >= 6 : C[M.byId(s, e.tg).k].c.tot >= 4 && x.lands > 4; if (!worthy) return o[0];
    return pick(o, function (a) { if (a.v) return 0; var d = C[a.act.k]; if (a.act.k === WILD && e.ev === 'wrath' && !a.act.mode && a.act.t === 'cast') return 3; if (a.act.t !== 'cast' || !d.saves) return -1; if (d.n === 'Akroma\'s Will' && a.act.mode === 0) return -1; return 10 - d.c.tot; });
  }

  // ---- one step of a turn
  var ORDER = {}; ['Sol Ring', 'Arcane Signet', 'Gruul Signet', 'Selesnya Signet', 'Nature\'s Lore', 'Three Visits', 'Farseek', 'Rampant Growth', 'Cultivate', 'Kodama\'s Reach', 'Otepec Huntmaster', 'The Great Henge', 'Garruk\'s Uprising', 'Rhythm of the Wild', 'Curator of Sun\'s Creation', 'Pantlaza, Sun-Favored', 'Devil Dinosaur', 'Regal Imperiosaur', 'Regisaur Alpha', 'Palani\'s Hatcher', 'Zacama, Primal Calamity'].forEach(function (n, i) { ORDER[k(n)] = 60 - i; });
  var AK = k('Akroma\'s Will'), IGN = k('Chandra\'s Ignition'), ACT = k('Blasphemous Act'), WILD = k('Return of the Wildspeaker'), TOP = k('Sensei\'s Divining Top'), OTE = k('Otepec Huntmaster'), HEATH = k('Windswept Heath'), WOLF = k('Kessig Wolf Run'), MOSS = k('Mosswort Bridge'), HEN = k('The Great Henge');
  function legalLand(s, x) { var b = null, v = -1e9, extra = s.bf.filter(function (p) { return C[p.k].extraLand; }).length; if (s.ld >= 1 + extra) return null; function see(c, f) { if (!(C[c].ty & 1)) return; (C[c].shock ? [{ pay: 1 }, { pay: 0 }] : [{}]).forEach(function (o) { var q = landVal(s, c, x, o) + (f ? 3 : 0); if (o.pay && s.life < 8) q -= 9; if (q > v) { v = q; b = Object.assign({ t: 'land', k: c }, o, f ? { f: 'e' } : {}); } }); } M.uniq(s.hand).forEach(function (c) { see(c); }); s.imp.forEach(function (c) { see(c, 1); }); return b; }
  function step(s) {
    var x = look(s); if (s.pend.length) return s.pend[0].k === 'block' ? M.CORE.block(s) : answer(s, x); if (s.ph === 'cb') return { t: 'dmg' }; if (s.ph === 'xt') return { t: 'next' }; if (s.ph === 'ot') return window_(s, x);
    if (s.ph === 'da') { var id = ids(s), pb = id.length ? (s.fi ? M.CORE.pickAttack(s, id, splits) : splits(s, id, true)) : null; return pb ? { t: 'atk', as: pb } : { t: 'noatk' }; }
    var main1 = s.ph === 'm1', i, p, l = legalLand(s, x); if (l) return l;
    for (i = 0; i < s.bf.length; i++) { p = s.bf[i]; if (p.k === HEATH && !p.tp && s.life > 3) return { t: 'ab', p: p.i, a: 0 }; if (p.k === MOSS && !p.tp && !p.sk && p.im && M.myCreatures(s).reduce(function (n, q) { return n + Math.max(0, M.power(s, q)); }, 0) >= 10 && M.canPay(s, C[MOSS].ab[0].c, p.i) && !((C[p.im[0]].ty & 1) && s.ld)) return { t: 'ab', p: p.i, a: 0 }; }
    var a = nextPlay(s, x, main1); if (a) return a;
    if (main1) { for (i = 0; i < s.bf.length; i++) { p = s.bf[i]; if (p.k === OTE && !p.tp && M.ready(s, p)) { var t = null, bv = 1; s.bf.forEach(function (q) { if (M.isDino(q) && !M.ready(s, q) && !q.tp && M.canAim(s, q) && !(C[q.k].cant && C[q.k].cant(s, q)) && M.power(s, q) > bv) { bv = M.power(s, q); t = q; } }); if (t) return { t: 'ab', p: p.i, a: 0, tg: t.i }; } }
      for (i = 0; i < s.bf.length; i++) { p = s.bf[i]; if (p.k === WOLF && !p.tp) { var at = ids(s); if (at.length) { var y = 0; while (y < 15 && M.canPay(s, C[WOLF].ab[0].c, p.i, y + 1)) y++; if (y > 0) return { t: 'ab', p: p.i, a: 0, x: y, tg: at[0] }; } } }
      if (s.bf.some(function (q) { return C[q.k].onCombat && C[q.k].onCombat(s, q, true); })) return { t: 'combat' }; var all = ids(s); if (all.length) { if (!s.fi) return { t: 'atk', as: splits(s, all, true) }; var rm = M.CORE.remove(s, 7); if (rm) return rm; var pa = M.CORE.pickAttack(s, all, splits); if (pa) return { t: 'atk', as: pa }; } }
    return { t: 'end' };
  }
  function ids(s) { var o = []; s.bf.forEach(function (p) { if (M.canAttack(s, p) && (M.power(s, p) > 0)) o.push(p.i); }); return o; }
  function nextPlay(s, x, main1) {
    var mana = M.manaLeft(s), items = [], hand = M.uniq(s.hand), free = null;
    function add(c, f) {
      var d = C[c]; if (d.ty & 1) return; if (d.saves && c !== AK) return; var cost = M.castCost(s, c, f), a = { t: 'cast', k: c, f: f }, v = worth(s, c, x); if (v < 0.5) return; if (cost.tot > mana) return;
      if (c === AK) { if (!main1 || x.can * 2 < x.need) return; a.mode = M.hasCmd(s) ? 2 : 0; v += 60; } if (c === IGN) { var b = null; M.myCreatures(s).forEach(function (p) { if (M.canAim(s, p) && (!b || M.power(s, p) > M.power(s, b))) b = p; }); if (!b || v < 8) return; a.tg = b.i; } if (c === WILD) { if (x.big < 3) return; a.mode = 0; } if (c === TOP && x.lands + x.ramp < 3 && s.turn > 1) v *= 0.6;
      if (!M.canPay(s, cost, 0, 0, d)) return; var it = { a: a, c: cost.tot, v: v + (f === 'e' ? 6 : 0), o: c === AK ? -9 : c === WILD || c === IGN || c === ACT ? 3 : ORDER[c] || (d.dino ? 20 + d.t * (x.pan ? 1 : 0.2) : 10) }; if (cost.tot === 0) { if (!free || it.o > free.o) free = it; } items.push(it);
    }
    hand.forEach(function (c) { add(c, 'h'); }); M.uniq(s.imp).forEach(function (c) { add(c, 'e'); }); if (s.cz) add(PAN, 'c');
    s.bf.forEach(function (p) { if (p.k === TOP && !p.tp && s.kt < 1 && s.lib.length > 3) items.push({ a: { t: 'ab', p: p.i, a: 0 }, c: 1, v: 1.2, o: x.pan && M.canDiscover(s) && x.hd ? 45 : -3 }); });
    if (!items.length) return null; if (free) return free.a;
    var hold = 0; if (s.tr && s.rd >= 2 && x.pw >= 8) hand.forEach(function (c) { if (C[c].saves) { var h = C[c].c.tot; if (!hold || h < hold) hold = h; } });
    var pk = X.best(items, mana); if (hold && mana >= hold) { var hk = X.best(items, mana - hold); if (hk.v + P.hold >= pk.v) pk = hk; }
    var go = null; pk.l.forEach(function (it) { if (!go || it.o > go.o) go = it; }); return go ? go.a : null;
  }
  function window_(s, x) { for (var i = 0; i < s.bf.length; i++) { var p = s.bf[i]; if (p.k === TOP && !p.tp && s.kt < 1 && s.lib.length > 3 && M.manaLeft(s) > 0) return { t: 'ab', p: p.i, a: 0 }; } if (s.hand.indexOf(WILD) >= 0 && x.big >= 4 && M.canPay(s, C[WILD].c)) return { t: 'cast', k: WILD, f: 'h', mode: 0 }; return { t: 'next' }; }

  /* Which choices are worth looking at in the search. Everything else is legal but pointless here. */
  function worthTrying(s, a) {
    if (s.fi) { var wf = X.worthFight(s, a); if (wf !== undefined) return wf; }
    var d, p, b; function top(f) { var q = null, v = -1; s.bf.forEach(function (z) { if (!M.isCreature(z)) return; var n = f(z); if (n > v) { v = n; q = z; } }); return v > 0 ? q : null; }
    switch (a.t) {
      case 'cast': d = C[a.k];
        if (d.n === 'Swords to Plowshares' || d.n === 'Path to Exile') return false; if (d.n === 'Heroic Intervention' || d.n === 'Teferi\'s Protection') return false; if (a.k === ACT) return s.bf.some(function (q) { return C[q.k].onHurt || C[q.k].onDinoHurt; }); if (a.k === IGN) { b = top(function (z) { return M.canAim(s, z) ? M.power(s, z) : -1; }); return b && b.i === a.tg; }
        if (a.k === AK) return (s.ph === 'm1' || s.ph === 'da') && a.mode !== 1; if (a.k === WILD) return a.mode === 0 ? look(s).big >= 2 : s.ph === 'm1'; return true;
      case 'land': return !(a.pay && s.life < 6);
      case 'ab': p = M.byId(s, a.p); d = C[p.k];
        if (p.k === WOLF) { if (s.ph !== 'm1' && s.ph !== 'da') return false; b = top(function (z) { return M.canAttack(s, z) ? M.power(s, z) : -1; }); return b && b.i === a.tg && !M.canPay(s, d.ab[0].c, p.i, a.x + 1); } if (p.k === OTE) { b = top(function (z) { return M.isDino(z) && !M.ready(s, z) && M.canAim(s, z) && !(C[z.k].cant && C[z.k].cant(s, z)) ? M.power(s, z) : -1; }); return s.ph === 'm1' && b && b.i === a.tg; }
        if (p.k === TOP) return a.a === 0 ? s.kt < Math.min(3, s.lib.length) : s.kt > 0 && !(C[s.lib[s.lib.length - 1]].ty & 1 && s.ld); if (d.n === 'Thrashing Brontodon') return false; if (d.n === 'Zacama, Primal Calamity') return a.a === 0 && typeof a.tg === 'number'; if (d.n === 'Etali, Primal Conqueror') return true; return true;
      case 'hab': d = C[a.k]; if (d.n === 'Trumpeting Carnosaur') return false; if (d.n === 'Jetmir\'s Garden' || d.n === 'Kogla and Yidaro') return look(s).lands >= 5; return true;
      default: return true;
    }
  }
  function openWhy(s) {
    var h = s.hand.map(function (c) { return C[c]; }), l = h.filter(function (d) { return d.ty & 1; }), mask = l.reduce(function (m, d) { return m | (d.dinoMana ? 25 : d.n === 'Windswept Heath' ? 25 : d.mm || 0); }, 0), early = h.filter(function (d) { return !(d.ty & 1) && d.c.tot <= 2 && (d.mm || d.manaNow || /Lore|Visits|Farseek|Rampant|Otepec/.test(d.n)); }), three = h.filter(function (d) { return d.c.tot === 3 && d.dino; }), big = h.filter(function (d) { return d.c.tot >= 6; }), num = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'], r = [], ring = h.some(function (d) { return d.n === 'Sol Ring'; });
    if (!l.length) r.push('No lands. You can\'t play anything.'); else if (l.length === 1) r.push('One land isn\'t enough for a deck this expensive.'); else if (l.length === 2) r.push(early.length ? 'Two lands is light, but ' + early[0].n + ' helps.' : 'Two lands is light for a deck this expensive.'); else if (l.length >= 6) r.push(num[l.length] + ' lands leaves you almost nothing to do.'); else r.push(num[l.length] + ' lands is ' + (l.length === 5 ? 'a little heavy.' : 'the right number.'));
    if (l.length && !(mask & 16)) r.push('None of your lands make green, which almost everything early needs.'); else if (early.length && l.length > 1) r.push(early[0].n + ' on turn ' + (early[0].c.tot === 1 ? 'one' : 'two') + ' gets you to Pantlaza a turn sooner.'); else if (three.length && l.length > 2) r.push('No early mana, but ' + three[0].sn + ' is a good turn three.'); else if (l.length > 1 && !three.length) r.push('Nothing to do before turn four.');
    if (big.length >= 3) r.push(num[big.length] + ' cards cost six or more. They\'ll sit in your hand.'); else if (ring && l.length) r.push('Sol Ring is a big head start.'); return r.slice(0, 3);
  }
  M.PLAY = M.PLAY || {};
  M.PLAY.pantlaza = { step: step, splits: splits, worthTrying: worthTrying, look: look, worth: worth, rate: function (s) { return look(s).pw; }, base: P.base, effort: 0.16, nodes: 700, need: function (s, o) { return Math.max(0, o.l); }, hitFor: function (s, p) { return Math.max(0, M.power(s, p)) * ((M.kws(s, p) & KW.DS) ? 2 : 1); }, handWhy: openWhy };
})(MTG);
