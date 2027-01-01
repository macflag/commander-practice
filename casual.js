// A casual table: spread the attacks, and nobody goes out early. Only used when a game has s.nice.
// Knocking someone out is fine when nobody else is left, when you can finish everyone else next turn, or when that player is about to beat you.
'use strict';
if (typeof require !== 'undefined' && typeof MTG === 'undefined') require('./play-core.js');
(function (M) {
  var N = M.NICE = {}; function C(p) { return M.CARDS[p.k]; }
  function poison(s) { return M.DECKS[s.deck].goal === 'poison'; }
  /* What is still missing before this player is out, and how far along they are (0 to 1). */
  N.need = function (s, o) { return o.out ? 0 : poison(s) ? Math.max(0, 10 - o.p) : Math.max(0, o.l); };
  N.along = function (s, o) { return poison(s) ? o.p / 10 : 1 - Math.max(0, Math.min(40, o.l)) / 40; };
  /* Could this player kill you on their next turn, even if each of your untapped creatures stops one attacker? */
  N.threat = function (s, j) {
    var mine = s.bf.filter(function (p) { return M.isCreature(p) && !p.tp; }).length, l = M.foeCreatures(s, j).map(function (p) { return Math.max(0, M.power(s, p)); }).sort(function (a, b) { return b - a; });
    return l.slice(mine).reduce(function (n, x) { return n + x; }, 0) >= s.life;
  };
  /* Could you finish everybody who is left on your next turn, with the creatures you have and the blocks they'd choose? needs: what each player still needs. */
  N.canFinish = function (s, needs) {
    var live = [0, 1, 2].filter(function (j) { return needs[j] > 0; }), t, P = M.PLAY[s.deck], g, all = 0; if (!live.length) return true; s.bf.forEach(function (p) { if (M.isCreature(p)) all += Math.max(0, P.hitFor(s, p)); }); if (all < live.reduce(function (n, j) { return n + needs[j]; }, 0)) return false; t = M.clone(s); // not enough even if nobody blocks t.ph = 'm1'; t.went = 0; t.pend = []; t.bf.forEach(function (p) { p.tp = 0; p.sk = 0; }); t.opp.forEach(function (o) { o.bf.forEach(function (q) { q.tp = 0; }); });
    g = t.bf.filter(function (p) { return M.isCreature(p) && M.canAttack(t, p) && P.hitFor(t, p) > 0; }).map(function (p) { var h = P.hitFor(t, p); return live.map(function (j) { var b = s.fi ? M.F.blocks(t, j, [p])[p.i] : null, q = b && M.ref(t, 'x' + b[0]); return !b ? h : !(M.F.atkKw(t, p) & 4) ? 0 : poison(s) ? h : Math.max(0, h - (q ? M.tough(t, q) : 0)); }); });
    function fill(order) { var rest = g.slice(); return order.every(function (i) { var need = needs[live[i]]; rest.sort(function (a, b) { var x = order.filter(function (k) { return k !== i; })[0]; return (b[i] - (x === undefined ? 0 : b[x] * 0.5)) - (a[i] - (x === undefined ? 0 : a[x] * 0.5)); }); while (need > 0 && rest.length) { var h = rest.shift(); need -= h[i]; } return need <= 0; }); }
    var ix = live.map(function (x, i) { return i; }); return fill(ix) || fill(ix.slice().reverse());
  };
  /* What gets through to each player if you attack like this and they block the way they would: [damage, poison]. */
  N.lands = function (s, as) {
    var F = M.F, K = M.KW, dbl = s.bf.some(function (p) { return C(p).dbl; }) ? 2 : 1, ven = s.bf.some(function (p) { return C(p).venom; }); return [0, 1, 2].map(function (j) {
      var at = as.filter(function (a) { return a[1] === j; }).map(function (a) { return M.byId(s, a[0]); }).filter(Boolean), b, d = 0, po = 0; if (!at.length) return [0, 0]; b = F.blocks(s, j, at);
      at.forEach(function (a) { var l = b[a.i], n = Math.max(0, M.power(s, a)) * (F.atkKw(s, a) & K.DS ? 2 : 1), q; if (l) { if (!(F.atkKw(s, a) & 4)) return; q = M.ref(s, 'x' + l[0]); n -= (F.atkKw(s, a) & 1) ? 1 : q ? M.tough(s, q) : 0; if (n <= 0) return; } if (n <= 0) return; if (F.atkKw(s, a) & K.INF) po += n; else d += n; po += C(a).tox || 0; if ((F.atkKw(s, a) & 1) && ven) po += 2; }); return [d, po * dbl];
    });
  };
  /* start: before your turn or this part of it. end: after it. Did it put someone out too early? */
  N.rude = function (start, end) {
    var gone = [0, 1, 2].filter(function (j) { return !start.opp[j].out && end.opp[j].out; }); if (!gone.length || end.over || !end.opp.some(function (o) { return !o.out; })) return false;
    if (gone.every(function (j) { return N.threat(start, j); })) return false; return !N.canFinish(end, end.opp.map(function (o) { return N.need(end, o); }));
  };
  /* How uneven the table is: the gap between whoever is closest to being out and whoever is furthest from it, 0 to 1. */
  N.lean = function (s) { var l = s.opp.filter(function (o) { return !o.out; }).map(function (o) { return Math.max(0, Math.min(1, N.along(s, o))); }); return l.length < 2 ? 0 : Math.max.apply(null, l) - Math.min.apply(null, l); };
  N.EVEN = 0.5; // how much an even table is worth when the coach picks between plays: a gap of six poison is three games in a hundred. It never changes a score.
  /* The same question before an attack: lands[j] is [damage, poison] that gets through. */
  N.early = function (s, lands) {
    var out = [], needs = s.opp.map(function (o, j) { if (o.out) return 0; var l = lands[j] || [0, 0]; if (o.p + l[1] >= 10 || o.l <= l[0]) { out.push(j); return 0; } return poison(s) ? 10 - o.p - l[1] : o.l - l[0]; });
    if (!out.length || !needs.some(Boolean) || out.every(function (j) { return N.threat(s, j); })) return []; return N.canFinish(s, needs) ? [] : out;
  };
  /* Everyone at whoever has been hit least so far, as long as that attack is worth making. */
  N.even = function (s, ids) {
    var X = M.CORE, P = M.PLAY[s.deck], psn = poison(s), got = [0, 0, 0], out = []; ids.map(function (id) { return [id, P.hitFor(s, M.byId(s, id))]; }).sort(function (a, b) { return b[1] - a[1]; }).forEach(function (x) {
      var l = [0, 1, 2].filter(function (j) { return !s.opp[j].out; }).map(function (j) { return [j, N.along(s, s.opp[j]) + got[j], X.attackValue(s, [[x[0], j]])]; }).filter(function (z) { return z[2] > 0.25; }).sort(function (a, b) { return a[1] - b[1] || b[2] - a[2]; })[0]; if (l) { out.push([x[0], l[0]]); got[l[0]] += x[1] / (psn ? 10 : 40); }
    }); return out;
  };
  /* An attack that would put someone out too early, with just enough creatures sent at someone else instead, or kept home. */
  N.soften = function (s, as) {
    var X = M.CORE, must = M.mustAttack(s).map(function (p) { return p.i; }), P = M.PLAY[s.deck]; as = as.slice(); for (var n = 0; n < 12; n++) {
      var bad = N.early(s, N.lands(s, as)); if (!bad.length) return as; var j = bad[0], l = as.filter(function (a) { return a[1] === j; }).sort(function (a, b) { return P.hitFor(s, M.byId(s, a[0])) - P.hitFor(s, M.byId(s, b[0])); }), a = l[0]; if (!a) return as;
      var to = [0, 1, 2].filter(function (i) { return i !== j && bad.indexOf(i) < 0 && !s.opp[i].out; }).map(function (i) { return [i, X.attackValue(s, [[a[0], i]]), N.along(s, s.opp[i])]; }).sort(function (x, y) { return x[2] - y[2]; }), go = to.filter(function (x) { return x[1] > 0.25; })[0], k = as.indexOf(a);
      if (go) as[k] = [a[0], go[0]]; else if (must.indexOf(a[0]) < 0) as.splice(k, 1); else if (to.length) as[k] = [a[0], to[0][0]]; else return as;
    } return as;
  };
  /* Proliferate lets you choose players: leave out the ones it would put out too early. v: counters each gets. */
  N.spare = function (s, v) { if (!s.fi) return []; return N.early(s, s.opp.map(function (o) { return o.p > 0 ? [0, v] : [0, 0]; })); };
})(typeof globalThis !== 'undefined' ? globalThis.MTG : self.MTG);
