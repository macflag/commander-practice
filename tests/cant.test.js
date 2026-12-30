// Why something can't be used right now: every ability and every card in the three decks has to be able to say.
const test = require('node:test'), { ok, equal: eq } = require('node:assert').strict, fs = require('fs'), path = require('path');
const { real, table, M, C, k, id, F } = require('./setup.js'), X = M.CANT, T = n => [n, { tp: 1 }], I = n => Array(n).fill('Island'), G5 = ['Command Tower', 'Jungle Shrine', 'Exotic Orchard', 'Jetmir\'s Garden', 'Stomping Ground'];
const FY = 'Fynn, the Fangbearer', PAN = 'Pantlaza, Sun-Favored', KEF = 'God-Eternal Kefnet', cre = [['Spirit'], [], []], none = [[], [], []];
const S = o => real(Object.assign({ foes: cre }, o)), PD = o => S(Object.assign({ deck: 'pantlaza' }, o)), KD = o => S(Object.assign({ deck: 'kefnet' }, o));
const on = (s, n) => X.table(s, s.bf.find(p => p.k === k(n))).map(x => x.n + ': ' + x.why).join(' | '), hand = (s, n, f) => X.hand(s, k(n), f || 'h').map(x => (x.n ? x.n + ': ' : '') + x.why).join(' | ');
const says = (name, got, want) => test(name, () => { const g = got(); if (want instanceof RegExp) ok(want.test(g), g); else eq(g, want); });

// ---- Fynn's deck, on the table
says('Pendelhaven with no 1/1', () => on(S({ bf: [FY, 'Tyrranax Rex', 'Pendelhaven', ...F(2)] }), 'Pendelhaven'), '+1/+2: you have no 1/1 creature in play.');
says('Pendelhaven with one', () => on(S({ bf: ['Radioactive Spider', 'Pendelhaven'] }), 'Pendelhaven'), '');
says('Pendelhaven, tapped', () => on(S({ bf: ['Radioactive Spider', T('Pendelhaven')] }), 'Pendelhaven'), '+1/+2: it\'s already tapped.');
says('War Room: its own mana doesn\'t count', () => on(S({ bf: ['War Room', ...F(2)] }), 'War Room'), 'draw a card: costs 3 mana besides its own. You have 2.');
says('War Room, enough', () => on(S({ bf: ['War Room', ...F(3)] }), 'War Room'), '');
says('War Room at one life', () => on(S({ bf: ['War Room', ...F(3)], life: 1 }), 'War Room'), 'draw a card: it takes 1 life, and you\'d have none left.');
says('Command Beacon with Fynn in play', () => on(S({ bf: [FY, 'Command Beacon'] }), 'Command Beacon'), 'put Fynn in your hand: Fynn is already in play.');
says('Command Beacon with Fynn in hand', () => { const s = S({ bf: ['Command Beacon'] }); s.cz = 0; s.hand.push(k(FY)); return on(s, 'Command Beacon'); }, 'put Fynn in your hand: Fynn is already in your hand.');
says('Access Tunnel: nobody small enough', () => on(S({ bf: ['Tyrranax Rex', 'Access Tunnel', ...F(3)] }), 'Access Tunnel'), 'a creature can\'t be blocked: you have no creature with 3 power or less.');
says('Rogue\'s Passage with no creature', () => on(S({ bf: ['Rogue\'s Passage', ...F(4)] }), 'Rogue\'s Passage'), 'a creature can\'t be blocked: you have no creature in play.');
says('Rogue\'s Passage in a quiet game', () => on(table({ bf: [FY, 'Rogue\'s Passage', ...F(4)] }), 'Rogue\'s Passage'), 'a creature can\'t be blocked: nobody blocks in a quiet game.');
says('Inkmoth Nexus twice', () => { const s = S({ bf: ['Inkmoth Nexus', ...F(3)] }); M.apply(s, M.legal(s).find(a => a.t === 'ab')); return on(s, 'Inkmoth Nexus'); }, 'become a 1/1 with infect: it\'s already a creature this turn.');
says('Lair of the Hydra needs at least two', () => on(S({ bf: ['Lair of the Hydra', 'Forest'] }), 'Lair of the Hydra'), 'become an X/X creature: costs 2 mana or more besides its own. You have 1.');
says('Saryth with nothing tapped', () => on(S({ bf: ['Saryth, the Viper\'s Fang', ...F(2)] }), 'Saryth, the Viper\'s Fang'), 'untap: none of your other creatures or lands is tapped.');
says('Sword with nobody to carry it', () => on(S({ bf: ['Sword of Truth and Justice', ...F(2)] }), 'Sword of Truth and Justice'), 'equip: you have no creature in play.');
says('Sword on the only creature', () => { const s = S({ bf: [FY, 'Sword of Truth and Justice', ...F(2)] }); s.bf[1].at = s.bf[0].i; return on(s, 'Sword of Truth and Justice'); }, 'equip: it\'s already on your only creature.');
says('Sword after your turn', () => { const s = S({ bf: [FY, 'Sword of Truth and Justice', ...F(2)] }); s.ph = 'ot'; s.oi = 0; return on(s, 'Sword of Truth and Justice'); }, 'equip: only on your own turn, before or after attacking.');
says('Longbow on nobody', () => on(S({ bf: [FY, 'Viridian Longbow', ...F(3)] }), 'Viridian Longbow'), 'deal 1 damage: put it on a creature first.');
says('Longbow on a tapped creature', () => { const s = S({ bf: [T(FY), 'Moss Viper', 'Viridian Longbow', ...F(3)] }); s.bf[2].at = s.bf[0].i; return on(s, 'Viridian Longbow'); }, 'deal 1 damage: Fynn is tapped.');
says('Longbow on a new creature', () => { const s = S({ bf: [[FY, { sk: 1 }], 'Moss Viper', 'Viridian Longbow', ...F(3)] }); s.bf[2].at = s.bf[0].i; return on(s, 'Viridian Longbow'); }, 'deal 1 damage: Fynn is new this turn.');
says('Bow of Nylea: the choices that are missing', () => on(S({ bf: ['Bow of Nylea', ...F(2)] }), 'Bow of Nylea'), '+1/+1 counter: you have no creature in play. | cards from your graveyard go to the bottom: your graveyard is empty.');
says('Cankerbloom with nothing to destroy', () => on(S({ bf: ['Cankerbloom', 'Forest'] }), 'Cankerbloom'), 'destroy an artifact or enchantment: nobody has one it can aim at.');
says('Contagion Engine without the mana', () => on(S({ bf: ['Contagion Engine', ...F(3)] }), 'Contagion Engine'), 'proliferate twice: costs 4. You have 3 mana.');
says('a new creature with a tap ability', () => on(S({ bf: [['Saryth, the Viper\'s Fang', { sk: 1 }], T('Forest'), 'Forest'] }), 'Saryth, the Viper\'s Fang'), 'untap: it\'s new this turn.');
// ---- Fynn's deck, in the hand
says('Boseiju with nothing to hit', () => hand(S({ bf: F(2), hand: ['Boseiju, Who Endures'], foes: none }), 'Boseiju, Who Endures'), /from your hand, destroy an opponent's artifact: nobody has an artifact, an enchantment or a special land/);
says('Wasteland Viper before the attack', () => hand(S({ bf: [FY, 'Forest'], hand: ['Wasteland Viper'] }), 'Wasteland Viper'), 'from your hand, +1/+2 and deathtouch: only while your creatures are attacking.');
says('Infectious Bite: they have nobody', () => hand(S({ bf: [FY, ...F(2)], hand: ['Infectious Bite'], foes: none }), 'Infectious Bite'), 'Nobody has a creature it can aim at.');
says('Infectious Bite: you have nobody', () => hand(S({ bf: F(2), hand: ['Infectious Bite'] }), 'Infectious Bite'), 'You have no creature in play.');
says('Rancor with no creature', () => hand(S({ bf: F(1), hand: ['Rancor'] }), 'Rancor'), 'You have no creature in play.');
says('Unnatural Restoration, empty graveyard', () => hand(S({ bf: F(2), hand: ['Unnatural Restoration'] }), 'Unnatural Restoration'), 'Nothing in your graveyard can come back.');
says('Smell Fear: no fight', () => hand(S({ bf: [FY, ...F(2)], hand: ['Smell Fear'], foes: none }), 'Smell Fear'), 'fight: nobody has a creature it can aim at.');
says('the wrong color, on the table', () => on(PD({ bf: ['Zacama, Primal Calamity', 'Command Tower', 'Sol Ring'].slice(0, 1).concat(['Forest', 'Forest', 'Forest']), foes: [['Spirit', 'Sol Ring'], [], []] }), 'Zacama, Primal Calamity').split(' | ')[0], '3 damage to a creature: it needs red mana, and you can\'t make any.');
says('the wrong color, in the hand', () => hand(S({ bf: ['Access Tunnel', 'Rogue\'s Passage', 'Forest'], hand: ['Harmonize'] }), 'Harmonize'), 'Costs 4. You have 3 mana.');
says('too little of one color', () => hand(KD({ bf: ['Sol Ring', 'Island'], hand: ['Archmage Emeritus'] }), 'Archmage Emeritus'), /Costs 4\. You have 3 mana\.|It needs two blue mana, and you can make one\./);
says('two blue with one Island', () => hand(KD({ bf: ['Sol Ring', 'Mind Stone', 'Island'], hand: ['Archmage Emeritus'] }), 'Archmage Emeritus'), 'It needs two blue mana, and you can make one.');
says('two colors, one land for both', () => on(PD({ bf: [PAN, 'Kessig Wolf Run', 'Stomping Ground', 'Forest'] }), 'Kessig Wolf Run'), '');
says('two colors from the same land', () => hand(PD({ bf: ['Stomping Ground', 'Sol Ring', 'Mosswort Bridge'].slice(0, 2).concat(['Command Beacon'].slice(1)), hand: ['Rhythm of the Wild'] }), 'Rhythm of the Wild'), 'It needs red and green mana, and one card would have to make both.');
says('no green at all', () => hand(S({ bf: ['Access Tunnel'], hand: ['Moss Viper'] }), 'Moss Viper'), 'It needs green mana, and you can\'t make any.');
says('Alrund\'s Epiphany for later', () => hand(KD({ bf: I(1), hand: ['Alrund\'s Epiphany'] }), 'Alrund\'s Epiphany'), 'Costs 7. You have 1 mana. | from your hand, set it aside for later: costs 2. You have 1 mana.');
says('too expensive', () => hand(S({ bf: F(2), hand: ['Harmonize'] }), 'Harmonize'), 'Costs 4. You have 2 mana.');
// ---- Pantlaza's deck
says('Mosswort Bridge with nothing under it', () => on(PD({ bf: [PAN, 'Mosswort Bridge', ...G5] }), 'Mosswort Bridge'), 'play the hidden card: nothing is hidden under it.');
says('Mosswort Bridge: not enough power', () => { const s = PD({ bf: [PAN, 'Mosswort Bridge', ...G5] }); s.bf[1].im = [k('Path to Exile')]; return on(s, 'Mosswort Bridge'); }, 'play the hidden card: your creatures need 10 power in total. You have 4.');
says('Otepec Huntmaster: nobody needs haste', () => on(PD({ bf: ['Otepec Huntmaster', PAN] }), 'Otepec Huntmaster'), 'haste: you have no Dinosaur that\'s new this turn.');
says('Thrashing Brontodon with nothing to destroy', () => on(PD({ bf: ['Thrashing Brontodon', ...G5] }), 'Thrashing Brontodon'), 'destroy an artifact or enchantment: nobody has one it can aim at.');
says('Akroma\'s Will without Pantlaza', () => hand(PD({ bf: ['Ripjaw Raptor', ...G5], hand: ['Akroma\'s Will'] }), 'Akroma\'s Will'), 'both: only while Pantlaza is in play.');
says('Swords to Plowshares with nobody around', () => hand(PD({ bf: G5, hand: ['Swords to Plowshares'], foes: none }), 'Swords to Plowshares'), 'Nobody has a creature it can aim at.');
says('Chandra\'s Ignition with no creature', () => hand(PD({ bf: G5, hand: ['Chandra\'s Ignition'] }), 'Chandra\'s Ignition'), 'You have no creature it can aim at.');
says('Trumpeting Carnosaur from the hand, nobody to hit', () => hand(PD({ bf: G5.slice(0, 4), hand: ['Trumpeting Carnosaur'], foes: none }), 'Trumpeting Carnosaur'), /from your hand, 3 damage to a creature: nobody has a creature it can aim at\./);
says('Etali: too expensive both ways', () => on(PD({ bf: ['Etali, Primal Conqueror', ...G5] }), 'Etali, Primal Conqueror'), 'transform: costs 10. You have 5 mana. | transform, paying 2 life instead of green: costs 9. You have 5 mana.');
// ---- Kefnet's deck
says('Academy Ruins with no artifact in the graveyard', () => on(KD({ bf: ['Academy Ruins', ...I(3)] }), 'Academy Ruins'), 'an artifact goes back on top: you have no artifact in your graveyard.');
says('Isochron Scepter with nothing under it', () => on(KD({ bf: ['Isochron Scepter', ...I(3)] }), 'Isochron Scepter'), 'cast a copy of its instant: it has no instant under it.');
says('Isochron Scepter with a counterspell', () => { const s = KD({ bf: ['Isochron Scepter', ...I(3)] }); s.bf[0].im = [k('Counterspell')]; return on(s, 'Isochron Scepter'); }, /cast a copy of Counterspell: it needs a spell to stop/);
says('Jace twice', () => { const s = KD({ bf: [['Jace, the Mind Sculptor', { n: 3, st: 1 }], ...I(3)] }); return on(s, 'Jace, the Mind Sculptor'); }, '0: draw three, put two back: you\'ve already used Jace this turn. | +2: look at your top card: you\'ve already used Jace this turn. | −1: return a creature: you\'ve already used Jace this turn.');
says('Panoptic Mirror with no spell', () => on(KD({ bf: ['Panoptic Mirror', ...I(5)], hand: ['Mind Stone'] }), 'Panoptic Mirror'), 'store a spell: you have no instant or sorcery in your hand.');
says('Panoptic Mirror: too expensive', () => on(KD({ bf: ['Panoptic Mirror', ...I(2)], hand: ['Walk the Aeons'] }), 'Panoptic Mirror'), 'store a spell: the cheapest one in your hand costs 6. You have 2 mana.');
says('a counterspell on your own turn', () => hand(KD({ bf: I(3), hand: ['Counterspell'] }), 'Counterspell'), 'It needs a spell to stop. Nobody has cast one.');
says('Cyclonic Rift: only the small one', () => hand(KD({ bf: I(3), hand: ['Cyclonic Rift'] }), 'Cyclonic Rift'), 'on everything: costs 7. You have 3 mana.');
says('Walk the Aeons without three Islands', () => hand(KD({ bf: ['Sol Ring', 'Ancient Tomb', ...I(2)], hand: ['Walk the Aeons'] }), 'Walk the Aeons'), /sacrifice three Islands to get it back: you have 2 Islands\./);
says('Karn\'s Temporal Sundering without a legend', () => hand(KD({ bf: I(6), hand: ['Karn\'s Temporal Sundering'] }), 'Karn\'s Temporal Sundering'), 'You need a legendary creature or planeswalker in play, like Kefnet or Jace.');
says('Whir of Invention counts X', () => hand(KD({ bf: I(3), hand: ['Whir of Invention'] }), 'Whir of Invention'), 'Costs 4 or more. You have 3 mana.');

// ---- nothing is left without a reason, and nothing usable gets one
test('every ability in the three decks can say why it can\'t be used', () => { for (const d in M.DECKS) for (const c of M.uniq(M.DECKS[d].list.concat([M.DECKS[d].cmd]))) (C[c].ab || []).forEach((a, i) => { if (a.opts || a.ok) ok(X.knows(c, i), C[c].n + ' #' + i); }); });
for (const deck of ['fynn', 'pantlaza', 'kefnet']) for (const fight of [1, 0]) test('random games, ' + deck + (fight ? ', real opponents' : ', quiet'), () => {
  let seen = 0; const vague = /nothing to aim it at yet|right colors|undefined|NaN|null/; const stop = Date.now() + 5000;
  for (let g = 0; g < 400 && Date.now() < stop; g++) { const s = M.newGame(deck, g * 7919 + 11 + fight, { fight, trouble: g & 1 }); let r = g + 3; const rnd = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; };
    for (let n = 0; n < 160 && !s.over; n++) { const L = M.legal(s);
      if (!s.pend.length && ['m1', 'm2', 'ot', 'cb'].includes(s.ph)) {
        s.bf.forEach(p => { const w = X.table(s, p); (C[p.k].ab || []).forEach((a, i) => { if (s.ph === 'cb' && C[p.k].engine) return; const can = L.some(q => q.t === 'ab' && q.p === p.i && q.a === i), no = w.filter(z => z.i === i && !z.part); eq(no.length, can ? 0 : 1, C[p.k].n + ' #' + i + ' in ' + s.ph + ': ' + JSON.stringify(w)); if (!can) { seen++; ok(!vague.test(no[0].why) && no[0].why.length > 9, C[p.k].n + ': ' + no[0].why); } }); });
        M.uniq(s.hand).forEach(c => { if (C[c].ty & 1 && !C[c].hab) return; const w = X.hand(s, c, 'h'), can = L.some(q => (q.t === 'cast' || q.t === 'land') && q.k === c && (q.f === 'h' || q.t === 'land')), no = w.filter(z => !z.n); eq(no.length, can ? 0 : 1, C[c].n + ' in ' + s.ph + ': ' + JSON.stringify(w)); w.forEach(z => ok(!vague.test(z.why), C[c].n + ': ' + z.why)); if (C[c].hab) { const ch = L.some(q => q.t === 'hab' && q.k === c); eq(w.filter(z => z.hab).length, ch ? 0 : 1, C[c].n + ' from the hand in ' + s.ph); } if (!can) seen++; });
      }
      let a = rnd() < 0.5 ? L[Math.floor(rnd() * L.length)] : M.PLAY[deck].step(s); if (a.t === 'atk' || a.t === 'claim') a = M.PLAY[deck].step(s); M.apply(s, a); } }
  ok(seen > 500, String(seen));
});
test('the app can load it: in the page and in the saved copy', () => { const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); ok(R('index.html').includes('src="cant.js"')); ok(R('sw.js').includes("'cant.js'")); });
