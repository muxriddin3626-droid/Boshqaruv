// "Harflardan so'z" lug'ati: 3-7 harfli oddiy so'zlar. oʻ, gʻ, sh, ch - bitta harf hisoblanadi (besh.js dagi code).
const { code } = require('./besh');
const { LIST } = require('./sozlar');
const { TOPICS } = require('./besh');

const TEXT = `
ona ota aka uka opa singil bola bobo buvi kelin kuyov oila odam inson ayol erkak yigit qiz oʻgʻil doʻst oʻrtoq qoʻshni mehmon ustoz shogird bolalar doʻstlar
non osh palov somsa manti shoʻrva norin chuchvara kabob qatiq sut qaymoq saryogʻ pishloq tuxum asal shakar tuz choy qahva kofe suv sharbat murabbo holva konfet tort patir kulcha xamir un guruch mosh loviya noʻxat bugʻdoy arpa zira murch sirka ziravor taom ovqat goʻsht baliq tovuq kolbasa salat shivit rayhon sumalak navvot muz
olma anor uzum nok oʻrik gilos olcha shaftoli behi anjir xurmo limon banan mandarin apelsin ananas qovun tarvuz qulupnay malina tut jiyda yongʻoq pista bodom meva sabzavot sabzi piyoz karam kartoshka pomidor bodring turp sholgʻom lavlagi qalampir baqlajon qovoq sarimsoq danak urugʻ
it mushuk ot sigir buzoq echki uloq qoʻy qoʻzi tuya eshak xoʻroz joʻja oʻrdak gʻoz kurka kaptar chumchuq qargʻa laylak burgut lochin boyoʻgʻli toʻti bulbul qaldirgʻoch ari asalari chumoli kapalak pashsha chivin ninachi oʻrgimchak ilon toshbaqa qurbaqa kaltakesak timsoh sher yoʻlbars arslon ayiq boʻri tulki quyon olmaxon tipratikan sichqon kalamush fil jirafa maymun kiyik ohu delfin kit akula qush parranda hayvon qurt qanot dum shox tumshuq pat jun
quyosh oy yulduz osmon yer tuproq qum tosh togʻ tepa qir adir vodiy choʻl sahro dasht oʻrmon daraxt barg shox ildiz gul lola atirgul rayhon chinor terak tol archa maysa oʻt oʻtloq bogʻ bogʻbon dala daryo koʻl dengiz okean soy buloq ariq anhor hovuz quduq orol qirgʻoq toʻlqin yomgʻir qor doʻl shudring shamol boʻron bulut tuman chaqmoq momaqaldiroq kamalak havo iqlim olov oʻt tutun kul issiq sovuq bahor yoz kuz qish fasl tabiat
kun tun tong tush oqshom kecha bugun erta indin hozir avval keyin soat daqiqa hafta oy yil asr vaqt zamon dushanba seshanba juma shanba yakshanba bayram navroʻz toʻy
uy xona eshik deraza oyna devor tom shift pol zina hovli darvoza ayvon oshxona hammom bino imorat gʻisht taxta ustun kalit qulf stol stul kursi divan karavot shkaf javon gilam palos parda koʻrpa koʻrpacha yostiq choyshab sochiq lampa chiroq sham gugurt soat koʻzgu rasm surat ramka gul idish kosa piyola lagan likop tovoq qozon choynak qoshiq sanchqi pichoq oʻqlov elak chelak supurgi sovun taroq igna ip qaychi tugma dazmol televizor radio telefon sumka savat quti qop xalta sandiq beshik arava narvon bolta arra bolgʻa mix ketmon belkurak oʻroq
kiyim koʻylak shim yubka palto kurtka kamzul chopon doʻppi shapka qalpoq roʻmol sharf paypoq etik tufli kovush shippak kalish poyabzal kamar qoʻlqop choʻntak yoqa yeng libos atlas adras ipak paxta jun mato gazlama uzuk zirak marjon bilaguzuk taqinchoq toj atir upa lak
bosh soch yuz peshona qosh kiprik koʻz quloq burun ogʻiz lab til tish iyak boʻyin yelka qoʻl tirsak kaft barmoq tirnoq koʻkrak qorin bel orqa oyoq tizza tovon yurak jigar suyak qon teri tana gavda miya nafas ovoz soqol moʻylov
maktab sinf dars daftar kitob qalam ruchka oʻchirgich doska boʻr parta savol javob baho oʻqituvchi talaba oʻquvchi bilim fan ilm hisob son raqam harf soʻz gap matn sheʼr ertak hikoya doston roman lugʻat xarita imtihon ota kutubxona gazeta jurnal xat qogʻoz varaq sahifa muqova qoida mashq vazifa rasm chizma boʻyoq
rang oq qora qizil yashil sariq koʻk pushti jigarrang kulrang binafsha zangori
shahar qishloq koʻcha yoʻl koʻprik bozor doʻkon mahalla maydon bogʻ masjid minora saroy qasr teatr kino muzey bekat stansiya aeroport vokzal davlat poytaxt viloyat tuman chegara dunyo olam makon joy manzil markaz
mashina avtobus poyezd samolyot kema qayiq velosiped mototsikl taksi tramvay raketa gʻildirak rul motor yoʻlovchi haydovchi chipta safar sayohat
ish mehnat kasb usta oshpaz shifokor hamshira tabib duradgor tikuvchi sotuvchi savdogar dehqon choʻpon ovchi baliqchi quruvchi rassom qoʻshiqchi raqqosa shoir yozuvchi olim askar sardor podshoh shoh malika vazir qozi elchi qahramon pahlavon botir
pul tanga soʻm narx savdo foyda zarar qarz boylik oltin kumush temir mis olmos marvarid gavhar xazina
kuy qoʻshiq raqs dutor rubob doira nay tanbur gitara karnay surnay musiqa sahna parda oʻyin oʻyinchoq qoʻgʻirchoq toʻp koptok varrak shaxmat shashka sport futbol gol kurash yugurish poyga sovrin medal gʻalaba gʻolib jamoa hakam
sevgi muhabbat mehr oshiq yor visol orzu umid niyat armon baxt omad quvonch shodlik kulgi tabassum yigʻi gʻam alam dard qaygʻu qoʻrquv hayrat gʻazab nafrat rashk uyat gʻurur sabr shukur rahmat salom xayr duo tilak hurmat ishonch vafo sadoqat xiyonat sir yolgʻon rost haqiqat adolat erk ozodlik tinchlik urush doʻstlik hayot umr oʻlim taqdir qismat xotira xayol fikr aql hush ong tush uyqu
sifat katta kichik uzun qisqa keng tor baland past ogʻir yengil qalin yupqa yangi eski yosh qari boy kambagʻal kuchli zaif tez sekin oson qiyin yaxshi yomon chiroyli xunuk goʻzal shirin achchiq nordon shoʻr toʻla boʻsh toza iflos quruq hoʻl oʻtkir toʻmtoq yumshoq qattiq silliq dono nodon aqlli ahmoq mard qoʻrqoq saxiy baxil rostgoʻy odobli halol mehribon chaqqon dangasa sogʻlom kasal och toʻq
bir ikki uch toʻrt besh olti yetti sakkiz toʻqqiz oʻn yigirma oʻttiz qirq ellik oltmish yetmish sakson toʻqson yuz ming yarim chorak juft toq
men sen biz siz ular kim nima qani qachon qancha qanday nega nechta bu shu hamma barcha hech har faqat balki albatta mana ana
kel ket bor tur oʻtir yot yur yugur chop sakra uch suz tush chiq kir och yop ol ber qoʻy tut ushla tashla ot tort it sur kes tik yoz oʻqi chiz soʻra ayt gapir kul yigʻla qara koʻr eshit tingla oʻyla bil unut esla sev kut izla top yoʻqot yasa qur buz yuv art supur tara kiy yech ye ich pishir qovur yoq oʻchir oʻyna boshla tugat sot olish berish kelish ketish borish yozish chizish kulish sevish bilish oʻqish koʻrish turish yurish uchish suzish tushish chiqish kirish ochish yopish qoʻyish tutish otish tortish surish kesish tikish soʻrash aytish qarash kutish topish yasash qurish buzish yuvish kiyish yeyish ichish yonish oʻsish pishish sotish
narsa ish hol tur xil yon tomon taraf oʻrta ust ost old orqa ich tash uch chet burchak doira aylana chiziq nuqta belgi iz soya nur yorugʻ qorongʻi shovqin tovush hid taʼm maza rangli nom ism laqab yosh umr boshliq rais xalq millat vatan yurt el bayroq gerb madhiya qonun haq huquq burch vaʼda shart bahs janjal kelishuv xabar yangilik savol gumon guvoh ayb jazo jinoyat oʻgʻri
kasal dori shifo ukol yara ogʻriq isitma yoʻtal gripp tabletka
olmazor olmali gulzor gulchi guldasta oshxona choyxona novvoy qassob sartarosh soatsoz temirchi oʻrmonchi baliq dorixona kitobxon bilimdon odamlar bolakay singlim onajon otajon dadam ayam xola amma amaki togʻa jiyan nabira qaynona qaynota kundosh
alifbo bayon dalil daraja daromad diqqat eʼlon falak farzand gavjum gulxan hasad hazil hosil idrok ijod ilhom imkon inoyat iroda islom jahon jasur jarayon kafolat kamon kamol karvon kemachi kengash kiprik lahza latif libos loyiha lozim madad mahorat manba maqol maqsad mardlik marta mavsum mazmun meros mezon milya minbar misol moviy mudom muhim murod nafis namuna nasib nasihat nazar nishon nola obod odat ogoh ohang oqil orom oson oxir paydo qadam qadr qalb qaror qator qimmat qodir qoya rahbar ravon rivoj roʻy ruxsat saboq sado sabab salqin samara sanam sanoq saodat sarson sanat sara shaxs shior siyoh sokin somon suhbat sulton tajriba talab tamom tanlov taqvim taraf tarix tartib tashvish toat toqat tola tomchi topshiriq toshqin tuhfa tugun umum unum vaqti xafa xalos xandon xazon xilma xizmat xotin xulosa yakka yakun yoʻriq zafar zamin zarra zarif ziyo zoʻr zumrad
aroma mars mart april may iyun iyul avgust aprel fevral yanvar oktabr noyabr dekabr sentabr
bino olimp motam monolog matal moda molni norma nota natija narkoz nutq nota nihol nimcha nosoz nozik oltinchi osiyo olis onlar onalar olmalar tomir tilla tilim tilak tikan timsol tiniq tirik toʻplam tole toliq tonna toshli tanish taroq tarnov taxt tarmoq tamaki talaba taklif tabrik tovar toʻda karam kamar karta karton katak kalta kamon kamtar kanal kapa karavon karra kasr katta kino kirim kiril koson kolonna komil korxona kosmos lakan lager lampa laqma lavha lentа lift lim litr lochin lola lotin maʼno magnit maktub malham mamnun manfaat maorif marmar mashhur masala maslahat massa metro metr milliy mina model mol mola moloq mor moshina muallim mulk murabbiy musobaqa muqim nabot nahot namat namoz nard narda nasl natura nayza noil noib nokas noma nomli norin noz
oroqchi oqim oqlik oqsoq oqova olqish olov omon omonat ombor ochiq ochkoʻz ortiq orzu oshna oshiq otliq otash ovora ovul oyat oylik ozoda ozgina orol ora orom orik oriq oroq
baraka barno baror basta batan badal badan baland balo baliq bandi banda barkash barkamol bari bargi bayon bemor bekor bekat beka benuqson biror birov bilak bilan bitim boqiy bola bolga boshoq bosma bosim botqoq botir bozor boyliq bulbul buloq burch burama burun butun buyuk buyum buyruq boʻlim boʻlak
qabul qadoq qafas qalay qalqon qamoq qamish qand qanot qaram qarindosh qarmoq qarsak qarta qashqa qator qayir qayin qaysar qayta qaymoq qaysi qazi qazilma qiymat qilich qilqalam qimiz qirra qirol qirolicha qissa qoʻngʻiroq qoʻshin qoʻshma qobiq qobil qoplon qorboboy qorovul qora qovurma qozoq qubba qudrat qulay qulog qulun quti quvur quvnoq quyma quyi quyuq
salomat samo sakrash sakkiz saman sanoat sandal santimetr saroy sarmoya sariq sarob satr savat savob savlat sayr sayyoh sayyora sayil semiz seriya sersuv sevinch sikl simob sim singan siniq sinov sirli sirop sirt sinfdosh soat sogʻin soha sohil solim soliq somsa sonli soqov soqchi sovgʻa sovuqlik sovun sozanda sozlash soʻroq suhbat sumbat sunʼiy supa surma surov suv suvchi suyuq suzma
yakka yaltiroq yalpiz yamoq yangi yanoq yaproq yara yaratish yarim yasama yashash yashin yashil yaylov yaqin yelim yelpigʻich yetim yetakchi yigʻin yigit yirik yirtqich yolgʻiz yomon yonma yondosh yopiq yordam yorliq yosh yoqut yulduz yumaloq yumor yumush yutuq yuk yuksak yurish yuza yoʻl yoʻlak yoʻldosh yoʻqlik
shakl shamol shaharlik shahzoda sharaf sharq sharshara shart shaxsiy sherik shimol shirin shisha shoda shogird sholi shona shox shoshma shubha shovqin shijoat
chaman chanqoq chaqaloq chaqir charx charos charm chegara chevar chiroy chirogʻ chilla chinni chilim chinor chopar chorva chorraha chorsu chok choʻl choʻmich chuqur chumoli
mard maʼlum marosim masofa mayiz mayin mayda mayda mashaqqat meʼyor mayor maral marka marjon matras mato malla malol mahal mahbub mahkam mohir moy moybop moslama mos modda moʻjiza muloyim muzlik muzqaymoq mushak musht mushtlash
gavhar garov gilos guldor guldon gulim gulla gulla gumbaz guruh guruch gurung goʻdak goʻsht goʻzal
dala dalda damla daraxt dard dastak dasta dastur dastxat dastlab davra davo daxl dilbar dildor dilkash dilrabo dimogʻ dinor doim domla don dona dor dorboz doston dovon dovul dugona dumaloq durdona dutor doʻlana
elat elak ekin ekran ellik emas epchil erka erkin ertalab eshik etak etik
zamon zamonaviy zanjir zargar zarur zavod zavq zehn zilzila zina zira ziyrak ziyofat zukko zulm
fabrika farq farosat fasl fayz fidoyi film fil fonar forma foiz
harakat haroba harorat havas havza hayit hayot haykal hamroh hamyon hovur hokim holat hujjat hunar husn hikmat himoya hilol
ikkov ilgari ilgak ilgʻor imlo imzo ingichka inobat intiq ipak ishchi ishtirok issiqlik istak istiqlol iltimos
jajji jamoat jangchi jang jar jarroh javob javohir jiddiy jigar jilgʻa jilo jihoz joʻr joʻnash
kabutar kamin kech kechki kelajak kelgusi kemtik kesak kiraver kishi kiyik koson koʻcha koʻchat koʻmir koʻmak koʻngil koʻpik koʻplik koʻrgazma koʻrkam kulol kumush kunduz kungaboqar kundalik kurka kurash kuyov kuz kuzgi kuch kuchuk
lagan lahja latifa layoqat likopcha loy loyqa lab
ukki uloq umumiy undov unvon urf urfodat uslub usta ustun uzoq uzum uzuq uzil uvol uyali uygʻoq
vafodor vals vasvos vitamin vodorod vorislik voris voqea vohid
xalqaro xalta xamir xas xashak xatar xato xirmon xol xola xolis xom xordiq xorij xonadon xonim xursand xushboʻy xushxabar
tabib tagiga tajang tal talon tana tandir tansiq tantana tanga tanho tanish taqa taqsimot taram tarjima tarozi tasvir tayoq tayyor tekis telba tepalik ter terim termos teskari tezlik tilsim timqora tinim tirgak tishli toʻgʻri toʻkin toʻlin toʻlov toʻqima toʻrva toʻsiq tola tong topqir toshkoʻmir tovus tuman turna turmush tuyoq tuzli tuzoq tuxum
narvon nari narsa natija navo navbat navqiron nay nayrang nishona niqob nodir nomzod nomus norasida nur nurli nusxa`;
// Noto'g'ri yoki shubhali yozuvlar o'yinga tushmasin.
const BAD = new Set('ota-ona bolga chirogʻ gulim kiril kiraver lakan laqma lentа lim milya molni molti moloq mor noil nokas orik oroq qayir qulog solim tagiga tal timqora uzil vaqti xilma koson olimp batan bargi boyliq gurung mudom qarta'.split(' '));
const LETTERS = /^[abdefghijklmnopqrstuvxyzOGSC]+$/;
const WORDS = [...new Set([...TEXT.split(/\s+/), ...LIST.map((x) => x.word), ...TOPICS.flatMap(([, list]) => list)]
  .filter((w) => w && !BAD.has(w)).map(code).filter((w) => LETTERS.test(w) && w.length >= 3 && w.length <= 7))];

const count = (w) => [...w].reduce((m, c) => m.set(c, (m.get(c) || 0) + 1), new Map());
function inside(word, letters) {
  const have = count(letters);
  return [...count(word)].every(([c, n]) => (have.get(c) || 0) >= n);
}
// Uzun so'z harflaridan kamida 10 ta so'z chiqsa, o'yinga yaraydi. Bir xil harfli so'zlar bitta hisoblanadi.
const PUZZLES = [];
const seen = new Set();
for (const w of WORDS) {
  const letters = [...w].sort().join('');
  if (w.length < 6 || seen.has(letters)) continue;
  seen.add(letters);
  const words = WORDS.filter((x) => inside(x, w));
  if (words.length >= 10) PUZZLES.push({ letters, words });
}
module.exports = { WORDS, PUZZLES, inside };
