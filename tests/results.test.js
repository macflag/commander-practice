// Kinds of mistake, habits and the copied text. Run: node --test tests/
const test = require('node:test'), eq = require('node:assert').deepStrictEqual, ok = require('node:assert').ok;
const { M, C, k, table, id, F } = require('./setup.js'), B = M.BRAIN, X = M.EXPLAIN, P = M.PLAY.fynn, R = M.RESULTS, FY = 'Fynn, the Fangbearer';
const play = (s, acts) => { const t = M.clone(s), states = []; acts.forEach((a, i) => { states.push(M.clone(t)); if (i < acts.length - 1) M.apply(t, a); }); return { acts, states }; }, first = (s, acts) => X.stretch(B.analyze(s, .6), play(s, acts)).kinds[0], END = { t: 'end' }, cast = (n, x) => Object.assign({ t: 'cast', k: k(n), f: 'h' }, x), land = n => ({ t: 'land', k: k(n) });

test('each mistake gets its own kind', () => {
  eq(first(table({ hand: ['Triumph of the Hordes'], bf: [FY, 'Moss Viper', 'Ankle Biter', 'Sedge Scorpion', ...F(4)], poison: [6, 6, 6] }), [END]), 'win');
  eq(first(table({ turn: 2, hand: ['Forest', 'Harmonize'], bf: ['Moss Viper', 'Forest'] }), [END]), 'land');
  eq(first(table({ turn: 4, bf: [FY, 'Moss Viper', 'Ankle Biter', ...F(3)] }), [END]), 'attack');
  eq(first(table({ turn: 3, hand: ['Evolution Sage', 'Dolmen Gate'], bf: ['Moss Viper', FY, ...F(3)] }), [{ t: 'atk', as: [[1, 0], [2, 0]] }, cast('Dolmen Gate'), END]), 'cast');
  eq(first(table({ turn: 1, hand: ['Forest', 'Rogue\'s Passage', 'Moss Viper'] }), [land('Rogue\'s Passage'), END]), 'landpick');
  eq(first(table({ turn: 1, hand: ['Forest', 'Forest', 'Thirsting Roots', 'Questing Beast'] }), [land('Forest'), cast('Thirsting Roots', { mode: 1 }), END]), 'use');
});
test('a clumsy player: every reason has a known kind, in step with the text', () => {
  const seen = {}; for (let g = 0; g < 14; g++) { const s = M.newGame('fynn', g * 911 + 7, { trouble: g & 1 }), r = { rs: g + 1 }; M.apply(s, { t: 'keep' });
    while (!s.over && s.turn < 6) { const start = M.clone(s), an = B.analyze(s, .3), you = { acts: [], states: [] }; for (;;) { let a; if (M.rnd(r) < .45) { const L = M.legal(s); a = L[Math.floor(M.rnd(r) * L.length)]; if (a.t === 'atk') a = { t: 'atk', as: P.splits(s, a.can)[0] }; } else a = P.step(s); you.acts.push(a); you.states.push(M.clone(s)); const w = s.saw; M.apply(s, a); if (s.saw !== w || s.over || a.t === 'end' || a.t === 'next') break; }
      const o = X.stretch(an, you); eq(o.kinds.length, o.why.length); ok(o.loss === 0 || o.why.length > 0); o.kinds.forEach(x => { ok(R.KINDS[x], 'unknown kind ' + x); seen[x] = (seen[x] || 0) + 1; }); ok(!/undefined|null|NaN/.test(o.why.join())); } }
  ok(Object.keys(seen).length >= 6, JSON.stringify(seen)); ok(!(seen.other > .25 * Object.values(seen).reduce((a, b) => a + b)), JSON.stringify(seen)); console.log('# kinds seen: ' + JSON.stringify(seen));
});
const T = (o) => Object.assign({ kind: 'turn', game: 'a', deck: 'fynn', tr: 0, turn: 1, redo: 0, score: 100, loss: 0, hand: 'Forest', table: '', life: 40, poison: 'Ann 0, Bob 0, Cal 0', at: 1000, parts: [{ you: ['Play Forest', 'End turn'], best: [], why: [], kinds: [], missed: [], loss: 0, ev: '' }] }, o), bad = (loss, kind, missed, o) => T(Object.assign({ loss, score: X.score(loss), parts: [{ you: ['End turn'], best: ['Play Forest', 'End turn'], why: ['Because of ' + kind + '.'], kinds: [kind], missed: missed || [], loss, ev: '' }] }, o));
const L = [{ kind: 'hand', game: 'a', deck: 'fynn', hand: '3 Forests', lands: 3, kept: true, keep: true, loss: 0, score: 100, why: ['Three lands.'], at: 900 }, T(), bad(.5, 'land', [], { turn: 2, at: 1100 }), T({ turn: 2, redo: 1, at: 1200 }), bad(.2, 'cast', ['Rancor'], { turn: 3, at: 1300 }), bad(.9, 'cast', ['Rancor', 'Moss Viper'], { turn: 4, at: 1400 }), { kind: 'end', game: 'a', won: 7, avg: 70, at: 1500 }, T({ game: 'b', at: 2000, tr: 1 }), { kind: 'quick', game: '', deck: 'fynn', hand: '1 Forest', lands: 1, kept: true, keep: false, loss: .6, score: 51, why: ['One land.'], at: 2100 }, { kind: 'end', game: 'old1', won: 8, avg: 81, at: 500 }];
test('habits: first tries only, costliest first, unfinished games counted', () => {
  const s = R.summary(L); eq([s.turns, s.best, s.games.length, s.finished.length], [5, 2, 3, 2]); eq(s.costs.map(c => [c.kind, c.n, +c.loss.toFixed(2)]), [['cast', 2, 1.1], ['land', 1, .5]]); eq(s.costs[0].last.turn, 4); eq(s.cards, [{ name: 'Rancor', n: 2 }, { name: 'Moss Viper', n: 1 }]);
  eq([s.hands.n, s.hands.right, s.hands.keptWeak, s.hands.sentGood], [2, 1, 1, 0]); eq(s.byTurn.map(t => [t.turn, t.n]), [[1, 2], [2, 1], [3, 1], [4, 1]]); eq(s.games.map(g => [g.game, g.won, g.avg !== null]), [['old1', 8, true], ['a', 7, true], ['b', null, true]]);
});
test('the copied text has every game, turn and hand', () => { const t = R.text(L); for (const x of ['5 rated turns', 'Turn 2: 57', 'Turn 2, try 2: 100', 'Best: Play Forest > End turn', 'Why: Because of cast. [cast, 0.90 of a turn]', 'Won on turn 7', 'Not finished', 'trouble on', 'Ten-hands practice', 'take a new hand']) ok(t.includes(x), x + '\n' + t); ok(!/undefined|NaN|null/.test(t), t); });
test('nothing yet, and scores without details', () => { eq(R.summary([]).turns, 0); ok(R.text([{ kind: 'turn', game: 'x', turn: 1, redo: 0, score: 90, loss: .1, at: 1 }]).includes('no details kept')); });
