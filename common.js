// Questions and cards that more than one deck uses.
'use strict';
if (typeof require !== 'undefined' && typeof MTG === 'undefined') require('./engine.js');
(function (M) {
  var C = M.CARDS, K = M.KW, add = M.add;
  function sub(n) { return function (d) { return (d.ty & 1) && d.sub.indexOf(n) >= 0; }; }
  var FILT = M.FILT = { creature: function (d) { return d.ty & 2; }, basic: function (d) { return d.basic; }, forest: sub('Forest'), heath: function (d) { return sub('Forest')(d) || sub('Plains')(d); }, island: sub('Island'), artifact: function (d) { return d.ty & 4; }, artifact2: function (d) { return (d.ty & 4) && d.c.tot === 2; }, mv2: function (d) { return !(d.ty & 1) && d.c.tot === 2; }, spell: function (d) { return d.ty & 48; }, sorcery: function (d) { return d.ty & 32; }, bluinst: function (d) { return (d.ty & 16) && (d.col & 2); }, farseek: function (d) { return sub('Plains')(d) || sub('Island')(d) || sub('Swamp')(d) || sub('Mountain')(d); } };

  /* Search your library. to: top, hand, bf (play), bft (play, tapped), split (first tapped into play, second to hand).
     auto: no need to ask when there is only one kind to find. any: the same name may be taken twice. */
  M.search = function (s, o) { s.pend.push(Object.assign({ k: 'find', got: [], left: 1 }, o)); };
  M.PEND.find = {
    ask: function (s, e) { if (!e.got.length) return e.ask; var g = M.group(e.got.map(function (x) { return C[x].n; })); return e.any ? e.ask + ' Chosen: ' + g + '.' : e.ask.split(':')[0] + ': you have ' + g + '. You can take ' + (e.left === 1 ? 'one more.' : e.left + ' more.'); },
    opts: function (s, e) {
      var o = []; M.uniq(s.lib.slice().sort(function (a, b) { return a - b; })).forEach(function (x) { if (!FILT[e.ok](C[x]) || (e.max !== undefined && C[x].c.tot > e.max)) return; if (!e.any && e.got.indexOf(x) >= 0) return; if (e.to === 'bf' && C[x].shock) o.push({ k: x, pay: 1 }, { k: x, pay: 0 }); else o.push({ k: x }); });
      return e.auto && o.length && !(e.may && s.kt) ? o : o.concat([{ v: 'none' }]); // may: you can leave a top card you know where it is
    },
    skip: function (s, e) { if (!e.auto) return false; var o = this.opts(s, e); if (o.length > 1) return false; this.go(s, e, o[0]); return true; },
    go: function (s, e, a) {
      if (a.k !== undefined) { M.takeFromLib(s, a.k); e.got.push(a.k); if (a.pay) e.pay = 1; e.left--; if (e.left > 0) { s.pend.unshift(e); return; } }
      if (e.may && !e.got.length) return;
      M.shuffle(s);
      if (e.got.length) M.say(s, 'You find ' + e.got.map(function (x) { return C[x].n; }).join(' and ') + '.');
      if (e.to === 'top') e.got.forEach(function (x) { s.lib.push(x); s.kt++; });
      else if (e.to === 'bf' || e.to === 'bft') { if (e.got.length) { if (e.pay) M.gain(s, -2); M.enter(s, e.got, { tp: e.to === 'bft' ? 1 : 0, pay: e.pay }); } }
      else if (e.to === 'split') { s.hand.push.apply(s.hand, e.got.slice(1)); if (e.got.length) M.enter(s, [e.got[0]], { tp: 1 }); }
      else s.hand.push.apply(s.hand, e.got);
    },
    lab: function (s, e, a) { return a.v ? (e.got.length ? 'That\'s all' : 'Take nothing') : C[a.k].n + (a.pay ? ', pay 2 life' : a.pay === 0 ? ', tapped' : ''); }
  };

  /* Take the top n cards off to look at them. */
  M.lift = function (s, n) { n = Math.min(n, s.lib.length); if (n > s.kt) s.saw++; var l = []; for (var i = 0; i < n; i++) l.push(s.lib.pop()); s.kt = Math.max(0, s.kt - n); s.kb = Math.min(s.kb, s.lib.length); return l; };
  M.bottom = function (s, l) { l.forEach(function (k) { s.lib.unshift(k); s.kb++; }); };
  /* Put them back in any order: the first one picked is the one you draw next. */
  M.PEND.arrange = {
    ask: function (s, e) { return e.put.length ? 'And then?' : (e.t || 'Your top cards') + ': which one do you draw first?'; },
    opts: function (s, e) { return M.uniq(e.cards).map(function (k) { return { k: k }; }); },
    skip: function (s, e) { if (e.cards.length > 1 && M.uniq(e.cards).length > 1) return false; e.put = e.put.concat(e.cards); e.cards = []; this.done(s, e); return true; },
    go: function (s, e, a) { e.put.push(a.k); e.cards.splice(e.cards.indexOf(a.k), 1); s.pend.unshift(e); },
    done: function (s, e) { e.put.slice().reverse().forEach(function (k) { s.lib.push(k); s.kt++; }); e.put = []; }
  };
  /* Look at cards one at a time: keep on top or put on the bottom (or in the graveyard, for surveil). */
  M.PEND.scry = {
    ask: function (s, e) { return 'You see ' + C[e.cards[0]].n + '. Keep it on top?'; },
    opts: function (s, e) { return [{ v: 'keep' }, { v: 'away' }]; },
    go: function (s, e, a) {
      var k = e.cards.shift(); if (a.v === 'keep') e.put.push(k); else if (e.grave) { M.bin(s, k); } else M.bottom(s, [k]);
      if (e.cards.length) { s.pend.unshift(e); return; } s.pend.unshift({ k: 'arrange', cards: e.put, put: [], t: 'Kept' });
    },
    lab: function (s, e, a) { return a.v === 'keep' ? 'Keep it on top' : e.grave ? 'Into the graveyard' : 'Put it on the bottom'; }
  };
  M.scry = function (s, n, grave) { var l = M.lift(s, n); if (l.length) s.pend.push({ k: 'scry', cards: l, put: [], grave: grave ? 1 : 0 }); };

  M.PEND.riot = {
    ask: function (s, e) { return 'Rhythm of the Wild: ' + C[M.byId(s, e.i).k].n + ' gets one of these.'; }, opts: function () { return [{ v: 'haste' }, { v: 'counter' }]; }, skip: function (s, e) { return !M.byId(s, e.i); },
    go: function (s, e, a) { var p = M.byId(s, e.i); if (a.v === 'haste') p.kw |= K.HA; else M.addC(s, p, 1); }, lab: function (s, e, a) { return a.v === 'haste' ? 'Haste: it can attack now' : 'A +1/+1 counter'; }
  };
  /* A card you may cast without paying: hand or elsewhere if you don't. */
  M.freeWays = function (s, k) { var d = C[k]; if (d.needs && !d.needs(s)) return []; return M.ways(s, k, 'free').filter(function (o) { return !o.alt && !o.x; }).map(function (o) { return Object.assign({ v: 'cast' }, o); }); };
  M.PEND.offer = {
    ask: function (s, e) { return e.ask + ' ' + C[e.card].n + '. Cast it for free?'; },
    opts: function (s, e) { return M.freeWays(s, e.card).concat([{ v: 'no' }]); },
    // then: what the discover sets off. It happens before the spell you just cast does.
    go: function (s, e, a) { if (e.then) s.pend.push.apply(s.pend, e.then); if (a.v === 'cast') { M.cast(s, e.card, a, 'free', 0); return; } var k = e.card, b = e.els === 'im' && M.byId(s, e.i); if (b) { b.im = [k]; M.say(s, C[k].n + ' stays hidden.'); return; } if (e.els === 'hand') s.hand.push(k); else if (e.els === 'bottom') M.bottom(s, [k]); else M.bin(s, k, 'exile'); M.say(s, C[k].n + (e.els === 'hand' ? ' goes to your hand.' : e.els === 'bottom' ? ' goes to the bottom.' : ' stays exiled.')); },
    lab: function (s, e, a) { if (a.v === 'no') return e.els === 'hand' ? 'Put it in your hand' : 'Don\'t cast it'; return M.label(s, Object.assign({}, a, { t: 'cast', k: e.card, f: 'free' })); }
  };

  /* What the opponents' lands can make: Ann white and blue, Bob black and red, Cal black and green. Nobody has a land before your first turn. */
  M.theirColors = function (s) { var m = 0; if (s.rd > 0) s.opp.forEach(function (o, i) { if (!o.out) m |= [3, 12, 20][i]; }); return [m, m ? 1 : 0]; };

  /* A token for an opponent. */
  M.tokenFor = function (s, i, n, sz) { if (s.opp[i].out) return; if (s.fi) M.F.tok(s, i, M.K[n], 1, { sz: sz }); else M.enterFoe(s, i, M.K[n], { sz: sz }); };
  /* You gain control of something of theirs. Plain ones become a plain 3/3, as before. */
  M.steal = function (s, p) { var k = p.k, plain = C[k].tok; M.leaveFoe(s, p, 'taken'); if (plain) M.enter(s, [M.K['Borrowed creature']]); else M.enter(s, [k], { tok: 2 }); };

  // ---- cards in more than one deck
  add('Arcane Signet', '{2}', 'Artifact', '', { manaNow: function (s) { return [M.DECKS[s.deck].mask, 1]; }, keep: -0.5, tx: 'Taps for one mana of any of your commander\'s colors.', why: 'An extra mana every turn from now on.' });
  add('Sensei\'s Divining Top', '{1}', 'Artifact', '', {
    keep: 0, tx: 'One mana: look at your top three cards and put them back in any order. Or tap it: draw a card, and the Top goes on top of your library.', why: 'You choose what you draw next.',
    ab: [{ n: 'look at your top three cards', m: '{1}', run: function (s) { s.pend.push({ k: 'arrange', cards: M.lift(s, 3), put: [], t: 'Top three' }); } }, { n: 'draw a card, then the Top goes on your library', m: '', tap: 1, run: function (s, p) { M.draw(s, 1, 'Divining Top'); if (s.bf.indexOf(p) >= 0) { M.leave(s, p, 'lib'); s.kt++; } } }]
  });
  add('Treasure', '', 'Token Artifact — Treasure', '', { tok: 1, mana: ['WUBRG'], sacMana: 1, keep: 5, tx: 'Tap and sacrifice it: one mana of any color.' });
})(MTG);
