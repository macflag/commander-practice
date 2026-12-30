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
