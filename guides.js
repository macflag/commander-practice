// How to play each deck.
// Made by tools/guides.js from the written guide: change it there, not here.
(typeof globalThis !== 'undefined' ? globalThis : self).MTG.GUIDES = {
"fynn": {
"plan": "put small deathtouch creatures into play early and keep attacking. Each one that connects gives two poison counters while Fynn is out. Ten knocks a player out, so five hits do it. **Life totals don't matter to this deck.**",
"s": [
{
"h": "What each hit is worth",
"b": [
{ "t": "p", "x": "\"Connects\" means it dealt combat damage to a player. These are with Fynn out."
},
{ "t": "table", "head": [ "What connects", "Poison", "Why" ], "rows": [ [ "Any deathtouch creature", "2", "Fynn" ], [ "Glistener Elf", "1, or 3 with Bow of Nylea, Ohran Frostfang or Saryth out", "Infect gives one per damage. Those three cards add deathtouch" ], [ "Bloated Contaminator", "2", "One from toxic, then it proliferates" ], [ "Tyrranax Rex", "4, or 6 with one of those three cards out", "Toxic 4" ], [ "A Wurm from Wurmquake", "1, or 3 with one of those three cards out", "Toxic 1. It tramples, so a blocker rarely stops it" ], [ "Any 1/1 deathtouch creature under Triumph of the Hordes", "4 unblocked, 3 if one creature blocks it", "Infect damage, plus Fynn" ] ]
},
{ "t": "p", "x": "**Without Fynn, a plain deathtouch creature gives no poison at all.** That's why protecting him comes first."
}
]
},
{
"h": "What the cards are for",
"b": [
{ "t": "table", "head": [ "Job", "Cards" ], "rows": [ [ "Early attackers, one mana (14)", "Moss Viper, Fang of Shigeki, Sedge Scorpion, Ankle Biter, Tajuru Blightblade, Virulent Emissary, Dragon Sniper, Radioactive Spider, Narnam Renegade, Wasteland Viper, Gnarlwood Dryad, Mirkwood Spider, Glistener Elf, Venerated Rotpriest" ], [ "Two-mana attackers", "Noxious Newt and Nightshade Dryad (both make mana), Ambush Viper, Thornweald Archer" ], [ "Extra mana", "Sol Ring, Nature's Lore, Glistening Sphere, Elven Chorus" ], [ "Bigger attackers", "Hit-Monkey, Questing Beast, Bloated Contaminator, Mugato, Contaminant Grafter, Hornet Queen, Wurmquake" ], [ "Find a creature", "Defense of the Heart, Green Sun's Zenith, Worldly Tutor" ], [ "Make every attacker count", "Bow of Nylea, Ohran Frostfang, Saryth" ], [ "Draw cards", "Toski, Ohran Frostfang, Guardian Project, Beast Whisperer, Harmonize, War Room" ], [ "Add poison without attacking", "Evolution Sage, Contagion Engine, Karn's Bastion, Smell Fear, Pollenbright Druid, Cankerbloom, Glistening Sphere, Thirsting Roots, Unnatural Restoration, Infectious Bite" ], [ "Get attackers through", "Champion of Lambholt, Rogue's Passage, Access Tunnel, Rancor" ], [ "Protect Fynn", "Snakeskin Veil, Tamiyo's Safekeeping, Legolas's Quick Reflexes" ], [ "Protect everything", "Heroic Intervention" ], [ "Survive a big attack", "Obscuring Haze (free with Fynn out), Arachnogenesis, Hornet Nest" ], [ "Remove a problem", "Beast Within, Boseiju, Cankerbloom, Viridian Corrupter, Infectious Bite, Smell Fear" ], [ "End the game", "Triumph of the Hordes, Tyrranax Rex, Vorinclex" ] ]
}
]
},
{
"h": "Opening hands",
"b": [
{ "t": "p", "x": "**Keep** two to four lands with at least one that makes green, plus a one-mana deathtouch creature. Fynn is always available, so don't keep a hand just because it has expensive cards. About three hands in four have the right number of lands, and two in three have a one-mana attacker."
},
{ "t": "table", "head": [ "Hand", "Keep?", "Why" ], "rows": [ [ "3 lands, Moss Viper, Rancor, Toski, Snakeskin Veil", "**Yes**", "An attacker on turn one, cards from turn four on, and protection" ], [ "2 lands (both green), Fang of Shigeki, Sedge Scorpion, Noxious Newt, Bow of Nylea, Beast Within", "**Yes**", "Almost everything is cheap, and the Newt makes mana" ], [ "4 lands, Evolution Sage, Harmonize, Beast Whisperer", "**Not as your first hand**", "No early attacker. Your first new hand is free, and the practice app puts an average one more than half a turn faster" ], [ "3 lands, Vorinclex, Hornet Queen, Tyrranax Rex, Contagion Engine", "**No**", "Apart from Fynn, nothing to do until turn six" ], [ "1 land, five one-mana creatures, Rancor", "**No**", "It looks great and loses. One land in seven isn't enough" ] ]
},
{ "t": "p", "x": "Your first new hand is free, so don't talk yourself into a bad seven."
}
]
},
{
"h": "Turn by turn",
"b": [
{ "t": "ol", "l": [ "**One-mana deathtouch creature.** This matters more than anything else you can do on turn one.", "**Fynn, then attack with the first creature.** Fynn himself can stay home. He's worth more alive than as two extra poison.", "**Two more creatures, Champion of Lambholt or Bow of Nylea.** Attack again, at whoever has no good blocker.", "**Defense of the Heart or Hit-Monkey, if you have one.** They won the most games of everything that costs four. Otherwise something that draws cards: Toski, Guardian Project, Beast Whisperer or Saryth. Your hand is nearly empty by now, so this is what keeps the deck going.", "**Ohran Frostfang.** From here every hit should also draw a card. With Toski out too, every hit draws two." ]
},
{ "t": "p", "x": "**A sample game, if nobody blocks.** Real games are slower. This is to show how the count builds."
},
{ "t": "table", "head": [ "Turn", "You play", "You attack with", "Poison" ], "rows": [ [ "1", "Moss Viper", "—", "—" ], [ "2", "Fynn", "Viper at Ann", "Ann 2" ], [ "3", "Fang of Shigeki, Nightshade Dryad", "Viper at Bob", "Ann 2, Bob 2" ], [ "4", "Ohran Frostfang, using the Dryad's mana", "Viper and Fang at Ann", "Ann 6, Bob 2. You draw two cards" ], [ "5", "Triumph of the Hordes", "Viper at Ann, Fang and Frostfang at Bob", "Ann 10, Bob 11. **Both are out**" ] ]
}
]
},
{
"h": "Who to attack",
"b": [
{ "t": "ul", "l": [ "**Turns two to four: whoever has no untapped creature.** Spread it around. One counter on each player makes every later proliferate hit all three.", "**People hate blocking deathtouch,** because the blocker dies. Attack into a player with one good creature and they'll often take the two poison instead.", "**From about six counters on someone, finish that player.** Three players at six are still three players. One player out is one fewer against you.", "**Don't attack with everything** if two players could hit you back hard. You have small creatures, and they're tapped when you attack." ]
}
]
},
{
"h": "Key plays",
"b": [
{ "t": "ul", "l": [ "**Bow of Nylea, Ohran Frostfang and Saryth** make every attacker count for Fynn, even ones with no deathtouch.", "**Get one counter on each opponent before you proliferate.** Proliferating adds one to everyone who already has some, and does nothing for someone who has none.", "**Infectious Bite** gives each opponent a counter without an attack, so it's the easiest way to start that. Somebody has to have a creature for you to aim it at.", "**Evolution Sage** proliferates on every land you play, so hold a land for it if you can.", "**Rogue's Passage and Access Tunnel** get one attacker through when the board is clogged. Use them before you attack. The Tunnel is cheaper but only works on power 3 or less.", "**Rancor on a deathtouch creature:** each blocker only takes one damage and the rest goes through. It comes back to your hand when the creature dies.", "**Worldly Tutor:** cast it at the end of the turn before yours, so you draw the creature right away.", "**Venerated Rotpriest:** every spell you aim at your own creature also poisons an opponent. Snakeskin Veil on Fynn does both jobs. An opponent's removal spell aimed at your creature counts too, so don't forget to call it.", "**Rancor on Inkmoth Nexus** comes back to your hand at the end of the turn, when Inkmoth stops being a creature.", "**Hit-Monkey and Mugato** stay untapped when they attack, so they also guard you on everyone else's turn. Hit-Monkey can attack the turn it arrives, and opponents can't target it.", "**Champion of Lambholt:** cast it before your other creatures. Each one that enters after it makes it bigger, and anything with less power than it can't block any of your creatures.", "**Glistening Sphere:** get poison on someone first if you can, because it proliferates as it enters. Once an opponent has three poison it makes three mana a turn.", "**Wurmquake:** wait until two or three opponents have three poison. Then it makes three or four 6/6 Wurms instead of one.", "**Questing Beast** can attack the turn it arrives, and nobody can prevent your combat damage while it's out.", "**Ambush Viper has flash,** so you can cast it as a surprise blocker, or at the end of the turn before yours.", "**Command Beacon** puts Fynn in your hand, so you skip the extra cost after he has died a few times." ]
}
]
},
{
"h": "Cards that work together",
"b": [
{ "t": "p", "x": "This deck has no endless combo. These pairs do the most."
},
{ "t": "table", "head": [ "Cards", "What you get", "When", "What stops it" ], "rows": [ [ "Fynn and Hornet Queen", "Five fliers with deathtouch. If all five connect, that's ten poison: one player out", "The turn after she arrives. Aim at someone with nothing that flies or has reach", "A board wipe before your next turn" ], [ "Tyrranax Rex with Ohran Frostfang, Bow of Nylea or Saryth", "The Rex gives six instead of four, on the turn it arrives", "Someone has four or more poison", "Very little. It tramples over blockers, and aiming at it costs them four more mana" ], [ "Tyrranax Rex and Vorinclex", "Both attack right away, and the Rex gives eight instead of four", "Someone has two or more poison. Agree on the doubling before the game", "Removing Vorinclex before damage" ], [ "Triumph of the Hordes and three small attackers", "Each unblocked 1/1 with deathtouch gives four, so three knock a player out from zero", "Someone has few blockers, or already has poison", "Blockers, or Fynn being removed" ], [ "Evolution Sage and extra lands", "Every land proliferates. Nature's Lore makes it two in one turn", "Everyone has at least one counter", "Removing the Sage" ], [ "Contaminant Grafter and Evolution Sage", "The Grafter can put a land into play at your end step, and the Sage proliferates again", "Someone has three poison", "Removing either one" ], [ "Toski and Ohran Frostfang", "Two cards for every creature that connects", "Your hand is nearly empty", "A board wipe. Toski survives the ones that destroy" ], [ "Champion of Lambholt and Hornet Queen", "The Queen and her four Insects give the Champion five counters, so only creatures with six power or more can block you", "You have seven mana and the Champion is out", "Removing the Champion before blocks" ], [ "Wurmquake and three poison on everybody", "Four 6/6 Wurms with trample for six mana", "Each opponent has three or more poison", "A board wipe before your next turn" ], [ "Hornet Nest and Smell Fear", "The Nest fights something big, and you get that many 1/1 fliers with deathtouch. A 5/5 makes five", "They have one huge creature", "Removing the Nest first" ] ]
}
]
},
{
"h": "What to search for",
"b": [
{ "t": "p", "x": "Ask what's missing: an attacker, cards, or the last few poison."
},
{ "t": "h", "x": "Worldly Tutor"
},
{ "t": "p", "x": "Several creatures are close here, so don't worry over it. The card goes on top of your library, so cast this at the end of the turn before yours."
},
{ "t": "table", "head": [ "Situation", "Take", "Why" ], "rows": [ [ "Three lands or fewer, or no attacker yet", "Dragon Sniper, or any one-mana deathtouch creature", "You can cast it right away, and the Sniper can attack and still block" ], [ "You'll have four mana next turn", "Hit-Monkey", "It attacks at once, still blocks, and they can't target it" ], [ "You'll have five, with Fynn and some attackers out", "Ohran Frostfang", "Every attacker counts for Fynn, and every hit draws a card" ], [ "Your hand is nearly empty", "Ohran Frostfang", "Every hit draws a card, so it fills your hand again" ], [ "You have six lands and one on the way", "Hornet Queen", "Five fliers with deathtouch in one card" ], [ "You have seven mana and someone is at six or more", "Tyrranax Rex", "It attacks at once and gives four, or six with Frostfang, the Bow or Saryth" ], [ "An artifact is beating you", "Viridian Corrupter", "It destroys one as it enters" ] ]
},
{ "t": "h", "x": "Green Sun's Zenith"
},
{ "t": "p", "x": "The creature goes straight into play, so cast this in your own turn, before you attack. **Casting it beat saving it for later at nearly every amount of mana.** X is what the creature costs, and the spell itself costs one more."
},
{ "t": "table", "head": [ "Mana you have", "Take", "Why" ], "rows": [ [ "Two or three", "Dragon Sniper", "It attacks and still blocks. It did better than any other one-mana creature" ], [ "Four, with Fynn out", "Bloated Contaminator, or Dragon Sniper and something else", "Every hit proliferates" ], [ "Five", "Hit-Monkey", "It attacks this turn and still blocks" ], [ "Six, with Fynn out", "Contaminant Grafter or Ohran Frostfang", "More poison, or a card, from every attack" ], [ "Six, without Fynn", "Hit-Monkey", "It's safe from removal while you get Fynn back" ], [ "Seven", "Vorinclex", "It attacks at once and doubles your poison. Agree on the doubling before the game" ], [ "Eight", "Tyrranax Rex if four poison finishes someone, otherwise Hornet Queen", "The Rex hits this turn, the Queen brings five fliers for the next one" ] ]
},
{ "t": "h", "x": "Defense of the Heart"
},
{ "t": "p", "x": "**Cast it as soon as you have four mana.** It works at the start of your turn if any one opponent has three creatures. In the test games somebody did seven times in ten by turn five, and nine in ten by turn six. **Always take two creatures.**"
},
{ "t": "table", "head": [ "Situation", "Take", "Why" ], "rows": [ [ "Most of the time", "Hornet Queen and Tyrranax Rex", "The Rex hits this turn, and the Queen brings five fliers for the next one. The safest pair" ], [ "The two together knock someone out this turn", "Vorinclex and Tyrranax Rex", "Both attack right away, and the Rex gives eight" ], [ "The Rex is already in your hand or gone", "Hornet Queen and Contaminant Grafter", "Fliers to hit with, and a proliferate each time you do" ] ]
},
{ "t": "p", "x": "**Vorinclex and Ohran Frostfang** look like a natural pair, but they lost about 12 more games in 100 than the Queen and the Rex."
},
{ "t": "h", "x": "Nature's Lore and Thirsting Roots"
},
{ "t": "p", "x": "A plain Forest is right. With Thirsting Roots, proliferate instead once you have enough lands and someone has poison."
}
]
},
{
"h": "Finishing",
"b": [
{ "t": "p", "x": "**Triumph of the Hordes.** Each unblocked 1/1 with deathtouch gives four poison, so three of them kill a player from zero. It also gives trample, so even a blocked one gives three."
},
{ "t": "p", "x": "Before you cast it, count out loud: for each attacker, four if unblocked, three if one creature blocks. **Cast it before you attack,** in your first main phase. It's a sorcery, so you can't wait for blocks."
}
]
},
{
"h": "Watch out for",
"b": [
{ "t": "ul", "l": [ "**Board wipes.** Once you have three or four attackers, keep the rest in hand and hold Heroic Intervention. That means two untapped lands, one of them green.", "**Fynn being removed.** Without him the small creatures do almost nothing. Save Snakeskin Veil or Tamiyo's Safekeeping for him, and keep one green mana up from turn three on.", "**Spending proliferate too early.** Before anyone has a counter it does nothing.", "**Toski has to attack every turn.** He can't be destroyed, so that is usually fine.", "**Running out of cards.** If you have two or fewer and no card draw out, that's the next thing to cast, before another attacker.", "**Vorinclex doubling Fynn's two counters** isn't confirmed by an official ruling. Agree on it before the game." ]
}
]
},
{
"h": "Questions that come up",
"b": [
{ "t": "ul", "l": [ "**Does poison lower their life?** Not by itself. A normal deathtouch creature still deals its damage as well. Infect damage gives counters instead of taking life.", "**If Fynn dies after they're at ten, are they still out?** Yes. He only matters at the moment of the hit.", "**My creature was blocked. Does Fynn count it?** Only if some damage still reached the player, which takes trample.", "**Can I proliferate only some players?** Yes, you choose, and you can add to your own +1/+1 counters at the same time.", "**Can they get rid of poison?** Almost never. Very few cards do it." ]
}
]
},
{
"h": "Words in this deck",
"b": [
{ "t": "table", "head": [ "Word", "Meaning" ], "rows": [ [ "Toxic 1, 2, 4", "When it deals combat damage to a player, they also get that many poison counters" ], [ "Infect", "Damage to players becomes poison counters. Damage to creatures becomes −1/−1 counters" ], [ "Proliferate", "Choose any players and cards that have counters. Each gets one more of every kind it has" ], [ "Corrupted", "Works if an opponent has three or more poison counters" ], [ "Channel", "Discard the card from your hand for the effect. It isn't a spell, so ordinary counterspells don't stop it" ], [ "Split second", "Nobody can respond with spells or abilities" ], [ "Bloodrush", "Discard it to boost an attacking creature" ], [ "Delirium", "Works with four or more card types in your graveyard" ] ]
},
{ "t": "p", "x": "**Tell the table:** it's a poison deck with no combos, at the fast end of Bracket 3. If the group finds it too quick, take out Worldly Tutor and Vorinclex first."
}
]
}
]
},
"pantlaza": {
"plan": "get to five mana fast, then have a dinosaur enter every turn. The first one you choose each turn lets you dig for a free card costing up to its toughness.",
"s": [
{
"h": "How the free card works",
"b": [
{ "t": "ol", "l": [ "A dinosaur enters under your control. Pantlaza counts himself.", "You decide yes or no. **You get one yes each turn,** on anyone's turn.", "Look at the dinosaur's toughness, with any boosts. That's your number.", "Turn over cards from the top of your library until you hit a nonland card that costs that number or less.", "Cast it for free now, or put it in your hand. The other cards go to the bottom." ]
},
{ "t": "p", "x": "So a tough dinosaur is worth more than a strong one, and **an expensive dinosaur can bring another expensive card with it.**"
},
{ "t": "h", "x": "Cast it or keep it"
},
{ "t": "table", "head": [ "You turn over", "Do this" ], "rows": [ [ "A creature", "Cast it. It costs nothing" ], [ "A land-search spell or Signet", "Cast it" ], [ "Heroic Intervention, Teferi's Protection, Akroma's Will", "**Hand.** They're only good at the right moment" ], [ "Swords to Plowshares, Path to Exile", "Cast it if there's a real target now. Otherwise hand" ], [ "Return of the Wildspeaker", "Cast it if your biggest creature would draw you three or more" ], [ "Wakening Sun's Avatar", "**Hand.** It only clears the board when cast from there" ], [ "Blasphemous Act", "Hand, unless clearing the board helps you right now" ] ]
}
]
},
{
"h": "What the cards are for",
"b": [
{ "t": "table", "head": [ "Job", "Cards" ], "rows": [ [ "Mana by turn two (9)", "Sol Ring, Arcane Signet, Gruul Signet, Selesnya Signet, Nature's Lore, Three Visits, Farseek, Rampant Growth, Otepec Huntmaster" ], [ "Mana on turn three or four", "Cultivate, Kodama's Reach, Topiary Stomper, Hulking Raptor, Wayward Swordtooth" ], [ "Draw cards", "Return of the Wildspeaker, Earthshaker Dreadmaw, Curious Altisaur, Garruk's Uprising, The Great Henge, Vaultborn Tyrant, Ripjaw Raptor, Runic Armasaur" ], [ "Make the others bigger", "Devil Dinosaur, Regal Imperiosaur" ], [ "Attack the turn they arrive", "Regisaur Alpha, Palani's Hatcher, Rhythm of the Wild, Otepec Huntmaster" ], [ "Remove a problem", "Swords to Plowshares, Path to Exile, Thrashing Brontodon, Tranquil Frillback, Bronzebeak Foragers, Scion of Calamity, Kogla and Yidaro" ], [ "Clear the board", "Blasphemous Act, Wakening Sun's Avatar, Chandra's Ignition, Apex Altisaur" ], [ "Protect everything", "Heroic Intervention, Teferi's Protection, Akroma's Will" ], [ "Even more free cards", "Curator of Sun's Creation, Trumpeting Carnosaur, both Etalis, Gishath, Lurking Predators, Descendants' Path" ], [ "End the game", "Akroma's Will, Ghalta (all three), Zacama, Quartzwood Crasher, Kessig Wolf Run" ] ]
}
]
},
{
"h": "Opening hands",
"b": [
{ "t": "p", "x": "**Keep** three or four lands, green among them, plus a mana spell or a three-mana dinosaur. By turn two you'll have drawn one of the nine cheap mana cards in about six games out of ten."
},
{ "t": "table", "head": [ "Hand", "Keep?", "Why" ], "rows": [ [ "3 lands (green and white), Nature's Lore, Devil Dinosaur, Ripjaw Raptor, Garruk's Uprising", "**Yes**", "Mana on turn two, a big dinosaur on turn three" ], [ "4 lands, Pugnacious Hammerskull, Path to Exile, Trumpeting Carnosaur", "**Yes**", "No early mana, but something to do each turn" ], [ "2 lands, Sol Ring, Farseek, three dinosaurs", "**Yes, if one land is green**", "Sol Ring covers for the missing land" ], [ "3 lands, Zacama, Gishath, Polyraptor, Ghalta", "**No**", "Every one of them costs eight or more" ], [ "5 lands, two dinosaurs costing six", "**No**", "Too slow, and you'll run dry" ] ]
},
{ "t": "p", "x": "**Check your colors.** The deck needs green first, then red and white by turn four or five. With Cavern of Souls, Unclaimed Territory and Secluded Courtyard, always name Dinosaur."
}
]
},
{
"h": "Turn by turn",
"b": [
{ "t": "ol", "l": [ "**A land that enters tapped,** if you have one. It costs you nothing now and a whole turn later.", "**Nature's Lore, Three Visits, Farseek, a Signet or Otepec Huntmaster.** Nature's Lore and Three Visits can find Stomping Ground, Temple Garden, Cinder Glade, Canopy Vista or Jetmir's Garden, not only a plain Forest. Pick the colors you're missing.", "**A three-mana dinosaur,** or more mana if four mana isn't guaranteed.", "**Pantlaza if you have five mana,** which is about two games in three if nobody interferes. He triggers himself, for four.", "**From here, one good dinosaur a turn,** toughest first." ]
},
{ "t": "p", "x": "**A sample start:**"
},
{ "t": "table", "head": [ "Turn", "You play", "Free card" ], "rows": [ [ "1", "A tapped land", "—" ], [ "2", "Nature's Lore. You now have three lands", "—" ], [ "3", "Devil Dinosaur, four mana", "—" ], [ "4", "Pantlaza, five mana. Devil Dinosaur makes him a 5/5", "Something costing up to 5" ], [ "5", "Pugnacious Hammerskull. Devil Dinosaur makes it a 7/7", "Something costing up to 7, with three mana still to spend" ] ]
},
{ "t": "p", "x": "**Best dinosaurs to follow Pantlaza,** by what you can afford:"
},
{ "t": "table", "head": [ "Mana", "Play", "Digs for" ], "rows": [ [ "3", "Pugnacious Hammerskull", "6" ], [ "3", "Wayward Swordtooth or Runic Armasaur", "5" ], [ "4", "Devil Dinosaur, Ripjaw Raptor or Curious Altisaur", "5" ], [ "5", "Quartzwood Crasher", "6" ], [ "5", "Scion of Calamity, Wrathful Raptors or Bonehoard Dracosaur", "5" ], [ "6", "Kogla and Yidaro", "7" ], [ "6", "Trumpeting Carnosaur, Earthshaker Dreadmaw or Etali, Primal Storm", "6. The Carnosaur also digs for 5 by itself" ], [ "8", "Ghalta, Stampede Tyrant", "12" ] ]
}
]
},
{
"h": "Key plays",
"b": [
{ "t": "ul", "l": [ "**It works once each turn, on anyone's turn, and you can say no.** If two dinosaurs are coming, skip the small one and use the tough one. Palani's Hatcher brings two Eggs with a toughness of one: say no to those.", "**Pugnacious Hammerskull is best after Pantlaza:** three mana, six toughness.", "**Toughness boosts count.** Play Devil Dinosaur or Regal Imperiosaur first, and let The Great Henge's counter land before Pantlaza's ability finishes.", "**You can take the free card into hand instead of casting it.** Do that with Wakening Sun's Avatar, which only clears the board when cast from hand.", "**Curator of Sun's Creation** gives you a second free card for the same number, once each turn.", "**Sunfrill Imitator** can become a copy of your best dinosaur each time it attacks.", "**Kinjalli's Sunwing** makes opponents' creatures enter tapped, so new ones can't block you that turn.", "**The big discounts:** Ghalta, Primal Hunger costs two at ten total power. The Great Henge costs two when your biggest creature has seven power. Ghalta the Unstoppable costs one at eight.", "**Ghalta, Stampede Tyrant** puts every creature in your hand into play, so hold extra ones for it. You still get only one free card that turn, so pick the toughest.", "**Zacama untaps all your lands if you cast it,** and casting it for free counts.", "**Lurking Predators** can trigger Pantlaza on opponents' turns. Each opponent's turn is a new turn, so that can be a free card in every one of them.", "**Sensei's Divining Top** lets you arrange your next three cards before you dig.", "**Garruk's Uprising goes down before the big creatures,** because it draws a card for each one that enters." ]
},
{ "t": "p", "x": "**The board clears, and how to survive your own:**"
},
{ "t": "ul", "l": [ "**Blasphemous Act with Temple Altisaur out** clears everyone else's board. Your other dinosaurs take one each, but Temple Altisaur dies.", "**Blasphemous Act with Wrathful Raptors out** lets each of your dinosaurs deal 13 to something that isn't a dinosaur, players included. Don't have Temple Altisaur out for this one; it cuts the damage to one. Don't cast the protection half of Akroma's Will first either: your dinosaurs would take no damage at all.", "**Some of yours like being hurt.** Ripjaw Raptor draws a card, Ranging Raptors finds a land, Polyraptor makes a copy of itself, and Apex Altisaur fights again." ]
}
]
},
{
"h": "Cards that work together",
"b": [
{ "t": "p", "x": "There's no endless combo here either, on purpose. These are the strong ones."
},
{ "t": "table", "head": [ "Cards", "What you get", "When", "What stops it" ], "rows": [ [ "Wrathful Raptors and Blasphemous Act", "Each of your dinosaurs deals 13 to something that isn't a dinosaur. With three out, that's 13 to every opponent", "You have three or more dinosaurs and Temple Altisaur isn't in play", "A counterspell, or removing the Raptors in response. Your dinosaurs die too" ], [ "Heroic Intervention, then Blasphemous Act", "Their creatures die and yours live. Ripjaw Raptor draws, Ranging Raptors finds a land and Polyraptor copies itself", "You're facing more creatures than you can fight", "A counterspell on the Intervention. Let it happen before you cast the Act" ], [ "All three together", "The 13 damage from each dinosaur, and you keep them all", "You can pay for both spells in one turn", "A counterspell" ], [ "Chandra's Ignition on your biggest dinosaur", "That much damage to every other creature and every opponent. From Ghalta, Primal Hunger it's 12", "Temple Altisaur is out, so your others only take one each. The Altisaur itself dies", "Removing the big one in response" ], [ "Ghalta, Stampede Tyrant and a full hand", "Every creature in your hand enters at once", "You're holding two or more big ones", "A counterspell, or a board wipe right after" ], [ "Return of the Wildspeaker and something huge", "A card for each point of power. Ghalta, Primal Hunger draws 12", "Your hand is nearly empty", "Removing the big one in response" ], [ "The Great Henge or Garruk's Uprising, then big creatures", "A card for each one that enters", "Before you cast the rest of your hand", "Artifact or enchantment removal" ], [ "Curator of Sun's Creation and Pantlaza", "Two free cards from one dinosaur, once each turn", "You have a tough dinosaur ready to follow", "Removing either one" ], [ "Devil Dinosaur or Regal Imperiosaur first", "Every later dinosaur digs one higher and hits harder", "Turn three or four", "Removal" ] ]
}
]
},
{
"h": "Which land to get",
"b": [
{ "t": "p", "x": "Pantlaza never searches for a creature, only for lands. **Take the color you're missing. If you have all three, take one that enters untapped.** The choice rarely matters much, so decide quickly."
},
{ "t": "table", "head": [ "Card", "What it can find" ], "rows": [ [ "Nature's Lore, Three Visits", "Anything with the type Forest: Forest, Stomping Ground, Temple Garden, Cinder Glade, Canopy Vista, Jetmir's Garden" ], [ "Farseek", "Plains, Mountain, Sacred Foundry, Stomping Ground, Temple Garden, Cinder Glade, Canopy Vista, Jetmir's Garden. Not a plain Forest" ], [ "Windswept Heath", "Anything with the type Forest or Plains" ], [ "Cultivate, Kodama's Reach, Rampant Growth, Topiary Stomper, Ranging Raptors", "Only Forest, Plains and Mountain" ] ]
},
{ "t": "table", "head": [ "Situation", "Take", "Why" ], "rows": [ [ "You're missing red and white", "Jetmir's Garden or Sacred Foundry", "One land, both colors" ], [ "You're missing white", "Temple Garden or Canopy Vista", "White, and green as well" ], [ "You're missing red", "Stomping Ground or Cinder Glade", "Red, and green as well" ], [ "You have all three and another card to cast this turn", "A plain Forest", "It's ready right away and costs no life" ], [ "Cultivate or Kodama's Reach", "One Mountain and one Plains", "They cover everything from then on" ] ]
},
{ "t": "p", "x": "**Pay the 2 life** for Stomping Ground, Temple Garden or Sacred Foundry only if you'll use the mana this turn."
}
]
},
{
"h": "Who to attack",
"b": [
{ "t": "ul", "l": [ "**You're usually the biggest thing on the table from turn five on,** so expect to be the target. Keep one or two dinosaurs home if you're below about 20 life.", "**Attack the player who can clear the board or stop your spells,** usually white, black or blue. Another creature deck is a fairer fight and can wait.", "**Gishath and Curious Altisaur want an open player.** Send them where nobody can block well." ]
}
]
},
{
"h": "Finishing",
"b": [
{ "t": "p", "x": "Attack with trample from Garruk's Uprising, or cast Akroma's Will for flying and double strike. With Pantlaza out you get both halves of Akroma's Will, so your creatures also can't be destroyed that turn, and creatures that have a color can't block them. **Cast it after attackers are named and before blocks.** It's an instant, so nobody sees it coming."
},
{ "t": "p", "x": "**A quick way to check for a win:** add up the power of your attackers and double it. If that beats the life of the player you're attacking, go."
}
]
},
{
"h": "Watch out for",
"b": [
{ "t": "ul", "l": [ "**Running out of cards.** Use Return of the Wildspeaker, Earthshaker Dreadmaw or Curious Altisaur before the hand is empty.", "**Board wipes.** Hold Heroic Intervention or Teferi's Protection once you are ahead.", "**Playing everything.** Two or three big dinosaurs win a game. The fourth and fifth are better in your hand.", "**Casting Pantlaza into nothing.** If you'll have no dinosaur to follow him next turn, a card that draws may be the better play.", "**Topiary Stomper and Wayward Swordtooth** can't attack until you have seven lands or ten permanents.", "**Hammerskull alone:** if it attacks while it's your only dinosaur, it gets stuck tapped for a turn." ]
}
]
},
{
"h": "Questions that come up",
"b": [
{ "t": "ul", "l": [ "**Pantlaza was removed after my dinosaur entered. Do I still get the card?** Yes, once the ability is on its way.", "**The dinosaur was removed first. What's my number?** The toughness it had when it left.", "**Can people see what I turn over?** Yes, all of it.", "**What if I turn over something I can't cast?** It goes to your hand.", "**Do tokens count?** Yes, if the token is a Dinosaur." ]
}
]
},
{
"h": "Words in this deck",
"b": [
{ "t": "table", "head": [ "Word", "Meaning" ], "rows": [ [ "Discover", "The free-card process above" ], [ "Enrage", "Happens each time that creature is dealt damage" ], [ "Myriad", "When it attacks, you get a copy attacking each other opponent. The copies leave after combat" ], [ "Riot", "As the creature enters, choose haste or a +1/+1 counter" ], [ "Stun counter", "The next time the card would untap, remove the counter instead" ], [ "Ascend, city's blessing", "Once you have ten permanents, you have the blessing for the rest of the game" ], [ "Phase out", "The card is treated as gone until your next turn, then comes back just as it was" ], [ "Hideaway", "The land hides a card you can play free later" ] ]
},
{ "t": "p", "x": "**Tell the table:** Apex Altisaur, Wrathful Raptors and Heroic Intervention can clear every opposing creature. That's three cards, so it's allowed, but say so. (Akroma's Will is listed for this too, but it also gives protection from colors. That stops the damage the fights need, so it only works against colorless creatures.) **Don't add Marauding Raptor or Forerunner of the Empire** (endless loop with Polyraptor), or Savage Order (it can fetch Apex Altisaur, which makes that a two-card combo)."
}
]
}
]
},
"kefnet": {
"plan": "put together one engine and one extra-turn spell, then never give the turn back. An engine here means a card that lets you use the same spell again every turn.",
"s": [
{
"h": "How Kefnet works",
"b": [
{ "t": "ol", "l": [ "You draw your **first card of any turn,** yours or someone else's.", "**Look at it before it touches your hand.** Once it's mixed in, it's too late.", "If it's an instant or sorcery, you may show it. You get a copy, and may cast the copy right then for two less.", "**The real card stays in your hand.** That's the whole trick." ]
},
{ "t": "p", "x": "You never have to show it. If you draw three cards at once, only the first one counts. Cards you get without the word \"draw,\" as with Scroll Rack, don't count."
}
]
},
{
"h": "What the extra turns cost",
"b": [
{ "t": "table", "head": [ "Spell", "From your hand", "As a Kefnet copy" ], "rows": [ [ "Time Warp, Temporal Manipulation, Capture of Jingzhou", "5", "**3**" ], [ "Part the Waterveil, Walk the Aeons, Karn's Temporal Sundering", "6", "4" ], [ "Temporal Mastery, Alrund's Epiphany, Nexus of Fate", "7", "5" ], [ "Expropriate", "9", "7" ] ]
},
{ "t": "ul", "l": [ "**Sapphire Medallion and Baral each take off one more,** down to the two blue mana that can't be reduced.", "**Several of these exile themselves when cast from your hand.** With Kefnet only the copy is exiled, so you keep the card.", "**Karn's Temporal Sundering** needs a legendary creature or planeswalker. Kefnet and Jace both count.", "**Temporal Mastery** costs only two if it's your first card that turn and you cast the real card. That uses it up, so with an engine out the copy is better." ]
}
]
},
{
"h": "The engines",
"b": [
{ "t": "table", "head": [ "Engine", "What it costs", "Needs Kefnet?" ], "rows": [ [ "Panoptic Mirror", "5 to cast, then the spell's cost once. Free after that", "No" ], [ "Scroll Rack", "4 a turn with Time Warp, Temporal Manipulation or Capture of Jingzhou", "Yes" ], [ "Jace, the Mind Sculptor", "3 a turn with the same spells", "Yes" ], [ "Isochron Scepter holding Narset's Reversal", "The spell's full cost plus 2, every turn", "No" ], [ "Isochron Scepter holding Brainstorm", "5 a turn with the same spells", "Yes" ] ]
},
{ "t": "p", "x": "**The Scroll Rack loop, step by step.** You need Kefnet, Scroll Rack, Time Warp in hand and four mana."
},
{ "t": "ol", "l": [ "At the end of the turn before yours, pay one and tap Scroll Rack. Swap Time Warp for the top card of your library.", "On your turn you draw Time Warp. Show it, pay three, and cast the copy. You'll take another turn after this one.", "Time Warp is still in your hand. Pay one and tap Scroll Rack to put it back on top. You also get a new card each time.", "Attack with Kefnet, do anything else you can afford, and end the turn.", "On the extra turn, go back to step 2." ]
},
{ "t": "p", "x": "**The Jace loop.** Use his 0 ability: draw three, then put two back, with Time Warp on top. Next turn you draw it and copy it for three, then use his 0 ability again. His loyalty doesn't change, so it can go on forever."
},
{ "t": "p", "x": "**The Panoptic Mirror loop.** Store an extra-turn spell in it by paying that spell's cost. Every upkeep you cast a free copy, so every turn brings another. It needs nothing else."
},
{ "t": "ul", "l": [ "**Mirror trick:** wait until your upkeep. With Mirror's ability already waiting to happen, pay the spell's cost to store it, and you get the copy right away. Opponents don't get a turn in between to remove Mirror.", "**The stored card is lost if Mirror is destroyed.** Don't store your only extra-turn spell without a counterspell ready." ]
},
{ "t": "p", "x": "**The Scepter with Narset's Reversal.** Cast Time Warp. While it's waiting, pay two and use the Scepter. The copy gives you the turn, and the real Time Warp comes back to your hand."
}
]
},
{
"h": "Choosing a combo",
"b": [
{ "t": "p", "x": "**Every combo is an engine plus an extra-turn spell.** Count what you have of each, then go for the one that's closest. Scroll Rack is usually the quickest, because four cards find it: Tribute Mage, Muddle the Mixture, Fabricate and Whir of Invention."
},
{ "t": "table", "head": [ "Combo", "You need", "Mana each turn", "Go for it when", "What stops it" ], "rows": [ [ "Scroll Rack", "Kefnet, Scroll Rack and an extra-turn spell", "4", "Kefnet is out, or you can cast him", "Removing Kefnet or the Rack" ], [ "Panoptic Mirror", "Mirror and an extra-turn spell", "None, after paying for the spell once", "Kefnet keeps dying, or you have lots of mana. It takes 5, then 5 more to store Time Warp", "Destroying the Mirror. The stored card goes with it" ], [ "Jace", "Kefnet, Jace and an extra-turn spell", "3", "Nobody can easily attack Jace", "Attacking him" ], [ "Isochron Scepter with Narset's Reversal", "Those two and an extra-turn spell in hand", "7", "You have seven mana and no Kefnet", "Destroying the Scepter" ], [ "Isochron Scepter with Brainstorm", "Those two, Kefnet and an extra-turn spell", "5", "The Scepter is already out with Brainstorm under it", "Removing Kefnet or the Scepter" ], [ "Dream Halls and Enter the Infinite", "Those two and one more blue card", "None after Dream Halls. It wins that turn", "You can start and finish in one turn", "One counterspell. Opponents can use Dream Halls too" ] ]
},
{ "t": "p", "x": "**Time Warp, Temporal Manipulation and Capture of Jingzhou are the same card for this deck.** They're the cheapest to copy. And if you ever cast one from your hand, it goes to your graveyard, where you can get it back, and isn't exiled. Take one of those three first."
},
{ "t": "p", "x": "**If an engine is destroyed,** Academy Ruins brings it back. If Kefnet is removed, put him third from the top of your library."
}
]
},
{
"h": "What to search for",
"b": [
{ "t": "p", "x": "**Ask which half is missing, the engine or the extra turn, and get that.** If you have both, get mana or a way to protect them."
},
{ "t": "h", "x": "Tribute Mage"
},
{ "t": "table", "head": [ "Situation", "Take", "Why" ], "rows": [ [ "Almost always", "Scroll Rack", "Nothing else it finds comes close" ], [ "You already have the Rack", "Lightning Greaves, or a mana rock such as Arcane Signet", "Greaves protects Kefnet. The rock gets you to the mana each loop costs" ] ]
},
{ "t": "h", "x": "Muddle the Mixture"
},
{ "t": "p", "x": "Three mana from your hand, on your own turn. It finds any card that costs two."
},
{ "t": "table", "head": [ "Situation", "Take", "Why" ], "rows": [ [ "No engine yet", "Scroll Rack", "The quickest engine" ], [ "You have Isochron Scepter in hand", "Narset's Reversal", "It goes under the Scepter: the loop that doesn't need Kefnet" ], [ "You have an engine", "Keep it as a counterspell", "It stops an instant or sorcery for two" ] ]
},
{ "t": "h", "x": "Fabricate"
},
{ "t": "table", "head": [ "Situation", "Take", "Why" ], "rows": [ [ "Kefnet is out, or you can cast him soon", "Scroll Rack", "It costs three less than the Mirror and works next turn" ], [ "Kefnet keeps dying, or you have eight or more mana", "Panoptic Mirror", "It needs nobody else, and it's free once it's running" ], [ "You have an engine and an extra-turn spell", "Lightning Greaves or Sol Ring", "Protect Kefnet, or reach the mana you need" ] ]
},
{ "t": "h", "x": "Whir of Invention"
},
{ "t": "p", "x": "The artifact goes straight into play, and your other artifacts help pay. It's an instant, so you can do it at the end of the turn before yours."
},
{ "t": "table", "head": [ "Situation", "Take", "Why" ], "rows": [ [ "Five mana, counting your artifacts", "Scroll Rack, with X as 2", "It's ready on your turn" ], [ "Eight mana, counting your artifacts", "Panoptic Mirror, with X as 5", "It can store a spell on your own turn" ] ]
},
{ "t": "h", "x": "Mystical Tutor and Personal Tutor"
},
{ "t": "p", "x": "The card goes on top of your library, which is where Kefnet wants it. Personal Tutor only finds sorceries."
},
{ "t": "table", "head": [ "Situation", "Take", "Why" ], "rows": [ [ "You have an engine and no extra turn", "Time Warp, Temporal Manipulation or Capture of Jingzhou", "You draw it, Kefnet copies it, and the loop starts" ], [ "You have an extra turn and no engine", "Fabricate. With Mystical Tutor, Whir of Invention works too", "Kefnet can copy Fabricate for one mana, and you keep the card" ], [ "You have neither", "Time Warp or one of its twins", "Kefnet gets an extra turn out of it even with no engine" ], [ "You have nine mana", "Expropriate", "An extra turn and the best thing each opponent has" ] ]
},
{ "t": "h", "x": "Solve the Equation"
},
{ "t": "table", "head": [ "Situation", "Take", "Why" ], "rows": [ [ "You have an engine and no extra turn", "Time Warp, Temporal Manipulation or Capture of Jingzhou", "The missing half" ], [ "You have an extra turn and no engine", "Fabricate, or Muddle the Mixture if you have less mana", "Both lead to Scroll Rack" ] ]
},
{ "t": "h", "x": "Merchant Scroll"
},
{ "t": "p", "x": "It only finds blue instants, so it can't get Time Warp."
},
{ "t": "table", "head": [ "Situation", "Take", "Why" ], "rows": [ [ "You have an engine and no extra turn", "Nexus of Fate", "The only extra turn it can find. With Mystical Tutor instead, you get Time Warp a turn later" ], [ "You have an extra turn and no engine", "Muddle the Mixture or Whir of Invention", "Both find Scroll Rack" ], [ "You have Isochron Scepter in hand", "Narset's Reversal", "It finishes the loop that doesn't need Kefnet" ] ]
},
{ "t": "h", "x": "Flooded Strand and Polluted Delta"
},
{ "t": "table", "head": [ "Situation", "Take", "Why" ], "rows": [ [ "Three other Islands out and a used extra-turn spell in your graveyard", "Mystic Sanctuary", "It puts the spell back on top, where Kefnet copies it" ], [ "Any other time", "Island", "Mystic Sanctuary would enter tapped and do nothing" ] ]
}
]
},
{
"h": "What the cards are for",
"b": [
{ "t": "table", "head": [ "Job", "Cards" ], "rows": [ [ "Mana", "Sol Ring, Ancient Tomb, Arcane Signet, Mind Stone, Fellwar Stone, Prismatic Lens, Thought Vessel, Sky Diamond, Sapphire Medallion, Sceptre of Eternal Glory, Thran Dynamo, High Tide" ], [ "Find the right card cheaply", "Ponder, Preordain, Opt, Consider, Brainstorm, Brainsurge, Frantic Search, Sensei's Divining Top" ], [ "Keep your hand full", "Rhystic Study and Mystic Remora off their spells, Archmage Emeritus off yours" ], [ "Stop a spell", "See the table below" ], [ "Deal with a creature", "Pongify, Rapid Hybridization, Cyclonic Rift, Otawara, Cryptic Command" ], [ "Not get attacked", "Propaganda" ], [ "Protect Kefnet", "Lightning Greaves" ], [ "Win once it's going", "Kefnet himself, Shark Typhoon, Hullbreaker Horror, Expropriate" ] ]
},
{ "t": "p", "x": "**Your counterspells:**"
},
{ "t": "table", "head": [ "Card", "Stops", "Cost" ], "rows": [ [ "Fierce Guardianship", "Any noncreature spell", "Free with Kefnet out" ], [ "Force of Negation", "Any noncreature spell", "Free on someone else's turn, if you exile a blue card from your hand" ], [ "Swan Song", "Enchantment, instant or sorcery", "1. They get a 2/2 flier" ], [ "An Offer You Can't Refuse", "Any noncreature spell", "1. They get two Treasures" ], [ "Flusterstorm", "Instant or sorcery, unless they pay", "1. Best when several spells were cast that turn" ], [ "Counterspell, Mana Drain", "Anything", "2" ], [ "Muddle the Mixture", "Instant or sorcery", "2" ], [ "Cryptic Command", "Anything, plus a second effect", "4" ] ]
},
{ "t": "p", "x": "**Save them for three things:** a spell that removes your engine or Kefnet, a spell that wins someone else the game, and a counterspell aimed at your key turn. Let the rest go."
}
]
},
{
"h": "Opening hands",
"b": [
{ "t": "p", "x": "**Keep** two to four lands, plus a mana rock and either a cheap draw spell or something that finds a missing piece. About one hand in five has too few lands."
},
{ "t": "table", "head": [ "Hand", "Keep?", "Why" ], "rows": [ [ "3 lands, Arcane Signet, Ponder, Time Warp, Swan Song", "**Yes**", "Mana, a way to dig, half the combo and protection" ], [ "2 lands, Sol Ring, Preordain, Tribute Mage, Rhystic Study, Counterspell", "**Yes**", "The Mage finds Scroll Rack" ], [ "3 lands, Expropriate, Enter the Infinite, Shark Typhoon, Nexus of Fate", "**No**", "Nothing castable for many turns" ], [ "4 lands, three counterspells", "**No, at a strong table**", "You'd stop a few things and still lose" ] ]
}
]
},
{
"h": "Turn by turn",
"b": [
{ "t": "ol", "l": [ "**Ponder, Preordain, Opt or Sensei's Divining Top.** Mystic Remora is also strong here. It costs one more each turn to keep, so plan to let it go after two or three turns.", "**A mana rock.**", "**Rhystic Study,** or whatever finds the piece you're missing. Ask \"do you pay the one?\" every single time, politely.", "**Kefnet, or Jace.**", "**The engine, once you can also protect it.** Ideally that's the engine's cost plus a counterspell." ]
},
{ "t": "p", "x": "**Before you start the loop, check:**"
},
{ "t": "ul", "l": [ "Is Kefnet out, or is Mirror the engine?", "Is the extra-turn spell in my hand, or on top of my library?", "Do I have the mana this turn **and** next turn?", "Do I have a counterspell, or has everyone run out of answers?" ]
},
{ "t": "p", "x": "Three yeses and a \"probably\" is good enough if someone else is about to win. Otherwise wait a turn."
}
]
},
{
"h": "Backup plan",
"b": [
{ "t": "p", "x": "Dream Halls and Enter the Infinite."
},
{ "t": "ol", "l": [ "With Dream Halls out, discard a blue card to cast Enter the Infinite. You draw everything but one card.", "Discard another to cast Laboratory Maniac.", "Discard another to cast Brainstorm. You run out of cards to draw and win." ]
},
{ "t": "p", "x": "Opponents can use Dream Halls too, so only cast it when you can win that turn."
}
]
},
{
"h": "Key plays",
"b": [
{ "t": "ul", "l": [ "**Kefnet works on every turn, not only yours.** Drawing on an opponent's turn with Top, Brainstorm or Rhystic Study can copy a spell then, even a sorcery.", "**Set up the top card first.** Ponder, Preordain, Brainstorm and Top decide what Kefnet shows next.", "**If Kefnet dies, think before using the command zone.** Putting him third from the top of your library avoids paying two more to recast him.", "**Academy Ruins** brings back a destroyed Scroll Rack, Mirror or Scepter.", "**Narset's Reversal doesn't stop a board clear.** You get a copy, and the copy clears the board too. Against a spell aimed at one creature it's great: aim the copy at one of theirs.", "**Cryptic Command can pick up your own Mystic Sanctuary.** Play it again to put a used extra-turn spell back on top.", "**With Hullbreaker Horror out, any instant answers a spell:** cast it and send theirs back to its owner's hand.", "**Don't start the loop unprotected** if you can wait a turn. Losing the first engine is what costs this deck games.", "**Cyclonic Rift for seven** at the end of the turn before yours clears the way for a big turn.", "**Lightning Greaves gives shroud,** so nobody can target Kefnet, you included. Putting it on costs nothing, but only on your own turn." ]
}
]
},
{
"h": "Finishing",
"b": [
{ "t": "p", "x": "Attack with Kefnet every turn. He hits for four in the air, and six hits is 21 commander damage. With Shark Typhoon out, each Time Warp copy also makes a 5/5 flier. **Once the loop is running, show the table and offer to end it there.** Watching one person take turn after turn is no fun for anyone."
}
]
},
{
"h": "Watch out for",
"b": [
{ "t": "ul", "l": [ "**Removal for artifacts.** Every engine except Jace is an artifact.", "**Being attacked while you set up.** You have few creatures. Propaganda helps, and so does not looking scary.", "**Mixing the drawn card into your hand** before you've looked at it. Put it face down on the table first.", "**Tapping out on your own turn** when someone else could win on theirs.", "**Players leaving.** An extra-turn loop isn't a win until they agree or you finish it, so know how you'll finish." ]
}
]
},
{
"h": "Questions that come up",
"b": [
{ "t": "ul", "l": [ "**They countered the copy. Did I lose Time Warp?** No, the card is still in your hand.", "**Can I copy a counterspell with Kefnet?** Yes, but only if there's a spell to stop at that very moment.", "**Is Panoptic Mirror banned?** Not since April 22, 2025.", "**If Kefnet dies, can I do both?** No. Either he goes back to the command zone, or third from the top of your library." ]
}
]
},
{
"h": "Words in this deck",
"b": [
{ "t": "table", "head": [ "Word", "Meaning" ], "rows": [ [ "Miracle", "A cheap cost you can use only if it's the first card you drew that turn" ], [ "Foretell", "Pay two to set the card aside, then cast it on a later turn for the foretell cost" ], [ "Buyback", "Pay the extra cost and the spell returns to your hand" ], [ "Overload", "Pay the bigger cost and it hits everything it could, without targeting" ], [ "Imprint", "The artifact holds a card you exiled with it" ], [ "Transmute", "Discard it to search for a card with the same mana value" ], [ "Improvise", "Tap your artifacts to help pay" ], [ "Storm", "You get a copy for each spell cast before it that turn" ], [ "Magecraft", "Happens when you cast or copy an instant or sorcery" ], [ "Cumulative upkeep", "Costs one more each turn to keep" ] ]
},
{ "t": "p", "x": "**Tell the table:** Bracket 4, with endless-turn combos and six Game Changers. Never bring it to the Bracket 3 group."
}
]
}
]
}
};
