# Design

**What it is for.** Practice a Commander deck alone on a phone. It rates the opening hand and every turn, then shows the
best play.

**How it plays**
1. Pick a deck, see seven cards, tap keep or new hand. That choice is rated.
2. Play a turn by tapping cards. The app knows the rules for every card in the deck.
3. End the turn: a score, the best play and why. Redo the turn or play on.

**How the best play is found.** `brain.js` lists the sensible ways to play up to the next unknown card or the end of the
turn, then finishes the game from each one many times with `fynn-play.js`, a quick stand-in player. The value of a line is
the turn the table is knocked out: 60% the last player, 40% the average, plus a little for life lost. (Against real opponents
it is the chance to win instead, see below.) Every trial shuffles
the unseen cards again, with the same shuffles for every line, so it never uses a card the player couldn't know and the
comparison is fair.

**Opponents** come in two kinds, picked in Settings.

*Real* (the default). Ann plays Millicent's Spirits, Bob Strefan's Vampires and Cal Lathril's Elves: legal 100-card Bracket 3
decks built from the usual lists for those commanders. `foe-cards.js` has the lists and sizes, `foe-fx.js` what every card does,
`foes.js` how a turn is played, all combat, and how they choose. Their cards are real permanents, so every card that aims at
something can aim at them. They play a land, cast what is worth most for the mana, attack where it pays, hold blockers back when
they are in danger, and block to win a fight or to stay alive. Ann holds up mana for counterspells. They don't bluff.
- *Fairness.* Their library is a bag: each draw is random, and their hands are dealt again in every trial, so the coach never
  knows what they hold.
- *The coach* plays two more of your turns in each trial and then judges the position. `F.view` lists what matters and `odds.js`
  holds the weights, learned from about 170,000 finished games. A loss of 1 is ten games in a hundred.
  On the same 180 deals, following it won 125 games and the ordinary automatic player won 46.
- *Strength.* An ordinary automatic player wins 32 games in 100 with Fynn, 25 with Pantlaza and 36 with Kefnet (22 to 29
  when one move in twenty is random). An even table of four gives 25. `F.T.you` sets how much they aim at you, per deck. That is the place to add difficulty levels.
- *Time.* The worker gives each look a few seconds (`patience` in `app.js`): most for the first part of a turn, less for later
  ones. When there are more lines than time, `hurry` in `brain.js`
  drops two thirds of them each round. Without a time limit the answer is always the same, which the tests rely on.
- *Scores.* Each turn starts at 100 and is judged from the board as it is; earlier turns don't count again. The cost is how many
  games in 100 the play gives away, added up over the parts of the turn, never more than 100. Real games use a gentler scale
  (`X.score(loss, 1)`) than quiet ones; results saved before that are shown on it (`R.fresh`).
- *Finishing your turn.* When a part ends halfway through a turn, trials used to let the quick player finish it, and its mistakes
  were charged to you: casting a card first cost a whole game even if you then won. Before charging, `B.rest` now checks
  whether the best play can still be made, uses the look at the next part, and lets the coach finish the turn. About two seconds at most.
- *Paying to attack.* The quick player used to stay home if its favorite target asked for mana it didn't have
  (Windborn Muse, Ghostly Prison). `X.cheaper` sends the ones it can't pay for at somebody else.
- *Taking two.* A search for two cards offers every card for the second pick. Only the coach skips the same pair in the other order.
- *Whose doing it is.* End turn runs straight on into the opponents' turns, and so does a choice made during them. `left` in `explain.js`
  stops before that, so a player knocked out by another opponent is never called your knockout and their damage isn't in your total.
- *Numbers.* `X.numbers` adds the figures to each reason: who takes whom from what to what, when fewer attackers were enough, mana left over or
  spent elsewhere, what a land would have done. An app that passes `say` to `X.stretch` (Bunny Practice) gets the plain reasons instead.
- *The lesson.* `R.lesson` in `results.js` picks the turn that cost the most and the mistake that came up on more than one turn, for the end of a
  game. Each kind of mistake needs a line in `R.TIPS`. `tests/why.test.js` covers all of this.
- *News.* A planned line stops at anything the player can't foresee, counted in `s.saw`: a new card, each step of an
  opponent's turn, and every spell that somebody could stop, whether they do or not.
- *Results* from the two kinds are kept apart on the habits page.

*Quiet*. Three who do nothing. They build a plain board on a fixed schedule so that cards have targets. "Trouble"
adds removal (22% a round with everyone in) or a board clear (10%) from round three on. Each player has their own real
spells (the first eleven of `SPELLS` in `engine.js`), each used once a game, and a player who is out casts nothing. Opening hands
are always rated with trouble possible: with nobody interfering, almost any hand of cheap creatures looks fine.

**Card rules.** Every card was checked against its printed text and official rulings. `tests/interactions.test.js` holds the odd
cases, `tests/triggers.test.js` every way to cast or enter against every card that watches for it, and `tests/games.js` what has
to be true after every move of thousands of random games. Each opponent's turn is a turn of its own for cards that count
"each turn". State that belongs to one permanent (Pantlaza's yes, Curator's second discover) is kept by its number in `s.used`.

**Simplifications, on purpose**
- In a quiet game nobody blocks, attacks or answers, and cards for getting past blockers or stopping attacks do nothing.
- Real opponents: apart from counterspells they cast everything in their own turn, and answer a board clear only with Selfless
  Spirit or Heroic Intervention. Combat damage from their commanders is counted against you, not between them. Their colors are
  checked by counting what can make each one. "Choose a creature type" is always their own tribe.
- Left out on their cards: looking at the top of the library (scry), cycling, madness, convoke, evoke, regeneration, Blood's own
  "discard, then draw", the creatures that sacrifice others for a bonus (Falkenrath Aristocrat, Indulgent Aristocrat, Yahenni),
  Remorseful Cleric's and Commander's Sphere's sacrifice, the second abilities of Bident of Thassa and Elvish Clancaller, and the
  bigger mode of Vandalblast. Cyclonic Rift is only cast for seven, and Glissa Sunslayer always draws.
- Proliferate always picks everything worth picking. Sword of Truth and Justice puts its counter on an infect creature if you
  have one, or else on the one wearing it. Which of an opponent's plain creatures is hit is picked for you.
- Vorinclex doubles Fynn's two poison. No official ruling confirms it.
- You can act once during the others' turns: in the last one, just before your next turn, or when a spell is aimed at you. An
  extra turn won in someone's turn comes after your next one.
- In a quiet game Rhystic Study and Mystic Remora each draw one card a round, in different players' turns, Runic Armasaur draws
  every second round, and each opponent casts one spell a round for Lurking Predators. Real opponents set them off by what they do.
- In a quiet game artifact removal only ever aims at Scroll Rack, Panoptic Mirror and Isochron Scepter.
- Pantlaza: lands that name a type always name Dinosaur. A spell taken from an opponent is a plain 3/3. Bronzebeak Foragers'
  second ability is left out. Earthshaker Dreadmaw always counts after Pantlaza's free card.
- Kefnet: opponents vote for money on Expropriate. Prismatic Lens can't turn mana blue. Jace's last ability is left out, and his
  +2 only looks at your own library. You can only stop opponents' spells, and Narset's Reversal answers your own spell only if
  it gives an extra turn or costs five or more. Returning your own cards offers the ones that do something when they come back.
- Bow of Nylea has no "2 damage to a flier" choice. Wurmquake can't be cast again from the graveyard (ten mana).
- Pump effects during an attack happen before attackers are named, except Wasteland Viper from hand.

**Card sizes.** `fit()` in `app.js` picks the largest cards that keep the whole hand and table in view, after every change.
Cards are always shown whole. Lands are smaller than the rest. Only a very full table scrolls.

**Looking through cards.** A tapped card remembers the row it came from (`rowOf` in `app.js`): the hand, the opening hand, your
table or an opponent's. Swipe, the arrows beside Close, or the arrow keys go to the next one. A swipe is never a tap.

**The first page** reads from top to bottom: the game you're in, pick a deck, what you can do with that deck, how you've been doing. One button is bright at a time:
Carry on when a game is going, otherwise New game. New game has to show without scrolling on a phone, and asks before it gives up a game. Anything you set once goes
in Settings, behind the gear. (Results of kind `quick` come from a page for rating ten hands that was taken out on purpose; they still count.)
Pages that only scroll run to the bottom edge of the screen. From the Home Screen an iPhone sometimes reports a height that is short by the clock bar;
`bottom_` in `app.js` makes up for it, and `node tests/browser.js settings` imitates it.

**A casual table** (`casual.js`, on unless switched off in Settings; `s.nice`). Everyone stays in as long as possible. Knocking someone out is fine only when nobody else is
left, when you could finish everyone else next turn with the blocks they'd choose (`canFinish`), or when that player could kill you next turn (`threat`). One definition is used
everywhere: the coach leaves out lines that put someone out too early (`rude`), the stand-in player softens such an attack, and proliferate skips a player it would put out too early.
Between plays that are about as good, the coach picks the one that leaves the table most even (`EVEN`); that never changes a score. Doing it anyway costs nothing and gets a
word on the page. What a position is worth was learned from about 70,000 casual games (the `N` rows in `odds.js`). In tests, following the coach put someone out too early in
2% of Fynn games, against 61% when playing only to win, and it won about as often. In a quiet game only the turn the last player goes out counts.

**What a button says.** A choice without a target gets a button of its own, never a "No target" picture, and two choices never read the same. A button that proliferates says who gets what (`M.proSay`): an ability has `pro`, a spell or a question has `proBy`. Everyone with poison gets one; the player isn't asked. `tests/choices.test.js` and `node tests/browser.js choice` check it.

**The page after a turn** (`tell.js`). One headline that says what to do, then what you did, what was better, why, and a rule to remember. Every step is folded away, with the
ones that differ marked. `explain.js` finds the reasons; when there are several, `weigh` looks for the best line that does what you did on each point, and the one that costs
the most is told in full. The others get a line. A sentence may only say what the table shows: "you couldn't pay for everything" is checked, and a big loss without a clear reason
says so. **Dying comes first:** against real opponents, when someone could reach you, `B.round` plays the opponents' next turns from both lines. If yours gets you killed clearly more often, the page says who does it, how often, and what keeps you alive: who to put out, who to keep home, or what to cast. When nothing clear does, the usual reason stays and only the numbers are added. `tests/alive.test.js` checks it. `tests/tell.test.js` plays careless turns in all three decks and fails on a gap. Bunny Practice has its own version in `why.js`.

**Aiming.** `targetSheet` in `app.js` shows everything a card can hit as a card, the opponents' too, with its size right now. A fight asks which of
yours first, then whom. Wherever a tap picks a card, the magnifier (`mag`) opens it without picking it.

**Guides.** `guides.js` holds a guide for each deck. Every card named in the text opens when tapped (`gtext`). While you search your library, or turn over
a free card with Pantlaza, `guideHelp` finds the part about that card: a heading in the guide that names it. It lists situations and lets the player
judge which one they're in, so it doesn't count as a hint. A new card that searches needs a heading in the guide; `node tests/browser.js guide` plays
games and fails if one has no help. `tests/guides.test.js` checks that every tip is a card that search can find.
The search tips were measured: about 1,000 positions from simulated games, each choice played on many times, both four turns ahead and to the end of the game.

**Hints.** Every deck has one. `X.plan` says where you stand, and `X.nudge` turns the coach's best play into a push in the right
direction that names no card; it uses the look already made for this part of the turn. Kefnet's hint is about his combos instead,
except in a fight.

**Kefnet's combos.** `combo.js` ranks the six ways to win by how many turns away they are. The stand-in player steers by it,
and the hint and the lesson on the score page are written from it. Time is counted in rounds, so extra turns are free. A
trial counts as won once a loop can repeat by itself; the player gets a button to end the game there. Counterspells can
only be cast at the opponents' removal. A turn played after "Show me the play" is left out of the averages.

**Sending results** is off by default. The store only adds, and its address is typed in on each device, so it isn't in
this code.

**Changing a deck.** Saved games and results know a card by its number, the order it was added in, so a card never leaves its file and a new one never
goes in the middle. Fynn's later cards are in `fynn-more.js`, which loads after every other card and swaps them into the list. A card that left is still
tested: name it in `LEFT` in `tests/setup.js`. Then: a picture in `pics.js`, what it is worth to the stand-in player, its group in `tell.js` if it helps
all attackers or draws cards, the guide, and the opening hands again with `tools/hands.js` and `tools/hands-table.js`.

**Adding a deck:** a card file like `fynn.js`, a stand-in player like `fynn-play.js`, pictures in `pics.js`, a table from
`tools/hands.js` and `tools/hands-table.js`, tests, and an entry in `DECKS` in `app.js`.

**Bunny Practice** (`bunny/`) is for someone who knows the basics. It is quiet: nothing glows and nothing pops up until she taps Hint.
The point is to learn the game, not the app, so the first tap asks the question a good player would ask (`GUIDE.nudge`, which never
names a card) and the second shows the play (`GUIDE.hint`). The only reminder is what Ms. Bumbleflower adds (`GUIDE.remind`). A turn ends
with what the others did, and the next turn is one tap away; the carrots are counted in the background (`tally` in `app.js`), so she never
waits for them.

**Mistakes.** `GUIDE.mistake` in `why.js` runs in the worker, with both lines of play in full. It looks for the one thing that explains the
difference (an unused land, the wrong color, mana left over, removal on the wrong creature and so on) and gives what she did, what it cost,
what was better and an idea that holds at a real table. The page after her turn shows the first half; the end of the game shows the turn
that mattered most and the idea that came up most. Everything it says is read from the table; `tests/bunny-why.test.js` checks the numbers.

**A name is never enough.** She doesn't know what the cards do, so every card a takeaway names is shown with its picture and one line
(`TALK.line`), and so is every card an opponent plays. `theirs.js` holds the opponents' 183 cards, written from what they do in this app,
and about their owner; a card in both decks has one text for each side. A new opponent card needs a line there.

**A crowded table.** The first hint on a turn with five or more of their cards in play opens a table check: who can hit hardest, which card matters
most (`GUIDE.dangers`: the turn is played on without each of their top cards, and the one she'd miss least comes first), and what she has.
Every pick-one screen has Hint too. Their cards are listed with what they do; the answer sorts them (`GUIDE.rank`) and says what changes
without the pick (`GUIDE.whyRemove`). Nothing is sorted before she asks.

**One friend at full strength** is `{ only, foeLife: 40 }` with no `ease`. What counts toward winning there was learned separately (`bumblex`).

**Her deck guide** is `bunny/book.js`, opened from Lessons and the menu. It isn't on the front page, which stays at five things on purpose. Every card a line
names is shown under it (`named` in `bunny/app.js`).

**Step-by-step help** is off unless switched on, and always on in the guided game under Lessons. Then the bunny says the next thing to do
and why, and one thing on the screen glows. The guided game has a planned order of cards (`GUIDE.firstGame`), so each new idea arrives on its own; a
short lesson with a moving scene appears the first time it matters. After that the advice is the coach's own plan, asked again when
the player does something else. Scores are shown as two to five carrots, never as a low number, with what went well first and one thing for
next time. `ease` in `newGame` sets the opponents: 2 is one relaxed opponent, 1 is three easy ones, 0 is full strength.
It keeps its own saved game, results and offline copy, so both apps can live on one phone. A change to a shared file reaches both:
run both sets of tests.
