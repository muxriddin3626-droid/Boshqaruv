// Anketasi yo'q odam qizmi yoki yigitmi: avval anketadagi jins, keyin o'zi tanlagan 👧/👦 figura, keyin ismi.
// Ismdan faqat aniq qizlar ismi taniladi, shubhali ismga (Nur, Oydin...) hukm chiqarilmaydi.
const CYR = {
  а: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', қ: 'q', л: 'l', м: 'm', н: 'n', о: 'o', ў: 'o',
  п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ҳ: 'h', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya',
};
// Kirill/lotin, x/h, q/k, apostrof va cho'zilgan harflar (Malikaaa) farq qilmasin.
const plain = (text) =>
  text.normalize('NFKC').toLowerCase().replace(/['`ʻʼ‘’]/g, '').replace(/[а-яёғқўҳ]/g, (c) => CYR[c] ?? c)
    .replace(/x/g, 'h').replace(/q/g, 'k').replace(/(\p{L})\1+/gu, '$1');

const GIRLS = new Set(plain(`
  Adiba Adolat Afsona Alina Alisa Amina Anastasiya Angelina Anna Anora Asal Asila Asma Aziza Bahor Barchinoy Barno Bahora Charos Diana Dilafruz Dilbar Dildora Dilfuza
  Dilnavoz Dilnora Dilnoza Dilobar Dilorom Dilrabo Dilshoda Dilzoda Durdona Ekaterina Elena Elvira Elmira Ezoza Farangiz Farida Farzona Fotima Feruza Firuza
  Gavhar Guli Gulasal Gulbahor Gulchehra Gulchiroy Gulhayo Gulhumor Guljahon Gullola Gulnora Gulnoza Gulruh Gulrux Gulsanam Gulshan Gulshoda Gulsum Gulzoda Gulandom
  Hadicha Hilola Hulkar Hurshida Iroda Irina Jamila Jasmina Kamila Kamola Karima Karina Komila Kristina Lobar Laylo Layli Leyla Lola Lobar Madina Mahliyo Mahbuba
  Malika Malohat Manzura Mariya Marjona Maftuna Maryam Masuda Mavluda Maxfuza Mohichehra Mohigul Mohinur Mohira Mohlaroyim Mohlaroy Mubina Mukaddas Mukarram Muattar
  Muhabbat Muhayyo Munira Munisa Muniraxon Muslima Muyassar Mushtariy Nafisa Nargiz Nargiza Nasiba Natasha Nataliya Nazokat Nazira Nigina Nigora Nihola Nilufar
  Nodira Nozima Nozanin Noila Oisha Oksana Olga Omina Oydina Oygul Oysha Oyshaxon Ozoda Parizod Parvina Ra'no Rano Rayhona Raykhona Robiya Roziya Ruhshona Ruxsora
  Sabina Sabrina Sabohat Sadoqat Safiya Saida Sanobar Saodat Sarvinoz Setora Sevara Sevinch Shahnoza Shahrizoda Shahlo Shahzoda Shaxina Shahribonu Shodiya Shoira
  Shohida Shohsanam Sitora Soliha Sojida Sumayya Surayyo Svetlana Tabassum Tahmina Tatyana Tursunoy Umida Ug'iloy Vazira Viktoriya Visola Xadicha Xonzoda Yulduz
  Dilnoz Fatima Gulnoz Kumush Marvarid Nargis Nozli Sadaf Shabnam Shahnoz Yasmin Yasmina Zuhro
  Yulduzxon Yuliya Zamira Zarifa Zarina Zebo Zebiniso Ziyoda Zilola Zuhra Zulayho Zulfiya Zulxumor Zumrad
`).split(/\s+/).filter(Boolean));
const ENDS = /(.gul|niso|nisa|bonu|honim|poshsha|begoyim|(ov|ev)a|ovna|evna|kizi)$/;
const EMOJI = /[👧👩👸🧕💅]/u;

function byName(name = '') {
  for (const word of plain(name).split(/[^\p{L}]+/u)) {
    if (GIRLS.has(word) || GIRLS.has(word.replace(/(hon|jon|oy|bonu)$/, '')) || (word.length > 5 && ENDS.test(word))) return 'f';
  }
  return EMOJI.test(name) ? 'f' : null;
}

const of = (u) => u.gender || u.figure || byName(u.name);
const isGirl = (u) => Boolean(u) && of(u) === 'f';
// Rasm o'rnidagi odamcha: o'zi yozgan ismi qizlarniki bo'lsa qizcha, bo'lmasa anketadagi jinsi. To'lov va qidiruvga ta'sir qilmaydi.
const drawn = (u) => (((u.named && byName(u.name)) || of(u)) === 'f' ? 'f' : 'm');
// Doskada chiqadigan odamcha: o'zi 👧/👦 tanlagan bo'lsa, o'shanisi birinchi.
const figure = (u) => u.figure || drawn(u);

module.exports = { byName, isGirl, drawn, figure };
