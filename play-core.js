// Parts every stand-in player shares: splitting an attack, and choosing the set of plays worth most for the mana.
'use strict';
if (typeof require !== 'undefined' && typeof MTG === 'undefined') require('./engine.js');
(function (M) {
  var X = M.CORE = {};
  /* at: [{id, q what this attacker adds, n power}], best first. al: opponents [{i, left what is still needed}], closest to out first.
     Returns the sensible splits; with rate, only the one that leaves the fewest turns. grow: what each turn adds to the rate. */
  X.splits = function (at, al, rate) {
    if (!al.length) return []; at = at.slice().sort(function (a, b) { return b.q - a.q; });
    function focus(list, order) { var j = 0, got = 0, as = []; list.forEach(function (c) { while (j < order.length - 1 && got >= order[j].left) { j++; got = 0; } as.push([c.id, order[j].i]); got += c.q; }); return as; }
    function tight(list, order) {
      var rest = list.slice(), as = []; order.forEach(function (o, j) {
        if (j === order.length - 1) { rest.forEach(function (c) { as.push([c.id, o.i]); }); rest = []; return; } var pick = [], sum = 0, a;
        for (a = 0; a < rest.length && sum < o.left; a++) { pick.push(rest[a]); sum += rest[a].q; } if (sum < o.left) return;
        for (a = 0; a < pick.length; a++) if (sum - pick[a].q >= o.left) { sum -= pick[a].q; pick.splice(a, 1); a--; }
        var l = pick[pick.length - 1]; for (a = rest.length - 1; a >= 0; a--) if (pick.indexOf(rest[a]) < 0 && sum - l.q + rest[a].q >= o.left) { pick[pick.length - 1] = rest[a]; break; }
        pick.forEach(function (c) { as.push([c.id, o.i]); rest.splice(rest.indexOf(c), 1); });
      }); rest.forEach(function (c) { as.push([c.id, order[0].i]); }); return as;
    }
    var out = [focus(at, al), tight(at, al)]; if (rate) { out.push(at.map(function (c, i) { return [c.id, al[i % al.length].i]; })); }
    else { for (var r = 1; r < al.length; r++) out.push(focus(at, al.slice(r).concat(al.slice(0, r)))); out.push(at.map(function (c, i) { return [c.id, al[i % al.length].i]; })); }
    if (rate) { var best = null, bc = 1e9, q = {}; at.forEach(function (c) { q[c.id] = c.q; }); out.forEach(function (as) { var g = {}; as.forEach(function (a) { g[a[1]] = (g[a[1]] || 0) + q[a[0]]; }); var left = al.map(function (o) { return o.left - (g[o.i] || 0); }).filter(function (n) { return n > 0; }).sort(function (a, b) { return a - b; }), t = 0, sum = 0; left.forEach(function (n) { t += Math.max(0.35, n / rate); sum += t; }); var c = 0.6 * t + 0.4 * sum / 3; if (c < bc - 1e-9) { bc = c; best = as; } }); return best; }
    var seen = {}; return out.filter(function (as) { var k = as.slice().sort(function (a, b) { return a[0] - b[0]; }).join('|'); if (seen[k]) return false; seen[k] = 1; return true; });
  };
  // ---- when the opponents fight back
  var KW = M.KW, KILL = null; function C(p) { return M.CARDS[p.k]; }
  /* How good is this attack, once they have blocked? In the same units as M.worthOf. */
  X.attackValue = function (s, as) {
    var F = M.F, N = s.nice && M.NICE, soon = null, v = 0, tox = M.DECKS[s.deck].goal === 'poison', eng = 0, j, i; s.bf.forEach(function (p) { if (C(p).onHit && !C(p).late && !C(p).venom) eng++; });
    for (j = 0; j < 3; j++) {
      var at = as.filter(function (a) { return a[1] === j; }).map(function (a) { return M.byId(s, a[0]); }).filter(Boolean); if (!at.length) continue; var o = s.opp[j], b = F.blocks(s, j, at), d = 0, po = 0, hits = 0;
      at.forEach(function (a) { var l = b[a.i], w = M.worthOf(s, a), n = Math.max(0, M.power(s, a)) * (F.atkKw(s, a) & KW.DS ? 2 : 1); if (l) { var q = M.ref(s, 'x' + l[0]), u = F.duel(s, a, q); if (u[0]) v -= w * 0.62; if (u[1]) v += M.worthOf(s, q) * 0.5; if (!(F.atkKw(s, a) & 4)) return; n -= M.tough(s, q); if (n <= 0) return; } if (F.atkKw(s, a) & KW.INF) po += n; else d += n; po += C(a).tox || 0; if ((F.atkKw(s, a) & 1) && s.bf.some(function (p) { return C(p).venom; })) po += 2; hits++; if (C(a).onHit) v += 1.5; });
      v += hits * eng * 1.2; if (o.p + po >= 10 || o.l <= d) { if (N && !soon) soon = N.early(s, N.lands(s, as)); v += N && soon.indexOf(j) >= 0 ? -8 : 14; } else if (N) v += po * (1.75 - o.p * 0.05) + d * (tox ? 0.08 : 0.24) * (1.3 - 0.3 * N.along(s, o)); else v += po * (o.p + po > 5 ? 1.9 : 1.5) + d * (tox ? 0.08 : 0.24) * (o.l < 20 ? 1.3 : 1);
    }
    // creatures that attack can't block until your next turn
    var inc = 0; s.opp.forEach(function (o) { if (o.out) return; var n = 0; o.bf.forEach(function (p) { if (M.isCreature(p)) n += Math.max(0, M.power(s, p)); }); inc += n; }); var pr = Math.min(1.6, inc * 0.4 / Math.max(1, s.life)); as.forEach(function (a) { var p = M.byId(s, a[0]); if (p && !(M.kws(s, p) & 16)) v -= pr * (1 + M.tough(s, p) * 0.25); }); i = M.atkCost(s, as); return v - i * 0.4;
  };
  function affordable(s, as) { var n = M.atkCost(s, as); return !n || M.canPay(s, M.cost('{' + n + '}')); }
  /* Everyone where they get through best, and only those who gain from it. */
  X.spread = function (s, ids) {
    var F = M.F, must = M.mustAttack(s).map(function (p) { return p.i; }), out = []; ids.forEach(function (id) {
      var a = M.byId(s, id), w = M.worthOf(s, a), b = null, bv = must.indexOf(id) >= 0 ? -99 : 0.25; s.opp.forEach(function (o, j) { if (o.out) return; var v = X.attackValue(s, [[id, j]]) + ((10 - Math.min(10, o.l / 4)) * 0.02 + o.p * 0.06) * (s.nice ? -1 : 1), bl = o.bf.filter(function (q) { return F.canBlock(s, q, a); }).length; void bl; void w; if (v > bv) { bv = v; b = j; } }); if (b !== null) out.push([id, b]);
    }); return out;
  };
  /* The same attack with fewer going at players who ask for mana, until you can pay. The rest go at somebody else. */
  X.cheaper = function (s, as) {
    as = as.slice(); while (!affordable(s, as)) {
      var w = -1, wv = 1e9; as.forEach(function (a, i) { if (!M.F.tax(s, a[1])) return; var v = X.attackValue(s, [a]); if (v < wv) { wv = v; w = i; } }); if (w < 0) return as; var id = as[w][0], b = null, bv = -1e9;
      s.opp.forEach(function (o, j) { if (o.out || M.F.tax(s, j)) return; var v = X.attackValue(s, as.map(function (a, i) { return i === w ? [id, j] : a; })); if (v > bv) { bv = v; b = j; } }); if (b === null || bv < X.attackValue(s, as.filter(function (a, i) { return i !== w; }))) as.splice(w, 1); else as[w] = [id, b];
    } return as;
  };
  X.pickAttack = function (s, ids, split) {
    var must = M.mustAttack(s).map(function (p) { return p.i; }), l = [], b = null, bv = must.length ? -1e9 : 0.3, a = X.spread(s, ids); if (a.length) l.push(a); l.push(split(s, ids, true)); if (a.length && a.length < ids.length) l.push(split(s, a.map(function (x) { return x[0]; }), true)); l.slice().forEach(function (as) { if (as && as.length && !affordable(s, as)) l.push(X.cheaper(s, as)); });
    if (s.nice && M.NICE) { l.push(M.NICE.even(s, ids)); l = l.filter(Boolean).map(function (as) { return M.NICE.soften(s, as); }); }
    l.forEach(function (as) { if (!as || !as.length || !affordable(s, as) || must.some(function (i) { return !as.some(function (x) { return x[0] === i; }); })) return; var v = X.attackValue(s, as); if (v > bv) { bv = v; b = as; } }); if (!b && must.length) b = [0, 1, 2].filter(function (j) { return !s.opp[j].out; }).map(function (j) { return must.map(function (i) { return [i, j]; }); }).filter(function (as) { return affordable(s, as); })[0] || null; return b;
  };
  /* The attacks worth comparing for the coach. */
  X.attacks = function (s, ids, split) {
    var l = [], seen = {}, a = X.spread(s, ids), must = M.mustAttack(s).map(function (p) { return p.i; }); function add(as) { if (as && as.length && s.nice && M.NICE) as = M.NICE.soften(s, as); if (!as || !as.length || !affordable(s, as) || must.some(function (i) { return !as.some(function (x) { return x[0] === i; }); })) return; var q = as.slice().sort(function (x, y) { return x[0] - y[0]; }).join('|'); if (seen[q]) return; seen[q] = 1; l.push([X.attackValue(s, as), as]); }
    if (s.nice && M.NICE) add(M.NICE.even(s, ids)); add(a); if (a.length && !affordable(s, a)) add(X.cheaper(s, a)); split(s, ids).forEach(add); if (a.length && a.length < ids.length) split(s, a.map(function (x) { return x[0]; })).forEach(add); if (a.length > 1) a.forEach(function (x) { add(a.filter(function (y) { return y !== x; })); }); a.forEach(function (x) { add([x]); }); ids.forEach(function (id) { if (!a.some(function (x) { return x[0] === id; })) s.opp.forEach(function (o, j) { if (!o.out) add(a.concat([[id, j]])); }); });
    l.sort(function (x, y) { return y[0] - x[0]; }); return l.slice(0, 14).map(function (x) { return x[1]; });
  };
  function removal() { if (!KILL) { KILL = {}; ['Beast Within', 'Swords to Plowshares', 'Path to Exile', 'Pongify', 'Rapid Hybridization', 'Boseiju, Who Endures', 'Cyclonic Rift'].forEach(function (n) { KILL[M.K[n]] = 1; }); } return KILL; }
  /* Remove something that matters, if there's mana for it. */
  X.remove = function (s, least) { var R = removal(), b = null, bv = least; M.uniq(s.hand).forEach(function (c) { if (!R[c] || M.CARDS[c].hab) return; if (!M.canPay(s, M.castCost(s, c, 'h'), 0, 0, M.CARDS[c])) return; M.ways(s, c, 'h').forEach(function (o) { if (o.alt || typeof o.tg !== 'string') return; var p = M.ref(s, o.tg), v = M.worthOf(s, p) - M.CARDS[c].c.tot * 0.3; if (v > bv) { bv = v; b = Object.assign({ t: 'cast', k: c, f: 'h' }, o); } }); }); return b; };
  /* Someone attacks you. */
  X.block = function (s) {
    var P = M.PEND.block, at = P.at(s), b = M.F.blocks(s, -1, at), n = 0, bl = [], i; at.forEach(function (a) { if (!b[a.i]) n += Math.max(0, M.power(s, a)); }); if (!s.fog && (n >= s.life * 0.4 || n >= 14)) { var L = P.tricks(s).filter(function (x) { return x.act.t === 'cast' && M.CARDS[x.act.k].fogs; }); if (L.length) return Object.assign({ t: 'ch' }, L[0]); }
    for (i in b) b[i].forEach(function (z) { bl.push([z, +i]); }); return { t: 'ch', bl: bl };
  };
  /* Is a move worth looking at when they fight back? undefined: ask the deck. */
  X.worthFight = function (s, a) {
    var e = s.pend[0], x = a.act || a, d, l; if (e && e.k === 'block') { if (!a.act) return true; d = M.CARDS[x.k]; if (x.t !== 'cast') return false; if (d.fogs) return !s.fog; if (d.ty & 2) return true; return !!removal()[x.k] && typeof x.tg === 'string' && s.inc.a.indexOf(+x.tg.slice(1)) >= 0; }
    if (e || a.t === 'ch') return undefined; var R = removal();
    if (s.ph === 'cb') { if (a.t === 'dmg') return true; if (a.t === 'hab') return !!M.CARDS[a.k].hab.rush; if (a.t !== 'cast') return false; d = M.CARDS[a.k]; if (d.fogs) return false; if (R[a.k]) return typeof a.tg === 'string' && Object.keys(s.blk || {}).some(function (i) { return s.blk[i].indexOf(+a.tg.slice(1)) >= 0; }); return !!d.saves && typeof a.tg === 'number' && !!(s.blk || {})[a.tg]; }
    if (a.t === 'cast' && R[a.k]) { if (a.alt) return M.foes(s).length > 7; if (typeof a.tg !== 'string') return false; l = M.refs(s, M.isCreature); return l.indexOf(a.tg) >= 0 && l.indexOf(a.tg) < 3; }
    if (a.t === 'cast' && M.CARDS[a.k].fogs) return false;
    if (a.t === 'ab') { d = C(M.byId(s, a.p)); if (d.n === 'Rogue\'s Passage' || d.n === 'Access Tunnel') { if (s.ph !== 'm1' || s.went) return false; l = s.bf.filter(function (p) { return M.canAttack(s, p) && !(M.kws(s, p) & KW.UNB); }).sort(function (p, q) { return M.worthOf(s, q) - M.worthOf(s, p); }).slice(0, 2).map(function (p) { return p.i; }); return l.indexOf(a.tg) >= 0; } }
    if (a.t === 'hab' && a.k === M.K['Boseiju, Who Endures']) { l = M.refs(s, M.isAE); return l[0] === a.tg && M.worthOf(s, M.ref(s, a.tg)) > 4; } return undefined;
  };
  /* items: [{c cost, v value}]. The set worth most for m mana. */
  X.best = function (items, m) {
    var W = Math.max(0, Math.min(m, 30)), t = [], j, w, o = []; for (w = 0; w <= W; w++) t.push({ v: 0, l: null });
    for (j = 0; j < items.length; j++) for (w = W; w >= items[j].c; w--) { var nv = t[w - items[j].c].v + items[j].v; if (nv > t[w].v + 1e-9) t[w] = { v: nv, l: { j: j, n: t[w - items[j].c].l } }; }
    for (var n = t[W].l; n; n = n.n) o.push(items[n.j]); return { v: t[W].v, l: o };
  };
})(MTG);
