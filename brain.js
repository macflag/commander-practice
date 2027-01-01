// The coach. Lists the sensible ways to play from here, finishes the game many times from each, and compares.
// Every trial shuffles the unseen cards again, so it never uses a card the player couldn't know about.
'use strict';
if (typeof require !== 'undefined' && typeof MTG === 'undefined') { require('./engine.js'); require('./fynn.js'); require('./fynn-play.js'); }
(function (M) {
  var C = M.CARDS;
  var B = M.BRAIN = {};
  B.GO = 13;          // how many turns ahead a trial may run
  B.NODES = 2500;     // most positions looked at inside one turn

  // ---- how good a finished trial is: turns until the table is out, lower is better
  /* 60% is the turn the last opponent goes out, 40% the average turn they go out (at a casual table only the last counts). Life lost counts a little. */
  B.cost = function (s) {
    if (s.fi) return s.over < 0 ? 10.4 - Math.min(0.4, s.turn * 0.02) : 10 * (1 - M.F.odds(s)); // when they fight back: 1 is ten games in a hundred. If all is lost, later is better
    var P = M.PLAY[s.deck], need = P.need || function (z, o) { return 10 - o.p; }, last = 0, sum = 0, n = s.opp.length, t = M.when(s), left = s.opp.filter(function (o) { return !o.out; }).map(function (o) { return need(s, o); }).sort(function (a, c) { return a - c; });
    s.opp.forEach(function (o) { if (o.out) { sum += o.out; if (o.out > last) last = o.out; } });
    if (left.length && P.est) { last = sum = 0; left.forEach(function () { last = t + P.est(s); }); sum = last * n; }
    else if (left.length) { var r = P.rate(s) + (P.base || 2), at = t + 0.5; left.forEach(function (x) { at += Math.min(8, Math.max(0.3, x / r)); sum += at; last = Math.max(last, at); }); }
    var lost = Math.max(0, 40 - s.life), v = (s.nice ? last : 0.6 * last + 0.4 * sum / n) + lost * 0.01 + Math.max(0, 20 - s.life) * 0.04 + (s.xc || 0);
    return s.over < 0 ? v + 10 : v;
  };
  /* Take action a from s, then let the quick player finish. */
  B.trial = function (s, a, seed, far) {
    var P = M.PLAY[s.deck], t = M.clone(s), stop = s.turn + (P.go || B.GO), n = 0; M.reshuffleUnseen(t, seed); t.fast = 1;
    if (a) M.apply(t, a);
    // when they fight back, play two more of your turns and judge the position from there
    if (s.fi) { stop = s.turn + (far || 2); while (!t.over && !(t.turn >= stop && t.ph === 'm1' && !t.pend.length) && n++ < 1200) M.apply(t, P.step(t)); return B.cost(t); }
    while (!t.over && t.turn < stop && n++ < 1200) M.apply(t, P.step(t));
    return B.cost(t);
  };

  /* What happens before your next turn, n times from action a: how often you die, and on whose turn (the fourth is your own). till: when to stop. */
  B.round = function (s, a, n, seed, till) {
    var P = M.PLAY[s.deck], o = { n: 0, dead: 0, by: [0, 0, 0, 0] };
    while (o.n < n && !(till && o.n >= 8 && Date.now() > till)) {
      var t = M.clone(s), q = 0; M.reshuffleUnseen(t, seed + o.n * 7919); t.fast = 1; M.apply(t, a);
      while (!t.over && t.turn === s.turn && q++ < 600) M.apply(t, P.step(t));
      o.n++; if (t.over < 0) { o.dead++; o.by[t.act >= 0 ? t.act : 3]++; }
    } return o;
  };

  // ---- telling positions apart
  function key(s) {
    var late = s.ph !== 'm1' && s.ph !== 'cb' && s.ph !== 'da' && s.ph !== 'bc', raw = s.pend.length || s.atk;
    var bf = s.bf.map(function (p) { return p.k + (p.k !== p.o ? 'o' + p.o : '') + (p.sz ? 'z' + p.sz : '') + (p.st ? 't' + p.st : '') + (p.n ? 'n' + p.n : '') + (p.im && p.im.length ? 'i' + p.im.join('_') : '') + '.' + p.tp + (p.sk ? 's' : '') + (p.c || '') + (p.m ? 'm' + p.m : '') + (p.at ? 'a' + (M.byId(s, p.at) || {}).k : '') + (late ? '' : '.' + p.pw + '.' + p.kw + '.' + p.an) + (raw ? '#' + p.i : ''); }).sort().join(',');
    return s.ph + s.went + s.ld + s.cz + s.tax + s.rev + '.' + s.used.map(function (i) { var p = M.byId(s, i); return p ? p.k + 'o' + p.o : 'x'; }).sort().join('_') + '.' + (s.gone.length ? 'g' + s.gone.map(function (p) { return p.k; }).sort().join('_') : '') + (s.oi || '') + (s.fog || '') + (s.lg ? 'L' : '') + (s.mon ? 'M' + s.mon : '') + (s.pm ? 'P' + s.pm : '') + (s.blk ? JSON.stringify(s.blk) : '') + (s.inc ? 'i' + s.inc.i + s.inc.a.join('_') : '') + '.' + s.xt + '.' + s.tide + '.' + s.sc + (s.dr.length ? 'd' : '') + '|' + (s.imp.length ? s.imp.slice().sort().join(',') : '') + (s.fore.length ? 'f' + s.fore.join(';') : '') + '|' + s.life + '|' + s.hand.slice().sort().join(',') + '|' + bf + '|' + s.opp.map(function (o) { return o.out ? 'x' : o.p + '/' + o.l + '/' + o.bf.map(function (p) { return p.k + '.' + p.tp + (p.c || '') + (p.m ? 'm' + p.m : '') + (p.at ? 'a' : ''); }).sort().join(';') + (o.hand.length || ''); }).join(',') + '|' + s.pool.join('') + '|' + s.grave.slice().sort().join(',') + '|' + s.lib.slice(s.lib.length - s.kt).join(',') + '|' + (raw ? JSON.stringify([s.pend, s.atk]) : '');
  }
  function actKey(a) { return a.t === 'atk' ? 'atk' + JSON.stringify(a.as.slice().sort(function (x, y) { return x[0] - y[0]; })) : JSON.stringify(a); }
  function leafKey(s, a) {
    var e = s.pend[0], l; if (e && e.k === 'find' && !e.any && a.k !== undefined && e.got.length && a.k < e.got[e.got.length - 1]) { l = e.got.concat([a.k]).sort(function (x, y) { return x - y; }); a = Object.assign({}, a, { k: l.pop() }); s = Object.assign({}, s, { pend: [Object.assign({}, e, { got: l })].concat(s.pend.slice(1)) }); } // the same cards found in another order
    return key(s) + '>' + actKey(a);
  }

  // ---- every sensible line from here to the next new card or the end of the turn
  function moves(s) {
    var P = M.PLAY[s.deck], out = [], L = M.legal(s); if (s.ph === 'xt') return L.slice(-1); // a loop is a win, not another lap
    L.forEach(function (a) {
      if (a.t === 'atk' && s.fi) M.CORE.attacks(s, a.can, P.splits).forEach(function (as) { out.push({ t: 'atk', as: as }); });
      else if (a.t === 'atk') {
        P.splits(s, a.can).forEach(function (as) { out.push({ t: 'atk', as: as }); });
        // keep the mana makers home, if there is something left to cast
        var must = M.mustAttack(s).map(function (p) { return p.i; }), home = a.can.filter(function (id) { return !C[M.byId(s, id).k].mm || must.indexOf(id) >= 0; });
        if (home.length && home.length < a.can.length && s.hand.length) P.splits(s, home).slice(0, 3).forEach(function (as) { out.push({ t: 'atk', as: as }); });
      } else if (P.worthTrying(s, a)) out.push(a);
    });
    if (s.pend.length && s.pend[0].k === 'find' && out.length > 1 && !s.pend[0].may) out = out.filter(function (a) { return a.v !== 'none'; });
    if (s.pend.length && s.pend[0].k === 'find' && !s.pend[0].any && s.pend[0].got.length) { var gl = s.pend[0].got[s.pend[0].got.length - 1], up = out.filter(function (a) { return a.k === undefined || a.k > gl; }); out = up.length ? up : L.filter(function (a) { return a.v === 'none'; }); } // each pair in one order only
    if (s.pend.length && out.length > 14) { // long lists (tutors): the most useful ones
      var x = P.look(s); out.sort(function (a, b) { return (b.k === undefined ? 0 : P.worth(s, b.k, x)) - (a.k === undefined ? 0 : P.worth(s, a.k, x)); }); out = out.slice(0, 14);
    }
    return out;
  }
  function shows(s, a) { // does this action show the player something new, or end the turn?
    if (a.t === 'end' || a.t === 'next') return { end: true };
    var t = M.clone(s); M.reshuffleUnseen(t, 4242); var w = t.saw; M.apply(t, a);
    return { end: t.saw !== w || !!t.over, win: t.over > 0, t: t };
  }
  function lines(start, till) {
    var P = M.PLAY[start.deck], seen = {}, leaves = {}, list = [], root = { s: start, up: null, a: null, d: 0, late: 0 }, q = [root], i = 0;
    seen[key(start)] = root;
    var nice = start.nice && start.fi && M.NICE; function yours(s, t) { return !t || s.ph === 'e2' ? s : t; } /* a discard at the end of your turn runs on into theirs */ function leaf(node, a, win, t) { var lk = leafKey(node.s, a); if (!leaves[lk]) { leaves[lk] = { node: node, s: node.s, a: a, key: lk, win: win ? 1 : 0, sum: 0, n: 0, rude: nice && node.s.ph !== 'ot' && M.NICE.rude(start, yours(node.s, t)) ? 1 : 0, lean: nice && node.s.ph !== 'ot' ? M.NICE.EVEN * M.NICE.lean(yours(node.s, t)) : 0 }; list.push(leaves[lk]); } return leaves[lk]; }
    var cap = M.PLAY[start.deck].nodes || B.NODES; while (i < q.length && i < cap && !(till && !(i & 7) && Date.now() > till)) {
      var node = q[i++], s = node.s;
      moves(s).forEach(function (a) {
        var r = shows(s, a); if (r.end) { leaf(node, a, r.win, r.t); return; }
        var kk = key(r.t), late = node.late + (a.t === 'cast' && s.ph === 'm2' && !(M.DECKS[s.deck].goal !== 'poison') ? 1 : 0), old = seen[kk];
        if (old) { if (old.d === node.d + 1 && late > old.late) { old.up = node; old.a = a; old.late = late; } return; } // same result: show creatures cast after the attack
        var nn = seen[kk] = { s: r.t, up: node, a: a, d: node.d + 1, late: late }; q.push(nn);
      });
    }
    // the quick player's own line is always in the list
    var own = null, g = root; for (var n = 0; n < 300; n++) { var a = P.step(g.s), r = shows(g.s, a); if (r.end || n === 299) { own = leaf(g, a, r.win, r.t); break; } g = seen[key(r.t)] || { s: r.t, up: g, a: a, d: g.d + 1, late: 0 }; }
    return { list: list, nodes: i, cut: q.length > i, own: own };
  }
  function path(leaf) { var o = [leaf.a], n = leaf.node, st = [leaf.s]; while (n && n.a) { o.unshift(n.a); n = n.up; st.unshift(n.s); } return { acts: o, states: st }; }

  function more(leaf, upto, base) { while (leaf.n < upto) { leaf.vals = leaf.vals || []; var v = B.trial(leaf.s, leaf.a, base + leaf.n * 7919); leaf.vals.push(v); leaf.sum += v; leaf.n++; } return leaf; }
  /* Up to n trials for each line, a layer at a time, so everybody has the same number when time runs out. False: it ran out. */
  function fill(l, n, base, till) { var c = l.reduce(function (m, x) { return Math.min(m, x.n); }, 1e9), step = till ? Math.max(1, Math.ceil((n - c) / 8)) : n; while (c < n) { c = Math.min(n, c + step); for (var i = 0; i < l.length; i++) more(l[i], c, base); if (till && Date.now() > till) return false; } return true; }
  function mean(l) { return l.sum / l.n; }
  B.mean = mean; B.place = function (l) { return mean(l) + (l.lean || 0); };

  /* What the coach sorts by: how good it is, and at a casual table how even it leaves everyone. */
  function place(l) { return mean(l) + (l.lean || 0); }
  function byMean(a, b) { return place(a) - place(b); }
  /* Too many lines for the time there is. Four rounds, each with a quarter of it and a third of the lines of the round before. left: trials there is time for. */
  function hurry(l, left, base, own, till) {
    var most = Math.max(12, Math.floor(left * 0.3)), n = 1, i; if (l.length > most) { // start with the ones whose position looks best; the quick player's own line always stays in
      l.forEach(function (x, j) { if (x.s.guess === undefined) x.s.guess = B.cost(x.s); x.rank = x.s.guess + j * 1e-7; }); l = l.slice().sort(function (a, b) { return a.rank - b.rank; }).slice(0, most); if (l.indexOf(own) < 0) l.push(own);
    }
    l.forEach(function (x) { more(x, 1, base); });
    for (i = 0; i < 3 && l.length > 1; i++) { l.sort(byMean); var keep = l.slice(0, Math.max(5, Math.ceil(l.length / 3))); if (keep.indexOf(own) < 0 && i < 2) keep.push(own); l = keep; n += Math.max(2, Math.floor(left * 0.233 / l.length)); if (!fill(l, n, base, till)) break; }
    return l.sort(byMean);
  }
  function size(l) { var a = path(l).acts; return a.length - (a.some(function (x) { return x.t === 'atk'; }) ? 2.5 : 0); } // an attack is free, so prefer showing it
  /* Compare everything, a few trials each at first, then more for the ones still in the running.
     ms: about how long it may take, for a screen that waits. Without it the answer is always the same. */
  B.analyze = function (start, effort, ms) {
    start = M.clone(start); // the caller may go on playing
    var e = (effort || 1) * (start.fi ? { fynn: 0.5, pantlaza: 0.3, kefnet: 0.35, bumble: 0.3 }[start.deck] : M.PLAY[start.deck].effort || 1), t0 = Date.now(), r = lines(start, ms ? t0 + ms * 0.45 : 0), l = r.list, base = 1000003, polite = l.filter(function (x) { return !x.rude; }), own = r.own; if (polite.length && polite.length < l.length) { l = polite; if (own.rude) own = l[0]; } // at a casual table: nothing that puts someone out too early, unless there is no other way
    var rounds = [[5, 90], [20, 30], [70, 12], [200, 6], [500, 6]], todo = 0, left = 1e9, i, n;
    if (ms && l.length > 1) { // is there time for all of it?
      var t1 = Date.now(), k = Math.min(l.length, 16), m = l.length, was = 0; for (i = 0; i < k; i++) more(l[Math.floor(i * l.length / k)], 1, base); left = (t0 + ms - Date.now()) / Math.max(0.05, (Date.now() - t1) / k); if (m > 260) { todo += m; m = 260; }
      rounds.forEach(function (x) { n = Math.max(4, Math.round(x[0] * e)); todo += m * Math.max(0, n - was); was = Math.max(was, n); m = Math.min(m, x[1]); });
    }
    if (todo <= left) {
      if (l.length > 260) { fill(l, 1, base); l.sort(byMean); l = l.slice(0, 260); }
      for (i = 0; i < rounds.length && l.length > 1; i++) { n = Math.max(4, Math.round(rounds[i][0] * e)); var ok = fill(l, n, base, ms ? t0 + ms : 0); l.sort(byMean); if (!ok) break; l = l.slice(0, rounds[i][1]); }
    } else l = hurry(l, left, base, own, t0 + ms);
    if (l.length === 1) more(l[0], Math.round(60 * e), base);
    // of the ones that are as good as each other, show the one that wins now, then the simplest
    var top = l[0]; l.forEach(function (x) { if (x.n === top.n && place(x) - place(l[0]) < 0.015 && (x.win > top.win || (x.win === top.win && size(x) < size(top)))) top = x; });
    return { start: start, best: top, kept: l, all: r.list, count: r.list.length, nodes: r.nodes, cut: r.cut, base: base };
  };
  /* As much of a plan as can still be done from position s: where it ends, or nothing. */
  function follow(s, plan) {
    var t = M.clone(s), last = null; for (var i = 0; i < plan.length; i++) {
      var a = plan[i], js = JSON.stringify(a), at, L = M.legal(t); if (a.t === 'atk') { at = L.filter(function (x) { return x.t === 'atk'; })[0]; if (!at || !M.canPayAttack(t, a.as) || !a.as.every(function (x) { return at.can.indexOf(x[0]) >= 0 && !t.opp[x[1]].out; })) continue; } else if (!L.some(function (x) { return JSON.stringify(x) === js; })) continue;
      var r = shows(t, a); last = { s: t, a: a, win: r.win }; if (r.end) return last; t = r.t;
    } return last;
  }
  /* The rest of the turn after action a, if it showed something new while you still had plays: how much better does the coach finish it than the quick player?
     Without this you'd be charged for the quick player's mistakes. next: the look at what really came up, if there is one. plan: the best play from before, which may still be possible. ms: about how long it may take. */
  B.rest = function (s, a, o, deep) {
    o = o || {}; var till = o.ms ? Date.now() + o.ms : 0, by = {}, l = [], open = 0, N = 24, i, sum = 0, w = 0, v = 0; if (a.t === 'end' || a.t === 'next' || s.ph === 'ot' || s.ph === 'xt') return { gain: 0, se: 0 };
    for (i = 0; i < N; i++) { var t = M.clone(s); M.reshuffleUnseen(t, 3000017 + i * 7919); M.apply(t, a); if (t.over || t.turn !== s.turn || t.ph === 'ot' || t.ph === 'xt') continue; open++; var kk = key(t); if (!by[kk]) l.push(by[kk] = { t: t, n: 0, key: kk }); by[kk].n++; }
    if (!open) return { gain: 0, se: 0 }; var nk = o.next && key(o.next.start); if (nk && !by[nk]) { l.push({ t: o.next.start, n: 1, key: nk }); open++; N++; } l.sort(function (x, y) { return (y.key === nk) - (x.key === nk) || y.n - x.n; }); var most = Math.min(l.length, deep ? 2 : till ? 4 : 5);
    for (i = 0; i < most; i++) {
      if (till && i && Date.now() > till) break; var g = l[i], left = till ? Math.max(150, (till - Date.now()) / (most - i)) : 0, still = o.plan ? follow(g.t, o.plan) : null, b = still && still.win ? still : (g.key === nk ? o.next : B.analyze(g.t, 0.3, left * 0.6)).best, d = 0, d2 = 0, n = !i && !deep ? 200 : 60, j;
      for (j = 0; j < n; j++) { var x = B.trial(g.t, null, 5000011 + j * 7919) - B.trial(b.s, b.a, 5000011 + j * 7919); d += x; d2 += x * x; if (till && j > 18 && Date.now() > till) { n = j + 1; break; } }
      d /= n; var more_ = b !== still && (deep || 0) < 3 ? B.rest(b.s, b.a, { ms: left * 0.3 }, (deep || 0) + 1) : { gain: 0, se: 0 }; if (still && b !== still) { var z = 0; for (j = 0; j < n; j++) z += B.trial(g.t, null, 5000011 + j * 7919) - B.trial(still.s, still.a, 5000011 + j * 7919); if (z / n > d + more_.gain) { d = z / n; more_ = { gain: 0, se: 0 }; } } sum += g.n * Math.max(0, d + more_.gain); v += g.n * g.n * (Math.max(0, d2 / n - d * d) / n + more_.se * more_.se); w += g.n;
    }
    return { gain: open / N * sum / w, se: open / N * Math.sqrt(v) / w };
  };
  /* How much slower is what the player did? s is the position just before their last action a. o: see B.rest. */
  B.judge = function (an, s, a, o) {
    var lk = leafKey(s, a), you = null; an.all.forEach(function (x) { if (x.key === lk) you = x; });
    if (!you) you = { s: s, a: a, key: lk, sum: 0, n: 0 };
    var b = an.best, n = Math.max(b.n, you.n, 60); more(b, n, an.base); more(you, n, an.base);
    var d = 0, d2 = 0; for (var i = 0; i < n; i++) { var x = you.vals[i] - b.vals[i]; d += x; d2 += x * x; }
    var m = d / n, se = Math.sqrt(Math.max(0, d2 / n - m * m) / n);
    var yours = mean(you); if (you !== b && m >= Math.max(0.03, 2 * se)) { var r = B.rest(s, a, Object.assign({ plan: path(b).acts }, o)); m -= r.gain; yours -= r.gain; se = Math.sqrt(se * se + r.se * r.se); } // only when there's something to charge for
    if (an.start.fi) m = Math.min(m, Math.max(0, 10 - mean(b))); // nobody can lose more games than they'd have won
    return { loss: Math.max(0, m), raw: m, se: se, same: you === b, you: yours, best: mean(b), n: n };
  };
  B.more = more; B.path = path; B.key = key; B.leafKey = leafKey; B.lines = lines; B.shows = shows;

  // ---- opening hands
  B.hand = function (s, n) { var t = 0, v = []; n = n || 400; for (var i = 0; i < n; i++) { var x = B.trial(s, { t: 'keep' }, 77003 + i * 7919, 5); v.push(x); t += x; } var m = t / n, d = 0; v.forEach(function (x) { d += (x - m) * (x - m); }); return { mean: m, se: Math.sqrt(d / n / n) }; };
})(MTG);
