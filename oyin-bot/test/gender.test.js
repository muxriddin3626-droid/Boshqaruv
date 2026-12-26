// Anketasiz odamning jinsi: figura yoki ismdan.
const test = require('node:test');
const assert = require('node:assert');
const { byName, isGirl, figure } = require('../src/gender');

test('qizlar ismi har xil yozilsa ham taniladi', () => {
  for (const n of ['Malika', 'МАЛИКА', 'Malikaaa 🌹', 'Дилноза', 'Dilnozaxon', "Ug'iloy", 'Шаҳзода', 'Shaxzoda', 'Zulfiya Karimova', 'Oygul', 'Gulnoraxon', '𝓜𝓪𝓭𝓲𝓷𝓪', 'Sevara❤️', 'Mohinurbonu', 'Hayot 👸'])
    assert.equal(byName(n), 'f', n);
});

test('yigitlar va nomaʼlum ismlar qiz deb olinmaydi', () => {
  for (const n of ['Aziz', 'Shahzod', "G'ulom", 'Гулом', 'Gulomjon', 'Mustafo', 'Dilshod', 'Dilmurod', 'Jasur', 'Muxriddin', 'Karimov', 'Boy', 'Ulugboy', 'Eldor', 'Nurbek', 'Islom', 'Azizbek', 'Komil', 'Kamol', 'Farid', 'Oʻyinchi', 'U5', '', '♥', 'Umid', 'Xurshid', 'Olim', 'Nur', 'Anvar', 'Hamza', 'Abdulla', 'Oybek', 'Tohirjon', 'Zafar 🌹'])
    assert.equal(byName(n), null, n);
});

test('anketa va figura ismdan ustun', () => {
  assert.ok(isGirl({ name: 'U1', figure: 'f' }));
  assert.ok(isGirl({ name: 'Malika' }));
  assert.ok(!isGirl({ name: 'Malika', gender: 'm' }));
  assert.ok(!isGirl({ name: 'Malika', figure: 'm' }));
  assert.ok(isGirl({ name: 'Aziz', gender: 'f', figure: 'm' }));
  assert.deepEqual([figure({ name: 'Malika' }), figure({ name: 'Aziz' }), figure({ name: 'x', gender: 'f', figure: 'm' })], ['f', 'm', 'm']);
});
