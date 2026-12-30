// Turns the coach's numbers into a score, the two lines side by side, and the reasons.
'use strict';
if (typeof require !== 'undefined' && typeof MTG === 'undefined') { require('./engine.js'); require('./fynn.js'); require('./fynn-play.js'); require('./brain.js'); require('./hands.js'); }
(function (M) {
  var C = M.CARDS, B = M.BRAIN, X = M.EXPLAIN = {};

  X.score = function (loss) { return Math.max(1, Math.min(100, Math.round(100 * Math.exp(-loss / 0.9)))); };
  X.word = function (score) { return score >= 97 ? 'Best play' : score >= 88 ? 'Very good' : score >= 75 ? 'Good' : score >= 55 ? 'OK' : 'You missed something'; };
  X.cost = function (loss) { return loss < 0.03 ? '' : loss < 0.12 ? 'Costs you almost nothing.' : loss < 0.3 ? 'Makes the win about a quarter of a turn later, on average.' : loss < 0.65 ? 'Makes the win about half a turn later, on average.' : loss < 1.25 ? 'Makes the win about a turn later, on average.' : 'Makes the win about ' + Math.round(loss) + ' turns later, on average.'; };

  function labels(p) {
    var o = []; p.acts.forEach(function (a, i) {
      if (a.t === 'dmg') return; var t = M.label(p.states[i], a), e = p.states[i].pend[0];
      if (a.t === 'ch' && e && e.k !== 'respond' && o.length) o[o.length - 1] += ' → ' + t; else o.push(t);
    }); return o;
  }
  /* Poison this line adds, if it got as far as attacking or ending the turn. */
  function gain(p, start) { var l = p.acts[p.acts.length - 1].t; if (l !== 'end' && l !== 'next' && !p.acts.some(function (a) { return a.t === 'atk'; })) return null; return result(p).p - start.opp.reduce(function (n, o) { return n + done(start, o); }, 0); }
  /* How far along an opponent is: poison given, or damage dealt. */
  function done(s, o) { return M.DECKS[s.deck].goal === 'poison' ? (o.out ? 10 : Math.min(10, o.p)) : 40 - (o.out ? 0 : Math.max(0, Math.min(40, o.l))); }
  /* What the last action of a line leaves behind: who is out and how far along the others are. */
  function result(p) {
    var i = p.acts.length - 1, t = M.clone(p.states[i]); M.reshuffleUnseen(t, 4242); if (p.acts[i].t !== 'next') M.apply(t, p.acts[i]);
    return { p: t.opp.reduce(function (n, o) { return n + done(t, o); }, 0), out: t.opp.map(function (o) { return !!o.out; }), won: t.over > 0 };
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
  X.reasons = function (start, best, you) {
    var b = used(best), y = used(you), rb = result(best), ry = result(you), r = [], kinds = [], missed = [], endB = best.states[best.states.length - 1], endY = you.states[you.states.length - 1], i;
    function add(kind, text) { r.push(text); kinds.push(kind); }
    function out(kind, text) { return { why: [text], kinds: [kind], missed: [] }; }
    var evt = start.pend.length && start.pend[0].k === 'respond' ? start.pend[0] : null;
    if (evt) {
      var usedSave = Object.keys(b.cast).filter(function (k) { return C[k].saves || C[k].counters; }), yourSave = Object.keys(y.cast).filter(function (k) { return C[k].saves || C[k].counters; });
      if (usedSave.length && !yourSave.length) return out('save', C[usedSave[0]].n + ' stops it. ' + (C[usedSave[0]].why || ''));
      if (!usedSave.length && yourSave.length) return out('save', 'That creature wasn\'t worth the card. Save ' + C[yourSave[0]].n + ' for a bigger moment.');
      if (usedSave.length && yourSave.length) return out('save', C[usedSave[0]].n + ' was the better answer here.');
    }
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
    if (free.length && you.acts[you.acts.length - 1].t === 'end') add('attack', M.group(free) + ' could attack' + (y.atk ? ' too' : '') + '. Nobody blocks, so it\'s free.');
    if (home.length && home.every(function (p) { return C[p.k].mm; })) add('home', 'Keep ' + M.group(home.map(function (p) { return C[p.k].sn; })) + ' home. The mana is worth more than the attack this turn.');
    // mana held for a protection spell
    var saves = start.hand.filter(function (k) { return C[k].saves; }), end = function (p) { return p.acts[p.acts.length - 1].t === 'end'; };
    if (start.tr && saves.length && end(best) && end(you)) {
      var need = Math.min.apply(null, saves.map(function (k) { return C[k].c.tot; })); if (M.manaLeft(endB) >= need && M.manaLeft(endY) < need) add('hold', 'Keep ' + (need === 1 ? 'one mana' : need + ' mana') + ' for ' + C[saves[0]].n + '. Someone could remove your best creature before your next turn.');
    }
    // cards the best line uses and you didn't, most useful first
    var x = M.PLAY[start.deck].look(start), miss = Object.keys(b.cast).filter(function (k) { return y.cast[k] === undefined; }).sort(function (p, q) { return M.PLAY[start.deck].worth(start, q, x) - M.PLAY[start.deck].worth(start, p, x); });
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
      else if (wide(b.atk) < wide(y.atk)) add('who', 'Aim at one player. Finishing someone sooner beats spreading the ' + (M.DECKS[start.deck].goal === 'poison' ? 'poison' : 'damage') + ' out.');
      else if (JSON.stringify(b.atk) !== JSON.stringify(y.atk)) add('who', 'Same attackers, better split: less ' + (M.DECKS[start.deck].goal === 'poison' ? 'poison wasted past ten.' : 'damage wasted on someone who is already out.'));
    }
    if (!r.length && b.ch && y.ch) { var cb = b.ch[b.ch.length - 1], cy = y.ch[y.ch.length - 1]; if (cb[0] === 'find' && cb[1].k !== undefined && cb[1].k !== cy[1].k) add('find', C[cb[1].k].sn + ' was the better one to find.' + (C[cb[1].k].why ? ' ' + C[cb[1].k].why : '')); }
    if (!r.length && b.ch && y.ch) for (i = 0; i < Math.min(b.ch.length, y.ch.length); i++) if (b.ch[i][2] === y.ch[i][2] && b.ch[i][3] !== y.ch[i][3]) { var kd = b.ch[i][0]; add('choice', kd === 'discard' || kd === 'bottom' ? 'Let ' + b.ch[i][3] + ' go instead. You\'ll want ' + y.ch[i][3] + ' sooner.' : 'When it asked "' + b.ch[i][2] + '", the better answer was "' + b.ch[i][3] + '".'); break; }
    if (!r.length && !y.atk && b.atk) add('order', 'Attack before you do that. Nobody blocks, so attacking is free.');
    if (!r.length) add('other', 'It sets up your next turns a little better.');
    return { why: r.slice(0, 3), kinds: kinds.slice(0, 3), missed: missed.slice(0, 4) };
  };

  /* The actions of a line, with what they were about, for spotting combo steps. */
  function notes(p) { return p.acts.map(function (a, i) { var o = Object.assign({}, a), s = p.states[i], q; if (a.act) o = Object.assign({}, a.act); if (o.t === 'ch' && s.pend.length) o.pk = s.pend[0].k; if (o.t === 'ab' && (q = M.byId(s, o.p))) o.x0k = q.k; return o; }); }
  /* A hint: the best play from here, and why it beats doing nothing. */
  X.hint = function (an) { var s = an.start, best = B.path(an.best), l = M.legal(s), first = JSON.stringify(best.acts[0]), rest = l.filter(function (a) { return a.t === 'end' || a.t === 'next' || a.v === 'no' || a.v === 'n' || a.v === 'pass'; }).concat(l.slice().reverse()).filter(function (a) { return a.t !== 'atk' && JSON.stringify(a) !== first; }), why = [], last = best.acts[best.acts.length - 1]; if (rest.length) { try { why = X.reasons(s, best, { acts: [rest[0]], states: [s] }).why; } catch (e) { why = []; } } why = why.map(function (w) { return w.indexOf('You had a land') === 0 ? 'Play your land first. Missing one costs you mana every turn after.' : w; }); return { steps: labels(best), more: last.t !== 'end' && last.t !== 'next' && !result(best).won, why: why }; };
  /* Everything the page shows about one stretch of play. s is the position just before the last action. */
  X.stretch = function (an, you) {
    var last = you.acts.length - 1, j = B.judge(an, you.states[last], you.acts[last]), loss = j.raw < Math.max(0.03, 2 * j.se) ? 0 : j.raw;
    // of the lines that are just as good, show the one closest to what the player did
    var mine = {}; you.acts.forEach(function (a) { mine[JSON.stringify(a)] = 1; });
    var top = an.best, like = -1; an.kept.forEach(function (l) { if (l.n < an.kept[0].n || B.mean(l) - B.mean(an.best) > 0.015) return; var p = B.path(l), n = 0; p.acts.forEach(function (a) { n += mine[JSON.stringify(a)] ? 1 : -0.3; }); if (n > like) { like = n; top = l; } });
    var best = B.path(top), la = best.acts[best.acts.length - 1], sees = la.t !== 'end' && la.t !== 'next' && !result(best).won;
    var y = loss ? X.reasons(an.start, best, you) : { why: [], kinds: [], missed: [] }, lesson = null;
    if (loss && M.COMBO && M.DECKS[an.start.deck].combo && M.COMBO.missed(an.start, notes(best), notes(you))) { // a step of a combo was there and wasn't taken
      var end = M.clone(best.states[best.states.length - 1]); if (la.t !== 'end' && la.t !== 'next') { M.reshuffleUnseen(end, 4242); M.apply(end, la); } lesson = M.COMBO.lesson(an.start, end.over ? M.COMBO.best(an.start).id : M.COMBO.best(end).id);
      y.why = ['This was a step toward the ' + lesson.n + '.'].concat(y.why).slice(0, 3); y.kinds = ['combo'].concat(y.kinds).slice(0, 3);
    }
    return { loss: loss, se: j.se, you: labels(you), best: labels(best), why: y.why, kinds: y.kinds, missed: y.missed, lesson: lesson, more: sees, gainYou: gain(you, an.start), gainBest: gain(best, an.start), tried: an.count, ph: an.start.ph, ev: an.start.pend.length && an.start.pend[0].k === 'respond' ? M.ask(an.start) : '' };
  };

  // ---- opening hands
  /* kept: what the player chose. Hands are always rated with trouble possible: with nobody interfering, almost
     any hand full of cheap creatures looks fine. */
  X.hand = function (s, kept) {
    var t = M.clone(s); t.tr = 1; var v = B.hand(t, 500), H = M.HANDS[s.deck][1], next = H.next[Math.min(3, s.mul)], d = v.mean - next; // d > 0: a new hand is better
    var right = d <= 0, close = Math.abs(d) < Math.max(0.15, 2 * v.se), loss = kept === right || close ? 0 : Math.abs(d), better = 0;
    H.q.forEach(function (q) { if (v.mean < q) better++; });
    var inTen = Math.max(0, Math.min(10, Math.round(better / (H.q.length) * 10)));
    return { keep: right, close: close, loss: loss, score: X.score(loss), value: v.mean, next: next, se: v.se, inTen: inTen, why: (M.PLAY[s.deck].handWhy ? M.PLAY[s.deck].handWhy(s) : X.handWhy(s, right, close)), first: s.mul === 0 };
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
