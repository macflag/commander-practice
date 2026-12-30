// Tries small changes to the quick player's numbers and keeps the ones that win sooner. Same deals every time.
// node tools/tune.js <seconds> <seed> <trouble 0|1>
const M = require('../engine.js'); require('../fynn.js'); require('../fynn-play.js');
const [secs, seed, tr] = [+process.argv[2] || 45, +process.argv[3] || 1, +process.argv[4] || 0], P = M.FYNN_P, A = M.PLAY.fynn;
let r = seed * 7919; const rnd = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; };
function score(n, off) { let t = 0; for (let g = 0; g < n; g++) { const s = M.newGame('fynn', (g + off) * 104729 + 3, { trouble: tr }); M.apply(s, { t: 'keep' }); while (!s.over && s.turn < 18) M.apply(s, A.step(s)); const w = s.over > 0 ? s.over : 18; t += 0.6 * w + 0.4 * s.opp.reduce((x, o) => x + (o.out || 18), 0) / 3; } return t / n; }
const N = 2500, off = seed * 50000, keys = Object.keys(P), end = Date.now() + secs * 1000; let best = score(N, off); const start = best;
while (Date.now() < end) { const old = Object.assign({}, P); const many = rnd() < 0.4 ? 2 : 1; for (let i = 0; i < many; i++) { const k = keys[Math.floor(rnd() * keys.length)]; P[k] = +(P[k] * Math.exp((rnd() - 0.5) * 1.2)).toFixed(3); } const v = score(N, off); if (v < best - 0.002) best = v; else Object.assign(P, old); }
const after = score(8000, 900000); const tuned = JSON.stringify(P); console.log(JSON.stringify({ seed, tr, start, best, fresh: after, P: JSON.parse(tuned) }));
