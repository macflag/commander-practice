# Design

**What it is for.** Practice a Commander deck alone on a phone. It rates the opening hand and every turn, then shows the
best play.

**How it plays**
1. Pick a deck, see seven cards, tap keep or new hand. That choice is rated.
2. Play a turn by tapping cards. The app knows the rules for every card in the deck.
3. End the turn: a score, the best play and why. Redo the turn or play on.
4. A quick mode rates ten opening hands in a row.

**How the best play is found.** `brain.js` lists the sensible ways to play up to the next unknown card or the end of the
turn, then finishes the game from each one many times with `fynn-play.js`, a quick stand-in player. The value of a line is
the turn the table is knocked out: 60% the last player, 40% the average, plus a little for life lost. Every trial shuffles
the unseen cards again, with the same shuffles for every line, so it never uses a card the player couldn't know and the
comparison is fair.

**Opponents.** Three who do nothing. They build a plain board on a fixed schedule so that cards have targets. "Trouble"
adds removal (22% a round with everyone in) or a board clear (10%) from round three on. Each player has their own real
spells (`SPELLS` in `engine.js`), each used once a game, and a player who is out casts nothing. Opening hands are always rated with trouble
possible: with nobody interfering, almost any hand of cheap creatures looks fine.

**Card rules.** Every card was checked against its printed text and official rulings. `tests/interactions.test.js` holds the odd
cases, `tests/triggers.test.js` every way to cast or enter against every card that watches for it, and `tests/games.js` what has
to be true after every move of thousands of random games. Each opponent's turn is a turn of its own for cards that count
"each turn". State that belongs to one permanent (Pantlaza's yes, Curator's second discover) is kept by its number in `s.used`.

**Simplifications, on purpose**
- Nobody blocks, attacks or answers. Cards for getting past blockers or stopping attacks do nothing.
- Proliferate always picks everything worth picking. Sword of Truth and Justice puts its counter on an infect creature if you
  have one, or else on the one wearing it. Which of an opponent's plain creatures is hit is picked for you.
- Vorinclex doubles Fynn's two poison. No official ruling confirms it.
- You can act once during the others' turns: in the last one, just before your next turn, or when a spell is aimed at you. An
  extra turn won in someone's turn comes after your next one.
- Rhystic Study and Mystic Remora each draw one card a round, in different players' turns. Runic Armasaur draws every second
  round. Each opponent casts one spell a round for Lurking Predators.
- Artifact removal only ever aims at Scroll Rack, Panoptic Mirror and Isochron Scepter.
- Pantlaza: lands that name a type always name Dinosaur. A spell taken from an opponent is a plain 3/3. Bronzebeak Foragers'
  second ability is left out. Earthshaker Dreadmaw always counts after Pantlaza's free card.
- Kefnet: opponents vote for money on Expropriate. Prismatic Lens can't turn mana blue. Jace's last ability is left out, and his
  +2 only looks at your own library. You can only stop opponents' spells, and Narset's Reversal answers your own spell only if
  it gives an extra turn or costs five or more. Returning your own cards offers the ones that do something when they come back.
- Bow of Nylea has no "2 damage to a flier" choice.
- Pump effects during an attack happen before attackers are named, except Wasteland Viper from hand.

**Card sizes.** `fit()` in `app.js` picks the largest cards that keep the whole hand and table in view, after every change.
Cards are always shown whole. Lands are smaller than the rest. Only a very full table scrolls.

**Kefnet's combos.** `combo.js` ranks the six ways to win by how many turns away they are. The stand-in player steers by it,
and the hint and the lesson on the score page are written from it. Time is counted in rounds, so extra turns are free. A
trial counts as won once a loop can repeat by itself; the player gets a button to end the game there. Counterspells can
only be cast at the opponents' removal. A turn played after "Show me the play" is left out of the averages.

**Sending results** is off by default. The store only adds, and its address is typed in on each device, so it isn't in
this code.

**Adding a deck:** a card file like `fynn.js`, a stand-in player like `fynn-play.js`, pictures in `pics.js`, a table from
`tools/hands.js` and `tools/hands-table.js`, tests, and an entry in `DECKS` in `app.js`.

**Later:** computer players with difficulty levels, using the same move-picker.
