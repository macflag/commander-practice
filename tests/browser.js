// Runs the app in real Chrome with no window: plays games by pressing the buttons, or checks that it opens with no network.
// node tests/browser.js play <games> <trouble 0|1> [address]     node tests/browser.js offline <address>
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/opt/pw-browsers/chromium', '/usr/bin/google-chrome'].find(p => p && fs.existsSync(p)), T = n => new Promise(r => setTimeout(r, n));
async function open(dir, extra) {
  const c = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--window-size=440,956', ...extra, 'about:blank'], { stdio: 'ignore' }), pf = path.join(dir, 'DevToolsActivePort'); let port;
  for (let i = 0; i < 100 && !port; i++) { await T(100); try { port = fs.readFileSync(pf, 'utf8').split('\n')[0]; } catch { } }
  let tabs; for (let i = 0; i < 50 && !tabs; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await T(100); } }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let n = 0; const w = {}, errors = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (w[m.id]) { w[m.id](m); delete w[m.id]; } if (m.method === 'Runtime.exceptionThrown') errors.push((m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text); };
  const send = (method, params) => new Promise(r => { w[++n] = r; ws.send(JSON.stringify({ id: n, method, params: params || {} })); });
  const ev = async x => { const r = (await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw Error((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text); return r.result.value; };
  await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 440, height: 956, deviceScaleFactor: 1, mobile: true });
  return { send, ev, errors, close: async () => { const gone = new Promise(r => c.on('exit', r)); send('Browser.close'); await Promise.race([gone, T(5000)]); try { fs.unlinkSync(pf); } catch { } } };
}
(async () => {
  const [, , what, a, b, c] = process.argv, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cp-')), screens = fs.readFileSync(path.join(__dirname, 'screens.js'), 'utf8'); let out, bad = false;
  if (what === 'play') { const p = await open(dir, []); await p.send('Page.navigate', { url: c || 'http://localhost:8123/' }); await T(1500); await p.ev(screens + ';0'); try { out = await p.ev(`playScreens(${+a}, ${!!+b}, 45)`); } catch (e) { out = 'FAILED ' + e.message; bad = true; } bad = bad || p.errors.length > 0 || out.unrated > 0; console.log('trouble', b, JSON.stringify(out), 'page errors:', p.errors.length ? p.errors : 'none'); await p.close(); }
  if (what === 'offline') {
    let p = await open(dir, []); await p.send('Page.navigate', { url: a }); let got = {}; for (let i = 0; i < 120; i++) { await T(500); try { got = JSON.parse(await p.ev(`(async()=>{const r=await navigator.serviceWorker.getRegistration();return JSON.stringify({on:!!(r&&r.active),files:(await (await caches.open('commander-app')).keys()).length,pics:(await (await caches.open('commander-pics')).keys()).length,need:Object.keys(MTG.PICS).length})})()`)); } catch { } if (got.on && got.pics >= got.need) break; } console.log('saved on the phone:', JSON.stringify(got)); await p.close();
    p = await open(dir, ['--host-resolver-rules=MAP * ~NOTFOUND']); await p.send('Page.navigate', { url: a }); await T(5000); const net = await p.ev(`fetch('https://example.com').then(()=>'network is up',()=>'no network')`), title = await p.ev(`document.querySelector('h1')&&document.querySelector('h1').innerText`); await p.ev(screens + ';0'); try { out = await p.ev('playScreens(1, false, 40)'); } catch (e) { out = 'FAILED ' + e.message; } const pics = await p.ev(`(()=>{const l=[...document.images];return l.length+' pictures, '+l.filter(i=>!i.naturalWidth).length+' missing'})()`); console.log(net, '| opens:', title, '|', JSON.stringify(out), '|', pics, '| page errors:', p.errors.length ? p.errors : 'none'); bad = title !== 'Commander Practice' || typeof out === 'string'; await p.close();
  }
  try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { } process.exit(bad ? 1 : 0);
})();
