// Turns the written deck guides (Markdown) into guides.js and bunny/book.js. The Markdown is the original: change it there, then run
// node tools/guides.js <the guides to the three decks> <the guide to the Ms. Bumbleflower deck>
// It stops if a private word (one on each line of store/local/private.txt, which is never published), a date in brackets or a link that only works in the notes would end up in the app.
'use strict';
const fs = require('fs'), path = require('path'), [, , MAIN, HERS] = process.argv; if (!MAIN || !HERS) throw Error('Which two files are the guides?');
const words = fs.readFileSync(path.join(__dirname, '../store/local/private.txt'), 'utf8').split(/\r?\n/).filter(Boolean); if (!words.length) throw Error('store/local/private.txt is empty');
function clean(t) {
  return t.replace(/\s*\((?:[A-Z][a-z]+, )?[A-Z][a-z]{2} \d+, 20\d\d[^)]*\)/g, '').replace(/(?:(?<=[.!?:] )|^)[^.!?:]*→ \[\[[^\]]*\]\]\.?\s*/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[⛔⭐⚠✅]\s*/g, '').replace(/❌\s*/g, '').replace(/\s+/g, ' ').trim();
}
function blocks(l) {
  const o = []; let m; const cells = x => x.trim().replace(/^\||\|$/g, '').split('|').map(clean);
  for (let i = 0; i < l.length; i++) {
    const x = l[i], last = o[o.length - 1]; if (!x.trim()) { if (last) last.end = 1; continue; }
    if ((m = /^#### (.+)/.exec(x))) o.push({ t: 'h', x: clean(m[1]), end: 1 });
    else if (/^\|/.test(x)) { if (last && last.t === 'table' && !last.end) { if (!/^\|[-:| ]+\|$/.test(x.trim())) last.rows.push(cells(x)); } else o.push({ t: 'table', head: cells(x), rows: [] }); }
    else if ((m = /^- (.+)/.exec(x))) { const c = clean(m[1]); if (last && last.t === 'ul' && !last.end) last.l.push(c); else o.push({ t: 'ul', l: [c] }); }
    else if ((m = /^\d+\. (.+)/.exec(x))) { const c = clean(m[1]); if (last && last.t === 'ol' && !last.end) last.l.push(c); else o.push({ t: 'ol', l: [c] }); }
    else if (last && last.t === 'p' && !last.end) last.x += ' ' + clean(x); else o.push({ t: 'p', x: clean(x) });
  }
  o.forEach(b => { delete b.end; }); return o.filter(b => b.x !== '');
}
function guide(file, title, skip) {
  const l = fs.readFileSync(file, 'utf8').replace(/\r/g, '').split('\n'), a = l.indexOf('## ' + title); if (a < 0) throw Error(file + ' has no "## ' + title + '"'); let b = l.findIndex((x, i) => i > a && /^## /.test(x)); if (b < 0) b = l.length;
  const part = l.slice(a + 1, b), g = { plan: '', s: [] }; let cur = null, top = []; part.forEach(x => { const m = /^### (.+)/.exec(x); if (m) g.s.push(cur = { h: clean(m[1]), b: [] }); else (cur ? cur.b : top).push(x); });
  g.plan = clean((top.find(x => /^\*\*Plan:\*\*/.test(x)) || '').replace(/^\*\*Plan:\*\*\s*/, '')); g.s = g.s.filter(s => !(skip || []).includes(s.h)); g.s.forEach(s => { s.b = blocks(s.b); });
  const all = []; (function walk(x) { if (typeof x === 'string') all.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(walk); })(g); const bad = all.join('\n').match(new RegExp('.{0,40}(?:\\b(?:' + words.join('|') + ')\\b|\\[\\[|\\]\\]|→|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \\d+, 20\\d\\d).{0,40}', 'gi')); if (bad) throw Error(title + ' still has something that stays in the notes:\n  ' + bad.join('\n  ')); if (!g.s.length) throw Error(title + ' is empty'); return g;
}
function write(file, name, what, g) { const t = '// ' + what + '\n// Made by tools/guides.js from the written guide: change it there, not here.\n(typeof globalThis !== \'undefined\' ? globalThis : self).MTG.' + name + ' = ' + JSON.stringify(g, null, 1).replace(/\n\s*/g, (x) => x.length > 6 ? ' ' : '\n') + ';\n'; fs.writeFileSync(path.join(__dirname, '..', file), t); console.log(file, Math.round(t.length / 1024) + ' KB'); }
const M = MAIN; write('guides.js', 'GUIDES', 'How to play each deck.', { fynn: guide(M, 'Fynn guide'), pantlaza: guide(M, 'Pantlaza guide'), kefnet: guide(M, 'Kefnet guide') });
write('bunny/book.js', 'BOOK', 'How to play the Ms. Bumbleflower deck.', guide(HERS, 'How to play it'));
