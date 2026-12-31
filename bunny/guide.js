// What the bunny says: the next thing to do and why, first-time lessons, kind reviews, and stickers. No screen code here.
'use strict';
(function (M) {
  var C = M.CARDS, T = M.TALK, G = M.GUIDE = {}, KW = M.KW, k = function (n) { return M.K[n]; }, BUM = k('Ms. Bumbleflower'), PUP = k('Generous Pup');
  function sn(c) { return C[c].sn; } function group(l) { return M.group(l); }
  /* A long list of creatures is just noise. */
  function crowd(l) { return l.length > 5 ? l.length + ' of your creatures' : group(l); }
  function ck(x) { return x.k !== undefined ? x.k : x.act.k; } function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function talk(c) { return T.about(C[c]); }
  function name(s, i) { var p = typeof i === 'string' ? M.ref(s, i) : M.byId(s, i); return p ? (p.w ? M.OPP[p.w - 1] + '\'s ' : '') + sn(p.k) : 'it'; }
  function alive(s) { return [0, 1, 2].filter(function (i) { return !s.opp[i].out; }); }
  function bumOut(s) { return s.bf.some(function (p) { return p.k === BUM; }); }
  function bumUses(s) { var b = s.bf.filter(function (p) { return p.k === BUM; })[0]; return b ? s.used.filter(function (i) { return i === b.i; }).length : 0; }
  G.bumOut = bumOut; G.bumUses = bumUses;

  // ---- where you are in your turn
  G.step = function (s) { if (s.ph === 'ot' || s.ph === 'e1' || s.ph === 'e2') return 'done'; if (s.ph === 'cb' || s.ph === 'bc' || s.ph === 'da') return 'attack'; return s.ld < 1 && s.hand.some(function (c) { return C[c].ty & 1; }) && s.ph === 'm1' ? 'land' : 'play'; };

  // ---- the first game: a deck in a helpful order, and which cards to play first
  G.FIRST = { hand: ['Plains', 'Forest', 'Island', 'Hinterland Sanctifier', 'Helpful Hunter', 'Hop to It', 'Peek'], draws: ['Command Tower', 'Generous Pup', 'Plains', 'Spirited Companion', 'Forest', 'Serum Visions', 'Island', 'Head of the Homestead', 'Swords to Plowshares', 'Plains', 'Finneas, Ace Archer'], turns: [null, ['Plains', 'Hinterland Sanctifier'], ['Forest', 'Helpful Hunter'], ['Island', 'Hop to It'], ['Command Tower', 'Ms. Bumbleflower'], ['Plains', 'Generous Pup', 'Peek', 'Spirited Companion']] };
  G.firstGame = function (seed) { var s = M.newGame('bumble', seed, { fight: true, ease: 2, only: 2, foeLife: 20 }); s.lib = s.lib.concat(s.hand); s.hand = []; function take(n) { s.lib.splice(s.lib.indexOf(k(n)), 1); return k(n); } s.hand = G.FIRST.hand.map(take); var d = G.FIRST.draws.map(take); s.lib = s.lib.concat(d.reverse()); return s; };
  /* What the first game would like played next, if it can be. */
  G.script = function (s) { if (s.pend.length || s.ph !== 'm1') return null; var l = G.FIRST.turns[s.turn]; if (!l) return null; var L = M.legal(s); for (var i = 0; i < l.length; i++) { var a = L.filter(function (x) { return (x.t === 'land' || x.t === 'cast') && x.k === k(l[i]); })[0]; if (a) return a; } return null; };

  // ---- the next thing to do, and why
  function mana(s, a) { var c = M.castCost(s, a.k, a.f || 'h', a).tot, m = M.manaLeft(s); return c === 0 ? 'It\'s free!' : 'It costs ' + c + ' mana, and you have ' + (c === m ? 'exactly that.' : m + '.'); }
  var COL = ['white', 'blue', '', '', 'green'];
  function missing(s, c) { var have = 0, m = C[c].manaNow ? C[c].manaNow(s, { i: -1 })[0] : C[c].mm || 0; s.bf.forEach(function (p) { if (C[p.k].ty & 1) have |= C[p.k].manaNow ? C[p.k].manaNow(s, p)[0] : C[p.k].mm || 0; }); var l = [0, 1, 4].filter(function (q) { return (m & (1 << q)) && !(have & (1 << q)); }).map(function (q) { return COL[q]; }); return l.length && l.length < 3 && s.bf.length ? ' You can\'t make ' + group(l) + ' mana yet, and this can.' : ''; }
  function stands(s, j) { return s.opp[j].bf.filter(function (p) { return M.isCreature(p) && !p.tp; }); }
  /* Why an attack is a good idea. */
  function attackWhy(s, as) {
    var by = {}, o = []; as.forEach(function (x) { (by[x[1]] = by[x[1]] || []).push(M.byId(s, x[0])); }); Object.keys(by).forEach(function (j) {
      var who = M.OPP[j], l = by[j], st = stands(s, +j), open = l.filter(function (p) { return !st.some(function (b) { return M.F.canBlock(s, b, p); }); }), n = l.reduce(function (z, p) { return z + Math.max(0, M.power(s, p)); }, 0), blk = s.fi ? M.F.blocks(s, +j, l) : {}, safe = l.filter(function (p) { return !blk[p.i]; }), hit = safe.reduce(function (z, p) { return z + Math.max(0, M.power(s, p)); }, 0);
      if (hit >= s.opp[j].l && safe.length) o.push('That could knock ' + who + ' out!'); else if (!st.length) o.push(who + ' has nobody standing who could block, so all ' + n + ' damage gets through.'); else if (open.length === l.length) o.push((open.every(function (p) { return M.kws(s, p) & KW.FLY; }) ? (l.length > 1 ? 'They fly' : 'It flies') + ', and ' + who + ' has nobody who can block that.' : who + ' has nobody who can block ' + (l.length > 1 ? 'them.' : 'it.')) + ' That\'s ' + n + ' damage.'); else if (safe.length === l.length) o.push(who + ' probably won\'t block, because it isn\'t worth it for them.'); else o.push(who + ' might block ' + (l.length - safe.length > 2 ? 'some of them' : group(l.filter(function (p) { return blk[p.i]; }).map(function (p) { return sn(p.k); }))) + ', and that\'s fine for you.'); }); return o.join(' ');
  }
  G.attackWhy = attackWhy;
  function homeWhy(s, as) { var l = s.bf.filter(function (p) { return M.canAttack(s, p) && M.power(s, p) > 0 && !as.some(function (x) { return x[0] === p.i; }); }); return l.length ? ' ' + (l.length > 3 ? 'The others' : group(l.map(function (p) { return sn(p.k); }))) + (l.length > 1 ? ' stay' : ' stays') + ' home to protect you.' : ''; }
  var AB = {
    'Kwain, Itinerant Meddler': 'Use Kwain: everyone draws a card, and you gain 1 life.', 'Esika\'s Chariot': 'Let your creatures drive the Chariot, so it can attack.', 'Carrot Cake': 'You have 2 mana left over, so eat the Carrot Cake: 3 life and a new bunny.', 'Food': 'You have 2 mana left over, so eat the Food and gain 3 life.', 'Stocking the Pantry': 'Use a supply from the Pantry to draw a card.', 'Oakhollow Village': 'Use Oakhollow Village: every bunny that arrived this turn grows.', 'Lupinflower Village': 'Give up Lupinflower Village to look for a bunny. You have plenty of lands.', 'Maskwood Nexus': 'You have mana left over, so make a 2/2.', 'Tender Wildguide': 'You don\'t need its mana now, so tap Tender Wildguide to make it bigger.', 'Fabled Passage': 'Use Fabled Passage to find the land you need.', 'Prismatic Vista': 'Use Prismatic Vista to find the land you need.', 'Three Tree City': 'Use Three Tree City: you get one mana for each of your bunnies.', 'Swiftfoot Boots': 'Put the Boots on your best creature to keep it safe.'
  };
  /* s: now. a: what the coach would do. Returns { t: what the bunny says, glow: what to tap }. */
  G.tip = function (s, a) {
    var e = s.pend[0], p, n, w; if (!a) return { t: 'Let me think…' };
    if (e) return { t: G.whyCounter && /^(bumhug|hug)$/.test(e.k) ? (e.k === 'bumhug' ? 'Now one of your creatures grows and can fly. Pick ' : 'One of your creatures gets a counter. Pick ') + sn(M.byId(s, a.tg).k) + '. ' + G.whyCounter(s, e, a.tg) : answer(s, e, a), glow: { ch: a } };
    switch (a.t) {
      case 'land': return { t: (s.turn === 1 ? 'Start with a land. Lands make mana, and you can play one every turn.' : 'Play your land first. You get one every turn.') + missing(s, a.k) + ' Tap ' + sn(a.k) + '.', glow: { k: a.k, f: 'h' } };
      case 'cast': w = talk(a.k); n = sn(a.k); var t = 'Play ' + n + '! ' + mana(s, a) + ' ' + (w.go || '');
        if (typeof a.tg === 'number') t += ' Use it on ' + name(s, a.tg) + '.'; else if (typeof a.tg === 'string' && a.tg[0] === 'x') t += ' Aim it at ' + name(s, a.tg) + '.'; if (a.alt === 'off') t += ' Pay the 2 extra, so it brings a little copy.';
        if (bumOut(s) && a.k !== BUM) t += bumUses(s) === 1 ? ' It\'s your second card this turn, so Ms. Bumbleflower also gives you two cards!' : ' Ms. Bumbleflower will make one of your creatures grow and fly.';
        return { t: t.replace(/ +/g, ' ').trim(), glow: a.f === 'c' ? { cmd: 1 } : { k: a.k, f: a.f || 'h' }, act: a };
      case 'ab': p = M.byId(s, a.p); if (C[p.k].ty & 64) return { t: 'Use ' + sn(p.k) + ' once this turn. Pick "' + abName(s, p, a) + '".', glow: { p: p.i }, act: a }; return { t: AB[C[p.k].n] || 'Use ' + sn(p.k) + ': ' + abName(s, p, a) + '.', glow: { p: p.i }, act: a };
      case 'atk': return { t: 'Time to attack! Send ' + (a.as.length === s.bf.filter(function (q) { return M.canAttack(s, q); }).length && a.as.length > 1 ? 'everyone' : crowd(a.as.map(function (x) { return sn(M.byId(s, x[0]).k); }))) + '. ' + attackWhy(s, a.as) + homeWhy(s, a.as), glow: { attack: 1 }, act: a };
      case 'dmg': return { t: 'Everyone has decided. Now the creatures hit!', glow: { dmg: 1 } }; case 'next': return { t: 'Nothing to do right now. On to your next turn!', glow: { next: 1 } };
      case 'end': var hold = s.hand.filter(function (c) { return (C[c].saves || C[c].counters) && M.canPay(s, C[c].c); })[0], left = M.manaLeft(s); return { t: hold !== undefined ? 'End your turn, and keep your mana for ' + sn(hold) + '. You can use it if someone goes after your cards.' : left === 0 ? 'You\'ve used all your mana. Nice! End your turn.' : 'That\'s everything worth doing. End your turn.', glow: { end: 1 } };
      default: return { t: M.label(s, a) + '.', glow: {} };
    }
  };
  /* The moving picture that goes with the advice (see art.js). */
  G.scene = function (s, a) {
    if (!a) return 'think'; var e = s.pend[0], d; if (e) return { bumwho: 'give', tat: 'give', bumhug: 'counter', hug: 'counter', spread: 'counter', block: 'block', respond: 'respond', copytok: 'twice', scry: 'card', find: 'card', dig: 'card' }[e.k] || 'plan';
    switch (a.t) {
      case 'land': return 'mana'; case 'end': case 'next': return 'turn'; case 'dmg': return 'attack'; case 'atk': return a.as.some(function (x) { return M.kws(s, M.byId(s, x[0])) & KW.FLY; }) ? 'flying' : 'attack';
      case 'ab': d = C[M.byId(s, a.p).k]; return d.ty & 64 ? 'walker' : d.ty & 1 ? 'mana' : 'card'; case 'cast': return a.f === 'c' ? 'commander' : bumOut(s) ? 'bum' : a.k === PUP ? 'pup' : /Rabbit|bunn/i.test(talk(a.k).does) ? 'token' : 'card'; default: return 'plan';
    }
  };
  /* The first n sentences. */
  function first(t, n) { var l = t.replace(/Ms\. /g, 'Ms\u0001').match(/[^.!?]+[.!?]+["']?\s*/g) || [t]; return l.slice(0, n || 1).join('').replace(/Ms\u0001/g, 'Ms. ').trim(); }
  function after(t) { var l = first(t, 1); return t.length > l.length + 2 ? first(t.slice(l.length).trim(), 1) : t; }
  /* The same advice as tip, in one short line, for someone who only wants a nudge. */
  G.hint = function (s, a) {
    var e = s.pend[0], n, w; if (e && G.whyCounter && /^(bumhug|hug|spread)$/.test(e.k)) { n = sn(M.byId(s, a.tg).k); w = G.whyCounter(s, e, a.tg); return 'Pick ' + n + '. ' + (w.indexOf(n + ' becomes') === 0 ? 'It' + w.slice(n.length) : w); } if (e) if (e.k === 'away' && G.whyRemove && typeof a.tg === 'string') return 'Take away ' + name(s, a.tg) + '. ' + G.itself(G.whyRemove(s, M.ref(s, a.tg)), M.ref(s, a.tg).k); if (e) return /^(bumwho|tat|bumhug|hug|discard|bottom)$/.test(e.k) ? after(answer(s, e, a)) : first(answer(s, e, a), 2);
    switch (a.t) {
      case 'land': return 'Play ' + sn(a.k) + '.'; case 'cast': n = 'Play ' + sn(a.k); w = first(talk(a.k).go || ''); if (typeof a.tg === 'number' || (typeof a.tg === 'string' && a.tg[0] === 'x')) return n + ' on ' + name(s, a.tg) + '.' + (G.whyPick ? ' ' + G.itself(G.whyPick(s, a), typeof a.tg === 'number' ? M.byId(s, a.tg).k : M.ref(s, a.tg).k) : ''); return bumOut(s) && a.k !== BUM && bumUses(s) === 1 ? n + '. It\'s your second card, so you get two more.' : (n + '. ' + w).trim();
      case 'atk': return 'Attack with ' + (a.as.length === s.bf.filter(function (q) { return M.canAttack(s, q); }).length && a.as.length > 1 ? 'everyone' : crowd(a.as.map(function (x) { return sn(M.byId(s, x[0]).k); }))) + '.'; case 'dmg': return 'Let them hit.'; case 'next': return 'Nothing to do here. On to your turn.';
      case 'end': n = s.hand.filter(function (c) { return (C[c].saves || C[c].counters) && M.canPay(s, C[c].c); })[0]; return 'End your turn' + (n !== undefined ? ', and keep your mana for ' + sn(n) : '') + '.'; default: return first(G.tip(s, a).t);
    }
  };
  /* The one thing even a player who knows the game forgets: what Ms. Bumbleflower adds. Empty when there's nothing to remember. */
  G.remind = function (s) { var u = bumUses(s); return !bumOut(s) || u > 1 || s.pend.length || !M.legal(s).some(function (a) { return a.t === 'cast'; }) ? '' : u ? 'One more card this turn, and Ms. Bumbleflower gives you two cards.' : 'Your next card sets off Ms. Bumbleflower: a card for someone, a counter and flying.'; };
  function abName(s, p, a) { var d = C[p.k].ab[a.a]; return typeof d.n === 'function' ? d.n(s, p, a) : d.n; }
  G.abName = abName;
  function answer(s, e, a) {
    var p = a.tg !== undefined && a.tg !== null ? (typeof a.tg === 'string' ? M.ref(s, a.tg) : M.byId(s, a.tg)) : null, n = p ? sn(p.k) : '', c = a.k !== undefined ? sn(a.k) : '';
    switch (e.k) {
      case 'bumwho': case 'tat': return 'Someone gets a card. Pick ' + M.OPP[a.o] + ', who is furthest behind. That helps the scary players the least.';
      case 'bumhug': return 'Now one of your creatures grows and can fly. Pick ' + n + ': ' + (p.k === PUP && s.used.indexOf(p.i) < 0 && M.myCreatures(s).length > 1 ? 'when the Pup grows, everyone else grows too.' : M.canAttack(s, p) && s.ph === 'm1' && !s.went ? 'it can attack right now, and flying makes it hard to block.' : 'the counter stays, so it will be bigger from now on.');
      case 'hug': return 'One of your creatures gets a +1/+1 counter. ' + n + ' is a good choice.'; case 'spread': return 'Give this counter to ' + n + '.'; case 'copytok': return 'Copy your best token: ' + n + '.';
      case 'dig': return a.v ? 'None of these can come with you. The rest go to the bottom.' : 'Take ' + c + '. The others go to the bottom of your deck.'; case 'away': return 'Take away ' + name(s, a.tg) + '. It\'s the best thing you can reach.'; case 'shards': return a.v ? 'There\'s nothing worth breaking.' : 'Break ' + name(s, a.tg) + '!';
      case 'warren': return a.v === 'rab' ? 'Pick the new bunny. It joins the attack, and you keep it afterward.' : 'You\'re attacking with several creatures, so make them all bigger.'; case 'season': return a.v === 'rab' ? 'Spend a paw on a bunny.' : a.v === 'away' ? 'Spend two paws to take away ' + name(s, a.tg) + '.' : a.v === 'back' ? 'Spend three paws to bring back ' + c + '.' : 'That\'s enough.'; case 'brew': return a.v ? 'Let ' + (a.v === 1 ? 'them' : 'all of them') + ' draw. Each one makes your new creatures bigger.' : 'Don\'t give anyone a card this time.';
      case 'find': return a.v ? 'You don\'t need anything from there.' : 'Take ' + c + '.' + ((C[a.k].ty & 1) ? missing(s, a.k) : ''); case 'scry': return a.v === 'keep' ? 'You\'ll be happy to draw ' + sn(e.cards[0]) + ', so keep it on top.' : 'You don\'t need ' + sn(e.cards[0]) + ' right now, so move it to the bottom.'; case 'arrange': return 'You want ' + c + ' first.';
      case 'discard': return 'You can only keep seven cards. Let ' + c + ' go: you need it least.'; case 'bottom': return 'You took a new hand, so one card goes back. Let ' + c + ' go.';
      case 'respond': return a.v ? 'You can\'t stop this one, or it isn\'t worth it. Let it happen.' : 'You can stop this! Use ' + M.label(s, a) + '.';
      case 'block': if (a.act) return 'Use this first: ' + M.label(s, a.act) + '.'; return blockSay(s, a.bl || []);
      default: return 'Pick "' + M.label(s, a) + '".';
    }
  }
  function blockSay(s, bl) {
    var at = M.PEND.block.at(s), n = 0; at.forEach(function (x) { if (!bl.some(function (z) { return z[1] === x.i; })) n += Math.max(0, M.power(s, x)); });
    if (!bl.length) return 'Don\'t block this time. You lose ' + n + ' life, and you have ' + s.life + '. Your creatures are worth more than that.';
    var z = bl[0], p = M.byId(s, z[0]), q = M.ref(s, 'x' + z[1]), u = M.F.duel(s, q, p); return 'Block ' + sn(q.k) + ' with ' + sn(p.k) + '. ' + (u[0] && !u[1] ? 'Yours wins that fight!' : u[0] ? 'They beat each other, and that\'s a good trade.' : u[1] ? 'You lose it, but it saves you.' : 'Nobody gets hurt.') + (n ? ' You still lose ' + n + ' life.' : '');
  }
  /* What would happen to each attacker with these blocks, for the block screen. */
  G.fight = function (s, q, p) { var u = M.F.duel(s, q, p); return u[0] && !u[1] ? ['You win this fight', 'good'] : u[0] ? ['They beat each other', 'even'] : u[1] ? ['You lose ' + sn(p.k), 'bad'] : ['Nobody gets hurt', 'good']; };

  // ---- lessons: each one once, when it fits. Id, scene (see art.js), title, words, when. s: now, a: what the guide suggests
  var L = G.lessons = [
    ['goal', 'goal', 'The goal', function (s) { var l = alive(s), n = l.length; return 'Your creatures attack, and that takes life away. ' + (n === 1 ? M.OPP[l[0]] + ' starts with ' + s.opp[l[0]].l + ' life, and you have ' + s.life + '. When ' + M.OPP[l[0]] + ' runs out of life, you win.' : 'Everyone starts with 40 life. When you run out of life, you\'re out. The last one left wins.'); }, function (s) { return s.turn === 1 && s.ph === 'm1' && !s.bf.length; }],
    ['mana', 'mana', 'Lands are your money', 'To pay for cards, you need mana, and mana comes from lands. Turn a land sideways and it gives you one mana. That\'s called tapping. On your next turn your lands stand back up, so you get all of your mana back, every turn.', function (s) { return s.ld > 0 && s.turn === 1 && s.ph === 'm1'; }],
    ['new', 'new', 'New creatures wait one turn', 'A creature can\'t attack on the turn it arrives. It has to wait until your next turn. It can already block for you, though.', function (s) { return s.ph === 'm1' && s.bf.some(function (p) { return M.isCreature(p) && p.sk; }); }],
    ['turn', 'turn', 'Your turn', function (s) { return 'Every turn goes in the same order. Stand your cards back up, then draw a card. ' + (s.dr.length ? 'You drew ' + sn(s.dr[0]) + '. ' : '') + 'Play a land and any cards you can pay for. Then you can attack.'; }, function (s) { return s.turn === 2 && s.ph === 'm1'; }],
    ['attack', 'attack', 'Attacking', 'Pick who to send, and turn them sideways. If nobody blocks, the other player loses that much life. Creatures that attacked can\'t block until your next turn, so you can send a few and keep a few home.', function (s, a) { return a && a.t === 'atk'; }],
    ['token', 'token', 'Your bunnies are tokens', 'They\'re real creatures, but they come from other cards, not from your deck. They attack and block like everybody else.', function (s) { return s.bf.some(function (p) { return M.isTok(p) && M.isCreature(p); }); }],
    ['commander', 'commander', 'Your commander', 'This is Ms. Bumbleflower, your commander. She waits off to the side, not in your deck. On your turn, you can play her whenever you have the mana: one green, one white, one blue, and one of any color.', function (s, a) { return a && a.t === 'cast' && a.f === 'c'; }],
    ['bum', 'bum', 'Say it out loud', 'A card for them, a counter, and flying! That\'s what happens every time you play a card now. Lands don\'t count. If it\'s your second card this turn, you also draw two cards. So two cheap cards beat one big one.', function (s) { return bumOut(s) && !s.pend.length && s.ph !== 'ot'; }],
    ['give', 'give', 'Who gets the free card?', 'It feels strange to give someone a card. But you choose who gets it. Give it to whoever is losing: they need it most, and they\'re the least dangerous. Or make a deal: "This card is yours if you don\'t attack me this turn."', function (s) { return s.pend[0] && s.pend[0].k === 'bumwho'; }],
    ['counter', 'counter', 'Making creatures bigger', 'A +1/+1 counter makes a creature bigger, and it stays that way. A 1/1 is now a 2/2: it hits harder, and it takes more damage to beat it.', function (s) { return s.pend[0] && (s.pend[0].k === 'bumhug' || s.pend[0].k === 'hug'); }],
    ['flying', 'flying', 'Fly over everyone', 'A creature that\'s flying can only be blocked by something else that flies, or that has a word called reach. Most creatures can\'t stop it.', function (s, a) { return a && a.t === 'atk' && a.as.some(function (x) { return M.kws(s, M.byId(s, x[0])) & KW.FLY; }); }],
    ['block', 'block', 'Someone attacks you', 'You never have to block. It\'s often fine to lose a little life. If you do block, both creatures hit each other at the same time. The stronger one survives. If they\'re the same size, both of them are defeated.', function (s) { return s.pend[0] && s.pend[0].k === 'block'; }],
    ['respond', 'respond', 'The last card played goes first', 'Someone is playing a card, and you can answer it. Yours happens first. If you want to save something, now is the time. Once it\'s gone, it\'s too late.', function (s) { return s.pend[0] && s.pend[0].k === 'respond'; }],
    ['tax', 'tax', 'Your commander can come back', 'If Ms. Bumbleflower is defeated, she isn\'t gone for good. She\'s back in her spot, and you can play her again. But she costs two more each time: four mana, then six, then eight.', function (s) { return s.tax > 0 && s.cz && s.ph === 'm1' && !s.pend.length; }],
    ['walker', 'walker', 'A helper with a number', 'Elspeth and Ajani aren\'t creatures. They do one thing for you on each of your turns, and you pick which. The number goes up or down each time. At 0, they leave.', function (s) { return s.bf.some(function (p) { return C[p.k].ty & 64; }); }],
    ['crown', 'crown', 'You wear the crown', 'You\'re the monarch. You draw an extra card each turn. But if someone\'s creature hits you, they take the crown.', function (s) { return s.mon === 1; }]
  ];
  G.lesson = function (s, a, seen) { for (var i = 0; i < L.length; i++) if (!seen[L[i][0]] && L[i][4](s, a)) return { id: L[i][0], pic: L[i][1], title: L[i][2], text: typeof L[i][3] === 'function' ? L[i][3](s) : L[i][3] }; return null; };
  /* The lessons she can look at any time, from the front page: how the game works, then her deck. Straight from the two videos. */
  G.school = [
    ['How to play', [
      ['goal', 'The goal', ['Usually four people play, and everyone is on their own. Each of you starts with forty life.', 'When you run out of life, you\'re out. The last person left wins.', 'You can make deals, and help each other along the way. But only one person wins in the end.']],
      ['card', 'How to read a card', ['At the top is its name. In the corner is its cost. That\'s what you pay to play it.', 'The middle line tells you what kind of card it is. The box below says what it does. If you\'re ever unsure, read this part out loud.', 'Creatures have two numbers in the corner. The first is how hard it hits. The second is how much damage it can take.']],
      ['mana', 'Lands are your money', ['To pay for cards, you need mana. Mana comes from lands. You can play one land each turn.', 'To use a land, turn it sideways. That\'s called tapping. Each one gives you one mana.', 'At the start of your next turn, your lands stand back up. So you get all of your mana back, every turn.']],
      ['turn', 'Your turn', ['Every turn goes in the same order. First, stand all your cards back up. Then draw a card.', 'Now play a land, and play any cards you can pay for. Then you can attack. You don\'t have to.', 'After attacking, you can play more cards. Then say you\'re done, and it\'s the next person\'s turn.']],
      ['attack', 'Attacking', ['When you attack, turn your creature sideways, and pick which player it attacks. If nobody blocks, that player loses life. A 3/3 takes away three.', 'A creature can\'t attack on the turn it arrives. It has to wait until your next turn.', 'Attacking turns it sideways, so it can\'t block until your next turn.']],
      ['block', 'Blocking', ['They can block with a creature of their own. Both creatures hit each other at the same time. The stronger one survives.', 'If they\'re the same size, both of them are defeated.', 'You never have to block. If someone sends a big creature at you, it\'s often fine to lose a little life. And at the end of every turn, all the damage on creatures goes away.']],
      ['flying', 'Flying', ['A creature that\'s flying can only be blocked by something else that flies, or that has a word called reach. Most creatures can\'t stop it.']],
      ['respond', 'The last card played goes first', ['Sometimes people play cards to answer each other. When that happens, the last card played happens first.', 'Say someone tries to remove Ms. Bumbleflower. You answer with Tamiyo\'s Safekeeping. Yours happens first, and their card does nothing.', 'So if you want to save something, speak up right away. Once it\'s gone, it\'s too late.']]]],
    ['Your deck', [
      ['plan', 'The plan', ['The plan has three steps. First, make lots of bunnies.', 'Then make them bigger.', 'Then fly over everyone, and attack.']],
      ['bum', 'Meet Ms. Bumbleflower', ['While she\'s in play, every card you play does something extra. Lands don\'t count.', 'First, you pick an opponent, and they draw a card. Then one creature gets a +1/+1 counter, and it can fly until the end of the turn.', 'And if it\'s your second card that turn, you also draw two cards. So two cheap cards in one turn are often better than one big one.']],
      ['give', 'Who gets the free card?', ['It feels strange to give someone a card. But you choose who gets it.', 'Give it to whoever is losing. They need it most, and they\'re the least dangerous.', 'Or use it to make a friend. You can say, "This card is yours if you don\'t attack me this turn." Deals like that are allowed.']],
      ['hand7', 'Which hands to keep', ['Keep your hand if you have two, three, or four lands, and at least two cards you can play early.', 'If not, put it back, shuffle, and draw seven new cards. The first time is free.']],
      ['pup', 'Your best pair', ['Ms. Bumbleflower and Generous Pup! Play any card, and put her counter on the Pup.', 'When the Pup gets a counter, every other creature you have gets one too. One card, and everybody grew. It works once each turn.']],
      ['twice', 'Twice the bunnies', ['Normally, Hop to It makes three bunnies. But with Anointed Procession in play, it makes six.', 'Anything that makes one token for you makes two instead.']],
      ['lead', 'Finneas leads the attack', ['When Finneas attacks, every other bunny gets a +1/+1 counter. Even the ones that stayed home.', 'With ten or more power on your side, you also draw a card. And next turn, they grow again.']],
      ['cat', 'A new cat every turn', ['Ocelot Pride is a family of cats, and it costs just one mana. If you gain any life on your turn, you get a new cat when your turn ends.', 'Kwain can do that every turn. Turn Kwain sideways, and everyone draws a card and gains a life, including you.']],
      ['should', 'Should I attack?', ['Attack if your creature can fly and they have nothing that flies. Or if all of their creatures are turned sideways.', 'Stay home if they have bigger creatures ready to block, or if two players could attack you back.', 'And it isn\'t all or nothing. You can send a few, and keep a few home.']],
      ['forty', 'Your surprise win', ['Felidar Sovereign is a big cat that costs six. If it\'s still there when your next turn starts, and you have forty life or more, you win the whole game. Right there.', 'People will try to stop it. So if you can, wait until you can protect it too.']],
      ['oops', 'Easy mistakes', ['Forgetting to play a land. It happens to everyone.', 'Playing every creature you have. One card can clear them all, so keep one or two in your hand.', 'Being afraid to attack. Your deck is good at it!']]]]
  ];

  // ---- after the turn
  G.carrots = function (score) { return score >= 88 ? 5 : score >= 70 ? 4 : score >= 45 ? 3 : 2; };
  G.cheer = function (n) { return n === 5 ? 'Perfect turn!' : n === 4 ? 'Lovely turn!' : n === 3 ? 'Good turn!' : 'Nice try!'; };
  /* What went well. a: when your turn began, b: when you ended it (or now), acts: what you did. */
  G.praise = function (a, b, acts) {
    var o = [], casts = acts.filter(function (x) { return x.t === 'cast' || (x.act && x.act.t === 'cast'); }), land = acts.some(function (x) { return x.t === 'land'; }), atk = acts.filter(function (x) { return x.t === 'atk'; })[0], dmg = 0, out = [], cr = M.myCreatures(b).length - M.myCreatures(a).length, uses = bumUses(b);
    a.opp.forEach(function (p, i) { if (p.out) return; if (b.opp[i].out) out.push(M.OPP[i]); else dmg += Math.max(0, p.l - b.opp[i].l); });
    if (out.length) o.push('You knocked ' + group(out) + ' out of the game!'); if (uses >= 2) o.push('You played two cards with Ms. Bumbleflower in play, and got two extra cards for it.'); if (atk && dmg > 0) o.push('Your attack did ' + dmg + ' damage.'); if (casts.some(function (x) { return ck(x) === BUM; })) o.push('Ms. Bumbleflower is in play. Now every card does extra.');
    if (cr >= 3) o.push('You have ' + cr + ' more creatures than before.'); if (b.lg >= 2) o.push('You gained ' + b.lg + ' life.'); if (land && casts.length && M.manaLeft(b) === 0) o.push('You played a land and used all your mana.'); else if (land && casts.length) o.push('You played a land and ' + (casts.length > 1 ? plural(casts.length, 'card') : sn(ck(casts[0]))) + '.'); else if (land) o.push('You played a land. That\'s the most important thing in the first turns.'); else if (casts.length) o.push('You played ' + group(casts.map(function (x) { return sn(ck(x)); })) + '.');
    if (!o.length) o.push(b.life >= a.life ? 'You kept your life total safe.' : 'You made it through the turn.'); return o.slice(0, 2);
  };
  var HEAD = { win: 'You could have won this turn!', knock: 'You could have knocked someone out.', land: 'You had a land to play.', landpick: 'Another land was better.', attack: 'More of your creatures could have attacked.', home: 'Someone should have stayed home.', cast: 'There was a better card to play.', wait: 'That card could wait.', who: 'Another player was a better choice.', block: 'Another way to block was better.', order: 'The order matters.', hold: 'Keep a little mana ready.', save: 'You could have answered that.', aim: 'Someone else needed that more.', ability: 'You had something else to use.', find: 'Another card was better to take.', choice: 'Another choice was better.', use: 'You could have used it another way.' };
  /* One thing to try next time, from the part of the turn that cost the most. */
  G.nextTime = function (rs) { var b = null; rs.forEach(function (r) { if (r && r.loss > 0.12 && (!b || r.loss > b.loss)) b = r; }); if (!b) return null; var j = (b.kinds || []).indexOf('win') >= 0 ? 'win' : (b.kinds || [])[0]; return { head: HEAD[j] || 'There was a slightly better way.', why: (b.why || [])[j === 'win' && b.why.length > 1 ? 1 : 0] || '', best: b.best, more: b.more }; };

  // ---- stickers: id, picture, name, how to get it
  G.stickers = [['land', '🌱', 'First land', 'Play a land'], ['friend', '🐾', 'First friend', 'Play a creature'], ['bunny', '🐰', 'Bunny maker', 'Make a bunny token'], ['star', '🌸', 'The star arrives', 'Play Ms. Bumbleflower'], ['attack', '⭐', 'Charge!', 'Hit someone with an attack'], ['fly', '🦋', 'Flying bunny', 'Hit someone with a creature that flies'], ['two', '🎁', 'Two for one', 'Get Ms. Bumbleflower\'s two extra cards'], ['carrot', '🥕', 'Perfect turn', 'Get five carrots for a turn'], ['furby', '👀', 'Furby friend', 'Play a Furby card'], ['cat', '🐱', 'Cat person', 'Have two cats in play'], ['dog', '🐶', 'Good pup', 'Play a dog'], ['crowd', '🎉', 'Bunny party', 'Have eight creatures at once'], ['big', '💪', 'Big bunny', 'Have a creature with 8 power'], ['life', '💖', 'Full of life', 'Have 50 life'], ['crown', '👑', 'Royalty', 'Become the monarch'], ['no', '✋', 'No, thank you', 'Stop or answer someone\'s card'], ['shield', '🛡️', 'Good defense', 'Block an attacker'], ['win1', '🏆', 'First win', 'Win your first game'], ['win3', '🌈', 'Three friends', 'Win against three opponents'], ['win4', '💎', 'Just like the real table', 'Win at full strength']];
  var FURBY = ['Sol Ring', 'Arcane Signet', 'Chromatic Lantern', 'Command Tower', 'Explore', 'Inspiring Call', 'Distant Melody', 'Serum Visions', 'Miscast', 'Tamiyo\'s Safekeeping', 'Spellskite'].map(k);
  G.FURBY = FURBY;
  /* Which stickers has she just earned? b: before the action, s: after it, a: the action. */
  G.earned = function (b, a, s) {
    var o = [], x = a.act || a, d = x.k !== undefined && (x.t === 'cast' || x.t === 'land') ? C[x.k] : null, cr = M.myCreatures(s); function has(f) { return s.bf.some(f); }
    if (x.t === 'land') o.push('land'); if (d && (d.ty & 2)) o.push('friend'); if (has(function (p) { return p.k === k('Rabbit') && M.isTok(p); })) o.push('bunny'); if (x.t === 'cast' && x.k === BUM) o.push('star'); if (d && FURBY.indexOf(x.k) >= 0) o.push('furby'); if (d && /\bDog\b/.test(d.sub)) o.push('dog'); if (cr.filter(function (p) { return /\bCat\b/.test(C[p.k].sub); }).length >= 2) o.push('cat');
    if (b.ph === 'cb' && s.ph !== 'cb' && b.atk) { var hit = b.opp.some(function (p, i) { return !p.out && (s.opp[i].l < p.l || s.opp[i].out); }); if (hit) { o.push('attack'); if (b.atk.some(function (z) { var p = M.byId(b, z[0]); return p && (M.kws(b, p) & KW.FLY) && !((b.blk || {})[z[0]] || []).length; })) o.push('fly'); } }
    if (bumUses(s) === 2 && bumUses(b) === 1) o.push('two'); if (cr.length >= 8) o.push('crowd'); if (cr.some(function (p) { return M.power(s, p) >= 8; })) o.push('big'); if (s.life >= 50) o.push('life'); if (s.mon === 1) o.push('crown'); if (b.pend[0] && b.pend[0].k === 'respond' && a.act) o.push('no'); if (b.pend[0] && b.pend[0].k === 'block' && (a.bl || []).length) o.push('shield'); return o;
  };
  /* What they did, as a story: [{who, lines: [{t, k: cards to show}]}] from the log. */
  G.story = function (log) {
    var o = [], cur = null; log.forEach(function (t) { var m = /^— (.+)'s turn —$/.exec(t); if (m) { cur = { who: m[1], lines: [] }; o.push(cur); return; } if (/^—/.test(t)) { cur = null; return; } if (cur) cur.lines.push({ t: t, k: cardsIn(t) }); }); return o;
  };
  var NAMES = null; function cardsIn(t) { if (!NAMES) NAMES = C.filter(function (d) { return d.n.length > 4 && !/^Plain /.test(d.n); }).map(function (d) { return [d.n, d.k]; }).sort(function (a, b) { return b[0].length - a[0].length; }); var o = [], x = t; NAMES.forEach(function (n) { if (x.indexOf(n[0]) >= 0) { o.push(n[1]); x = x.split(n[0]).join('~'); } }); return o.slice(0, 2); }
  G.cardsIn = cardsIn;
})(typeof globalThis !== 'undefined' ? globalThis.MTG : self.MTG);
