// The Kefnet deck's ways to win: which pieces you have, what finds the rest, how many turns it takes, and how to do it.
// The stand-in player, the hints and the lessons on the score page all use this.
'use strict';
if (typeof require !== 'undefined' && (typeof MTG === 'undefined' || !MTG.DECKS.kefnet)) { require('./engine.js'); require('./common.js'); require('./fynn.js'); require('./pantlaza.js'); require('./kefnet.js'); }
(function (M) {
  var C = M.CARDS, k = function (n) { if (M.K[n] === undefined) throw new Error('no card ' + n); return M.K[n]; }, X = M.COMBO = {}, Q = M.KEF_P = { mt: 0.42, me: 1.17, per: 4.1, grow: 0.9, rockw: 0.68, study: 6, hard: 2.5, hold: 0.85, rock: 10 };
  var KEF = k('God-Eternal Kefnet'), RACK = k('Scroll Rack'), MIR = k('Panoptic Mirror'), SCEP = k('Isochron Scepter'), JACE = k('Jace, the Mind Sculptor'), REV = k('Narset\'s Reversal'), BRAIN = k('Brainstorm'), HALLS = k('Dream Halls'), ENTER = k('Enter the Infinite'), MAN = k('Laboratory Maniac'), NEXUS = k('Nexus of Fate');
  var TRIB = k('Tribute Mage'), FAB = k('Fabricate'), WHIR = k('Whir of Invention'), MUD = k('Muddle the Mixture'), PERS = k('Personal Tutor'), MYST = k('Mystical Tutor'), SOLVE = k('Solve the Equation'), MERCH = k('Merchant Scroll'), RUINS = k('Academy Ruins');
  X.TURNS = M.DECKS.kefnet.list.filter(function (x) { return C[x].turns; }); X.ids = { KEF: KEF, RACK: RACK, MIR: MIR, SCEP: SCEP, JACE: JACE, REV: REV, BRAIN: BRAIN, HALLS: HALLS, ENTER: ENTER, MAN: MAN, TRIB: TRIB, FAB: FAB, WHIR: WHIR, MUD: MUD, PERS: PERS, MYST: MYST, SOLVE: SOLVE, MERCH: MERCH };
  function inHand(s, c) { return s.hand.indexOf(c) >= 0; }
  function top(s) { return s.kt > 0 ? s.lib[s.lib.length - 1] : -1; }
  function under(s, c, w) { return s.bf.some(function (p) { return p.k === c && p.im && p.im.some(w); }); }
  /* All the mana you'd have with everything untapped. */
  X.mana = function (s) { var t = M.clone(s); t.pool = [0, 0, 0, 0, 0, 0]; t.ph = 'm2'; t.tide = 0; t.bf.forEach(function (p) { p.tp = 0; p.sk = 0; }); return M.manaLeft(t); };
  X.copyCost = function (s, c) { return M.castCost(s, c, 'k').tot; };
  function kefOut(s) { return !!M.on(s, KEF); }
  function cheapest(s, l, f) { var b = -1, v = 99; l.forEach(function (c) { var n = f(c); if (n < v) { v = n; b = c; } }); return b; }

  /* Is the loop already running by itself? Asked while an extra turn is waiting to start. */
  X.loop = M.loop = function (s) {
    if (s.deck !== 'kefnet' || !(s.xt > 0 || s.ph === 'xt')) return null; var m = null, mana = function () { return m === null ? (m = X.mana(s)) : m; };
    if (under(s, MIR, function (c) { return C[c].turns; })) return { id: 'mirror', turn: null };
    var t = top(s); if (kefOut(s) && t >= 0 && C[t].turns) { var c = X.copyCost(s, t); if (M.on(s, RACK) && mana() >= c + 1) return { id: 'rack', turn: t }; if (M.on(s, JACE) && mana() >= c) return { id: 'jace', turn: t }; if (under(s, SCEP, function (x) { return x === BRAIN; }) && mana() >= c + 2) return { id: 'brain', turn: t }; }
    if (under(s, SCEP, function (x) { return x === REV; })) { var h = cheapest(s, s.hand.filter(function (x) { return C[x].turns; }), function (x) { return M.castCost(s, x, 'h').tot; }); if (h >= 0 && mana() >= M.castCost(s, h, 'h').tot + 2) return { id: 'rev', turn: h }; }
    return null;
  };

  // ---- pieces: where each one is, and the cheapest way to get it
  var ART2 = [[TRIB, 3], [FAB, 3], [MUD, 3], [WHIR, 5]], FIND = {}; FIND[RACK] = ART2; FIND[SCEP] = ART2; FIND[MIR] = [[FAB, 3], [WHIR, 8]]; FIND[REV] = [[MERCH, 2], [MUD, 3], [MYST, 1], [SOLVE, 3]]; FIND[BRAIN] = [[MERCH, 2], [MYST, 1], [SOLVE, 3]]; FIND[ENTER] = [[PERS, 1], [MYST, 1], [SOLVE, 3]]; FIND.turn = [[PERS, 1], [MYST, 1], [SOLVE, 3], [MERCH, 2]];
  function piece(s, c, used) {
    var d = C[c], o = { c: c, n: d.n, cost: 0, miss: 0, how: '' };
    if (M.on(s, c)) { o.at = 'in play'; return o; } if (c === KEF) { if (s.cz) { o.at = 'command zone'; o.cost = M.castCost(s, c, 'c').tot; } else if (inHand(s, c)) { o.at = 'in hand'; o.cost = 4; } else { o.at = 'in your library'; o.cost = 4; o.miss = 0.8; } return o; }
    var perm = !(d.ty & 48), own = perm ? M.castCost(s, c, 'h').tot : 0; if (inHand(s, c)) { o.at = 'in hand'; o.cost = own; return o; } if (top(s) === c) { o.at = 'on top of your library'; o.cost = own; return o; }
    return seek(s, o, FIND[c] || [], own, used, c);
  }
  function seek(s, o, l, own, used, c) {
    for (var i = 0; i < l.length; i++) if (inHand(s, l[i][0]) && !used[l[i][0]] && (c === undefined || s.lib.indexOf(c) >= 0)) { used[l[i][0]] = 1; o.by = l[i][0]; o.byCost = Math.max(1, M.castCost(s, l[i][0], 'h').tot || l[i][1]); if (l[i][0] === WHIR) o.byCost = l[i][1]; if (l[i][0] === MUD) o.byCost = 3; o.at = 'found by ' + C[o.by].n; o.cost = o.byCost + (o.by === WHIR ? 0 : own); return o; }
    if (c !== undefined && s.grave.indexOf(c) >= 0 && M.on(s, RUINS)) { o.at = 'in the graveyard, Academy Ruins brings it back'; o.cost = 3 + own; o.miss = 0.4; return o; }
    o.at = 'missing'; o.miss = c === undefined ? Q.mt : Q.me; o.cost = own; return o;
  }
  /* The extra-turn spell: the one that is cheapest for this loop. */
  function turnPiece(s, how, used) {
    var o = { turn: 1, cost: 0, miss: 0 }, f = function (c) { return how === 'copy' ? X.copyCost(s, c) : M.castCost(s, c, 'h').tot; }, l = s.hand.filter(function (c) { return C[c].turns; }), t = top(s); if (t >= 0 && C[t].turns) l.push(t);
    if (how === 'store') { var p = M.on(s, MIR); if (p && p.im && p.im.some(function (c) { return C[c].turns; })) { o.c = p.im.filter(function (c) { return C[c].turns; })[0]; o.n = C[o.c].n; o.at = 'stored in the Mirror'; o.each = 0; return o; } }
    if (l.length) { o.c = cheapest(s, l, f); o.n = C[o.c].n; o.at = inHand(s, o.c) ? 'in hand' : 'on top of your library'; o.each = f(o.c); return o; }
    var lib = X.TURNS.filter(function (c) { return s.lib.indexOf(c) >= 0; }); seek(s, o, FIND.turn, 0, used); if (o.by === MERCH) lib = lib.filter(function (c) { return c === NEXUS; }); if (o.by === PERS) lib = lib.filter(function (c) { return C[c].ty & 32; }); o.c = cheapest(s, lib, f); if (o.c < 0) { o.miss = 2; o.each = 9; o.n = 'an extra-turn spell'; return o; } o.each = f(o.c); o.n = o.by ? C[o.c].n : 'an extra-turn spell'; return o;
  }
  var ALL = [
    { id: 'rack', n: 'Scroll Rack loop', parts: [KEF, RACK], how: 'copy', plus: 1 }, { id: 'mirror', n: 'Panoptic Mirror loop', parts: [MIR], how: 'store', plus: 0 }, { id: 'jace', n: 'Jace loop', parts: [KEF, JACE], how: 'copy', plus: 0 },
    { id: 'rev', n: 'Isochron Scepter with Narset\'s Reversal', parts: [SCEP, REV], how: 'hand', plus: 2 }, { id: 'brain', n: 'Isochron Scepter with Brainstorm', parts: [KEF, SCEP, BRAIN], how: 'copy', plus: 2 }, { id: 'halls', n: 'Dream Halls and Enter the Infinite', parts: [HALLS, ENTER, MAN], how: '', plus: 0 }];
  /* Every way to win, soonest first. rounds: how many more turns of yours until it runs, if nothing goes wrong. */
  X.plans = function (s) {
    var full = X.mana(s), main = s.ph === 'm1' || s.ph === 'm2' || s.ph === 'da', now = main ? M.manaLeft(s) : 0, land = s.hand.some(function (c) { return C[c].ty & 1; }) ? 1 : 0.45, flow = 1 + (M.on(s, k('Rhystic Study')) ? 0.35 : 0) + (M.on(s, k('Mystic Remora')) ? 0.25 : 0) + (M.on(s, JACE) ? 0.8 : 0) + Math.min(0.5, s.hand.length * 0.06);
    var rocks = s.hand.filter(function (h) { var d = C[h]; return (d.ty & 4) && (d.mm || d.manaNow || d.cheaper) && M.castCost(s, h, 'h').tot <= full + 1; }).map(function (h) { return [C[h].ma || (C[h].manaNow ? C[h].manaNow(s)[1] : 1), C[h].c.tot]; }).sort(function (x, y) { return y[0] / y[1] - x[0] / x[1]; });
    return ALL.map(function (a) {
      var used = {}, ps, p = { id: a.id, n: a.n, cost: 0, miss: 0 };
      if (a.id === 'rev' || a.id === 'brain') { var im = a.id === 'rev' ? REV : BRAIN; if (under(s, SCEP, function (c) { return c === im; })) ps = a.parts.map(function (c) { return c === im ? { c: c, n: C[c].n, at: 'under the Scepter', cost: 0, miss: 0 } : piece(s, c, used); }); else if (M.on(s, SCEP)) { ps = a.parts.map(function (c) { return piece(s, c, used); }); p.miss += 3; } }
      if (!ps) ps = a.parts.map(function (c) { return piece(s, c, used); }); if (a.how) { var t = turnPiece(s, a.how, used); ps.push(t); p.turn = t.c; p.each = t.each + a.plus; if (a.id === 'mirror') { p.each = 0; if (t.at !== 'stored in the Mirror') p.cost += C[t.c] ? C[t.c].c.tot : 6; } } else { p.each = 0; var blue = s.hand.filter(function (c) { return (C[c].col & 2) && c !== ENTER && c !== MAN; }).length; if (blue < 2) p.miss += 0.8; ps[1].cost = 0; ps[2].cost = 0; }
      ps.forEach(function (q) { p.cost += q.cost; p.miss += q.miss; }); p.pieces = ps;
      // turns to pay for it all, then to reach the mana each lap needs
      var r = 0, m = now, f = full, spent = 0; while (m < p.cost + spent && r < 12) { r++; f += (r <= 1 ? land : Q.grow) + (rocks[r - 1] ? rocks[r - 1][0] * Q.rockw : 0); if (rocks[r - 1]) spent += rocks[r - 1][1]; m += f; } while (f < p.each && r < 12) { r++; f += Q.grow + (rocks[r - 1] ? rocks[r - 1][0] * Q.rockw : 0); } p.wait = r; p.full = full; p.rounds = r + p.miss * Q.per / flow + (a.how === 'copy' ? 0.5 : 0.2); return p;
    }).sort(function (a, b) { return a.rounds - b.rounds; });
  };
  X.best = function (s) { return X.plans(s)[0]; };

  // ---- saying it in words
  function num(n) { return n === 1 ? 'one mana' : n + ' mana'; }
  function loopSteps(p) {
    var t = p.turn >= 0 && C[p.turn] ? C[p.turn].n : 'the extra-turn spell', c = p.each;
    switch (p.id) {
      case 'rack': return ['Just before your turn, pay one and tap Scroll Rack. Swap ' + t + ' for your top card.', 'You draw ' + t + ' first. Show it to Kefnet and cast the copy for ' + (c - 1) + '. You get another turn after this one.', t + ' is still in your hand. Pay one, tap Scroll Rack and put it back on top. You also get a new card.', 'Attack with Kefnet and end the turn. On the extra turn, start again at step 2. Each lap costs ' + num(c) + '.'];
      case 'jace': return ['On your turn use Jace\'s 0: draw three cards, then put ' + t + ' back on top.', 'On your next turn you draw ' + t + ' first. Show it to Kefnet and cast the copy for ' + c + '. You get another turn after this one.', 'Use Jace\'s 0 again and put ' + t + ' back on top. His loyalty doesn\'t change, so this never runs out.', 'Attack with Kefnet and end the turn. Each lap costs ' + num(c) + '.'];
      case 'mirror': return ['Wait for the start of your turn, with Panoptic Mirror untapped. Store ' + t + ' by paying its cost (' + (C[p.turn] ? C[p.turn].c.tot : 5) + '). You get the free copy right away, before anyone can destroy the Mirror.', 'Every turn now starts with a free copy of ' + t + ', which gives you the next turn.', 'You don\'t need Kefnet or any more mana. Use it to attack and to hold a counterspell.'];
      case 'rev': return ['Cast Isochron Scepter and put Narset\'s Reversal under it.', 'Cast ' + t + ' from your hand. While it\'s waiting to happen, pay two and tap the Scepter.', 'The copy gives you the extra turn, and the real ' + t + ' comes back to your hand.', 'Do it again on the extra turn. Each lap costs ' + num(c) + '. It works without Kefnet.'];
      case 'brain': return ['Cast Isochron Scepter and put Brainstorm under it.', 'Pay two and tap the Scepter: draw three cards, then put ' + t + ' back on top.', 'Next turn you draw ' + t + ' first. Show it to Kefnet and cast the copy for ' + (c - 2) + '.', 'Use the Scepter again to put ' + t + ' back on top. Each lap costs ' + num(c) + '.'];
      default: return ['With Dream Halls out, discard a blue card to cast Enter the Infinite. You draw your library and put one card back. Put Brainstorm or any draw spell in your hand to good use next.', 'Discard another blue card to cast Laboratory Maniac.', 'Discard another to cast Brainstorm. You run out of cards to draw, and the Maniac makes that a win.', 'Opponents can use Dream Halls too, so only cast it on the turn you win.'];
    }
  }
  /* What to do on which turn to put the pieces together. */
  function setUp(s, p) {
    var jobs = [], full = p.full, main = s.ph !== 'ot' && s.ph !== 'xt', m = main ? M.manaLeft(s) : 0, land = s.hand.some(function (c) { return C[c].ty & 1; }) && !s.ld && main, turns = [], i = 0; if (land) m++;
    p.pieces.forEach(function (q) { if (q.by) jobs.push({ t: (q.by === MUD ? 'Discard Muddle the Mixture for three mana' : 'Cast ' + C[q.by].n) + ' and find ' + q.n, c: q.byCost, o: 0 }); });
    p.pieces.forEach(function (q) { var own = q.by === WHIR ? 0 : q.cost - (q.byCost || 0); if (own > 0 && !q.miss) jobs.push({ t: 'Cast ' + C[q.c].sn, c: own, o: q.c === KEF ? 1 : 2 }); }); jobs.sort(function (a, b) { return a.o - b.o; });
    var cur = [], when = 0; while (i < jobs.length && when < 8) { if (jobs[i].c <= m) { m -= jobs[i].c; cur.push(jobs[i].t); i++; } else { if (cur.length || when === 0) turns.push([when, cur]); cur = []; when++; full += 1; m = full; } } if (cur.length) turns.push([when, cur]);
    return turns.filter(function (t) { return t[1].length; }).map(function (t) { return { when: t[0] === 0 ? (main ? 'This turn' : 'On your turn') : t[0] === 1 ? 'Next turn' : t[0] + ' turns from now', what: t[1] }; });
  }
  /* The lesson: pieces, set-up, the loop itself, and what to watch. */
  X.lesson = function (s, id) {
    var l = X.plans(s), p = id ? l.filter(function (x) { return x.id === id; })[0] : l[0], miss = p.pieces.filter(function (q) { return q.miss > 0.3; });
    function finders(q) { var l = q.turn ? FIND.turn : FIND[q.c] || []; return l.map(function (x) { return x[0]; }).filter(function (x) { return s.lib.indexOf(x) >= 0; }).map(function (x) { return C[x].n; }); }
    return { id: p.id, n: p.n, find: miss.map(function (q) { return { n: q.turn ? 'an extra-turn spell' : q.n, by: finders(q), many: q.turn ? X.TURNS.filter(function (x) { return s.lib.indexOf(x) >= 0; }).length : 0 }; }), pieces: p.pieces.map(function (q) { return { n: q.turn && q.miss ? 'An extra-turn spell' : q.n, at: q.at || 'missing', ok: !q.miss }; }), ready: !miss.length, setup: setUp(s, p), loop: loopSteps(p), each: p.each, mana: p.full, rounds: p.rounds,
      watch: p.id === 'jace' ? 'Jace can be attacked, so set him up when nobody has many creatures.' : p.id === 'halls' ? '' : p.id === 'mirror' ? 'If the Mirror is destroyed, the stored card is gone. Have a way to stop that, or a second extra-turn spell.' : 'The artifact is what people will destroy. Start the loop when you can also pay for a spell that stops them, or when nobody seems to have an answer.' };
  };
  /* A nudge, not the answer. */
  X.nudge = function (s) {
    var p = X.best(s), have = p.pieces.filter(function (q) { return !q.miss && !q.by; }), find = p.pieces.filter(function (q) { return q.by; }), miss = p.pieces.filter(function (q) { return q.miss; }), t = 'You\'re closest to the ' + p.n.replace(/^Isochron/, 'Isochron') + '.', nm = function (q) { return q.turn && q.miss ? 'an extra-turn spell' : C[q.c] ? C[q.c].sn : q.n; };
    if (have.length) t += ' You have ' + list(have.map(nm)) + '.'; if (find.length) t += ' ' + find.map(function (q) { return C[q.by].n + ' can find ' + nm(q); }).join(', and ') + '.'; if (miss.length) t += ' You still need ' + list(miss.map(nm)) + ', so dig for ' + (miss.length > 1 ? 'them' : 'it') + '.';
    if (!miss.length && !find.length) t += p.cost > 0 ? ' Now it\'s about mana: ' + p.cost + ' to put it together, then ' + p.each + ' each turn. You have ' + p.full + '.' : ' Everything is in place. Think about what has to be on top of your library when your turn starts.'; return t;
  };
  function list(a) { a = M.uniq(a); return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  /* Was the combo there to be set up this turn, and did the player not do it? best and you are the lines as lists of actions. */
  X.missed = function (start, best, you) {
    var ids = X.ids, core = [ids.KEF, ids.RACK, ids.MIR, ids.SCEP, ids.JACE, ids.REV, ids.HALLS, ids.ENTER, ids.TRIB, ids.FAB, ids.WHIR, ids.MUD, ids.PERS, ids.MYST, ids.SOLVE, ids.MERCH].concat(X.TURNS), touch = function (l) { var o = {}; l.forEach(function (a) { if (a.act) a = a.act; if ((a.t === 'cast' || a.t === 'hab') && core.indexOf(a.k) >= 0) o['c' + a.k] = 1; if (a.t === 'ab' && a.x0k !== undefined) o['a' + a.x0k] = 1; if (a.v === 'store' || a.v === 'cast') o['m' + a.k] = 1; if (a.v === 'scep' || a.v === 'rev') o.r = 1; if (a.pk !== undefined && (a.pk === 'find' || a.pk === 'rack' || a.pk === 'back') && a.k !== undefined && core.indexOf(a.k) >= 0) o[a.pk + a.k] = 1; }); return o; }, b = touch(best), y = touch(you);
    return Object.keys(b).some(function (x) { return !y[x]; });
  };
})(MTG);
