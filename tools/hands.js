// Measures opening hands: node tools/hands.js <deck> <trouble 0|1> <mulligans taken> <hands> <seed>
// Prints the value of each hand (turns to finish the table, lower is better). tools/hands-table.js turns them into hands.js.
const { M } = require('../tests/setup.js'), [, , deck, tr, mul, n, seed] = process.argv, out = [], each = deck === 'fynn' ? 120 : 70;
for (let h = 0; h < +n; h++) { const s = M.newGame(deck, +seed * 1000003 + h * 7717 + 5, { trouble: +tr, fight: +tr === 2 }); s.mul = +mul; out.push(+M.BRAIN.hand(s, each).mean.toFixed(3)); }
console.log(JSON.stringify(out));
