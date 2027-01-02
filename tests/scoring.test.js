// How a turn is scored: what you're charged for, what you aren't, and what the numbers look like.
const test = require('node:test'), { ok, deepEqual: eq } = require('node:assert').strict;
const { real, table, M, C, k, id, F } = require('./setup.js'), B = M.BRAIN, X = M.EXPLAIN, R = M.RESULTS, P = M.PLAY.fynn;
const FY = 'Fynn, the Fangbearer', REX = 'Tyrranax Rex', VOR = 'Vorinclex, Monstrous Raider', SW = 'Sword of Truth and Justice', DOH = 'Defense of the Heart', SAR = 'Saryth, the Viper\'s Fang';
const run = (s, acts) => { const t = M.clone(s), states = []; acts.forEach((a, i) => { states.push(M.clone(t)); if (i < acts.length - 1) M.apply(t, a); }); return { acts, states }; };
const pick = n => ({ t: 'ch', k: k(n) }), DONE = { t: 'ch', v: 'none' }, names = s => M.legal(s).filter(a => a.k !== undefined).map(a => C[a.k].n);
/* Defense of the Heart has just gone off, and the first of the two picks is waiting. */
const T = n => [n, { tp: 1 }], heart = life => { const s = real({ bf: ['Fang of Shigeki', SW, ...F(5), 'Command Beacon'], hand: ['Ambush Viper', 'Noxious Newt', 'Questing Beast', 'Moss Viper'], turn: 6, life: life || 34, poison: [4, 4, 2], foes: [[T('Skyclave Apparition'), T('Twilight Drover'), 'Millicent, Restless Revenant', 'Spirit', 'Spirit'], ['Strefan, Maurer Progenitor'], [T('Fyndhorn Elves'), T('Lathril, Blade of the Elves'), 'Elvish Mystic', 'Elf Warrior', 'Elf Warrior', 'Elf Warrior']] }); s.ld = 1; s.tax = 4; M.search(s, { to: 'bf', left: 2, ok: 'creature', ask: DOH + ': choose up to two creatures to put into play.' }); return s; };

// ---- picking two creatures
test('two picks: after the last one on the list you can still take any other', () => { const s = heart(); M.apply(s, pick(REX)); const l = names(s); ok(l.includes(VOR) && l.includes('Ankle Biter'), l.join()); ok(!l.includes(REX), 'he is already taken'); M.apply(s, pick(VOR)); ok([REX, VOR].every(n => s.bf.some(p => p.k === k(n)))); });
test('two picks: it says who you have and that one more is free', () => { const s = heart(); M.apply(s, pick(REX)); ok(/Tyrranax Rex/.test(M.ask(s)) && /one more/.test(M.ask(s)), M.ask(s)); });
test('two picks: the order makes no difference to the rating', () => { const s = heart(), an = B.analyze(s, 0.6), a = X.stretch(an, run(s, [pick(VOR), pick(REX)])), b = X.stretch(an, run(s, [pick(REX), pick(VOR)])); eq(b.loss, a.loss); });
test('two picks: the coach looks at each pair in one order only', () => { let n = 0; B.lines(heart()).list.forEach(l => { const p = B.path(l).acts; if (p.length < 2 || p[1].t !== 'ch' || p[1].k === undefined) return; n++; ok(p[0].k < p[1].k); }); ok(n > 50, String(n)); });
test('stopping at one when two were free is called out', () => { const s = heart(7), r = X.stretch(B.analyze(s, 0.6), run(s, [pick(REX), DONE])); ok(r.loss > 0.1, String(r.loss)); ok(/could take two/i.test(r.why[0]), r.why.join(' | ')); });
test('taking two, but the wrong two, says who was better', () => { const s = heart(), r = X.stretch(B.analyze(s, 0.6), run(s, [pick('Hornet Nest'), pick('Ankle Biter')])); ok(r.loss > 0.5); ok(!/could take two/i.test(r.why.join()), r.why.join(' | ')); });

// ---- the stand-in and players who make you pay
const muse = mana => { const s = real({ bf: [FY, REX, [SW, {}], ...F(mana)], hand: ['Moss Viper'], foes: [['Windborn Muse', 'Spirit'], [], [['Elvish Mystic', { tp: 1 }]]], poison: [9, 0, 3], life: 5, turn: 8 }); s.opp[1].out = 7; s.bf.find(p => p.k === k(SW)).at = id(s, REX); s.ld = 1; s.hand = []; return s; };
test('the stand-in attacks somebody else when it can\'t pay for its favorite', () => { const a = P.step(muse(0)); eq(a.t, 'atk'); ok(a.as.length === 2 && a.as.every(x => x[1] === 2), JSON.stringify(a)); });
test('the stand-in pays for as many as it can and sends the rest elsewhere', () => { const s = muse(2), a = P.step(s); eq(a.t, 'atk'); ok(M.canPayAttack(s, a.as)); eq(a.as.length, 2); });
test('a player who asks for mana you have is still attacked', () => { const s = muse(4), a = P.step(s); ok(a.t === 'atk' && a.as.some(x => x[1] === 0), JSON.stringify(a)); });

// ---- you're only charged for your own mistakes
/* A stand-in that throws every turn away. What you were charged used to depend on how well it played. */
const lazy = f => { const old = P.step; P.step = s => s.pend.length || s.ph === 'cb' || s.ph === 'ot' || s.ph === 'xt' ? old(s) : { t: 'end' }; try { return f(); } finally { P.step = old; } };
/* Ann can counter spells, so casting one shows you something new and ends that part of the turn. The attack still wins afterwards. */
const winning = () => { const s = real({ bf: [FY, REX, ...F(5)], hand: [SAR], foes: [['Island', 'Island', 'Island', T('Serra Angel')], [], []], theirs: [['Plains', 'Plains']], poison: [9, 4, 9], life: 3, turn: 8 }); s.opp[1].out = s.opp[2].out = 7; s.ld = 1; return s; };
test('casting something first costs nothing when the win is still there', () => {
  const s = winning(), c = { t: 'cast', k: k(SAR), f: 'h' }, t = M.clone(s), w = t.saw; M.apply(t, c); ok(t.saw !== w && !t.over && t.turn === s.turn, 'that spell has to be news'); eq(lazy(() => X.stretch(B.analyze(s, 0.6), run(s, [c]))).loss, 0);
});
test('the best play can still be made after your card: no charge, even if the quick look misses it', () => {
  const s = winning(), an = lazy(() => B.analyze(s, 0.6)), c = { t: 'cast', k: k(SAR), f: 'h' }, look = B.analyze; B.analyze = z => ({ start: z, best: { s: z, a: { t: 'end' } } }); // a look that found nothing
  try { eq(lazy(() => X.stretch(an, run(s, [c]))).loss, 0); } finally { B.analyze = look; }
});
test('the best play can\'t be made any more: the mana is gone', () => {
  const s = real({ bf: ['Moss Viper', ...F(4)], hand: ['Harmonize'], foes: [['Island', 'Island', 'Island', T('Serra Angel')], [], []], theirs: [['Plains', 'Plains']], poison: [8, 4, 9], life: 3, turn: 8 }); s.opp[1].out = s.opp[2].out = 7; s.ld = 1; eq(lazy(() => B.rest(s, { t: 'cast', k: k('Harmonize'), f: 'h' }, { plan: [{ t: 'cast', k: k(FY), f: 'c' }, { t: 'atk', as: [[id(s, 'Moss Viper'), 0]] }, { t: 'dmg' }] })).gain < 3, true);
});
test('the look at your next part can be used for it', () => { const s = winning(), c = { t: 'cast', k: k(SAR), f: 'h' }, t = M.clone(s); M.apply(t, c); lazy(() => { const next = B.analyze(t, 0.6); eq(X.stretch(B.analyze(s, 0.6), run(s, [c]), { next, ms: 800 }).loss, 0); }); });
test('ending the turn with the win on the table still costs everything', () => { const s = winning(), r = X.stretch(B.analyze(s, 0.6), run(s, [{ t: 'end' }])); ok(r.loss > 3, String(r.loss)); });
test('a real mistake halfway is still charged: the mana for the win is gone', () => { // four mana was Fynn: with him, the Viper's hit is the last two poison
  const s = real({ bf: ['Moss Viper', ...F(4)], hand: ['Harmonize'], foes: [['Island', 'Island', 'Island', T('Serra Angel')], [], []], theirs: [['Plains', 'Plains']], poison: [8, 4, 9], life: 3, turn: 8 }); s.opp[1].out = s.opp[2].out = 7; s.ld = 1;
  const an = B.analyze(s, 0.6), r = X.stretch(an, run(s, [{ t: 'cast', k: k('Harmonize'), f: 'h' }])); ok(r.loss > 1, String(r.loss));
});
test('nothing costs more than the games you could still win', () => { const s = winning(), an = B.analyze(s, 0.6), r = X.stretch(an, run(s, [{ t: 'end' }])); ok(r.loss <= 10 - B.mean(an.best) + 1e-9, String(r.loss)); });

// ---- the numbers
test('real games have a gentler scale than quiet ones', () => { eq([0, 0.2, 0.9, 2, 2.9, 4.1].map(l => X.score(l, 1)), [100, 92, 70, 45, 31, 19]); eq(X.score(0.9), 37); ok(X.score(99, 1) === 1); });
test('results from before the new scale are shown on it, quiet ones stay', () => {
  const r = (o) => Object.assign({ kind: 'turn', game: 'g', deck: 'fynn', tr: 1, turn: 3, redo: 0, hint: 0, score: 38, loss: 0.867, hand: '', table: '', life: 40, poison: '', at: 1, parts: [] }, o), a = R.fresh(r({ fi: 1 })), b = R.fresh(r({ fi: 0 }));
  eq([a.score, b.score], [X.score(0.867, 1), 38]); eq(R.fresh(r({ fi: 1, loss: undefined })).score, 38); eq(R.summary([r({ fi: 1 })].map(R.fresh)).average, 71); eq(R.fresh(a).score, a.score);
});
test('a hand against real opponents uses the gentler scale too', () => { let n = 0; for (let g = 1; g < 6; g++) { const s = M.newGame('fynn', g, { fight: true }), a = X.hand(s, true), r = a.keep ? X.hand(s, false) : a; if (r.loss > 0) n++; eq(r.score, X.score(r.loss, 1)); } ok(n > 1); });
