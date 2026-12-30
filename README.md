# Commander Practice

Practice a Magic: The Gathering Commander deck alone. It rates your opening hand and every turn from 1 to 100, then shows
the best play and why. Two decks so far: Fynn, the Fangbearer and Pantlaza, Sun-Favored.

**Live:** https://macflag.github.io/commander-practice/

Built for an iPhone home screen: open the page in Safari, then Share → Add to Home Screen. It opens with no signal once it
has been opened with one. On an iPad or a computer it uses the whole window; the Screen setting forces either layout.

- `engine.js` the rules. `common.js` shared questions and cards. `fynn.js`, `pantlaza.js` every card in each deck.
- `fynn-play.js`, `pantlaza-play.js` quick stand-in players (`play-core.js` is what they share). `brain.js` compares ways to play a turn. `explain.js` scores and reasons.
- `results.js` keeps every rated hand and turn on the device, finds habits, and makes the text to copy.
- `app.js`, `index.html` the screens. `worker.js` runs the coach in the background. `sw.js` keeps it working offline; a new
  file has to be added to its list.
- `docs/design.md` how it works, what is simplified, and how to add a deck.

**Test:** `node --test tests/`, then `node tests/browser.js play 7 1` `node tests/browser.js save` and
`node tests/browser.js results` with the local server running. Run both after any change.
`SIZE=1920x970` in front plays at another screen size, and `node tests/browser.js shots <folder> 440x863 1180x800` saves
pictures of every screen and checks that nothing is cut off. `node tests/browser.js offline <address>` checks that it opens with no network. **Try it locally:** `node tools/serve.js`, then http://localhost:8123.
`tools/coach-check.js` checks that following the coach wins sooner; run it after changing how plays are compared.

Unofficial fan content, not made or approved by Wizards of the Coast. Card pictures load from Scryfall and are not stored
here. Opponents do nothing, so a score here says how fast a play wins, not how safe it is at a real table.
