// Why one of her cards can't be used right now (see cant.js).
'use strict';
(function (M) {
  var X = M.CANT, NOCR = 'you have no creature in play.', JUST = 'you\'ve already used this one this turn.';
  function low(n) { return function (s, p) { return p.st ? JUST : 'the number has to be ' + n + ' or more. It\'s ' + p.n + ' now.'; }; }
  Object.assign(X.AB, {
    'Oakhollow Village': [{ ok: 'no bunny of yours arrived this turn.' }], 'Three Tree City': [{ ok: 'you have no bunnies in play.', none: 'you have no bunnies in play.' }], 'Stocking the Pantry': [{ ok: 'there are no supplies in the Pantry yet.' }],
    'Caretaker\'s Talent': [{ ok: 'you already did this one.' }, { ok: function (s, p) { return p.n >= 3 ? 'you already did this one.' : 'do level 2 first.'; } }], 'Esika\'s Chariot': [{ ok: function (s, p) { return p.an ? 'it\'s already ready to go this turn.' : p.tp ? 'it\'s already sideways.' : 'you need creatures with 4 power together that aren\'t sideways.'; } }],
    'Elspeth, Sun\'s Champion': [{ ok: low(0) }, { ok: low(3) }, { ok: low(7) }], 'Ajani, Mentor of Heroes': [{ ok: function (s, p) { return p.st ? JUST : NOCR; } }, { ok: low(0) }, { ok: low(8) }],
    'Spellskite': [{ n: 'point their card at Spellskite (one blue)', ok: 'only when someone aims a card at one of your creatures.' }, { n: 'point their card at Spellskite (2 life)', ok: 'only when someone aims a card at one of your creatures.' }]
  });
  Object.assign(X.NONE, { 'Utopia Sprawl': 'you need a Forest in play to put it on.', 'For the Common Good': 'you need a token in play to copy.', 'Sheltered by Ghosts': NOCR, 'Generous Gift': 'nobody has anything it can aim at.' });
})(typeof globalThis !== 'undefined' ? globalThis.MTG : self.MTG);
