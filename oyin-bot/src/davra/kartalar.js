// "Haqiqat yoki jasorat" kartalari.
// HAQIQAT: [savol, 4 javob] - javob beradigan odam oʻziniki bilan mosini tanlaydi.
// JASORAT: 4 vaziyat, har birida [matn, uch emoji] - 12 emojidan uchtasi bilan koʻrsatiladi.
const HAQIQAT = [
  ['Bo‘sh kuningizda birinchi nima qilasiz?', 'Uxlayman', 'Doʻstlar bilan chiqaman', 'Telefon oʻynayman', 'Oilam bilan boʻlaman'],
  ['Qoʻlingizga 100 million soʻm tushsa?', 'Sayohatga ketaman', 'Mashina olaman', 'Yigʻib qoʻyaman', 'Yaqinlarimga beraman'],
  ['Nimadan koʻproq qoʻrqasiz?', 'Balandlikdan', 'Ilondan', 'Qorongʻidan', 'Imtihondan'],
  ['Qaysi taomdan voz kecholmaysiz?', 'Palov', 'Somsa', 'Lagʻmon', 'Shashlik'],
  ['Xafa boʻlsangiz nima qilasiz?', 'Jim yuraman', 'Doʻstimga aytaman', 'Musiqa eshitaman', 'Ovqat yeyman'],
  ['Ertalab uygʻonish sizga qanday?', 'Oson, oʻzim turaman', 'Beshta budilnik kerak', 'Kimdir turgʻizadi', 'Tushgacha uxlayman'],
  ['Qaysi superkuchni tanlaysiz?', 'Uchish', 'Koʻrinmas boʻlish', 'Fikrni oʻqish', 'Vaqtni toʻxtatish'],
  ['Birinchi uchrashuv qayerda boʻlsin?', 'Kafeda', 'Bogʻda sayr', 'Kinoda', 'Choyxonada'],
  ['Odamda birinchi nimaga eʼtibor berasiz?', 'Koʻziga', 'Kulgisiga', 'Gapirishiga', 'Kiyimiga'],
  ['Telefoningiz quvvati odatda qancha?', 'Doim toʻla', 'Yarmida', '10 foizda', 'Oʻchib qolgan'],
  ['Toʻyda siz kimsiz?', 'Doim raqsda', 'Ovqat atrofida', 'Suratga oluvchi', 'Tezroq uyga ketadigan'],
  ['Qaysi faslni yaxshi koʻrasiz?', 'Bahor', 'Yoz', 'Kuz', 'Qish'],
  ['Sirni qancha saqlay olasiz?', 'Umrbod', 'Bir hafta', 'Bir kun', 'Eng yaqinimga aytib qoʻyaman'],
  ['Yoʻlda pul topib oldingiz. Nima qilasiz?', 'Egasini qidiraman', 'Xayriya qilaman', 'Olib qoʻyaman', 'Tegmayman'],
  ['Qaysi ishni eng yomon koʻrasiz?', 'Idish yuvish', 'Kiyim dazmollash', 'Erta turish', 'Navbat kutish'],
  ['Kechikkanda nima deysiz?', 'Rostini aytaman', '«Yoʻldaman» deyman', 'Tirbandlik deyman', 'Men kechikmayman'],
  ['Qaysi hayvonni uyda boqardingiz?', 'Mushuk', 'It', 'Toʻti', 'Hech qaysi'],
  ['Kimga koʻproq oʻxshaysiz?', 'Onamga', 'Otamga', 'Bobo-buvimga', 'Hech kimga'],
  ['Oʻyinda yutqazsangiz?', 'Yana oʻynayman', 'Biroz jahlim chiqadi', 'Kulib qoʻyaman', 'Omad yoʻq deyman'],
  ['Orzuingizdagi uy qayerda?', 'Togʻda', 'Dengiz boʻyida', 'Shahar markazida', 'Qishloqda'],
  ['Kunda telefonda qancha oʻtirasiz?', '2 soatdan kam', '2-4 soat', '5-7 soat', 'Sanashga qoʻrqaman'],
  ['Kechasi soat 3 da nima qilasiz?', 'Uxlayapman', 'Video koʻraman', 'Muzlatkich oldidaman', 'Oʻylab yotaman'],
  ['Xabarga qanday javob berasiz?', 'Darrov', 'Bir soatda', 'Ertasiga', 'Oʻqib, unutib qoʻyaman'],
  ['Qaysi filmni tanlaysiz?', 'Kulgili', 'Qoʻrqinchli', 'Muhabbat haqida', 'Jangari'],
  ['Choyni qanday ichasiz?', 'Koʻk choy', 'Qora choy', 'Limon bilan', 'Choy ichmayman'],
  ['Maktabda qanday edingiz?', 'Aʼlochi', 'Oʻrtacha', 'Shoʻx', 'Koʻrinmaydigan'],
  ['Birov sizga baqirsa?', 'Men ham baqiraman', 'Jim turaman', 'Kulib yuboraman', 'Chiqib ketaman'],
  ['Kiyimni qanday tanlaysiz?', 'Bir soat oʻylab', 'Qoʻlga ilingani', 'Kechqurun tayyorlab', 'Doim bir xil'],
  ['Sizni nima tez kuldiradi?', 'Doʻstlarimning gapi', 'Qisqa videolar', 'Oʻz xatolarim', 'Bolalar'],
  ['Qaysi sovgʻa yoqadi?', 'Gul yoki shirinlik', 'Pul', 'Qoʻlda qilingan narsa', 'Kutilmagan syurpriz'],
  ['Yoʻlda adashsangiz?', 'Xaritaga qarayman', 'Odamlardan soʻrayman', 'Taksi chaqiraman', 'Yuraveraman, topaman'],
  ['Muhabbat qayerdan boshlanadi?', 'Bir qarashdan', 'Doʻstlikdan', 'Suhbatdan', 'Vaqt koʻrsatadi'],
];

const JASORAT = [
  [['Darsga kechikkan oʻquvchi', '⏰🏃🏫'], ['Dietada muzlatkich ochgan odam', '🥗🌙🍰'], ['Toʻyda birinchi raqsga tushgan amaki', '💃🎉👴'], ['Telefoni suvga tushgan odam', '📱💦😱']],
  [['Cho‘milayotganda suv o‘chdi', '🚿🧼😡'], ['Bozorda savdolashayotgan buvi', '👵🍅💰'], ['Samolyotda qoʻrqib oʻtirgan yoʻlovchi', '✈️😰🙏'], ['Mashina haydashni oʻrganayotgan odam', '🚗🚧😅']],
  [['Mushukni choʻmiltirish', '🐱🛁🙀'], ['Birinchi marta osh damlash', '🍚🔥👨‍🍳'], ['Tugʻilgan kunda sham puflash', '🎂🕯️🎈'], ['Tish shifokoriga borish', '🦷💉😖']],
  [['Futbolda penalti oʻtkazib yuborgan oʻyinchi', '⚽🥅😭'], ['Baliq ovida uxlab qolish', '🎣🐟😴'], ['Qorda sirgʻanib yiqilish', '❄️⛸️🤕'], ['Kinoda popkorn toʻkib yuborish', '🎬🍿🙈']],
  [['Sevgi izhor qilayotgan yigit', '❤️🌹😳'], ['Imtihondan oldingi kecha', '📚☕🌃'], ['Yomgʻirda soyabonsiz qolish', '🌧️☂️🥶'], ['Lotereyada yutgan odam', '🎟️🤑🥳']],
  [['Itdan qochayotgan pochtachi', '🐕📬🏃'], ['Achchiq qalampir yegan odam', '🌶️🥵🥛'], ['Kosmosga uchgan sayohatchi', '🚀🌕👨‍🚀'], ['Karaokeda qoʻshiq aytish', '🎤🎶🙉']],
  [['Kasal boʻlib yotish', '🤒🛏️💊'], ['Dengizda dam olish', '🏖️🌊😎'], ['Chaqaloqni uxlatish', '👶🍼🤫'], ['Uyda taʼmir', '🔨🎨🏠']],
  [['Sartaroshda soch buzilishi', '✂️💇😫'], ['Asalari uyasiga tegib ketish', '🐝🍯😵'], ['Togʻ choʻqqisiga chiqish', '⛰️🥾🚩'], ['Pishirgan tort kuyib qoldi', '🍰🔥🧯']],
  [['Yangi yil kechasi', '🎄🎅🎁'], ['Sehrgar tomoshasi', '🎩🐇🪄'], ['Qoʻrqinchli film koʻrish', '👻📺😨'], ['Uchrashuvga kech qolish', '⌚🥀😠']],
  [['Sport zalidagi birinchi kun', '🏋️💪😩'], ['Kompyuter oʻyinida yutqazish', '🎮💀🤬'], ['Choʻlda tuya minish', '🐪🏜️☀️'], ['Yoʻlda gʻildirak yorilishi', '🚙🛞🔧']],
  [['Qoʻshni kechasi drel ishlatdi', '🌛🔊😤'], ['Maosh kuni', '💵🛍️🤩'], ['Kiyim bozorida soatlab yurish', '👗👠🥱'], ['Osmonda sharda uchish', '🎈☁️🤗']],
  [['Hovlida qoʻy qochib ketdi', '🐑💨🏃'], ['Metroda uxlab, bekatdan oʻtib ketish', '🚇😴🤦'], ['Eng katta tarvuzni koʻtarish', '🍉💪🥵'], ['Oʻqituvchi telefonni olib qoʻydi', '👩‍🏫📱😢']],
].map((set) => set.map(([text, emoji]) => [text.replace(/‘/g, 'ʻ'), [...new Intl.Segmenter('uz', { granularity: 'grapheme' }).segment(emoji)].map((x) => x.segment)]));

module.exports = { HAQIQAT: HAQIQAT.map(([q, ...a]) => [q.replace(/‘/g, 'ʻ'), ...a]), JASORAT };
