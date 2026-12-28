# O'yin boti

Shaxmat, shashka, nardi, durak, domino, dengiz jangi, to'rtta va besh qator o'yinchilarini onlayn uchrashtiradigan Telegram bot. O'yin
Telegram ichida ochiladigan doskada (Mini App) jonli o'ynaladi, xohlaganlar esa
bir-biri bilan tanishadi.


**Tanishuv ilovasi** (`/app/love`, bot menyusidagi «💘 Tanishuv» tugmasi): anketa, suriladigan
kartalar, matchlar, suhbatlar, efir, o'yin va profil. Server qismi `src/love.js`, ko'rinishi
`public/love*`. Telegram ID va username ilovaga berilmaydi, suhbat faqat o'zaro ❤️ dan keyin.

## Imkoniyatlar

- **♟ Shaxmat / ⚫ Shashka / 🔴 To'rtta qator / 🎲 Nardi** - navbatdagi reytingi eng yaqin odam bilan juftlaydi
  Shu o'yinni ko'p o'ynagan va hali hech narsa o'ynamagan yangi onlayn odamlarga "o'ynaysizmi?" degan taklif boradi (`src/call.js`):
  ismsiz, bir odamga 30 daqiqada koʻpi bilan bitta (`oyin_users.call_quiet`).
  20 soniyacha odam topilmasa, robot qo'shiladi (yoki darhol robot tanlanadi:
  oson, o'rta, kuchli). Robotlarning ismi bor (Malika, Jasur...), yonida doim 🤖
  belgisi turadi, tanishuvda qatnashmaydi va reytingga ta'sir qilmaydi.
  Odam kam paytda yana 6 ta robot yordam beradi: odam yutsa keyingisi kuchli, yutqazsa oson bo'ladi.
  Ular 🛠 Admin → 🤖 Qoʻshimcha robotlar tugmasi bilan o'chiriladi. Shashka - rus shashkasi,
  nardi - uzun nardi qoidasi bo'yicha. Durak, domino va dengiz jangida raqibning qo'li
  telefonga umuman yuborilmaydi (robot ham ko'rmaydi).
- **🎉 Davra o'yinlari** - bitta stolda bir necha kishi, ochiq stol yoki do'stlar havolasi:
  🃏 durak (3-4), 🕶 mafiya (6-10), 🌈 rang-barang (2-4), 🎲 ludo (2-4), 🧠 bilimdon (2-4), 🎱 billiard (2), 👗 moda bellashuvi (3-6), 🍬 shirinliklar jangi (2-4), 🎂 tort ustasi (2-4), 🎀 juftini top (2-4),
  💞 meni bilasanmi? (2), 🕵️ kim aybdor? (2-4), 🛋️ uy dizayni (2-4), 🔤 soʻz topish (2-4),
  🟦 kubiklar jangi, 🏃 yugurish poygasi, 🐍 ilonlar jangi (2-4), 🏁 sharlar poygasi (2, 4, 6, 8), ⚽️ penalti (2),
  🐱 mushukcha tarbiyasi, 🔍 yashirin buyumlar (2-4), 💄 makiyaj saloni (3, 4, 6), 🍉 meva qoʻshish, 🎈 pufakchalar jangi, 🔠 harflardan soʻz, ☕️ kafe bekasi (2-4), 🏎 mashina poygasi (2-4), 🥊 boks (2), 🏀 basketbol (2), 🏒 aeroxokkey (2), 💣 bombachi, 🎯 tanklar jangi, 🏰 savdogar (2-4).
  Qoidalar `src/davra/`, stollar `src/party.js`, ko'rinishi `public/party.*` va `public/p-*.js`.
  Ochiq stol 10 soniyada to'lmasa, bo'sh joylarga 🤖 o'tiradi (`PARTY_FILL_MS`). Ikki marta kechikkan odam o'rniga
  kompyuter yuradi. Chiqib ketgan odam o'rniga hech kim yurmaydi: bitta odam qolsa u yutadi, ko'proq bo'lsa usiz davom etadi. Viktorina savollari `src/davra/savollar.js` da.
  Mafiyada erkin yozish faqat stoldagi hamma 18+ bo'lsa ochiladi, aks holda tayyor iboralar bilan.
- **▶️ Hozir oʻynash** - hali oʻynamagan odam /start bossa, menyu oʻrniga bitta tugma: Aeroxokkey darrov ochiladi, menyu birinchi oʻyindan keyin keladi.
- **🎉 Birga oʻynaymiz** (`src/gather.js`) - har kuni 20:00 da (`GATHER_START`) hammaga bitta oʻyinga chaqiruv, 3 kun javobsiz qolganga bormaydi.
- **🎁 Birinchi 3 oʻyin** (`src/starter.js`) - yangi odamga 1-oʻyin uchun +100, 3-sida sandiq +200 tanga (bir marta).
- **👥 Odam bilan oʻynash** (`src/katalog.js` anyone) - kim kutayotgan boʻlsa oʻshanga ulaydi. Har xil oʻyinda robot bilan oʻtirgan ikki kishiga ham bir-biri taklif qilinadi (`src/swap.js` cross), ikkalasi rozi boʻlsa ulanadi.
- **▶️ Keyingi oʻyin** (`src/next.js`) - tugagan har oʻyindan keyin bitta tugma; yangi odam kutmaydi, qolganlarga avval jonli raqib qidiriladi.
- **👋 Qaytarish** - 20:00 dagi xabarda olinmagan kunlik sovgʻa ham aytiladi; 3 kun kirmaganga bir marta "Sizsiz zerikdik" (+50 tanga).
- **🎁 Tanga, daraja, liga** - `src/rewards.js`, narxlar `src/items.js`, ilova `public/club.*`. Kunlik sovg'a,
  o'yin uchun tanga (kuniga 20 o'yin, bitta raqib bilan 5 o'yingacha), bezaklar do'koni, dushanbada tugaydigan
  liga (300/200/100 tanga), nishonlar. Tanga pulga sotilmaydi va almashmaydi.
- **🤝 Do'stlar** - `src/friends.js`. So'rov va rozilik bilan qo'shiladi, onlayn holati ko'rinadi, bir tugma bilan
  o'yinga chaqiriladi. Taklif havolasi (`r_...`): yangi odam birinchi o'yinini o'ynasa, 100 va 50 tanga (kuniga 10 do'st).
- **🎯 Kunlik topshiriqlar** - `src/daily.js`. Har kuni 3 ta, uchalasi olinsa sandiq (40-100 tanga).
- **👨‍👩‍👧 Guruhda o'ynash** - `src/group.js`. Botni guruhga qo'shib `/oyin` yoziladi: stol guruhda e'lon qilinadi,
  o'yin har kimning bot oynasida ochiladi, natija guruhga yoziladi. Guruhdagi boshqa gaplarga bot aralashmaydi.
- **❓ Qanday oʻynaladi** - `public/how.js`: har oʻyinning rasmli qoʻllanmasi. Birinchi kirganda oʻzi chiqadi, keyin ❓ tugmasidan.
- **🎨 Krokodil** (`src/davra/krokodil.js`) - bir kishi chizadi, qolganlar topadi. Chiziqlar `ink` xabari bilan boradi va bazaga yozilmaydi; begonalar stoli 18+. Soʻzlar: `sozlar.js`.
- **💞 Haqiqat yoki jasorat** (`src/davra/haqiqat.js`), kartalari: `kartalar.js`.
- **👗 Moda bellashuvi** (`src/davra/moda.js`) - mavzuga qizchani kiyintirish; ovoz berishda kimniki ekani yashirin. Kiyimlar rasmi `public/doll.js`, moslik jadvali `THEMES`.
- **🍬 Shirinliklar jangi** (`src/davra/shirinlik.js`) - 3 tasini yonma-yon qilish, hammaga bir xil maydon, 20 yurish. Hisobni server qiladi.
- **🎂 Tort ustasi** (`src/davra/tort.js`), **🎀 Juftini top** (`src/davra/juft.js`). Yashirin narsa (buyurtma, yopiq karta) telefonga yuborilmaydi. Rasmlar: `public/sweets.js`.
- **🐍 Ilonlar jangi** (`src/davra/ilon.js`) - jonli oʻyin (`live: true`): maydonni server yuritadi, har qadam bazaga yozilmaydi, restartda oʻyin boshidan boshlanadi.
- **🍉 Meva qoʻshish** (`src/davra/meva.js`), **☕️ Kafe bekasi** (`src/davra/kafe.js`) - hisob telefonda darhol yuradi, serverga faqat bosishlar vaqti boradi va `public/meva-sim.js`, `public/kafe-sim.js` bilan qayta yurgiziladi. Meva fizikasida faqat + - * / va ildiz ishlatiladi: natija hamma telefonda bir xil chiqishi shart.
- **🐱 Mushukcha tarbiyasi** (`src/davra/mushuk.js`) - kafe kabi: hisob `public/mushuk-sim.js` da. **🔍 Yashirin buyumlar** (`src/davra/yashirin.js`) - sahnani telefon ham, server ham bitta sondan yasaydi (`public/yashirin-sim.js`), buyum qoʻshish uchun roʻyxatga yozish kifoya.
- **💄 Makiyaj saloni** (`src/davra/makiyaj.js`) va **👗 Moda** bitta umumiy qoidada: `src/davra/korik.js`, ekrani `public/korik.js`. Mijoz yuzi `public/yuzcha.js` da chiziladi.
- **🎈 Pufakchalar jangi** (`src/davra/pufak.js`), **🔠 Harflardan soʻz** (`src/davra/harf.js`), lugʻati `lugat.js`: soʻz qoʻshish uchun roʻyxatga yozish kifoya.
- **🏎 Mashina poygasi** (`src/davra/avto.js`) va **🥊 Boks** (`src/davra/boks.js`) - jonli oʻyinlar. Poyga fizikasi `public/avto-sim.js` da: server yuritadi, telefon oldindan chizadi. Boks vaqtlari `public/p-boks.js` bilan bir xil boʻlishi kerak (test tekshiradi).
- **🏀 Basketbol** (`src/davra/basket.js`) - navbat bilan otish, toʻp yoʻli `public/basket-sim.js` da, ikkala tomonda bir xil hisoblanadi.
- **🏁 Sharlar poygasi** (`src/davra/shar.js`) - jonli oʻyin, 3 ta poyga. Yoʻl va fizika `public/shar-sim.js` da: poygani server yurgizadi, telefon sharlar joyini olib chizadi. Shardagi yozuv faqat tayyor roʻyxatdan.
- **🏃 Yugurish poygasi** (`src/davra/poyga.js`) - yoʻl telefonda chiziladi, urilish va ochkoni server hisoblaydi. Tezlik formulasi `public/p-poyga.js` bilan bir xil boʻlishi kerak (test tekshiradi).
- **🟦 Kubiklar jangi** (`src/davra/kubik.js`), **⚽️ Penalti** (`src/davra/penalti.js`). Harakatli maydon uchun umumiy kod: `public/canvas.js`.
- **🛋️ Uy dizayni** (`src/davra/xona.js`) - mijoz istagi va byudjetga mos xona. Jihozlar rasmi `public/xona.js`, narxlar ikkala faylda bir xil boʻlishi kerak (test tekshiradi).
- **🕵️ Kim aybdor?** (`src/davra/aybdor.js`) - 12 gumondordan aybdorni savol bilan topish, javob faqat soʻraganga boradi. Yuzlar `public/yuz.js`, voqealar `public/p-aybdor.js`.
- **💞 Meni bilasanmi?** (`src/davra/bilasan.js`), savollari `tanlovlar.js`. **🔤 Soʻz topish** (`src/davra/soz.js`), soʻzlari `besh.js` (oʻ, gʻ, sh, ch - bitta harf).
- **🧩 Kunlik jumboq** (`src/puzzle.js`) - bir yurishda mot, hammaga bir xil. Holatlar Lichess ochiq bazasidan (CC0): `jumboqlar.json`.
- **🚪 Botni bloklaganlar** (`src/gone.js`) - `my_chat_member` yoki 403 javobdan bilinadi (`oyin_users.gone`), tanishuv va takliflarda koʻrinmaydi. Botga qaytsa, oʻzi yana koʻrinadi.
- **📤 Ulashish** (`src/share.js`, `public/share.js`) - gʻalaba rasmi; havolani bosgan doʻstdan egasiga chaqiruv boradi. Rasmli xabar uchun BotFather'da `/setinline` kerak boʻlishi mumkin, boʻlmasa oddiy havola ketadi.
- **🎨 Koʻrinish** (`src/look.js`) - tugma ranglari, iqtibos qutisi, boʻlim rasmlari va gʻalaba effekti. Rasmlar `public/img` da, `node tools/rasmlar.js` chizadi (Playwright kerak); rasm oʻzgarsa `VERSION` oshiriladi. Shrift: Nunito (OFL), `public/font`.
- **🔄 Qayta oʻynash** - tugagan har oʻyin ekranida (`again` xabari, `src/web.js`): robot darrov rozi, odamga taklif boradi, davra oʻyinida yangi stolga yigʻiladi.
- **🔊 Ovoz va reaksiyalar** - `public/fx.js`. ❤️ va 🌹 faqat hamma o'yinchi 18+ bo'lsa.
- **👑 Kechki turnir** - har kuni 21:00 da (Toshkent), 45 daqiqa, 3 daqiqalik o'yinlar.
  Bir kun shaxmat, bir kun shashka. G'alaba 2, durang 1 ochko.
  30-90 soniyada raqib chiqmasa, 🤖 bilan o'ynaydi (g'alaba 1 ochko, reytingsiz).
  Faqat robot bilan o'ynalgan kunda chempion e'lon qilinmaydi.
- **👫 Do'st bilan** - 24 soat amal qiladigan bir martalik taklif havolasi.
- **📱 Bitta telefonda** - yonma-yon turgan ikki kishi navbatma-navbat o'ynaydi: doska
  yurayotgan tomonga aylanadi, yurishni qaytarish mumkin, vaqt va reyting yo'q.
- **Doska** - har kimga 10 daqiqa (to'rtta qatorda 3), chat, durang taklifi, taslim, revansh, reyting (Elo).
  Raqib 5 daqiqada kirmasa yoki 2 yurish ham bo'lmasa, o'yin hisobga olinmaydi.
- **🖼️ Doskadagi rasm** - Profil bo'limida qo'yiladi. Rasm bo'lmasa odamcha yoki qizcha chiqadi.
  Rasm faqat ikkala o'yinchi ham 18+ bo'lsa ko'rinadi.
- **💬 Tanishish** - anketa (yosh, jins, shahar, rasm). Suhbat faqat ikkala tomon
  ham ❤️ bosganda ochiladi. O'yindan keyin raqibga ham taklif yuborish mumkin.
  Ilovada: bitta rasm (xohlagani), 7 savollik moslik foizi, kun juftligi, super like (kuniga 1, obuna bilan 3), oxirgi kartani
  qaytarish, ovozli xabar (60 soniyagacha), rasm (oluvchi bosguncha xira turadi), "yozmoqda", o'qildi belgisi, reaksiyalar. Qoidalar `src/match.js`.
- **✓ Haqiqiy odam** - odam tasodifiy holatda selfi yuboradi, admin anketa rasmi bilan solishtirib tasdiqlaydi.
  Yangi rasm qo'yilsa belgi olinadi. Selfini faqat admin ko'radi, bazada havolasi qolmaydi.
- **🔴 Video efir** - `src/stream.js`, `public/cast.js`. Efir qilish, efirlarni birma-bir ko'rish (suriladi), ❤️, tayyor
  iboralar (bepul) va yozish (xabar hisobidan). Yangi efir boshlansa, kutayotganlar o'zi ulanadi. Bitta efirni 6 kishigacha ko'radi.
  Shikoyatda ekrandagi kadr adminga boradi, 3 ta shikoyatda efir o'chadi va 24 soat yopiladi.
  Video server orqali o'tmaydi (Render bepul tarifida oyiga 5 GB). Hamma tarmoqda ishlashi va IP ko'rinmasligi uchun
  Cloudflare Realtime TURN kerak: `CF_TURN_ID`, `CF_TURN_TOKEN` (oyiga 1000 GB bepul).
- **📡 Efirda tanishish** - hozir onlayn turgan ikki mos odam bot ichida jonli
  suhbatlashadi (matn, ovozli xabar, stiker). Ikkalasi ❤️ bossa, ilovada suhbat ochiladi.
  Telegram profili va username hech kimga ko'rsatilmaydi (faqat admin ko'radi).
  Robotlar qatnashmaydi.
- **💘 O'yinli uchrashuv** - efirdagi suhbatdoshni o'yinga chaqirish.
  Yutqazgan yutganning savoliga javob beradi, durangda ikkalasi ham.
  Savollar ro'yxati: `src/questions.js`.
- **Xavfsizlik** - tanishuv va erkin matnli chat 18+ (yosh foydalanuvchining o'zi
  aytganicha olinadi, tekshirilmaydi); boshqalar uchun faqat tayyor iboralar.
  Doskada yosh oʻsha ekranning oʻzida bir marta soʻraladi (`setAge`).
  Shikoyat qilingan odam shu foydalanuvchiga boshqa tushmaydi, shikoyat adminlarga boradi.

- **💬 Obuna** - 3 ta ❤️ va 5 ta xabar bepul (bir martalik, `FREE_LIKES`, `FREE_MSGS`), keyin obuna: 7, 15 yoki 30 kun.
  Qizlarga xabar yozish doim bepul (`subs.girl`). Jinsini yigitdan qizga almashtirgan odam avval ✓ tekshiruvidan o'tadi (`was_m`).
- **😂 Stiker va iboralar** (`src/taps.js`) - har biri bir oʻyinda 5 martadan, yangi oʻyinda yana 5 tadan; koʻprogʻi obuna bilan, qizlarga cheksiz.
  Jinsi anketadan, boʻlmasa tanlangan figuradan yoki ismdan aniqlanadi (`src/gender.js`).
  Yigit qiz bolaga stikerni faqat obuna bilan yuboradi (robotlar bilan 5 tadan bepul).
  Yigit qizga yozsa, birinchi xabari qiz ruxsat berguncha kutadi (`games.permit`).
- **🎁 Sovg'alar** - matchga pullik rasm-sovg'a; ro'yxat va narxlar `src/gifts.js` da.
  To'lov ikkalasida bir xil.
  To'lov ilovaning ichida: karta raqami, chek yuborish (rasm yoki PDF), chek kelishi bilan darrov ochiladi, admin keyin
  tekshirib ✅ yoki ❌ (bekor qilish) bosadi. Takroriy chek, avval bekor qilingan yoki hali tekshirilmagan cheki bor odam
  oldindan ruxsat kutadi (`subs.trusted`).
  O'qish, tayyor iboralar, ❤️ va o'yindagi savolga bitta javob bepul. Muddat va narxlar: `PLANS` (`src/subs.js`).

Admin bo'lish: botga `/id` yozib, chiqqan raqamni `ADMIN_IDS` ga qo'ying.
Admin bo'limi: menyudagi `🛠 Admin` yoki `/admin` (faqat adminga ko'rinadi, `src/admin.js`): hozir botda kim borligi (`/online`), hisob, cheklar, shikoyatlar,
selfilar, odamlar (`/odam ism`), karta, bloklanganlar.
Buyruqlar ham ishlaydi: `/ban ID`, `/unban ID`, `/karta 0000000000000000 Ism` (to'lov kartasini qo'shish, 4 tagacha; o'chirish: Admin → Karta),
`/cheklar` (tekshiriladigan cheklar), `/tasdiqlar` (kutayotgan selfilar), `/efir` (Cloudflare TURN ulanganini tekshirish), `/obuna ID KUN` (qo'lda berish, 0 - bekor qilish).

## Joylashtirish (Render + Turso, bepul)

1. @BotFather da `/newbot` orqali **yangi** bot oching va tokenni oling.
2. Turso'da baza yarating (qadamlar `hisob-bot/README.md` da).
3. Render'da "New +" → "Blueprint" → shu repo, Blueprint Path: `oyin-bot/render.yaml`.
4. O'zgaruvchilarni kiriting: `BOT_TOKEN`, `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`,
   `ADMIN_IDS` (sizning Telegram ID raqamingiz, @userinfobot ko'rsatadi).

Bepul Render xizmati 15 daqiqa harakatsizlikdan keyin uxlaydi va birinchi javob bir
daqiqagacha kechikadi. Shuning uchun bot 09:00-24:00 (Toshkent) oralig'ida o'zini uyg'oq
tutadi (`src/awake.js`), kechki turnir ham shunga tayanadi. Kechasi uxlaydi, ertalabki
birinchi odam uni uyg'otadi. Bu oyiga ~465 soat; bepul 750 soat hisobdagi hamma xizmatga umumiy.

Bot faqat bitta nusxada
ishlashi kerak (jonli o'yinlar xotirada turadi).

## Lokal ishga tushirish

Mini App uchun HTTPS manzil shart, shuning uchun tunnel (masalan
`cloudflared tunnel --url http://localhost:3000`) kerak bo'ladi:

```bash
cd oyin-bot
npm install
cp .env.example .env   # BOT_TOKEN va PUBLIC_URL (tunnel manzili) ni kiriting
npm start
```

Testlar: `npm test`
