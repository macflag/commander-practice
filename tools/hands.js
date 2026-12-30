// Measures opening hands: node tools/hands.js <deck> <trouble 0|1> <mulligans taken> <hands> <seed>
// Prints the value of each hand (turns to finish the table, lower is better). tools/hands-table.js turns them into hands.js.
const M = require('../engine.js'); require('../fynn.js'); require('../fynn-play.js'); require('../brain.js');
const [, , deck, tr, mul, n, seed] = process.argv; const out = [];
for (let h = 0; h < +n; h++) { const s = M.newGame(deck, +seed * 1000003 + h * 7717 + 5, { trouble: +tr }); s.mul = +mul; out.push(+M.BRAIN.hand(s, 120).mean.toFixed(3)); }
console.log(JSON.stringify(out));
