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
  /* items: [{c cost, v value}]. The set worth most for m mana. */
  X.best = function (items, m) {
    var W = Math.max(0, Math.min(m, 30)), t = [], j, w, o = []; for (w = 0; w <= W; w++) t.push({ v: 0, l: null });
    for (j = 0; j < items.length; j++) for (w = W; w >= items[j].c; w--) { var nv = t[w - items[j].c].v + items[j].v; if (nv > t[w].v + 1e-9) t[w] = { v: nv, l: { j: j, n: t[w - items[j].c].l } }; }
    for (var n = t[W].l; n; n = n.n) o.push(items[n.j]); return { v: t[W].v, l: o };
  };
})(MTG);
