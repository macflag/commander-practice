// The six cards that joined the Fynn deck on a later day, and what a change of deck must not break.
const test = require('node:test'), { ok, deepEqual: eq } = require('node:assert').strict;
const { real, table, M, C, k, id, has, inHand, poison, F, cast, atk, can, canCast } = require('./setup.js');
const FY = 'Fynn, the Fangbearer', HM = 'Hit-Monkey', MU = 'Mugato', CL = 'Champion of Lambholt', GS = 'Glistening Sphere', GZ = 'Green Sun\'s Zenith', WQ = 'Wurmquake', WURM = 'Phyrexian Wurm', VOR = 'Vorinclex, Monstrous Raider';
const P = (s, n) => s.bf.find(p => p.k === k(n)), none = [[], [], []], blocks = (s, j, n) => M.foeCreatures(s, j).some(b => M.F.canBlock(s, b, P(s, n))), full = s => eq(M.count(s), 100), names = s => M.legal(s).filter(a => a.k !== undefined).map(a => C[a.k].n);

// the numbers as they were before the first change to a deck, Jan 2, 2027
const NUM = { forest: 5, fynn: 15, tutor: 76, pantlaza: 83, kefnet: 166, lord: 448, last: 448 };

// ---- the list
test('the deck is 100 cards with the six in and the six out', () => {
  const l = M.DECKS.fynn.list; eq(l.length, 99); [HM, MU, CL, GS, GZ, WQ].forEach(n => eq(l.filter(c => c === k(n)).length, 1, n));
  ['Sylvan Library', 'Swiftfoot Boots', 'Ichorspit Basilisk', 'Sword of Truth and Justice', 'Viridian Longbow', 'Dolmen Gate'].forEach(n => ok(!l.includes(k(n)), n)); eq(new Set(l).size, 71); eq(l.filter(c => c === k('Forest')).length, 29);
});
test('cards keep the numbers that saved games and results know them by', () => { // new cards come after all the old ones
  eq(k('Forest'), NUM.forest); eq(k(FY), NUM.fynn); eq(k('Worldly Tutor'), NUM.tutor); eq(k('Pantlaza, Sun-Favored'), NUM.pantlaza); eq(k('God-Eternal Kefnet'), NUM.kefnet); eq(k('Lord of Lineage'), NUM.lord); [HM, MU, CL, GS, GZ, WQ, WURM].forEach(n => ok(k(n) > NUM.last, n));
});
test('a game saved with the old deck still plays', () => { const s = table({ hand: ['Dolmen Gate'], bf: ['Sylvan Library', ...F(3)] }); s.ph = 'm1'; cast(s, 'Dolmen Gate'); ok(has(s, 'Dolmen Gate')); full(s); const t = M.RESULTS.unpack(M.RESULTS.pack(s)); eq(t.bf.map(p => p.k), s.bf.map(p => p.k)); eq(t.lib, s.lib); });

// ---- Hit-Monkey and Mugato
test('Hit-Monkey attacks the turn it arrives and stays untapped', () => { const s = real({ bf: [FY, ...F(4)], hand: [HM], foes: none }); cast(s, HM); const i = id(s, HM); atk(s, [[i, 0]]); eq(poison(s), [2, 0, 0]); eq(P(s, HM).tp, 0); });
test('Hit-Monkey can\'t be targeted by them or countered, but you can aim at it', () => { const s = real({ bf: [HM, 'Forest'], hand: ['Snakeskin Veil'], foes: none }); ok(M.hexed(s, P(s, HM))); ok(C[k(HM)].nocounter); ok(can(s, a => a.t === 'cast' && a.tg === id(s, HM))); });
test('Mugato: 6/6, no haste, stays untapped when it attacks, blocks fliers', () => { const s = real({ bf: [FY, ...F(5)], hand: [MU], foes: [['Serra Angel'], [], []] }); cast(s, MU); ok(!M.canAttack(s, P(s, MU))); eq([M.power(s, P(s, MU)), M.tough(s, P(s, MU))], [6, 6]); ok(M.F.canBlock(s, P(s, MU), M.foeCreatures(s, 0)[0])); P(s, MU).sk = 0; atk(s, [[id(s, MU), 1]]); eq(poison(s), [0, 2, 0]); eq(P(s, MU).tp, 0); });

// ---- Champion of Lambholt
test('the Champion grows for each other creature, tokens too, and not for itself', () => { const s = real({ bf: [...F(7)], hand: [CL, 'Hornet Queen'], foes: none }); cast(s, CL); eq(P(s, CL).c, 0); s.bf.forEach(p => { p.tp = 0; }); cast(s, 'Hornet Queen'); eq(P(s, CL).c, 5); full(s); });
test('with Vorinclex it grows by two', () => { const s = real({ bf: [CL, VOR, 'Forest'], hand: ['Moss Viper'], foes: none }); cast(s, 'Moss Viper'); eq(P(s, CL).c, 2); });
test('only creatures with at least its power can block, whoever attacks', () => { const s = real({ bf: [CL, 'Moss Viper'], foes: [['Spirit'], ['Serra Angel'], []] }); ok(blocks(s, 0, 'Moss Viper'), '1 is not less than 1'); P(s, CL).c = 1; ok(!blocks(s, 0, 'Moss Viper')); ok(!blocks(s, 0, CL)); ok(blocks(s, 1, 'Moss Viper')); P(s, CL).c = 4; ok(!blocks(s, 1, 'Moss Viper')); });
test('it does nothing for their attacks', () => { const s = real({ bf: [[CL, { c: 9 }], 'Moss Viper'], foes: [['Elf Warrior'], [], []] }), a = M.foeCreatures(s, 0)[0]; ok(M.F.canBlock(s, P(s, 'Moss Viper'), a)); });

// ---- Glistening Sphere
test('the Sphere enters tapped and proliferates', () => { const s = real({ bf: F(3), hand: [GS], poison: [1, 0, 4], foes: none }); ok(M.proBy(s, M.legal(s).find(a => a.k === k(GS))) === 1); cast(s, GS); eq(poison(s), [2, 0, 5]); eq(P(s, GS).tp, 1); });
test('it makes one mana, and three once somebody still in has three poison', () => { const s = real({ bf: [GS], poison: [2, 0, 0], foes: none }); eq(M.manaLeft(s), 1); s.opp[0].p = 3; eq(M.manaLeft(s), 3); s.opp[0].out = 4; eq(M.manaLeft(s), 1); });
test('its mana is any color', () => { const s = real({ bf: [GS, 'Forest', 'Forest'], poison: [3, 0, 0], hand: ['Tyrranax Rex', 'Questing Beast'], foes: none }); ok(canCast(s, 'Questing Beast')); ok(!canCast(s, 'Tyrranax Rex')); });

// ---- Green Sun's Zenith
test('the Zenith finds a green creature that costs X or less, puts it into play, and goes back into the library', () => {
  const s = real({ bf: F(5), hand: [GZ], foes: none }); ok(can(s, a => a.k === k(GZ) && a.x === 4)); ok(!can(s, a => a.k === k(GZ) && a.x === 5)); ok(!can(s, a => a.k === k(GZ) && !a.x)); cast(s, GZ, { x: 4 });
  const l = names(s); ok(l.includes('Questing Beast') && l.includes('Moss Viper')); ok(!l.includes(MU) && !l.includes('Sol Ring') && !l.includes('Defense of the Heart') && !l.includes(FY)); M.apply(s, { t: 'ch', k: k('Questing Beast') }); ok(has(s, 'Questing Beast')); ok(s.lib.includes(k(GZ))); ok(!s.grave.includes(k(GZ))); full(s);
});
test('what it brings out was not cast, but it did enter', () => { const s = real({ bf: ['Beast Whisperer', CL, ...F(2)], hand: [GZ], foes: none }); cast(s, GZ, { x: 1 }); M.apply(s, { t: 'ch', k: k('Moss Viper') }); eq(s.hand.length, 0); eq(P(s, CL).c, 1); });
test('discarded, the Zenith goes to the graveyard like any card', () => { const s = real({ bf: F(2), hand: [GZ], foes: none }); s.hand = []; M.bin(s, k(GZ)); ok(s.grave.includes(k(GZ))); });
test('you can take nothing', () => { const s = real({ bf: F(2), hand: [GZ], foes: none }); cast(s, GZ, { x: 1 }); M.apply(s, { t: 'ch', v: 'none' }); eq(s.pend.length, 0); full(s); });

// ---- Wurmquake
test('Wurmquake: one Wurm, and one more for each player still in with three poison', () => { for (const [p, out, n] of [[[0, 2, 1], null, 1], [[3, 2, 5], null, 3], [[4, 4, 9], null, 4], [[4, 4, 9], 2, 3]]) { const s = real({ bf: F(6), hand: [WQ], poison: p, foes: none }); if (out !== null) s.opp[out].out = 3; cast(s, WQ); const l = s.bf.filter(x => x.k === k(WURM)); eq(l.length, n, p.join()); eq([M.power(s, l[0]), M.tough(s, l[0])], [6, 6]); full(s); } });
test('a Wurm tramples and gives one poison, or three with Fynn and deathtouch', () => { for (const [x, n] of [[[], 1], [[FY, 'Bow of Nylea'], 3]]) { const s = real({ bf: [[WURM, { tok: 1 }], ...x], foes: none }); atk(s, [[id(s, WURM), 0]]); eq(poison(s), [n, 0, 0]); } });

// ---- the players
test('the quick player uses all six', () => { const seen = {}; for (let g = 0; g < 260 && Object.keys(seen).length < 6; g++) { const s = M.newGame('fynn', g * 104729 + 3, { fight: 1, nice: 1 }); s.fast = 1; M.apply(s, { t: 'keep' }); for (let n = 0; n < 3000 && !s.over; n++) { const a = M.PLAY.fynn.step(s); if (a.t === 'cast' && [HM, MU, CL, GS, GZ, WQ].some(c => k(c) === a.k)) seen[C[a.k].n] = 1; M.apply(s, a); } } eq(Object.keys(seen).sort(), [CL, GS, GZ, HM, MU, WQ].sort()); });
test('the coach finds the Zenith that wins', () => { // Ann and Bob are out, Cal is at six and about to win: only something that attacks at once will do
  const s = real({ bf: [FY, ...F(8)], hand: [GZ], poison: [0, 0, 6], foes: [[], [], Array(7).fill(['Elf Warrior', { tp: 1 }])], turn: 9, life: 2 }); s.opp[0].out = s.opp[1].out = 5; const p = M.BRAIN.path(M.BRAIN.analyze(s, 0.5).best), t = M.clone(s); p.acts.forEach(a => M.apply(t, a)); if (t.ph === 'cb') M.apply(t, { t: 'dmg' }); ok(t.over > 0, p.acts.map(a => a.t).join());
});
test('a Zenith cast for more than it needs still gets an answer', () => { const s = real({ bf: [...F(8)], hand: [GZ], foes: none, turn: 8 }); s.lib = s.lib.map(c => C[c].c.tot === 7 ? k('Forest') : c); cast(s, GZ, { x: 7 }); const an = M.BRAIN.analyze(s, 0.3); ok(M.BRAIN.path(an.best).acts[0].k !== undefined); });
test('every new card has words, a picture and a reason', () => { require('../pics.js'); [HM, MU, CL, GS, GZ, WQ].forEach(n => { ok(C[k(n)].tx, n); ok(C[k(n)].why, n); ok(M.PICS[n], n); }); ok(M.PICS[WURM]); ok(C[k(WURM)].tx); });
