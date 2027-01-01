// Turns the coach's numbers into a score, the two lines side by side, and the reasons.
'use strict';
if (typeof require !== 'undefined' && typeof MTG === 'undefined') { require('./engine.js'); require('./fynn.js'); require('./fynn-play.js'); require('./brain.js'); require('./hands.js'); }
(function (M) {
  var C = M.CARDS, B = M.BRAIN, X = M.EXPLAIN = {};

  /* Against real opponents (fi) one wrong attack late in the game can cost 30 games in 100, so the scale is gentler there. results.js has the same numbers. */
  X.score = function (loss, fi) { return Math.max(1, Math.min(100, Math.round(100 * Math.exp(-loss / (fi ? 2.5 : 0.9))))); };
  X.word = function (score) { return score >= 97 ? 'Best play' : score >= 88 ? 'Very good' : score >= 75 ? 'Good' : score >= 55 ? 'OK' : 'You missed something'; };
  /* fi: the opponents fight back, so a loss is counted in games: 1 is ten in a hundred. */
  X.cost = function (loss, fi) { if (fi) return loss < 0.03 ? '' : 'Costs you about ' + (loss < 0.15 ? 'one game' : Math.round(loss * 10) + ' games') + ' in a hundred.'; return loss < 0.03 ? '' : loss < 0.12 ? 'Costs you almost nothing.' : loss < 0.3 ? 'Makes the win about a quarter of a turn later, on average.' : loss < 0.65 ? 'Makes the win about half a turn later, on average.' : loss < 1.25 ? 'Makes the win about a turn later, on average.' : 'Makes the win about ' + Math.round(loss) + ' turns later, on average.'; };

  function labels(p) {
    var o = []; p.acts.forEach(function (a, i) {
      if (a.t === 'dmg') return; var t = M.label(p.states[i], a), e = p.states[i].pend[0]; if (a.t === 'cast' && a.k === M.DECKS[p.states[0].deck].cmd && M.on(p.states[0], a.k)) t += ' again'; // he left play during this line
      if (a.t === 'ch' && e && e.k !== 'respond' && e.k !== 'block' && o.length) o[o.length - 1] += ' → ' + t; else o.push(t);
    }); return o;
  }
  /* Poison this line adds, if it got as far as attacking or ending the turn. */
  function gain(p, start) { var l = p.acts[p.acts.length - 1].t; if (l !== 'end' && l !== 'next' && !p.acts.some(function (a) { return a.t === 'atk'; })) return null; return result(p).p - start.opp.reduce(function (n, o) { return n + done(start, o); }, 0); }
  /* How far along an opponent is: poison given, or damage dealt. */
  function done(s, o) { return M.DECKS[s.deck].goal === 'poison' ? (o.out ? 10 : Math.min(10, o.p)) : 40 - (o.out ? 0 : Math.max(0, Math.min(40, o.l))); }
  /* What the last action of a line leaves behind. When they fight back, End turn runs straight on into their turns, and so does a choice made during them. What they do to each other isn't yours: stop before it. */
  function left(p) { var i = p.acts.length - 1, a = p.acts[i].t, t = M.clone(p.states[i]); M.reshuffleUnseen(t, 4242); if (a !== 'next' && !(t.fi && (a === 'end' || (t.ph === 'ot' && t.pend.length)))) M.apply(t, p.acts[i]); return t; }
  X.left = left;
  /* Who is out and how far along the others are. */
  function result(p) {
    var t = left(p); return { p: t.opp.reduce(function (n, o) { return n + done(t, o); }, 0), out: t.opp.map(function (o) { return !!o.out; }), won: t.over > 0 };
  }
  function used(p) {
    var u = { cast: {}, land: null, ab: {}, atk: null, castAt: {}, atkAt: -1, target: {} };
    p.acts.forEach(function (a, i) {
      if (a.t === 'ch' && a.act) a = a.act;
      if (a.t === 'cast') { u.cast[a.k] = i; if (typeof a.tg === 'number') u.target[a.k] = a.tg; } if (a.t === 'hab') u.cast[a.k] = i; if (a.t === 'land') u.land = a.k;
      if (a.t === 'ab') { var q = M.byId(p.states[i], a.p); if (q) u.ab[q.k + ':' + a.a] = i; }
      if (a.t === 'atk') { u.atk = {}; a.as.forEach(function (x) { u.atk[x[0]] = x[1]; }); u.atkAt = i; }
      if (a.t === 'ch') u.ch = (u.ch || []).concat([[p.states[i].pend[0].k, a, M.ask(p.states[i]), M.label(p.states[i], a)]]);
    });
    return u;
  }
  // ---- when they fight back: blocks, trades, and who is left at home
  function atkOf(s, a) { var at = []; Object.keys(a).forEach(function (id) { var p = M.byId(s, +id); if (p) at.push([p, a[id]]); }); return at; }
  function blockOf(s, a) { var o = {}; [0, 1, 2].forEach(function (j) { var l = atkOf(s, a).filter(function (x) { return x[1] === j; }).map(function (x) { return x[0]; }); if (l.length) Object.assign(o, M.F.blocks(s, j, l)); }); return o; }
  /* Why those attackers are worth sending. */
  function through(s, a, names) { var b = blockOf(s, a), open = [], kill = [], who = {}; atkOf(s, a).forEach(function (x) { if (names.indexOf(C[x[0].k].sn) < 0) return; who[x[1]] = 1; var l = b[x[0].i]; if (!l) open.push(C[x[0].k].sn); else { var q = M.ref(s, 'x' + l[0]), u = q && M.F.duel(s, x[0], q); if (u && u[1] && !u[0]) kill.push([C[x[0].k].sn, C[q.k].sn]); } }); var w = Object.keys(who).map(function (i) { return M.OPP[i]; }); if (open.length) return (w.length === 1 ? w[0] + ' has nobody who wants to block ' : 'Nobody wants to block ') + (open.length > 1 ? 'them' : 'it') + '.'; if (kill.length) return kill[0][0] + ' beats whoever steps in the way.'; return 'What gets through is worth more than what you might lose.'; }
  /* Why an attacker should have stayed home. */
  function lost(s, a, home) { if (!s) return ''; var b = blockOf(s, a), w = ''; home.forEach(function (p) { if (w) return; var q0 = M.byId(s, p.i), l = b[p.i]; if (!q0 || !l) return; var q = M.ref(s, 'x' + l[0]), u = q && M.F.duel(s, q0, q); if (u && u[0]) w = 'Keep ' + C[p.k].sn + ' home. ' + M.OPP[q.w - 1] + '\'s ' + C[q.k].sn + ' blocks and ' + (u[1] ? 'trades with it.' : 'kills it.'); }); if (w) return w; var n = 0, top = -1, bp = 0; s.opp.forEach(function (o, i) { if (o.out) return; var z = M.foeCreatures(s, i).reduce(function (m, p) { return m + Math.max(0, M.power(s, p)); }, 0); n += z; if (z > bp) { bp = z; top = i; } }); return top >= 0 && bp >= 4 ? 'Keep ' + M.group(home.map(function (p) { return C[p.k].sn; })) + ' home to block. ' + M.OPP[top] + ' can attack you for ' + bp + '.' : ''; }
  /* What was wrong with how you blocked. */
  function blocking(s, best, you) {
    var a = best.acts[0], y = you.acts[0], r = [], sb = best.states[best.acts.length - 1], sy = you.states[you.acts.length - 1], i; for (i = 0; i < best.acts.length; i++) if (best.acts[i].bl) { a = best.acts[i]; sb = best.states[i]; } for (i = 0; i < you.acts.length; i++) if (you.acts[i].bl) { y = you.acts[i]; sy = you.states[i]; }
    var bc = best.acts.filter(function (z) { return z.act && z.act.t === 'cast'; })[0]; if (bc && !you.acts.some(function (z) { return z.act && z.act.k === bc.act.k; })) r.push('Cast ' + C[bc.act.k].n + ' first. ' + (C[bc.act.k].fogs ? 'It stops the damage.' : (C[bc.act.k].ty & 2) ? 'It can block right away.' : 'It takes care of an attacker.'));
    var bb = a.bl || [], yb = y.bl || []; function same(x, l) { return l.some(function (z) { return z[0] === x[0] && z[1] === x[1]; }); }
    bb.forEach(function (x) { if (same(x, yb)) return; var p = M.byId(sb, x[0]), q = M.ref(sb, 'x' + x[1]); if (!p || !q) return; var u = M.F.duel(sb, q, p), n = Math.max(0, M.power(sb, q)); r.push('Block ' + C[q.k].sn + ' with ' + C[p.k].sn + ': ' + (u[0] && !u[1] ? 'it dies and yours lives.' : u[0] ? 'both die, and that\'s a good trade for you.' : u[1] ? 'you lose it, but ' + (n >= sb.life ? 'you stay alive.' : 'you save ' + n + ' life.') : 'nobody dies, and you save ' + n + ' life.')); });
    yb.forEach(function (x) { if (same(x, bb) || r.length > 1) return; var p = M.byId(sy, x[0]), q = M.ref(sy, 'x' + x[1]); if (!p || !q) return; var u = M.F.duel(sy, q, p), n = Math.max(0, M.power(sy, q)); if (u[1]) r.push('Don\'t block ' + C[q.k].sn + ' with ' + C[p.k].sn + '. ' + C[p.k].sn + ' is worth more than ' + (u[0] ? 'that trade.' : 'the ' + n + ' life.')); }); return r;
  }
  X.reasons = function (start, best, you) {
    var b = used(best), y = used(you), rb = result(best), ry = result(you), r = [], kinds = [], missed = [], endB = best.states[best.states.length - 1], endY = you.states[you.states.length - 1], i;
    function add(kind, text) { r.push(text); kinds.push(kind); }
    function out(kind, text) { return { why: [text], kinds: [kind], missed: [] }; }
    if (start.pend.length && start.pend[0].k === 'block') { var bw = blocking(start, best, you); if (bw.length) return { why: bw.slice(0, 3), kinds: bw.map(function () { return 'block'; }).slice(0, 3), missed: [] }; }
    var evt = start.pend.length && start.pend[0].k === 'respond' ? start.pend[0] : null;
    if (evt) {
      var usedSave = Object.keys(b.cast).filter(function (k) { return C[k].saves || C[k].counters; }), yourSave = Object.keys(y.cast).filter(function (k) { return C[k].saves || C[k].counters; });
      if (usedSave.length && !yourSave.length) return out('save', C[usedSave[0]].n + ' stops it. ' + (C[usedSave[0]].why || ''));
      if (!usedSave.length && yourSave.length) return out('save', (evt.ev === 'big' ? 'That spell' : 'That one') + ' wasn\'t worth the card. Save ' + C[yourSave[0]].n + ' for a bigger moment.');
      if (usedSave.length && yourSave.length) return out('save', C[usedSave[0]].n + ' was the better answer here.');
    }
    function found(p) { return p.acts.filter(function (a, i) { var e = p.states[i].pend[0]; return a.t === 'ch' && a.k !== undefined && e && e.k === 'find'; }); }
    var fb = found(best), fy = found(you); if (fy.length && fb.length > fy.length && you.acts.some(function (a, i) { var e = you.states[i].pend[0]; return a.v === 'none' && e && e.k === 'find'; })) { var other = fb.filter(function (a) { return !fy.some(function (z) { return z.k === a.k; }); })[0]; add('find', 'You could take ' + (NUM[fb.length] || fb.length) + ', and you took ' + NUM[fy.length] + '. ' + (other ? C[other.k].n + ' was free.' : '')); }
    if (rb.won && !ry.won) add('win', 'It wins the game this turn.');
    else for (i = 0; i < 3; i++) if (rb.out[i] && !ry.out[i] && ry.out.filter(Boolean).length < rb.out.filter(Boolean).length) { add('knock', 'It knocks ' + M.OPP[i] + ' out this turn.'); break; }
    if (b.land !== null && y.land === null && start.hand.some(function (k) { return C[k].ty & 1; }) && !start.ld) add('land', 'You had a land to play. Skipping one leaves you a mana short every turn after.');
    else if (b.land !== null && y.land !== null && b.land !== y.land && M.DECKS[start.deck].goal === 'poison' && (C[b.land].mm & 16) && !(C[y.land].mm & 16)) add('landpick', C[b.land].n + ' first, because ' + C[y.land].n + ' doesn\'t make green.');
    else if (b.land !== null && y.land !== null && b.land !== y.land && C[b.land].n !== C[y.land].n) { var bt = C[b.land].tapped, spare = M.manaLeft(endB) > 0; add('landpick', bt && spare ? C[b.land].n + ' first. It enters tapped, and this turn you had mana to spare.' : C[b.land].n + ' was the better land here: it gives you colors or mana you need sooner.'); }
    // attackers left at home
    var sB = best.states[b.atkAt] || start, names = [], home = [];
    if (b.atk) Object.keys(b.atk).forEach(function (id) { if (!y.atk || y.atk[id] === undefined) { var p = M.byId(sB, +id); if (p) names.push(C[p.k].sn); } });
    if (y.atk && b.atk) Object.keys(y.atk).forEach(function (id) { if (b.atk[id] === undefined) { var p = M.byId(you.states[y.atkAt], +id); if (p) home.push(p); } });
    var free = names.filter(function (n) { return start.bf.some(function (p) { return C[p.k].sn === n; }); });
    if (free.length && you.acts[you.acts.length - 1].t === 'end') { if (start.fi) add('attack', M.group(free) + ' could attack' + (y.atk ? ' too' : '') + '. ' + through(sB, b.atk, names)); else add('attack', M.group(free) + ' could attack' + (y.atk ? ' too' : '') + '. Nobody blocks, so it\'s free.'); }
    if (start.fi && home.length) { var hw = lost(you.states[y.atkAt], y.atk, home); if (hw) add('home', hw); }
    if (home.length && !start.fi && home.every(function (p) { return C[p.k].mm; })) add('home', 'Keep ' + M.group(home.map(function (p) { return C[p.k].sn; })) + ' home. The mana is worth more than the attack this turn.');
    // mana held for a protection spell
    var saves = start.hand.filter(function (k) { return C[k].saves; }), end = function (p) { return p.acts[p.acts.length - 1].t === 'end'; };
    if (start.tr && saves.length && end(best) && end(you)) {
      var need = Math.min.apply(null, saves.map(function (k) { return C[k].c.tot; })); if (M.manaLeft(endB) >= need && M.manaLeft(endY) < need) add('hold', 'Keep ' + (need === 1 ? 'one mana' : need + ' mana') + ' for ' + C[saves[0]].n + '. Someone could remove your best creature before your next turn.');
    }
    // cards the best line uses and you didn't, most useful first
    var x = M.PLAY[start.deck].look(start), miss = Object.keys(b.cast).filter(function (k) { return y.cast[k] === undefined && !(+k === M.DECKS[start.deck].cmd && M.on(endY, +k)); }).sort(function (p, q) { return M.PLAY[start.deck].worth(start, q, x) - M.PLAY[start.deck].worth(start, p, x); });
    var extra = Object.keys(y.cast).filter(function (k) { return b.cast[k] === undefined; });
    miss.forEach(function (k, n) { missed.push(C[k].n); if (n < 2) add('cast', C[k].sn + (C[k].why ? ': ' + C[k].why.charAt(0).toLowerCase() + C[k].why.slice(1) : (C[k].ty & 2) && (C[k].kw & 1) ? ': another attacker with deathtouch, starting next turn.' : ' was a better use of the mana.')); });
    if (!miss.length && extra.length) add('wait', C[extra[0]].sn + ' can wait.' + (C[extra[0]].saves ? ' It\'s worth more as an answer when someone goes after your creatures.' : ''));
    Object.keys(b.ab).forEach(function (key) { if (y.ab[key] === undefined && r.length < 3 && miss.indexOf(key.split(':')[0]) < 0) { var d = C[+key.split(':')[0]]; if (d.why) add('ability', d.sn + ': ' + d.why.charAt(0).toLowerCase() + d.why.slice(1)); else if (d.ab[+key.split(':')[1]].pro) add('ability', d.sn + ' can proliferate now: one more poison on everyone who already has some.'); } });
    Object.keys(b.cast).forEach(function (k) { if (y.cast[k] !== undefined && b.target[k] !== y.target[k] && b.target[k] !== undefined && r.length < 3) { var t = M.byId(best.states[b.cast[k]], b.target[k]); if (t) add('aim', C[k].sn + ' does more on ' + C[t.k].sn + '.'); } });
    // the same card used the wrong way
    best.acts.forEach(function (a) { if (a.t !== 'cast' || a.mode === undefined || !C[a.k].modes || r.length > 2) return; you.acts.forEach(function (u) { if (u.t === 'cast' && u.k === a.k && u.mode !== a.mode) add('use', 'Use ' + C[a.k].sn + ' to ' + C[a.k].modes[a.mode] + ' here.' + (a.mode === 0 && !start.opp.some(function (o) { return !o.out && o.p; }) ? ' Proliferate does nothing until someone has poison.' : '')); }); });
    // the same cards in a better order
    if (!r.length) Object.keys(b.cast).forEach(function (k) { var d = C[k]; if (!r.length && (d.onCastC || (d.onEnter && d.ty === 8)) && y.cast[k] !== undefined && Object.keys(y.cast).some(function (q) { return (C[q].ty & 2) && y.cast[q] < y.cast[k]; })) add('order', d.sn + ' first. ' + d.why); });
    // who was attacked
    if (!r.length && b.atk && y.atk) {
      var first = function (a, s) { var h = {}; Object.keys(a).forEach(function (id) { h[a[id]] = 1; }); return Object.keys(h).filter(function (o) { return !s.opp[o].p; }).length; }, wide = function (a) { var h = {}; Object.keys(a).forEach(function (id) { h[a[id]] = 1; }); return Object.keys(h).length; };
      if (M.DECKS[start.deck].goal === 'poison' && first(b.atk, start) > first(y.atk, start)) add('who', 'Give each player a first counter early. Proliferate only adds to players who already have some.');
      else if (start.nice && JSON.stringify(b.atk) !== JSON.stringify(y.atk)) add('who', 'The same attackers do more against other players. ' + (start.fi ? through(sB, b.atk, Object.keys(b.atk).filter(function (id) { return b.atk[id] !== y.atk[id]; }).map(function (id) { var p = M.byId(sB, +id); return p ? C[p.k].sn : ''; })) : ''));
      else if (wide(b.atk) < wide(y.atk)) add('who', 'Aim at one player. Finishing someone sooner beats spreading the ' + (M.DECKS[start.deck].goal === 'poison' ? 'poison' : 'damage') + ' out.');
      else if (start.fi && JSON.stringify(b.atk) !== JSON.stringify(y.atk)) add('who', 'Same attackers, better aim. ' + through(sB, b.atk, Object.keys(b.atk).filter(function (id) { return b.atk[id] !== y.atk[id]; }).map(function (id) { var p = M.byId(sB, +id); return p ? C[p.k].sn : ''; })));
      else if (JSON.stringify(b.atk) !== JSON.stringify(y.atk)) add('who', 'Same attackers, better split: less ' + (M.DECKS[start.deck].goal === 'poison' ? 'poison wasted past ten.' : 'damage wasted on someone who is already out.'));
    }
    if (!r.length && b.ch && y.ch) { var cb = b.ch[b.ch.length - 1], cy = y.ch[y.ch.length - 1]; if (cb[0] === 'find' && cb[1].k !== undefined && cb[1].k !== cy[1].k) add('find', C[cb[1].k].sn + ' was the better one to find.' + (C[cb[1].k].why ? ' ' + C[cb[1].k].why : '')); }
    if (!r.length && b.ch && y.ch) for (i = 0; i < Math.min(b.ch.length, y.ch.length); i++) if (b.ch[i][2] === y.ch[i][2] && b.ch[i][3] !== y.ch[i][3]) { var kd = b.ch[i][0]; add('choice', kd === 'discard' || kd === 'bottom' ? 'Let ' + b.ch[i][3] + ' go instead. You\'ll want ' + y.ch[i][3] + ' sooner.' : 'When it asked "' + b.ch[i][2] + '", the better answer was "' + b.ch[i][3] + '".'); break; }
    if (!r.length && !y.atk && b.atk) add('order', start.fi ? 'Attack before you do that. They have to choose blocks without knowing what you\'ll play.' : 'Attack before you do that. Nobody blocks, so attacking is free.');
    if (!r.length) add('other', 'It sets up your next turns a little better.');
    return { why: r.slice(0, 3), kinds: kinds.slice(0, 3), missed: missed.slice(0, 4) };
  };

  // ---- the numbers behind the reasons, all read from the table. An app with its own words (o.say in stretch) doesn't get them.
  var COLOR = ['white', 'blue', 'black', 'red', 'green'];
  function isAre(l) { return l.length > 1 || /^\d/.test(M.group(l)); }
  function namesAt(s, a, j) { return Object.keys(a).filter(function (id) { return a[id] === j; }).map(function (id) { return M.byId(s, +id); }).filter(Boolean); }
  /* Who this line puts out, from what to what. The attack gets the credit only when nothing else added to it. by: the creatures that got through. */
  function outs(start, p) {
    var t = left(p), u = used(p), d = -1, o = []; p.acts.forEach(function (a, i) { if (a.t === 'dmg' && i > u.atkAt && d < 0) d = i; });
    start.opp.forEach(function (b, j) {
      var z = t.opp[j]; if (b.out || !z.out) return; var k = z.p >= 10 ? 'p' : z.l <= 0 ? 'l' : ''; if (!k) return; var by = [];
      if (u.atk) { var s0 = p.states[u.atkAt], s1 = p.states[u.atkAt + 1], s2 = p.states[(d < 0 ? u.atkAt : d) + 1] || t; if (s0.opp[j][k] === b[k] && s2.opp[j][k] === z[k]) by = namesAt(s0, u.atk, j).filter(function (q) { return !(s1 && s1.blk && (s1.blk[q.i] || []).length) || (M.kws(s0, q) & M.KW.TR); }); }
      o.push({ j: j, by: by, t: b[k] + (k === 'p' ? ' poison to ' + z.p : ' life to 0') });
    }); return o;
  }
  function putsOut(x) { var l = x.by.map(function (p) { return C[p.k].sn; }); return (l.length ? M.group(l) + (isAre(l) ? ' take ' : ' takes ') + M.OPP[x.j] + ' from ' : M.OPP[x.j] + ' goes from ') + x.t + '.'; }
  /* You sent more at someone than it took. */
  function enough(best, you, l) {
    var b = used(best), y = used(you), o = ''; if (b.atk && y.atk) l.forEach(function (x) { if (o || !x.by.length) return; var mine = namesAt(you.states[y.atkAt], y.atk, x.j).map(function (p) { return p.i; }), need = namesAt(best.states[b.atkAt], b.atk, x.j); if (mine.length > need.length && need.every(function (p) { return mine.indexOf(p.i) >= 0; })) { var n = need.map(function (p) { return C[p.k].sn; }); o = M.group(n) + (isAre(n) ? ' are' : ' alone is') + ' enough for ' + M.OPP[x.j] + '.'; } }); return o;
  }
  function took(p, k) { var i = used(p).cast[k], s = p.states[i], a = p.acts[i].act || p.acts[i], c = M.castCost(s, a.k, a.f || 'h', a).tot, m = M.manaLeft(s); return c > 0 && c <= m && !a.alt ? c + ' of your ' + m + ' mana' : ''; }
  function colors(k) { return [0, 1, 2, 3, 4].filter(function (q) { return C[k].mm & (1 << q); }); }
  function landWhy(best, you) {
    var b = used(best).land, y = used(you).land, s, have = 0, d = C[b], x; if (d.mm === undefined) return ''; best.acts.forEach(function (a, i) { if (a.t === 'land') s = best.states[i]; }); s.bf.forEach(function (p) { if (C[p.k].ty & 1) have |= C[p.k].mm || 0; });
    x = colors(b).filter(function (q) { return !(have & (1 << q)) && !(C[y].mm & (1 << q)); }); if (x.length && C[y].mm !== undefined) return 'It makes ' + M.group(x.map(function (q) { return COLOR[q]; })) + ', and you couldn\'t make any yet.';
    if (d.why) return d.why; if (!colors(b).length && (x = /^Makes one colorless mana\. (.+)$/.exec(d.tx || ''))) return x[1].replace(/^Or /, '').replace(/^./, function (c) { return c.toUpperCase(); }); return colors(b).length && !colors(y).length ? 'It makes ' + M.group(colors(b).map(function (q) { return COLOR[q]; })) + ' mana, and ' + C[y].sn + ' doesn\'t.' : '';
  }
  X.parts = { used: used, blockOf: blockOf, outs: outs, putsOut: putsOut, enough: enough, landWhy: landWhy, labels: labels, left: left };
  X.numbers = function (start, best, you, r) {
    var b = used(best), y = used(you), o = outs(start, best), gone = left(you).opp.map(function (z) { return !!z.out; }), psn = M.DECKS[start.deck].goal === 'poison', nth = 0, ended = you.acts[you.acts.length - 1].t === 'end', endY = you.states[you.states.length - 1], extra = Object.keys(y.cast).filter(function (k) { return b.cast[k] === undefined; });
    return r.why.map(function (w, i) {
      var add = '', k, x, l;
      switch (r.kinds[i]) {
        case 'win': add = o.slice(0, 2).map(putsOut).join(' '); break;
        case 'knock': l = o.filter(function (z) { return !gone[z.j]; }); x = l.filter(function (z) { return w.indexOf(M.OPP[z.j]) >= 0; })[0]; if (x) add = putsOut(x) + ' ' + enough(best, you, o); break;
        case 'cast':
          if (nth++) break; k = M.K[r.missed[0]]; if (k === undefined) break;
          if (ended && !endY.pend.length && (x = M.legal(endY).filter(function (a) { return a.t === 'cast' && a.k === k && !a.alt; })[0])) { l = M.castCost(endY, k, x.f || 'h', x).tot; if (l > 0 && !C[k].xx) add = 'You ended the turn with ' + M.manaLeft(endY) + ' mana left, and it costs ' + l + '.'; }
          else if (extra.length && (x = took(you, extra[0]))) add = 'You spent ' + x + ' on ' + C[extra[0]].sn + '.'; break;
        case 'wait': if (extra.length && (x = took(you, extra[0]))) add = 'It took ' + x + '.'; break;
        case 'attack':
          if (!b.atk) break; var s = best.states[b.atkAt], bl = start.fi ? blockOf(s, b.atk) : {}, n = 0; Object.keys(b.atk).forEach(function (id) { var p = M.byId(s, +id); if (p && (!y.atk || y.atk[id] === undefined) && !bl[id] && start.bf.some(function (q) { return q.i === p.i; })) n += M.PLAY[start.deck].hitFor(s, p); }); if (n > 0) add = 'That\'s ' + n + ' more ' + (psn ? 'poison.' : 'damage.'); break;
        case 'home': w = w.replace(/( can attack you for \d+)\.$/, '$1, and you have ' + start.life + ' life.'); break;
        case 'landpick': if (/ was the better land here: it gives you/.test(w) && (x = landWhy(best, you))) w = w.replace(/: it gives you.*$/, '. ' + x); break;
      }
      return (w + ' ' + add).trim();
    });
  };
  /* The actions of a line, with what they were about, for spotting combo steps. */
  function notes(p) { return p.acts.map(function (a, i) { var o = Object.assign({}, a), s = p.states[i], q; if (a.act) o = Object.assign({}, a.act); if (o.t === 'ch' && s.pend.length) o.pk = s.pend[0].k; if (o.t === 'ab' && (q = M.byId(s, o.p))) o.x0k = q.k; return o; }); }
  /* A hint: the best play from here, and why it beats doing nothing. */
  // ---- hints for a deck without combos: where you stand, then a push in the right direction that names no card
  var WITHOUT = { fynn: 'Fynn isn\'t in play. With him, every creature with deathtouch that hits a player gives two poison.', pantlaza: 'Pantlaza isn\'t in play. With him, the first Dinosaur you play each turn brings a free card.' };
  X.plan = function (s) {
    if (s.pend.length || s.ph === 'cb') return ''; var d = M.DECKS[s.deck], live = [0, 1, 2].filter(function (i) { return !s.opp[i].out; }), o = [], psn = d.goal === 'poison', top = live.slice().sort(function (a, b) { return psn ? s.opp[b].p - s.opp[a].p : s.opp[a].l - s.opp[b].l; })[0]; if (top === undefined) return ''; var w = s.opp[top], same = live.every(function (i) { return s.opp[i].l === w.l; });
    if (live.length === 1) o.push('Only ' + M.OPP[top] + ' is left, with ' + (psn ? w.p + ' of 10 poison.' : w.l + ' life.')); else if (psn) o.push(w.p ? M.OPP[top] + ' is closest to being out, with ' + w.p + ' of 10 poison.' : 'Nobody has poison yet.'); else o.push(same ? 'Everyone still has ' + w.l + ' life.' : M.OPP[top] + ' has the least life: ' + w.l + '.');
    if (s.cz && WITHOUT[s.deck]) o.push(WITHOUT[s.deck]);
    if (s.fi) { var bp = 0, who = -1; live.forEach(function (i) { var n = M.foeCreatures(s, i).reduce(function (m, p) { return m + Math.max(0, M.power(s, p)); }, 0); if (n > bp) { bp = n; who = i; } }); if (who >= 0 && bp >= Math.max(6, s.life * 0.4)) o.push('Be careful: ' + M.OPP[who] + '\'s creatures could hit you for ' + bp + ', and you have ' + s.life + ' life.'); }
    return o.join(' ');
  };
  function sort1(a) { if (a.t === 'hab') return 'one you use straight from your hand'; var y = C[a.k].ty; return y & 2 ? 'a creature' : y & 64 ? 'a planeswalker' : y & 16 ? 'an instant' : y & 32 ? 'a sorcery' : y & 8 ? 'an enchantment' : 'an artifact'; }
  var NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  /* Would the same attack at somebody else be clearly worse? as: the attack from position s. Four games in a hundred or more is worth a word. */
  function whom(s, as) {
    var live = [0, 1, 2].filter(function (i) { return !s.opp[i].out; }), N = 80, i, r, bad = 0, worse = null; if (!s.fi || live.length < 2) return ''; var mine = []; for (i = 0; i < N; i++) mine.push(B.trial(s, { t: 'atk', as: as }, 640007 + i * 7919));
    for (r = 1; r < live.length; r++) { var other = as.map(function (x) { return [x[0], live[(live.indexOf(x[1]) + r) % live.length]]; }), d = 0, d2 = 0; if (!M.canPayAttack(s, other)) continue; for (i = 0; i < N; i++) { var x = B.trial(s, { t: 'atk', as: other }, 640007 + i * 7919) - mine[i]; d += x; d2 += x * x; } d /= N; if (d >= 0.4 && d > 2.5 * Math.sqrt(Math.max(0, d2 / N - d * d) / N) && d > bad) { bad = d; worse = other; } }
    if (!worse) return ''; function dead(l) { var a = {}; l.forEach(function (z) { a[z[0]] = z[1]; }); var b = blockOf(s, a), n = 0; Object.keys(b).forEach(function (id) { var p = M.byId(s, +id), q = M.ref(s, 'x' + b[id][0]); if (p && q && M.F.duel(s, p, q)[0]) n += M.worthOf(s, p); }); return n; }
    return ' ' + (dead(worse) > dead(as) ? 'Check who can block first. The right player matters here.' : 'Think about who. The right player matters here.');
  }
  X.nudge = function (an) {
    var s = an.start, best = B.path(an.best), acts = best.acts, a = acts[0], e = s.pend[0], l = M.legal(s), o = [], last = acts[acts.length - 1];
    if (e && e.k === 'block') { if (a.act) return ['Use a card before you block.']; var n = (a.bl || []).length; if (l.length < 2) return ['None of your creatures can block this.']; return [n ? (n === 1 ? 'One of your creatures should block.' : 'Block with ' + (NUM[n] || n) + ' creatures.') : 'Don\'t block this time. Your creatures are worth more than the life.']; }
    if (e && e.k === 'respond') return [l.length < 2 ? 'You have nothing to answer with.' : a.v === 'pass' ? 'Let it happen. It isn\'t worth a card.' : 'This is worth answering, and you have a card for it.'];
    if (e) return [a.k !== undefined ? 'The best pick is ' + sort1({ k: a.k }).replace(/^an artifact$/, C[a.k].ty & 1 ? 'a land' : 'an artifact') + '.' : 'This is a single choice, so a hint would be the answer. Tap Show me the play to see it.'];
    if (s.ph === 'cb') return [a.t === 'dmg' ? 'You don\'t need another card here. Deal the damage.' : 'You have something that changes this fight. Use it before the damage.'];
    if (s.ph === 'ot') return [a.t === 'next' ? 'Nothing is worth using now. Go to your next turn.' : 'You have something worth using now, before your turn starts.'];
    var u = used(best), rb = result(best), casts = [], at = u.atkAt, sees = last.t !== 'end' && last.t !== 'next'; acts.forEach(function (x, i) { var z = x.t === 'ch' && x.act ? x.act : x; if (z.t === 'cast' || z.t === 'hab') casts.push([z, i]); });
    if (rb.won) o.push('You can win this turn.'); else if (rb.out.some(function (x, i) { return x && !s.opp[i].out; })) o.push('You can knock someone out this turn.');
    if (u.land !== null) o.push(M.uniq(s.hand.filter(function (k) { return C[k].ty & 1; })).length > 1 ? 'Play a land, and think about which one.' : 'Play your land.');
    if (casts.length) o.push((casts.length === 1 ? 'One card is worth using: ' + sort1(casts[0][0]) + '.' : (NUM[casts.length] || casts.length).toString().replace(/^./, function (c) { return c.toUpperCase(); }) + ' cards are worth using. Start with ' + sort1(casts[0][0]) + '.') + (at < 0 ? '' : casts[0][1] < at ? ' Do that before you attack.' : ' Attack first.'));
    else if (l.some(function (x) { return x.t === 'cast'; }) && !sees) o.push('Nothing in your hand is worth using right now.');
    if (Object.keys(u.ab).length) o.push('Something you already have in play has an ability worth using.');
    if (at >= 0) { var st = best.states[at], as = acts[at].as, can = M.legal(st).filter(function (x) { return x.t === 'atk'; })[0], all = can ? can.can.length : as.length, to = M.uniq(as.map(function (x) { return x[1]; })).length; o.push((all === 1 ? 'Your creature should attack.' : 'Attack with ' + (as.length === all ? 'everyone' : as.length === 1 ? 'just one creature' : 'some of your creatures, but not all') + (as.length > 1 ? to === 1 ? ', all at the same player.' : ', and split them up.' : '.')) + whom(st, as)); }
    else if (acts.some(function (x) { return x.t === 'combat'; })) o.push('Go to combat. One of your cards does something there, before you attack.');
    else if (l.some(function (x) { return x.t === 'atk'; })) o.push(sees ? 'Do this first. You\'ll see something new before you decide about attacking.' : 'Don\'t attack this turn.');
    return o.length ? o : [last.t === 'end' ? 'There\'s nothing more worth doing. End your turn.' : 'There\'s one small thing left to do before you end your turn.'];
  };
  X.hint = function (an) { var s = an.start, best = B.path(an.best), l = M.legal(s), first = JSON.stringify(best.acts[0]), rest = l.filter(function (a) { return a.t === 'end' || a.t === 'next' || a.v === 'no' || a.v === 'n' || a.v === 'pass'; }).concat(l.slice().reverse()).filter(function (a) { return a.t !== 'atk' && JSON.stringify(a) !== first; }), why = [], last = best.acts[best.acts.length - 1]; if (rest.length) { try { why = X.reasons(s, best, { acts: [rest[0]], states: [s] }).why; } catch (e) { why = []; } } why = why.map(function (w) { return w.indexOf('You had a land') === 0 ? 'Play your land first. Missing one costs you mana every turn after.' : w; }); return { nudge: X.nudge(an), steps: labels(best), more: last.t !== 'end' && last.t !== 'next' && !result(best).won, why: why }; };
  /* Everything the page shows about one stretch of play. s is the position just before the last action. */
  X.stretch = function (an, you, o) {
    var last = you.acts.length - 1, j = B.judge(an, you.states[last], you.acts[last], o), loss = j.raw < Math.max(0.03, 2 * j.se) ? 0 : j.raw;
    // of the lines that are just as good, show the one closest to what the player did
    var mine = {}; you.acts.forEach(function (a) { mine[JSON.stringify(a)] = 1; });
    var top = an.best, like = -1; an.kept.forEach(function (l) { if (l.n < an.kept[0].n || B.place(l) - B.place(an.best) > 0.015) return; var p = B.path(l), n = 0; p.acts.forEach(function (a) { n += mine[JSON.stringify(a)] ? 1 : -0.3; }); if (n > like) { like = n; top = l; } });
    var best = B.path(top), la = best.acts[best.acts.length - 1], sees = la.t !== 'end' && la.t !== 'next' && !result(best).won;
    var y = loss ? X.reasons(an.start, best, you) : { why: [], kinds: [], missed: [] }, lesson = null; if (loss && !(o && o.say)) y.why = X.numbers(an.start, best, you, y);
    if (loss && M.COMBO && M.DECKS[an.start.deck].combo && M.COMBO.missed(an.start, notes(best), notes(you))) { // a step of a combo was there and wasn't taken
      var end = M.clone(best.states[best.states.length - 1]); if (la.t !== 'end' && la.t !== 'next') { M.reshuffleUnseen(end, 4242); M.apply(end, la); } lesson = M.COMBO.lesson(an.start, end.over ? M.COMBO.best(an.start).id : M.COMBO.best(end).id);
      y.why = ['This was a step toward the ' + lesson.n + '.'].concat(y.why).slice(0, 3); y.kinds = ['combo'].concat(y.kinds).slice(0, 3);
    }
    var say = loss && o && o.say ? o.say(an.start, best, you, y) : undefined; // another way to put it, for an app that wants its own words
    var tell = loss && M.TELL && !(o && o.say) ? M.TELL.turn(an, an.start, best, you, y, o && o.ms ? o.ms * 0.2 : 1500, loss) : null; // in full sentences, for the page after a turn
    return { loss: loss, se: j.se, say: say, tell: tell, you: labels(you), best: labels(best), why: y.why, kinds: y.kinds, missed: y.missed, lesson: lesson, more: sees, gainYou: gain(you, an.start), gainBest: gain(best, an.start), tried: an.count, ph: an.start.ph, ev: an.start.pend.length && (an.start.pend[0].k === 'respond' || an.start.pend[0].k === 'block') ? M.ask(an.start) : '', fi: an.start.fi, odds: an.start.fi ? Math.max(0, Math.min(100, Math.round(100 - 10 * Math.min(j.best, j.you)))) : null };
  };

  // ---- opening hands
  /* kept: what the player chose. Hands are always rated with trouble possible: with nobody interfering, almost
     any hand full of cheap creatures looks fine. */
  X.hand = function (s, kept) {
    var t = M.clone(s); t.tr = 1; var v = B.hand(t, 500), H = (M.HANDS[s.deck + (M.F ? M.F.level(s) : '')] || M.HANDS[s.deck])[s.fi ? 2 : 1], next = H.next[Math.min(3, s.mul)], d = v.mean - next; // d > 0: a new hand is better
    var right = d <= 0 || s.mul >= 4, close = // the app stops at four new hands, so then keeping is the only choice
      Math.abs(d) < Math.max(0.15, 2 * v.se), loss = kept === right || close ? 0 : Math.abs(d), better = 0;
    H.q.forEach(function (q) { if (v.mean < q) better++; });
    var inTen = Math.max(0, Math.min(10, Math.round(better / (H.q.length) * 10)));
    return { keep: right, close: close, loss: loss, score: X.score(loss, s.fi), value: v.mean, next: next, se: v.se, inTen: inTen, why: (M.PLAY[s.deck].handWhy ? M.PLAY[s.deck].handWhy(s) : X.handWhy(s, right, close)), first: s.mul === 0 };
  };
  X.handWhy = function (s, keep) {
    var h = s.hand.map(function (k) { return C[k]; }), lands = h.filter(function (d) { return d.ty & 1; }), green = lands.filter(function (d) { return d.mm & 16; }), r = [];
    var one = h.filter(function (d) { return !(d.ty & 1) && (d.ty & 2) && d.c.tot === 1; }), cheap = h.filter(function (d) { return !(d.ty & 1) && d.c.tot <= 2 && !d.saves; }), big = h.filter(function (d) { return d.c.tot >= 5; }), eng = h.filter(function (d) { return /^(Toski|Ohran|Guardian|Beast Whisperer|Harmonize|Sylvan)/.test(d.n); }), ring = h.some(function (d) { return d.n === 'Sol Ring'; });
    var num = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];
    if (!lands.length) r.push('No lands. You can\'t play anything.');
    else if (lands.length === 1) r.push('One land isn\'t enough. Four cards in ten are lands, so you\'d often sit still.');
    else if (!green.length) r.push(num[lands.length] + ' lands, but none make green.');
    else if (lands.length >= 6) r.push(num[lands.length] + ' lands leaves you almost nothing to do.');
    else if (lands.length === 5) r.push('Five lands is a little heavy.' + (keep ? ' The other two cards make up for it.' : ''));
    else r.push(num[lands.length] + ' lands is the right number.');
    if (one.length && green.length) r.push(one[0].n + ' on turn one, then Fynn on turn two, is the start you want.');
    else if (cheap.length && lands.length > 1) r.push('No one-mana creature, but ' + cheap[0].n + ' is cheap.');
    else if (lands.length > 1 && lands.length < 6) r.push('Nothing cheap to play. Only Fynn before turn ' + Math.min.apply(null, h.filter(function (d) { return !(d.ty & 1); }).map(function (d) { return Math.max(3, d.c.tot); })) + '.');
    if (big.length >= 3) r.push(num[big.length] + ' cards cost five or more. They\'ll sit in your hand.');
    else if (eng.length && lands.length > 1) r.push(eng[0].n + ' keeps your hand full later.');
    if (ring && lands.length) r.push('Sol Ring is a big head start.');
    return r.slice(0, 3);
  };
})(MTG);
