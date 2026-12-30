const M = require('../engine.js'); for (const f of ['common', 'fynn', 'pantlaza', 'kefnet', 'foe-cards', 'foes', 'foe-fx', 'odds', 'combo', 'play-core', 'fynn-play', 'pantlaza-play', 'kefnet-play', 'brain', 'hands', 'explain', 'results']) require('../' + f + '.js');
const C = M.CARDS, k = n => { if (M.K[n] === undefined) throw Error('no card ' + n); return M.K[n]; };
/* The opponents' plain creatures by size, and their artifacts by number. */
const setCr = (s, i, l) => { s.opp[i].bf = s.opp[i].bf.filter(p => !M.isCreature(p)); l.forEach(n => M.enterFoe(s, i, k('Plain creature'), { sz: n === 2 ? 0 : n })); }, crOf = (s, i) => M.foeCreatures(s, i).map(p => M.power(s, p)), arOf = (s, i) => s.opp[i].bf.filter(p => C[p.k].ty & 4).length, foe = (s, i, j = 0) => 'x' + M.foeCreatures(s, i)[j].i;
/* A position set up by name. bf entries: 'Moss Viper' or ['Moss Viper', {sk: 1}]. Creatures start ready to attack. */
function table(o) {
  const s = M.newGame(o.deck || 'fynn', o.seed || 7, { trouble: o.trouble }); s.lib = s.lib.concat(s.hand); s.hand = []; const take = n => { const i = s.lib.indexOf(k(n)); if (i < 0) throw Error('not in library: ' + n); s.lib.splice(i, 1); return k(n); };
  s.hand = (o.hand || []).map(take); s.grave = (o.grave || []).map(take); s.turn = o.turn || 4; s.rd = s.turn - 1; s.ph = o.ph || 'm1'; s.life = o.life || 40;
  for (const b of o.bf || []) { const [n, x] = Array.isArray(b) ? b : [b, {}]; const cmd = k(n) === M.DECKS[s.deck].cmd; if (cmd) s.cz = 0; else if (!C[k(n)].tok) take(n); s.bf.push(Object.assign({ i: s.nid++, k: k(n), o: k(n), tp: 0, sk: 0, c: 0, m: 0, at: 0, pw: 0, tg: 0, kw: 0, an: 0, dm: 0, tok: 0, sz: 0, st: 0, n: 0, im: null, my: 0, cp: 0 }, x)); }
  (o.top || []).slice().reverse().forEach(n => { take(n); s.lib.push(k(n)); }); s.kt = o.known || 0; (o.poison || []).forEach((p, i) => { s.opp[i].p = p; }); (o.cr || []).forEach((n, i) => setCr(s, i, Array(n).fill(2))); (o.left || []).forEach((n, i) => { s.opp[i].l = n; }); (o.ar || []).forEach((n, i) => { if (n) M.enterFoe(s, i, k('Plain artifact')); }); return s;
}
const id = (s, n, j = 0) => s.bf.filter(p => p.k === k(n))[j].i, has = (s, n) => s.bf.some(p => p.k === k(n)), inHand = (s, n) => s.hand.includes(k(n)), poison = s => s.opp.map(o => o.p);
const F = n => Array(n).fill('Forest'), cast = (s, n, x) => M.apply(s, Object.assign({ t: 'cast', k: k(n), f: 'h' }, x)), atk = (s, as) => { M.apply(s, { t: 'atk', as }); if (s.ph === 'cb') M.apply(s, { t: 'dmg' }); return s; };
const can = (s, f) => M.legal(s).some(f), canCast = (s, n) => can(s, a => a.t === 'cast' && a.k === k(n));
module.exports = { setCr, crOf, arOf, foe, M, C, k, table, id, has, inHand, poison, F, cast, atk, can, canCast };
