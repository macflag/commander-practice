// What the coach has learned about the Ms. Bumbleflower deck. Load it after odds.js and hands.js.
'use strict';
(function (M) {
  // What counts toward winning, learned from about 40,000 finished games: full strength, easy, and one gentle opponent (see odds.js).
  M.ODDS = Object.assign(M.ODDS || {}, {
    bumble: [-2.088,1.236,0.135,1.583,0.65,-0.658,-0.048,2.107,0.418,0.592,0,0.175,-0.112,-0.344,-0.153,-1.2,0,0,-0.207,-2.262,-0.279,0.454,-0.679,0.313,-0.934,0,0,0.142,0],
    bumble1: [-0.738,0.867,0.639,1.68,0.223,-0.411,0.013,1.789,0.461,0.611,0,0.213,-0.364,-1.016,-0.537,-0.609,0,0,-0.257,-1.923,-0.339,0.692,-1.156,0.395,-1.181,0,0,0.404,0],
    bumble2: [-0.051,2.1,-0.166,1.977,-0.397,-0.212,0.104,3.288,0.339,1.152,0,0.97,-0.243,-0.051,0,0.192,0,0,-0.947,-3.549,-1.345,1.805,-0.337,-0.337,-3.329,0,0,0.501,0]
  });
  // What a new opening hand is worth after 0 to 3 of them, and how hands of seven spread, best to worst (see hands.js). The same three levels.
  M.HANDS = Object.assign(M.HANDS || {}, {
    bumble: [null, null, {"next":[7.916,8.094,8.305,8.596],"q":[6.73,7.44,7.57,7.66,7.73,7.78,7.84,7.89,7.94,7.99,8.04,8.09,8.15,8.23,8.32,8.42,8.53,8.66,8.83,8.97,9.43]}],
    bumble1: [null, null, {"next":[3.418,3.696,4.054,4.638],"q":[2.37,2.85,2.97,3.06,3.13,3.19,3.27,3.33,3.38,3.45,3.52,3.6,3.7,3.85,4,4.24,4.49,4.69,5.07,5.48,6.7]}],
    bumble2: [null, null, {"next":[0.735,0.952,1.298,2.003],"q":[0.1,0.26,0.35,0.42,0.47,0.52,0.57,0.63,0.7,0.79,0.89,1.04,1.14,1.35,1.58,1.91,2.33,2.88,3.47,3.99,5.99]}]
  });
})(typeof globalThis !== 'undefined' ? globalThis.MTG : self.MTG);
