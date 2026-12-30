// Does following the coach win sooner? Same deals, once with the quick player and once always taking the coach's best line.
// node tools/coach-check.js <from> <to> <trouble 0|1>
const { M } = require('../tests/setup.js'), P = M.PLAY.fynn, B = M.BRAIN, [from, to, tr] = process.argv.slice(2).map(Number); const d = [], q = [], c = [];
const cost = s => s.over > 0 ? .6 * s.over + .4 * s.opp.reduce((a, o) => a + o.out, 0) / 3 : 20;
for (let g = from; g < to; g++) {
  const a = M.newGame('fynn', g * 7001 + 19, { trouble: tr }); M.apply(a, { t: 'keep' }); const b = M.clone(a); while (!a.over && a.turn < 20) M.apply(a, P.step(a));
  while (!b.over && b.turn < 20) { const an = B.analyze(b, .4), p = B.path(an.best); for (const x of p.acts) { const w = b.saw; M.apply(b, x); if (b.saw !== w || b.over) break; } }
  q.push(cost(a)); c.push(cost(b)); d.push(cost(a) - cost(b));
}
console.log(JSON.stringify({ n: d.length, quick: q.reduce((x, y) => x + y, 0), coach: c.reduce((x, y) => x + y, 0), d2: d.reduce((x, y) => x + y * y, 0) }));
