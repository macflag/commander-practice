// The coach: no peeking, sensible verdicts, steady scores. Run: node --test tests/
const test = require('node:test'), eq = require('node:assert').deepStrictEqual, ok = require('node:assert').ok;
const { setCr, crOf, arOf, foe, M, C, k, table, id, F } = require('./setup.js'), B = M.BRAIN, X = M.EXPLAIN, P = M.PLAY.fynn, FY = 'Fynn, the Fangbearer', TO = 'Toski, Bearer of Secrets', VO = 'Vorinclex, Monstrous Raider';
const best = (s, e) => { const a = B.analyze(s, e || 1), p = B.path(a.best); return { a, p, text: p.acts.map((x, i) => M.label(p.states[i], x)).join(' > ') }; };
const play = (s, acts) => { const t = M.clone(s), states = []; acts.forEach((a, i) => { states.push(M.clone(t)); if (i < acts.length - 1) M.apply(t, a); }); return { acts, states }; };
const cast = (n, x) => Object.assign({ t: 'cast', k: k(n), f: 'h' }, x), land = n => ({ t: 'land', k: k(n) }), END = { t: 'end' };

test('no peeking: a different order of the unseen cards changes nothing', () => {
  for (let g = 0; g < 6; g++) {
    const s = M.newGame('fynn', g * 71 + 5, { trouble: g & 1 }); M.apply(s, { t: 'keep' }); while (s.turn < 3 + (g % 3)) M.apply(s, P.step(s)); if (s.over) continue;
    const u = M.clone(s), a = u.kb, b = u.lib.length - u.kt, mid = u.lib.slice(a, b).reverse(); u.lib = u.lib.slice(0, a).concat(mid, u.lib.slice(b)); u.rs = 99;
    const x = B.analyze(s, .3), y = B.analyze(u, .3); eq(B.mean(x.best), B.mean(y.best)); eq(B.path(x.best).acts, B.path(y.best).acts);
  }
});
test('hands: no peeking either', () => { const s = M.newGame('fynn', 12, { trouble: 1 }), u = M.clone(s); u.lib.reverse(); eq(B.hand(s, 60).mean, B.hand(u, 60).mean); });
test('cards the player knows about stay where they are', () => { const s = table({ bf: F(1), top: [TO], known: 1 }); for (let i = 0; i < 20; i++) { const t = M.clone(s); M.reshuffleUnseen(t, i); eq(t.lib[t.lib.length - 1], k(TO)); eq(t.lib.length, s.lib.length); } });
test('takes the win when it is there', () => { const s = table({ hand: ['Triumph of the Hordes', 'Harmonize'], bf: [FY, 'Moss Viper', 'Ankle Biter', 'Sedge Scorpion', ...F(4)], poison: [6, 6, 6] }); const b = best(s); ok(/Triumph/.test(b.text), b.text); const t = M.clone(b.a.best.s); M.apply(t, b.a.best.a); ok(t.over > 0); });
test('turn one: a one-mana deathtouch creature', () => { const s = table({ turn: 1, hand: ['Forest', 'Forest', 'War Room', 'Moss Viper', 'Harmonize', TO, 'Hornet Queen'] }); ok(/Play Forest > Cast Moss Viper/.test(best(s).text), best(s).text); });
test('turn two: Fynn, and the first creature attacks', () => { const s = table({ turn: 2, hand: ['Forest', 'Thornweald Archer', 'Harmonize'], bf: ['Moss Viper', 'Forest'] }), t = best(s).text; ok(/Cast Fynn/.test(t) && /Attack: Moss Viper/.test(t), t); });
test('skipping the land drop is called out', () => { const s = table({ turn: 2, hand: ['Forest', 'Harmonize', TO], bf: ['Moss Viper', 'Forest'] }), r = X.stretch(B.analyze(s, 1), play(s, [END])); ok(X.score(r.loss) < 60, String(r.loss)); ok(/land/.test(r.why[0]), r.why.join('|')); });
test('leaving attackers at home is called out', () => { const s = table({ turn: 4, bf: [FY, 'Moss Viper', 'Ankle Biter', ...F(3)] }), r = X.stretch(B.analyze(s, 1), play(s, [END])); ok(r.loss > .3); ok(/could attack/.test(r.why.join(' ')), r.why.join('|')); });
test('the best line itself scores 100, also when typed in a different order', () => {
  const s = table({ turn: 2, hand: ['Forest', 'Thornweald Archer', 'Harmonize'], bf: ['Moss Viper', 'Forest'] }), an = B.analyze(s, 1), at = { t: 'atk', as: [[id(s, 'Moss Viper'), 1]] };
  for (const l of [[land('Forest'), { t: 'cast', k: k(FY), f: 'c' }, at, END], [land('Forest'), { t: 'cast', k: k(FY), f: 'c' }, { t: 'atk', as: [[id(s, 'Moss Viper'), 0]] }, END]]) eq(X.stretch(an, play(s, l)).loss, 0);
});
test('trouble: a protection spell is worth holding mana for, and is used on Fynn', () => {
  const s = table({ ph: 'ot', trouble: 1, turn: 4, hand: ['Snakeskin Veil'], bf: [FY, 'Moss Viper', 'Ankle Biter', 'Sedge Scorpion', ...F(4)] }); s.tax = 2; s.pend.push({ k: 'respond', ev: 'swords', who: 0, tg: id(s, FY) }); const b = best(s); // recasting him would cost six ok(/Snakeskin Veil on Fynn/.test(b.text), b.text);
  const r = X.stretch(b.a, play(s, [{ t: 'ch', v: 'pass' }, { t: 'next' }])); ok(r.loss > .1, String(r.loss));
});
test('hands match the guide: three keeps and three that go back', () => {
  const h = n => { const s = M.newGame('fynn', 4, {}); s.lib = s.lib.concat(s.hand); s.hand = n.map(x => { s.lib.splice(s.lib.indexOf(k(x)), 1); return k(x); }); return s; }, v = (n, kept) => X.hand(h(n), kept);
  const keep = [['Forest', 'Forest', 'Forest', 'Moss Viper', 'Rancor', TO, 'Snakeskin Veil'], ['Forest', 'Forest', 'Fang of Shigeki', 'Sedge Scorpion', 'Noxious Newt', 'Bow of Nylea', 'Beast Within']], back = [['Forest', 'Forest', 'Forest', VO, 'Hornet Queen', 'Tyrranax Rex', 'Contagion Engine'], ['Forest', 'Moss Viper', 'Fang of Shigeki', 'Sedge Scorpion', 'Ankle Biter', 'Tajuru Blightblade', 'Rancor'], ['Moss Viper', 'Fang of Shigeki', 'Sedge Scorpion', 'Ankle Biter', 'Tajuru Blightblade', 'Rancor', 'Sol Ring']];
  keep.forEach(n => { ok(v(n, true).score === 100, n.join()); ok(v(n, false).score < 97 || v(n, false).close, n.join()); }); back.forEach(n => { ok(v(n, true).score < 75, n.join() + v(n, true).score); ok(v(n, false).score === 100, n.join()); });
});
test('scores fall as the loss grows, and never leave 1 to 100', () => { let last = 101; for (const l of [0, .05, .1, .3, .6, 1, 2, 5, 20]) { const s = X.score(l); ok(s <= last && s >= 1 && s <= 100); last = s; } eq(X.score(0), 100); });
test('asking twice gives the same rating', () => { const s = table({ turn: 3, hand: ['Forest', 'Evolution Sage', 'Rancor'], bf: [FY, 'Glistener Elf', ...F(2)] }), r = () => X.stretch(B.analyze(s, 1), play(s, [land('Forest'), END])); eq(r(), r()); });
test('after four new hands Keep is the only choice left, so it never costs anything', () => {
  let was = 0; for (const d of ['fynn', 'pantlaza', 'kefnet']) for (let g = 1; g < 9; g++) { const s = M.newGame(d, g * 131, { fight: true }); s.mul = 4; const r = M.EXPLAIN.hand(M.clone(s), true); eq([r.keep, r.score, r.loss], [true, 100, 0], d + ' ' + g); s.mul = 3; if (M.EXPLAIN.hand(M.clone(s), true).score < 100) was++; } ok(was > 0, 'before that, keeping a bad hand still costs something');
});
