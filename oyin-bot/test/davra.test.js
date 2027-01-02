// Davra o'yinlari qoidalari: tasodifiy va kompyuter o'yinlari bilan.
const test = require('node:test');
const assert = require('node:assert');
const KINDS = require('../src/davra');

function play(rules, id, n, check = () => {}, pick = rules.policy) {
  const s = rules.start(id, n);
  const log = [];
  let step = rules.step(s);
  for (let k = 0; !s.over; k++) {
    assert.ok(k < 5000, 'oʻyin tugashi kerak');
    const wait = rules.waiting(s);
    const i = wait.length ? wait[Math.floor(Math.random() * wait.length)] : -1;
    const move = i < 0 ? 'davom' : pick(s, i);
    if (i >= 0) assert.ok(rules.ok ? rules.ok(s, i, move) : rules.legal(s, i).includes(move), `${rules.name}: ${move}`);
    rules.apply(s, i, move);
    log.push([i, move]);
    check(s, i, move);
    assert.ok(rules.step(s) >= step);
    step = rules.step(s);
  }
  const hows = rules.result(s);
  assert.equal(hows.length, n);
  assert.deepEqual([...rules.order(s)].sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i));
  for (let i = 0; i < n; i++) assert.ok(rules.say(s, i));
  return { s, log, hows };
}
const same = (rules, id, n, { s, log }) => {
  const again = rules.start(id, n);
  for (const [i, m] of log) rules.apply(again, i, m);
  assert.deepEqual(again, s, 'yurishlardan aynan oʻsha oʻyin tiklanadi');
};
const any = (rules) => (s, i) => {
  const ids = rules.legal(s, i);
  return ids[Math.floor(Math.random() * ids.length)];
};

test('rang-barang: 108 karta saqlanadi, qoʻl yashirin, oʻyin tiklanadi', () => {
  const rules = KINDS.rang;
  assert.equal(rules.ALL.length, 108);
  let plies = 0;
  for (let k = 0; k < 900; k++) {
    const n = 2 + (k % 3);
    const res = play(rules, `r${k}`, n, (s, i) => {
      assert.equal(s.hands.flat().length + s.deck.length + s.pile.length + 1, 108);
      const v = JSON.stringify([rules.view(s, 0), s.hands.map((_, j) => rules.seat(s, j, false, 0))]);
      assert.ok(!('hands' in JSON.parse(v)[0]) && JSON.parse(v)[1].every((x) => x.hand === null));
      assert.ok(i >= 0);
    }, k % 2 ? any(rules) : rules.policy);
    if (k % 2 === 0) plies += res.log.length;
    if (k < 60) same(rules, `r${k}`, n, res);
  }
  console.log('rang oʻrtacha yurish', Math.round(plies / 450));
});

test('rang-barang: maxsus kartalar', () => {
  const { start, apply, legal } = KINDS.rang;
  const make = (n, hands, top = 'r5') => Object.assign(start('x', n), { hands, top, color: top[0] });
  let s = make(3, [['rD', 'b1'], ['g1'], ['y1']]);
  apply(s, 0, 'rD');
  assert.deepEqual([s.hands[1].length, s.turn], [3, 2]);
  s = make(3, [['rR', 'b1'], ['g1'], ['y1']]);
  apply(s, 0, 'rR');
  assert.equal(s.turn, 2);
  s = make(2, [['rR', 'b1'], ['g1']]);
  apply(s, 0, 'rR');
  assert.equal(s.turn, 0, 'ikki kishida teskari - oʻtkazish');
  s = make(2, [['F', 'r1'], ['g1']]);
  assert.ok(!legal(s, 0).some((x) => x[0] === 'F'), '+4 faqat rang yoʻq boʻlganda');
  s = make(2, [['F', 'g1'], ['g1']]);
  apply(s, 0, 'Fb');
  assert.deepEqual([s.hands[1].length, s.color, s.turn], [5, 'b', 0]);
  s = make(2, [['F'], ['g1']]);
  apply(s, 0, 'Fb');
  assert.equal(s.over.winner, 0);
});

test('ludo: toshlar, urish, xavfsiz katak', () => {
  const rules = KINDS.ludo;
  const plies = [];
  const wins = [0, 0, 0, 0];
  for (let k = 0; k < 900; k++) {
    const n = 2 + (k % 3);
    const res = play(rules, `l${k}`, n, (s) => {
      s.tokens.forEach((list) => list.forEach((p) => assert.ok(p >= -1 && p <= 56)));
      s.tokens.forEach((a, i) => a.forEach((p) => s.tokens.forEach((b, j) => {
        if (j <= i) return;
        const c = rules.cell(s.colors[i], p);
        if (c !== null && !rules.SAFE.includes(c)) assert.ok(b.every((q) => rules.cell(s.colors[j], q) !== c), 'raqib toshlari bir katakda turmaydi');
      })));
    });
    plies.push(res.log.length);
    if (n === 4) wins[res.s.over.winner]++;
    if (k < 60) same(rules, `l${k}`, n, res);
  }
  for (let n = 2; n < 5; n++) console.log(`ludo ${n} kishi oʻrtacha`, Math.round(plies.filter((_, k) => 2 + (k % 3) === n).reduce((a, b) => a + b) / 300));
  assert.ok(Math.min(...wins) > 40, `birinchilik deyarli teng: ${wins}`);
});

test('bilimdon: savollar toʻgʻri tuzilgan, javob oldindan yuborilmaydi', () => {
  const bank = require('../src/davra/savollar');
  assert.ok(bank.length >= 150);
  for (const row of bank) assert.ok(row.length === 6 && row.every((x) => typeof x === 'string' && x) && new Set(row.slice(2)).size === 4, row.join('|'));
  const rules = KINDS.bilimdon;
  for (let k = 0; k < 300; k++) {
    const res = play(rules, `b${k}`, k % 2 ? 2 : 4, (s) => {
      if (s.phase !== 'ask') return;
      assert.equal(rules.view(s, 0).correct, null);
      for (let j = 0; j < s.n; j++) assert.equal(rules.seat(s, j, false, 0).answer, undefined, 'raqib javobi koʻrinmaydi');
    });
    assert.equal(new Set(res.s.qs).size, 10);
    if (k < 40) same(rules, `b${k}`, k % 2 ? 2 : 4, res);
  }
  const s = rules.start('ochko', 2);
  rules.apply(s, 0, `${s.correct}@0`);
  rules.apply(s, 1, `${s.correct}@15000`);
  assert.deepEqual(s.score, [200, 100]);
});

test('krokodil: soʻz faqat chizuvchiga koʻrinadi, yozuv farqi kechiriladi', () => {
  const rules = KINDS.krokodil;
  const { LIST, RASM, sketch } = require('../src/davra/sozlar');
  for (const word of Object.keys(RASM)) {
    assert.ok(LIST.some((x) => x.word === word), word);
    for (const [c, w, ...p] of sketch(word)) assert.ok(c >= 0 && c < 8 && w === 1 && p.length % 2 === 0 && p.every((v) => Number.isInteger(v) && v >= 0 && v <= 1000), word);
  }
  assert.equal(new Set(LIST.map((x) => rules.norm(x.word))).size, LIST.length);
  assert.ok(LIST.every((x) => rules.norm(x.word).length >= 2));
  for (const [a, b] of [['Хўроз', 'xoʻroz'], ["TO'P", 'toʻp'], ['ко‘зойнак', 'koʻzoynak'], ['шайба', 'shayba']]) assert.equal(rules.norm(a), rules.norm(b));
  for (let k = 0; k < 300; k++) {
    const n = [3, 4, 6][k % 3];
    const res = play(rules, `k${k}`, n, (s) => {
      if (s.phase === 'show' || s.over) return;
      for (let i = 0; i < n; i++) {
        const v = rules.view(s, i);
        if (i !== s.drawer) assert.equal(v.choices, null);
        if (i !== s.drawer && s.done[i] !== true) assert.equal(v.word, null);
      }
    });
    assert.ok(res.s.sets.every((set) => set.some((x) => RASM[x.word])), 'kompyuter chiza oladigan soʻz bor');
    if (k < 40) same(rules, `k${k}`, n, res);
  }
  const s = rules.start('ochko', 3);
  rules.apply(s, 0, '0');
  s.word = { cat: 'Hayvon', word: 'toshbaqa' };
  assert.equal(rules.ok(s, 0, 'gtoshbaqa'), false, 'chizuvchi javob bermaydi');
  assert.equal(rules.ok(s, 1, rules.clean(s, 'gTosh baqa!')), true);
  rules.apply(s, 1, 'gmushuk@100');
  assert.deepEqual([s.tries[1], s.near[1], s.score[1]], [1, false, 0]);
  rules.apply(s, 1, 'gtoshbqaa@0');
  assert.deepEqual([s.done[1], s.score], [true, [40, 150, 0]], 'bitta harf xatosi kechiriladi');
  rules.apply(s, 2, '-');
  assert.equal(s.phase, 'show');
});

test('haqiqat yoki jasorat: javob oldindan bilinmaydi', () => {
  const rules = KINDS.haqiqat;
  for (let k = 0; k < 400; k++) {
    const n = 2 + (k % 3);
    const res = play(rules, `q${k}`, n, (s) => {
      if (s.phase === 'show' || s.over) return;
      for (let i = 0; i < n; i++) {
        const v = rules.view(s, i);
        if (i !== s.actor) assert.deepEqual([v.secret, v.pool], [null, null]);
        assert.equal(rules.seat(s, i, false, 0).guess, null);
      }
    });
    if (k < 40) same(rules, `q${k}`, n, res);
  }
  const s = rules.start('x', 2);
  rules.apply(s, 0, 'j');
  assert.equal(s.pool.length, 12);
  for (const bad of ['1.1.2', '1.2', '1.2.12', '1.2.3.4', 'x', '0']) assert.equal(rules.ok(s, 0, bad), false, bad);
  assert.ok(rules.ok(s, 0, '1.2.11'));
});

test('mafiya: rollar yashirin, tomonlar muvozanatda', () => {
  const rules = KINDS.mafiya;
  const won = {};
  for (const n of [6, 8, 10]) {
    let bad = 0; // faqat kompyuterlar o'yini: tasodifiy yurishlar muvozanatni ko'rsatmaydi
    let count = 0;
    let days = 0;
    for (let k = 0; k < 500; k++) {
      const id = `m${n}${k}`;
      const res = play(rules, id, n, (s) => {
        const me = k % n;
        for (let j = 0; j < n; j++) {
          const x = rules.seat(s, j, false, me);
          if (j !== me && s.alive[j] && !(s.roles[me] === 'm' && s.roles[j] === 'm')) assert.equal(x.role, null);
          if (s.phase === 'night' && j !== me) assert.equal(x.vote, null);
          if (s.roles[me] !== 'k') assert.equal(x.checked, null);
        }
        if (s.day <= 1 && s.phase === 'day') assert.ok(s.alive.every(Boolean), 'birinchi kecha hech kim chiqmaydi');
      }, k % 5 ? rules.policy : any(rules));
      if (k % 5) {
        count++;
        bad += res.s.over.side === 'm';
      }
      days += res.s.day;
      if (k < 30) same(rules, id, n, res);
    }
    won[n] = Math.round((bad / count) * 100);
    console.log(`mafiya ${n} kishi: mafiya yutdi ${won[n]}%, kun ${days / 500}`);
    assert.ok(won[n] > 20 && won[n] < 85);
  }
});

test('billiard: bir xil sharlar, faul, 8 ta tushirgan yutadi', () => {
  const rules = KINDS.billiard;
  const { R, W, H } = rules.sim;
  const shots = [];
  let slow = 0;
  for (let k = 0; k < 12; k++) {
    const res = play(rules, `p${k}`, 2, (s) => {
      for (const b of s.balls) assert.ok(b.x > 0 && b.y > 0 && b.x < W && b.y < H, 'shar stolda');
      assert.equal(new Set(s.balls.map((b) => b.n)).size, s.balls.length);
      assert.equal(s.balls.filter((b) => b.n).length + s.score[0] + s.score[1], 15, 'shar yoʻqolmaydi');
      if (s.over && s.over.winner !== null && s.shots < 160) assert.ok(s.score[s.over.winner] >= 8);
      if (!s.over) assert.equal(s.balls.some((b) => b.n === 0), !s.hand, 'oq shar yo stolda, yo qoʻlda');
      slow = Math.max(slow, s.last.ms);
    }, (s, i) => {
      const at = Date.now();
      const move = rules.policy(s, i);
      assert.ok(Date.now() - at < 1500, 'kompyuter tez oʻylaydi');
      return move;
    });
    shots.push(res.log.length);
    if (k < 4) same(rules, `p${k}`, 2, res);
  }
  console.log('billiard zarbalar', shots.join(' '), 'eng uzun', slow);

  const s = rules.start('f', 2);
  for (const bad of ['1,1,1,0,50', '250,250,0,0,50', '250,250,1,0,101', '600,250,1,0,50', 'x', '250,250,1.5,0,50', '250,250,1,0']) assert.equal(rules.ok(s, 0, bad), false, bad);
  const set = (score, cue, ball) => Object.assign(rules.start('f', 2), { opening: false, hand: false, score, balls: [{ n: 0, ...cue }, { n: 1, ...ball }] });
  const near = () => [{ x: 850, y: 100 }, { x: 930, y: 40 }];
  const miss = set([0, 0], { x: 500, y: 250 }, { x: 300, y: 60 });
  rules.apply(miss, 0, '0,0,100,0,20');
  assert.deepEqual([miss.last.foul, miss.hand, miss.turn], ['tegmadi', true, 1]);
  const goal = set([3, 5], ...near());
  rules.apply(goal, 0, '0,0,80,-60,30');
  assert.deepEqual([goal.last.potted, goal.score, goal.turn, goal.over], [[1], [4, 5], 0, null], 'tushirgan yana uradi');
  const win = set([7, 7], ...near());
  rules.apply(win, 0, '0,0,80,-60,30');
  assert.equal(win.over.winner, 0);
  const both = set([7, 7], ...near());
  rules.apply(both, 0, '0,0,80,-60,100');
  if (both.last.potted.includes(0)) assert.deepEqual([both.score, both.over, both.balls.length], [[7, 7], null, 1], 'xatoda shar qaytadi');
  assert.ok(R > 0);
});

test('krokodil: har bir soʻz odam yozganidek (katta harf, apostrof) qabul qilinadi', () => {
  const k = require('../src/davra/krokodil');
  const { LIST } = require('../src/davra/sozlar');
  for (const item of LIST) {
    for (const typed of [item.word, item.word.toUpperCase(), item.word.replace(/ʻ/g, "'")]) {
      const s = k.start('t', 3);
      k.apply(s, 0, '0');
      s.word = item;
      const id = k.clean(s, `g${typed}`);
      assert.ok(k.ok(s, 1, id), typed);
      k.apply(s, 1, id);
      assert.equal(s.done[1], true, typed);
    }
  }
});

test('moda: mavzuga mos kiyim yutadi, ovoz paytida egasi yashirin', () => {
  const rules = KINDS.moda;
  for (let k = 0; k < 120; k++) {
    const n = rules.sizes[k % 3];
    const res = play(rules, `md${k}`, n, (s) => {
      if (s.over || s.phase !== 'vote') return;
      for (let me = 0; me < n; me++) {
        const v = rules.view(s, me);
        assert.ok(v.show.every((x) => !('who' in x) && !('votes' in x)));
        assert.equal(v.show.filter((x) => x.own).length, 1);
        assert.ok(!rules.ok(s, me, String(s.stage.indexOf(me))), 'oʻziga ovoz berilmaydi');
      }
    });
    if (k < 20) same(rules, `md${k}`, n, res);
  }
  const s = rules.start('md', 3);
  for (const bad of ['', '0.0.0', '9.0.0.0.0.0.0.0', '0.0.8.0.0.0.0.0', '0.0.0.0.0.0.7.0', '<b>', '0.0.0.0.0.0.0.0.0']) assert.equal(rules.ok(s, 0, bad), false, bad);
  s.themes[0] = 1; // dengiz boʻyi
  for (const [i, look] of ['2.3.2.5.3.3.3.6', '0.0.5.1.2.7.4.1', '0.0.3.1.0.1.0.0'].entries()) rules.apply(s, i, look);
  assert.equal(rules.legal(s, 0).length, 2);
  for (const [i, to] of [[0, 1], [1, 0], [2, 0]]) rules.apply(s, i, String(s.stage.indexOf(to)));
  assert.deepEqual(s.gain, [200, 70, 20]);
  for (const [k, [, , ...lists]] of rules.THEMES.entries()) {
    const at = [2, 2, 4, 6, 7];
    lists.forEach((list, j) => assert.ok(list.length && list.every((x) => x < rules.SIZES[at[j]]), `mavzu ${k}`));
  }
});

test('moda: server va rasmlar roʻyxati bir xil uzunlikda', async () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../public/doll.js'), 'utf8');
  const { NAMES, HAIRS, COLORS, doll } = await import(`data:text/javascript,${encodeURIComponent(src)}`);
  const { SIZES } = KINDS.moda;
  assert.deepEqual([NAMES.hair, HAIRS, NAMES.dress, COLORS, NAMES.shoes, COLORS, NAMES.head, NAMES.extra].map((x) => x.length), SIZES);
  SIZES.forEach((n, k) => {
    for (let x = 0; x < n; x++) {
      const look = Array(8).fill(0);
      look[k] = x;
      assert.doesNotMatch(doll(look.join('.')), /undefined|NaN/);
    }
  });
});

test('shirinliklar: maydon toʻgʻri, hammaga bir xil, notoʻgʻri yurish oʻtmaydi', () => {
  const rules = KINDS.shirinlik;
  for (let k = 0; k < 24; k++) {
    const n = rules.sizes[k % 2];
    const res = play(rules, `sh${k}`, n, (s, i) => {
      const { cells, left } = s.play[i];
      assert.equal(cells.length, rules.W * rules.H);
      assert.ok(cells.every((c) => /^(\*|[0-5][hvb]?)$/.test(c)));
      assert.equal(rules.found(cells).length, 0, 'uchlik qolib ketmaydi');
      assert.ok(!left || rules.swaps(cells).length, 'yurish doim bor');
    });
    assert.equal(res.log.length, n * rules.MOVES);
    if (k < 6) same(rules, `sh${k}`, n, res);
  }
  const s = rules.start('sh', 2);
  assert.deepEqual(s.play[0].cells, s.play[1].cells);
  for (const id of rules.legal(s, 0)) assert.ok(rules.ok(s, 0, id));
  const all = Array.from({ length: 56 }, (_, a) => [`${a}-${a + 1}`, `${a}-${a + 7}`]).flat();
  assert.deepEqual(all.filter((id) => rules.ok(s, 0, id)).sort(), rules.legal(s, 0).sort());
  for (const bad of ['0-2', '1-0', '6-7', '49-56', 'a-b', '0-1-2', '']) assert.equal(rules.ok(s, 0, bad), false, bad);
  // Bir xil yurish - bir xil natija.
  const id = rules.legal(s, 0)[0];
  rules.apply(s, 0, id);
  rules.apply(s, 1, id);
  assert.deepEqual(s.play[0].cells, s.play[1].cells);
  assert.equal(s.score[0], s.score[1]);
  // 4 ta qator kuchi, 5 ta shar beradi.
  const flat = () => Array.from({ length: 56 }, (_, x) => String((Math.floor(x / 7) * 2 + (x % 7)) % 6));
  const made = (put, a, b) => {
    const cells = flat();
    for (const [at, c] of put) cells[at] = c;
    return rules.run(s, { cells, used: Array(7).fill(0) }, a, b).steps[0].made.map(([, c]) => c);
  };
  assert.deepEqual(made([[49, '9'], [50, '9'], [44, '9'], [52, '9'], [51, '1']], 44, 51), ['9h']);
  assert.deepEqual(made([[49, '9'], [50, '9'], [44, '9'], [52, '9'], [53, '9'], [51, '1']], 44, 51), ['*']);
  // Kamalak shar bir rangning hammasini oladi.
  const cells = flat();
  cells[0] = '*';
  const { gone } = rules.run(s, { cells, used: Array(7).fill(0) }, 0, 1).steps[0];
  assert.equal(gone.length, cells.filter((c) => c === cells[1]).length + 1);
});

test('tort: bezash paytida buyurtma yuborilmaydi, tezlik faqat xatosizga', () => {
  const rules = KINDS.tort;
  for (let k = 0; k < 120; k++) {
    const n = rules.sizes[k % 2];
    const res = play(rules, `to${k}`, n, (s) => {
      assert.ok(rules.valid(s.orders[s.q]));
      // Hali topshirmagan odamga na buyurtma, na boshqalarning torti boradi.
      for (const me of rules.waiting(s)) {
        assert.equal(rules.view(s, me).want, null);
        assert.ok(!JSON.stringify([rules.view(s, me), s.score.map((_, i) => rules.seat(s, i, false, me))]).includes(s.orders[s.q]));
      }
    });
    if (k < 20) same(rules, `to${k}`, n, res);
  }
  const s = rules.start('to', 2);
  rules.apply(s, -1, 'davom');
  s.orders[0] = '31.0.2.0';
  assert.equal(rules.clean(s, '31.0.2.0@1'), '31.0.2.0', 'vaqtni telefon yozolmaydi');
  for (const bad of ['', '.0.2.0', '316666.0.0.0', '31.9.2.0', '31.0.2', '31.0.-.0']) assert.equal(rules.ok(s, 0, bad), false, bad);
  rules.apply(s, 0, '31.0.2.0@0');
  rules.apply(s, 1, '30.0.2.0@0');
  assert.deepEqual(s.gain, [150, 80]);
  assert.equal(rules.match('31.0.2.0', '31111.0.2.0').perfect, false);
});

test('juftini top: yopiq karta yuborilmaydi, topgan yana ochadi', () => {
  const rules = KINDS.juft;
  for (let k = 0; k < 150; k++) {
    const n = rules.sizes[k % 3];
    const res = play(rules, `ju${k}`, n, (s) => {
      const { cards } = rules.view(s, 0);
      cards.forEach((c, at) => assert.equal(c !== null, s.owner[at] !== null || s.open.includes(at)));
      assert.ok(s.open.length <= 2);
    });
    assert.equal(res.s.score.reduce((a, b) => a + b), rules.PAIRS);
    if (k < 20) same(rules, `ju${k}`, n, res);
  }
  const s = rules.start('ju', 2);
  const pair = s.deck.indexOf(s.deck[0], 1);
  rules.apply(s, 0, '0');
  assert.ok(!rules.legal(s, 0).includes('0'));
  rules.apply(s, 0, String(pair));
  assert.deepEqual([rules.waiting(s), s.score], [[0], [1, 0]]);
  const [a, b] = rules.legal(s, 0).filter((x, _, l) => s.deck[x] !== s.deck[l[0]] || x === l[0]);
  rules.apply(s, 0, a);
  rules.apply(s, 0, b);
  assert.deepEqual(rules.waiting(s), []);
  rules.apply(s, -1, 'davom');
  assert.deepEqual([rules.waiting(s), s.open], [[1], []]);
});

const load = (file) => import(`data:text/javascript,${encodeURIComponent(require('fs').readFileSync(require('path').join(__dirname, '../public', file), 'utf8'))}`);

test('uy dizayni: byudjet, istaklar va narxlar', async () => {
  const rules = KINDS.xona;
  for (let k = 0; k < 120; k++) {
    const n = rules.sizes[k % 3];
    const res = play(rules, `xo${k}`, n, (s) => {
      if (s.phase !== 'build' || s.over) return;
      for (const i of Object.keys(s.made)) assert.equal(rules.seat(s, Number(i), false).room, null, 'raqib xonasi hali koʻrinmaydi');
    });
    if (k < 20) same(rules, `xo${k}`, n, res);
    // Har mijozda xatosiz xona byudjetga sig'adi.
    for (const w of res.s.wants) {
      const list = rules.PRICES.map((p, j) => (j === w.slot ? w.item : p[w.style * 2] <= p[w.style * 2 + 1] ? w.style * 2 : w.style * 2 + 1));
      const room = [w.warm ? 0 : 3, w.warm ? 1 : 4, ...list].join('.');
      assert.equal(rules.judge(w, room).points, 100);
      assert.ok(rules.cost(room) <= w.budget);
    }
  }
  const s = rules.start('xo', 2);
  s.wants[0] = { style: 2, warm: true, slot: 3, item: 6, budget: 20 };
  s.wants[0].item = 4;
  for (const bad of ['', '0.0.0', '6.0.x.x.x.x.x', '0.0.8.x.x.x.x', '0.0.2.2.2.2.3', '<b>']) assert.equal(rules.ok(s, 0, bad), false, bad);
  rules.apply(s, 0, '0.1.4.5.5.4.4@80000');
  rules.apply(s, 1, '3.1.x.x.x.x.x@0');
  assert.deepEqual(s.gain, [100, 10]);
  const { SLOTS, WALLS, CURTAINS, room, thing, cost } = await load('xona.js');
  assert.deepEqual(SLOTS.map((x) => x[3].map((y) => y[1])), rules.PRICES);
  assert.deepEqual([WALLS.length, CURTAINS.length, cost([0, 'x', 1, 'x', 'x'])], [6, 6, 12]);
  SLOTS.forEach((x, slot) => x[3].forEach((_, j) => assert.doesNotMatch(thing(slot, j) + room(['0', '0', ...Array(5).fill(j)].join('.')), /undefined|NaN/)));
});

test('kim aybdor: javob faqat soʻraganga, aybdor oxirida ochiladi', async () => {
  const rules = KINDS.aybdor;
  for (let k = 0; k < 120; k++) {
    const n = rules.sizes[k % 3];
    const res = play(rules, `ay${k}`, n, (s) => {
      if (s.over || s.phase !== 'ask') return;
      for (let me = 0; me < n; me++) {
        assert.equal(rules.view(s, me).guilty, null);
        assert.equal(rules.view(s, me).asked.length, s.notes[me].asked.length);
        assert.ok(!('answers' in rules.seat(s, (me + 1) % n, false, me)));
      }
    });
    if (k < 20) same(rules, `ay${k}`, n, res);
    for (const c of res.s.cases) {
      assert.equal(new Set(c.faces).size, 12, 'hamma gumondor har xil');
      const all = { cases: [c], q: 0, notes: [{ wrong: [], asked: rules.QUESTIONS.map((_, q) => q) }] };
      assert.deepEqual(rules.left(all, 0), [c.guilty], 'savollar aybdorni bitta qilib topadi');
    }
  }
  const s = rules.start('ay', 2);
  const g = s.cases[0].guilty;
  rules.apply(s, 0, 'q0');
  assert.equal(rules.ok(s, 0, 'q0'), false);
  rules.apply(s, 0, `a${(g + 1) % 12}@1000`);
  rules.apply(s, 0, `a${g}@120000`);
  assert.deepEqual([s.gain[0], rules.waiting(s)], [60, [1]]);
  rules.apply(s, 1, '-');
  assert.equal(rules.view(s, 1).guilty, g);
  for (const bad of ['', 'q10', 'a12', 'x1', 'a']) assert.equal(rules.ok(rules.start('ay', 2), 0, bad), false, bad);
  const { face } = await load('yuz.js');
  for (const c of s.cases[0].faces) assert.doesNotMatch(face(c), /undefined|NaN/);
});

test('meni bilasanmi: javob yashirin, moslik toʻgʻri', () => {
  const rules = KINDS.bilasan;
  for (const [q, ...options] of require('../src/davra/tanlovlar').QUESTIONS) {
    assert.ok(q && options.length === 4 && new Set(options).size === 4 && options.every((o) => o.indexOf(' ') > 0), q);
  }
  for (let k = 0; k < 100; k++) {
    const res = play(rules, `bi${k}`, 2, (s, i) => {
      if (!s.over && s.phase === 'pick' && i in s.picks) assert.ok(rules.view(s, 1 - i).theirs === null && rules.seat(s, i, false).ready);
    });
    if (k < 20) same(rules, `bi${k}`, 2, res);
  }
  const s = rules.start('bi', 2);
  for (const bad of ['', '4-0', '1', '0-0-0']) assert.equal(rules.ok(s, 0, bad), false, bad);
  rules.apply(s, 0, '1-1');
  rules.apply(s, 1, '1-2');
  assert.deepEqual([s.score, rules.match(s)], [[1, 0], 100]);
  rules.apply(s, -1, 'davom');
  rules.apply(s, 0, '1-1');
  rules.apply(s, 1, '-');
  assert.deepEqual([s.score, rules.match(s)], [[1, 0], 100], 'ulgurmagan savol hisoblanmaydi');
});

test('soʻz topish: ranglar toʻgʻri, soʻz va harflar yashirin', () => {
  const rules = KINDS.soz;
  assert.ok(rules.WORDS.length > 100);
  assert.equal(new Set(rules.WORDS.map(([w]) => w)).size, rules.WORDS.length, 'takror soʻz yoʻq');
  for (const [w] of rules.WORDS) assert.ok(w.length === 5 && [...w].every((c) => rules.LETTERS.includes(c)), w);
  assert.equal(rules.check('bahor', 'bahor'), '22222');
  assert.equal(rules.check('bahor', 'rahba'), '12210');
  assert.equal(rules.check('sabzi', 'aaaaa'), '02000');
  for (let k = 0; k < 90; k++) {
    const n = rules.sizes[k % 3];
    const res = play(rules, `so${k}`, n, (s) => {
      if (s.over || s.phase !== 'guess') return;
      for (let me = 0; me < n; me++) {
        assert.equal(rules.view(s, me).word, null);
        for (let i = 0; i < n; i++) assert.ok(rules.seat(s, i, false, me).marks.every((m) => /^[012]{5}$/.test(m)));
      }
    });
    if (k < 20) same(rules, `so${k}`, n, res);
    assert.equal(new Set(res.s.words.map((x) => x.topic)).size, 3);
  }
  const s = rules.start('so', 2);
  for (const bad of ['', 'abcd', 'abcde', 'ABDEF', 'bahorr']) assert.equal(rules.ok(s, 0, bad), false, bad);
  s.words[0].word = 'bahor';
  for (let k = 0; k < 6; k++) rules.apply(s, 0, 'lagan@5');
  assert.equal(rules.ok(s, 0, 'bahor'), false, '6 urinishdan keyin tugaydi');
  rules.apply(s, 1, 'bahor@180000');
  assert.deepEqual([s.gain, s.phase], [[0, 120], 'show']);
});

test('kubiklar: hammaga bir xil shakl, qator portlaydi, joy qolmasa tozalanadi', () => {
  const rules = KINDS.kubik;
  for (let k = 0; k < 12; k++) {
    const n = rules.sizes[k % 3];
    let count = 0;
    const res = play(rules, `ku${k}`, n, (s) => s.play.forEach((p) => {
      assert.ok(p.cells.length === 64 && p.cells.every((c) => /^[.0-6]$/.test(c)));
      assert.ok(p.done || p.hand.some((x) => x && p.cells.some((_, at) => rules.fits(p.cells, rules.SHAPES[x.shape], at))), 'yurish doim bor');
    }), (s, i) => (count++ > 60 * n ? '-' : rules.policy(s, i)));
    if (k < 4) same(rules, `ku${k}`, n, res);
  }
  const s = rules.start('ku', 2);
  assert.deepEqual(rules.view(s, 0).hand, rules.view(s, 1).hand);
  for (const bad of ['', '3-0', '0-64', '0-99', '0', 'a-b']) assert.equal(rules.ok(s, 0, bad), false, bad);
  const dot = rules.SHAPES.findIndex((x) => x.length === 1);
  const p = s.play[0];
  for (let c = 0; c < 7; c++) p.cells[c] = '1';
  p.cells[40] = '2';
  p.hand = [{ shape: dot, color: 3 }, { shape: dot, color: 3 }, null];
  assert.equal(rules.ok(s, 0, '0-0'), false, 'band katak');
  rules.apply(s, 0, '0-7');
  assert.deepEqual([s.score[0], p.last.lines, p.cells.filter((x) => x !== '.').length], [11, 1, 1]);
  p.cells = Array(64).fill('1').map((x, k) => (k % 9 === 0 ? '.' : x));
  p.hand = [{ shape: dot, color: 3 }, { shape: rules.SHAPES.findIndex((x) => x.length === 9), color: 1 }, null];
  p.cells[1] = p.cells[8] = '.';
  rules.apply(s, 0, '0-0');
  assert.deepEqual([p.last.stuck, p.cells.join('')], [true, '.'.repeat(64)]);
});

test('poyga: yoʻl oʻtsa boʻladigan, oldinga sakrab ketib boʻlmaydi', () => {
  const rules = KINDS.poyga;
  const best = (track, from = 0) => track.slice(from).map((r) => { const k = ['o', '.', 'h'].map((x) => r.indexOf(x)).find((x) => x >= 0); return r[k] === 'h' ? k + 3 : k; }).join('');
  for (let k = 0; k < 40; k++) {
    const track = rules.track(`po${k}`);
    assert.equal(track.length, rules.ROWS);
    assert.ok(track.every((r) => /^[.ohX]{3}$/.test(r) && r !== 'XXX'));
    const s = rules.start(`po${k}`, 2);
    const run = best(track);
    for (let at = 0; at < rules.ROWS; at += 60) rules.apply(s, 0, `${at}:${run.slice(at, at + 60)}@999999`);
    assert.deepEqual([s.run[0].lives, s.run[0].row, s.run[0].done], [3, rules.ROWS, true]);
  }
  const s = rules.start('po', 2);
  assert.equal(rules.clean(s, '0:111@99999'), '0:111', 'vaqtni telefon yozolmaydi');
  rules.apply(s, 0, `0:${'1'.repeat(80)}@0`);
  assert.equal(s.run[0].row, 0, 'start berilmasdan yugurib boʻlmaydi');
  rules.apply(s, 0, `0:${'1'.repeat(80)}@5500`);
  assert.ok(s.run[0].row >= 9 && s.run[0].row <= 14);
  for (const bad of ['', '0:', '0:6', '-1:0', '0:1x', `0:${'1'.repeat(81)}`]) assert.equal(rules.ok(s, 0, bad), false, bad);
  rules.apply(s, 0, `400:1@${rules.when(401)}`); // aloqa uzilgan: o'tkazib yuborilgan qatorlar joyida yugurgandek
  assert.ok(s.run[0].done && s.run[0].lives === 0);
  rules.apply(s, 1, '-');
  assert.ok(s.over);
  // Telefondagi formula shu formulaning teskarisi.
  const src = require('fs').readFileSync(require('path').join(__dirname, '../public/p-poyga.js'), 'utf8');
  const road = Function(`const READY = ${rules.READY}; return ${src.match(/const road = (\(ms\) => \{[^]*?\n\});/)[1]}`)();
  for (const row of [0, 10, 100, 440]) assert.ok(Math.abs(road(rules.when(row)) - row) < 1e-6);
  assert.ok(src.includes(`[${rules.READY}, 6, `));
});

test('ilonlar: urilish, uzuni qolishi, torayish va yakun', () => {
  const rules = KINDS.ilon;
  for (let k = 0; k < 30; k++) {
    const n = rules.sizes[k % 3];
    const s = rules.start(`il${k}`, n);
    s.bots = [...Array(n).keys()];
    for (let c = 0; !s.over; c++) {
      assert.ok(c < 3000 && rules.limit(s) >= 145);
      rules.apply(s, -1, 'davom');
      const cells = s.snakes.filter((x) => x.alive).flatMap((x) => x.body);
      assert.equal(new Set(cells).size, cells.length, 'ilonlar ustma-ust tushmaydi');
      assert.ok(cells.every((x) => x >= 0 && x < rules.W * rules.H) && s.apples.every((x) => !cells.includes(x)));
    }
    assert.equal(rules.result(s).length, n);
  }
  const at = (x, y) => y * rules.W + x;
  const face = (a, b) => {
    const s = rules.start('il', 2);
    rules.apply(s);
    s.apples = [at(14, 18), at(0, 18), at(0, 0)];
    Object.assign(s.snakes[0], { body: a, dir: 1 });
    Object.assign(s.snakes[1], { body: b, dir: 3 });
    rules.apply(s);
    return s;
  };
  let s = face([at(5, 9), at(4, 9), at(3, 9), at(2, 9)], [at(7, 9), at(8, 9), at(9, 9)]);
  assert.deepEqual([s.snakes.map((x) => x.alive), s.gain, s.phase], [[true, false], [10, 0], 'show']);
  s = face([at(5, 9), at(4, 9), at(3, 9)], [at(7, 9), at(8, 9), at(9, 9)]);
  assert.deepEqual([s.snakes.map((x) => x.alive), s.gain], [[false, false], [0, 0]]);
  s = rules.start('il', 2);
  rules.steer(s, 0, '0');
  assert.deepEqual(s.snakes[0].queue, [], 'orqaga burilib boʻlmaydi');
  rules.steer(s, 0, '1');
  rules.steer(s, 0, '0');
  assert.deepEqual(s.snakes[0].queue, [1, 0]);
  for (const bad of ['4', '', '00', '-']) assert.equal(rules.ok(s, 0, bad), false);
});

test('sharlar: poyga tugaydi, yoʻl telefonda ham bir xil, turtish cheklangan', () => {
  const rules = KINDS.shar;
  const sim = require('../public/shar-sim');
  for (let k = 0; k < 24; k++) {
    const n = rules.sizes[k % 4];
    const s = rules.start(`sh${k}`, n);
    s.bots = [...Array(n).keys()];
    for (let c = 0; !s.over; c++) {
      assert.ok(c < 1500 && rules.limit(s) >= 100);
      rules.apply(s, -1, 'davom');
      assert.ok(s.balls.every((o) => Number.isFinite(o.x + o.y + o.a) && Math.abs(o.x) <= sim.W + 0.5 && o.y < s.track.end + 5), 'shar yoʻldan chiqmaydi');
      assert.deepEqual(sim.track(rules.view(s, 0).seed), s.track);
      if (s.phase === 'show') assert.deepEqual([...s.rank].sort((a, b) => a - b), [...Array(n).keys()]);
    }
    assert.equal(s.score.reduce((a, b) => a + b), 3 * 5 * n * (n - 1));
    assert.equal(rules.result(s).length, n);
  }
  const s = rules.start('sh', 2);
  assert.ok(rules.ok(s, 0, 'c5') && !rules.ok(s, 0, 'c1') && !rules.ok(s, 0, '1'), 'band shar olinmaydi');
  for (const bad of ['c12', 'n', 'nv99', 'nx1', 'n<b>', 'ok ', '0', '4', '']) assert.equal(rules.ok(s, 0, bad), false, bad);
  rules.steer(s, 0, 'c5');
  rules.steer(s, 0, 'nv7');
  assert.deepEqual([rules.seat(s, 0).color, rules.seat(s, 0).label, rules.seat(s, 1).label], [5, 'Navoiy', null]);
  for (const i of [0, 1]) rules.steer(s, i, 'ok');
  assert.equal(rules.ok(s, 0, 'c6'), false);
  rules.apply(s);
  assert.equal(s.phase, 'ready');
  assert.equal(rules.ok(s, 0, '1'), false, 'start berilmagan');
  rules.apply(s);
  for (let left = 3; left; left--) {
    assert.ok(rules.ok(s, 0, '1'));
    rules.steer(s, 0, '1');
    assert.equal(rules.ok(s, 0, '1'), false, 'ketma-ket bosib boʻlmaydi');
    for (let k = 0; k < 7; k++) rules.apply(s);
  }
  assert.equal(rules.ok(s, 0, '1'), false, 'uchtadan ortiq turtilmaydi');
});

test('penalti: tanlov yashirin, erta yakun va qoʻshimcha zarba', () => {
  const rules = KINDS.penalti;
  const ends = { goal: 0, save: 0, miss: 0 };
  for (let k = 0; k < 200; k++) {
    const res = play(rules, `pe${k}`, 2, (s, i) => {
      if (!s.over && s.phase === 'pick' && i in s.picks) assert.deepEqual([rules.view(s, 1 - i).pick, rules.view(s, 1 - i).shot], [null, null]);
      if (s.phase === 'show' && s.shot) ends[s.shot.how] += 1 / 2;
    });
    assert.ok(res.s.k <= 20 && res.s.log.every((x) => x.length <= 10));
    if (k < 20) same(rules, `pe${k}`, 2, res);
  }
  const all = ends.goal + ends.save + ends.miss;
  assert.ok(ends.goal / all > 0.6 && ends.goal / all < 0.85, `gol ulushi ${ends.goal / all}`);
  // Surib tepish: joyi, kuchi va burilishi. Uni faqat tepuvchi yuboradi, notoʻgʻrisi oʻtmaydi.
  const kick = (id, dive, n = 60) => Array.from({ length: n }, (_, k) => {
    const s = rules.start(`zarba${k}`, 2);
    assert.ok(rules.ok(s, 0, id) && !rules.ok(s, 1, id));
    rules.apply(s, 0, id);
    assert.deepEqual([rules.view(s, 1).pick, rules.view(s, 1).shot], [null, null]);
    rules.apply(s, 1, String(dive));
    return s.shot;
  });
  const share = (list, how) => list.filter((x) => x.how === how).length / list.length;
  for (const bad of ['t1,2,3', 't1,-2,0,50', 'tx,1,1,1', 't1000,1,1,1', '6', 't1,2,3,4,5']) assert.ok(!rules.ok(rules.start('x', 2), 0, bad), bad);
  assert.equal(share(kick('t70,70,0,30', 2), 'save'), 1, 'sekin zarba, toʻgʻri sakrash');
  assert.equal(share(kick('t70,70,0,30', 3), 'goal'), 1, 'boshqa tomonga sakradi');
  assert.equal(share(kick('t0,130,0,90', 1), 'miss'), 1, 'oshib ketdi');
  assert.ok(share(kick('t92,60,0,100', 0, 200), 'miss') > 0.05, 'burchakka kuchli zarba xavfli');
  assert.ok(kick('t100,40,0,0', 0, 200).some((x) => x.post && x.how === 'miss'), 'ustun');
  assert.deepEqual([kick('t140,150,100,100', 0, 1)[0].how, kick('t-60,20,-999,999', 0, 1)[0].curve, kick('t-60,20,-999,999', 0, 1)[0].power], ['miss', -100, 100]);
  assert.equal(rules.decided({ log: [[1, 1, 1], [0, 0, 0]], score: [3, 0], k: 6 }), true);
  assert.equal(rules.decided({ log: [[1, 1, 1], [0, 0]], score: [3, 0], k: 5 }), false);
  assert.equal(rules.decided({ log: [Array(6), Array(5)], score: [4, 3], k: 11 }), false, 'ikkinchisi ham tepsin');
});

// Har kim o'z ekranida o'ynaydigan o'yinlar: vaqt bilan, kompyuterlar o'ynab beradi.
function timed(rules, id, n, check = () => {}) {
  const s = rules.start(id, n);
  const log = [];
  const act = (i, m) => {
    rules.apply(s, i, m);
    log.push([i, m]);
    check(s, i, m);
  };
  while (!s.over) {
    if (!rules.waiting(s).length) {
      act(-1, 'davom');
      continue;
    }
    const step = rules.step(s);
    const limit = rules.limit ? rules.limit(s) : rules.ms;
    const at = Array.from({ length: n }, () => rules.delay(s));
    while (!s.over && rules.step(s) === step) {
      const wait = rules.waiting(s);
      const i = wait.reduce((a, b) => (at[b] < at[a] ? b : a));
      const m = at[i] >= limit ? '-' : rules.policy(s, i);
      act(i, rules.stamp ? rules.stamp(s, m, at[i]) : m);
      at[i] += rules.delay(s);
    }
  }
  assert.equal(rules.result(s).length, n);
  for (let i = 0; i < n; i++) assert.ok(rules.say(s, i));
  return { s, log };
}

test('meva qoʻshish: idish ichida qoladi, telefon ham shu hisobni topadi, tezlik cheklangan', () => {
  const rules = KINDS.meva;
  const sim = require('../public/meva-sim');
  for (let k = 0; k < 4; k++) {
    const n = rules.sizes[k % 3];
    const res = timed(rules, `mv${k}`, n, (s, i) => {
      for (const b of s.play[i].sim.balls) assert.ok(b.x >= 0 && b.x <= sim.W && b.y <= sim.H && Number.isFinite(b.y), 'meva idishda');
    });
    if (!k) same(rules, `mv${k}`, n, res);
    for (const p of res.s.play) {
      const mine = sim.replay(rules.view(res.s, 0).seed, p.drops);
      sim.run(mine, sim.END);
      assert.deepEqual(mine, p.sim);
      assert.ok(p.sim.big >= 5);
    }
  }
  const s = rules.start('mv', 2);
  assert.equal(rules.clean(s, '5:10@999999'), '5:10', 'vaqtni telefon yozolmaydi');
  for (const bad of ['', '5', 'a:500', '7200:5', '5:1001', '-1:5']) assert.equal(rules.ok(s, 0, bad), false, bad);
  rules.apply(s, 0, '500:500@3100');
  assert.equal(s.play[0].drops.length, 0, 'vaqtidan oldin tashlab boʻlmaydi');
  rules.apply(s, 0, `100:500@${3000 + 1700}`);
  assert.equal(rules.ok(s, 0, '110:500'), false, 'juda tez');
  assert.equal(rules.ok(s, 0, '133:500'), true);
  // Ikkita gilos tegsa, qulupnay bo'ladi.
  const two = sim.make(1);
  sim.drop(two, 50);
  sim.run(two, 100);
  sim.drop(two, 50);
  sim.run(two, 260);
  assert.deepEqual([two.balls.length, two.balls[0].k, two.score], [1, 1, 3]);
});

test('pufakchalar: yorilish, osilib qolgani tushishi, raqibga qator', () => {
  const rules = KINDS.pufak;
  const sim = require('../public/pufak-sim');
  for (let k = 0; k < 9; k++) {
    const n = rules.sizes[k % 3];
    const res = timed(rules, `pf${k}`, n, (s) => {
      for (const p of s.play) {
        assert.ok(p.rows.length <= sim.ROWS && p.rows.every((r, y) => r.length === sim.long(p.odd, y)), 'qatorlar toʻgʻri');
        assert.ok(p.hand.every((c) => c >= 0 && c < rules.COLORS));
      }
    });
    if (k < 3) same(rules, `pf${k}`, n, res);
  }
  const rows = [[0, 0, 1, -1, -1, -1, -1, -1, -1], [-1, 2, -1, -1, -1, -1, -1, -1]];
  assert.deepEqual(sim.land(rows, false, [1, 0], 0), { pop: [[1, 0, 0], [0, 0, 0], [0, 1, 0]], fall: [] }, 'tepaga ulangani qoladi');
  assert.equal(rows[1][1], 2);
  const hang = [[0, 0, -1, -1, -1, -1, -1, -1, -1], [-1, 2, -1, -1, -1, -1, -1, -1]];
  assert.deepEqual(sim.land(hang, false, [1, 0], 0).fall, [[1, 1, 2]]);
  const s = rules.start('pf', 2);
  assert.deepEqual(s.play[0].rows, s.play[1].rows, 'boshida hammaga bir xil');
  for (const bad of ['', '1:0,1000', '0:0,100', '0:1001,500', '0:5']) assert.equal(rules.ok(s, 0, bad), false, bad);
  s.play[0].rows = [Array(9).fill(3)];
  s.play[0].odd = false;
  s.play[0].hand = [3, 3];
  rules.apply(s, 0, '0:0,1000');
  assert.deepEqual([s.play[0].last.clean, s.play[0].last.send, s.play[1].due], [true, 1, 1]);
  assert.equal(s.score[0], 10 * 10 + 100);
  const before = s.play[1].made;
  rules.apply(s, 1, '0:0,1000');
  assert.ok(s.play[1].made > before && s.play[1].due === 0);
});

test('harflardan soʻz: lugʻat toza, soʻzlar yashirin, takror hisoblanmaydi', () => {
  const rules = KINDS.harf;
  const { PUZZLES, WORDS, inside } = require('../src/davra/lugat');
  assert.ok(PUZZLES.length > 60 && WORDS.length > 1500);
  for (const p of PUZZLES) assert.ok(p.letters.length >= 6 && p.letters.length <= 7 && p.words.length >= 10 && p.words.every((w) => inside(w, p.letters)));
  for (let k = 0; k < 20; k++) {
    const n = rules.sizes[k % 3];
    const res = timed(rules, `hf${k}`, n, (s) => s.phase === 'play' && assert.equal(rules.view(s, 0).all, null));
    if (k < 5) same(rules, `hf${k}`, n, res);
  }
  const s = rules.start('hf', 2);
  const [w] = s.list[0].words;
  assert.equal(rules.ok(s, 0, w), true);
  for (const bad of ['', 'a', 'zzzz', `${w}${w}${w}`, '<b>']) assert.equal(rules.ok(s, 0, bad), false, bad);
  rules.apply(s, 0, w);
  rules.apply(s, 0, w);
  assert.deepEqual([s.score[0], s.last[0].how, rules.seat(s, 0, false).found], [rules.WORTH[w.length], 'again', 1]);
  assert.equal(JSON.stringify(rules.seat(s, 0, false)).includes(w), false);
});

test('kafe: mijoz, kuyish, ketib qolish va telefon hisobi', () => {
  const rules = KINDS.kafe;
  const sim = require('../public/kafe-sim');
  for (let k = 0; k < 12; k++) {
    const n = rules.sizes[k % 3];
    const res = timed(rules, `kf${k}`, n);
    if (k < 4) same(rules, `kf${k}`, n, res);
    assert.ok(res.s.play.every((p) => p.sim.served > 8), 'robot ishlaydi');
  }
  const s = rules.start('kf', 2);
  for (const bad of ['', 'r', '5:6', '9:1,5:1', '120000:1', '1:1,']) assert.equal(rules.ok(s, 0, bad), false, bad);
  const [want] = sim.guest(s.seed, 0).need;
  const mine = sim.make(s.seed);
  const taps = [[100, want], [100 + sim.FOOD[want][0] + 50, want]];
  for (const [t, a] of taps) sim.tap(mine, t, a);
  rules.apply(s, 0, `${taps.map((x) => x.join(':')).join()}@9000`);
  assert.deepEqual(s.play[0].sim, mine);
  assert.deepEqual([mine.served, mine.score > 15], [1, true]);
  rules.apply(s, 1, '90000:1@9000');
  assert.equal(s.play[1].sim.taps, 0, 'kelmagan vaqtda pishirib boʻlmaydi');
  sim.run(mine, 60000);
  assert.ok(mine.lost > 2 && mine.score === 0);
  const hot = sim.make(1);
  sim.tap(hot, 0, 2);
  assert.deepEqual([1000, 3500, 9000].map((t) => sim.stage(hot, 2, t)), ['cook', 'ready', 'burnt']);
});

test('mushukcha: istak, adashish, xafa boʻlish va telefon hisobi', () => {
  const rules = KINDS.mushuk;
  const sim = require('../public/mushuk-sim');
  for (let k = 0; k < 12; k++) {
    const n = rules.sizes[k % 3];
    const res = timed(rules, `mu${k}`, n);
    if (k < 4) same(rules, `mu${k}`, n, res);
    assert.ok(res.s.play.every((p) => p.sim.happy > 5), 'robot ishlaydi');
  }
  const s = rules.start('mu', 2);
  for (const bad of ['', 'r', '5:7', '9:1,5:1', '90000:1', '1:1,']) assert.equal(rules.ok(s, 0, bad), false, bad);
  const want = sim.wish(s.seed, 0);
  const mine = sim.make(s.seed);
  const taps = [[500, want], ...Array.from({ length: sim.STEPS[want] }, (_, k) => [600 + k * 100, sim.STEP])];
  for (const [t, a] of taps) sim.tap(mine, t, a);
  rules.apply(s, 0, `${taps.map((x) => x.join(':')).join()}@9000`);
  assert.deepEqual(s.play[0].sim, mine);
  assert.deepEqual([mine.happy, mine.k, mine.score > 15], [1, 1, true]);
  rules.apply(s, 1, `80000:${want}@9000`);
  assert.equal(s.play[1].sim.on, false, 'kelmagan vaqtda bosib boʻlmaydi');
  // Juda tez bosish qadam hisoblanmaydi, adashsa birinchi ochko ketadi.
  const fast = sim.make(s.seed);
  sim.tap(fast, 500, want);
  for (let k = 0; k < 40; k++) sim.tap(fast, 501, sim.STEP);
  assert.deepEqual([fast.happy, fast.left], [0, sim.STEPS[want]]);
  const was = mine.score;
  sim.tap(mine, mine.at + 10, (mine.a + 1) % 6);
  assert.equal(mine.score, was - 3);
  sim.run(mine, 80000);
  assert.ok(mine.lost > 3 && mine.score === 0);
  for (let k = 1; k < 60; k++) assert.notEqual(sim.wish(7, k), sim.wish(7, k - 1));
});

test('yashirin buyumlar: rasm toʻgʻri, kim oldin topsa oʻshaniki', () => {
  const rules = KINDS.yashirin;
  const sim = require('../public/yashirin-sim');
  for (const [title, , ...things] of sim.SCENES) {
    assert.equal(new Set(things.map((x) => x[0])).size, things.length, title);
    assert.equal(new Set(things.map((x) => x[1])).size, things.length, title);
  }
  for (let seed = 0; seed < 60; seed++) {
    const all = Array.from({ length: sim.ROUNDS }, (_, q) => sim.scene(seed, q));
    assert.equal(new Set(all.map((x) => x.at)).size, sim.ROUNDS, 'sahnalar takrorlanmaydi');
    for (const { items, find } of all) {
      assert.equal(new Set(find).size, sim.FIND);
      for (const k of find) assert.equal(items.filter((x) => x[0] === items[k][0]).length, 1, 'topiladigan buyum bitta');
      for (const [, x, y, size] of items) assert.ok(x > size * 0.5 && x < sim.W - size * 0.5 && y > size * 0.5 && y < sim.H - size * 0.5);
    }
  }
  for (let k = 0; k < 40; k++) {
    const n = rules.sizes[k % 3];
    const res = timed(rules, `ya${k}`, n);
    if (k < 10) same(rules, `ya${k}`, n, res);
  }
  const s = rules.start('ya', 2);
  const { find, items } = sim.scene(s.seed, 0);
  const other = items.map((_, k) => k).find((k) => !find.includes(k));
  for (const bad of ['', '-1', '42', '100', 'a', '<b>']) assert.equal(rules.ok(s, 0, bad), false, bad);
  rules.apply(s, 0, `${find[0]}@100`);
  rules.apply(s, 1, `${find[0]}@101`);
  assert.deepEqual([s.score, s.found], [[rules.FOUND, 0], [1, 0]]);
  rules.apply(s, 0, `${other}@200`);
  rules.apply(s, 0, `${find[1]}@300`);
  assert.deepEqual([s.score[0], s.found[0]], [rules.FOUND - rules.WRONG, 1], 'adashgan bir zum kutadi');
  rules.apply(s, 0, `${find[1]}@900`);
  assert.equal(s.found[0], 2);
  assert.equal('find' in rules.view(s, 0), false);
});

test('makiyaj: soʻrovga mosi 100 ochko, ovoz paytida egasi yashirin, rasm toʻgʻri', async () => {
  const rules = KINDS.makiyaj;
  for (let k = 0; k < 90; k++) {
    const n = rules.sizes[k % 3];
    const res = play(rules, `mk${k}`, n, (s) => {
      if (s.over || s.phase !== 'vote') return;
      for (let me = 0; me < n; me++) assert.ok(rules.view(s, me).show.every((x) => !('who' in x) && !('votes' in x)));
    });
    if (k < 20) same(rules, `mk${k}`, n, res);
  }
  const s = rules.start('mk', 3);
  for (const bad of ['', '0.0.0', '8.0.0.0.0.0.0.0.0', '0.4.0.0.0.0.0.0.0', '0.0.0.0.0.0.0.0.0.0']) assert.equal(rules.ok(s, 0, bad), false, bad);
  const src = require('fs').readFileSync(require('path').join(__dirname, '../public/yuzcha.js'), 'utf8');
  const { NAMES, SHADOWS, LIPS, CHEEKS, NAILS, HAIRS, hairColors, face } = await import(`data:text/javascript,${encodeURIComponent(src)}`);
  assert.deepEqual([SHADOWS, NAMES.lash, LIPS, CHEEKS, NAILS, NAMES.hair, HAIRS, NAMES.ear, NAMES.decor].map((x) => x.length), rules.SIZES);
  assert.deepEqual([NAMES.shadow, NAMES.lips, NAMES.cheek, NAMES.nails, hairColors(7)].map((x) => x.length), [8, 8, 4, 8, 6]);
  rules.SIZES.forEach((n, k) => {
    for (let x = 0; x < n; x++) {
      const look = Array(9).fill(0);
      look[k] = x;
      assert.doesNotMatch(face(look.join('.')), /undefined|NaN/);
    }
  });
  const at = [0, 1, 2, 4, 5, 7, 8];
  rules.THEMES.forEach(([title, , , , ...lists], theme) => {
    const look = Array(9).fill(0);
    lists.forEach((list, j) => {
      assert.ok(list.length && list.every((x) => x < rules.SIZES[at[j]]), title);
      look[at[j]] = list[0];
    });
    assert.equal(rules.fit(theme, look.join('.')), 100, title);
  });
});

test('mashina poygasi: marra, buyumlar, yoʻl telefonda ham bir xil', () => {
  const rules = KINDS.avto;
  const sim = require('../public/avto-sim');
  for (let k = 0; k < 12; k++) {
    const n = rules.sizes[k % 3];
    const s = rules.start(`av${k}`, n);
    s.bots = [...Array(n).keys()];
    while (!s.over) {
      assert.ok(s.step < 2400, 'poyga 2 daqiqaga yetmaydi');
      rules.apply(s);
      for (const c of s.cars) assert.ok(Number.isFinite(c.z + c.v) && Math.abs(c.x) <= 1.35 && c.tank >= 0 && c.tank <= sim.TANK);
    }
    assert.ok(s.time.every((t) => t > 50000), 'hamma marraga yetadi');
    assert.deepEqual([s.cars.length, s.score.length, new Set(s.fin).size === s.fin.length], [6, n, true], 'yoʻlda doim 6 ta mashina, ochko faqat oʻyinchilarga');
    assert.deepEqual(rules.order(s), [...s.time.keys()].sort((a, b) => s.time[a] - s.time[b]), 'kim oldin yetsa, oʻsha birinchi');
    assert.deepEqual(sim.track(rules.view(s, 0).seed), s.road);
  }
  // Har qatorda o'tsa bo'ladigan joy bor.
  for (let seed = 0; seed < 200; seed++) {
    const { items } = sim.track(seed);
    for (const { z } of items) assert.ok(items.filter((a) => a.z === z && 'kp'.includes(a.t)).length < 3);
    assert.ok(items.filter((a) => 'kp'.includes(a.t)).length <= 24, 'toʻsiq kam: aylanasiga koʻpi bilan 8 ta');
  }
  const s = rules.start('av', 2);
  for (const bad of ['', '1,2', '1,x,0', '1,2,3,4', '1,2,3,', '1,1000,0', '1,2,-1']) assert.equal(rules.ok(s, 0, bad), false, bad);
  rules.steer(s, 0, '5,40,9');
  while (s.phase === 'ready') rules.apply(s);
  assert.deepEqual([s.cars[0].z, s.uses[0], rules.view(s, 0).ack], [0, 0, 5], 'startdan oldin yurilmaydi');
  // Telefon shu harakatlardan aynan shu joyni topadi.
  const mine = { ...s.cars[0] };
  for (let k = 0; k < 400; k++) {
    const [x, uses] = [Math.round(Math.sin(k / 20) * 90), Math.floor(k / 60)];
    const pedal = k % 90 < 70 ? 1 : k % 90 < 80 ? 2 : 0;
    rules.steer(s, 0, `${6 + k},${x},${uses},${pedal}`);
    sim.step(mine, s.road, x / 100, uses, sim.TICK, sim.chase(mine.z, Math.max(mine.z, s.cars[1].z)), s.cars.slice(1).map((c) => [c.z, c.x, c.v]), pedal);
    rules.apply(s);
  }
  assert.deepEqual(mine, s.cars[0]);
  const car = { ...sim.car(0), v: 60, tank: 0 };
  sim.step(car, { bends: [], items: [{ z: 1, x: 0, t: 'k' }, { z: 2, x: 0, t: 'n' }] }, 0, 0, 200);
  assert.deepEqual([car.hits, car.tank, car.v < 45], [1, 1, true]);
  // Tramplindan uchgan mashina konusga tegmaydi, turbo yo'lak va start turbosi nitro sarflamaydi.
  const run = (more, road, to = 0, uses = 0, ms = 500, others = []) => {
    const c = { ...sim.car(0), z: 100, v: 60, ...more };
    sim.step(c, { bends: [], items: [], ...road }, to, uses, ms, 1, others);
    return c;
  };
  const items = [{ z: 101, x: 0, t: 'r' }, { z: 125, x: 0, t: 'k' }];
  assert.deepEqual([run({}, { items }).hits, run({}, { items: items.slice(1) }).hits], [0, 1], 'tramplin');
  const pad = run({}, { items: [{ z: 101, x: 0, t: 's' }] });
  assert.deepEqual([pad.gift, pad.tank, pad.boost > 0], [1, 1, true], 'turbo yoʻlak');
  const go = run({ z: 0, v: 0 }, {}, 0, 1, 50);
  assert.deepEqual([go.gift, go.tank, run({}, {}, 0, 1, 50).tank], [1, 1, 0], 'start turbosi');
  // Burilishning ichki tomoni turbo beradi, tashqi tomoni bermaydi.
  const bends = [{ z: 100, long: 200, c: 0.8 }];
  assert.deepEqual([run({ x: 0.5 }, { bends }, 0.75, 0, 4000).gift, run({ x: -0.5 }, { bends }, -0.4, 0, 4000).gift], [1, 0], 'drift');
  // Gaz, tormoz va bo'sh pedal. Eski telefon pedal yubormasa, gaz bosilgan hisoblanadi.
  const foot = (pedal, v = 60, ms = 1000) => {
    const c = { ...sim.car(0), z: 100, v };
    sim.step(c, { bends: [], items: [] }, 0, 0, ms, 1, [], pedal);
    return c.v;
  };
  assert.ok(foot(1) > 60 && foot(0) < 50 && foot(0) > 40 && foot(2) < 5, 'pedallar');
  assert.deepEqual([foot(2, 60, 3000), foot(0, 0), foot(1, 0) > 25], [0, 0, true]);
  rules.steer(s, 0, '900,0,0');
  assert.equal(s.pedal[0], 1);
  // Raqib izida tezlik oshadi, orqadan urilsa tezlik tushadi.
  assert.ok(run({}, {}, 0, 0, 1500, [[115, 0, 66]]).v > sim.TOP + 3, 'izidan');
  const bang = run({}, {}, 0, 0, 200, [[104.5, 0, 40]]);
  assert.deepEqual([bang.taps, bang.v < 45], [1, true], 'urilish');
});

test('basketbol: toza va tegib tushish, oxirgi raund, erta yakun', () => {
  const rules = KINDS.basket;
  const sim = require('../public/basket-sim');
  const all = { 0: 0, 2: 0, 3: 0 };
  for (let k = 0; k < 150; k++) {
    const res = play(rules, `bk${k}`, 2);
    if (k < 15) same(rules, `bk${k}`, 2, res);
    assert.ok(res.s.log.every((x) => x.length <= 10));
    res.s.log.forEach((x) => x.slice(0, 4).forEach((v) => all[v]++));
    const { hoop } = res.s;
    const [vx, vy] = sim.aim(hoop, 20);
    assert.deepEqual([sim.fly(hoop, vx, vy).gain, sim.fly(hoop, vx, vy).clean], [3, true], 'har savatga toza tushirsa boʻladi');
    assert.ok(Math.hypot(vx, vy) < sim.MOST);
  }
  const hits = (all[2] + all[3]) / (all[0] + all[2] + all[3]);
  assert.ok(hits > 0.5 && hits < 0.85, `robot aniqligi ${hits}`);
  const s = rules.start('bk', 2);
  const [who] = rules.waiting(s);
  for (const bad of ['', '1', '300,300', '1,2,3', 'a,b', '1.5,2']) assert.equal(rules.ok(s, who, bad), false, bad);
  assert.equal(rules.ok(s, 1 - who, '100,-150'), false, 'navbat bilan');
  assert.equal(rules.decided({ log: [[3, 3, 3, 3], [0, 0, 0, 0]], score: [12, 0] }), true);
  assert.equal(rules.decided({ log: [[3, 3, 3, 0], [3, 0, 0, 0]], score: [9, 3] }), false, 'oxirgi raundda 6 ochko olsa boʻladi');
  assert.equal(rules.decided({ log: [Array(6), Array(5)], score: [14, 11] }), false, 'ikkinchisi ham otsin');
});

test('boks: himoya, chap berish, charchash va raundlar', () => {
  const rules = KINDS.boks;
  for (let k = 0; k < 30; k++) {
    const s = rules.start(`bx${k}`, 2);
    s.bots = [0, 1];
    while (!s.over) {
      assert.ok(s.step < 2900);
      rules.apply(s);
      for (const m of s.men) assert.ok(m.hp >= 0 && m.hp <= 100 && m.st >= 0 && m.st <= 100);
    }
    assert.ok(Math.max(...s.score) <= 2 && s.score[0] + s.score[1] <= 3);
  }
  const ring = () => {
    const s = rules.start('bx', 2);
    rules.steer(s, 0, 'h');
    assert.equal(s.men[0].act, '', 'gong urilmasdan urib boʻlmaydi');
    while (s.phase !== 'run') rules.apply(s);
    return s;
  };
  const run = (s, n) => {
    for (let k = 0; k < n; k++) rules.apply(s);
  };
  let s = ring();
  rules.steer(s, 0, 'j');
  run(s, 6);
  assert.deepEqual([s.men[1].hp, s.fx.at(-1).slice(1)], [95, [0, 'jab', 5]]);
  s = ring();
  rules.steer(s, 1, 'b1');
  rules.steer(s, 0, 'j');
  run(s, 6);
  assert.deepEqual([s.men[1].hp, s.fx.at(-1)[2]], [99, 'block']);
  s = ring();
  rules.steer(s, 0, 'h');
  run(s, 6);
  rules.steer(s, 1, 'd');
  run(s, 7);
  assert.deepEqual([s.men[1].hp, s.men[0].act], [100, 'open'], 'chap berilgan ochilib qoladi');
  rules.steer(s, 1, 'j');
  run(s, 10);
  assert.deepEqual([s.men[0].hp, s.fx.at(-1)[2]], [92, 'hook'], 'ochiq raqibga zarar koʻproq');
  s = ring();
  rules.steer(s, 0, 'h');
  run(s, 1);
  rules.steer(s, 1, 'j');
  run(s, 6);
  assert.deepEqual([s.men[0].act, s.men[1].hp], ['hurt', 100], 'tez zarba kuchlisini buzadi');
  s = ring();
  for (let k = 0; k < 120; k++) {
    rules.steer(s, 0, 'j');
    rules.apply(s);
    s.men[1].hp = 100;
  }
  assert.ok(s.men[0].st < 20, 'tinmay bossa charchaydi');
  for (const bad of ['', 'x', 'b', 'b2', 'jj']) assert.equal(rules.ok(s, 0, bad), false, bad);
  s = ring();
  s.score = [1, 0];
  s.men[1].hp = 3;
  rules.steer(s, 0, 'j');
  while (!s.over) rules.apply(s);
  assert.deepEqual([s.score, rules.result(s), rules.view(s, 0).ko], [[2, 0], ['first', 'loser'], true]);
  // Ekrandagi vaqtlar server bilan bir xil.
  const src = require('fs').readFileSync(require('path').join(__dirname, '../public/p-boks.js'), 'utf8');
  for (const k of ['j', 'h']) assert.ok(src.includes(`${k}: [${rules.ACT[k].hit}, ${rules.ACT[k].all}]`), k);
  assert.ok(src.includes(`COST = { j: ${rules.ACT.j.cost}, h: ${rules.ACT.h.cost}, d: ${rules.ACT.d.cost} }`));
});

test('aeroxokkey: gol, chegara, robotlar va telefon yuborgan moʻljal', () => {
  const rules = KINDS.xokkey;
  const sim = require('../public/xokkey-sim');
  for (let k = 0; k < 8; k++) {
    const s = rules.start(`xo${k}`, 2);
    s.bots = [0, 1];
    while (!s.over) {
      assert.ok(s.step < 12000);
      rules.apply(s, -1, 'davom');
      const { x, y, vx, vy } = s.puck;
      assert.ok(Number.isFinite(vx + vy) && x > sim.R - 0.1 && x < sim.W - sim.R + 0.1 && y > -20 && y < sim.H + 20, 'shayba stolda');
      s.pads.forEach((a, i) => assert.ok(i ? a.y <= sim.H / 2 : a.y >= sim.H / 2, 'bita oʻz yarmida'));
    }
    assert.ok(Math.max(...s.score) <= 7);
  }
  const s = rules.start('xo', 2);
  while (s.phase !== 'run') rules.apply(s);
  for (const bad of ['1,2', 'a,1,1', '1,-5,3', '1,2,3,4', '1,99999,1', '']) assert.equal(rules.ok(s, 0, bad), false);
  assert.ok(rules.ok(s, 0, '7,500,100'));
  rules.steer(s, 0, '7,500,100'); // raqib tomoniga oʻtib boʻlmaydi
  for (let k = 0; k < 40; k++) rules.apply(s);
  assert.ok(s.pads[0].y >= sim.H / 2);
  assert.equal(rules.view(s, 0).ack, 7);
  Object.assign(s, { phase: 'run', puck: { x: 50, y: 4, vx: 0, vy: -200 }, score: [6, 0], to: [null, null] });
  s.pads[1] = { x: 10, y: 20 };
  while (!s.over) rules.apply(s);
  assert.deepEqual([s.score, rules.result(s)], [[7, 0], ['first', 'loser']]);
});

test('bombachi: devor, tezlik, portlash zanjiri, himoya va yakun', () => {
  const rules = KINDS.bomba;
  for (let k = 0; k < 12; k++) {
    const n = rules.sizes[k % 3];
    const s = rules.start(`bo${k}`, n);
    s.bots = [...Array(n).keys()];
    while (!s.over) {
      assert.ok(s.step < 5000);
      rules.apply(s);
      if (s.phase === 'run') for (const m of s.men) assert.ok(!m.alive || s.map[m.at] === '.', 'odam devor ichida emas');
    }
    assert.equal(rules.result(s).length, n);
  }
  const open = () => {
    const s = rules.start('bo', 2);
    while (s.phase !== 'run') rules.apply(s);
    s.map = s.map.map((c) => (c === '+' ? '.' : c));
    s.prizes = {};
    return s;
  };
  let s = open();
  const from = s.men[0].at;
  for (const id of ['m13', 'm14', 'm15', 'm16', 'm17']) rules.steer(s, 0, id);
  assert.ok(s.men[0].at <= from + 2, 'bir zumda uzoqqa sakrab boʻlmaydi');
  assert.equal(s.men[0].seen, 5);
  for (let k = 0; k < 5; k++) rules.apply(s);
  const at = s.men[0].at;
  for (const id of ['m0', 'm99', `m${at - rules.W}`]) rules.steer(s, 0, id);
  assert.equal(s.men[0].at, at, 'devorga yoki uzoqqa yurib boʻlmaydi');
  for (const bad of ['m', 'x', 'm1234', 'bb', '']) assert.equal(rules.ok(s, 0, bad), false);

  s = open();
  s.map[rules.W + 4] = '+';
  s.men[0].at = rules.W * 11 + 1;
  s.bombs = [{ at: rules.W + 1, i: 0, power: 2, left: 1 }, { at: rules.W + 3, i: 0, power: 3, left: 20 }];
  rules.apply(s);
  assert.equal(s.bombs.length, 0, 'olov yetgan bomba ham portlaydi');
  assert.equal(s.map[rules.W + 4], '.');
  assert.ok(!s.flames.some((f) => f.at === rules.W + 5), 'olov gʻishtdan oʻtmaydi');

  s = open();
  s.men[1].shield = 1;
  s.bombs = [{ at: s.men[1].at, i: 0, power: 2, left: 1 }];
  for (let k = 0; k < 6; k++) rules.apply(s);
  assert.deepEqual([s.men[1].alive, s.men[1].shield], [true, 0], 'qalqon bir marta asraydi');
  for (let k = 0; k < 12; k++) rules.apply(s);
  s.bombs = [{ at: s.men[1].at, i: 0, power: 2, left: 1 }];
  for (let k = 0; k < 3; k++) rules.apply(s);
  assert.deepEqual([s.men[1].alive, s.phase, s.gain, s.wins], [false, 'show', [10, 0], [1, 0]]);
});

test('tanklar: telefon ham aynan shu natijani hisoblaydi, oʻq soni cheklangan', () => {
  const rules = KINDS.tank;
  const sim = require('../public/tank-sim');
  for (let k = 0; k < 9; k++) {
    const n = rules.sizes[k % 3];
    let was = rules.view(rules.start(`ta${k}`, n), 0);
    const g = play(rules, `ta${k}`, n, (s) => {
      const now = rules.view(s, 0);
      const [land, tanks] = [was.land.slice(), was.tanks.map((t) => ({ ...t }))];
      const { loss, ms } = sim.shoot(land, tanks, now.last);
      assert.deepEqual([loss, ms, tanks], [now.last.loss, now.last.ms, now.tanks]);
      assert.ok(land.every((v, i) => Math.abs(v - now.land[i]) < 0.06));
      assert.ok(now.tanks.every((t) => t.hp >= 0 && t.hp <= 100));
      was = now;
    });
    same(rules, `ta${k}`, n, g);
  }
  const s = rules.start('ta', 2);
  const i = s.turn;
  for (const bad of ['oddiy,200,50', 'oddiy,90,5', 'oddiy,90,101', 'atom,90,50', 'oddiy,90', '']) assert.equal(rules.ok(s, i, bad), false);
  assert.equal(rules.ok(s, 1 - i, 'oddiy,90,50'), false);
  s.tanks[i].bag.katta = 0;
  assert.equal(rules.ok(s, i, 'katta,90,50'), false);
  for (const bad of ['oddiy,90,50,41', 'oddiy,90,50,-41', 'oddiy,90,50,abc']) assert.equal(rules.ok(s, i, bad), false, 'yoqilgʻidan ortiq yurmaydi');
  assert.equal(rules.ok(s, i, 'oddiy,90,50,-40'), true);
  const flat = Array(sim.N).fill(80);
  const pair = (a, b) => [{ x: a, hp: 100 }, { x: b, hp: 100 }];
  assert.deepEqual([sim.drive(flat, pair(100, 250), 0, 30), sim.drive(flat, pair(100, 140), 0, 40), sim.drive(flat, pair(20, 200), 0, -40)], [130, 114, 12], 'tekis yer, raqib oldi, chet');
  assert.ok(sim.drive(flat.map((v, k) => (k > 60 ? 140 : v)), pair(100, 250), 0, 40) < 120, 'tik jarga chiqmaydi');
  Object.assign(s, { wind: 0 });
  rules.apply(s, i, 'oddiy,90,40'); // tepaga otsa, o'ziga tushadi
  assert.ok(s.last.loss[i] > 0);
  s.tanks[1 - i].hp = 0;
  s.turn = i;
  rules.apply(s, i, 'oddiy,60,100');
  assert.ok(s.over && rules.result(s)[i] === 'first');
});

test('savdogar: pul manfiy boʻlmaydi, ijara, uy, qamoq va sinish', () => {
  const rules = KINDS.savdo;
  for (let k = 0; k < 30; k++) {
    const n = rules.sizes[k % 3];
    const g = play(rules, `sa${k}`, n, (s) => {
      assert.ok(s.men.every((m) => m.cash >= 0 && m.at >= 0 && m.at < 24));
      assert.ok(Object.values(s.own).every((i) => !s.men[i].out), 'chiqqan odamda mulk qolmaydi');
      assert.ok(Object.keys(s.up).every((c) => s.own[c] !== undefined && s.up[c] <= 3));
    }, k % 2 ? any(rules) : rules.policy);
    same(rules, `sa${k}`, n, g);
  }
  const s = rules.start('sa', 2);
  const [andijon, namangan] = [16, 14];
  s.own[andijon] = 1;
  const one = rules.rent(s, andijon);
  s.own[namangan] = 1;
  assert.equal(rules.rent(s, andijon), one * 2, 'juft rang ijarani oshiradi');
  s.up[andijon] = 1;
  assert.ok(rules.rent(s, andijon) > one * 2);
  // Ijaraga puli yetmaydi: mulki sotiladi, u ham yetmasa o'yindan chiqadi va qolgan puli egasiga o'tadi.
  for (let r = 0; !s.over; r++) {
    assert.ok(r < 200);
    s.turn = 0;
    s.phase = 'zar';
    Object.assign(s.men[0], { cash: 10, at: 9, jail: 0 });
    s.men[1].cash = 100;
    rules.apply(s, 0, 'zar');
    if (s.phase !== 'zar') rules.apply(s, 0, 'yoq');
    if (s.men[0].out) {
      assert.equal(s.men[0].cash, 0);
      assert.ok(s.over);
    } else if (s.over) return;
  }
});

test('koʻprik: birga yutadi, yuraklar umumiy', () => {
  const rules = KINDS.koprik;
  let won = 0;
  for (let k = 0; k < 200; k++) {
    const res = play(rules, `ko${k}`, 2);
    if (k < 20) same(rules, `ko${k}`, 2, res);
    assert.equal(res.hows[0], res.hows[1], 'natija bir xil');
    if (res.hows[0] === 'first') won++;
  }
  assert.ok(won > 100, `yutish ${won}/200`);
  const s = rules.start('k', 2);
  for (const bad of ['p', 'p1001', 'p-5', 'p12345', '', 'x']) assert.equal(rules.ok(s, 0, bad), false, bad);
  for (let k = 0; k < rules.PLANKS; k++) rules.apply(s, 0, 'p500');
  assert.deepEqual([rules.waiting(s), rules.ok(s, 0, 'p500')], [[1], false], 'tugatgan odam kutadi');
  rules.apply(s, 1, 'p900');
  assert.equal(s.hearts, 4);
  for (let k = 0; k < rules.PLANKS; k++) rules.apply(s, 1, 'p600');
  assert.deepEqual([s.over, rules.stars(s)], [{ won: true }, 2]);
});

test('bir xil oʻylaymizmi: javob yashirin, yozuv farqi kechiriladi', () => {
  const rules = KINDS.oyla;
  const LIST = require('../src/davra/oylar');
  assert.equal(new Set(LIST.map(([q]) => q)).size, LIST.length);
  for (let k = 0; k < 100; k++) {
    const res = play(rules, `oy${k}`, 2, (s, i) => {
      if (!s.over && s.phase === 'write' && i in s.said) assert.ok(rules.view(s, 1 - i).theirs === null && rules.seat(s, i).ready);
    });
    if (k < 20) same(rules, `oy${k}`, 2, res);
  }
  const s = rules.start('oy', 2);
  const say = (i, text) => {
    const id = rules.clean(s, `s${encodeURIComponent(text)}`);
    assert.ok(id.length <= rules.max && !/\s/.test(id) && rules.ok(s, i, id), text);
    rules.apply(s, i, id);
  };
  for (const bad of ['s', 's%', 's%20', 'x', '', 's...']) assert.equal(rules.ok(s, 0, rules.clean(s, bad)), false, bad);
  for (const [a, b, hit] of [['Atirgul', 'атиргуллар', true], ['OʻRIK', "o'rik", true], ['olma', 'olcha', false], ['😍'.repeat(30) + 'a', '7', false]]) {
    if (a.startsWith('😍')) {
      assert.ok(rules.clean(s, `s${encodeURIComponent(a)}`).length <= rules.max);
      continue;
    }
    say(0, a);
    say(1, b);
    assert.equal(s.hits.at(-1), hit, `${a} - ${b}`);
    rules.apply(s, -1, 'davom');
  }
  rules.apply(s, 0, '-');
  rules.apply(s, 1, '-');
  assert.equal(s.hits.at(-1), false, 'ikkalasi yozmasa hisoblanmaydi');
});

test('bitta rasm ikki qoʻl: yarmi oxirigacha yashirin, buzuq rasm olinmaydi', () => {
  const rules = KINDS.ikkirasm;
  for (let k = 0; k < 60; k++) {
    const res = play(rules, `ik${k}`, 2, (s) => {
      if (!s.over) for (const me of [0, 1]) assert.equal(rules.view(s, me).pic === null, s.phase === 'draw');
    });
    if (k < 10) same(rules, `ik${k}`, 2, res);
    assert.deepEqual(res.hows, ['first', 'first']);
  }
  const s = rules.start('ik', 2);
  for (const bad of ['', 'x', 'd9', 'd001', 'd00zzzz', 'd3300', 'd00aaaa..', 'd<b>', `d00${'aaaa'.repeat(4000)}`]) assert.equal(rules.ok(s, 0, bad), false, bad.slice(0, 20));
  assert.ok(rules.ok(s, 0, 'd') && rules.ok(s, 0, rules.pack([[3, 1, 0, 0, 1000, 700]])));
});

test('kontra: robotlar oʻyinni tugatadi, hech kim devorga kirmaydi', () => {
  const rules = KINDS.kontra;
  const { sim } = rules;
  const why = new Set();
  for (let k = 0; k < 9; k++) {
    const n = rules.sizes[k % 3];
    const s = rules.start(`kt${k}`, n);
    s.bots = [...Array(n).keys()];
    s.easy = k % 2 === 0;
    while (!s.over) {
      assert.ok(s.step < 16000, 'oʻyin choʻzilib ketdi');
      rules.apply(s);
      if (s.won) why.add(s.won.why);
      for (const m of s.men) {
        assert.ok(m.hp >= 0 && m.hp <= 100 && m.cash >= 0 && Number.isFinite(m.x + m.y + m.z + m.yaw));
        assert.ok(sim.cell(m.x, m.z) < 3, 'devor ichida');
      }
    }
    assert.equal(Math.max(...s.score), rules.WIN);
    const hows = rules.result(s);
    assert.ok(hows.every((h, i) => h === hows[i % 2]) && hows[0] !== hows[1], 'jamoa birga yutadi');
    assert.equal(hows[rules.order(s)[0]], 'first');
  }
  assert.ok(why.has('kill') && (why.has('bomb') || why.has('defuse')), [...why].join());
});

// Raund boshlangan stol: odamlar tayyor.
function fight(n = 2) {
  const rules = KINDS.kontra;
  const s = rules.start('kt', n);
  for (let i = 0; i < n; i++) rules.steer(s, i, 'k');
  while (s.phase === 'buy') rules.apply(s);
  const put = (i, x, z, yaw = 0) => Object.assign(s.men[i], { x, y: 0, z, yaw, pitch: 0 });
  const at = (i, o = {}) => {
    const m = { ...s.men[i], ...o };
    return [m.x * 100, m.y * 100, m.z * 100, m.yaw * 1000, m.pitch * 1000].map(Math.round).join();
  };
  return { rules, s, put, at, run: (k) => { for (; k > 0; k--) rules.apply(s); } };
}

test('kontra: tezlik, devor va notoʻgʻri buyruq', () => {
  const { rules, s, at, run } = fight();
  for (const bad of ['', 'x', 'p1,2,3', 'p1,2,3,4,x', 'f1,2,3', 'bbazuka', 'busp', 'g3', 'u', 'tbomba,1,2,3,4,5', 'c2', 'p999999,0,0,0,0', 'f1,0,1,2,3,4,5,-1', 'k1']) assert.equal(rules.ok(s, 0, bad), false, bad);
  const m = s.men[0];
  const z = m.z;
  run(4);
  rules.steer(s, 0, `p${at(0, { z: z - 0.24 })}`);
  assert.ok(Math.abs(m.z - (z - 0.24)) < 0.01, 'oddiy qadam');
  const fix = m.fix;
  rules.steer(s, 0, `p${at(0, { z: z - 9 })}`);
  assert.ok(Math.abs(m.z - (z - 0.24)) < 0.01 && m.fix === fix + 1, 'sakrab oʻtolmaydi');
  rules.steer(s, 0, `p${at(0, { y: 3 })}`);
  assert.equal(m.y, 0, 'ucholmaydi');
  // Toʻgʻriga yugursa, devorda toʻxtaydi
  for (let k = 0; k < 300; k++) {
    rules.apply(s);
    rules.steer(s, 0, `p${at(0, { z: m.z - 0.24 })}`);
  }
  assert.ok(rules.sim.ground(m.x, m.z, rules.sim.MAN.r - 0.04) <= m.y + 0.4, 'devorga kirmaydi');
});

test('kontra: devor ortidagi raqib joyi yuborilmaydi', () => {
  const { rules, s, put, run } = fight(4);
  put(0, 20, 40);
  put(1, 20, 3.4);
  run(12);
  assert.equal(rules.view(s, 0).men[1], null);
  assert.ok(rules.view(s, 0).men[2], 'sherik koʻrinadi');
  s.men[1].n = 1;
  rules.fire(s, 1, 1, false);
  const shot = rules.view(s, 0).events.find((e) => e[1] === 's');
  assert.ok(shot && shot.at(-1) % 400 === 0 && shot.at(-2) % 400 === 0, 'faqat taxminiy tomoni');
  put(1, 20, 36);
  run(3);
  assert.ok(rules.view(s, 0).men[1], 'roʻparada koʻrinadi');
});

test('kontra: otish, zirh, sekin internet va oʻq soni', () => {
  const { rules, s, put, at, run } = fight();
  const { sim } = rules;
  put(0, 20, 40, 0);
  put(1, 20, 35, Math.PI);
  run(3);
  const aim = (to) => {
    const [yaw, pitch] = sim.look(to[0] - s.men[0].x, to[1] - sim.MAN.eye, to[2] - s.men[0].z);
    return { yaw, pitch };
  };
  rules.steer(s, 0, `f1,0,${at(0, aim([20, 1.15, 35]))},${s.step * 10}`);
  const body = 100 - s.men[1].hp;
  assert.ok(body > 5 && body < 60, `tana ${body}`);
  assert.equal(s.men[0].mags.usp, 11);
  rules.steer(s, 0, `f2,0,${at(0)},${s.step * 10}`);
  assert.equal(s.men[0].mags.usp, 11, 'qurol tezligidan tez otib boʻlmaydi');
  run(10);
  s.men[1].hp = 100;
  s.men[0].heat = 0;
  rules.steer(s, 0, `f3,0,${at(0, aim([20, sim.MAN.head, 35]))},${s.step * 10}`);
  assert.ok(100 - s.men[1].hp > body * 2.5 || !s.men[1].alive, 'boshga tegsa kuchli');
  // Raqib yonga qochdi, lekin otgan odam uni hali eski joyida koʻrgan.
  const b = fight();
  b.put(0, 20, 40, 0);
  b.put(1, 20, 35, Math.PI);
  b.run(3);
  const saw = b.s.step;
  b.put(1, 21.5, 35, Math.PI);
  b.run(4);
  b.rules.steer(b.s, 0, `f1,0,${b.at(0, aim([20, 1.15, 35]))},${saw * 10}`);
  assert.ok(b.s.men[1].hp < 100, 'koʻrgan joyiga tegadi');
  // Yiqilsa, raund tugaydi
  b.s.men[1].hp = 1;
  b.put(1, 20, 35);
  b.run(12);
  b.s.men[0].heat = 0;
  b.rules.steer(b.s, 0, `f2,0,${b.at(0, aim([20, 1.15, 35]))},${b.s.step * 10}`);
  b.run(1);
  assert.deepEqual([b.s.men[1].alive, b.s.phase, b.s.score, b.s.kills, b.rules.view(b.s, 0).won], [false, 'show', [1, 0], [1, 0], { mine: true, why: 'kill' }]);
});

test('kontra: doʻkon, bomba qoʻyish va zararsizlantirish, tomon almashishi, chiqib ketish', () => {
  const rules = KINDS.kontra;
  const s = rules.start('kt', 2);
  rules.steer(s, 0, 'bm249');
  assert.equal(s.men[0].main, null, 'puli yetmaydi');
  s.men[0].cash = 3700;
  for (const x of ['bawp', 'bak', 'bzirh', 'bzirh']) rules.steer(s, 0, x);
  assert.deepEqual([s.men[0].main, s.men[0].vest, s.men[0].cash, s.men[0].hand], ['ak', 100, 100, 1]);
  rules.steer(s, 0, 'k');
  rules.steer(s, 1, 'k');
  const run = (k) => { for (; k > 0; k--) rules.apply(s); };
  while (s.phase === 'buy') rules.apply(s);
  rules.steer(s, 0, 'u1');
  assert.equal(s.men[0].use, false, 'faqat A yoki B da');
  const [A] = rules.sim.SITES;
  Object.assign(s.men[0], { x: A.x, z: A.z, y: rules.sim.ground(A.x, A.z) });
  run(2);
  assert.equal(rules.view(s, 0).job, 'plant');
  rules.steer(s, 0, 'u1');
  run(30);
  assert.ok(!s.bomb && rules.view(s, 0).use > 0.4);
  run(30);
  assert.ok(s.bomb && s.bomb.site === 0);
  Object.assign(s.men[0], { x: 20, z: 40, y: 0 });
  Object.assign(s.men[1], { x: A.x + 0.5, z: A.z, y: rules.sim.ground(A.x, A.z) });
  run(2);
  assert.equal(rules.view(s, 1).job, 'defuse');
  rules.steer(s, 1, 'u1');
  run(95);
  assert.deepEqual([s.won, s.score], [{ team: 1, why: 'defuse' }, [0, 1]]);
  s.q = rules.SWAP - 1;
  while (s.phase === 'show') rules.apply(s);
  assert.deepEqual([rules.sideOf(s, 0), s.men[0].main, s.men[0].cash, rules.view(s, 0).swap], [1, null, 3000, true], 'tomonlar almashdi, hisob teng');
  rules.out(s, 1);
  assert.deepEqual([rules.result(s), Boolean(s.over)], [['first', 'loser'], true]);
});

test('kontra: hamma qurol otadi, pichoq, granata, tutun, koʻr qiluvchi, aptechka', () => {
  const { sim } = KINDS.kontra;
  for (const id of Object.keys(sim.GUNS)) {
    const g = sim.GUNS[id];
    const { rules, s, put, run } = fight();
    put(0, 20, 37.5, 0);
    put(1, 20, g.reach ? 36.2 : 33.5, Math.PI);
    Object.assign(s.men[0], sim.sideArm(id) ? { side: id, hand: 0 } : id === 'pichoq' ? { hand: 2 } : { main: id, hand: 1 });
    run(2);
    s.men[0].heat = 0;
    s.men[0].pitch = sim.look(0, 1.15 - sim.MAN.eye, -4)[1];
    assert.ok(rules.fire(s, 0, 1, true), id);
    assert.ok(s.men[1].hp < 100, `${id} tegmadi`);
    assert.equal(s.men[0].mags[id], g.reach ? g.mag : g.mag - 1);
    assert.equal(rules.view(s, 1).events.find((e) => e[1] === 's')[3], id);
  }
  const { rules, s, put, at, run } = fight();
  put(0, 20, 40, 0);
  put(1, 20, 31, Math.PI);
  rules.steer(s, 0, `tgranata,${at(0)}`);
  assert.equal(s.fly.length, 0, 'bori otiladi');
  s.men[0].bag = { granata: 1, yorug: 1, tutun: 1, dori: 1 };
  rules.steer(s, 0, `tyorug,${at(0, { pitch: -0.5 })}`);
  assert.equal(rules.view(s, 1).fly[0][1], 'yorug');
  run(40);
  assert.ok(rules.view(s, 1).blind > 500, 'koʻzi qamashdi');
  put(0, 20, 40, 0);
  put(1, 20, 31, Math.PI);
  rules.steer(s, 0, `tgranata,${at(0, { pitch: -0.35 })}`);
  run(40);
  assert.ok(s.men[1].hp < 100, 'portlash yaraladi');
  s.men[1].hp = 100;
  rules.steer(s, 0, `ttutun,${at(0, { pitch: -0.3 })}`);
  run(70);
  assert.equal(s.fog.length, 1);
  const f = s.fog[0];
  put(0, f.x, f.z + 5.5);
  put(1, f.x, f.z - 5.5, Math.PI);
  run(12);
  assert.equal(rules.view(s, 0).men[1], null, 'tutun ortidagi raqib yuborilmaydi');
  s.men[0].hp = 30;
  rules.steer(s, 0, 'd');
  rules.steer(s, 0, 'd');
  assert.equal(s.men[0].hp, 90);
  // Choʻkkalagan odamning tepasidan oʻq oʻtib ketadi
  put(0, 20, 40, 0);
  put(1, 20, 36, Math.PI);
  rules.steer(s, 1, 'c1');
  assert.deepEqual([sim.body(sim.eye(s.men[0]), sim.aim(0, 0), s.men[1]), Boolean(sim.body(sim.eye(s.men[0]), sim.aim(0, 0), { ...s.men[1], low: false }))], [null, true]);
});
