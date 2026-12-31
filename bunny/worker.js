// Runs the coach away from the screen, so the page never freezes.
'use strict';
importScripts('../engine.js', '../common.js', '../fynn.js', '../pantlaza.js', '../kefnet.js', '../foe-cards.js', '../foes.js', '../foe-fx.js', '../odds.js', '../play-core.js', '../bunny.js', '../bunny-play.js', '../brain.js', '../hands.js', '../explain.js', '../bunny-odds.js', 'names.js', 'words.js', 'theirs.js', 'guide.js', 'why.js');
var kept = {}, effort = 2;
function look(start, ms) { var t = Date.now(), an = MTG.BRAIN.analyze(start, effort, ms || 2500); if (Date.now() - t > 2500) effort = Math.max(0.6, effort * 0.6); return an; }
self.onmessage = function (e) {
  var m = e.data, r; try {
    if (m.cmd === 'look') { var a = kept[m.id] = look(m.start, m.ms); r = { acts: MTG.BRAIN.path(a.best).acts }; } // what the guide will suggest
    if (m.cmd === 'plan') r = { acts: MTG.BRAIN.path(look(m.start, m.ms).best).acts }; // the same from here, after she did something else
    if (m.cmd === 'rate') { var an = kept[m.seg] || look(m.start); delete kept[m.seg]; r = MTG.EXPLAIN.stretch(an, m.you, { next: kept[m.next], ms: m.ms || 1500, say: MTG.GUIDE.mistake }); }
    if (m.cmd === 'rank') r = MTG.GUIDE.compare(m.s, m.list, 1200); // how the other choices compare with the first
    if (m.cmd === 'best') r = MTG.GUIDE.rank(m.s, m.list, m.ms || 1200, m.fixed); // which choice is best, and how the rest compare
    if (m.cmd === 'danger') r = MTG.GUIDE.dangers(m.s, m.ms || 1200); // their cards that matter most
    if (m.cmd === 'hand') r = m.s.mul >= 4 ? { keep: true, close: false, score: 100, loss: 0, inTen: 0, why: ['Every new hand now costs you another card, and you\'re down to ' + (8 - m.s.mul) + '.'] } : MTG.EXPLAIN.hand(m.s, m.kept); // after that, no hand is bad enough to give up another card
    postMessage({ id: m.id, ok: r });
  } catch (err) { postMessage({ id: m.id, err: String(err && err.stack || err) }); }
};
