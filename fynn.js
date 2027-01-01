// Every card in the Fynn deck: what it does, a short plain summary (tx) and why you'd play it (why).
'use strict';
if (typeof require !== 'undefined' && typeof MTG === 'undefined') { require('./engine.js'); require('./common.js'); }
(function (M) {
  var K = M.KW, C = M.CARDS, add = M.add;
  function crs(s) { return M.myCreatures(s); }
  function mine(s) { return crs(s).map(function (p) { return { tg: p.i }; }); }
  function k(n) { return M.K[n]; }
  function oppsWith(s, f) { var r = []; s.opp.forEach(function (o, i) { if (!o.out && f(o)) r.push(i); }); return r; }
  function fights(s) { return !!s.fi; } function slip(s, p, a) { var c = M.byId(s, a.tg); if (c) c.kw |= K.UNB; }
  function theirs(s) { return M.refs(s, M.isCreature); }
  function gear(s) { return M.refs(s, M.isAE).map(function (x) { return { tg: x }; }); }
  function equip(m) { return { n: 'equip', m: m, sorc: 1, opts: function (s, p) { return crs(s).filter(function (c) { return c.i !== p.at && c.i !== p.i; }).map(function (c) { return { tg: c.i }; }); }, run: function (s, p, a) { p.at = a.tg; M.fall(s); } }; }
  function dt(n, cost, sub, pt, x) { x = x || {}; x.kw = (x.kw || 0) | K.DT; return add(n, cost, 'Creature — ' + sub, pt, x); }
  function search(s, to, n, ask, ok) { M.search(s, { to: to, left: n, ask: ask, ok: ok }); }

  // ---- questions these cards ask
  M.PEND.druid = {
    proBy: function (a) { return a.v ? 1 : 0; },
    ask: function () { return 'Pollenbright Druid entered. Choose one.'; },
    opts: function (s) { return [{ v: 'p' }].concat(mine(s)); },
    go: function (s, e, a) { if (a.v) M.proliferate(s); else { M.addC(s, M.byId(s, a.tg), 1); M.say(s, '+1/+1 counter on ' + C[M.byId(s, a.tg).k].n + '.'); } },
    lab: function (s, e, a) { return a.v ? 'Proliferate' : '+1/+1 counter on ' + C[M.byId(s, a.tg).k].n; }
  };
  M.PEND.corrupt = {
    ask: function () { return 'Viridian Corrupter has to destroy an artifact, and only you have one.'; },
    opts: function (s) { return s.bf.filter(function (p) { return (C[p.k].ty & 4) || (p.an && C[p.k].anArt); }).map(function (p) { return { tg: p.i }; }); },
    go: function (s, e, a) { M.destroy(s, M.byId(s, a.tg)); }, lab: function (s, e, a) { return C[M.byId(s, a.tg).k].n; }
  };
  M.PEND.rot = {
    ask: function () { return 'Venerated Rotpriest: who gets a poison counter?'; },
    opts: function (s) { return oppsWith(s, function () { return true; }).map(function (i) { return { o: i }; }); },
    go: function (s, e, a) { M.poison(s, s.opp[a.o], 1); M.say(s, M.OPP[a.o] + ' gets poison from Venerated Rotpriest.'); }, lab: function (s, e, a) { return M.OPP[a.o]; }
  };
  M.PEND.syl1 = {
    ask: function () { return 'Sylvan Library: draw two more cards? Then you put two back, or pay 4 life for each one you keep.'; },
    opts: function () { return [{ v: 'y' }, { v: 'n' }]; },
    go: function (s, e, a) { if (a.v === 'y') { M.draw(s, 2, 'Sylvan Library'); s.pend.unshift({ k: 'syl2' }); } }, lab: function (s, e, a) { return a.v === 'y' ? 'Draw two' : 'No thanks'; }
  };
  M.PEND.syl2 = {
    ask: function () { return 'Sylvan Library: which cards go back on top? Each one of the two you don\'t put back costs 4 life.'; },
    opts: function (s) {
      var d = s.dr.slice(), o = [], seen = {}; if (s.life > 8) o.push({ b: [] });
      function put(b) { var key = b.join(); if (!seen[key]) { seen[key] = 1; o.push({ b: b }); } }
      if (s.life > 4) d.forEach(function (x) { put([x]); });
      d.forEach(function (x, i) { d.forEach(function (y, j) { if (i !== j) put([x, y]); }); }); // the last one listed ends up on top
      return o;
    },
    go: function (s, e, a) {
      a.b.forEach(function (x) { s.hand.splice(s.hand.lastIndexOf(x), 1); s.dr.splice(s.dr.indexOf(x), 1); s.lib.push(x); s.kt++; });
      if (a.b.length < 2) M.gain(s, -4 * (2 - a.b.length));
      M.say(s, a.b.length ? 'You put back ' + a.b.map(function (x) { return C[x].n; }).join(' and ') + '.' : 'You keep all three and pay 8 life.');
    },
    lab: function (s, e, a) { return a.b.length === 0 ? 'Keep all, pay 8 life' : a.b.length === 1 ? 'Put back ' + C[a.b[0]].n + ', pay 4 life' : 'Put back ' + C[a.b[0]].n + ' and ' + C[a.b[1]].n + (a.b[0] !== a.b[1] ? ' (' + C[a.b[1]].n + ' on top)' : ''); }
  };
  M.PEND.graft = {
    ask: function () { return 'Contaminant Grafter: put a land from your hand into play?'; },
    opts: function (s) { return M.uniq(s.hand).filter(function (x) { return C[x].ty & 1; }).map(function (x) { return { k: x }; }).concat([{ v: 'none' }]); },
    go: function (s, e, a) { if (a.v) return; s.hand.splice(s.hand.indexOf(a.k), 1); M.say(s, 'You put ' + C[a.k].n + ' into play.'); M.enter(s, [a.k]); }, lab: function (s, e, a) { return a.v ? 'No' : C[a.k].n; }
  };
  M.PEND.bow = {
    ask: function (s, e) { return 'Bow of Nylea: choose up to ' + e.left + ' more to put on the bottom of your library.'; },
    opts: function (s) { return M.uniq(s.grave).map(function (x) { return { k: x }; }).concat([{ v: 'none' }]); },
    go: function (s, e, a) { if (a.v) return; s.grave.splice(s.grave.indexOf(a.k), 1); s.lib.unshift(a.k); s.kb++; if (e.left > 1 && s.grave.length) s.pend.unshift({ k: 'bow', left: e.left - 1 }); }, lab: function (s, e, a) { return a.v ? 'That\'s all' : C[a.k].n; }
  };

  M.PEND.reflex = {
    ask: function (s, e) { var p = M.byId(s, e.i); return C[p.k].n + ' became tapped. With Legolas\'s Quick Reflexes it deals ' + M.power(s, p) + ' damage to one creature. Which one?'; },
    opts: function (s) { return crs(s).filter(function (q) { return C[q.k].onHurt; }).map(function (q) { return { tg: q.i }; }).concat(theirs(s).map(function (x) { return { foe: x }; }), [{ v: 'none' }]); },
    skip: function (s, e) { var p = M.byId(s, e.i); return !p || M.power(s, p) <= 0 || this.opts(s).length < 2; },
    go: function (s, e, a) { if (a.v) return; var p = M.byId(s, e.i), n = M.power(s, p); if (a.tg !== undefined) M.hit(s, M.byId(s, a.tg), n, M.hasDT(s, p), M.kws(s, p) & 2); else M.hitFoe(s, M.ref(s, a.foe), n, M.hasDT(s, p), M.kws(s, p) & 2); },
    lab: function (s, e, a) { return a.v ? 'Nobody' : a.tg !== undefined ? 'Your ' + C[M.byId(s, a.tg).k].n : M.OPP[M.ref(s, a.foe).w - 1] + '\'s ' + C[M.ref(s, a.foe).k].sn; }
  };

  // ---- tokens
  add('Insect', '', 'Token Creature — Insect', '1/1', { tok: 1, kw: K.DT | K.FLY, tx: 'A 1/1 flier with deathtouch.' });
  add('Beast', '', 'Token Creature — Beast', '3/3', { tok: 1, tx: 'A plain 3/3.' });

  // ---- lands
  add('Forest', '', 'Basic Land — Forest', '', { mana: ['G'], keep: 1, tx: 'Makes one green mana.' });
  add('Access Tunnel', '', 'Land', '', { mana: ['C'], keep: 0, ab: [{ n: 'can\'t be blocked', m: '{3}', tap: 1, ok: fights, opts: function (s) { return crs(s).filter(function (p) { return M.power(s, p) <= 3; }).map(function (p) { return { tg: p.i }; }); }, run: slip }], tx: 'Makes one colorless mana. Pay three and tap it: a creature with power three or less can\'t be blocked this turn.' });
  add('Boseiju, Who Endures', '', 'Legendary Land', '', {
    mana: ['G'], keep: 1.2, tx: 'Makes one green mana. Or discard it to destroy an opponent\'s artifact, enchantment or special land.',
    hab: { n: 'destroy an opponent\'s artifact', m: '{1}{G}', cf: function (s) { var n = crs(s).filter(function (p) { return C[p.k].leg && (C[p.k].ty & 2); }).length; return M.cost(n ? '{G}' : '{1}{G}'); }, opts: function (s) { return M.refs(s, function (p) { return M.isAE(p) || ((C[p.k].ty & 1) && !C[p.k].basic); }).map(function (x) { return { tg: x }; }); }, run: function (s, a) { var p = M.ref(s, a.tg); M.wreck(s, a.tg); if (s.fi && p) M.F.landFor(s, p.w - 1); } }
  });
  add('Command Beacon', '', 'Land', '', { mana: ['C'], keep: 0.2, tx: 'Makes one colorless mana. Or sacrifice it to move Fynn from the command zone to your hand, which skips his extra cost.', ab: [{ n: 'put Fynn in your hand', m: '', tap: 1, sac: 1, ok: function (s) { return s.cz; }, run: function (s) { s.cz = 0; s.hand.push(M.DECKS[s.deck].cmd); } }] });
  add('Inkmoth Nexus', '', 'Land', '', { mana: ['C'], keep: 4, ank: K.FLY | K.INF, anArt: 1, tx: 'Makes one colorless mana. For one mana it becomes a 1/1 flier with infect this turn, so its damage is poison.', why: 'It attacks as a creature, and its damage is poison.', ab: [{ n: 'become a 1/1 with infect', m: '{1}', self: 1, ok: function (s, p) { return !p.an; }, run: function (s, p) { p.an = 1; } }] });
  add('Karn\'s Bastion', '', 'Land', '', { mana: ['C'], keep: 0.9, tx: 'Makes one colorless mana. Four mana and tap: proliferate.', why: 'Spare mana turns into more poison.', ab: [{ n: 'proliferate', m: '{4}', tap: 1, pro: 1, run: function (s) { M.proliferate(s); } }] });
  add('Lair of the Hydra', '', 'Land', '', { mana: ['G'], keep: 3, tapped: function (s) { return s.bf.filter(function (p) { return C[p.k].ty & 1; }).length >= 2; }, tx: 'Makes one green mana. Enters tapped if you already have two lands. Pay X and a green: it becomes an X/X creature this turn.', ab: [{ n: function (s, p, a) { return 'become a ' + a.x + '/' + a.x; }, m: '{G}', x: 1, ok: function (s, p) { return !p.an; }, run: function (s, p, a) { p.an = a.x; } }] });
  add('Pendelhaven', '', 'Legendary Land', '', { mana: ['G'], keep: 1.5, tx: 'Makes one green mana. Or tap it to give a 1/1 creature +1/+2 this turn.', ab: [{ n: '+1/+2', m: '', tap: 1, opts: function (s) { return crs(s).filter(function (p) { return M.power(s, p) === 1 && M.tough(s, p) === 1; }).map(function (p) { return { tg: p.i }; }); }, run: function (s, p, a) { var c = M.byId(s, a.tg); c.pw++; c.tg += 2; } }] });
  add('Rogue\'s Passage', '', 'Land', '', { mana: ['C'], keep: 0, ab: [{ n: 'can\'t be blocked', m: '{4}', tap: 1, ok: fights, opts: mine, run: slip }], tx: 'Makes one colorless mana. Pay four and tap it: one of your creatures can\'t be blocked this turn.' });
  add('War Room', '', 'Land', '', { mana: ['C'], keep: 0.8, tx: 'Makes one colorless mana. Three mana, tap and 1 life: draw a card.', why: 'Spare mana turns into cards.', ab: [{ n: 'draw a card', m: '{3}', tap: 1, life: 1, run: function (s) { M.draw(s, 1, 'War Room'); } }] });

  // ---- the commander
  add('Fynn, the Fangbearer', '{1}{G}', 'Legendary Creature — Human Warrior', '1/3', { venom: 1,
    kw: K.DT, tx: 'Deathtouch. Whenever one of your creatures with deathtouch hits a player, that player gets two poison counters.',
    why: 'Without him, deathtouch hits give no poison.', onHit: function (s, w, h) { if (h.dt) M.poison(s, s.opp[h.o], 2); }
  });

  // ---- one-mana creatures
  dt('Ankle Biter', '{G}', 'Snake', '1/1', { tx: 'Deathtouch.' });
  dt('Dragon Sniper', '{G}', 'Human Archer', '1/1', { kw: K.REACH | K.VI, tx: 'Deathtouch, reach and vigilance, so attacking doesn\'t tap it.' });
  dt('Gnarlwood Dryad', '{G}', 'Dryad Horror', '1/1', { plus: function (s) { return s.grave.length > 3 && M.graveTypes(s) >= 4 ? 2 : 0; }, tx: 'Deathtouch. Gets +2/+2 with four card types in your graveyard.' });
  dt('Mirkwood Spider', '{G}', 'Spider', '1/1', {
    tx: 'Deathtouch. When it attacks, one of your legendary creatures gains deathtouch this turn.',
    onAtk: function (s) { var b = null; s.atk.forEach(function (a) { var p = M.byId(s, a[0]); if (p && C[p.k].leg && isC(p) && !M.atkDT(s, p) && !b) b = p; }); if (b) { b.kw |= K.DT; M.say(s, C[b.k].n + ' gains deathtouch.'); } }
  });
  dt('Moss Viper', '{G}', 'Snake', '1/1', { tx: 'Deathtouch.' });
  dt('Narnam Renegade', '{G}', 'Elf Warrior', '1/2', { enterC: function (s) { return s.rev ? 1 : 0; }, tx: 'Deathtouch. Enters with a +1/+1 counter if something of yours left play this turn.' });
  dt('Radioactive Spider', '{G}', 'Spider', '1/1', { kw: K.REACH, tx: 'Deathtouch and reach. Its search ability finds nothing in this deck.', ab: [{ n: 'search (you have no Spider Hero), then shuffle', m: '{2}', sac: 1, sorc: 1, run: function (s) { M.shuffle(s); } }] });
  dt('Sedge Scorpion', '{G}', 'Scorpion', '1/1', { tx: 'Deathtouch.' });
  dt('Tajuru Blightblade', '{G}', 'Elf Rogue', '1/1', { tx: 'Deathtouch.' });
  dt('Virulent Emissary', '{G}', 'Elf Assassin', '1/1', { onEnter: function (s, w, p) { if (p !== w) M.gain(s, 1); }, tx: 'Deathtouch. You gain 1 life when another creature of yours enters.' });
  dt('Wasteland Viper', '{G}', 'Snake', '1/2', {
    tx: 'Deathtouch. Or, while you\'re attacking, pay a green and discard it: an attacker gets +1/+2 and deathtouch.',
    hab: { n: '+1/+2 and deathtouch', m: '{G}', rush: 1, run: function (s, a) { var p = M.byId(s, a.tg); p.pw++; p.tg += 2; p.kw |= K.DT; } }
  });
  add('Fang of Shigeki', '{G}', 'Enchantment Creature — Snake Ninja', '1/1', { kw: K.DT, tx: 'Deathtouch.' });
  add('Glistener Elf', '{G}', 'Creature — Phyrexian Elf Warrior', '1/1', { kw: K.INF, tx: 'Infect: its damage to a player is poison instead.', why: 'It gives poison without needing Fynn.' });
  add('Venerated Rotpriest', '{G}', 'Creature — Phyrexian Druid', '1/2', { tox: 1, tx: 'Toxic 1: a hit gives one poison. Also, each spell you aim at your own creature gives an opponent one poison.', why: 'It gives poison without needing Fynn.', onAim: function (s) { var o = oppsWith(s, function () { return true; }); if (o.length === 1) M.poison(s, s.opp[o[0]], 1); else if (o.length) s.pend.push({ k: 'rot' }); } });

  // ---- two mana
  dt('Ambush Viper', '{1}{G}', 'Snake', '2/1', { kw: K.FLASH, tx: 'Deathtouch and flash. Cast it just before your turn and it can attack right away.' });
  dt('Nightshade Dryad', '{1}{G}', 'Dryad', '1/2', { mana: ['WUBRGC'], tx: 'Deathtouch. Taps for one mana.', why: 'It makes mana, and attacks when you don\'t need the mana.' });
  dt('Noxious Newt', '{1}{G}', 'Salamander', '1/2', { mana: ['G'], tx: 'Deathtouch. Taps for one green mana.', why: 'It makes mana, and attacks when you don\'t need the mana.' });
  dt('Thornweald Archer', '{1}{G}', 'Elf Archer', '2/1', { kw: K.REACH, tx: 'Deathtouch and reach.' });
  add('Cankerbloom', '{1}{G}', 'Creature — Phyrexian Fungus', '3/2', {
    sacNow: 1, tx: 'A 3/2. One mana and sacrifice it: proliferate, or destroy an artifact or enchantment.',
    ab: [{ n: function (s, p, a) { return a.tg ? 'destroy an artifact or enchantment' : 'proliferate'; }, m: '{1}', sac: 1, pro: 1, opts: function (s) { return [{}].concat(gear(s)); }, run: function (s, p, a) { if (a.tg) M.wreck(s, a.tg); else M.proliferate(s); } }]
  });
  add('Pollenbright Druid', '{1}{G}', 'Creature — Elf Druid', '1/1', { tx: 'When it enters: proliferate, or put a +1/+1 counter on a creature.', why: 'It adds poison to everyone who already has some.', etb: function (s) { s.pend.push({ k: 'druid' }); } });

  // ---- three and up
  add('Bloated Contaminator', '{2}{G}', 'Creature — Phyrexian Beast', '4/4', { kw: K.TR, tox: 1, late: 1, tx: 'Trample, toxic 1. When it hits a player, proliferate.', why: 'Every hit gives poison, then adds one to everyone who has some.', onHit: function (s, w, h) { if (h.p === w) M.proliferate(s); } });
  add('Evolution Sage', '{2}{G}', 'Creature — Elf Druid', '3/2', { tx: 'Whenever a land of yours enters, proliferate.', why: 'Every land you play after it adds poison.', onLand: function (s) { M.proliferate(s); } });
  add('Hornet Nest', '{2}{G}', 'Creature — Insect', '0/2', { kw: K.DEF, tx: 'Can\'t attack. When it\'s dealt damage, you get that many 1/1 fliers with deathtouch.', onHurt: function (s, p, n) { var a = []; for (var i = 0; i < n; i++) a.push(k('Insect')); M.enter(s, a); } });
  dt('Ichorspit Basilisk', '{2}{G}', 'Phyrexian Basilisk', '1/3', { tox: 1, tx: 'Deathtouch and toxic 1, so a hit is worth three poison with Fynn out.', why: 'Each hit is worth three poison with Fynn out.' });
  add('Viridian Corrupter', '{1}{G}{G}', 'Creature — Phyrexian Elf Shaman', '2/2', {
    kw: K.INF, tx: 'Infect. When it enters, it destroys an artifact.', why: 'Its two damage is two poison, with or without Fynn.',
    etb: function (s) { var o = M.refs(s, function (p) { return C[p.k].ty & 4; }); if (o.length) M.wreck(s, o[0]); else if (M.PEND.corrupt.opts(s).length) s.pend.push({ k: 'corrupt' }); }
  });
  add('Beast Whisperer', '{2}{G}{G}', 'Creature — Elf Druid', '2/3', { tx: 'Draw a card whenever you cast a creature.', why: 'Every creature you cast after it draws a card.', onCastC: function (s) { M.draw(s, 1, 'Beast Whisperer'); } });
  add('Questing Beast', '{2}{G}{G}', 'Legendary Creature — Beast', '4/4', { sure: 1, dodge: function (s, b) { return M.power(s, b) <= 2; }, kw: K.DT | K.HA | K.VI, tx: 'Deathtouch, haste and vigilance: it attacks the turn it arrives.', why: 'It attacks the turn it arrives.' });
  add('Saryth, the Viper\'s Fang', '{2}{G}{G}', 'Legendary Creature — Human Warlock', '3/4', {
    tapDT: 1, untHex: 1, tx: 'Your other tapped creatures have deathtouch, so every attacker does. Your other untapped creatures can\'t be targeted by opponents. One mana, tap: untap another creature or land.', why: 'It gives your other attackers deathtouch, so each hit counts for Fynn.',
    ab: [{ n: 'untap', m: '{1}', tap: 1, opts: function (s, p) { return s.bf.filter(function (q) { return q !== p && q.tp && (isC(q) || (C[q.k].ty & 1)); }).map(function (q) { return { tg: q.i }; }); }, run: function (s, p, a) { M.byId(s, a.tg).tp = 0; } }]
  });
  add('Toski, Bearer of Secrets', '{3}{G}', 'Legendary Creature — Squirrel', '1/1', { nocounter: 1, kw: K.IND, must: 1, tx: 'Can\'t be destroyed. Has to attack every turn. Draw a card for each creature of yours that hits a player.', why: 'Every creature that hits draws you a card.', onHit: function (s) { M.draw(s, 1, 'Toski'); } });
  add('Contaminant Grafter', '{4}{G}', 'Creature — Phyrexian Druid', '5/5', {
    kw: K.TR, tox: 1, late: 1, tx: 'Trample, toxic 1. When your creatures hit, proliferate once. At your end step, if someone has three poison, draw a card and you may put a land into play.', why: 'Every attack that hits also proliferates.',
    onHits: function (s) { M.proliferate(s); },
    onEnd: function (s) { if (s.opp.some(function (o) { return !o.out && o.p >= 3; })) { M.draw(s, 1, 'Contaminant Grafter'); if (s.hand.some(function (x) { return C[x].ty & 1; })) s.pend.push({ k: 'graft' }); } }
  });
  add('Ohran Frostfang', '{3}{G}{G}', 'Snow Creature — Snake', '2/6', { atkDT: 1, tx: 'Your attackers have deathtouch. Draw a card for each creature of yours that hits a player.', why: 'Every attacker gives poison and draws a card.', onHit: function (s) { M.draw(s, 1, 'Ohran Frostfang'); } });
  add('Vorinclex, Monstrous Raider', '{4}{G}{G}', 'Legendary Creature — Phyrexian Praetor', '6/6', { kw: K.TR | K.HA, dbl: 1, tx: 'Trample and haste. Doubles every counter you give, poison included.', why: 'It doubles all your poison from now on.' });
  add('Hornet Queen', '{4}{G}{G}{G}', 'Creature — Insect', '2/2', { kw: K.DT | K.FLY, tx: 'Flying and deathtouch. Brings four 1/1 fliers with deathtouch.', why: 'Five new attackers from one card.', etb: function (s) { M.enter(s, [k('Insect'), k('Insect'), k('Insect'), k('Insect')]); } });
  add('Tyrranax Rex', '{4}{G}{G}{G}', 'Creature — Phyrexian Dinosaur', '8/8', { nocounter: 1, kw: K.TR | K.HA, tox: 4, ward: 1, tx: 'Trample, haste and toxic 4: a hit gives four poison, the turn it arrives.', why: 'Four poison on the turn it arrives.' });

  // ---- artifacts and enchantments
  add('Sol Ring', '{1}', 'Artifact', '', { mana: ['C', 2], keep: -1, tx: 'Taps for two colorless mana.', why: 'Two extra mana every turn from now on.' });
  add('Swiftfoot Boots', '{2}', 'Artifact — Equipment', '', { gkw: K.HEX | K.HA, tx: 'The creature wearing it can attack right away and opponents can\'t target it. Equip 1.', ab: [equip('{1}')] });
  add('Sword of Truth and Justice', '{3}', 'Artifact — Equipment', '', {
    gp: 2, gt: 2, late: 1, proWU: 1, tx: '+2/+2. When the creature holding it hits a player, put a +1/+1 counter on a creature, then proliferate. Equip 2.', why: 'The creature holding it proliferates on every hit.', ab: [equip('{2}')],
    onHit: function (s, w, h) { if (w.at !== h.p.i) return; var t = crs(s).filter(function (p) { return (M.kws(s, p) & 2); })[0] || M.byId(s, h.p.i); if (t) M.addC(s, t, 1); M.proliferate(s); }
  });
  add('Viridian Longbow', '{1}', 'Artifact — Equipment', '', {
    tx: 'The creature holding it can tap to deal 1 damage to anything. That isn\'t combat damage, so Fynn doesn\'t count it. Equip 3.',
    ab: [equip('{3}'), {
      n: 'deal 1 damage', m: '', ok: function (s, p) { var c = p.at && M.byId(s, p.at); return c && !c.tp && M.ready(s, c); },
      opts: function (s) { var o = []; oppsWith(s, function () { return true; }).forEach(function (i) { o.push({ tg: 'o' + i }); }); theirs(s).forEach(function (x) { o.push({ tg: x }); }); crs(s).forEach(function (p) { if (C[p.k].onHurt) o.push({ tg: p.i }); }); return o; },
      run: function (s, p, a) { var c = M.byId(s, p.at), w = M.kws(s, c), dead; M.tapIt(s, c); dead = M.hasDT(s, c); if (a.tg[0] === 'x') M.hitFoe(s, M.ref(s, a.tg), 1, dead, w & 2); else if (typeof a.tg === 'string') { var o = s.opp[+a.tg[1]]; if (w & 2) M.poison(s, o, 1); else M.hurt(s, o, 1); } else M.hit(s, M.byId(s, a.tg), 1, dead, w & 2); }
    }]
  });
  add('Dolmen Gate', '{2}', 'Artifact', '', { tx: 'Your attackers take no combat damage, so blockers can\'t kill them.' });
  add('Contagion Engine', '{6}', 'Artifact', '', {
    tx: 'When it enters, one opponent\'s creatures each get a -1/-1 counter. Four mana, tap: proliferate twice.', why: 'It proliferates twice every turn.',
    etb: function (s) { var b = -1, n = -1, few = M.wants(s) ? -1 : 1; if (few < 0) n = -99; s.opp.forEach(function (o, i) { var z = M.foeCreatures(s, i).length; if (!o.out && few * z > n) { n = few * z; b = i; } }); if (b >= 0) M.shrink(s, b, M.on(s, k('Vorinclex, Monstrous Raider')) ? 2 : 1); },
    ab: [{ n: 'proliferate twice', m: '{4}', tap: 1, pro: 2, run: function (s) { M.proliferate(s, 2); } }]
  });
  add('Bow of Nylea', '{1}{G}{G}', 'Legendary Enchantment Artifact', '', {
    atkDT: 1, tx: 'Your attackers have deathtouch. Two mana, tap: a +1/+1 counter, 3 life, or put up to four cards from your graveyard under your library.', why: 'Every attacker has deathtouch, so each hit counts for Fynn.',
    ab: [{ n: function (s, p, a) { return a.mode === 1 ? 'gain 3 life' : a.mode === 2 ? 'cards from your graveyard go to the bottom' : '+1/+1 counter'; }, m: '{1}{G}', tap: 1, opts: function (s) { var o = crs(s).map(function (c) { return { mode: 0, tg: c.i }; }); o.push({ mode: 1 }); if (s.grave.length) o.push({ mode: 2 }); return o; }, run: function (s, p, a) { if (a.mode === 0) M.addC(s, M.byId(s, a.tg), 1); else if (a.mode === 1) M.gain(s, 3); else s.pend.push({ k: 'bow', left: 4 }); } }]
  });
  add('Rancor', '{G}', 'Enchantment — Aura', '', { aura: 1, back: 1, gp: 2, gkw: K.TR, opts: mine, tx: '+2/+0 and trample. It comes back to your hand when the creature leaves.', why: 'On a creature with infect, two more power is two more poison.' });
  add('Defense of the Heart', '{3}{G}', 'Enchantment', '', { wantsCr: 1,
    tx: 'At the start of your turn, if an opponent has three creatures, sacrifice it and put any two creatures from your library into play.', why: 'Once someone has three creatures, it brings out your two best.',
    onUp: function (s, w) { if (s.opp.some(function (o, i) { return !o.out && M.foeCreatures(s, i).length >= 3; })) { M.leave(s, w, 'grave'); search(s, 'bf', 2, 'Defense of the Heart: choose up to two creatures to put into play.', 'creature'); } }
  });
  add('Elven Chorus', '{3}{G}', 'Enchantment', '', { cmana: 1, peek: 1, tx: 'You see the top card of your library and can cast creatures from there. Your creatures can tap for mana.', why: 'More mana, and creatures straight off the top of your library.' });
  add('Guardian Project', '{3}{G}', 'Enchantment', '', { tx: 'Draw a card whenever a creature card of yours enters.', why: 'Every creature after it draws a card.', onEnter: function (s, w, p) { if (C[p.k].tok || s.grave.indexOf(p.k) >= 0 || s.bf.some(function (q) { return q !== p && q.k === p.k; })) return; M.draw(s, 1, 'Guardian Project'); } });
  add('Sylvan Library', '{1}{G}', 'Enchantment', '', { tx: 'Each turn you may draw two extra, then put two back or pay 4 life for each one you keep.', why: 'You see three cards every turn and keep the best.', onDraw: function (s) { s.pend.push({ k: 'syl1' }); } });

  // ---- spells
  add('Arachnogenesis', '{2}{G}', 'Instant', '', { tx: 'Cast it when you\'re attacked: a 1/2 Spider with reach for each attacker, and only Spiders deal combat damage this turn.', fogs: 1, run: function (s) { if (!s.inc) return; var l = []; s.inc.a.forEach(function () { l.push(M.K.Spider); }); M.enter(s, l); s.fog |= 1; } });
  add('Beast Within', '{2}{G}', 'Instant', '', {
    tx: 'Destroys any one thing. Whoever owned it gets a 3/3 Beast.',
    opts: function (s) { return M.refs(s, function (p) { return !(C[p.k].ty & 1); }).map(function (x) { return { tg: x }; }).concat(s.bf.map(function (p) { return { tg: p.i }; })); },
    run: function (s, a, p) { if (p) { M.destroy(s, p); M.enter(s, [k('Beast')]); } else { var q = M.ref(s, a.tg); if (!q) return; M.wreck(s, a.tg); M.tokenFor(s, q.w - 1, 'Beast'); } }
  });
  add('Harmonize', '{2}{G}{G}', 'Sorcery', '', { tx: 'Draw three cards.', why: 'Three cards for one.', run: function (s) { M.draw(s, 3, 'Harmonize'); } });
  add('Heroic Intervention', '{1}{G}', 'Instant', '', { saves: 2, tx: 'This turn your things can\'t be destroyed, and opponents can\'t target them.', why: 'It saves your whole board.', run: function (s) { s.bf.forEach(function (p) { p.kw |= K.HEX | K.IND; }); } });
  add('Infectious Bite', '{1}{G}', 'Instant', '', {
    tx: 'Your creature deals its power to an opponent\'s creature. Each opponent gets one poison.', why: 'One poison on every opponent, so proliferate reaches all three.',
    opts: function (s) { var o = theirs(s), r = []; crs(s).forEach(function (p) { o.forEach(function (x) { r.push({ tg: p.i, foe: x }); }); }); return r; },
    run: function (s, a, p) { if (p) M.hitFoe(s, M.ref(s, a.foe), M.power(s, p), M.hasDT(s, p), M.kws(s, p) & 2); s.opp.forEach(function (o) { M.poison(s, o, 1); }); M.say(s, 'Each opponent gets one poison.'); }
  });
  add('Legolas\'s Quick Reflexes', '{G}', 'Instant', '', { saves: 1, opts: mine, tx: 'Untaps one of your creatures, and opponents can\'t target it this turn. When it taps this turn, it deals damage equal to its power to a creature. Your Hornet Nest is a good one.', why: 'It saves one creature.', run: function (s, a, p) { p.tp = 0; p.kw |= K.HEX | K.REACH; p.qr = 1; } });
  add('Nature\'s Lore', '{1}{G}', 'Sorcery', '', { tx: 'Puts a land with the type Forest from your library into play, untapped.', why: 'You\'re a land ahead from now on.', run: function (s) { M.search(s, { to: 'bf', left: 1, ok: 'forest', auto: 1, ask: 'Nature\'s Lore: which Forest goes into play?' }); } });
  add('Obscuring Haze', '{2}{G}', 'Instant', '', { free: M.hasCmd, tx: 'Stops all damage from opponents\' creatures this turn. Free with Fynn out.', fogs: 1, run: function (s) { s.fog |= 2; } });
  add('Smell Fear', '{1}{G}', 'Sorcery', '', {
    proBy: function () { return 1; },
    tx: 'Proliferate, then one of your creatures may fight an opponent\'s creature.', why: 'It adds poison to everyone who already has some.',
    opts: function (s) { var o = theirs(s), r = []; crs(s).forEach(function (p) { r.push({ tg: p.i }); o.forEach(function (x) { r.push({ tg: p.i, foe: x }); }); }); return r; },
    run: function (s, a, p) { M.proliferate(s); if (a.foe !== undefined && p) M.fight(s, p, a.foe); }
  });
  add('Snakeskin Veil', '{G}', 'Instant', '', { saves: 1, opts: mine, tx: 'A +1/+1 counter on one of your creatures, and opponents can\'t target it this turn.', why: 'It saves one creature.', run: function (s, a, p) { M.addC(s, p, 1); p.kw |= K.HEX; } });
  add('Tamiyo\'s Safekeeping', '{G}', 'Instant', '', { saves: 1, opts: function (s) { return s.bf.map(function (p) { return { tg: p.i }; }); }, tx: 'One of your cards can\'t be destroyed or targeted this turn. You gain 2 life.', why: 'It saves one creature, even from a board clear.', run: function (s, a, p) { p.kw |= K.HEX | K.IND; M.gain(s, 2); } });
  add('Thirsting Roots', '{G}', 'Sorcery', '', { proBy: function (a) { return a.mode; }, modes: ['find a land', 'proliferate'], opts: function () { return [{ mode: 0 }, { mode: 1 }]; }, tx: 'Find a basic land, or proliferate.', run: function (s, a) { if (a.mode) M.proliferate(s); else { if (M.takeFromLib(s, k('Forest'))) s.hand.push(k('Forest')); M.shuffle(s); } } });
  add('Triumph of the Hordes', '{2}{G}{G}', 'Sorcery', '', { tx: 'This turn your creatures get +1/+1, trample and infect. With Fynn, an unblocked 1/1 with deathtouch gives four poison.', why: 'It turns this attack into a knockout.', run: function (s) { crs(s).forEach(function (p) { p.pw++; p.tg++; p.kw |= K.TR | K.INF; }); } });
  add('Unnatural Restoration', '{1}{G}', 'Sorcery', '', {
    inGrave: 1, proBy: function () { return 1; }, tx: 'Return a permanent card from your graveyard to your hand, then proliferate.', why: 'It brings back a card and adds poison to everyone who has some.',
    opts: function (s) { return M.uniq(s.grave).filter(function (x) { return !(C[x].ty & 48); }).map(function (x) { return { tg: x }; }); },
    run: function (s, a) { s.grave.splice(s.grave.indexOf(a.tg), 1); s.hand.push(a.tg); M.proliferate(s); }
  });
  add('Worldly Tutor', '{G}', 'Instant', '', { tx: 'Find any creature and put it on top of your library. Best cast just before your turn.', why: 'You draw exactly the creature you need.', run: function (s) { search(s, 'top', 1, 'Worldly Tutor: which creature goes on top of your library?', 'creature'); } });

  // ---- the deck
  var names = ('Access Tunnel|Ambush Viper|Ankle Biter|Arachnogenesis|Beast Whisperer|Beast Within|Bloated Contaminator|Boseiju, Who Endures|Bow of Nylea|Cankerbloom|Command Beacon|Contagion Engine|Contaminant Grafter|Defense of the Heart|Dolmen Gate|Dragon Sniper|Elven Chorus|Evolution Sage|Fang of Shigeki|Glistener Elf|Gnarlwood Dryad|Guardian Project|Harmonize|Heroic Intervention|Hornet Nest|Hornet Queen|Ichorspit Basilisk|Infectious Bite|Inkmoth Nexus|Karn\'s Bastion|Lair of the Hydra|Legolas\'s Quick Reflexes|Mirkwood Spider|Moss Viper|Narnam Renegade|Nature\'s Lore|Nightshade Dryad|Noxious Newt|Obscuring Haze|Ohran Frostfang|Pendelhaven|Pollenbright Druid|Questing Beast|Radioactive Spider|Rancor|Rogue\'s Passage|Saryth, the Viper\'s Fang|Sedge Scorpion|Smell Fear|Snakeskin Veil|Sol Ring|Swiftfoot Boots|Sword of Truth and Justice|Sylvan Library|Tajuru Blightblade|Tamiyo\'s Safekeeping|Thirsting Roots|Thornweald Archer|Toski, Bearer of Secrets|Triumph of the Hordes|Tyrranax Rex|Unnatural Restoration|Venerated Rotpriest|Viridian Corrupter|Viridian Longbow|Virulent Emissary|Vorinclex, Monstrous Raider|War Room|Wasteland Viper|Worldly Tutor').split('|');
  var list = names.map(function (n) { if (M.K[n] === undefined) throw new Error('no card ' + n); return M.K[n]; });
  for (var f = 0; f < 29; f++) list.push(M.K.Forest);
  M.DECKS.fynn = { id: 'fynn', name: 'Fynn, the Fangbearer', cmd: M.K['Fynn, the Fangbearer'], list: list, goal: 'poison', mask: 16, sn: 'Fynn' };
  function isC(p) { return M.isCreature(p); }
})(MTG);
