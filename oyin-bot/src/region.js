// Viloyatlar. Odam roʻyxatdan tanlaydi; oldin qoʻlda yozilgan shaharlar shu yerda viloyatiga oʻtkaziladi.
const NEAR = {
  'Toshkent shahri': 'toshkent toshkentshahar toshkentsh tashkent tashkentcity toshkentshahri poytaxt chilonzor yunusobod sergeli olmazor mirzoulugbek yakkasaroy uchtepa shayxontohur yashnobod mirobod bektemir',
  'Toshkent viloyati': 'toshkentviloyati toshkentviloyat toshkentvil toshvil chirchiq olmaliq bekobod yangiyol chirchik angren almalik nurafshon ohangaron gazalkent zangiota qibray parkent boka keles',
  Andijon: 'andijon andijan asaka xonobod shahrixon qorgontepa marhamat paxtaobod',
  Buxoro: 'buxoro buxara bukhara buhara gijduvon kogon vobkent qorakol romitan shofirkon',
  'Fargʻona': 'fargona fergana ferghana qoqon kokand margilon quva rishton oltiariq quvasoy beshariq bogdod',
  Jizzax: 'jizzax jizzakh djizak zomin gallaorol dostlik paxtakor',
  Namangan: 'namangan chust pop kosonsoy chortoq uchqorgon toraqorgon uychi',
  Navoiy: 'navoiy navoi zarafshon uchquduq nurota karmana qiziltepa',
  'Qashqadaryo': 'qashqadaryo kashkadarya qarshi karshi shahrisabz kitob guzor koson muborak kasbi chiroqchi yakkabog dehqonobod',
  Samarqand: 'samarqand samarkand kattaqorgon urgut bulungur ishtixon payariq jomboy toyloq pastdargom',
  Sirdaryo: 'sirdaryo guliston yangiyer shirin sardoba boyovut xovos',
  Surxondaryo: 'surxondaryo surkhandarya termiz termez denov sherobod boysun shorchi jarqorgon sariosiyo qumqorgon',
  Xorazm: 'xorazm khorezm urganch urgench xiva khiva hazorasp gurlan shovot xonqa bogot yangiariq qoshkopir',
  'Qoraqalpogʻiston': 'qoraqalpogiston karakalpakstan nukus qongirot moynoq xojayli beruniy tortkol chimboy ellikqala',
  'Boshqa davlat': 'rossiya russia moskva moscow piter qozogiston kazakhstan almata olmaota qirgiziston osh tojikiston dushanbe turkiya istanbul stambul germaniya koreya korea seul usa aqsh dubay boshqadavlat chetel',
};
const LIST = Object.keys(NEAR);
const CYR = { а: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', қ: 'q', л: 'l', м: 'm', н: 'n', о: 'o', ў: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ҳ: 'h', ц: 's', ч: 'ch', ш: 'sh', ъ: '', ь: '', ы: 'i', э: 'e', ю: 'yu', я: 'ya' };
const plain = (text) => text.toLowerCase().replace(/[а-яғқўҳ]/g, (c) => CYR[c] ?? c).replace(/[^a-z ,.\-]/g, '');
const tight = (text) => plain(text).replace(/[^a-z]/g, '');
const WORDS = new Map(LIST.flatMap((name) => [tight(name), ...NEAR[name].split(' ')].map((w) => [w, name])));

// "Toshkent shahar", "г. Чирчик", "Andijon viloyati, Asaka" -> viloyat nomi. Tanilmasa null.
function find(text) {
  if (!text) return null;
  const whole = tight(String(text));
  if (WORDS.has(whole)) return WORDS.get(whole);
  const known = plain(String(text)).split(/[ ,.\-]+/).map((w) => WORDS.get(w)).filter(Boolean);
  if (/vil/.test(whole) && known[0] === 'Toshkent shahri') return known.find((x) => x !== known[0]) || 'Toshkent viloyati';
  return known.find((x) => x !== 'Toshkent shahri') || known[0] || null;
}

module.exports = { LIST, find };
