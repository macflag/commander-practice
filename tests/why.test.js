// Reasons with numbers, only for what you did yourself, and the lesson at the end of a game.
const test = require('node:test'), { ok, deepEqual: eq } = require('node:assert').strict;
const { real, table, M, C, k, id, F } = require('./setup.js'), B = M.BRAIN, X = M.EXPLAIN, R = M.RESULTS;
const FY = 'Fynn, the Fangbearer', REX = 'Tyrranax Rex', VOR = 'Vorinclex, Monstrous Raider', END = { t: 'end' }, DMG = { t: 'dmg' }, tap = n => [n, { tp: 1 }];
const run = (s, acts) => { const t = M.clone(s), states = []; acts.forEach((a, i) => { states.push(M.clone(t)); if (i < acts.length - 1) M.apply(t, a); }); return { acts, states }; };
const cast = (n, x) => Object.assign({ t: 'cast', k: k(n), f: 'h' }, x), land = n => ({ t: 'land', k: k(n) }), hit = (s, ...l) => ({ t: 'atk', as: l.map(([n, j]) => [id(s, n), j]) });
/* The reasons as the main app shows them. */
const say = (s, best, you) => { const b = run(s, best), y = run(s, you), r = X.reasons(s, b, y); return X.numbers(s, b, y, r); }, clean = l => ok(!/undefined|NaN|null|\[object|  /.test(l.join('|')), l.join(' | '));

// ---- what the opponents do to each other is not your doing (seen in a real game: Ann knocked Bob out on her own turn, and the app said a Newt had)
const ann = ['Spirit', 'Spirit', 'Spirit', 'Spirit', 'Spirit', 'Windreader Sphinx', 'Serra Angel'];
/* You're well guarded and Bob is wide open with 3 life, so Ann goes for him after your turn. */
const GUARDS = ['Hornet Queen', 'Moss Viper', 'Ankle Biter', 'Fang of Shigeki', 'Sedge Scorpion', 'Wasteland Viper', 'Thornweald Archer'], guarded = seed => { const s = real({ seed, bf: ['Noxious Newt', ...GUARDS, ...F(4)], hand: [], foes: [ann, [tap('Sangromancer')], []], left: [32, 3, 40], poison: [0, 3, 0], life: 40, turn: 9 }); s.opp[2].out = 5; s.ld = 1; return s; };
const after = (s, r) => { const t = M.clone(r.states[r.states.length - 1]); M.reshuffleUnseen(t, 4242); M.apply(t, END); return t; };
test('a player knocked out by another opponent is not your knockout', () => {
  let theirs = 0; for (let seed = 1; seed < 40; seed++) { const s = guarded(seed), best = run(s, [END]), you = run(s, [hit(s, ...GUARDS.map(n => [n, 0])), DMG, END]); if (after(s, best).opp[1].out && !after(s, you).opp[1].out) theirs++; const r = X.reasons(s, best, you); ok(!r.kinds.includes('knock'), 'seed ' + seed + ': ' + r.why.join(' ')); }
  ok(theirs > 0, 'Ann has to finish Bob after one of the two and not the other: ' + theirs);
});
test('what the opponents do is not counted in your total', () => { let n = 0; for (let seed = 1; seed < 6; seed++) { const s = guarded(seed), y = run(s, [END]); if (after(s, y).opp[1].out) n++; eq(X.stretch(B.analyze(s, .1, 300), y).gainYou, 0); } ok(n > 0, 'Ann has to finish Bob in one of them'); });
test('the same while you choose blocks: the rest of their turns isn\'t yours', () => {
  const s = real({ seed: 1, bf: ['Hornet Nest', ...F(4)], hand: [], foes: [['Serra Angel'], [tap('Sangromancer')], Array(7).fill('Elf Warrior')], left: [40, 3, 40], life: 30, turn: 9 }); s.ld = 1; M.apply(s, END); eq(s.pend[0].k, 'block'); const no = M.legal(s).find(x => x.bl && !x.bl.length), t = M.clone(s); M.apply(t, no); ok(t.life < s.life, 'the fight does go on');
  const l = X.left(run(s, [no])); eq([l.life, l.pend.length, l.opp.map(o => o.l)], [s.life, 1, s.opp.map(o => o.l)]);
});
test('what you do on your own turn does count', () => { const s = real({ bf: [FY, 'Noxious Newt', ...F(2)], hand: [], foes: [[], [], []], turn: 6 }); s.ld = 1; eq(X.left(run(s, [hit(s, ['Noxious Newt', 1]), DMG])).opp[1].p, 2); });
test('a knockout of your own still counts', () => { const s = real({ bf: [FY, 'Noxious Newt', ...F(2)], hand: [], foes: [[], [], []], poison: [0, 8, 0], turn: 6 }); s.ld = 1; eq(X.reasons(s, run(s, [hit(s, ['Noxious Newt', 1]), DMG, END]), run(s, [END])).kinds[0], 'knock'); });

// ---- numbers
test('a missed knockout: who does it, from what to what, and who was more than enough', () => { // from a real game
  const s = real({ bf: [FY, REX, VOR, 'Ohran Frostfang', ...F(4)], hand: [], foes: [[], [], []], poison: [3, 7, 5], turn: 6 }); s.ld = 1;
  const w = say(s, [hit(s, [REX, 0], [VOR, 1], [FY, 2]), DMG, END], [hit(s, [REX, 1], [VOR, 1], [FY, 1]), DMG, END]); clean(w); ok(/ Vorinclex alone is enough for Bob\.$/.test(w[0]), w[0]);
  ok(/^It knocks Ann out this turn\. Tyrranax Rex takes Ann from 3 poison to \d+\./.test(w[0]), w[0]); ok(+/to (\d+)\./.exec(w[0])[1] >= 10, w[0]);
});
test('more creatures than needed on one player is called out, when fewer really are enough', () => {
  const s = real({ bf: [FY, REX, 'Noxious Newt', ...F(4)], hand: [], foes: [[], [], []], poison: [6, 8, 0], turn: 6 }); s.ld = 1;
  const w = say(s, [hit(s, [REX, 0], ['Noxious Newt', 1]), DMG, END], [hit(s, [REX, 1], ['Noxious Newt', 1]), DMG, END]); eq(w[0], 'It knocks Ann out this turn. Tyrranax Rex takes Ann from 6 poison to 10. Noxious Newt alone is enough for Bob.');
});
test('a missed win by damage counts life, and never goes below zero', () => { const s = real({ deck: 'pantlaza', bf: ['Hulking Raptor', 'Forest'], hand: [], foes: [[], [], []], left: [3, 40, 40], turn: 8 }); s.opp[1].out = s.opp[2].out = 5; s.ld = 1; const w = say(s, [hit(s, ['Hulking Raptor', 0]), DMG], [END]); eq(w[0], 'It wins the game this turn. Hulking Raptor takes Ann from 3 life to 0.'); });
test('mana left over is named with what the card costs', () => { const s = real({ bf: [FY, ...F(5)], hand: ['Noxious Newt'], foes: [[], [], []], turn: 5 }); s.ld = 1; const w = say(s, [cast('Noxious Newt'), END], [END]); clean(w); ok(/You ended the turn with 5 mana left, and it costs 2\.$/.test(w[0]), w[0]); });
test('mana spent on another card is named', () => { const s = real({ bf: [FY, ...F(4)], hand: ['Defense of the Heart', 'Dolmen Gate'], foes: [[], [], []], turn: 4 }); s.ld = 1; const w = say(s, [cast('Defense of the Heart'), END], [cast('Dolmen Gate'), END]); clean(w); ok(/You spent 2 of your 4 mana on Dolmen Gate\.$/.test(w[0]), w[0]); });
test('a card with X: the mana it took counts X once', () => { const s = real({ deck: 'kefnet', bf: Array(6).fill('Island'), hand: ['Whir of Invention'], foes: [[], [], []], turn: 6 }); s.ld = 1; const a = M.legal(s).find(z => z.t === 'cast' && z.x === 2); ok(a, 'X of 2 can be paid'); eq(say(s, [END], [a, END])[0].slice(-26), 'It took 5 of your 6 mana.'.padStart(26)); });
test('a card that could wait says what it took', () => { const s = real({ bf: ['Moss Viper', ...F(4)], hand: ['Dolmen Gate'], foes: [[], [], []], turn: 4 }); s.ld = 1; const w = say(s, [END], [cast('Dolmen Gate'), END]); eq(w[0], 'Dolmen Gate can wait. It took 2 of your 4 mana.'); });
test('attackers left at home: how much more would have got through', () => { const s = real({ bf: [FY, 'Moss Viper', 'Noxious Newt', ...F(2)], hand: [], foes: [[], [], []], turn: 4 }); s.ld = 1; const w = say(s, [hit(s, ['Moss Viper', 1], ['Noxious Newt', 1]), DMG, END], [hit(s, ['Moss Viper', 1]), DMG, END]); clean(w); ok(/That's 2 more poison\.$/.test(w[0]), w[0]); });
test('a blocked attacker adds nothing to that number', () => { const s = real({ bf: [FY, 'Moss Viper', 'Noxious Newt', ...F(2)], hand: [], foes: [[], [], []], turn: 4 }); s.ld = 1; const old = M.F.blocks; M.F.blocks = (z, j, l) => { const o = {}; l.forEach(p => { o[p.i] = [99999]; }); return o; }; try { const w = say(s, [hit(s, ['Moss Viper', 1], ['Noxious Newt', 1]), DMG, END], [hit(s, ['Moss Viper', 1]), DMG, END]); ok(!/more poison/.test(w[0]), w[0]); } finally { M.F.blocks = old; } });
test('someone should have stayed home: their attack next to your life', () => { const s = real({ bf: [FY, REX, ...F(2)], hand: [], foes: [[], [tap('Serra Angel'), tap('Serra Angel')], []], life: 15, turn: 7 }); s.ld = 1; const w = say(s, [hit(s, [FY, 0]), DMG, END], [hit(s, [FY, 0], [REX, 0]), DMG, END]); ok(w.some(x => /Bob can attack you for 8, and you have 15 life\.$/.test(x)), w.join(' | ')); });
test('the better land says which color was missing', () => { const s = real({ deck: 'pantlaza', bf: ['Forest', 'Forest'], hand: ['Plains', 'Rogue\'s Passage'], foes: [[], [], []], turn: 3 }); const w = say(s, [land('Plains'), END], [land('Rogue\'s Passage'), END]); eq(w[0], 'Plains was the better land here. It makes white, and you couldn\'t make any yet.'); });
test('the better land says what it does, when color isn\'t the point', () => { const s = real({ bf: F(3), hand: ['Forest', 'Inkmoth Nexus'], foes: [[], [], []], turn: 4 }); const w = say(s, [land('Inkmoth Nexus'), END], [land('Forest'), END]); eq(w[0], 'Inkmoth Nexus was the better land here. It attacks as a creature, and its damage is poison.'); });
test('Rogue\'s Passage says its extra', () => { const s = real({ bf: F(1), hand: ['Forest', 'Rogue\'s Passage'], foes: [[], [], []], turn: 2 }); const w = say(s, [land('Rogue\'s Passage'), END], [land('Forest'), END]); eq(w[0], 'Rogue\'s Passage was the better land here. Pay four and tap it: one of your creatures can\'t be blocked this turn.'); });
test('the main app gets the numbers; an app with its own words gets the plain reasons', () => {
  const s = real({ bf: [FY, 'Noxious Newt', ...F(2)], hand: [], foes: [[], [], []], poison: [0, 8, 0], turn: 6 }); s.ld = 1; const an = B.analyze(s, .6), y = run(s, [END]); ok(/8 poison to 10/.test(X.stretch(an, y).why[0]), X.stretch(an, y).why[0]);
  let plain; X.stretch(an, y, { say: (a, b, c, r) => { plain = r.why[0]; return {}; } }); eq(plain, 'It knocks Bob out this turn.');
});

for (const deck of ['fynn', 'pantlaza', 'kefnet']) test('a clumsy player with ' + deck + ': every number is there and possible', () => {
  let n = 0; for (let g = 1; g < 5; g++) { const s = M.newGame(deck, g * 3571, { fight: true }), r = { rs: g }; M.apply(s, { t: 'keep' });
    for (let turns = 0; !s.over && s.turn < 8 && turns < 40; turns++) { const start = M.clone(s), you = { acts: [], states: [] }; for (;;) { let a; if (M.rnd(r) < .5) { const L = M.legal(s); a = L[Math.floor(M.rnd(r) * L.length)]; if (a.t === 'atk') a = M.PLAY[deck].step(s); } else a = M.PLAY[deck].step(s); you.acts.push(a); you.states.push(M.clone(s)); const w = s.saw; M.apply(s, a); if (s.saw !== w || s.over || a.t === 'end' || a.t === 'next') break; }
      const an = B.analyze(start, .1, 150), best = B.path(an.best); if (JSON.stringify(best.acts) === JSON.stringify(you.acts)) continue; const raw = X.reasons(start, best, you), w = X.numbers(start, best, you, raw); n++; eq(w.length, raw.why.length); clean(w);
      for (const x of w) { let m = / (\d+) of your (\d+) mana/.exec(x); if (m) ok(+m[1] > 0 && +m[1] <= +m[2], x); m = /ended the turn with (\d+) mana left, and it costs (\d+)/.exec(x); if (m) ok(+m[1] >= +m[2], x); m = /from (\d+) poison to (\d+)/.exec(x); if (m) ok(+m[1] < 10 && +m[2] >= 10, x); } } }
  ok(n > 15, String(n));
});

// ---- the lesson at the end
const T = (turn, loss, kinds, o) => Object.assign({ kind: 'turn', game: 'a', deck: 'fynn', fi: 1, turn, redo: 0, hint: 0, score: X.score(loss, 1), loss, at: turn, parts: [{ you: ['End turn'], best: ['Attack: Rex at Ann', 'End turn'], why: ['Turn ' + turn + '.'], kinds, missed: [], loss, more: false, ev: '' }] }, o);
test('the lesson: the turn that cost the most, with both plays and the reasons', () => { const l = R.lesson([T(1, 0, []), T(2, .5, ['cast']), T(3, 2, ['knock'])]); eq([l.turn, l.loss, l.part.you, l.part.best, l.part.why], [3, 2, ['End turn'], ['Attack: Rex at Ann', 'End turn'], ['Turn 3.']]); });
test('the lesson shows the worst part of that turn', () => { const t = T(4, 3, ['cast']); t.parts = [Object.assign({}, t.parts[0], { loss: .5 }), Object.assign({}, t.parts[0], { loss: 2.5, why: ['Block.'], kinds: ['block'] })]; eq(R.lesson([t]).part.why, ['Block.']); });
test('the mistake that came up most, only when it came up more than once', () => { const l = R.lesson([T(1, .5, ['cast']), T(2, 2, ['knock']), T(3, .5, ['cast'])]); eq([l.often.kind, l.often.n, l.often.label], ['cast', 2, R.KINDS.cast]); ok(l.often.tip.length > 10); eq(R.lesson([T(1, .5, ['cast']), T(2, 2, ['knock'])]).often, null); });
test('a tie goes to the mistake that cost more, and "small differences" is never the lesson', () => { eq(R.lesson([T(1, .2, ['cast']), T(2, .2, ['cast']), T(3, .9, ['block']), T(4, .9, ['block'])]).often.kind, 'block'); eq(R.lesson([T(1, .2, ['other']), T(2, .2, ['other'])]).often, null); });
test('second tries and turns played from the answer don\'t count', () => { eq(R.lesson([T(1, .3, ['cast']), T(2, 3, ['cast'], { redo: 1 }), T(3, 3, ['cast'], { hint: 2 })]).turn, 1); });
test('no lesson when nothing cost anything, or no details were kept', () => { eq(R.lesson([]), null); eq(R.lesson([T(1, 0, [])]), null); eq(R.lesson([T(1, .02, ['cast'])]), null); const old = T(1, 2, ['cast']); delete old.parts; eq(R.lesson([old]), null); });
test('every kind of mistake has a tip', () => { Object.keys(R.KINDS).filter(x => x !== 'other').forEach(x => ok(R.TIPS[x], x)); });
