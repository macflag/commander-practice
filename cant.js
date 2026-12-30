// Why something can't be used right now, in words: the abilities of what you have in play, and the cards in your hand.
// tests/cant.test.js checks that every ability in the three decks has an answer, and that it's true.
'use strict';
if (typeof require !== 'undefined' && typeof MTG === 'undefined') { require('./engine.js'); require('./common.js'); }
(function (M) {
  var C = M.CARDS, X = M.CANT = {}, NOAIM = 'nobody has a creature it can aim at.', NOGEAR = 'nobody has one it can aim at.', NOCR = 'you have no creature in play.', TURN = 'only on your own turn, before or after attacking.', FIGHT = 'only before or after attacking.';
  function cmd(s) { return M.DECKS[s.deck].cmd; }
  function mine(s) { return M.myCreatures(s); }
  function theirs(s) { return M.refs(s, M.isCreature).length; }
  function up(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function main(s) { return s.ph === 'm1' || s.ph === 'm2'; }
  function isSpell(k) { return !!(C[k].ty & 48); }
  /* Mana you could make now. ex: a card that can't help pay, because using it is what you're paying for. */
  function mana(s, ex, use) { var n = 0, plain = 0; M.sources(s, ex, use).forEach(function (x) { n += x.a; if (!x.sig) plain++; }); s.pool.forEach(function (x) { n += x; plain += x; }); return plain ? n : 0; }
  function islands(s) { return s.bf.filter(function (p) { return /Island/.test(C[p.k].type); }).length; }
  function quiet(s) { return s.fi ? '' : 'nobody blocks in a quiet game.'; }
  function equip(s) { return mine(s).length ? 'it\'s already on your only creature.' : NOCR; }
  function jace(s) { void s; return 'you\'ve already used Jace this turn.'; }
  function already() { return 'it\'s already a creature this turn.'; }

  /* For each card, by ability: ok when its own condition isn't met, none when there's nothing to use it on, n a name for it. */
  var AB = {
    'Access Tunnel': [{ n: 'a creature can\'t be blocked', ok: quiet, none: 'you have no creature with 3 power or less.' }],
    'Rogue\'s Passage': [{ n: 'a creature can\'t be blocked', ok: quiet, none: NOCR }],
    'Pendelhaven': [{ none: 'you have no 1/1 creature in play.' }],
    'Inkmoth Nexus': [{ ok: already }], 'Lair of the Hydra': [{ ok: already, n: 'become an X/X creature' }],
    'Command Beacon': [{ ok: function (s) { var k = cmd(s), n = C[k].sn; return n + (s.bf.some(function (p) { return p.k === k; }) ? ' is already in play.' : s.hand.indexOf(k) >= 0 ? ' is already in your hand.' : ' isn\'t waiting to be cast.'); } }],
    'Saryth, the Viper\'s Fang': [{ none: 'none of your other creatures or lands is tapped.' }],
    'Bow of Nylea': [{ n: '+1/+1 counter, 3 life or cards to the bottom', parts: function (s) { return (mine(s).length ? [] : [['+1/+1 counter', NOCR]]).concat(s.grave.length ? [] : [['cards from your graveyard go to the bottom', 'your graveyard is empty.']]); } }],
    'Cankerbloom': [{ n: 'proliferate or destroy something', parts: function (s) { return M.refs(s, M.isAE).length ? [] : [['destroy an artifact or enchantment', NOGEAR]]; } }],
    'Swiftfoot Boots': [{ none: equip }], 'Sword of Truth and Justice': [{ none: equip }], 'Lightning Greaves': [{ none: equip }],
    'Viridian Longbow': [{ none: equip }, { none: 'everyone is out.', ok: function (s, p) { var c = p.at && M.byId(s, p.at); return !c ? 'put it on a creature first.' : C[c.k].sn + (c.tp ? ' is tapped.' : ' is new this turn.'); } }],
    'Kessig Wolf Run': [{ none: NOCR }],
    'Otepec Huntmaster': [{ none: 'you have no Dinosaur that\'s new this turn.' }],
    'Mosswort Bridge': [{ ok: function (s, p) { var n = mine(s).reduce(function (z, q) { return z + Math.max(0, M.power(s, q)); }, 0); return !p.im || !p.im.length ? 'nothing is hidden under it.' : n < 10 ? 'your creatures need 10 power in total. You have ' + n + '.' : main(s) ? 'the hidden card is a land, and you\'ve already played one this turn.' : 'the hidden card is a land, and lands are for your own turn.'; } }],
    'Thrashing Brontodon': [{ none: NOGEAR }], 'Zacama, Primal Calamity': [{ none: NOAIM }, { none: NOGEAR }],
    'Academy Ruins': [{ ok: function () { return 'you have no artifact in your graveyard.'; } }],
    'Isochron Scepter': [{ none: 'there\'s nothing to aim it at.', ok: function (s, p) { var c = p.im && p.im[0]; return c === undefined || c === null || !p.im.length ? 'it has no instant under it.' : C[c].counters ? 'it needs a spell to stop. Nobody has cast one.' : none(s, c) || 'there\'s nothing to aim it at.'; } }],
    'Jace, the Mind Sculptor': [{ ok: jace }, { ok: function (s, p) { return p.st ? jace(s) : 'your library is empty.'; } }, { ok: jace, none: NOAIM }],
    'Panoptic Mirror': [{ none: function (s) { var l = s.hand.filter(isSpell).map(function (k) { return C[k].c.tot; }).filter(function (n) { return n > 0; }); return l.length ? 'the cheapest one in your hand costs ' + Math.min.apply(null, l) + '.' : 'you have no instant or sorcery in your hand.'; } }]
  };
  X.AB = AB; // other decks add theirs
  X.knows = function (k, i) { var d = C[k], a = d.ab[i], t = (AB[d.n] || [])[i] || {}; return !(a.ok && !t.ok) && !(a.opts && !t.none && !t.parts); };
  function text(t, s, p) { return typeof t === 'function' ? t(s, p) : t || ''; }
  var COL = ['white', 'blue', 'black', 'red', 'green', 'colorless'], NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six'];
  /* Enough mana, but the wrong kind: which color is short. */
  function colors(s, c, ex, use) {
    for (var q = 0; q < 6; q++) { var need = c.pips[q], have = s.pool[q] || 0; if (!need) continue; M.sources(s, ex, use).forEach(function (x) { if (x.m & (1 << q)) have += x.a; }); if (have < need) return 'it needs ' + (need > 1 ? NUM[need] + ' ' : '') + COL[q] + ' mana, and you can' + (have ? ' make ' + NUM[have] + '.' : '\'t make any.'); }
    var l = COL.filter(function (n, q) { return c.pips[q]; }); return 'it needs ' + M.group(l) + ' mana, and ' + (l.length > 1 ? 'one card would have to make both.' : 'you can\'t make enough.');
  }
  function short(need, more, have, own) { return 'costs ' + need + (more || own ? ' mana' : '') + (more ? ' or more' : '') + (own ? ' besides its own' : '') + '. You have ' + have + (more || own ? '.' : ' mana.'); }

  /* One ability of something you have in play: '' if it can be used. */
  function ability(s, p, i) {
    var d = C[p.k], a = d.ab[i], t = (AB[d.n] || [])[i] || {}, use = d.dino ? { dino: true, abil: true } : null, ex = a.tap || a.self || a.x ? p.i : 0, x0 = a.x ? (a.x0 === undefined ? 1 : a.x0) : 0;
    if (s.ph === 'cb' && (!s.fi || d.engine)) return FIGHT; if (a.sorc && !main(s)) return TURN; if (a.tap && p.tp) return 'it\'s already tapped.'; if (a.tap && M.isCreature(p) && !M.ready(s, p)) return 'it\'s new this turn.';
    if (a.ok && !a.ok(s, p)) return text(t.ok, s, p); if (a.life && s.life <= a.life) return 'it takes ' + a.life + ' life, and you\'d have none left.';
    var have = mana(s, ex, use);
    if (d.n === 'Panoptic Mirror') { for (var x = 1; x <= 20 && M.canPay(s, a.c, p.i, x); x++) if (a.opts(s, p, x).length) return ''; var w = text(t.none, s, p); return /cheapest/.test(w) ? w + ' You have ' + have + ' mana.' : w; }
    if (a.opts && !a.opts(s, p, x0).length) return text(t.none, s, p);
    if (M.canPay(s, a.c, ex, x0, a.x ? undefined : use)) return ''; var need = a.c.tot + x0, own = ex && M.sources(s, 0, use).some(function (z) { return z.p && z.p.i === p.i; });
    return have >= need ? colors(s, a.c, ex, use) : short(need, !!a.x, have, own);
  }
  /* What you have in play. i: which ability. part: the rest of that ability does work. */
  X.table = function (s, p) {
    var d = C[p.k], o = []; (d.ab || []).forEach(function (a, i) {
      var t = (AB[d.n] || [])[i] || {}, w = ability(s, p, i); if (w) o.push({ i: i, n: t.n || (typeof a.n === 'function' ? a.n(s, p, {}) : a.n), why: w });
      else if (t.parts) t.parts(s, p).forEach(function (z) { o.push({ i: i, n: z[0], why: z[1], part: 1 }); });
    }); return o;
  };

  // ---- cards you could cast
  var NONE = {}; function set(l, f) { l.forEach(function (n) { NONE[n] = f; }); }
  set(['Rancor', 'Snakeskin Veil', 'Legolas\'s Quick Reflexes', 'Smell Fear'], NOCR); set(['Swords to Plowshares', 'Path to Exile', 'Pongify', 'Rapid Hybridization'], NOAIM);
  set(['Infectious Bite'], function (s) { return mine(s).length ? NOAIM : NOCR; }); set(['Chandra\'s Ignition'], 'you have no creature it can aim at.'); set(['Tamiyo\'s Safekeeping', 'Beast Within'], 'there\'s nothing in play to aim it at.');
  set(['Unnatural Restoration'], 'nothing in your graveyard can come back.'); set(['Cyclonic Rift'], 'nobody has anything it can return.');
  function none(s, k, from) { return M.ways(s, k, from || 'h').length ? '' : text(NONE[C[k].n], s) || 'there\'s nothing it can be used on.'; }
  X.NONE = NONE;
  /* Choices on a card you can cast that aren't there right now. */
  var PARTS = {
    'Smell Fear': function (s) { return theirs(s) ? [] : [['fight', NOAIM]]; },
    'Akroma\'s Will': function (s) { return M.hasCmd(s) ? [] : [['both', 'only while ' + C[cmd(s)].sn + ' is in play.']]; },
    'Cryptic Command': function (s, k, f) { return [['stop a spell', 'nobody has cast one.']].concat(M.ways(s, k, f).some(function (a) { return a.mode === 2; }) ? [] : [['return something', 'there\'s nothing it can return.']]); },
    'Cyclonic Rift': function (s, k, f) { return other(s, k, f, 'all', 'on everything', 'nobody has anything it can return.'); },
    'Part the Waterveil': function (s, k, f) { return f === 'free' ? [] : other(s, k, f, 'aw', 'with awaken, a land becomes a 6/6 too', 'you have no basic land in play.'); },
    'Walk the Aeons': function (s) { var n = islands(s); return n < 3 ? [['sacrifice three Islands to get it back', 'you have ' + n + (n === 1 ? ' Island.' : ' Islands.')]] : []; }
  };
  function other(s, k, f, alt, n, no) { var a = M.ways(s, k, f).filter(function (x) { return x.alt === alt; })[0]; if (!a) return [[n, no]]; var c = M.castCost(s, k, f, a), m = mana(s); return M.canPay(s, c, 0, 0, C[k]) ? [] : [[n, c.tot > m ? short(c.tot, 0, m) : colors(s, c, 0, C[k])]]; }

  /* A card from your hand (h), the command zone (c), the top of your library (t), exile (e) or set aside for later (f): '' if you can play it. */
  X.cast = function (s, k, from) {
    var d = C[k], m = mana(s), fast = (d.ty & 16) || (d.kw & 1024), c, w;
    if (d.ty & 1) return s.ph === 'cb' ? up(FIGHT) : !main(s) ? 'Lands are for your own turn.' : s.ld >= 1 + s.bf.filter(function (p) { return C[p.k].extraLand; }).length ? 'You\'ve already played a land this turn.' : '';
    if (M.legal(s).some(function (a) { return a.t === 'cast' && a.k === k && a.f === from; })) return '';
    if (d.needs && !d.needs(s)) return d.counters ? 'It needs a spell to stop. Nobody has cast one.' : d.needsText || 'You can\'t cast it yet.'; if (s.ph === 'cb' && (!s.fi || d.counters)) return up(FIGHT); if (!main(s) && !fast) return up(TURN);
    if (from === 't' && !(d.ty & 2)) return 'From the top of your library you can only cast creatures.'; if (from === 'f' && (s.fore || []).some(function (x) { return x[0] === k && x[1] >= s.turn; })) return 'You set it aside this turn. You can cast it from your next turn on.';
    w = none(s, k, from); if (w) return up(w); c = M.castCost(s, k, from, d.c.x ? { x: 1 } : undefined);
    return (c.tot > m ? 'Costs ' + c.tot + (d.c.x ? ' or more' : '') + '. You have ' + m + ' mana.' : up(colors(s, c, 0, d))) + (d.free === M.hasCmd ? ' It\'s free while ' + C[cmd(s)].sn + ' is in play.' : '');
  };
  var HAB = { 'Boseiju, Who Endures': 'nobody has an artifact, an enchantment or a special land it can aim at.', 'Otawara, Soaring City': 'there\'s nothing it can return.', 'Trumpeting Carnosaur': NOAIM };
  var HABN = { 'Alrund\'s Epiphany': 'set it aside for later', 'Muddle the Mixture': 'find a card costing two', 'Shark Typhoon': 'draw a card and make a Shark', 'Jetmir\'s Garden': 'draw a new card', 'Kogla and Yidaro': 'draw a new card' };
  /* What some cards can do straight from your hand. */
  function fromHand(s, k) {
    var d = C[k], h = d.hab, use = d.dino ? { dino: true, abil: true } : null, c = h.cf ? h.cf(s) : h.c, x0 = h.x ? (h.x0 === undefined ? 1 : h.x0) : 0, m = mana(s, 0, use);
    if (h.rush) { if (s.ph !== 'cb' || !(s.atk || []).some(function (a) { return M.byId(s, a[0]); })) return 'only while your creatures are attacking.'; } else { if (s.ph === 'cb') return FIGHT; if (h.sorc && !main(s)) return TURN; if (h.opts && !h.opts(s).length) return HAB[d.n]; }
    if (M.canPay(s, c, 0, x0, use)) return ''; return m >= c.tot + x0 ? colors(s, c, 0, use) : short(c.tot + x0, 0, m);
  }
  /* A card in your hand, or anywhere else you could cast it from. No name: why the card itself can't be played. hab: what it does straight from your hand. */
  X.hand = function (s, k, from) {
    var o = [], w = X.cast(s, k, from), d = C[k]; if (w) o.push({ n: '', why: w }); else if (PARTS[d.n]) PARTS[d.n](s, k, from).forEach(function (z) { o.push({ n: z[0], why: z[1] }); });
    if (from === 'h' && d.hab && (w = fromHand(s, k))) o.push({ n: 'from your hand, ' + (HABN[d.n] || d.hab.n), why: w, hab: 1 }); return o;
  };
})(MTG);
