// chessground paketidagi cburnett donalarini public/pieces.css ga chiqaradi.
import { readFileSync, writeFileSync } from 'node:fs';
const css = readFileSync('node_modules/chessground/assets/chessground.cburnett.css', 'utf8');
const L = { pawn: 'p', knight: 'n', bishop: 'b', rook: 'r', queen: 'q', king: 'k' };
let out = '/* Chess pieces by Colin M.L. Burnett (Cburnett), used under the BSD license. */\n', n = 0;
for (const m of css.matchAll(/piece\.(\w+)\.(white|black)\s*\{\s*background-image:\s*(url\([^)]+\))/g)) {
  out += `.${m[2][0]}${L[m[1]]}{background-image:${m[3]}}\n`; n++;
}
if (n !== 12) throw new Error('12 ta dona kutilgan edi, topildi: ' + n);
writeFileSync('public/pieces.css', out);
