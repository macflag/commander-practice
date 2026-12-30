// Builds hands.js: what taking a new hand is worth at each point, and how hands compare. node tools/hands-table.js <folder with results>
const fs = require('fs'), path = require('path'), dir = process.argv[2], out = {};
const load = (d, t, m) => fs.readdirSync(dir).filter(f => f.startsWith(`${d}_${t}_${m}_`)).flatMap(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
const decks = [...new Set(fs.readdirSync(dir).map(f => f.split('_')[0]))]; require('../engine.js'); try { require('../hands.js'); Object.assign(out, globalThis.MTG.HANDS); } catch { } // other decks keep theirs
for (const d of decks) { out[d] = out[d] || []; for (const t of [0, 1, 2]) { if (!load(d, t, 1).length) { out[d][t] = out[d][t] || null; continue; }
  const v = [1, 2, 3, 4].map(m => load(d, t, m)); let e = v[3].reduce((a, b) => a + b, 0) / v[3].length; const next = [0, 0, 0, +e.toFixed(3)];
  for (let m = 2; m >= 0; m--) { e = v[m].reduce((a, b) => a + Math.min(b, e), 0) / v[m].length; next[m] = +e.toFixed(3); }
  const s = v[0].slice().sort((a, b) => a - b), q = []; for (let i = 0; i <= 20; i++) q.push(+s[Math.min(s.length - 1, Math.floor(i / 20 * s.length))].toFixed(2));
  out[d][t] = ({ next, q, n: v.map(x => x.length) }); } }
fs.writeFileSync(path.join(__dirname, '..', 'hands.js'), '// Made by tools/hands-table.js. next[m] = what a new hand is worth after m mulligans; q = how hands of seven spread, best to worst.\n\'use strict\';\n(typeof globalThis !== \'undefined\' ? globalThis : self).MTG.HANDS = ' + JSON.stringify(out, null, 1) + ';\n');
console.log(JSON.stringify(out));
