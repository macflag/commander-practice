// How a sensible player plays the Ms. Bumbleflower deck: lots of small creatures, counters on them, then fly over everybody.
'use strict';
if (typeof require !== 'undefined' && (typeof MTG === 'undefined' || !MTG.CORE)) { require('./engine.js'); require('./bunny.js'); require('./play-core.js'); }
if (typeof require !== 'undefined' && MTG.K['Hop to It'] === undefined) require('./bunny.js');
(function (M) {
  var C = M.CARDS, K = M.K, KW = M.KW, X = M.CORE; function k(n) { if (K[n] === undefined) throw new Error('no card ' + n); return K[n]; }
  var P = M.BUN_P = { base: 6, mana: 18, card: 3, bum: 1.5, body: 1.35, hold: 5, col: 3, away: 0.9 }, BUM = k('Ms. Bumbleflower'), PUP = k('Generous Pup'), PROC = k('Anointed Procession');
  var GAIN = ['Hinterland Sanctifier', 'Kwain, Itinerant Meddler', 'Enduring Innocence', 'Felidar Sovereign', 'Ocelot Pride', 'Leonin Warleader'].map(k);
  function look(s) {
    var x = { bum: 0, pw: 0, can: 0, cr: 0, rab: 0, tok: 0, nl: 0, lands: 0, ramp: 0, hc: 0, a: 0, need: 0, lord: 0, proc: 1, best: 0, gain: 0, cnt: 0, pup: 0, uni: 0, big: 0, cheap: 0, foe: 0 }, i, p, d, n;
    for (i = 0; i < s.bf.length; i++) {
      p = s.bf[i]; d = C[p.k]; if (d.ty & 1) { x.lands++; continue; } x.nl++; if (d.mm || d.xm || d.manaNow) x.ramp += d.ma || 1; if (p.k === BUM) x.bum = 1; if (p.k === PROC) x.proc *= 2; if (p.k === PUP) x.pup = 1; if (GAIN.indexOf(p.k) >= 0) x.gain = 1; if (d.n === 'Patchwork Banner' || d.n === 'Valley Questcaller') x.lord++; if (d.n === 'Good-Fortune Unicorn') x.uni = 1;
      if (M.isCreature(p)) { x.cr++; n = Math.max(0, M.power(s, p)); x.pw += n; x.best = Math.max(x.best, n); if (n >= 4) x.big++; if (M.canAttack(s, p)) x.can += n; if (M.isRabbit(s, p)) x.rab++; if (M.isTok(p)) x.tok++; if (p.c > 0) x.cnt++; }
    }
    for (i = 0; i < s.opp.length; i++) if (!s.opp[i].out) { x.a++; x.need += s.opp[i].l; }
    s.hand.forEach(function (c) { d = C[c]; if (d.ty & 2) x.hc++; if (!(d.ty & 1) && d.c.tot <= 2) x.cheap++; }); if (s.lib.length < 18) x.low = 1;
    x.L = Math.min(6, Math.max(0.5, x.need / (x.pw + P.base))); return x;
  }
  function vl(x) { return Math.max(0.25, x.L - 1); }
  /* What one more little creature is worth. */
  function body(x) { return (1 + x.lord * 0.8 + x.uni) * vl(x) * P.body * x.proc + 0.6; }
  var V = {}; function val(n, f) { V[k(n)] = f; }
  function cr(n, p, f) { val(n, function (s, x) { return p * vl(x) + x.uni * vl(x) + (f ? f(s, x) : 0); }); }
  function rampV(n) { return function (s, x) { return P.mana * n * Math.max(0.12, (7 - x.lands - x.ramp) / 5) * Math.min(1, x.L / 2); }; }
  val('Sol Ring', rampV(1.7)); ['Arcane Signet', 'Utopia Sprawl', 'Farseek'].forEach(function (n) { val(n, rampV(1)); }); val('Cultivate', rampV(1.35)); val('Chromatic Lantern', rampV(0.85)); val('Patchwork Banner', function (s, x) { return rampV(0.85)(s, x) + x.rab * x.L; }); val('Explore', function (s, x) { return P.card + (s.hand.filter(function (c) { return C[c].ty & 1; }).length > 1 ? rampV(0.9)(s, x) : 0.5); });
  val('Ms. Bumbleflower', function (s, x) { return 3 + P.bum * (x.best * 0.5 + 1.5) * vl(x) * Math.min(3, 1 + s.hand.length * 0.4); });
  cr('Hinterland Sanctifier', 1, function (s, x) { return 0.8 + 0.5 * x.hc; }); cr('Valley Questcaller', 2, function (s, x) { return x.rab * x.L * 0.8 + 1; }); cr('Burrowguard Mentor', 0, function (s, x) { return (x.cr + 1.5) * vl(x) * 1.1; }); cr('Regal Bunnicorn', 0, function (s, x) { return (x.nl + 1.5) * vl(x) * 0.95; }); cr('Harvestrite Host', 3, function () { return 2; }); cr('Head of the Homestead', 3, function (s, x) { return 2 * body(x); });
  cr('Kwain, Itinerant Meddler', 0.5, function (s, x) { return P.card * vl(x) * 0.7 + 1; }); cr('Finneas, Ace Archer', 2, function (s, x) { return (x.rab + x.tok * 0.4 + 1) * vl(x) * 0.9; }); cr('Warren Warleader', 4, function (s, x) { return 2.5 * vl(x); }); cr('Leonin Warleader', 4, function (s, x) { return 2 * body(x) * 0.8; }); cr('Helpful Hunter', 1, function () { return P.card; }); cr('Spirited Companion', 1, function () { return P.card; });
  cr('Generous Pup', 2, function (s, x) { return x.bum ? x.cr * vl(x) * 1.1 : 1; }); cr('Good-Fortune Unicorn', 2, function (s, x) { return Math.min(5, x.hc + 1) * vl(x) * 0.8; }); cr('Pridemalkin', 3, function () { return 1; }); cr('Alms Collector', 3); cr('Felidar Sovereign', 4, function (s) { return s.life >= 40 ? 45 : s.life >= 34 ? 12 : 4; }); cr('Ocelot Pride', 1.3, function (s, x) { return x.gain ? 2 * vl(x) : 1; }); cr('Crested Sunmare', 5, function (s, x) { return x.gain ? 5 * vl(x) : 2; });
  cr('Goreclaw, Terror of Qal Sisma', 4, function (s, x) { return x.big + 2; }); cr('Tataru Taru', 0, function (s, x) { return P.card + (x.bum ? 3 : 0.5); }); cr('Tender Wildguide', 1.5, function (s, x) { return rampV(0.8)(s, x); }); cr('Spellskite', 0, function (s, x) { return 0.8 + x.bum; }); cr('Windborn Muse', 2, function () { return 4; }); cr('Enduring Curiosity', 4, function (s, x) { return P.card * Math.min(3, x.cr * 0.5) * vl(x); }); cr('Enduring Innocence', 2, function (s, x) { return P.card * vl(x) * 0.8; }); cr('Enduring Vitality', 3, function (s, x) { return rampV(0.7)(s, x); });
  val('Hop to It', function (s, x) { return 3 * body(x); }); val('Tempt with Bunnies', function (s, x) { return (1 + x.a * 0.5) * (body(x) + P.card); }); val('Carrot Cake', function (s, x) { return body(x) + 2; }); val('Season of the Burrow', function (s, x) { return 5 * body(x) * 0.95 + 1; });
  val('Anointed Procession', function (s, x) { return 1 + 3 * vl(x) * Math.min(3, 1 + s.hand.filter(function (c) { return MAKE[c]; }).length); }); val('Caretaker\'s Talent', function (s, x) { return P.card * vl(x) * 0.7 + x.tok; }); val('Court of Grace', function (s, x) { return P.card + 4.5 * vl(x); }); val('Esika\'s Chariot', function (s, x) { return 4 * vl(x) * x.proc + 3 * vl(x); }); val('Maskwood Nexus', function (s, x) { return 0.8 + x.lord * (x.cr - x.rab) * vl(x); });
  val('Elspeth, Sun\'s Champion', function (s, x) { return 4 + 3 * body(x) * Math.min(3, vl(x)); }); val('Ajani, Mentor of Heroes', function (s, x) { return x.cr ? 3 + 3 * vl(x) : 2; }); val('Inspiring Call', function (s, x) { return x.low ? 0 : P.card * x.cnt * 0.9; }); val('Distant Melody', function (s, x) { return x.low ? 0 : P.card * Math.max(x.rab, M.ofKind(s, 1)) * 0.85 - 1.5; });
  val('Peek', function () { return 2.2; }); val('Serum Visions', function () { return 2.8; }); val('Stocking the Pantry', function (s, x) { return 0.8 + (x.bum || x.uni ? 2 * vl(x) : 0); }); val('Communal Brewing', function (s, x) { return (1 + x.a) * Math.min(3, x.hc) * vl(x) * 0.7; }); val('Aura Shards', function (s, x) { return 2 + Math.min(3, x.hc) + topAE(s) * 0.7; }); val('Swiftfoot Boots', function () { return 0.7; });
  val('Food Coma', function (s) { return topFoe(s, true) * P.away + 0.5; }); val('Sheltered by Ghosts', function (s, x) { return x.cr ? topFoe(s) * P.away + 1.5 : 0; });
  var MAKE = {}; ['Hop to It', 'Tempt with Bunnies', 'Carrot Cake', 'Season of the Burrow', 'Head of the Homestead', 'Esika\'s Chariot', 'Elspeth, Sun\'s Champion', 'Court of Grace', 'Leonin Warleader', 'Warren Warleader', 'For the Common Good'].forEach(function (n) { MAKE[k(n)] = 1; });
  function topFoe(s, c) { var r = M.refs(s, c ? M.isCreature : function (p) { return !(C[p.k].ty & 1); })[0]; return r ? M.worthOf(s, M.ref(s, r)) : 0; } function topAE(s) { var r = M.refs(s, M.isAE)[0]; return r ? M.worthOf(s, M.ref(s, r)) : 0; }
  function worth(s, c, x) { var f = V[c]; return f ? f(s, x) : C[c].saves && s.tr ? P.hold : C[c].counters ? 1.5 : (C[c].ty & 1) ? (x.lands < 6 ? 6 : 1) : 1; }
  function keepVal(s, c, x) { if (C[c].ty & 1) { var n = x.lands + s.hand.filter(function (h) { return C[h].ty & 1; }).length; return n <= 5 ? 20 : n <= 7 ? 5 : 1; } var v = worth(s, c, x), t = M.castCost(s, c, 'h').tot; return t > x.lands + x.ramp + 3 ? v * 0.4 : v; }

  // ---- lands
  function maskOf(s, c) { var d = C[c]; return d.fetch ? 19 : d.crMana ? d.crMana : d.manaNow ? d.manaNow(s, { i: -1 })[0] & 19 : (d.mm || 0) & 19; }
  function landVal(s, c, x) {
    var d = C[c], have = 0, m = maskOf(s, c), v = 5, i, tap = d.tapped && d.tapped(s, { i: -1 }, {}); s.bf.forEach(function (p) { if (C[p.k].ty & 1) have |= maskOf(s, p.k); });
    for (i = 0; i < 5; i++) if ((19 & (1 << i)) && (m & (1 << i))) v += have & (1 << i) ? 0.12 : P.col + (i === 1 ? -1 : 0); if (!m) v -= 2.5; if (d.crMana) v -= 0.8; if (tap) v -= 1.2; if (d.n === 'Fabled Passage' && x.lands < 3) v -= 0.6; return v;
  }
  function legalLand(s, x) { if (s.ld >= 1) return null; var b = null, v = -1e9; M.uniq(s.hand).forEach(function (c) { if (!(C[c].ty & 1)) return; var q = landVal(s, c, x); if (q > v) { v = q; b = { t: 'land', k: c }; } }); return b; }
  function splits(s, ids, first) {
    var at = ids.map(function (id) { var p = M.byId(s, id); return { id: id, q: Math.max(0, M.power(s, p)) }; }), al = []; s.opp.forEach(function (o, i) { if (!o.out) al.push({ i: i, left: o.l }); }); al.sort(function (a, b) { return a.left - b.left; }); return X.splits(at, al, first ? look(s).pw + P.base : 0);
  }

  // ---- answering questions
  function pick(o, f) { var b = o[0], v = -1e9; o.forEach(function (a) { var q = f(a); if (q > v) { v = q; b = a; } }); return b; }
  /* Who should get a counter? fly: it also flies this turn. */
  function hugVal(s, i, fly) { var p = M.byId(s, i), v = Math.max(0, M.power(s, p)) * 0.15 + (C[p.k].tok ? 0 : 0.2), kk = M.kws(s, p), others = M.myCreatures(s).length - 1; if (p.k === PUP && s.used.indexOf(p.i) < 0) v += others * (others > 1 ? 1.1 : 0.5); if (fly && s.ph === 'm1' && !s.went && M.canAttack(s, p)) v += (Math.max(0, M.power(s, p)) + 1) * (kk & (KW.FLY | KW.UNB) ? 0.2 : 1.1); if (kk & 8192) v += 0.6; return v; }
  function kindest(s) { return function (a) { return s.fi ? -M.F.threat(s, a.o) - s.opp[a.o].hand.length * 0.3 : -s.opp[a.o].l; }; } // the free card goes to whoever is furthest behind
  function answer(s, x) {
    var e = s.pend[0], o = M.choices(s, e); if (o.length === 1) return o[0];
    switch (e.k) {
      case 'bumwho': case 'tat': return pick(o, kindest(s)); case 'bumhug': return pick(o, function (a) { return hugVal(s, a.tg, 1); }); case 'hug': case 'spread': return pick(o, function (a) { return hugVal(s, a.tg); });
      case 'copytok': return pick(o, function (a) { var p = M.byId(s, a.tg); return M.isCreature(p) ? M.worthOf(s, p) : 0; }); case 'dig': return pick(o, function (a) { return a.v ? 0 : 1 + worth(s, a.k, x); }); case 'away': case 'shards': return pick(o, function (a) { return a.v ? 0 : M.worthOf(s, M.ref(s, a.tg)); });
      case 'warren': var n = s.atk ? s.atk.length : 0; return pick(o, function (a) { return a.v === 'big' ? n * 1.1 : 1 + body(x) + (s.opp[a.o].l < 12 ? 0.2 : 0); });
      case 'season': return pick(o, function (a) { return a.v === 'done' ? -1 : a.v === 'rab' ? body(x) : a.v === 'away' ? M.worthOf(s, M.ref(s, a.tg)) * P.away * 0.5 - 0.8 : worth(s, a.k, x) / 3; }); case 'brew': return o[0];
      case 'find': return pick(o, function (a) { return a.v ? (e.may && s.kt ? 1e6 : -99) : landVal(s, a.k, x); }); case 'arrange': return pick(o, function (a) { return keepVal(s, a.k, x); }); case 'scry': return o[keepVal(s, e.cards[0], x) >= 3.2 ? 0 : 1];
      case 'discard': case 'bottom': return pick(o, function (a) { return -keepVal(s, a.k, x); }); case 'respond': return respond(s, x, e, o); default: return o[0];
    }
  }
  function respond(s, x, e, o) {
    var y = M.SPELLS[e.sp | 0]; if (e.ev === 'big' || e.ev === 'ctr' || e.ev === 'art') { var big = e.ev === 'ctr' ? 5 : e.c !== undefined ? C[e.c].c.tot : y.mv; return pick(o, function (a) { return a.v ? 0 : a.act.t === 'cast' && C[a.act.k].counters ? big - 4.5 : -1; }); }
    if (e.ev === 'wrath') return pick(o, function (a) { if (a.v) return 0; if (a.act.t !== 'cast') return -1; if (C[a.act.k].counters) return x.pw - 3; return C[a.act.k].n === 'Inspiring Call' && !y.exile ? x.cnt - 2 : -1; });
    var aim = M.byId(s, e.tg); if (!aim || M.hexed(s, aim) || M.worthOf(s, aim) < 4.5) return o[0];
    return pick(o, function (a) { if (a.v) return 0; var q = a.act, d = q.t === 'cast' ? C[q.k] : null; if (!d) return q.a === 0 ? 6 : 4; if (d.counters) return 6.5; if (d.n === 'Tamiyo\'s Safekeeping') return q.tg === e.tg ? 8 : -1; if (d.n === 'Reverent Mantra') return q.pitch === undefined ? 3 : 5 - worth(s, q.pitch, x) * 0.3; if (d.n === 'Inspiring Call') return !y.exile && !y.bounce && aim.c > 0 ? 7 : -1; return -1; });
  }

  // ---- one step of a turn
  var ORDER = {}; ['Sol Ring', 'Utopia Sprawl', 'Arcane Signet', 'Explore', 'Farseek', 'Cultivate', 'Chromatic Lantern', 'Tender Wildguide', 'Patchwork Banner', 'Anointed Procession', 'Ms. Bumbleflower', 'Communal Brewing', 'Stocking the Pantry', 'Hinterland Sanctifier', 'Good-Fortune Unicorn', 'Caretaker\'s Talent', 'Enduring Innocence', 'Aura Shards', 'Goreclaw, Terror of Qal Sisma', 'Generous Pup', 'Tataru Taru', 'Valley Questcaller', 'Serum Visions', 'Peek'].forEach(function (n, i) { ORDER[k(n)] = 60 - i; }); ['Inspiring Call', 'Distant Melody', 'For the Common Good'].forEach(function (n) { ORDER[k(n)] = 2; });
  var KWAIN = k('Kwain, Itinerant Meddler'), ELS = k('Elspeth, Sun\'s Champion'), AJA = k('Ajani, Mentor of Heroes'), CHA = k('Esika\'s Chariot'), TAL = k('Caretaker\'s Talent'), CITY = k('Three Tree City'), OAK = k('Oakhollow Village'), LUP = k('Lupinflower Village'), PAN = k('Stocking the Pantry'), CAKE = k('Carrot Cake'), FOOD = k('Food'), NEX = k('Maskwood Nexus'), WILD = k('Tender Wildguide'), GOOD = k('For the Common Good'), SWO = k('Swords to Plowshares'), GIFT = k('Generous Gift'), MAN = k('Reverent Mantra'), COMA = k('Food Coma'), GHO = k('Sheltered by Ghosts'), MEL = k('Distant Melody');
  function ids(s) { var o = []; s.bf.forEach(function (p) { if (M.canAttack(s, p) && M.power(s, p) > 0) o.push(p.i); }); return o; }
  function ab(p, a, x) { return Object.assign({ t: 'ab', p: p.i, a: a }, x || {}); }
  function step(s) {
    var x = look(s), i, p, a, L, d; if (s.pend.length) return s.pend[0].k === 'block' ? X.block(s) : answer(s, x); if (s.ph === 'cb') return { t: 'dmg' }; if (s.ph === 'xt') return { t: 'next' }; if (s.ph === 'ot') return window_(s, x);
    var main1 = s.ph === 'm1'; a = legalLand(s, x); if (a) return a;
    for (i = 0; i < s.bf.length; i++) { p = s.bf[i]; d = C[p.k]; if (d.fetch && !p.tp && s.life > 3) return ab(p, 0); if (p.k === ELS && !p.st) { var them = 0, us = 0; M.foes(s, M.isCreature).forEach(function (q) { if (M.power(s, q) >= 4) them += M.worthOf(s, q); }); M.myCreatures(s).forEach(function (q) { if (M.power(s, q) >= 4) us += M.worthOf(s, q) * 1.3; }); return ab(p, p.n >= 7 ? 2 : p.n >= 3 && them - us > 14 ? 1 : 0); } if (p.k === AJA && !p.st) return ab(p, p.n >= 8 && s.life < 60 ? 2 : x.cr ? 0 : 1); if (p.k === CITY && !p.tp && x.rab >= 4) { a = useCity(s, p, x); if (a) return a; } }
    a = nextPlay(s, x, main1); if (a) return a;
    if (main1) {
      for (i = 0; i < s.bf.length; i++) { p = s.bf[i]; if (p.k === CHA && !p.tp && !p.an && !p.sk) { L = M.crew(s, p); if (L && L.reduce(function (n, q) { return n + (M.canAttack(s, q) ? M.power(s, q) : 0); }, 0) < 4) return ab(p, 0); } if (p.k === OAK && !p.tp && M.canPay(s, C[OAK].ab[0].c, p.i) && s.bf.filter(function (q) { return q.sk && M.isCreature(q) && M.isRabbit(s, q); }).length >= 2) return ab(p, 0); }
      var all = ids(s); if (all.length) { if (!s.fi) return { t: 'atk', as: splits(s, all, true) }; var rm = remove(s, x); if (rm) return rm; var pa = X.pickAttack(s, all, splits); if (pa) return { t: 'atk', as: pa }; }
    }
    return spare(s, x) || { t: 'end' };
  }
  /* Three Tree City is worth using when it makes something castable. */
  function useCity(s, p, x) { if (!M.canPay(s, C[CITY].ab[0].c, p.i)) return null; var m = M.manaLeft(s), n = m - 3 + x.rab; if (n <= m) return null; var b = null; s.hand.concat(s.cz ? [BUM] : []).forEach(function (c) { if (C[c].ty & 1) return; var t = M.castCost(s, c, c === BUM ? 'c' : 'h'); if (t.tot > m && t.tot <= n && (!b || t.tot > b.tot)) b = t; }); return b ? ab(p, 0, { mode: b.pips[0] || !b.pips[4] ? 0 : 2 }) : null; }
  /* What to do with mana and creatures that are left over. */
  function spare(s, x) {
    var i, p, m = M.manaLeft(s), hold = s.tr && s.hand.some(function (c) { return C[c].saves || C[c].counters; }) ? 1 : 0; for (i = 0; i < s.bf.length; i++) { p = s.bf[i];
      if (p.k === TAL && p.n < 3 && x.tok && M.canPay(s, C[TAL].ab[p.n - 1].c) && m - hold >= C[TAL].ab[p.n - 1].c.tot) return ab(p, p.n - 1); if (p.k === PAN && p.n > 0 && !x.low && m - hold >= 2) return ab(p, 0); if (p.k === CAKE && !p.tp && m - hold >= 2 && s.turn > 4) return ab(p, 0); if (p.k === FOOD && !p.tp && m - hold >= 2 && (s.life < 30 || x.gain)) return ab(p, 0); if (p.k === NEX && !p.tp && m - hold >= 3) return ab(p, 0); if (p.k === LUP && !p.tp && x.lands > 6 && M.canPay(s, C[LUP].ab[0].c, p.i)) return ab(p, 0); if (p.k === KWAIN && !p.tp && M.ready(s, p) && !x.low) return ab(p, 0); if (p.k === WILD && !p.tp && M.ready(s, p) && s.ph === 'm2') return ab(p, 1 - 1); }
    return null;
  }
  function remove(s, x) { void x; var l = M.refs(s, function (p) { return !(C[p.k].ty & 1); }), r = l[0], v = r ? M.worthOf(s, M.ref(s, r)) : 0, c = M.refs(s, M.isCreature)[0], cv = c ? M.worthOf(s, M.ref(s, c)) : 0; if (cv > 7 && s.hand.indexOf(SWO) >= 0 && M.canPay(s, C[SWO].c)) return { t: 'cast', k: SWO, f: 'h', tg: c }; if (v > 8 && s.hand.indexOf(GIFT) >= 0 && M.canPay(s, C[GIFT].c)) return { t: 'cast', k: GIFT, f: 'h', tg: r }; return null; }
  function nextPlay(s, x, main1) {
    var m = M.manaLeft(s), items = [];
    function put(c, f, a, v, cost) { if (v < 0.5 || cost.tot > m || !M.canPay(s, cost, 0, 0, C[c])) return; if (x.bum && c !== BUM) v += 1 + vl(x) * 1.2; items.push({ a: Object.assign({ t: 'cast', k: c, f: f }, a), c: cost.tot, v: v, o: ORDER[c] || ((C[c].ty & 2) ? 25 - C[c].c.tot : 15) }); }
    function add(c, f) {
      var d = C[c], v, w; if ((d.ty & 1) || d.counters || d.saves === 1 || c === SWO || c === GIFT || c === MAN || (d.kw & 1024 && !main1 && s.fi)) return; v = worth(s, c, x);
      if (c === GOOD) { w = M.ways(s, c, f).filter(function (a) { return M.canPay(s, M.castCost(s, c, f, a), 0, 0, d); }); w.sort(function (a, b) { return b.x - a.x || M.worthOf(s, M.byId(s, b.tg)) - M.worthOf(s, M.byId(s, a.tg)); }); if (w.length && w[0].x >= 2) put(c, f, w[0], w[0].x * (body(x) + Math.max(0, M.power(s, M.byId(s, w[0].tg)) - 1) * vl(x)), M.castCost(s, c, f, w[0])); return; }
      if (d.xm) { w = M.ways(s, c, f); if (!w.length) return; var have = 0; s.bf.forEach(function (p) { if (C[p.k].ty & 1) have |= maskOf(s, p.k); }); w = w.filter(function (a) { return a.mode === (have & 1 ? have & 2 ? 0 : 1 : 0); }); w.sort(function (a, b) { return M.byId(s, a.tg).tp - M.byId(s, b.tg).tp; }); put(c, f, w[0], v, M.castCost(s, c, f)); return; }
      if (c === GHO) { w = pick(M.ways(s, c, f).concat([{}]), function (a) { return a.tg === undefined ? -9 : M.worthOf(s, M.byId(s, a.tg)); }); if (w.tg !== undefined && topFoe(s) > 3) put(c, f, w, v, M.castCost(s, c, f)); return; } if (c === COMA && topFoe(s, true) < 4) return;
      if (c === MEL) { w = pick(M.ways(s, c, f), function (a) { return M.ofKind(s, a.mode); }); put(c, f, w, v, M.castCost(s, c, f)); return; } if (d.n === 'Peek') { put(c, f, M.ways(s, c, f)[0], v, M.castCost(s, c, f)); return; }
      if (d.alts && d.alts.off) { put(c, f, { alt: 'off' }, v + body(x) + (c === WILD ? 1 : 1.5 * vl(x)), M.castCost(s, c, f, { alt: 'off' })); } put(c, f, {}, v, M.castCost(s, c, f));
    }
    M.uniq(s.hand).forEach(function (c) { add(c, 'h'); }); if (s.cz) add(BUM, 'c'); if (!items.length) return null;
    var hold = 0; if (s.tr && !s.ez && s.rd >= 3 && x.pw >= 7) s.hand.forEach(function (c) { if (C[c].saves === 1 && c !== MAN) hold = 1; }); var pk = X.best(items, m); if (hold && m > hold) { var hk = X.best(items, m - hold); if (hk.v + P.hold >= pk.v) pk = hk; }
    var go = null; pk.l.forEach(function (it) { if (!go || it.o > go.o) go = it; }); return go ? go.a : null;
  }
  function window_(s, x) { for (var i = 0; i < s.bf.length; i++) { var p = s.bf[i]; if (p.k === KWAIN && !p.tp && M.ready(s, p) && !x.low) return ab(p, 0); if (p.k === PAN && p.n > 0 && !x.low && M.manaLeft(s) >= 2) return ab(p, 0); } var f = null; s.hand.forEach(function (c) { var d = C[c]; if ((d.kw & 1024) && M.canPay(s, M.castCost(s, c, 'h'), 0, 0, d)) f = { t: 'cast', k: c, f: 'h' }; }); return f || { t: 'next' }; }

  /* Which choices are worth looking at in the search. Everything else is legal but pointless here. */
  function worthTrying(s, a) {
    if (s.fi) { var wf = X.worthFight(s, a); if (wf !== undefined) return wf; } var e = s.pend[0], d, p, r;
    function among(n, f) { var o = M.choices(s, e).slice().sort(function (b, c) { return f(c) - f(b); }).slice(0, n); return o.some(function (z) { return JSON.stringify(z) === JSON.stringify(a); }); }
    if (e) switch (e.k) { case 'bumwho': case 'tat': return among(1, kindest(s)); case 'bumhug': return among(3, function (z) { return hugVal(s, z.tg, 1); }); case 'hug': case 'spread': return among(2, function (z) { return hugVal(s, z.tg); }); case 'brew': return a.v === M.alive(s) || a.v === 0; case 'season': return a.v === 'rab' || (a.v === 'away' ? a.tg === M.refs(s, function (q) { return !(C[q.k].ty & 1); })[0] : a.v === 'back' && among(3, function (z) { return z.k === undefined ? 99 : worth(s, z.k, look(s)); })); case 'away': case 'shards': return a.v === 'no' || among(2, function (z) { return z.tg ? M.worthOf(s, M.ref(s, z.tg)) : -1; }); case 'copytok': return among(2, function (z) { return M.worthOf(s, M.byId(s, z.tg)); }); default: return true; }
    switch (a.t) {
      case 'cast': d = C[a.k]; if (a.k === SWO) return typeof a.tg === 'string' && a.tg === M.refs(s, M.isCreature)[0]; if (a.k === GIFT) return a.tg === M.refs(s, function (q) { return !(C[q.k].ty & 1); })[0]; if (d.n === 'Tamiyo\'s Safekeeping') return false;
        if (a.k === MAN) { if (s.ph !== 'm1' || a.pitch !== undefined || !s.fi) return false; var col = 0; M.foes(s, M.isCreature).forEach(function (q) { if (!q.tp) col |= C[q.k].col; }); return !!(col & (1 << a.mode)); }
        if (a.k === GOOD) return !M.canPay(s, M.castCost(s, a.k, a.f, { x: a.x + 1 }), 0, 0, d) && a.tg === answer1(s); if (a.k === MEL) return M.ofKind(s, a.mode) >= 2; if (d.n === 'Peek') return a.tg === M.ways(s, a.k, a.f)[0].tg; if (d.n === 'Inspiring Call') return look(s).cnt > 0;
        if (a.k === GHO) { r = M.myCreatures(s).slice().sort(function (b, c) { return M.worthOf(s, c) - M.worthOf(s, b); })[0]; return r && r.i === a.tg; } if (d.xm) return M.byId(s, a.tg) === s.bf.filter(function (q) { return (C[q.k].ty & 1) && M.ways(s, a.k, a.f).some(function (w) { return w.tg === q.i; }); }).sort(function (b, c) { return b.tp - c.tp; })[0]; return true;
      case 'ab': p = M.byId(s, a.p); d = C[p.k]; if (p.k === OAK || p.k === CHA) return s.ph === 'm1'; if (p.k === CITY) return a.mode !== 1 && look(s).rab >= 4; if (d.n === 'Swiftfoot Boots') return a.tg === (M.myCreatures(s).slice().sort(function (b, c) { return M.worthOf(s, c) - M.worthOf(s, b); })[0] || {}).i; if (p.k === AJA && a.a === 2) return s.life < 60; if (p.k === ELS && a.a === 1) return M.foes(s, M.isCreature).some(function (q) { return M.power(s, q) >= 4; }); if (p.k === CAKE || p.k === FOOD) return s.ph === 'm2' || look(s).gain > 0; return true;
      default: return true;
    }
  }
  function answer1(s) { var b = null; s.bf.forEach(function (p) { if (M.isTok(p) && C[p.k].ty && (!b || M.worthOf(s, p) > M.worthOf(s, b))) b = p; }); return b && b.i; }
  function openWhy(s) {
    var h = s.hand.map(function (c) { return C[c]; }), l = h.filter(function (d) { return d.ty & 1; }), mask = 0, early = h.filter(function (d) { return !(d.ty & 1) && d.c.tot <= 3 && !d.counters && !d.saves; }), big = h.filter(function (d) { return d.c.tot >= 5; }), num = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'], r = []; s.hand.forEach(function (c) { if (C[c].ty & 1) mask |= maskOf(s, c); });
    if (!l.length) r.push('No lands. You couldn\'t play anything.'); else if (l.length === 1) r.push('Only one land. You\'d be stuck waiting for more.'); else if (l.length >= 6) r.push(num[l.length] + ' lands and almost nothing to play with them.'); else r.push(num[l.length] + ' lands is ' + (l.length === 2 ? 'a little low, but it can work.' : l.length === 5 ? 'a little high, but it can work.' : 'just right.'));
    if (l.length > 1 && l.length < 6) { if (early.length >= 2) r.push(early[0].sn + ' and ' + early[1].sn + ' are cheap, so you can play early.'); else if (early.length) r.push(early[0].sn + ' is the only cheap card.'); else r.push('Nothing cheap to play in the first turns.'); if (!(mask & 1) && !(mask & 16)) r.push('None of these lands make green or white, which most of your cards need.'); else if (big.length >= 3) r.push(num[big.length] + ' cards cost five or more, so they\'d wait in your hand.'); } return r.slice(0, 3);
  }
  M.PLAY = M.PLAY || {};
  M.PLAY.bumble = { step: step, splits: splits, worthTrying: worthTrying, look: look, worth: worth, rate: function (s) { return look(s).pw; }, base: P.base, effort: 0.16, nodes: 800, need: function (s, o) { return Math.max(0, o.l); }, hitFor: function (s, p) { return Math.max(0, M.power(s, p)); }, handWhy: openWhy, kindest: kindest };
})(MTG);
