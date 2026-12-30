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

**Simplifications, on purpose**
- Nobody blocks, attacks or answers. Cards for getting past blockers or stopping attacks do nothing.
- Proliferate always picks everything worth picking.
- Vorinclex doubles Fynn's two poison. No official ruling confirms it.
- Pantlaza: lands that name a type always name Dinosaur. A spell taken from an opponent is a plain 3/3. Runic Armasaur draws
  every second round. Bronzebeak Foragers' second ability and Etali's life payment are left out.
- Kefnet: other people's turns are one turn, so one "first card" for Kefnet instead of three. Rhystic Study and Mystic Remora
  each draw one card a round. Opponents vote for money on Expropriate. Prismatic Lens can't turn mana blue.
- Legolas's Quick Reflexes never deals its damage. Bow of Nylea has no "2 damage to a flier" choice.
- Other players' turns are one stop, just before your next turn. Flash cards and instants can be saved for it, which sets
  their mana aside.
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
