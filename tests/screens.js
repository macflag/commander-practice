// Plays whole games by pressing the real buttons. Paste into the browser console, or load it with ?test from tools/serve.js.
// playScreens(games, trouble) resolves to a short report.
window.playScreens = async function (games, trouble, seconds) {
  const M = MTG, T = n => new Promise(r => setTimeout(r, n)), end = Date.now() + (seconds || 50) * 1000, errs = [], out = []; window.addEventListener('error', e => errs.push(e.message));
  const all = d => [...document.querySelectorAll('[data-do=' + d + ']')].filter(b => !b.disabled), press = (b, what) => { if (!b) throw Error('no button: ' + what + ' in ' + CP.state().view + ' ' + CP.state().G.s.ph); b.click(); };
  const same = (x, y) => { const f = o => JSON.stringify(Object.keys(o).filter(k => o[k] !== undefined).sort().map(k => [k, o[k]])); return f(x) === f(y); }, byArg = a => all('act').find(b => same(JSON.parse(b.dataset.arg), a));
  const wait = async () => { for (let i = 0; i < 400; i++) { if (!document.querySelector('.wait')) return; await T(25); } throw Error('rating never came'); };
  let turns = 0, slow = 0, unrated = 0;
  for (let g = 0; g < games && Date.now() < end; g++) {
    if (CP.state().view !== 'home') press(all('home')[0], 'home'); if ((document.querySelector('.sw').getAttribute('aria-checked') === 'true') !== !!trouble) press(all('trouble')[0], 'trouble');
    press(all('new')[0], 'new'); if (g % 3 === 2) { press(all('mull')[0], 'mull'); await wait(); press(all('handon')[0], 'handon'); if (g % 6 === 5) { press(all('mull')[0], 'mull'); await wait(); press(all('handon')[0], 'handon'); } }
    press(all('keep')[0], 'keep'); await wait(); press(all('handon')[0], 'handon'); while (CP.state().view === 'bottom') press(all('bottom')[0], 'bottom');
    for (let n = 0; n < 600; n++) {
      const st = CP.state(), s = st.G.s; if (st.view === 'over') { out.push(s.over); break; }
      if (st.view === 'review') { const t0 = performance.now(); await wait(); slow = Math.max(slow, performance.now() - t0); turns++; if (/couldn't be rated/.test(document.body.innerText)) unrated++; if (g === 0 && turns === 2) { press(all('redo')[0], 'redo'); continue; } press(all('nextturn')[0], 'nextturn'); continue; }
      const a = M.PLAY[s.deck].step(s);
      if (s.pend.length) press(byArg(a), 'choice ' + JSON.stringify(a));
      else if (a.t === 'end') press(all('end')[0], 'end'); else if (a.t === 'next' || a.t === 'dmg') press(byArg(a), a.t);
      else if (a.t === 'atk') { press(all('attack')[0], 'attack'); a.as.forEach(x => press(all('aim').find(b => b.dataset.arg === x[0] + ',' + x[1]), 'aim')); press(all('doatk')[0], 'doatk'); }
      else {
        if (a.t === 'ab') { let b = all('perm').find(b => b.dataset.arg === String(a.p)); if (!b) { const p = M.byId(s, a.p); b = all('perm').find(b => { const q = M.byId(s, +b.dataset.arg); return q.k === p.k && q.tp === p.tp; }); a.p = +b.dataset.arg; } press(b, 'perm'); }
        else if (a.t === 'cast' && a.f === 'c') press(all('cmd')[0], 'commander'); else if (a.t === 'cast' && a.f === 't') press(all('topc')[0], 'top card'); else press(all('card').find(b => +b.dataset.arg === a.k), 'card ' + M.CARDS[a.k].n);
        let b = byArg(a); if (!b) { press(all('targets').find(b => JSON.parse(b.dataset.arg).some(x => same(x, a))), 'targets for ' + JSON.stringify(a)); b = byArg(a); } press(b, JSON.stringify(a));
      }
      if (n % 5 === 0) await T(0);
    }
  }
  return { won: out, turns, unrated, slowestRatingMs: Math.round(slow), errors: errs };
};

/* Saving a flash card for just before the next turn, by pressing the buttons. */
window.checkSave = async function () {
  const M = MTG, T = n => new Promise(r => setTimeout(r, n)), all = d => [...document.querySelectorAll('[data-do=' + d + ']')].filter(b => !b.disabled), press = (d, f) => { const b = f ? all(d).find(f) : all(d)[0]; if (!b) throw Error('no button ' + d); b.click(); }, card = n => press('card', b => b.getAttribute('aria-label').startsWith(n)), text = s => (document.querySelector(s) || { innerText: '' }).innerText.replace(/\s+/g, ' '), G = () => CP.state().G, out = [], ok = (n, c) => out.push((c ? 'ok   ' : 'FAIL ') + n);
  const start = async (hand, bf, tr) => { if (CP.state().view !== 'home') press('home'); const k = n => M.K[n], s = G() ? G().s : null; const g = M.newGame('fynn', 7, { trouble: tr }); g.lib = g.lib.concat(g.hand); g.hand = []; const take = n => { g.lib.splice(g.lib.indexOf(k(n)), 1); return k(n); }; g.hand = hand.map(take); g.turn = tr ? 4 : 4; g.ph = 'm1'; g.cz = 0; for (const n of bf) { if (k(n) !== M.DECKS.fynn.cmd) take(n); g.bf.push({ i: g.nid++, k: k(n), tp: 0, sk: 0, c: 0, m: 0, at: 0, pw: 0, tg: 0, kw: 0, an: 0, dm: 0 }); } if (!G()) press('new'); const x = G(); x.s = g; x.start = M.clone(g); x.segs = [{ id: Date.now(), start: M.clone(g), acts: [], states: [], shut: 0, res: null }]; x.undo = []; x.hist = []; x.hold = []; x.news = []; x.logged = 0; x.tries = 0; if (CP.state().view !== 'home') press('home'); press('resume'); await T(50); };
  const F = n => Array(n).fill('Forest');
  await start(['Ambush Viper', 'Thornweald Archer'], ['Fynn, the Fangbearer', 'Moss Viper', ...F(4)]);
  card('Ambush Viper'); ok('the card offers to be saved', /Save for just before my next turn/.test(text('.sheet'))); press('hold'); ok('its mana is set aside', /^2 mana \+2 saved/.test(text('.mana'))); ok('the card is marked', /saved/.test(text('.hand')));
  card('Thornweald'); press('act'); ok('the other two mana can be spent', /^0 mana \+2 saved/.test(text('.mana'))); press('end'); await T(50);
  ok('it stops before the next turn', G().s.ph === 'ot' && CP.state().view === 'play'); ok('the card comes back up', /Ambush Viper/.test(text('.sheet')) && /You saved this for now/.test(text('.sheet'))); press('act', b => /Cast Ambush Viper/.test(b.innerText)); await T(50); ok('it is in play', G().s.bf.some(p => M.CARDS[p.k].n === 'Ambush Viper'));
  if (CP.state().view === 'play') press('act', b => /next turn/.test(b.innerText)); for (let i = 0; i < 200 && document.querySelector('.wait'); i++) await T(50); ok('the turn is rated', CP.state().view === 'review' && /[0-9]/.test(text('.ring'))); press('nextturn'); await T(50); while (G().s.pend.length) press('act'); press('attack'); ok('it can attack at once', /Ambush Viper/.test(text('.sheet'))); press('close');
  await start(['Ambush Viper', 'Thornweald Archer'], ['Fynn, the Fangbearer', ...F(3)]); card('Ambush Viper'); press('hold'); card('Thornweald'); press('act'); ok('spending the saved mana says so', /no longer have the mana saved for Ambush Viper/.test(text('.news')) && !/saved/.test(text('.mana')));
  await start(['Ambush Viper'], ['Fynn, the Fangbearer', ...F(2)]); card('Ambush Viper'); press('hold'); card('Ambush Viper'); press('hold'); ok('it can be taken back', !/saved/.test(text('.mana'))); press('end'); await T(50); ok('unsaved, it still stops', G().s.ph === 'ot' && CP.state().view === 'play' && /Just before your next turn/.test(text('.news')) && !document.querySelector('.sheet'));
  await start(['Snakeskin Veil'], ['Fynn, the Fangbearer', ...F(2)]); card('Snakeskin Veil'); ok('no trouble: protection isn\'t offered', !/other turns/.test(text('.sheet'))); press('close');
  await start(['Snakeskin Veil'], ['Fynn, the Fangbearer', ...F(2)], 1); card('Snakeskin Veil'); ok('trouble: mana can be kept for protection', /Keep mana for it on other turns/.test(text('.sheet'))); press('hold'); ok('and is set aside', /\+1 saved/.test(text('.mana')));
  return out;
};

/* Results are kept, shown and copied. Run checkResults(1), reload the page, then checkResults(2). */
window.checkResults = async function (part) {
  const M = MTG, R = M.RESULTS, T = n => new Promise(r => setTimeout(r, n)), all = d => [...document.querySelectorAll('[data-do=' + d + ']')].filter(b => !b.disabled), press = (d, i) => { const b = all(d)[i || 0]; if (!b) throw Error('no button ' + d + ' in ' + CP.state().view); b.click(); }, wait = async () => { await T(60); for (let i = 0; i < 300 && document.querySelector('.wait'); i++) await T(40); await T(60); }, text = () => document.querySelector('#app').innerText, out = [], ok = (n, c, x) => out.push((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : ' ' + (x === undefined ? '' : JSON.stringify(x))));
  const stored = () => new Promise(r => { const o = indexedDB.open('commander-practice', 1); o.onsuccess = () => { const q = o.result.transaction('results').objectStore('results').getAll(); q.onsuccess = () => { o.result.close(); r(q.result); }; }; });
  await T(300);
  if (part === 1) {
    localStorage.clear(); localStorage.setItem('cp-log', JSON.stringify([{ d: 1798000000000, deck: 'fynn', t: 8, a: 77, tr: 1 }]));
    const s = M.newGame('fynn', 5, { trouble: 1 }); M.apply(s, { t: 'keep' }); while (s.turn < 5) M.apply(s, M.PLAY.fynn.step(s)); delete s.sp; localStorage.setItem('cp-game', JSON.stringify({ v: 1, s, start: M.clone(s), segs: [{ id: 1, start: M.clone(s), acts: [], states: [], shut: 0, res: null }], hist: [{ t: 1, l: 0, s: 100 }, { t: 2, l: 0.4, s: 64 }], hands: [], undo: [], news: [], log: [], tries: 0 })); return ['ok   an old result and an old game are waiting'];
  }
  if (part === 2) {
    ok('the old result and the old game\'s scores moved over', R.list.length === 3 && R.list.some(r => r.won === 8) && /Won, turn 8/.test(text()) && /Not finished/.test(text()), R.list);
    press('resume'); await T(50); for (let i = 0; i < 40 && CP.state().view === 'play'; i++) { const a = M.PLAY.fynn.step(CP.state().G.s); if (CP.state().G.s.pend.length) press('act'); else if (a.t === 'atk') { press('attack'); press('all'); press('doatk'); } else if (all('end').length) press('end'); else press('attack') || press('all') || press('doatk'); await T(20); } await wait(); ok('the old game goes on and is kept', (await stored()).filter(r => r.kind === 'turn' && r.parts).length === 1, CP.state().view); press('home');
    press('new'); press('mull'); await wait(); press('handon'); press('keep'); await wait(); press('handon'); while (CP.state().view === 'bottom') press('bottom'); press('end'); while (CP.state().G.s.pend.length) press('act'); await wait(); let l = await stored(), t = l.filter(r => r.kind === 'turn');
    ok('both hand choices are kept', l.filter(r => r.kind === 'hand').length === 2, l.length); t = t.filter(r => r.turn === 1 && r.parts); ok('the turn is kept with its reason', t.length === 1 && /End turn/.test(t[0].parts[0].you.join()) && (t[0].loss === 0 || t[0].parts[0].why.length > 0) && t[0].hand.length > 5, t); const loss = t[0].loss;
    press('redo'); await T(50); press('end'); while (CP.state().G.s.pend.length) press('act'); await wait(); l = await stored(); ok('the second try is kept but marked', l.filter(r => r.kind === 'turn' && r.turn === 1 && r.parts).map(r => r.redo).join() === '0,1', l.length);
    press('nextturn'); await T(50); while (CP.state().G.s.pend.length) press('act'); press('home'); press('quick'); for (let i = 0; i < 3; i++) { press(i % 2 ? 'qkeep' : 'qmull'); await wait(); press('qnext'); } press('home'); ok('ten-hands choices are kept', (await stored()).filter(r => r.kind === 'quick').length === 3);
    press('habits'); await T(50); const h = text(); ok('habits: counts first tries only', /4 turns rated in 2 games/.test(h), h); ok('habits: the mistake shows', loss === 0 || /What costs you the most/.test(h), h); ok('habits: hands show', /of 5 right/.test(h), h); ok('habits: unfinished game shows', /Not finished/.test(h), h);
    const n = (await stored()).length; ok('the button counts them', all('copynew')[0].innerText === 'Copy new results (' + n + ')', all('copynew')[0].innerText); let got = ''; const real = navigator.clipboard && navigator.clipboard.writeText; if (navigator.clipboard) navigator.clipboard.writeText = t => { got = t; return Promise.resolve(); }; press('copynew'); await T(200); ok('it copies', /Commander Practice results/.test(got) && /Turn 1, try 2/.test(got) && /Ten-hands practice/.test(got), got.slice(0, 200)); ok('it says so', /Copied\. Paste it to Claude/.test(text())); await T(4100); ok('nothing new after that', /No new results/.test(text())); ok('copy everything still works', all('copyall').length === 1);
    localStorage.setItem('expect', n); return out;
  }
  ok('results are still there after closing the app', R.list.length === +localStorage.getItem('expect') && R.list.length > 6, [R.list.length, localStorage.getItem('expect')]); ok('old results moved once only', R.list.filter(r => r.kind === 'end').length === 1); press('habits'); await T(50); ok('copied ones stay marked', /No new results/.test(text())); ok('ratings carry kinds', R.list.filter(r => r.kind === 'turn' && r.loss > 0 && r.parts).every(r => r.parts.some(p => p.kinds.length))); return out;
};

/* Sending: off by default, needs the address once, sends everything once, survives a dead line. */
window.checkSend = async function () {
  const R = MTG.RESULTS, T = n => new Promise(r => setTimeout(r, n)), press = d => { const b = [...document.querySelectorAll('[data-do=' + d + ']')].filter(b => !b.disabled)[0]; if (!b) throw Error('no button ' + d); b.click(); }, note = () => document.querySelector('#sendnote').textContent, out = [], ok = (n, c, x) => out.push((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : ' ' + JSON.stringify(x))), real = window.fetch; let got = [], mode = 'up';
  window.fetch = (u, o) => { if (!String(u).includes('/add')) return real(u, o); if (mode === 'down') return Promise.reject(new TypeError('no network')); const m = JSON.parse(o.body); got.push({ u: String(u), m }); return Promise.resolve(new Response(JSON.stringify({ ok: m.items.map(i => i.n) }), { status: 200 })); };
  await T(300); for (let i = 0; i < 25; i++) await R.add({ kind: 'turn', game: 'g', deck: 'fynn', turn: i + 1, redo: 0, score: 90, loss: .1, copied: 1 }); await T(100);
  ok('off by default, nothing sent', got.length === 0 && /Off/.test(note()), note()); press('sendsw'); await T(50); document.querySelector('#addr').value = 'https://example.com'; press('sendsave'); await T(50); ok('a wrong address is refused', /isn.t the address/.test(document.querySelector('.sheet').innerText) && got.length === 0);
  mode = 'down'; document.querySelector('#addr').value = ' commander-results.some-name.workers.dev/ '; press('sendsave'); await T(200); ok('no signal: it says so and keeps them', /tries again/.test(note()) && R.waiting().length === 25, note());
  mode = 'up'; dispatchEvent(new Event('online')); await T(400); const ns = got.flatMap(g => g.m.items.map(i => i.n)); ok('back online: everything goes, once', ns.length === 25 && new Set(ns).size === 25 && got.every(g => g.u === 'https://commander-results.some-name.workers.dev/add' && g.m.items.length <= 20), [ns.length, got.length]); ok('it says all sent', /Everything is sent/.test(note()), note()); ok('no private marks are sent', got.every(g => g.m.items.every(i => !('copied' in i) && !('sent' in i))) && /^[a-z0-9]{12,40}$/.test(got[0].m.dev), got[0].m.dev);
  got = []; await R.add({ kind: 'quick', game: '', deck: 'fynn', lands: 3, score: 100, loss: 0 }); await T(150); ok('a new result goes right away', got.length === 1 && got[0].m.items.length === 1); press('sendsw'); await T(50); got = []; await R.add({ kind: 'quick', game: '', deck: 'fynn', lands: 3, score: 100, loss: 0 }); await T(150); ok('switched off: nothing goes', got.length === 0 && /Off/.test(note())); press('sendsw'); await T(200); ok('switched on again: no address needed, the rest goes', got.length === 1 && !document.querySelector('.sheet')); window.fetch = real; return out;
};
