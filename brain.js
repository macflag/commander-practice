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
  /* 60% is the turn the last opponent goes out, 40% the average turn they go out. Life lost counts a little. */
  B.cost = function (s) {
    if (s.fi) return s.over < 0 ? 10.4 - Math.min(0.4, s.turn * 0.02) : 10 * (1 - M.F.odds(s)); // when they fight back: 1 is ten games in a hundred. If all is lost, later is better
    var P = M.PLAY[s.deck], need = P.need || function (z, o) { return 10 - o.p; }, last = 0, sum = 0, n = s.opp.length, t = M.when(s), left = s.opp.filter(function (o) { return !o.out; }).map(function (o) { return need(s, o); }).sort(function (a, c) { return a - c; });
    s.opp.forEach(function (o) { if (o.out) { sum += o.out; if (o.out > last) last = o.out; } });
    if (left.length && P.est) { last = sum = 0; left.forEach(function () { last = t + P.est(s); }); sum = last * n; }
    else if (left.length) { var r = P.rate(s) + (P.base || 2), at = t + 0.5; left.forEach(function (x) { at += Math.min(8, Math.max(0.3, x / r)); sum += at; last = Math.max(last, at); }); }
    var lost = Math.max(0, 40 - s.life), v = 0.6 * last + 0.4 * sum / n + lost * 0.01 + Math.max(0, 20 - s.life) * 0.04 + (s.xc || 0);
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

  // ---- telling positions apart
  function key(s) {
    var late = s.ph !== 'm1' && s.ph !== 'cb' && s.ph !== 'da' && s.ph !== 'bc', raw = s.pend.length || s.atk;
    var bf = s.bf.map(function (p) { return p.k + (p.k !== p.o ? 'o' + p.o : '') + (p.sz ? 'z' + p.sz : '') + (p.st ? 't' + p.st : '') + (p.n ? 'n' + p.n : '') + (p.im && p.im.length ? 'i' + p.im.join('_') : '') + '.' + p.tp + (p.sk ? 's' : '') + (p.c || '') + (p.m ? 'm' + p.m : '') + (p.at ? 'a' + (M.byId(s, p.at) || {}).k : '') + (late ? '' : '.' + p.pw + '.' + p.kw + '.' + p.an) + (raw ? '#' + p.i : ''); }).sort().join(',');
    return s.ph + s.went + s.ld + s.cz + s.tax + s.rev + '.' + s.used.map(function (i) { var p = M.byId(s, i); return p ? p.k + 'o' + p.o : 'x'; }).sort().join('_') + '.' + (s.gone.length ? 'g' + s.gone.map(function (p) { return p.k; }).sort().join('_') : '') + (s.oi || '') + (s.fog || '') + (s.blk ? JSON.stringify(s.blk) : '') + (s.inc ? 'i' + s.inc.i + s.inc.a.join('_') : '') + '.' + s.xt + '.' + s.tide + '.' + s.sc + (s.dr.length ? 'd' : '') + '|' + (s.imp.length ? s.imp.slice().sort().join(',') : '') + (s.fore.length ? 'f' + s.fore.join(';') : '') + '|' + s.life + '|' + s.hand.slice().sort().join(',') + '|' + bf + '|' + s.opp.map(function (o) { return o.out ? 'x' : o.p + '/' + o.l + '/' + o.bf.map(function (p) { return p.k + '.' + p.tp + (p.c || '') + (p.m ? 'm' + p.m : '') + (p.at ? 'a' : ''); }).sort().join(';') + (o.hand.length || ''); }).join(',') + '|' + s.pool.join('') + '|' + s.grave.slice().sort().join(',') + '|' + s.lib.slice(s.lib.length - s.kt).join(',') + '|' + (raw ? JSON.stringify([s.pend, s.atk]) : '');
  }
  function actKey(a) { return a.t === 'atk' ? 'atk' + JSON.stringify(a.as.slice().sort(function (x, y) { return x[0] - y[0]; })) : JSON.stringify(a); }
  function leafKey(s, a) { return key(s) + '>' + actKey(a); }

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
    function leaf(node, a, win) { var lk = leafKey(node.s, a); if (!leaves[lk]) { leaves[lk] = { node: node, s: node.s, a: a, key: lk, win: win ? 1 : 0, sum: 0, n: 0 }; list.push(leaves[lk]); } return leaves[lk]; }
    var cap = M.PLAY[start.deck].nodes || B.NODES; while (i < q.length && i < cap && !(till && !(i & 7) && Date.now() > till)) {
      var node = q[i++], s = node.s;
      moves(s).forEach(function (a) {
        var r = shows(s, a); if (r.end) { leaf(node, a, r.win); return; }
        var kk = key(r.t), late = node.late + (a.t === 'cast' && s.ph === 'm2' && !(M.DECKS[s.deck].goal !== 'poison') ? 1 : 0), old = seen[kk];
        if (old) { if (old.d === node.d + 1 && late > old.late) { old.up = node; old.a = a; old.late = late; } return; } // same result: show creatures cast after the attack
        var nn = seen[kk] = { s: r.t, up: node, a: a, d: node.d + 1, late: late }; q.push(nn);
      });
    }
    // the quick player's own line is always in the list
    var own = null, g = root; for (var n = 0; n < 300; n++) { var a = P.step(g.s), r = shows(g.s, a); if (r.end || n === 299) { own = leaf(g, a, r.win); break; } g = seen[key(r.t)] || { s: r.t, up: g, a: a, d: g.d + 1, late: 0 }; }
    return { list: list, nodes: i, cut: q.length > i, own: own };
  }
  function path(leaf) { var o = [leaf.a], n = leaf.node, st = [leaf.s]; while (n && n.a) { o.unshift(n.a); n = n.up; st.unshift(n.s); } return { acts: o, states: st }; }

  function more(leaf, upto, base) { while (leaf.n < upto) { leaf.vals = leaf.vals || []; var v = B.trial(leaf.s, leaf.a, base + leaf.n * 7919); leaf.vals.push(v); leaf.sum += v; leaf.n++; } return leaf; }
  /* Up to n trials for each line, a layer at a time, so everybody has the same number when time runs out. False: it ran out. */
  function fill(l, n, base, till) { var c = l.reduce(function (m, x) { return Math.min(m, x.n); }, 1e9), step = till ? Math.max(1, Math.ceil((n - c) / 8)) : n; while (c < n) { c = Math.min(n, c + step); for (var i = 0; i < l.length; i++) more(l[i], c, base); if (till && Date.now() > till) return false; } return true; }
  function mean(l) { return l.sum / l.n; }
  B.mean = mean;

  function byMean(a, b) { return mean(a) - mean(b); }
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
    var e = (effort || 1) * (start.fi ? { fynn: 0.5, pantlaza: 0.3, kefnet: 0.35 }[start.deck] : M.PLAY[start.deck].effort || 1), t0 = Date.now(), r = lines(start, ms ? t0 + ms * 0.45 : 0), l = r.list, base = 1000003;
    var rounds = [[5, 90], [20, 30], [70, 12], [200, 6], [500, 6]], todo = 0, left = 1e9, i, n;
    if (ms && l.length > 1) { // is there time for all of it?
      var t1 = Date.now(), k = Math.min(l.length, 16), m = l.length, was = 0; for (i = 0; i < k; i++) more(l[Math.floor(i * l.length / k)], 1, base); left = (t0 + ms - Date.now()) / Math.max(0.05, (Date.now() - t1) / k); if (m > 260) { todo += m; m = 260; }
      rounds.forEach(function (x) { n = Math.max(4, Math.round(x[0] * e)); todo += m * Math.max(0, n - was); was = Math.max(was, n); m = Math.min(m, x[1]); });
    }
    if (todo <= left) {
      if (l.length > 260) { fill(l, 1, base); l.sort(byMean); l = l.slice(0, 260); }
      for (i = 0; i < rounds.length && l.length > 1; i++) { n = Math.max(4, Math.round(rounds[i][0] * e)); var ok = fill(l, n, base, ms ? t0 + ms : 0); l.sort(byMean); if (!ok) break; l = l.slice(0, rounds[i][1]); }
    } else l = hurry(l, left, base, r.own, t0 + ms);
    if (l.length === 1) more(l[0], Math.round(60 * e), base);
    // of the ones that are as good as each other, show the one that wins now, then the simplest
    var top = l[0]; l.forEach(function (x) { if (x.n === top.n && mean(x) - mean(l[0]) < 0.015 && (x.win > top.win || (x.win === top.win && size(x) < size(top)))) top = x; });
    return { start: start, best: top, kept: l, all: r.list, count: r.list.length, nodes: r.nodes, cut: r.cut, base: base };
  };
  /* How much slower is what the player did? s is the position just before their last action a. */
  B.judge = function (an, s, a) {
    var lk = leafKey(s, a), you = null; an.all.forEach(function (x) { if (x.key === lk) you = x; });
    if (!you) you = { s: s, a: a, key: lk, sum: 0, n: 0 };
    var b = an.best, n = Math.max(b.n, you.n, 60); more(b, n, an.base); more(you, n, an.base);
    var d = 0, d2 = 0; for (var i = 0; i < n; i++) { var x = you.vals[i] - b.vals[i]; d += x; d2 += x * x; }
    var m = d / n, se = Math.sqrt(Math.max(0, d2 / n - m * m) / n);
    return { loss: Math.max(0, m), raw: m, se: se, same: you === b, you: mean(you), best: mean(b), n: n };
  };
  B.path = path; B.key = key; B.leafKey = leafKey; B.lines = lines; B.shows = shows;

  // ---- opening hands
  B.hand = function (s, n) { var t = 0, v = []; n = n || 400; for (var i = 0; i < n; i++) { var x = B.trial(s, { t: 'keep' }, 77003 + i * 7919, 5); v.push(x); t += x; } var m = t / n, d = 0; v.forEach(function (x) { d += (x - m) * (x - m); }); return { mean: m, se: Math.sqrt(d / n / n) }; };
})(MTG);
