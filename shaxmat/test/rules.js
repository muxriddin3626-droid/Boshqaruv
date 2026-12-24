// Shashka va besh qator qoidalari.
import assert from 'node:assert/strict';
import { GAMES, shashkaMoves, shashkaPlay, shashkaStart } from '../src/games.js';

const perft = (b, c, d) => d ? shashkaMoves(b, c).reduce((n, m) => n + perft(shashkaPlay(b, m), c === 'w' ? 'b' : 'w', d - 1), 0) : 1;
console.log('perft', [1, 2, 3, 4, 5, 6].map(d => perft(shashkaStart(), 'w', d)).join(' '));
const set = s => new Map(s.split(' ').map(x => [x.slice(2), { color: x[0], king: x[1] === 'k' }]));
const mv = (s, c = 'w') => shashkaMoves(set(s), c).map(m => m.str + (m.king ? 'K' : '')).sort().join(' ');
assert.equal(mv('wmc3 bmd4 bmf6'), 'c3:e5:g7');
assert.equal(mv('wme5 bmd4'), 'e5:c3');                    // orqaga olish
assert.equal(mv('wma1 bmb2 bmc3'), '');                    // ketma-ket ikki toshdan sakrab bo'lmaydi
assert.equal(mv('wmc5 bmd6 bmf6'), 'c5:e7:g5');
assert.equal(mv('wmf6 bme7 bmc7'), 'f6:d8:a5K f6:d8:b6K'); // yo'lda damka bo'lib davom etadi
assert.equal(mv('wka1 bmc3'), 'a1:d4K a1:e5K a1:f6K a1:g7K a1:h8K');
assert.equal(mv('wka1 bmc3 bmf4'), 'a1:e5:g3K a1:e5:h2K'); // davomi bor katak majburiy
assert.equal(GAMES.shashka.make(['c3-d4', 'b6-c5', 'd4:b6']).turn, 'b');
assert.throws(() => GAMES.shashka.make(['c3-d4', 'b6-c5', 'e3-f4']));
const g = GAMES.xo;
assert.equal(g.make(['a1', 'b1', 'b2', 'c1', 'c3', 'd1', 'd4', 'e1']).over, null);
assert.equal(g.make(['a1', 'b1', 'b2', 'c1', 'c3', 'd1', 'd4', 'e1', 'e5']).over.win, 'w');
assert.equal(g.make(['a15', 'a1', 'b14', 'b1', 'c13', 'c1', 'e11', 'd1', 'd12']).line.length, 5);
for (const bad of [['a1', 'a1'], ['p1'], ['a16']]) assert.throws(() => g.make(bad));
