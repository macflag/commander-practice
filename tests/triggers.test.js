// Every way to cast a spell and every way a creature can enter, against every card that watches for it.
const test = require('node:test'), { setCr, crOf, arOf, foe, M, C, k, table, id, has, inHand, F, cast } = require('./setup.js'), { ok, deepEqual: eq } = require('node:assert').strict;
const KEF = 'God-Eternal Kefnet', PAN = 'Pantlaza, Sun-Favored', I = n => Array(n).fill('Island'), P = (s, n) => s.bf.find(p => p.k === k(n));
const lift = (s, n) => { const i = s.lib.indexOf(k(n)); if (i < 0) throw Error(n + ' not in library'); s.lib.splice(i, 1); return k(n); };
/* Answer every question: how(e, choices) picks, or the default does. Counts what was asked. */
function settle(s, how) { const asked = []; for (let q = 0; s.pend.length && q < 120; q++) { const e = s.pend[0], L = M.legal(s); asked.push(e.k + (e.i ? ':' + e.i : '')); M.apply(s, (how && how(e, L, s)) || L.find(a => ['no', 'n', 'none', 'pass', 'let'].includes(a.v)) || L[0]); } return asked; }

// ---- casting, in the Kefnet deck
const WATCH = ['Archmage Emeritus', 'Shark Typhoon', 'Hullbreaker Horror'], rows = {
  'from hand': [{ hand: ['Opt'] }, s => cast(s, 'Opt'), null, [1, [1], 1]],
  'a creature from hand': [{ hand: ['Tribute Mage'] }, s => cast(s, 'Tribute Mage'), null, [0, [], 1]],
  'an artifact from hand': [{ hand: ['Mind Stone'] }, s => cast(s, 'Mind Stone'), null, [0, [2], 1]],
  'the commander': [{}, s => M.apply(s, { t: 'cast', k: k(KEF), f: 'c' }), null, [0, [], 1]],
  'Kefnet\'s copy': [{ bf: [KEF], ph: 'ot', top: ['Time Warp'] }, s => M.apply(s, { t: 'next' }), (e, L) => e.k === 'kef' && L[0], [1, [5], 1]],
  'miracle': [{ ph: 'ot', top: ['Temporal Mastery'] }, s => M.apply(s, { t: 'next' }), (e, L) => e.k === 'kef' && L[0], [1, [7], 1]],
  'Isochron Scepter': [{ bf: ['Isochron Scepter'], im: ['Isochron Scepter', 'Opt'] }, s => M.apply(s, { t: 'ab', p: id(s, 'Isochron Scepter'), a: 0 }), null, [1, [1], 1]],
  'Panoptic Mirror': [{ bf: ['Panoptic Mirror'], im: ['Panoptic Mirror', 'Time Warp'], ph: 'ot' }, s => M.apply(s, { t: 'next' }), (e, L) => e.k === 'mirror' && L.find(a => a.v === 'cast'), [1, [5], 1]],
  'Dream Halls': [{ bf: ['Dream Halls'], hand: ['Time Warp', 'Opt'] }, s => cast(s, 'Time Warp', { dh: k('Opt') }), null, [1, [5], 1]],
  'foretold': [{ fore: 'Alrund\'s Epiphany' }, s => M.apply(s, { t: 'cast', k: k('Alrund\'s Epiphany'), f: 'f' }), null, [1, [7], 1]],
  'Narset\'s Reversal on your own spell': [{ hand: ['Time Warp', 'Narset\'s Reversal'] }, s => cast(s, 'Time Warp'), (e, L) => e.k === 'stack' && L.find(a => a.v === 'rev'), [3, [2, 5], 2]],
  'the Scepter\'s Reversal on your own spell': [{ hand: ['Time Warp'], bf: ['Isochron Scepter'], im: ['Isochron Scepter', 'Narset\'s Reversal'] }, s => cast(s, 'Time Warp'), (e, L) => e.k === 'stack' && L.find(a => a.v === 'scep'), [3, [2, 5], 2]],
  'a counterspell': [{ hand: ['Counterspell'], bf: [KEF], hit: 'Swords to Plowshares' }, s => M.apply(s, M.legal(s).find(a => a.act && a.act.k === k('Counterspell'))), null, [1, [2], 1]],
  'Narset\'s Reversal on theirs': [{ hand: ['Narset\'s Reversal'], bf: [KEF], cr: [1, 1, 1], hit: 'Swords to Plowshares' }, s => M.apply(s, M.legal(s).find(a => a.act && a.act.k === k('Narset\'s Reversal'))), null, [2, [2], 1]],
  'the Scepter\'s counterspell': [{ bf: [KEF, 'Isochron Scepter'], im: ['Isochron Scepter', 'Swan Song'], hit: 'Terminate' }, s => M.apply(s, M.legal(s).find(a => a.act && a.act.t === 'ab' && a.act.stop)), null, [1, [1], 1]],
  'Whir of Invention, X counts for the Shark': [{ hand: ['Whir of Invention'] }, s => cast(s, 'Whir of Invention', { x: 2, h: 0 }), null, [1, [5], 1]]
};
for (const [name, [set, go, how, want]] of Object.entries(rows)) test('cast: ' + name, () => {
  const s = table({ deck: 'kefnet', turn: 6, ph: set.ph, hand: set.hand, top: set.top, cr: set.cr, bf: [...WATCH, ...(set.bf || []), ...I(9)] }); if (set.im) P(s, set.im[0]).im = [lift(s, set.im[1])]; if (set.fore) s.fore = [[lift(s, set.fore), 1]];
  if (set.hit) { const q = M.SPELLS.findIndex(x => x.n === set.hit); s.ph = 'ot'; s.sp = 1 << q; s.pend.push({ k: 'respond', ev: 'spot', sp: q, who: M.SPELLS[q].who, tg: id(s, KEF) }); }
  s.log = []; go(s); const asked = settle(s, how), sharks = s.bf.filter(p => p.k === k('Shark')).map(p => p.sz).sort(); eq([s.log.filter(t => /\(Archmage/.test(t)).length, sharks, asked.filter(t => /^horror/.test(t)).length], want); eq(M.count(s), 100);
});

// ---- entering, in the Pantlaza deck
const RJ = 'Ripjaw Raptor', L5 = ['Command Tower', 'Jungle Shrine', 'Exotic Orchard', 'Jetmir\'s Garden', 'Stomping Ground', 'Temple Garden', 'Sacred Foundry', 'Cinder Glade', 'Canopy Vista'], yes = (e, L) => e.k === 'offer' && L.find(a => a.v === 'cast'), ways = {
  'cast from hand': [{ hand: [RJ] }, s => cast(s, RJ)],
  'cast from exile with Bonehoard Dracosaur': [{ imp: RJ }, s => M.apply(s, { t: 'cast', k: k(RJ), f: 'e' })],
  'Ghalta, Stampede Tyrant': [{ hand: [RJ] }, s => M.enter(s, [lift(s, 'Ghalta, Stampede Tyrant')]) && M.apply(s, { t: 'tap', p: id(s, 'Command Tower') }), (e, L) => e.k === 'stamp' && L.find(a => a.v === 'all')],
  'Gishath': [{ bf: ['Gishath, Sun\'s Avatar'], top: [RJ] }, s => { M.apply(s, { t: 'atk', as: [[id(s, 'Gishath, Sun\'s Avatar'), 0]] }); if (s.ph === 'cb') M.apply(s, { t: 'dmg' }); }],
  'Lurking Predators': [{ bf: ['Lurking Predators'], top: [RJ] }, s => M.apply(s, { t: 'end' })],
  'Descendants\' Path': [{ bf: ['Descendants\' Path'], top: [RJ], ph: 'ot' }, s => M.apply(s, { t: 'next' }), yes],
  'discover': [{ top: [RJ] }, s => { M.discover(s, 5); M.apply(s, { t: 'tap', p: id(s, 'Command Tower') }); }, yes],
  'Mosswort Bridge': [{ bf: ['Mosswort Bridge'], im: RJ }, s => M.apply(s, { t: 'ab', p: id(s, 'Mosswort Bridge'), a: 0 }), yes],
  'Etali, Primal Storm': [{ bf: ['Etali, Primal Storm'], top: [RJ] }, s => M.apply(s, { t: 'atk', as: [[id(s, 'Etali, Primal Storm'), 0]] }), yes]
};
for (const [name, [set, go, how]] of Object.entries(ways)) test('enter: ' + name, () => {
  const s = table({ deck: 'pantlaza', turn: 6, ph: set.ph, hand: set.hand, top: set.top, known: set.top ? 1 : 0, bf: [PAN, 'The Great Henge', 'Garruk\'s Uprising', 'Vaultborn Tyrant', 'Rhythm of the Wild', ...(set.bf || []), ...L5] }); if (set.im) P(s, 'Mosswort Bridge').im = [lift(s, set.im)]; if (set.imp) s.imp = [lift(s, set.imp)];
  s.log = []; const was = s.bf.map(p => p.i); go(s); let mine = null; const asked = settle(s, (e, L, z) => { const p = P(z, RJ); if (p && !mine) mine = p.i; return how && how(e, L); }), p = P(s, RJ); ok(p && !was.includes(p.i), 'it entered');
  ok(asked.includes('riot:' + p.i), 'riot'); ok(asked.includes('pant:' + p.i), 'Pantlaza'); ok(p.c >= 1, 'the Henge\'s counter'); const n = s.bf.filter(q => !was.includes(q.i) && M.isCreature(q) && M.real(q)).length, big = s.bf.filter(q => !was.includes(q.i) && M.isCreature(q) && (C[q.k].p || 0) >= 4).length;
  eq(s.log.filter(t => /\(The Great Henge/.test(t)).length, n, 'Henge cards'); eq(s.log.filter(t => /\(Garruk/.test(t)).length >= big, true, 'Uprising cards'); eq(s.log.filter(t => /\(Vaultborn/.test(t)).length >= big, true, 'Tyrant cards'); eq(M.count(s), 100);
});
test('enter: a token gets Pantlaza and nothing meant for real cards', () => { const s = table({ deck: 'pantlaza', turn: 6, hand: ['Regisaur Alpha'], bf: [PAN, 'The Great Henge', 'Garruk\'s Uprising', 'Rhythm of the Wild', ...L5] }); s.log = []; cast(s, 'Regisaur Alpha'); const asked = settle(s), t = P(s, 'Trampling Dinosaur'); ok(asked.includes('pant:' + t.i)); ok(!asked.includes('riot:' + t.i)); eq(t.c, 0); eq(s.log.filter(x => /\(The Great Henge/.test(x)).length, 1); eq(s.log.filter(x => /\(Garruk/.test(x)).length, 1); });

// ---- damage to your own Dinosaurs, in the Pantlaza deck
const hurt = { 'Blasphemous Act': s => cast(s, 'Blasphemous Act'), 'Chandra\'s Ignition': s => cast(s, 'Chandra\'s Ignition', { tg: id(s, 'Vaultborn Tyrant') }), 'Zacama': s => M.apply(s, { t: 'ab', p: id(s, 'Zacama, Primal Calamity'), a: 0, tg: id(s, RJ) }), 'Trumpeting Carnosaur from hand': s => M.apply(s, { t: 'hab', k: k('Trumpeting Carnosaur'), tg: id(s, RJ) }) };
for (const [name, go] of Object.entries(hurt)) test('damage: ' + name, () => { const s = table({ deck: 'pantlaza', turn: 8, hand: ['Blasphemous Act', 'Chandra\'s Ignition', 'Trumpeting Carnosaur'], bf: [RJ, 'Ranging Raptors', 'Polyraptor', 'Wrathful Raptors', 'Vaultborn Tyrant', 'Zacama, Primal Calamity', ...L5] }); s.log = []; const all = !/Zacama|Carnosaur/.test(name), dinos = s.bf.filter(M.isDino).length; go(s); const asked = settle(s); eq(s.log.filter(t => /\(Ripjaw/.test(t)).length, 1); eq(asked.filter(t => /^burn/.test(t)).length, all ? dinos - (name[0] === 'C' ? 1 : 0) : 1); eq(s.bf.filter(p => p.k === k('Polyraptor') && M.isTok(p)).length, all ? 1 : 0); eq(M.count(s), 100); });
