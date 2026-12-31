// Why: what a mistake cost and what it teaches, why one creature should get the counter, and a nudge that makes her think before it answers.
// Everything said here is worked out from the table in front of her. Nothing is claimed that the state doesn't show.
'use strict';
(function (M) {
  var C = M.CARDS, F = M.F, G = M.GUIDE, T = M.TALK, K = M.K, KW = M.KW, BUM = K['Ms. Bumbleflower'], PUP = K['Generous Pup'], group = M.group, COL = ['white', 'blue', '', '', 'green'];
  function set(l) { var o = {}; l.forEach(function (n) { if (K[n] === undefined) throw Error('no card ' + n); o[K[n]] = 1; }); return o; }
  var FETCH = set(['Prismatic Vista', 'Fabled Passage']), REMOVE = set(['Swords to Plowshares', 'Generous Gift', 'Food Coma', 'Sheltered by Ghosts']), MANA = set(['Sol Ring', 'Arcane Signet', 'Chromatic Lantern', 'Utopia Sprawl', 'Farseek', 'Cultivate', 'Tender Wildguide', 'Enduring Vitality']),
    TEAM = set(['Swiftfoot Boots', 'Maskwood Nexus', 'Patchwork Banner', 'Distant Melody', 'Inspiring Call', 'Valley Questcaller', 'Finneas, Ace Archer', 'Goreclaw, Terror of Qal Sisma']), TOKENS = set(['Anointed Procession', 'Caretaker\'s Talent']), MULTI = set(['Hop to It', 'Tempt with Bunnies', 'Season of the Burrow', 'For the Common Good', 'Head of the Homestead', 'Esika\'s Chariot', 'Elspeth, Sun\'s Champion']), MAKERS = set(['Hop to It', 'Tempt with Bunnies', 'Carrot Cake', 'Season of the Burrow', 'For the Common Good', 'Head of the Homestead', 'Esika\'s Chariot', 'Elspeth, Sun\'s Champion', 'Leonin Warleader', 'Warren Warleader', 'Court of Grace', 'Crested Sunmare', 'Ocelot Pride']);
  function sn(c) { return C[c].sn.replace(', resting', ''); }
  function many(n, w) { return (n || 'no') + ' ' + w + (n === 1 ? '' : 's'); }
  function pt(s, p) { return M.power(s, p) + '/' + M.tough(s, p); }
  function live(s) { return [0, 1, 2].filter(function (i) { return !s.opp[i].out; }); }
  function stands(s, j) { return s.opp[j].bf.filter(function (p) { return M.isCreature(p) && !p.tp; }); }
  function theirs(q) { return M.OPP[q.w - 1] + '\'s ' + sn(q.k); }
  function hits(s, j) { return s.opp[j].bf.filter(M.isCreature).reduce(function (n, p) { return n + Math.max(0, M.power(s, p)); }, 0); }
  function talk(c) { return T.about(C[c]); }
  function first(t) { var l = t.replace(/Ms\. /g, 'Ms\u0001').match(/[^.!?]+[.!?]+["')]*\s*/g) || [t]; return l[0].replace(/\u0001/g, '. ').trim(); }
  function clean(t) { return t.replace(/ +/g, ' ').trim(); }

  // ---- who gets the counter
  /* The creature after n counters, and flying if fly. Only what the counter does: the card she's playing could still be stopped. block: how many of each player's creatures could block it. */
  function grown(s, p, fly, n) {
    var t = M.clone(s), q = M.byId(t, p.i), b = {}; q.c += n; if (fly && n) q.kw |= KW.FLY; live(t).forEach(function (j) { b[j] = stands(t, j).filter(function (z) { return F.canBlock(t, z, q); }).length; });
    return { s: t, p: q, pow: Math.max(0, M.power(t, q)), pt: pt(t, q), block: b };
  }
  function an(x) { return (/^(8|11|18|8\d)\//.test(x) ? 'an ' : 'a ') + x; }
  function now(s, p) { return s.ph === 'm1' && !s.went && M.canAttack(s, p); }
  G.grows = function (s, p) { var e = s.pend[0]; return /^(bumhug|hug|spread)$/.test(e.k) ? 'becomes ' + grown(s, p, e.k === 'bumhug', 1).pt : ''; };
  G.whyCounter = function (s, e, tg) {
    var fly = e.k === 'bumhug', p = M.byId(s, tg), n = sn(p.k), mine = M.myCreatures(s), a = grown(s, p, fly, 0), b = grown(s, p, fly, 1), can = now(s, p), l = live(s).slice().sort(function (x, y) { return s.opp[x].l - s.opp[y].l; }), o = '', use = '', j;
    var open = l.filter(function (x) { return !b.block[x]; }), was = open.filter(function (x) { return a.block[x]; });
    if (p.k === PUP && s.used.indexOf(p.i) < 0 && mine.length > 1) { o = 'When the Pup gets a counter, your ' + (mine.length === 2 ? 'other creature gets one too.' : 'other ' + (mine.length - 1) + ' creatures each get one too.') + ' On anyone else, only one creature grows.'; return o; }
    if (can && was.length) { j = was[0]; use = 'open'; o = n + ' becomes ' + an(b.pt) + ' and can attack right now. ' + M.OPP[j] + ' has ' + many(a.block[j], 'creature') + ' that could block it on the ground, but ' + (a.block[j] === 1 ? 'it can\'t' : 'none of them can') + ' block a flyer. That\'s ' + b.pow + ' damage.'; }
    else if (can && open.length) { use = 'free'; o = n + ' becomes ' + an(b.pt) + ' and can attack right now. ' + M.OPP[open[0]] + ' has nobody who can block it, so all ' + b.pow + ' damage gets through.'; }
    else if (can) { use = 'big'; o = n + ' becomes ' + an(b.pt) + ' and can attack right now.' + (l.every(function (x) { return stands(b.s, x).every(function (q) { return !F.canBlock(b.s, q, b.p) || !F.duel(b.s, b.p, q)[0]; }); }) ? ' Nobody who could block it is big enough to beat it.' : (function () { var z = []; l.forEach(function (x) { stands(b.s, x).forEach(function (q) { if (F.canBlock(b.s, q, b.p) && F.duel(b.s, b.p, q)[0]) z.push(q); }); }); return z.length === 1 ? ' Only ' + theirs(z[0]) + ' could block it and win that fight.' : ' ' + z.length + ' of their creatures could block it and win that fight, so look before you attack.'; })()); }
    else if (!p.tp) {
      var top = null; l.forEach(function (x) { b.s.opp[x].bf.forEach(function (q) { if (!M.isCreature(q) || !F.canBlock(b.s, b.p, q)) return; var u = F.duel(b.s, q, b.p), v = F.duel(a.s, M.ref(a.s, 'x' + q.i), a.p); if (v[1] && !u[1] && (!top || M.power(b.s, q) > M.power(b.s, top))) top = q; }); });
      if (top && !fly) { use = 'wall'; o = 'As ' + an(b.pt) + ', ' + n + ' can block ' + theirs(top) + ' and live. Before, it couldn\'t.'; } else if (top) { var g = b.block && (function () { var c = { s: M.clone(b.s) }; c.p = M.byId(c.s, p.i); if (!(M.kws(s, p) & KW.FLY)) c.p.kw &= ~KW.FLY; return c; })(), z = F.duel(g.s, M.ref(g.s, 'x' + top.i), g.p); if (!z[1] && F.canBlock(g.s, g.p, M.ref(g.s, 'x' + top.i))) { use = 'wall'; o = 'As ' + an(b.pt) + ', ' + n + ' can block ' + theirs(top) + ' and live. Before, it couldn\'t.'; } }
    }
    if (!o) { var bp = mine.every(function (q) { return q === p || M.power(s, q) < M.power(s, p); }); o = (mine.some(function (q) { return now(s, q); }) ? 'It\'s close. ' : 'Nobody can attack any more this turn, so this is about later. ') + n + (bp ? ' is your biggest hitter, and the counter stays on.' : ' becomes ' + an(b.pt) + ', and the counter stays on.'); }
    // why not the most tempting other one
    var alt = mine.filter(function (q) { return q.i !== p.i && q.k !== p.k; }).sort(function (x, y) { return M.power(s, y) - M.power(s, x); })[0], why = '';
    if (alt && use && use !== 'wall') { var m = sn(alt.k), c = grown(s, alt, fly, 1); if (alt.tp) why = m + ' is already sideways, so it can\'t attack any more this turn.'; else if (!now(s, alt)) why = m + (alt.sk ? ' just arrived, so it can\'t attack until your next turn.' : ' can\'t attack right now.'); else if (fly && (M.kws(s, alt) & KW.FLY)) why = m + ' can already fly, so flying doesn\'t help it.'; else if (use !== 'big' && !live(s).some(function (x) { return !c.block[x]; })) why = 'Someone could still block ' + m + '.'; }
    return clean(o + ' ' + why);
  };

  // ---- a nudge: what to think about, never which card
  var bare = 0; function danger(s) { if (bare) return ''; var top = -1, n = 0; live(s).forEach(function (j) { var h = hits(s, j); if (h > n) { n = h; top = j; } }); return top >= 0 && n >= Math.max(5, s.life * 0.3) ? M.OPP[top] + '\'s creatures could hit you for ' + n + ' next turn, and you have ' + s.life + ' life. ' : ''; }
  G.nudgeOnly = function (s, a) { bare = 1; try { return G.nudge(s, a); } finally { bare = 0; } }; // without who could hit her, when that's already on the screen
  G.nudge = function (s, a) {
    var e = s.pend[0], m = M.manaLeft(s), n = M.myCreatures(s).length, L, p, l = live(s).slice().sort(function (x, y) { return s.opp[x].l - s.opp[y].l; }), low = l[0]; if (!a) return '';
    if (e) switch (e.k) {
      case 'bumwho': case 'tat': return 'A free card helps whoever gets it. Who is the least dangerous to you right now?';
      case 'bumhug': p = M.byId(s, a.tg); if (p.k === PUP && s.used.indexOf(p.i) < 0 && n > 1) return 'One of your creatures shares its counters with everyone. Which one?'; return now(s, p) ? 'The flying ends with this turn. Who can attack right now, and who would get past their blockers by flying?' : 'Nobody needs to fly any more this turn, but the counter stays. Who will you use the most next turn?';
      case 'hug': case 'spread': return 'The counter stays for the rest of the game. Who will hit or block the most from now on?';
      case 'block': var at = M.PEND.block.at(s), t = at.reduce(function (z, q) { return z + Math.max(0, M.power(s, q)); }, 0); return many(t, 'damage').replace('damages', 'damage') + ' is coming, and you have ' + s.life + ' life. ' + (t >= s.life ? 'You can\'t take all of that. Who can stand in the way?' : 'Which of your creatures would win its fight, or at least live? You don\'t have to block.');
      case 'respond': return 'What would you lose if this happens? Is that worth using a card, or would you rather save it for something worse?';
      case 'scry': return 'You have ' + many(s.bf.filter(function (q) { return C[q.k].ty & 1; }).length, 'land') + ' in play and ' + many(s.hand.length, 'card') + ' in hand. Is this what you need next?';
      case 'find': case 'dig': return 'What are you missing right now: a color of mana, a creature, or something else?'; case 'discard': case 'bottom': return 'Which card are you least likely to play in the next few turns?'; case 'away': case 'shards': return 'Which of their cards hurts you the most if it stays?';
      default: return 'Which of these does the most for you this turn?';
    }
    switch (a.t) {
      case 'land': L = M.uniq(s.hand.filter(function (c) { return C[c].ty & 1; })); return L.length > 1 ? 'You still have a land to play. Look at the colors in your hand. Which land helps you pay for them?' : 'You still have a land to play.';
      case 'cast':
        if (a.k === BUM) return danger(s) + 'You have ' + m + ' mana. What makes every card after it better?'; if (REMOVE[a.k]) return danger(s) + 'One of their creatures is a real problem. Which one hurts you the most?'; if (G.bumUses(s) === 1) return 'One more card this turn also draws you two. Which card would you play for that?';
        if (MANA[a.k]) return 'You have ' + m + ' mana. What would give you more on every turn from now on?'; if (MULTI[a.k]) return danger(s) + 'You have ' + many(n, 'creature') + '. What gets you more than one at a time?'; if (C[a.k].saves || C[a.k].counters) return 'Is anything of yours in danger right now?'; if (C[a.k].ty & 48) return 'You have ' + m + ' mana and ' + many(s.hand.length, 'card') + ' in hand. What can you do before you decide on the rest of your turn?';
        if (C[a.k].ty & 2) return danger(s) + 'You have ' + m + ' mana and ' + many(n, 'creature') + '. Who would help you most on the table?'; return 'You have ' + m + ' mana. Which card keeps helping you on every turn after this one?';
      case 'ab': p = M.byId(s, a.p); return C[p.k].ty & 64 ? 'Look at your side of the table. Something there does one thing for free every turn.' : FETCH[p.k] ? 'One of your lands hasn\'t done its job yet.' : 'Look at your side of the table. Something you already have can do more this turn.';
      case 'atk': var j = a.as[0][1], sum = a.as.filter(function (x) { return x[1] === j; }).reduce(function (z, x) { return z + Math.max(0, M.power(s, M.byId(s, x[0]))); }, 0), st = l.map(function (x) { var n = stands(s, x).length; return M.OPP[x] + ' has ' + (n ? many(n, 'creature') : 'nobody'); }); if (sum >= s.opp[j].l) return M.OPP[j] + ' has ' + s.opp[j].l + ' life. Add up what your creatures can hit for.'; return danger(s) + group(st) + ' ready to block. Which of your creatures can attack without being lost?';
      case 'dmg': return 'Look at each fight. Would a card change any of them?'; case 'next': return 'It\'s almost your turn. Is there anything worth using first?';
      default: return m > 0 ? 'You have ' + m + ' mana left. Does anything still need to happen this turn, or is it better to keep it ready?' : 'Your mana is used up. Has everyone who should attack done it?';
    }
  };

  // ---- which card of theirs matters most, and why
  function without(s, q) { var t = M.clone(s), o = t.opp[q.w - 1]; o.bf = o.bf.filter(function (p) { return p.i !== q.i && p.at !== q.i; }); return t; }
  /* What taking this card away would change, in numbers from the table. */
  G.whyRemove = function (s, q) {
    var j = q.w - 1, d = C[q.k], n = sn(q.k), own = M.isCreature(q) ? Math.max(0, M.power(s, q)) : 0, t = without(s, q), less = hits(s, j) - hits(t, j), big = s.opp[j].bf.filter(function (p) { var z = M.isCreature(p) && p.i !== q.i && t.opp[j].bf.filter(function (v) { return v.i === p.i; })[0]; return z && M.power(t, z) < M.power(s, p); }).length, line = T.line(q.k, true), can;
    if (big) return n + ' makes ' + big + ' of ' + M.OPP[j] + '\'s other creatures bigger. Without it, they can hit you for ' + less + ' less.';
    if (own >= 3 || (own >= 2 && !T.their[d.n])) { can = M.myCreatures(s).some(function (p) { return F.canBlock(s, p, q); }); return n + ' can hit for ' + own + ' every turn' + (can ? '.' : ', and none of your creatures can block it.') + (T.their[d.n] && !/^(A|It) ?(big|strong|small|fast)? ?(flyer|flies)/.test(line) ? ' ' + line : ''); }
    return clean(line);
  };
  /* Plays on from each choice many times, with the same luck for each. fixed: compare with this one instead of the best. Gives the best one, and how far each is behind it and how sure that is. */
  G.rank = function (s, l, ms, fixed) {
    var stop = Date.now() + ms, n = 0, v = l.map(function () { return []; }), sum = l.map(function () { return 0; }), b, i; for (; n < 40 || (n < 500 && Date.now() < stop); n++) for (i = 0; i < l.length; i++) { var x = M.BRAIN.trial(l[i].s || s, l[i].a || l[i], 640007 + n * 7919); v[i].push(x); sum[i] += x; }
    b = fixed === undefined ? sum.indexOf(Math.min.apply(null, sum)) : fixed; return { best: b, d: v.map(function (z) { var m = 0, q = 0; z.forEach(function (x, k) { var e = x - v[b][k]; m += e; q += e * e; }); m /= n; return [m, Math.sqrt(Math.max(0, q / n - m * m) / n)]; }) };
  };
  /* Their cards that matter most, the worst first: how much better off she'd be without each. Up to eight are tried. */
  G.dangers = function (s, ms) {
    var l = []; live(s).forEach(function (j) { s.opp[j].bf.forEach(function (q) { if (!(C[q.k].ty & 1) && !C[q.k].tok) l.push([M.worthOf(s, q) + Math.max(0, hits(s, j) - hits(without(s, q), j)), q]); }); }); l.sort(function (a, b) { return b[0] - a[0]; }); var seen = {}; l = l.map(function (z) { return z[1]; }).filter(function (q) { var k = q.k + '.' + q.w; if (seen[k]) return false; seen[k] = 1; return true; }).slice(0, 8); if (!l.length) return [];
    var r = G.rank(s, l.map(function (q) { return { s: without(s, q), a: { t: 'end' } }; }), ms); return l.map(function (q, i) { return { id: 'x' + q.i, k: q.k, d: r.d[i] }; }).sort(function (a, b) { return a.d[0] - b.d[0]; });
  };
  /* bad: these are their cards, so the best pick is the biggest problem. */
  G.place = function (z, best, bad) { if (best) return bad ? 'biggest problem' : 'best pick'; var b = G.behind(z); return !bad ? b : b === 'about as good' ? 'just as big a problem' : b === 'a little behind' ? 'a problem' : 'can wait'; };
  /* When the table gets crowded: who can hurt her, what matters most and what she has. top: from dangers, if it's known. */
  G.crowded = function (s) { return !s.pend.length && s.ph === 'm1' && live(s).reduce(function (n, j) { return n + s.opp[j].bf.filter(function (p) { return !(C[p.k].ty & 1); }).length; }, 0) >= 5; };
  G.check = function (s) {
    var o = {}, top = -1, h = 0, l = live(s), low = l.slice().sort(function (a, b) { return s.opp[a].l - s.opp[b].l; })[0], mine = M.myCreatures(s).filter(function (p) { return now(s, p); }), sum = mine.reduce(function (n, p) { return n + Math.max(0, M.power(s, p)); }, 0); l.forEach(function (j) { var n = hits(s, j); if (n > h) { h = n; top = j; } });
    o.who = top; o.danger = top < 0 ? 'Nobody can hurt you next turn.' : M.OPP[top] + '\'s creatures could hit you for ' + h + ' next turn. You have ' + s.life + ' life' + (h >= s.life ? ', so you need a plan for that now.' : h * 2 >= s.life ? ', so you can take that once.' : '.');
    o.you = 'You have ' + M.manaLeft(s) + ' mana' + (sum ? ', and your creatures can hit for ' + sum + (l.length > 1 ? l.every(function (j) { return s.opp[j].l === s.opp[low].l; }) ? '. Everyone has ' + s.opp[low].l + ' life' : '. ' + M.OPP[low] + ' has the least life: ' + s.opp[low].l : '. ' + M.OPP[low] + ' has ' + s.opp[low].l + ' life') : '. Nobody of yours can attack yet') + '.'; return o;
  };
  /* A pick-one screen: what to think about, then why. a: one of the choices. */
  G.nudgePick = function (s, l) {
    var a = l[0], k = a.k !== undefined ? a.k : M.byId(s, a.p).k, foe = typeof a.tg === 'string' && a.tg[0] === 'x', n = C[k].n; if (foe) return 'Which of these hurts you the most if it stays? Look for a card that makes the others bigger, or one that does something every turn.';
    if (n === 'Swiftfoot Boots') return 'Who do you most want to keep safe? Or who just arrived, and would like to attack right away?'; if (n === 'Utopia Sprawl') return 'Which color do you need the most for the cards in your hand?'; if (n === 'For the Common Good') return 'You get copies of it. Which token would you like more of?'; if (n === 'Reverent Mantra') return 'Which color are the creatures that are in your way?'; if (C[k].saves) return 'Which card would you miss the most?'; return 'Which of these does the most for you right now?';
  };
  /* The same reason after the card has just been named. */
  G.itself = function (w, k) { var n = sn(k); return w.indexOf(n + ' ') === 0 ? 'It ' + w.slice(n.length + 1) : w; };
  G.whyPick = function (s, a) {
    var k = a.k !== undefined ? a.k : M.byId(s, a.p).k, n = C[k].n, p = typeof a.tg === 'number' ? M.byId(s, a.tg) : typeof a.tg === 'string' && a.tg[0] === 'x' ? M.ref(s, a.tg) : null; if (!p) return ''; if (p.w) return G.whyRemove(s, p); var m = sn(p.k);
    if (n === 'Swiftfoot Boots') return p.sk && !(M.kws(s, p) & KW.HA) && s.ph === 'm1' && !s.went ? m + ' just arrived. With the Boots, it can attack right away.' : p.k === BUM ? 'Nobody can aim at Ms. Bumbleflower while she wears them.' : 'Nobody can aim at ' + m + ' while it wears them.';
    if (n === 'For the Common Good') return 'Each copy is another ' + pt(s, p) + '.'; if (M.isCreature(p)) return m + ' is a ' + pt(s, p) + '.'; return '';
  };

  // ---- a card that would hurt her own side
  /* Asked before it happens, unless the bunny suggested it. Empty when there's nothing to ask. */
  G.risky = function (s, a) { var x = a.act || a, p; if (x.t !== 'cast' || x.k !== K['Swords to Plowshares'] || typeof x.tg !== 'number' || !(p = M.byId(s, x.tg))) return ''; return 'This takes a creature away for good, and ' + sn(p.k) + ' is yours. It\'s meant for one of theirs.'; };

  // ---- what a mistake teaches
  var IDEA = G.IDEA = {
    find: 'When a card lets you take more than one, take them all.', win: 'Before anything else, add up your attackers and compare that with their life.', knock: 'Look at who has the least life. If you can finish someone, that usually comes first.', own: 'Cards that take things away are for their side of the table.', fetch: 'A land that looks for another land does nothing until you use it. Do it the turn you play it.', land: 'Play a land every turn, for as long as you have one.', colors: 'Before you pick a land, look at the colors you need for the cards in your hand.',
    home: 'Before you attack, count what could hit you back next turn.', attack: 'If they can\'t block a creature well, it should attack.', block: 'Compare the numbers before you block: does yours live, and does theirs die?', walker: 'A planeswalker does something for free every turn. Use it every turn.', ability: 'Before you end your turn, look over your side of the table for anything you haven\'t used.', removal: 'Save removal for the creature that hurts you the most.', counter: 'Give the counter to whoever can use it this turn. If nobody can, think about next turn.',
    mana: 'Mana you don\'t use is gone. Try to spend all of it, every turn.', star: 'Get Ms. Bumbleflower out as soon as you can. Every card after her does extra.', ramp: 'Extra mana first, big cards later. It pays you back on every turn that\'s left.', engine: 'A card that helps on every turn is worth more the earlier you play it.', body: 'You win with creatures on the table. Get them out before the clever cards.', cards: 'Cards that draw cards are best before you decide on the rest of your turn.', save: 'Keep cards that save your creatures until someone goes after them.', who: 'Think about which player to hit, not only who attacks.', order: 'The same cards in another order can do more.', small: 'Small steps add up. Compare the two turns and look for the first difference.'
  };
  function ideaOf(k) { var d = C[k]; return k === BUM ? 'star' : MANA[k] ? 'ramp' : REMOVE[k] ? 'removal' : d.saves || d.counters ? 'save' : d.ty & 64 ? 'walker' : d.ty & 48 ? (MAKERS[k] ? 'body' : 'cards') : d.ty & 2 ? 'body' : 'engine'; }
  /* The state a line ends in: just before End turn, or after its last action. */
  function fin(p) { var i = p.acts.length - 1, a = p.acts[i]; if (a.t === 'end' || a.t === 'next') return p.states[i]; var t = M.clone(p.states[i]); M.reshuffleUnseen(t, 4242); M.apply(t, a); return t; }
  function read(p) {
    var o = { cast: [], land: null, ab: [], atk: null, hug: [] }; p.acts.forEach(function (a, i) { var s = p.states[i], x = a.t === 'ch' && a.act ? a.act : a, e = s.pend[0], q; if (x.t === 'cast') o.cast.push({ k: x.k, a: x, s: s, i: i }); if (x.t === 'land') o.land = { k: x.k, s: s, i: i }; if (x.t === 'ab' && (q = M.byId(s, x.p))) o.ab.push({ k: q.k, a: x, s: s }); if (x.t === 'atk') o.atk = { as: x.as, s: s }; if (a.t === 'ch' && !a.act && e && /^(bumhug|hug|spread)$/.test(e.k)) o.hug.push({ a: a, s: s, e: e }); });
    o.end = fin(p); o.ended = p.acts[p.acts.length - 1].t === 'end'; return o;
  }
  function has(l, k) { return l.some(function (x) { return x.k === k; }); }
  function canCast(s, k) { return !s.pend.length && !s.over && M.legal(s).some(function (x) { return x.t === 'cast' && x.k === k; }); }
  function makes(s, k) { return C[k].manaNow ? C[k].manaNow(s, { i: -1 })[0] : C[k].mm || 0; }
  function newColors(s, k) { var have = 0; s.bf.forEach(function (p) { if (C[p.k].ty & 1) have |= C[p.k].manaNow ? C[p.k].manaNow(s, p)[0] : C[p.k].mm || 0; }); return [0, 1, 4].filter(function (q) { return (makes(s, k) & (1 << q)) && !(have & (1 << q)); }).map(function (q) { return COL[q]; }); }
  /* What was wrong with this card at this moment, in numbers from the table. */
  function weak(x) {
    var s = x.s, k = x.k, n = M.myCreatures(s).length, c = M.castCost(s, k, x.a.f || 'h', x.a).tot, m = M.manaLeft(s), t = typeof x.a.tg === 'string' && x.a.tg[0] === 'x' ? M.ref(s, x.a.tg) : null, d = C[k];
    if (REMOVE[k] && t && M.isCreature(t) && M.power(s, t) <= 2) return 'You used it on ' + theirs(t) + ', which is only a ' + pt(s, t) + '.'; if (d.saves && !s.pend.length) return 'It protects your creatures, and nobody was going after them.'; if (TOKENS[k] && !s.hand.some(function (h) { return MAKERS[h]; })) return 'It needs cards that make creatures, and you had none in your hand.';
    if (TEAM[k] && n < 2) return 'It works with your other creatures, and you had ' + (n ? 'only one.' : 'none.'); if (MANA[k] && s.turn >= 7) return 'Extra mana helps most in the first turns, and this was turn ' + s.turn + '.'; return c && m ? 'It took ' + (c >= m ? 'all ' + m : c + ' of your ' + m) + ' mana.' : '';
  }
  /* What the better card would have done for her right then. What the card says is shown beside it. */
  function better(x) {
    var k = x.k, d = C[k], s = x.s, n = M.myCreatures(s).length, t = typeof x.a.tg === 'string' && x.a.tg[0] === 'x' ? M.ref(s, x.a.tg) : null; if (k === BUM) return 'Every card you play after her makes a creature grow and fly.'; if (k === K['Enduring Vitality']) return 'Each creature you have could make one mana, and you had ' + many(n, 'creature') + '.'; if (MANA[k]) return 'That\'s more mana on every turn from now on.';
    if (REMOVE[k]) return t ? 'It takes away ' + theirs(t) + '.' : ''; if (MULTI[k]) return 'It gives you several creatures from one card.'; if (d.ty & 64) return 'It does something for free on every turn.'; if (d.ty & 2) return +d.p > 0 ? 'It puts a ' + d.p + '/' + d.t + ' on the table.' : 'It puts a creature on the table.'; if (d.ty & 48) return /draw/i.test(talk(k).does) ? 'It gets you a new card' + (d.c.tot ? ' for ' + d.c.tot + ' mana.' : '.') : ''; return 'It keeps helping on every turn after this one.';
  }
  /* The cards a text names, so they can be shown. own: also hers, not only the opponents'. */
  function named(txt, start, l, own) {
    var o = [], seen = {}; start.opp.forEach(function (q, j) { if (q.out) return; l.forEach(function (s) { s.opp[j].bf.forEach(function (p) { var key = p.k + 't'; if (!seen[key] && !(C[p.k].ty & 1) && txt.indexOf(M.OPP[j] + '\'s ' + sn(p.k)) >= 0) { seen[key] = 1; o.push([p.k, 1]); } }); }); });
    if (own) M.uniq(start.hand.concat([BUM], start.bf.map(function (p) { return p.k; }), Array.prototype.concat.apply([], l.map(function (s) { return s.hand; })))).forEach(function (k) { if (C[k].basic || C[k].tok || seen[k]) return; var i = txt.indexOf(sn(k)); if (i >= 0 && txt.slice(Math.max(0, i - 3), i) !== '\'s ') { seen[k] = 1; o.push([k, 0]); } }); return o.sort(function (a, b) { return txt.indexOf(sn(a[0])) - txt.indexOf(sn(b[0])); }).slice(0, 3);
  }
  /* start, best, you: as in explain.js. r: its reasons. Gives what she did, what it cost, what was better and the idea behind it. */
  G.mistake = function (start, best, you, r) {
    var y = read(you), b = read(best), kind = r.kinds[0], w = r.why[0] || '', i, x, q, t, o = null, miss = b.cast.filter(function (z) { return !has(y.cast, z.k); }), extra = y.cast.filter(function (z) { return !has(b.cast, z.k); });
    function say(id, did, cost, bet, idea) { return { id: idea || id, did: did, cost: cost, better: bet, idea: IDEA[idea || id] }; }
    if (r.kinds.indexOf('win') >= 0) { var sum = 0, j = -1; if (b.atk) { j = b.atk.as[0][1]; sum = b.atk.as.filter(function (z) { return z[1] === j; }).reduce(function (n, z) { return n + Math.max(0, M.power(b.atk.s, M.byId(b.atk.s, z[0]))); }, 0); } o = say('win', y.atk ? 'You attacked with ' + group(y.atk.as.map(function (z) { return sn(M.byId(y.atk.s, z[0]).k); })) + '.' : 'You didn\'t attack.', 'You could have won the game this turn.', j >= 0 ? 'Attack with ' + group(b.atk.as.map(function (z) { return sn(M.byId(b.atk.s, z[0]).k); })) + '. That\'s ' + sum + ' damage, and ' + M.OPP[j] + ' had ' + b.atk.s.opp[j].l + ' life.' : 'The best turn below shows how.'); }
    if (!o) for (i = 0; i < y.cast.length; i++) { x = y.cast[i]; if (G.risky(x.s, x.a) && !b.cast.some(function (z) { return z.k === x.k && z.a.tg === x.a.tg; })) { q = M.byId(x.s, x.a.tg); t = null; live(x.s).forEach(function (j) { x.s.opp[j].bf.forEach(function (z) { if (M.isCreature(z) && (!t || M.power(x.s, z) > M.power(x.s, t))) t = z; }); }); o = say('own', 'You used ' + sn(x.k) + ' on your own ' + sn(q.k) + '.', 'It takes a creature away for good.', t ? 'Keep it for one of theirs, like ' + theirs(t) + ' (' + pt(x.s, t) + ').' : 'Keep it until they have a creature that scares you.'); break; } }
    if (!o && kind === 'knock') o = say('knock', y.atk ? 'You attacked, but nobody was knocked out.' : 'You didn\'t attack.', w.replace(/^It knocks (.*) out this turn\.$/, 'You could have knocked $1 out this turn.'), 'The best turn below shows how.');
    if (!o && r.kinds.indexOf('find') >= 0 && (x = /^You could take (\w+), and you took (\w+)\./.exec(r.why[r.kinds.indexOf('find')]))) { q = y.cast.concat(y.ab).filter(function (z) { return b.cast.concat(b.ab).some(function (v) { return v.k === z.k; }) && !FETCH[z.k]; })[0]; o = say('find', 'You took only ' + x[2] + (q ? ' with ' + sn(q.k) : '') + '.', 'You could take ' + x[1] + '.', 'Keep picking until you have all of them. They\'re free.'); }
    if (!o && kind === 'land') o = say('land', 'You didn\'t play a land, and you had one.', 'You\'re one mana short on this turn and every turn after it.', b.land ? 'Play ' + sn(b.land.k) + '.' : 'Play a land first.');
    if (!o) { q = y.end.bf.filter(function (p) { return FETCH[p.k] && !p.tp; })[0]; if (q && has(b.ab, q.k)) { x = miss.filter(function (z) { return !canCast(y.end, z.k); })[0]; o = say('fetch', 'You didn\'t use ' + sn(q.k) + '.', 'It makes no mana until you tap it and find a land.', 'Tap it, and take the color you\'re missing.' + (x ? ' Then you can also play ' + sn(x.k) + '.' : '')); } }
    if (!o && b.land && y.land && sn(b.land.k) !== sn(y.land.k) && r.kinds.indexOf('landpick') >= 0) { var col = newColors(b.land.s, b.land.k).filter(function (c) { return newColors(y.land.s, y.land.k).indexOf(c) < 0; }), aft = you.states[y.land.i + 1] || y.end; x = miss.filter(function (z) { return z.s.hand && y.land.s.hand.concat([BUM]).indexOf(z.k) >= 0 && !canCast(aft, z.k); })[0]; if (col.length || x) o = say('colors', 'You played ' + sn(y.land.k) + '.', x ? 'With it, you couldn\'t pay for ' + sn(x.k) + ' this turn.' : 'It didn\'t give you ' + group(col) + ' mana, and you couldn\'t make any yet.', FETCH[b.land.k] ? sn(b.land.k) + ' finds any color you need.' : sn(b.land.k) + (col.length ? ' gives you ' + group(col) + ' mana.' : ' was the one that fits your hand.')); }
    if (!o && kind === 'home') o = say('home', 'You attacked with ' + group(y.atk.as.map(function (z) { return sn(M.byId(y.atk.s, z[0]).k); })) + '.', w.replace(/^Keep .*? (home[^.]*)\. /, ''), w.match(/^Keep .*? home[^.]*\./) ? w.match(/^Keep .*? home[^.]*\./)[0] : 'Keep someone home.');
    if (!o && kind === 'attack') o = say('attack', y.atk ? 'You didn\'t send everyone who could attack.' : 'You didn\'t attack.', (function () { var n = b.atk ? b.atk.as.filter(function (z) { return !y.atk || !y.atk.as.some(function (v) { return v[0] === z[0]; }); }).reduce(function (m, z) { return m + Math.max(0, M.power(b.atk.s, M.byId(b.atk.s, z[0]))); }, 0) : 0; return n ? 'You left ' + n + ' damage at home.' : 'You missed a good attack.'; })(), w); if (!o && kind === 'block') o = say('block', 'You blocked another way.', 'It cost you more than it had to.', r.why.slice(0, 2).join(' '));
    if (!o && y.ended && (x = miss.filter(function (z) { return canCast(y.end, z.k); })[0]) && (C[x.k].ty & 16)) { q = typeof x.a.tg === 'string' && x.a.tg[0] === 'x' ? M.ref(x.s, x.a.tg) : null; o = say('hold', 'You kept ' + sn(x.k) + ' for later.', 'Waiting is often smart with a card like this. This time, acting first was better.', 'Use it on your own turn' + (q ? ', on ' + theirs(q) : '') + '.', q ? 'removal' : 'cards'); }
    if (!o && y.ended && (x = miss.filter(function (z) { return canCast(y.end, z.k) && !(C[z.k].ty & 16); })[0])) { t = M.castCost(y.end, x.k, x.a.f || 'h', x.a).tot; o = say('mana', 'You ended your turn with ' + M.manaLeft(y.end) + ' mana left.', 'That was enough for ' + sn(x.k) + (t ? ', which costs ' + t : '') + '.', 'Play ' + sn(x.k) + ' too. ' + better(x), x.k === BUM ? 'star' : 'mana'); }
    if (!o && (x = b.ab.filter(function (z) { return !has(y.ab, z.k) && y.end.bf.some(function (p) { return p.k === z.k; }) && !(C[z.k].ty & 1); })[0]) && (!miss.length || C[x.k].ty & 64)) o = say('ability', 'You didn\'t use ' + sn(x.k) + ' this turn.', C[x.k].ty & 64 ? 'It does one thing for free on each of your turns.' : 'It was ready: ' + G.abName(x.s, M.byId(x.s, x.a.p), x.a).replace(/^eat it: /, '') + '.', C[x.k].ty & 64 ? 'Use it: ' + G.abName(x.s, M.byId(x.s, x.a.p), x.a).replace(/^[+−-]\d+: /, '') + '.' : 'Use it before you end your turn.', C[x.k].ty & 64 ? 'walker' : 'ability');
    if (!o) b.cast.forEach(function (z) { var u = y.cast.filter(function (v) { return v.k === z.k; })[0]; if (o || !u || !REMOVE[z.k] || typeof z.a.tg !== 'string' || z.a.tg === u.a.tg) return; var g = M.ref(z.s, z.a.tg), h = typeof u.a.tg === 'string' && M.ref(u.s, u.a.tg); if (g && h && g.i !== h.i && g.w) o = say('removal', 'You used ' + sn(z.k) + ' on ' + theirs(h) + (M.isCreature(h) ? ' (' + pt(u.s, h) + ')' : '') + '.', theirs(g) + (M.isCreature(g) ? ' (' + pt(z.s, g) + ')' : '') + ' was the bigger problem.', 'Take away ' + theirs(g) + ' instead. ' + (g.i ? G.whyRemove(z.s, g) : '')); });
    if (!o && miss.length) { x = miss[0]; q = extra[0]; o = say('cast', q ? 'You played ' + group(extra.slice(0, 2).map(function (z) { return sn(z.k); })) + '.' : y.cast.length ? 'You played ' + group(y.cast.slice(0, 2).map(function (z) { return sn(z.k); })) + '.' : 'You didn\'t play a card.', q ? weak(q) : y.cast.length ? weak(y.cast[0]) : 'You had ' + M.manaLeft(b.cast[0].s) + ' mana to spend.', sn(x.k) + ' was better. ' + better(x), ideaOf(x.k)); }
    if (!o && extra.length) { x = extra[0]; o = say('wait', 'You played ' + sn(x.k) + '.', weak(x), 'It could wait. ' + (talk(x.k).when || ''), C[x.k].saves || C[x.k].counters ? 'save' : REMOVE[x.k] ? 'removal' : 'order'); }
    if (!o) { b.hug.some(function (z, n) { var u = y.hug[n]; if (!u || z.a.tg === u.a.tg) return false; var p = M.byId(z.s, z.a.tg), v = M.byId(u.s, u.a.tg); if (!p || !v || p.k === v.k) return false; o = say('counter', 'You put a counter on ' + sn(v.k) + '.', '', sn(p.k) + ' was better. ' + G.whyCounter(z.s, z.e, z.a.tg)); return true; }); }
    if (!o) o = say('small', '', kind === 'other' || !w ? 'No single play was wrong. The best turn did a few things differently.' : w, 'Compare the two turns below.', kind === 'who' ? 'who' : kind === 'order' ? 'order' : kind === 'save' || kind === 'hold' ? 'save' : 'small');
    ['did', 'cost', 'better'].forEach(function (z) { o[z] = clean(o[z] || ''); }); var st = [start, y.end, b.end].concat(you.states.slice(-1)), own = !/^(win|attack|knock|who|home)$/.test(o.id); o.y = named(o.did + ' ' + o.cost, start, st, own); o.b = named(o.better, start, st, own).filter(function (z) { return !o.y.some(function (v) { return v[0] === z[0]; }); }); return o;
  };
  /* The part of the turn that cost the most. Small slips aren't worth a word. */
  G.worst = function (rs) { var b = null; rs.forEach(function (r) { if (r && r.say && r.loss > 0.12 && (!b || r.loss > b.loss)) b = r; }); return b; };
  G.earnedCarrots = function (rs, score) { var n = G.carrots(score); return n === 5 && G.worst(rs) ? 4 : n; };
  G.weight = function (loss) { var n = Math.min(100, Math.round(loss * 10)); return loss < 0.4 ? 'A small one' : (loss < 1.5 ? 'This one mattered' : 'A big one') + ': about ' + n + ' fewer wins in 100 games'; };
  /* Plays on from each choice many times, with the same luck for each, for about ms. Gives how far each of the others is behind the first (1 is ten games in a hundred) and how sure that is. */
  G.compare = function (s, l, ms) { var stop = Date.now() + ms, n = 0, d = l.map(function () { return [0, 0]; }); for (; n < 60 || (n < 600 && Date.now() < stop); n++) { var seed = 640007 + n * 7919, b = M.BRAIN.trial(s, l[0], seed); for (var i = 1; i < l.length; i++) { var x = M.BRAIN.trial(s, l[i], seed) - b; d[i][0] += x; d[i][1] += x * x; } } return d.slice(1).map(function (z) { var m = z[0] / n; return [m, Math.sqrt(Math.max(0, z[1] / n - m * m) / n)]; }); };
  G.behind = function (z) { return z[0] < Math.max(0.12, 2 * z[1]) ? 'about as good' : z[0] < 0.6 ? 'a little behind' : 'well behind'; };
  /* For the end of the game: the turn that mattered most, and the idea that came up most. l: [{ t, loss, m }] */
  G.lookBack = function (l) { var q = l.filter(function (h) { return h.m; }), top = null, by = {}, id = null; q.forEach(function (h) { if (!top || h.loss > top.loss) top = h; if (h.m.id !== 'small') by[h.m.id] = (by[h.m.id] || 0) + 1; }); Object.keys(by).forEach(function (k) { if (!id || by[k] > by[id]) id = k; }); return top ? { turn: top, id: id, n: id ? by[id] : 0, idea: id ? IDEA[id] : '' } : null; };
})(typeof globalThis !== 'undefined' ? globalThis.MTG : self.MTG);
