// How a sensible player plays the Kefnet deck: mana, then the pieces of whichever loop is closest, then the loop.
'use strict';
if (typeof require !== 'undefined' && (typeof MTG === 'undefined' || !MTG.COMBO)) { require('./engine.js'); require('./common.js'); require('./fynn.js'); require('./pantlaza.js'); require('./kefnet.js'); require('./combo.js'); require('./play-core.js'); }
(function (M) {
  var C = M.CARDS, X = M.COMBO, I = X.ids, k = function (n) { if (M.K[n] === undefined) throw new Error('no card ' + n); return M.K[n]; }, P = M.KEF_P;
  var ROCKS = ['Sol Ring', 'Arcane Signet', 'Fellwar Stone', 'Mind Stone', 'Thought Vessel', 'Prismatic Lens', 'Sky Diamond', 'Sapphire Medallion', 'Thran Dynamo', 'Sceptre of Eternal Glory', 'Baral, Chief of Compliance'].map(k), DIG = ['Ponder', 'Preordain', 'Opt', 'Consider', 'Brainstorm', 'Frantic Search', 'Brainsurge'].map(k), TUTORS = [I.TRIB, I.FAB, I.MUD, I.PERS, I.MYST, I.SOLVE, I.MERCH, I.WHIR], RHY = k('Rhystic Study'), REM = k('Mystic Remora'), TOP = k('Sensei\'s Divining Top'), TIDE = k('High Tide'), ARCH = k('Archmage Emeritus'), GREAVES = k('Lightning Greaves'), HORROR = k('Hullbreaker Horror'), TYPH = k('Shark Typhoon'), LAND2 = k('Myriad Landscape'), SANCT = k('Mystic Sanctuary'), FETCH = [k('Flooded Strand'), k('Polluted Delta')], ISLE = k('Island'), MASTERY = k('Temporal Mastery');
  function has(s, c) { return s.hand.indexOf(c) >= 0; } function on(s, c) { return M.on(s, c); }
  function lands(s) { return s.bf.filter(function (p) { return C[p.k].ty & 1; }).length; } function turns(s) { return s.hand.filter(function (c) { return C[c].turns; }); }
  function pay(s, c) { return M.canPay(s, M.castCost(s, c, 'h'), 0, 0, C[c]); }
  function low(s, l, f) { var b = l[0], v = 1e9; l.forEach(function (c) { var n = f(c); if (n < v) { v = n; b = c; } }); return b; }
  function counters(s) { return s.hand.filter(function (c) { return C[c].counters; }); }

  /* How much you want to keep a card, for discards and for what goes back on top. */
  function keep(s, c, p) {
    var d = C[c]; p = p || X.best(s); if (d.ty & 1) { var l = lands(s), h = s.hand.filter(function (x) { return C[x].ty & 1; }).length; return l + h <= 4 ? 9 : l < 6 && h < 2 ? 5 : 1.5; }
    if (p.pieces.some(function (q) { return q.c === c || q.by === c; })) return 10; if (d.turns) { var t = turns(s); return t.length < 2 ? 9 : t.length < 3 ? 6 : c === low(s, t, function (x) { return -C[x].c.tot; }) ? 2 : 4; } if (c === I.KEF) return 9; if (d.engine || c === I.JACE) return 6.5; if (TUTORS.indexOf(c) >= 0) return 7;
    if (ROCKS.indexOf(c) >= 0) return X.mana(s) < 6 ? 6 : 2; if (c === RHY || c === TOP) return 6; if (DIG.indexOf(c) >= 0) return 5; if (d.counters) return s.tr ? 4.5 : 1.2; if (c === REM) return s.turn < 4 ? 5 : 1.5; if (c === GREAVES) return s.tr ? 3 : 1; if (c === I.HALLS || c === I.ENTER || c === I.MAN) return 2.2; if (c === ARCH) return 3; return 1;
  }
  function pick(o, f) { var b = o[0], v = -1e9; o.forEach(function (a) { var q = f(a); if (q > v) { v = q; b = a; } }); return b; }
  function answer(s) {
    var e = s.pend[0], o = M.choices(s, e), p; if (o.length === 1) return o[0]; p = X.best(s);
    switch (e.k) {
      case 'kef': return pick(o, function (a) { if (a.v) return 0; var c = a.act.k, d = C[c], cost = M.castCost(s, c, a.act.f, a.act).tot; if (d.turns) return a.act.f === 'm' ? (loopy(s) ? 5 : 30) : 20 - cost; if (c === I.ENTER) return 8; if (TUTORS.indexOf(c) >= 0) return p.miss > 0 || c === I.PERS || c === I.MYST ? 6 : 1; if (DIG.indexOf(c) >= 0) return 5; if (c === k('Cryptic Command')) return M.manaLeft(s) >= 5 ? 1 : -1; return -1; });
      case 'stack': return C[e.e.c].turns ? o[M.choices(s, e).length > 2 ? 1 : 0] : o[o.length - 1];
      case 'find': return pick(o, function (a) { if (a.v) return e.may && s.kt ? 1e6 : -99; if (C[a.k].ty & 1) return a.k === SANCT && islands(s) >= 3 && s.grave.some(function (g) { return C[g].turns; }) && on(s, I.KEF) ? 9 : a.k === ISLE ? 5 : 1; var t = M.clone(s); t.pend = []; if (e.to === 'bf') t.bf.push(Object.assign({}, blank(t), { k: a.k, o: a.k })); else if (e.to === 'top') { t.lib.push(a.k); t.kt = 1; } else t.hand.push(a.k); t.lib.splice(t.lib.indexOf(a.k), 1); var q = X.plans(t); return -q[0].rounds - q[1].rounds * 0.12 - q[2].rounds * 0.04 + (C[a.k].turns ? 0.05 - C[a.k].c.tot * 0.01 : 0); });
      case 'back': if (!e.got.length && on(s, I.KEF)) { var t = turns(s); if (t.length) { var c = low(s, t, function (x) { return X.copyCost(s, x); }); if (X.copyCost(s, c) <= X.mana(s) + 1) return { t: 'ch', k: c }; } } var spare = o.slice().sort(function (a, b) { return keep(s, a.k, p) - keep(s, b.k, p); }); return e.got.length || e.n === 1 ? spare[0] : spare[Math.min(1, spare.length - 1)];
      case 'rack': if (!e.got.length) { var tt = turns(s); if (tt.length && (on(s, I.KEF) || s.cz)) return { t: 'ch', k: low(s, tt, function (x) { return X.copyCost(s, x); }) }; } var junk = o.filter(function (a) { return a.k !== undefined && keep(s, a.k, p) < 3; }); return junk.length ? junk[0] : o[0];
      case 'imprint': return pick(o, function (a) { return a.v ? 0.5 : a.k === I.REV ? 9 : a.k === I.BRAIN ? 6 : a.k === I.MYST ? 2 : C[a.k].counters && s.tr ? 3 : -1; });
      case 'mirror': return pick(o, function (a) { if (a.v === 'no') return 0; return C[a.k].turns ? (a.v === 'cast' ? 50 : 40 - C[a.k].c.tot) : a.v === 'cast' ? (DIG.indexOf(a.k) >= 0 || TUTORS.indexOf(a.k) >= 0 ? 5 : -1) : -5; });
      case 'regrow': return pick(o, function (a) { return a.v ? 0.5 : C[a.k].turns ? 9 : C[a.k].engine ? 8 : keep(s, a.k, p) - 3; });
      case 'god': return M.castCost(s, I.KEF, 'c').tot <= X.mana(s) + 1 ? o[0] : o[1]; case 'age': return o[0].v === 'pay' && M.byId(s, e.i).n <= 2 && X.mana(s) - M.byId(s, e.i).n >= 2 ? o[0] : o[o.length - 1];
      case 'horror': return o[0].v === 'spell' ? o[0] : o[o.length - 1]; case 'loot': return o[0]; case 'toss': case 'discard': case 'bottom': return pick(o, function (a) { return -keep(s, a.k, p); }); case 'scry': return o[keep(s, e.cards[0], p) >= 4 ? 0 : 1];
      case 'arrange': return pick(o, function (a) { return keep(s, a.k, p) + (C[a.k].turns && on(s, I.KEF) ? 5 : 0); }); case 'pond': return o[s.kt && keep(s, s.lib[s.lib.length - 1], p) < 3.6 ? 1 : 0]; case 'topcard': return o[keep(s, s.lib[s.lib.length - 1], p) < 3 ? 1 : 0];
      case 'respond': return respond(s, e, o); default: return o[0];
    }
  }
  function blank(s) { return { i: s.nid++, tp: 0, sk: 0, c: 0, m: 0, at: 0, pw: 0, tg: 0, kw: 0, an: 0, dm: 0, tok: 0, sz: 0, st: 0, n: 0, im: null, my: 0, cp: 0 }; }
  function islands(s) { return s.bf.filter(function (p) { return C[p.k].sub.indexOf('Island') >= 0; }).length; }
  function loopy(s) { return on(s, I.RACK) || on(s, I.JACE) || on(s, I.MIR); }
  function respond(s, e, o) {
    var big, sx = M.SPELLS[e.sp | 0]; if (e.ev === 'ctr') { var hit = s.pend.filter(function (z) { return z.id === e.hits || (z.e && z.e.id === e.hits); })[0], hc = hit ? C[hit.c === undefined ? hit.e.c : hit.c] : null; big = hc && (hc.turns || hc.engine || hc.c.tot >= 7); } else if (e.ev === 'big') big = sx.fin || sx.mv >= 7; else if (e.ev === 'wrath') big = !!on(s, I.KEF); else { var t = M.byId(s, e.tg); if (!t || M.hexed(s, t)) return o[0]; big = t.k === I.KEF || C[t.k].engine; } if (!big) return o[0];
    return pick(o, function (a) { if (a.v) return 0; if (a.act.t === 'ab') return 9; var c = a.act.k; if (a.act.t === 'hab') return 2.5; if (!C[c].counters) return on(s, HORROR) ? 5.5 - M.castCost(s, c, 'h', a.act).tot : -1; if (c === I.REV || c === I.MUD) return 1; return 6 - M.castCost(s, c, 'h', a.act).tot - (a.act.pitch !== undefined ? 0.5 + keep(s, a.act.pitch) * 0.3 : 0) - (c === k('Cryptic Command') ? 1 : 0); });
  }

  // ---- one step of a turn
  function step(s) {
    if (s.pend.length) return s.pend[0].k === 'block' ? M.CORE.block(s) : answer(s); if (s.ph === 'cb') return { t: 'dmg' }; if (s.ph === 'xt') return M.loop(s) ? { t: 'claim' } : { t: 'next' }; if (s.ph === 'ot') return window_(s);
    var i, q, a, m1 = s.ph === 'm1'; if (!s.ld) { a = land(s); if (a) return a; }
    for (i = 0; i < s.bf.length; i++) { q = s.bf[i]; if (FETCH.indexOf(q.k) >= 0 && !q.tp && s.life > 3) return { t: 'ab', p: q.i, a: 0 }; }
    a = play(s); if (a) return a;
    if (m1) { var ids = s.bf.filter(function (z) { return M.canAttack(s, z) && M.power(s, z) > 0; }).map(function (z) { return z.i; }); if (ids.length) { if (!s.fi) return { t: 'atk', as: splits(s, ids, true) }; var rm = M.CORE.remove(s, 8); if (rm) return rm; var pa = M.CORE.pickAttack(s, ids, splits); if (pa) return { t: 'atk', as: pa }; } }
    a = setTop(s); if (a) return a; return { t: 'end' };
  }
  function land(s) { var l = M.uniq(s.hand.filter(function (c) { return C[c].ty & 1; })); if (!l.length) return null; var n = lands(s), blue = s.bf.filter(function (p) { return (C[p.k].ty & 1) && (C[p.k].mm & 2); }).length; return { t: 'land', k: pick(l.map(function (c) { return { k: c }; }), function (a) { var c = a.k, v = c === ISLE ? 5 : FETCH.indexOf(c) >= 0 ? 5.5 : c === k('Ancient Tomb') ? (blue ? 7 : 4) : c === LAND2 ? (n < 2 && !s.hand.some(function (h) { return C[h].c.tot === n + 1 && !(C[h].ty & 1); }) ? 6 : 3) : c === SANCT ? (islands(s) >= 3 ? (s.grave.some(function (g) { return C[g].turns; }) ? 9 : 4) : n < 2 ? 5.2 : 2) : c === k('Otawara, Soaring City') ? 5.1 : 3.5; if (!(C[c].mm & 2) && FETCH.indexOf(c) < 0 && blue < 2) v -= 2; return v; }).k }; }
  /* Put an extra-turn spell on top for Kefnet, with whatever engine is out. */
  function setTop(s) {
    if (!on(s, I.KEF) || !turns(s).length) return null; var t = s.kt > 0 ? s.lib[s.lib.length - 1] : -1; if (t >= 0 && C[t].turns) return null; var cost = X.copyCost(s, low(s, turns(s), function (x) { return X.copyCost(s, x); })); if (cost > X.mana(s) + 1) return null;
    var r = on(s, I.RACK), sc = s.bf.filter(function (p) { return p.k === I.SCEP && p.im && p.im[0] === I.BRAIN; })[0]; if ((s.xt > 0 || s.ph === 'ot') && r && !r.tp && M.canPay(s, M.cost('{1}'), r.i)) return { t: 'ab', p: r.i, a: 0 }; if ((s.xt > 0 || s.ph === 'ot') && sc && !sc.tp && M.canPay(s, M.cost('{2}'), sc.i)) return { t: 'ab', p: sc.i, a: 0 };
    if ((s.xt > 0 || s.ph === 'ot') && has(s, I.BRAIN) && pay(s, I.BRAIN)) return { t: 'cast', k: I.BRAIN, f: 'h' }; return null;
  }
  function play(s) {
    var p = X.best(s), mana = M.manaLeft(s), full = p.full, i, q, kf = on(s, I.KEF), rack = on(s, I.RACK), mir = on(s, I.MIR), ts = turns(s), keepM = 0, a;
    function go(c, x) { return Object.assign({ t: 'cast', k: c, f: 'h' }, x || {}); } function can(c) { return has(s, c) && pay(s, c) && M.castCost(s, c, 'h').tot <= mana - keepM; }
    // Dream Halls: win on the spot
    var halls = on(s, I.HALLS); if (halls) { var blue = function (not) { var l = s.hand.filter(function (c) { return (C[c].col & 2) && not.indexOf(c) < 0; }); return l.length ? low(s, l, function (c) { return keep(s, c, p) + (DIG.indexOf(c) >= 0 ? 5 : 0); }) : -1; }, dig = s.hand.filter(function (c) { return DIG.indexOf(c) >= 0; })[0]; if (on(s, I.MAN) && s.lib.length <= 2 && dig !== undefined) return go(dig, { dh: blue([dig]) }); if (has(s, I.MAN) && s.lib.length <= 2) return go(I.MAN, { dh: blue([I.MAN]) }); if (has(s, I.ENTER) && blue([I.ENTER, I.MAN]) >= 0) return go(I.ENTER, { dh: blue([I.ENTER, I.MAN]) }); }
    // the Mirror: store an extra-turn spell with spare mana
    if (mir && !mir.tp && !(mir.im && mir.im.some(function (c) { return C[c].turns; })) && ts.length) { var st = low(s, ts, function (c) { return C[c].c.tot; }); if (M.canPay(s, M.cost('{' + C[st].c.tot + '}'), mir.i)) return { t: 'ab', p: mir.i, a: 0, x: C[st].c.tot, d: st }; }
    // a spell from hand with Reversal waiting
    var sr = s.bf.filter(function (z) { return z.k === I.SCEP && !z.tp && z.im && z.im[0] === I.REV; })[0]; if (ts.length && (sr || has(s, I.REV)) && !(s.xt > 0)) { var ht = low(s, ts, function (c) { return M.castCost(s, c, 'h').tot; }); if (M.castCost(s, ht, 'h').tot + 2 <= mana && pay(s, ht) && !(C[ht].needs && !C[ht].needs(s))) return go(ht); }
    // mana to keep: the Rack swap before your next turn, and a counterspell once there is something to protect
    if (kf && rack && !rack.tp && ts.length) keepM = 1; if (s.tr && s.rd >= 2 && (kf || rack || mir)) { var cs = counters(s).filter(function (c) { return c !== I.REV && c !== I.MUD; }); if (cs.length) keepM = Math.max(keepM, Math.round(P.hold * Math.min.apply(null, cs.map(function (c) { return M.castCost(s, c, 'h').tot; })))); }
    var rocks = s.hand.filter(function (c) { return ROCKS.indexOf(c) >= 0; }); if (full < P.rock + 1) { var old = keepM; keepM = 0; rocks = rocks.filter(can).sort(function (x, y) { return C[x].c.tot - C[y].c.tot; }); if (rocks.length && !(p.miss === 0 && p.cost <= mana && p.cost > 0 && s.turn > 3)) return go(rocks[0]); keepM = old; }
    if (has(s, REM) && s.turn <= 3 && can(REM)) return go(REM); if (can(RHY) && s.turn <= P.study) return go(RHY);
    // the plan: find what is missing, then put it together
    for (i = 0; i < p.pieces.length; i++) { q = p.pieces[i]; if (!q.by) continue; if (q.by === I.MUD) { if (M.canPay(s, C[I.MUD].hab.c) && 3 <= mana - keepM) return { t: 'hab', k: I.MUD }; } else if (q.by === I.WHIR) { a = whir(s, q.c, mana - keepM); if (a) return a; } else if ((q.by === I.MYST || q.by === I.PERS) && q.turn && !kf && s.cz && full >= 4 && M.castCost(s, I.KEF, 'c').tot <= mana - 1) continue; else if (q.by === I.MYST && s.ph !== 'ot') continue; else if (can(q.by)) return go(q.by); }
    // short on mana: a rock is worth finding
    if (lands(s) + s.bf.filter(function (z) { return ROCKS.indexOf(z.k) >= 0; }).length < 3 && !s.hand.some(function (c) { return C[c].ty & 1; }) && has(s, I.FAB) && can(I.FAB)) return go(I.FAB);
    var j = on(s, I.JACE); if (j && !j.st) return { t: 'ab', p: j.i, a: 0 };
    for (i = 0; i < p.pieces.length; i++) { q = p.pieces[i]; if (q.miss || q.by || q.turn || q.at === 'in play' || q.at === 'under the Scepter') continue; if (q.c === I.KEF && s.cz) { if (M.canPay(s, M.castCost(s, I.KEF, 'c')) && M.castCost(s, I.KEF, 'c').tot <= mana - (s.tr ? 0 : 0)) return { t: 'cast', k: I.KEF, f: 'c' }; continue; } if (q.c === I.HALLS && p.miss > 0) continue; if (q.c === I.SCEP && !has(s, I.REV) && !has(s, I.BRAIN)) continue; if (!(C[q.c].ty & 48) && q.c !== I.MAN && can(q.c)) return go(q.c); }
    if (kf && has(s, GREAVES) && s.tr && can(GREAVES)) return go(GREAVES); var gv = on(s, GREAVES); if (gv && kf && gv.at !== kf.i) return { t: 'ab', p: gv.i, a: 0, tg: kf.i };
    // general use of the mana that is left
    if (can(TOP)) return go(TOP); if (!kf && s.cz && M.canPay(s, M.castCost(s, I.KEF, 'c')) && M.castCost(s, I.KEF, 'c').tot <= mana && s.turn >= 3) return { t: 'cast', k: I.KEF, f: 'c' }; if (can(I.JACE)) return go(I.JACE); if (can(I.MIR)) return go(I.MIR); if (can(I.RACK)) return go(I.RACK); if (can(RHY)) return go(RHY);
    // another turn from hand, when there is one to spare or nothing better is close
    if (!(s.xt > 0) && ts.length && (ts.length > 2 || p.rounds >= P.hard || (p.pieces.some(function (z) { return z.turn && z.at === 'stored in the Mirror'; })))) { var hc = low(s, ts, function (c) { return M.castCost(s, c, 'h').tot; }); if (can(hc) && !(C[hc].needs && !C[hc].needs(s))) return go(hc); }
    var d = s.hand.filter(function (c) { return DIG.indexOf(c) >= 0 && can(c); }); if (d.length && (p.miss > 0 || p.rounds > 1 || lands(s) < 4) && !(d[0] === I.BRAIN && d.length === 1 && kf && ts.length)) return go(low(s, d, function (c) { return M.castCost(s, c, 'h').tot + (c === I.BRAIN ? 0.5 : 0); }));
    for (i = 0; i < s.bf.length; i++) { q = s.bf[i]; if (q.k === TOP && !q.tp && s.kt < 1 && mana - keepM >= 1 && s.lib.length > 3) return { t: 'ab', p: q.i, a: 0 }; if (q.k === LAND2 && !q.tp && mana - keepM >= 3) return { t: 'ab', p: q.i, a: 0 }; }
    if (can(ARCH)) return go(ARCH); if (can(HORROR) && p.rounds > 2) return go(HORROR); if (can(TYPH) && p.rounds > 1) return go(TYPH); if (full < 9 && rocks.length && can(rocks[0])) return go(rocks[0]); return null;
  }
  function whir(s, c, m) { var need = C[c].c.tot, o = M.ways(s, I.WHIR, 'h').filter(function (w) { return w.x >= need; })[0]; return o && M.castCost(s, I.WHIR, 'h', o).tot <= m && M.canPay(s, M.castCost(s, I.WHIR, 'h'), 0, o.xp, C[I.WHIR]) ? Object.assign({ t: 'cast', k: I.WHIR, f: 'h' }, o) : null; }
  function window_(s) {
    var a = setTop(s); if (a) return a; var p = X.best(s), i, q, m = M.manaLeft(s); if (!m) return { t: 'next' };
    if (has(s, I.MYST) && pay(s, I.MYST) && !(s.kt && C[s.lib[s.lib.length - 1]].turns) && p.pieces.some(function (z) { return z.by === I.MYST || (z.miss && !z.by); })) return { t: 'cast', k: I.MYST, f: 'h' };
    for (i = 0; i < p.pieces.length; i++) if (p.pieces[i].by === I.WHIR) { a = whir(s, p.pieces[i].c, m); if (a) return a; }
    var r = on(s, I.RACK); if (r && !r.tp && M.canPay(s, M.cost('{1}'), r.i) && s.hand.some(function (c) { return keep(s, c, p) < 3; }) && !s.kt) return { t: 'ab', p: r.i, a: 0 };
    for (i = 0; i < s.bf.length; i++) { q = s.bf[i]; if (q.k === TOP && !q.tp && s.kt < 1 && s.lib.length > 3 && m > 0) return { t: 'ab', p: q.i, a: 0 }; } var o = ['Opt', 'Consider'].map(k).filter(function (c) { return has(s, c) && pay(s, c); })[0]; if (o !== undefined && !s.kt) return { t: 'cast', k: o, f: 'h' }; return { t: 'next' };
  }
  function splits(s, ids, first) { var at = ids.map(function (id) { return { id: id, q: Math.max(0, M.power(s, M.byId(s, id))) }; }), al = []; s.opp.forEach(function (o, i) { if (!o.out) al.push({ i: i, left: o.l }); }); al.sort(function (a, b) { return a.left - b.left; }); var r = M.CORE.splits(at, al, first ? 8 : 0); return first ? r : r.slice(0, 2); }

  /* Which choices are worth looking at in the search. Everything else is legal but pointless here. */
  var IDLE = ['Propaganda', 'Pongify', 'Rapid Hybridization', 'Cyclonic Rift'].map(k);
  /* The card you'd miss least, to pay for something with Dream Halls. Worked out once per position: after Enter the Infinite there are thousands of ways to pay. */
  var spS = null, spN = -1, spL = [];
  function spareCard(s, not) {
    if (spS !== s || spN !== s.hand.length) { var p = X.best(s); spS = s; spN = s.hand.length; spL = M.uniq(s.hand).filter(function (c) { return (C[c].col & 2) && c !== I.MAN && c !== I.ENTER; }).map(function (c) { return [keep(s, c, p), c]; }).sort(function (x, y) { return x[0] - y[0]; }); }
    for (var i = 0; i < spL.length; i++) if (spL[i][1] !== not && s.hand.indexOf(spL[i][1]) >= 0) return spL[i][1]; return -1;
  }
  function worthTrying(s, a) {
    if (s.fi) { var wf = M.CORE.worthFight(s, a); if (wf !== undefined) return wf; }
    var d, q; switch (a.t) {
      case 'cast': d = C[a.k]; if (IDLE.indexOf(a.k) >= 0 || d.counters && a.k !== k('Cryptic Command')) return false; if (a.alt || a.back) return false; if (a.dh !== undefined) { if (a.k !== I.ENTER && a.k !== I.MAN && !d.turns && DIG.indexOf(a.k) < 0) return false; return a.dh === spareCard(s, a.k); }
        if (a.k === I.WHIR) { q = [2, 5]; return q.indexOf(a.x) >= 0; } if (a.k === TIDE) return s.ph !== 'ot' && islands(s) >= 3 && s.hand.length > 2; if (a.k === I.MAN) return s.lib.length < 5; if (a.k === I.HALLS) return has(s, I.ENTER) && has(s, I.MAN); if (a.k === GREAVES) return !!s.tr; if (a.k === k('Cryptic Command')) return a.mode === 2 ? !s.ld && s.ph !== 'ot' && typeof a.tg === 'number' && M.byId(s, a.tg).k === SANCT && islands(s) >= 4 && s.grave.some(function (g) { return C[g].turns; }) : !s.tr && M.manaLeft(s) >= 6 && a.mode === 1; if (s.ph === 'ot') return a.k !== HORROR || true; return a.k !== I.MYST || s.bf.some(function (p) { return p.k === I.JACE; }); 
      case 'ab': q = M.byId(s, a.p); d = C[q.k]; if (q.k === I.MIR) return !!C[a.d].turns; if (q.k === GREAVES) return a.tg === (on(s, I.KEF) || {}).i; if (q.k === I.JACE) return a.a === 0; if (q.k === TOP) return a.a === 0 ? s.kt < Math.min(3, s.lib.length) : s.kt > 0; if (q.k === k('Mind Stone')) return M.manaLeft(s) >= 5; if (q.k === k('Academy Ruins')) return s.grave.some(function (g) { return C[g].engine; }); return true;
      case 'hab': if (a.k === TYPH) return M.manaLeft(s) - 2 === a.x && a.x > 2; if (a.k === k('Otawara, Soaring City')) return false; return true;
      default: return true;
    }
  }
  function handWhy(s) {
    var h = s.hand.map(function (c) { return C[c]; }), l = h.filter(function (d) { return d.ty & 1; }), blue = l.filter(function (d) { return (d.mm & 2) || /Strand|Delta/.test(d.n); }), rock = s.hand.filter(function (c) { return ROCKS.indexOf(c) >= 0 && C[c].c.tot <= 2; }), dig = s.hand.filter(function (c) { return DIG.indexOf(c) >= 0 && C[c].c.tot === 1; }), tut = s.hand.filter(function (c) { return TUTORS.indexOf(c) >= 0; }), t = turns(s), eng = h.filter(function (d) { return d.engine || d.n.indexOf('Jace') === 0; }), num = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'], r = [];
    if (!l.length) r.push('No lands. You can\'t play anything.'); else if (l.length === 1) r.push(rock.length && C[rock[0]].n === 'Sol Ring' ? 'One land is a big risk, even with Sol Ring.' : 'One land isn\'t enough.'); else if (!blue.length) r.push('None of your lands make blue, and almost every card needs it.'); else if (l.length >= 6) r.push(num[l.length] + ' lands leaves you almost nothing to do.'); else r.push(num[l.length] + ' lands is ' + (l.length === 5 ? 'a little heavy.' : 'the right number.'));
    if (rock.length && l.length > 1) r.push(C[rock[0]].n + ' puts you a turn ahead.'); else if (l.length > 1) r.push('No early mana rock, so you\'ll be slower to the combo.');
    if ((eng.length || tut.length) && t.length) r.push((eng.length ? eng[0].sn : C[tut[0]].n) + ' and ' + C[t[0]].n + ': most of a combo already.'); else if (tut.length) r.push(C[tut[0]].n + ' finds a piece you\'re missing.'); else if (dig.length) r.push(C[dig[0]].n + ' helps you find the pieces.'); else if (h.filter(function (d) { return d.c.tot >= 5; }).length >= 3) r.push('Too many expensive cards. They\'ll sit in your hand.'); return r.slice(0, 3);
  }
  M.PLAY = M.PLAY || {};
  M.PLAY.kefnet = { step: step, splits: splits, worthTrying: worthTrying, look: function (s) { return X.best(s); }, worth: function (s, c, p) { return keep(s, c, p && p.pieces ? p : undefined); }, rate: function () { return 4; }, est: function (s) { return Math.max(0.4, X.best(s).rounds); }, base: 6, go: 14, effort: 0.2, nodes: 500, need: function (s, o) { return Math.max(0, o.l); }, hitFor: function (s, p) { return Math.max(0, M.power(s, p)); }, handWhy: handWhy };
})(MTG);
