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
