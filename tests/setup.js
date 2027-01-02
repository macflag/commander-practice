const M = require('../engine.js'); for (const f of ['common', 'fynn', 'pantlaza', 'kefnet', 'foe-cards', 'foes', 'foe-fx', 'fynn-more', 'odds', 'combo', 'play-core', 'casual', 'fynn-play', 'pantlaza-play', 'kefnet-play', 'brain', 'hands', 'explain', 'tell', 'cant', 'results']) require('../' + f + '.js');
const C = M.CARDS, k = n => { if (M.K[n] === undefined) throw Error('no card ' + n); return M.K[n]; };
/* The opponents' plain creatures by size, and their artifacts by number. */
const setCr = (s, i, l) => { s.opp[i].bf = s.opp[i].bf.filter(p => !M.isCreature(p)); l.forEach(n => M.enterFoe(s, i, k('Plain creature'), { sz: n === 2 ? 0 : n })); }, crOf = (s, i) => M.foeCreatures(s, i).map(p => M.power(s, p)), arOf = (s, i) => s.opp[i].bf.filter(p => C[p.k].ty & 4).length, foe = (s, i, j = 0) => 'x' + M.foeCreatures(s, i)[j].i;
/* Cards that left a deck. Old saved games still have them, so their rules are still tested: one takes the place of a Forest. */
const LEFT = ['Sylvan Library', 'Swiftfoot Boots', 'Ichorspit Basilisk', 'Sword of Truth and Justice', 'Viridian Longbow', 'Dolmen Gate'];
/* A position set up by name. bf entries: 'Moss Viper' or ['Moss Viper', {sk: 1}]. Creatures start ready to attack. */
function table(o) {
  const s = M.newGame(o.deck || 'fynn', o.seed || 7, { trouble: o.trouble }); s.lib = s.lib.concat(s.hand); s.hand = []; const take = n => { let i = s.lib.indexOf(k(n)); if (i < 0 && LEFT.includes(n)) i = s.lib.indexOf(k('Forest')); if (i < 0) throw Error('not in library: ' + n); s.lib.splice(i, 1); return k(n); };
  s.hand = (o.hand || []).map(take); s.grave = (o.grave || []).map(take); s.turn = o.turn || 4; s.rd = s.turn - 1; s.ph = o.ph || 'm1'; s.life = o.life || 40;
  for (const b of o.bf || []) { const [n, x] = Array.isArray(b) ? b : [b, {}]; const cmd = k(n) === M.DECKS[s.deck].cmd; if (cmd) s.cz = 0; else if (!C[k(n)].tok) take(n); s.bf.push(Object.assign({ i: s.nid++, k: k(n), o: k(n), tp: 0, sk: 0, c: 0, m: 0, at: 0, pw: 0, tg: 0, kw: 0, an: 0, dm: 0, tok: 0, sz: 0, st: 0, n: 0, im: null, my: 0, cp: 0 }, x)); }
  (o.top || []).slice().reverse().forEach(n => { take(n); s.lib.push(k(n)); }); s.kt = o.known || 0; (o.poison || []).forEach((p, i) => { s.opp[i].p = p; }); (o.cr || []).forEach((n, i) => setCr(s, i, Array(n).fill(2))); (o.left || []).forEach((n, i) => { s.opp[i].l = n; }); (o.ar || []).forEach((n, i) => { if (n) M.enterFoe(s, i, k('Plain artifact')); }); return s;
}
const id = (s, n, j = 0) => s.bf.filter(p => p.k === k(n))[j].i, has = (s, n) => s.bf.some(p => p.k === k(n)), inHand = (s, n) => s.hand.includes(k(n)), poison = s => s.opp.map(o => o.p);
const F = n => Array(n).fill('Forest'), cast = (s, n, x) => M.apply(s, Object.assign({ t: 'cast', k: k(n), f: 'h' }, x)), atk = (s, as) => { M.apply(s, { t: 'atk', as }); if (s.ph === 'cb') M.apply(s, { t: 'dmg' }); return s; };
const can = (s, f) => M.legal(s).some(f), canCast = (s, n) => can(s, a => a.t === 'cast' && a.k === k(n));
/* A position against real opponents. foes: what each of the three has in play, by name (or [name, {changes}]); theirs: their hands. */
function real(o) {
  const s = table(Object.assign({}, o, { cr: null, ar: null })); M.F.setup(s); s.rd = s.turn - 1; s.opp.forEach((x, i) => { x.hand = []; x.bf = []; });
  (o.foes || []).forEach((l, i) => l.forEach(b => { const [n, x] = Array.isArray(b) ? b : [b, {}], c = k(n), j = s.opp[i].lib.indexOf(c); if (c === M.foeCmd(i)) s.opp[i].cz = 0; else if (j >= 0) s.opp[i].lib.splice(j, 1); const p = M.enterFoe(s, i, c, { tok: C[c].tok ? 1 : 0 }); p.sk = 0; Object.assign(p, x); }));
  (o.theirs || []).forEach((l, i) => l.forEach(n => { const j = s.opp[i].lib.indexOf(k(n)); if (j < 0) throw Error('not in their deck: ' + n); s.opp[i].lib.splice(j, 1); s.opp[i].hand.push(k(n)); })); return s;
}
const their = (s, i, n) => s.opp[i].bf.find(p => p.k === k(n));
/* The turn of opponent i, from the start; stops when you are asked something. */
const turnOf = (s, i) => { s.ph = 'ot'; s.rd++; s.oi = 3 - i; s.fst = 0; for (let q = i + 1; q < 3; q++) s.opp[q].skip = 1; const end = 2 - i; for (let n = 0; n < 200 && s.oi > end && !s.over; n++) { if (s.pend.length) { const e = s.pend[0], P = M.PEND[e.k]; const one = M.clone(s); one.oi = 0; one.log = s.log; M.apply2 = 0; if (P.auto || (P.skip && settleOne(s))) { if (P.auto) M.settle(s); continue; } return s; } M.F.step(s); } return s; };
const settleOne = s => { const e = s.pend[0], P = M.PEND[e.k], rest = s.pend.slice(1); s.pend = []; if (P.skip(s, e)) { s.pend = s.pend.concat(s.later, rest); s.later = []; return true; } s.pend = [e].concat(rest); return false; };
module.exports = { real, their, turnOf, setCr, crOf, arOf, foe, M, C, k, table, id, has, inHand, poison, F, cast, atk, can, canCast };
