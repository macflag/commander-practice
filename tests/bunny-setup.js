// The Ms. Bumbleflower deck on top of the usual helpers.
const S = require('./setup.js'); require('../bunny.js'); try { require('../bunny-play.js'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; } module.exports = S;
