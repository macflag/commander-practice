// Cards that joined the Fynn deck after the app was made, and what they replaced.
// They have a file of their own, loaded after every other card, because saved games and results know a card by its number:
// a card added in the middle would turn old ones into something else. For the same reason a card that leaves keeps its place in fynn.js.
'use strict';
(function (M) {
  var K = M.KW, C = M.CARDS, add = M.add; function k(n) { return M.K[n]; }
  M.FILT.greencr = function (d) { return (d.ty & 2) && (d.col & 16); };

  add('Phyrexian Wurm', '', 'Token Creature — Phyrexian Wurm', '6/6', { tok: 1, kw: K.TR, tox: 1, tx: 'A 6/6 with trample and toxic 1: a hit gives one poison.' }).col = 16;
  add('Hit-Monkey', '{3}{G}', 'Legendary Creature — Monkey Assassin', '3/3', { nocounter: 1, kw: K.DT | K.HA | K.REACH | K.VI | K.HEX, tx: 'Deathtouch, haste, reach and vigilance. Opponents can\'t target it or counter it.', why: 'It attacks the turn it arrives, stays untapped to block, and they can\'t aim at it.' });
  add('Mugato', '{3}{G}{G}', 'Creature — Ape Beast', '6/6', { kw: K.DT | K.REACH | K.VI, tx: 'Deathtouch, reach and vigilance, so attacking doesn\'t tap it.', why: 'A big attacker that can still block.' });
  add('Champion of Lambholt', '{1}{G}{G}', 'Creature — Human Warrior', '1/1', {
    smallNo: 1, tx: 'Gets a +1/+1 counter whenever another creature of yours enters. Creatures with less power than it can\'t block your creatures.', why: 'Every creature you play after it makes your whole team harder to block.',
    onEnter: function (s, w, p) { if (p !== w) M.addC(s, w, 1); }
  });
  add('Glistening Sphere', '{3}', 'Artifact', '', {
    mana: ['WUBRG'], keep: -1, manaNow: function (s) { return [31, s.opp.some(function (o) { return !o.out && o.p >= 3; }) ? 3 : 1]; }, tapped: function () { return true; }, proBy: function () { return 1; }, etb: function (s) { M.proliferate(s); },
    tx: 'Enters tapped and proliferates. Taps for one mana of any color, or three once an opponent has three poison.', why: 'More poison now, and extra mana every turn from now on.'
  });
  add('Green Sun\'s Zenith', '{X}{G}', 'Sorcery', '', {
    home: 1, opts: function (s) { var top = 0, o = []; s.lib.forEach(function (c) { if (M.FILT.greencr(C[c])) top = Math.max(top, C[c].c.tot); }); for (var x = 1; x <= Math.max(1, top); x++) o.push({ x: x }); return o; }, // paying for more than the biggest one is a waste
    tx: 'Find a green creature costing X or less and put it straight into play. Then this goes back into your library.', why: 'The green creature you need most, straight into play.',
    run: function (s, a) { M.search(s, { to: 'bf', left: 1, ok: 'greencr', max: a.x | 0, ask: 'Green Sun\'s Zenith: which green creature goes into play?' }); }
  });
  add('Wurmquake', '{4}{G}{G}', 'Sorcery', '', {
    tx: 'A 6/6 Wurm with trample and toxic 1, and one more for each opponent with three poison or more. Casting it again from your graveyard, for ten, is left out.', why: 'Up to four 6/6 tramplers from one card.',
    run: function (s) { var l = [k('Phyrexian Wurm')]; s.opp.forEach(function (o) { if (!o.out && o.p >= 3) l.push(k('Phyrexian Wurm')); }); M.enter(s, l); }
  });

  // ---- the swaps: [out, in]
  var list = M.DECKS.fynn.list; [
    ['Sylvan Library', 'Green Sun\'s Zenith'], ['Swiftfoot Boots', 'Glistening Sphere'], ['Ichorspit Basilisk', 'Champion of Lambholt'], ['Sword of Truth and Justice', 'Mugato'], ['Viridian Longbow', 'Hit-Monkey'], ['Dolmen Gate', 'Wurmquake']
  ].forEach(function (x) { var i = list.indexOf(k(x[0])); if (i < 0 || k(x[1]) === undefined) throw new Error('can\'t swap ' + x.join(' for ')); list[i] = k(x[1]); });
})(typeof globalThis !== 'undefined' ? globalThis.MTG : self.MTG);
