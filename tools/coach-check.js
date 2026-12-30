// Does following the coach win sooner? Same deals, once with the quick player and once always taking the coach's best line.
// node tools/coach-check.js <deck> <from> <to> <trouble 0|1>
const { M } = require('../tests/setup.js'), [deck, from, to, tr] = [process.argv[2], ...process.argv.slice(3).map(Number)], P = M.PLAY[deck], B = M.BRAIN; const d = [], q = [], c = [];
const cost = s => Math.min(22, B.cost(s));
for (let g = from; g < to; g++) {
  const a = M.newGame(deck, g * 7001 + 19, { trouble: tr }); M.apply(a, { t: 'keep' }); const b = M.clone(a); while (!a.over && a.turn < 26) M.apply(a, P.step(a));
  while (!b.over && b.turn < 26) { if (b.ph === 'xt') { M.apply(b, P.step(b)); continue; } const an = B.analyze(b, deck === 'fynn' ? .4 : 1), p = B.path(an.best); for (const x of p.acts) { const w = b.saw; M.apply(b, x); if (b.saw !== w || b.over) break; } }
  q.push(cost(a)); c.push(cost(b)); d.push(cost(a) - cost(b));
}
console.log(JSON.stringify({ n: d.length, quick: q.reduce((x, y) => x + y, 0), coach: c.reduce((x, y) => x + y, 0), d2: d.reduce((x, y) => x + y * y, 0) }));
