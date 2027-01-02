# Commander Practice

Practice a Magic: The Gathering Commander deck alone. It rates your opening hand and every turn from 1 to 100, then shows
the best play and why. Three decks: Fynn, the Fangbearer, Pantlaza, Sun-Favored and
God-Eternal Kefnet. The three opponents play real decks of the same strength: they attack, block and cast spells. A quiet mode
leaves them passive, for learning a deck.

**Live:** https://macflag.github.io/commander-practice/

**Bunny Practice**, for a newer player with a Ms. Bumbleflower deck: https://macflag.github.io/commander-practice/bunny/
It uses the same rules and coach, in plain words, with opponents that can go easy. A hint asks a question first and
shows the play second, and every mistake is explained: what happened, what was better, and the idea to remember.

Built for an iPhone home screen: open the page in Safari, then Share → Add to Home Screen. It opens with no signal once it
has been opened with one. On an iPad or a computer it uses the whole window; the Screen setting forces either layout.

- `engine.js` the rules. `common.js` shared questions and cards. `fynn.js`, `pantlaza.js`, `kefnet.js` every card in each deck. `fynn-more.js` the cards that joined later, and what they replaced.
- `foes.js` the opponents' turns and all combat. `foe-cards.js` their three decks. `foe-fx.js` what each of their cards does. `odds.js` how good a position is.
- `combo.js` Kefnet's six ways to win: the pieces, what finds them, the hint and the lesson.
- `fynn-play.js`, `pantlaza-play.js`, `kefnet-play.js` quick stand-in players (`play-core.js` is what they share). `brain.js` compares ways to play a turn. `explain.js` scores and reasons. `tell.js` turns them into full sentences for the page after a turn. `casual.js` the manners of a casual table. `cant.js` says why an ability or a card can't be used right now; a new card with a condition needs its line there (a test checks).
- `results.js` keeps every rated hand and turn on the device, finds habits, and makes the text to copy. Each turn keeps the whole table too (`R.pack`, `R.unpack`), so it can be looked at again exactly. `R.fit` keeps a result within what the store takes.
- `guides.js` how to play each deck, and what to search for. It is made from the written guides by `node tools/guides.js <guides> <Ms. Bumbleflower guide>`, and so is `bunny/book.js`: change the writing, not these files.
- `app.js`, `index.html` the screens. `worker.js` runs the coach in the background. `sw.js` keeps it working offline; a new
  file has to be added to its list.
- `bunny.js`, `bunny-play.js`, `bunny-odds.js` the Ms. Bumbleflower deck: its cards, stand-in player and learned odds.
- `bunny/` the beginner's app. `guide.js` what the bunny says, the lessons, praise, carrots and stickers. `why.js` what a mistake cost and teaches, why a
  creature should get the counter, and the questions a hint asks. `theirs.js` what each of
  the opponents' cards does, and the one line shown beside any card. `words.js` every card and
  game word in plain language. `art.js` the drawn characters and moving scenes. `app.js`, `index.html` the screens. `reasons.js`,
  `pics.js`, `names.js` her additions to the shared files. It has its own `worker.js` and `sw.js`; a new file goes in that list too.
- `store/` an add-only store for results, off unless the player gives the app its address.
- `docs/design.md` how it works, what is simplified, and how to add a deck.

**Test:** `node --test tests/*.test.js`, then `DECK=kefnet node tests/browser.js play 7 1` (0 quiet, 1 with trouble, 2 real opponents), `node tests/browser.js save`,
`results`, `send`, `combo`, `hint`, `lesson`, `aim`, `choice`, `guide`, `settings`, `tell` and `swipe` with the local server running. Run both after any change.
`SIZE=1920x970` in front plays at another screen size, and `node tests/browser.js shots <folder> 440x863 1180x800` saves
pictures of every screen and checks that nothing is cut off. `node tests/browser.js offline <address>` checks that it opens with no network. **Try it locally:** `node tools/serve.js`, then http://localhost:8123.
For Bunny Practice: `node tests/bunny-browser.js quiet`, `why`, `weak`, `cards`, `late`, `first`, `pages`, `book`, `oops`, `play three 0.3 150` (sometimes pressing the wrong thing)
and `shots <folder> 393x852 1440x900`. `offline <address>` needs the published site.
`tools/coach-check.js` checks that following the coach wins sooner; run it after changing how plays are compared.

Unofficial fan content, not made or approved by Wizards of the Coast. Card pictures load from Scryfall and are not stored
here. The opponents are computer players: they follow the rules but don't bluff or make deals.
