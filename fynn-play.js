// How a sensible player plays the Fynn deck. The move-picker uses this to finish a game quickly from any position,
// thousands of times, so it has to be fast and decent, not perfect.
'use strict';
if (typeof require !== 'undefined' && typeof MTG === 'undefined') { require('./engine.js'); require('./fynn.js'); }
(function (M) {
  var C = M.CARDS, K = M.K, KW = M.KW;
  function k(n) { if (K[n] === undefined) throw new Error('no card ' + n); return K[n]; }
  var FYNN = k('Fynn, the Fangbearer'), VOR = k('Vorinclex, Monstrous Raider');
  // tuned by tools/tune.js: what things are worth, in poison counters
  var P = M.FYNN_P = { dt: 1, fy: 1, mana: 1.125, card: 0.485, eng: 0.459, big: 0.56, pro: 0.902, L0: 3.27, tri: 0.732, reserve: 4, dork: 2.58, lib: 1, life: 24, pz: 0.7, min: 0.35, fin: 4, tut: 0.75 };

  function look(s) {
    var x = { fy: 0, v: 1, dt: 0, oth: 0, inf: 0, all: 0, eng: 0, prol: 0, lands: 0, a: 0, pz: 0, need: 0, cr: 0, sick: 0, whis: 0, proj: 0, maxcr: 0, hc: 0, protect: 0 }, i, p, d;
    for (i = 0; i < s.bf.length; i++) {
      p = s.bf[i]; d = C[p.k];
      if (p.k === FYNN) x.fy = 1; if (d.dbl) x.v = 2; if (d.atkDT || d.tapDT) x.all = 1;
      if (d.ty & 1) x.lands++;
      if (d.ty & 2) { x.cr++; if (d.kw & 512) continue; if (d.kw & 1) x.dt++; else x.oth++; if (d.kw & 2) x.inf++; if (p.sk && !(d.kw & 8)) x.sick++; }
      if (d.onCastC) x.whis = 1; if (d.onEnter && d.ty === 8) x.proj = 1; if (d.late || d.onLand) x.prol++;
      if (d.onHit && !d.late && p.k !== FYNN) x.eng++;
    }
    for (i = 0; i < s.opp.length; i++) { p = s.opp[i]; if (p.out) continue; x.a++; if (p.p > 0) x.pz++; x.need += Math.max(0, 10 - p.p); var nc = M.foeCreatures(s, i).length; if (nc > x.maxcr) x.maxcr = nc; }
    for (i = 0; i < s.hand.length; i++) if (C[s.hand[i]].ty & 2) x.hc++;
    x.h = 2 * x.v;
    var hitters = x.dt + (x.all ? x.oth : 0);
    x.rate = (x.fy ? x.h * hitters : 0) + x.inf * x.v + x.prol * x.a * 0.8;
    x.L = Math.min(6, Math.max(0.6, x.need / (x.rate + P.L0)));
    x.hitters = hitters;
    return x;
  }

  /* What a card is worth right now, in poison counters. */
  var V = {};
  function val(n, f) { V[k(n)] = f; }
  C.forEach(function (d) { // plain creatures first; the special ones follow
    if (!(d.ty & 2) || d.tok) return;
    V[d.k] = function (s, x) { var per = (d.kw & 1) || x.all ? x.h : (d.kw & 2) ? d.p * x.v : 0.25 * d.p / 4; per += (d.tox || 0) * x.v; return P.dt * per * ((d.kw & 8) ? x.L : Math.max(0, x.L - 1) + 0.3) + (x.whis || x.proj ? P.card : 0); };
  });
  function dorky(n) { var b = V[k(n)]; val(n, function (s, x) { return b(s, x) + P.dork * Math.max(0, 5 - x.lands) * 0.5; }); }
  dorky('Nightshade Dryad'); dorky('Noxious Newt');
  function vL(x) { return Math.max(0.2, x.L - 1); }
  val('Fynn, the Fangbearer', function (s, x) { return P.fy * (2 * x.hitters * x.L + 2 * Math.min(3, x.hc) * vL(x) + 2); });
  val('Beast Whisperer', function (s, x) { return P.eng * P.card * Math.min(x.hc + 0.4 * x.L, 1.2 * x.L) + 0.5; });
  val('Guardian Project', function (s, x) { return P.eng * P.card * Math.min(x.hc + 0.4 * x.L, 1.2 * x.L); });
  val('Toski, Bearer of Secrets', function (s, x) { return P.eng * P.card * (x.dt + x.oth - x.sick + (x.L > 1.3 ? (x.cr + 1) * vL(x) * 0.7 : 0)); });
  val('Ohran Frostfang', function (s, x) { return P.eng * P.card * (x.dt + x.oth - x.sick + (x.cr + 1) * vL(x) * 0.7) + (x.fy && !x.all ? x.h * (x.oth * x.L + vL(x)) : 0); });
  val('Saryth, the Viper\'s Fang', function (s, x) { return (x.fy && !x.all ? x.h * x.oth * x.L : 0) + 0.8 * vL(x); });
  val('Bow of Nylea', function (s, x) { return (x.fy && !x.all ? x.h * x.oth * x.L : 0) + 0.5; });
  val('Harmonize', function () { return P.card * 3; });
  val('Sylvan Library', function (s, x) { return P.lib * P.card * 1.3 * vL(x); });
  val('Evolution Sage', function (s, x) { return P.pro * x.v * (x.pz + (x.a - x.pz) * 0.4) * 0.55 * vL(x) + 0.3; });
  val('Bloated Contaminator', function (s, x) { return P.pro * x.v * (1 + 0.7 * x.a + (x.all && x.fy ? 2 : 0)) * vL(x); });
  val('Contaminant Grafter', function (s, x) { return P.pro * x.v * (1 + 0.8 * x.a + (x.all && x.fy ? 2 : 0)) * vL(x) + P.card * x.L * 0.7; });
  val('Contagion Engine', function (s, x) { return P.pro * x.v * 2 * x.a * vL(x) * 0.8; });
  val('Sword of Truth and Justice', function (s, x) { return x.cr ? P.pro * x.v * x.a * 0.7 * vL(x) : 0.2; });
  val('Tyrranax Rex', function (s, x) { return P.big * (4 + (x.all && x.fy ? 2 : 0)) * x.v * x.L; });
  val('Vorinclex, Monstrous Raider', function (s, x) { return x.v > 1 ? 0 : P.big * (x.rate + 1 + (x.all && x.fy ? 4 : 0)) * x.L * 0.9; });
  val('Hornet Queen', function (s, x) { return P.big * 5 * x.h * vL(x) * 0.85; });
  val('Defense of the Heart', function (s, x) { var soon = x.maxcr >= 3; return x.L > 1.2 ? P.big * (soon ? 6 * x.L : 2.2 * vL(x)) : 0; });
  val('Elven Chorus', function (s, x) { return P.eng * (P.card * 0.8 * vL(x) + 0.5 * x.cr); });
  val('Sol Ring', function (s, x) { return P.mana * Math.max(0.3, 5 - x.lands * 0.6); });
  val('Nature\'s Lore', function (s, x) { return P.mana * Math.max(0.2, (5 - x.lands) * 0.55); });
  val('Thirsting Roots', function (s, x) { return x.lands < 5 && !s.ld && !hasLand(s) ? (x.lands < 3 ? 6 : 3) : P.pro * x.pz * x.v; });
  val('Smell Fear', function (s, x) { return P.pro * x.pz * x.v; });
  val('Unnatural Restoration', function (s, x) { return P.pro * x.pz * x.v + 0.5 * P.card; });
  val('Infectious Bite', function (s, x) { return x.a * x.v + 0.4 * (x.a - x.pz); });
  val('Pollenbright Druid', function (s, x) { return P.pro * x.pz * x.v + (x.all && x.fy ? 2 * vL(x) : 0.1); });
  val('Rancor', function (s, x) { return x.inf ? 2 * x.v * x.L : 0.15; });
  val('Swiftfoot Boots', function (s, x) { return 0.3 + (s.tr ? 1.5 : 0); });
  val('Worldly Tutor', function (s, x) { return P.card * 1.1; });
  val('Hornet Nest', function (s, x) { return 0.05; });
  val('Viridian Corrupter', function (s, x) { return (2 * x.v + (x.all && x.fy ? 2 * x.v : 0)) * vL(x); });
  // the ones that joined later; how much they are worth was set by measuring
  var hm = V[k('Hit-Monkey')], mu = V[k('Mugato')], ZEN = k('Green Sun\'s Zenith'), SPHERE = k('Glistening Sphere'), CHAMP = k('Champion of Lambholt');
  val('Hit-Monkey', function (s, x) { return 2 * hm(s, x); });
  val('Mugato', function (s, x) { return 1.8 * mu(s, x); });
  val('Champion of Lambholt', function (s, x) { return (0.75 + 0.45 * x.h * x.hitters * (x.fy ? 1 : 0.5)) * vL(x); });
  val('Glistening Sphere', function (s, x) { return P.mana * Math.max(0.2, 5 - x.lands * 0.6) * 0.6 + P.pro * x.pz * x.v; });
  val('Wurmquake', function (s, x) { var n = 1; s.opp.forEach(function (o) { if (!o.out && o.p >= 3) n++; }); return n * x.v * (2.6 + (x.all && x.fy ? 4 : 0)) * vL(x); });
  val('Green Sun\'s Zenith', function (s, x) { var z = zenith(s, x, x.lands)[0]; return z ? z.v : 0; });
  function fast(c) { return M.FILT.greencr(C[c]) && !!(C[c].kw & KW.HA); } // it can attack at once, so it may be the one that wins
  /* What the Zenith could bring out for up to max mana: the best creature at each cost, the best of those first. */
  function zenith(s, x, max) { var by = {}; M.uniq(s.lib).forEach(function (c) { var d = C[c], v; if (!M.FILT.greencr(d) || d.c.tot > max) return; v = worth(s, c, x) - 0.1; if (!by[d.c.tot] || v > by[d.c.tot].v) by[d.c.tot] = { x: d.c.tot, v: v }; }); return Object.keys(by).map(function (n) { return by[n]; }).sort(function (a, b) { return b.v - a.v; }); }
  function hasLand(s) { for (var i = 0; i < s.hand.length; i++) if (C[s.hand[i]].ty & 1) return true; return false; }
  function worth(s, c, x) { var f = V[c]; return f ? f(s, x) : (C[c].saves && s.tr ? 1.2 : 0.02); }

  // ---- who to attack
  function poisonOf(s, p, x) { return ((x.fy && M.atkDT(s, p) ? 2 : 0) + ((M.kws(s, p) & 2) ? Math.max(0, M.power(s, p)) : 0) + C[p.k].tox) * x.v; }
  /* The sensible ways to split an attack: finish players one at a time, or give everyone a counter first. */
  function splits(s, ids, first) {
    var x = look(s), at = ids.map(function (id) { var p = M.byId(s, id); return { id: id, q: poisonOf(s, p, x), n: M.power(s, p) }; }).sort(function (a, b) { return b.q - a.q || b.n - a.n; });
    var al = []; s.opp.forEach(function (o, i) { if (!o.out) al.push({ i: i, p: o.p, l: o.l }); });
    al.sort(function (a, b) { return b.p - a.p || a.l - b.l; });
    if (!al.length) return [];
    function focus(list, order, got) {
      var as = [], j = 0; got = got || {};
      list.forEach(function (c) {
        var o = order[j], left; while (j < order.length - 1 && order[j].p + (got[order[j].i] || 0) >= 10) j++; o = order[j]; left = 10 - o.p - (got[o.i] || 0);
        as.push([c.id, o.i]); got[o.i] = (got[o.i] || 0) + c.q; void left;
      });
      return as;
    }
    function tight(list, order) { // finish with the fewest attackers that do it
      var rest = list.slice(), as = [];
      order.forEach(function (o, j) {
        var need = 10 - o.p, last = j === order.length - 1, pick = [], sum = 0;
        if (last) { rest.forEach(function (c) { as.push([c.id, o.i]); }); rest = []; return; }
        for (var a = 0; a < rest.length && sum < need; a++) { pick.push(rest[a]); sum += rest[a].q; }
        if (sum < need) return; // can't finish this one
        for (a = 0; a < pick.length; a++) if (sum - pick[a].q >= need) { sum -= pick[a].q; pick.splice(a, 1); a--; }
        // swap the last for the smallest that still does it
        var lst = pick[pick.length - 1]; for (a = rest.length - 1; a >= 0; a--) if (pick.indexOf(rest[a]) < 0 && sum - lst.q + rest[a].q >= need) { pick[pick.length - 1] = rest[a]; break; }
        pick.forEach(function (c) { as.push([c.id, o.i]); rest.splice(rest.indexOf(c), 1); });
      });
      rest.forEach(function (c) { as.push([c.id, order[0].i]); });
      return as;
    }
    function spread(list, order) {
      var rest = list.slice(), as = [], got = {};
      order.filter(function (o) { return o.p === 0; }).forEach(function (o) { for (var a = rest.length - 1; a >= 0; a--) if (rest[a].q > 0) { as.push([rest[a].id, o.i]); got[o.i] = rest[a].q; rest.splice(a, 1); break; } });
      return as.concat(focus(rest, order, got));
    }
    var out = [focus(at, al), spread(at, al)];
    out.push(tight(at, al));
    if (first) { var bst = null, bc = 1e9; if (al.length === 1) return out[0]; for (var f = 0; f < 3; f++) { var cst = after(s, x, out[f], at); if (cst < bc - 1e-9) { bc = cst; bst = out[f]; } } return bst; }
    for (var r = 1; r < al.length; r++) out.push(focus(at, al.slice(r).concat(al.slice(0, r))));
    out.push(at.map(function (c, i) { return [c.id, al[i % al.length].i]; }));
    var seen = {}; return out.filter(function (as) { var key = as.slice().sort(function (a, b) { return a[0] - b[0]; }).join('|'); if (seen[key]) return false; seen[key] = 1; return true; });
  }
  /* Roughly how many more turns this attack leaves, counting what your cards add to it. */
  function after(s, x, as, at) {
    var g = [0, 0, 0], q = {}, pro = 0, graf = 0, i, up = 0; at.forEach(function (c) { q[c.id] = c.q; });
    as.forEach(function (a) { g[a[1]] += q[a[0]]; var p = M.byId(s, a[0]); if (C[p.k].late && C[p.k].onHit) pro++; s.bf.forEach(function (w) { if (w.at === p.i && C[w.k].late) pro++; }); });
    s.bf.forEach(function (w) { var d = C[w.k]; if (d.onHits) graf = 1; if (!w.tp && (w.k === BAST || w.k === ENG || w.k === CANK)) up += w.k === ENG ? 2 : 1; if (d.onLand) up++; });
    s.hand.forEach(function (c) { if (LATE[c]) up++; }); pro += graf; up = Math.min(up, 2);
    var left = [], r = x.rate + 3 * x.v, t = 0, sum = 0; for (i = 0; i < 3; i++) { var o = s.opp[i]; if (o.out) continue; var pp = o.p + g[i]; if (pp > 0 && pp < 10) pp += pro * x.v; if (pp >= 10) continue; if (pp > 0) pp += up * x.v * P.pz; left.push(Math.max(0.5, 10 - pp)); }
    left.sort(function (a, b) { return a - b; }); left.forEach(function (n) { t += Math.max(P.min, n / r); sum += t; });
    return 0.6 * t + 0.4 * sum / 3;
  }
  var PRO = {}; ['Evolution Sage', 'Bloated Contaminator', 'Contaminant Grafter', 'Contagion Engine', 'Karn\'s Bastion', 'Smell Fear', 'Unnatural Restoration', 'Pollenbright Druid', 'Cankerbloom', 'Sword of Truth and Justice', 'Glistening Sphere'].forEach(function (n) { PRO[k(n)] = 1; });

  // ---- answering questions
  function bestTarget(s, x, f) { var b = null, bv = -1; s.bf.forEach(function (p) { if (!M.isCreature(p)) return; var v = f(p); if (v > bv) { bv = v; b = p; } }); return b; }
  function answer(s, x) {
    var e = s.pend[0], o = M.choices(s, e), i, b, bv, v;
    if (o.length === 1) return o[0];
    function pick(f) { b = null; bv = -1e9; for (i = 0; i < o.length; i++) { v = f(o[i]); if (v > bv) { bv = v; b = o[i]; } } return b; }
    switch (e.k) {
      case 'find': return pick(function (a) { if (a.v) return e.may && s.kt ? 1e6 : -1; var free = e.to === 'bf', c = C[a.k], y = x; if (e.left > 1) return worth(s, a.k, y); return worth(s, a.k, y) * (free ? 1 : c.c.tot <= x.lands + 1 ? 1 : c.c.tot <= x.lands + 2 ? P.tut : 0.4) + (e.got.length && free && a.k > e.got[0] ? 0 : 0); });
      case 'druid': return x.pz ? o[0] : { t: 'ch', tg: (bestTarget(s, x, function (p) { return ((C[p.k].kw & 2) ? 5 : 1) + (C[p.k].tox ? 0.1 : 0); }) || {}).i };
      case 'rot': return pick(function (a) { var q = s.opp[a.o].p; return q === 0 ? 5 : q; });
      case 'syl1': return o[0];
      case 'reflex': return pick(function (a) { return a.v ? 0 : a.tg !== undefined ? 5 : -1; });
      case 'syl2':
        var pay8 = s.life >= P.life && s.life > 8; if (pay8) return o[0];
        return pick(function (a) { if (a.b.length !== 2) return -1e8; var h = lands(s); return -keepVal(s, a.b[0], x, h) - keepVal(s, a.b[1], x, h) + (keepVal(s, a.b[1], x, h) > keepVal(s, a.b[0], x, h) ? 0.01 : 0); });
      case 'graft': return pick(function (a) { return a.v ? -1 : landVal(s, a.k, x); });
      case 'discard': case 'bottom': var h2 = lands(s); return pick(function (a) { return -keepVal(s, a.k, x, h2); });
      case 'bow': return o[o.length - 1];
      case 'respond': return respond(s, x, e, o);
      default: return o[0];
    }
  }
  function lands(s) { return s.hand.filter(function (c) { return C[c].ty & 1; }).length; }
  function keepVal(s, c, x, nl) {
    if (C[c].ty & 1) { var want = x.lands + nl; return want <= 4 ? 6 : want <= 6 ? 2 : 0.3; }
    var v = worth(s, c, x), t = C[c].c.tot; return t > x.lands + 3 ? v * 0.35 : v + 0.2;
  }
  function respond(s, x, e, o) {
    if (e.ev === 'big' || e.ev === 'ctr' || e.ev === 'art') return o[0];
    var pass = o[0], best = pass, bv = 0.8;
    if (e.ev !== 'wrath') { var aim = M.byId(s, e.tg); if (!aim || M.hexed(s, aim)) return pass; } // already safe or gone
    else if (M.myCreatures(s).every(function (p) { return M.kws(s, p) & KW.IND; })) return pass;
    o.forEach(function (q) {
      if (!q.act) return; var a = q.act, v = 0, d = a.t === 'cast' ? C[a.k] : null;
      if (d) {
        if (e.ev !== 'wrath') { if (d.saves === 2 || a.tg === e.tg) { v = worth(s, M.byId(s, e.tg).k, x) - d.c.tot * 0.6; } }
        else if (d.saves === 2) v = 3 * x.cr; else if (d.n === 'Tamiyo\'s Safekeeping') { var p = M.byId(s, a.tg); if (p && M.isCreature(p) && !(M.kws(s, p) & KW.IND)) v = worth(s, p.k, x); }
      } else v = x.pz * x.v;
      if (v > bv) { bv = v; best = q; }
    });
    return best;
  }

  // ---- lands
  var LV = {}; [['Forest', 5], ['Inkmoth Nexus', 5.6], ['Karn\'s Bastion', 5.3], ['War Room', 5.15], ['Pendelhaven', 5.12], ['Boseiju, Who Endures', 5.05], ['Lair of the Hydra', 5.2], ['Rogue\'s Passage', 4.4], ['Access Tunnel', 4.5], ['Command Beacon', 4.6]].forEach(function (q) { LV[k(q[0])] = q[1]; });
  function landVal(s, c, x) {
    var d = C[c], v = LV[c] || 4, g = 0; s.bf.forEach(function (p) { if ((C[p.k].ty & 1) && (C[p.k].mm & 16)) g++; });
    if (!(d.mm & 16) && g < 2) v -= 3 - g; if (d.tapped && x.lands >= 2) v -= 0.6; if (d.tapped && x.lands < 2) v += 1; return v;
  }

  // ---- one step of a turn: the next thing to do, or null when done
  function step(s) {
    var x = look(s); if (s.pend.length) return s.pend[0].k === 'block' ? M.CORE.block(s) : answer(s, x);
    if (s.ph === 'cb') { var L = M.legal(s), b = L[L.length - 1], bq = 0; L.forEach(function (a) { if (a.t !== 'hab') return; var p = M.byId(s, a.tg), q = (x.fy && !M.atkDT(s, p) ? 2 : 0) + ((M.kws(s, p) & 2) ? 1 : 0); if (q > Math.max(bq, 1.5)) { bq = q; b = a; } }); return b; }
    if (s.ph === 'ot') return window_(s, x);
    var main1 = s.ph === 'm1', i, a;
    // land: hold it a moment if Evolution Sage is about to be cast
    var sage = K['Evolution Sage'], holdLand = false;
    if (!s.ld && hasLand(s)) {
      if (x.pz && s.hand.indexOf(sage) >= 0 && M.canPay(s, C[sage].c)) holdLand = true;
      if (holdLand) return { t: 'cast', k: sage, f: 'h' };
      if (!(main1 && x.prol && s.bf.some(function (p) { return p.k === sage; }) && x.pz < x.a && s.bf.some(function (p) { return M.canAttack(s, p); }) && !needLand(s, x))) {
        var bl = -1, bvv = -1e9; M.uniq(s.hand).forEach(function (c) { if (C[c].ty & 1) { var v = landVal(s, c, x); if (v > bvv) { bvv = v; bl = c; } } });
        return { t: 'land', k: bl };
      }
    }
    a = nextPlay(s, x, main1); if (a) return a;
    if (main1) {
      var ids = []; for (i = 0; i < s.bf.length; i++) if (M.canAttack(s, s.bf[i])) ids.push(s.bf[i].i);
      if (ids.length) { if (!s.fi) return { t: 'atk', as: splits(s, ids, true) }; var rm = M.CORE.remove(s, 7); if (rm) return rm; var pa = M.CORE.pickAttack(s, ids, splits); if (pa) return { t: 'atk', as: pa }; }
    }
    return { t: 'end' };
  }
  function needLand(s, x) { return s.hand.some(function (c) { return !(C[c].ty & 1) && C[c].c.tot === M.manaLeft(s) + 1; }); }

  var ORDER = {}; ['Sol Ring', 'Nature\'s Lore', 'Beast Whisperer', 'Guardian Project', 'Harmonize', 'Elven Chorus', 'Fynn, the Fangbearer', 'Vorinclex, Monstrous Raider', 'Tyrranax Rex', 'Questing Beast'].forEach(function (n, i) { ORDER[k(n)] = 50 - i; }); ORDER[SPHERE] = 49.5; ORDER[CHAMP] = 46.5;
  var LATE = {}; ['Smell Fear', 'Unnatural Restoration', 'Pollenbright Druid', 'Thirsting Roots'].forEach(function (n) { LATE[k(n)] = 1; });
  var TRI = k('Triumph of the Hordes'), INK = k('Inkmoth Nexus'), BAST = k('Karn\'s Bastion'), WAR = k('War Room'), ENG = k('Contagion Engine'), CANK = k('Cankerbloom'), LAIR = k('Lair of the Hydra'), BOOTS = k('Swiftfoot Boots'), SWORD = k('Sword of Truth and Justice'), TUT = k('Worldly Tutor'), AMB = k('Ambush Viper'), SAFE = {}; C.forEach(function (d) { if (d.saves) SAFE[d.k] = d.saves; });

  function nextPlay(s, x, main1) {
    var items = [], i, land = 0, dork = 0, src = M.sources(s); for (i = 0; i < src.length; i++) if (src[i].k < 8) land += src[i].a; else dork += src[i].a;
    s.pool.forEach(function (n) { land += n; });
    if (land + dork === 0 && !s.hand.some(function (c) { return C[c].c.tot === 0 && !(C[c].ty & 1); })) return null;
    var hand = M.uniq(s.hand), can = [], pzAfter = x.pz;
    if (main1) { s.bf.forEach(function (p) { if (M.canAttack(s, p)) can.push(p); }); if (can.length && (x.fy || x.inf)) pzAfter = Math.min(x.a, x.pz + can.length); }
    var fin1 = 0, fin2 = 0; s.opp.forEach(function (o) { if (!o.out && o.p > 0) { if (o.p + x.v >= 10) fin1++; if (o.p + 2 * x.v >= 10) fin2++; } }); fin1 = fin1 === x.a && x.a ? 40 : fin1 * P.fin; fin2 = fin2 === x.a && x.a ? 40 : fin2 * P.fin;
    var y = main1 && pzAfter !== x.pz ? Object.assign({}, x, { pz: pzAfter }) : x;
    hand.forEach(function (c) {
      var d = C[c]; if (d.ty & 1) return; if (c === TUT || (c === AMB && !(x.fy && 0))) { if (c === TUT || !main1 || x.L > 1.4) { if (c === TUT) return; } }
      if (SAFE[c]) return; var a = { t: 'cast', k: c, f: 'h' }, v = worth(s, c, y);
      if (c === TRI) {
        if (!main1 || !can.length) return; var now = 0, tri = 0; can.forEach(function (p) { var q = poisonOf(s, p, x); now += q; tri += q + ((M.kws(s, p) & 2) ? 1 : M.power(s, p) + 1) * x.v; });
        if (tri >= x.need) v = 60; else v = P.tri * (tri - now) - 5; if (v < 6) return;
      }
      if (d.aura) { var t = bestTarget(s, x, function (p) { return (M.canAttack(s, p) ? 1 : 0) + ((M.kws(s, p) & 2) ? 3 : 0); }); if (!t) return; a.tg = t.i; }
      if (c === K['Smell Fear']) { var m = M.myCreatures(s)[0]; if (!m) return; a.tg = m.i; }
      if (c === K['Infectious Bite']) { var m2 = M.myCreatures(s)[0], oi = firstWith(s); if (!m2 || !oi) return; a.tg = m2.i; a.foe = oi; }
      if (c === K['Thirsting Roots']) a.mode = (x.lands < 5 && !s.ld && !hasLand(s)) || !y.pz ? 0 : 1;
      if (c === K['Unnatural Restoration']) { var bg = null, bv = -1; M.uniq(s.grave).forEach(function (g) { if (C[g].ty & 48) return; var vv = (C[g].ty & 1) ? 0.1 : worth(s, g, x); if (vv > bv) { bv = vv; bg = g; } }); if (bg === null) return; a.tg = bg; v += bv * 0.4; }
      if (c === ZEN) { var z = zenith(s, x, land - 1)[0]; if (z && z.v > 0.7) { a.x = z.x; items.push({ a: a, c: z.x + 1, v: z.v, o: 47.5 }); } return; }
      if (v < 0.04) return;
      var late = (LATE[c] && !(c === K['Thirsting Roots'] && a.mode === 0)) || (c === SPHERE && x.pz > 0); if (late) v += fin1;
      items.push({ a: a, c: d.c.tot, v: v, late: late, o: late ? -5 : c === TRI ? -4 : ORDER[c] || (d.ty & 2 ? 10 : 5) });
    });
    if (s.cz) { var cc = 2 + 2 * s.tax; items.push({ a: { t: 'cast', k: FYNN, f: 'c' }, c: cc, v: worth(s, FYNN, x), o: ORDER[FYNN] }); }
    if (s.kt > 0 && s.bf.some(function (p) { return C[p.k].peek; })) { var tk = s.lib[s.lib.length - 1]; if ((C[tk].ty & 2)) items.push({ a: { t: 'cast', k: tk, f: 't' }, c: C[tk].c.tot, v: worth(s, tk, x) + P.card, o: 20 }); }
    s.bf.forEach(function (p) {
      var c = p.k; if (p.tp) return;
      if (c === INK && main1 && !p.an && !p.sk) items.push({ a: { t: 'ab', p: p.i, a: 0 }, c: 2, v: (1 + (x.all && x.fy ? 2 : 0)) * x.v, o: 1 });
      else if (c === LAIR && main1 && !p.an && !p.sk && x.fy && x.all) items.push({ a: { t: 'ab', p: p.i, a: 0, x: 1 }, c: 3, v: 2 * x.v, o: 1 });
      else if (c === BAST) items.push({ a: { t: 'ab', p: p.i, a: 0 }, c: 5, v: P.pro * y.pz * x.v + fin1, late: 1, o: -6 });
      else if (c === WAR) items.push({ a: { t: 'ab', p: p.i, a: 0 }, c: 4, v: P.card, o: 2 });
      else if (c === ENG) items.push({ a: { t: 'ab', p: p.i, a: 0 }, c: 4, v: P.pro * 2 * y.pz * x.v + fin2, late: 1, o: -6 });
      else if (c === CANK && (x.L < 1.3 || y.pz === 3 || fin1)) items.push({ a: { t: 'ab', p: p.i, a: 0 }, c: 1, v: P.pro * y.pz * x.v - (x.all && x.fy ? 2 : 0.2) * x.L + fin1, late: 1, o: -7 });
      else if (c === BOOTS && main1) { var t = bestTarget(s, x, function (q) { return q.i === p.at || q.tp || !q.sk || (M.kws(s, q) & (8 | 512)) ? -2 : poisonOf(s, q, x); }); if (t && poisonOf(s, t, x) > 0 && t.i !== p.at) items.push({ a: { t: 'ab', p: p.i, a: 0, tg: t.i }, c: 1, v: poisonOf(s, t, x), o: 0 }); }
      else if (c === SWORD && main1) { var at = p.at && M.byId(s, p.at); if (!at || !M.canAttack(s, at)) { var t2 = bestTarget(s, x, function (q) { return M.canAttack(s, q) ? 1 + ((M.kws(s, q) & 2) ? 4 : 0) : -2; }); if (t2 && M.canAttack(s, t2)) items.push({ a: { t: 'ab', p: p.i, a: 0, tg: t2.i }, c: 2, v: x.v * y.pz + ((M.kws(s, t2) & 2) ? 2 : 0), o: 0 }); } }
    });
    if (!items.length) return null;
    // hold mana for a protection spell once trouble can happen
    var hold = 0; if (s.tr && s.turn >= 3 && x.cr >= 2) hand.forEach(function (c) { if (SAFE[c]) { var h = C[c].c.tot; if (!hold || h < hold) hold = h; } });
    function best(m) { // knapsack: the set of plays worth most for this much mana
      var W = Math.min(m, 24), t = [], j, w; for (w = 0; w <= W; w++) t.push({ v: 0, l: null });
      for (j = 0; j < items.length; j++) for (w = W; w >= items[j].c; w--) { var nv = t[w - items[j].c].v + items[j].v; if (nv > t[w].v + 1e-9) t[w] = { v: nv, l: { j: j, n: t[w - items[j].c].l } }; }
      return t[W];
    }
    var pk = best(land), full = land;
    if (hold && land >= hold) { var hk = best(land - hold); if (hk.v + P.reserve >= pk.v) pk = hk; }
    if (dork) { var pd = best(land + dork); if (pd.v > pk.v + 2 * x.v * (x.fy ? 1 : 0.3)) { pk = pd; full += dork; } }
    var go = null; for (var n = pk.l; n; n = n.n) { var it = items[n.j]; if (main1 && it.late) continue; if (!go || it.o > go.o) if (payable(s, it.a)) go = it; }
    return go ? go.a : null;
  }
  function payable(s, a) { if (a.t === 'cast') return M.canPay(s, M.castCost(s, a.k, a.f, a)); var p = M.byId(s, a.p), d = C[p.k].ab[a.a]; return M.canPay(s, d.c, d.tap || d.self || d.x ? p.i : 0, a.x); }
  /* Other people's turns: a tutor, a surprise creature, or spare mana. */
  function window_(s, x) {
    var m = M.manaLeft(s); if (m > 0) {
      if (s.hand.indexOf(TUT) >= 0 && M.canPay(s, C[TUT].c)) return { t: 'cast', k: TUT, f: 'h' };
      if (s.hand.indexOf(AMB) >= 0 && M.canPay(s, C[AMB].c)) return { t: 'cast', k: AMB, f: 'h' };
      for (var i = 0; i < s.bf.length; i++) { var p = s.bf[i]; if (p.tp) continue; if ((p.k === BAST && x.pz) || (p.k === WAR && s.life > 5) || (p.k === ENG && x.pz)) { var a = { t: 'ab', p: p.i, a: 0 }; if (payable(s, a)) return a; } }
    }
    return { t: 'next' };
  }

  /* Which choices are worth looking at in the search. Everything else is legal but pointless. */
  function worthTrying(s, a) {
    if (s.fi) { var wf = M.CORE.worthFight(s, a); if (wf !== undefined) return wf; }
    var d, p; switch (a.t) {
      case 'ch': if (a.k === undefined || s.pend[0].ok !== 'greencr') return true; if (!s.zen) { var zx = look(s); s.zen = M.choices(s, s.pend[0]).filter(function (c) { return c.k !== undefined; }).sort(function (b, c) { return worth(s, c.k, zx) - worth(s, b.k, zx); }).slice(0, 6).map(function (c) { return c.k; }); } return s.zen.indexOf(a.k) >= 0 || fast(a.k);
      case 'cast':
        d = C[a.k]; if (d.n === 'Arachnogenesis' || d.n === 'Obscuring Haze' || d.n === 'Dolmen Gate') return false;
        if (d.n === 'Beast Within') return false;
        if (a.k === ZEN) return zenith(s, look(s), M.manaLeft(s) - 1).slice(0, 3).some(function (z) { return z.x === a.x; }) || s.lib.some(function (c) { return fast(c) && C[c].c.tot === a.x; });
        if (a.k === TUT && s.ph !== 'ot') return s.hand.indexOf(K.Harmonize) >= 0 || s.bf.some(function (q) { var w = C[q.k]; return w.onCastC || (w.onEnter && w.ty === 8) || q.k === WAR || (w.onHit && !w.late && q.k !== FYNN); });
        if (d.saves) { if (!s.bf.some(function (q) { return C[q.k].onAim; }) && !(d.n === 'Snakeskin Veil' && (M.kws(s, M.byId(s, a.tg)) & 2))) return false; p = M.byId(s, a.tg); if (!p || !M.isCreature(p)) return false; return d.n === 'Snakeskin Veil' ? (M.kws(s, p) & 2) || p === M.myCreatures(s)[0] : p === M.myCreatures(s)[0]; }
        if (d.n === 'Smell Fear') return a.foe === undefined ? a.tg === M.myCreatures(s)[0].i : (C[M.byId(s, a.tg).k].onHurt && a.foe === firstWith(s));
        if (d.n === 'Infectious Bite') return a.tg === M.myCreatures(s)[0].i && a.foe === firstWith(s);
        if (d.aura) { p = M.byId(s, a.tg); return M.canAttack(s, p) && ((M.kws(s, p) & 2) || !s.bf.some(function (q) { return M.canAttack(s, q) && (M.kws(s, q) & 2); })) && p === s.bf.filter(function (q) { return M.canAttack(s, q) && (M.kws(s, q) & 2) === (M.kws(s, p) & 2); })[0]; }
        return true;
      case 'ab':
        p = M.byId(s, a.p); d = C[p.k];
        if (d.n === 'Radioactive Spider' || d.n === 'Viridian Longbow' && a.a === 0) return false;
        if (d.n === 'Viridian Longbow') return typeof a.tg === 'number' || a.tg[0] === 'o' && (M.kws(s, M.byId(s, p.at)) & 2);
        if (d.n === 'Swiftfoot Boots') { var t = M.byId(s, a.tg); return s.ph === 'm1' && t.sk && !t.tp && !(M.kws(s, t) & (8 | 512)) && M.power(s, t) > 0 || (s.tr && t.k === FYNN); }
        if (d.n === 'Sword of Truth and Justice') return M.canAttack(s, M.byId(s, a.tg)) && s.ph === 'm1';
        if (d.n === 'Bow of Nylea') return a.mode === 0 && (M.kws(s, M.byId(s, a.tg)) & 2);
        if (d.n === 'Pendelhaven') { var q2 = M.byId(s, a.tg); return s.ph === 'm1' && !q2.tp && (M.kws(s, q2) & 2) && M.canAttack(s, q2); }
        if (d.n === 'Lair of the Hydra') return s.ph === 'm1' && a.x === 1 && !p.sk; if (d.n === 'Inkmoth Nexus') return s.ph === 'm1' && !p.sk;
        if (d.n === 'Command Beacon') return s.tax > 0;
        if (d.n === 'Saryth, the Viper\'s Fang') { var q3 = M.byId(s, a.tg); return C[q3.k].n === 'Karn\'s Bastion'; }
        if (d.n === 'Cankerbloom') return !a.tg;
        return true;
      case 'hab': return C[a.k].hab.rush ? true : false;
      default: return true;
    }
  }
  function firstWith(s) { return M.refs(s, M.isCreature)[0]; }
  function poisonPerTurn(s) { var x = look(s); return x.rate; }

  M.PLAY = M.PLAY || {};
  M.PLAY.fynn = { step: step, splits: splits, worthTrying: worthTrying, look: look, worth: worth, hitFor: function (s, p) { return poisonOf(s, p, look(s)); }, rate: poisonPerTurn };
})(MTG);
