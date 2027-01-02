// Runs the coach away from the screen, so the page never freezes.
'use strict';
importScripts('engine.js', 'common.js', 'fynn.js', 'pantlaza.js', 'kefnet.js', 'foe-cards.js', 'foes.js', 'foe-fx.js', 'fynn-more.js', 'odds.js', 'combo.js', 'play-core.js', 'casual.js', 'fynn-play.js', 'pantlaza-play.js', 'kefnet-play.js', 'brain.js', 'hands.js', 'explain.js', 'tell.js');
var kept = {}, effort = 2; // eases off on a slow phone
/* The first look of a turn may take longest: the player is still thinking. */
function look(start, ms) { var t = Date.now(), an = MTG.BRAIN.analyze(start, effort, ms || 4000); if (Date.now() - t > 2500) effort = Math.max(0.6, effort * 0.6); return an; }
self.onmessage = function (e) {
  var m = e.data, r;
  try {
    if (m.cmd === 'look') { kept[m.id] = look(m.start, m.ms); return; }
    if (m.cmd === 'rate') { var an = kept[m.id] || look(m.start); delete kept[m.id]; r = MTG.EXPLAIN.stretch(an, m.you, { next: kept[m.next], ms: m.ms || 2000 }); }
    if (m.cmd === 'hint') r = MTG.EXPLAIN.hint(kept[m.seg] || look(m.start)); // the look at this turn may be done already
    if (m.cmd === 'hand') r = MTG.EXPLAIN.hand(m.s, m.kept);
    if (m.cmd === 'clear') { kept = {}; return; }
    postMessage({ id: m.id, ok: r });
  } catch (err) { postMessage({ id: m.id, err: String(err && err.stack || err) }); }
};
