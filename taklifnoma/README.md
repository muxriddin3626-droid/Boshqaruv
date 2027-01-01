# Taklif uz — onlayn to'y taklifnomalari

Ma'lumotlar to'ldiriladi, tayyor havola mehmonlarga yuboriladi.

- `/` — dizaynlar katalogi; `/yangi` — taklifnoma yaratish. Yaratilgach ikkita havola chiqadi: mehmonlar uchun va faqat egasi uchun.
- `/t/<slug>` — taklifnoma: muhr va ipak parda, bosh surat, sana va sanoq (Toshkent vaqti), manzil,
  kun tartibi, dress-kod, anketa, sovg'a kartasi, tilaklar, musiqa.
- `/t/namuna` — namuna (hech narsa saqlanmaydi).
- `/yangi#<slug>.<kalit>` — tahrirlash, mehmonlar javobi, tilaklarni o'chirish. Kalit bazada faqat xesh
  ko'rinishida turadi, yo'qolsa tiklab bo'lmaydi.

## Ishga tushirish

```bash
npm install
npm start      # http://localhost:3000
npm test
```

Sozlamalar `.env.example` faylida. Render'ning bepul tarifida disk vaqtinchalik: `TURSO_DATABASE_URL` va
`TURSO_AUTH_TOKEN` berilmasa, taklifnomalar har qayta ishga tushganda o'chib ketadi.

Bepul tarifda sayt 15 daqiqada uxlaydi; `src/uygoq.js` uni belgilangan kungacha uyg'oq tutadi (`UYGOQ_GACHA=2027-02-01` uzaytiradi, `0` o'chiradi).

Bezak rasmlari `tools/make_images.py` bilan chizilgan (numpy va pillow kerak).

## Savdo

Kerak bo'ladigani: `ADMIN_SECRET` (kamida 12 belgi) va narx. Karta, narx va aloqani `/admin` sahifasidagi "To'lov kartasi va narx"
bo'limida yozasiz. `PRICE`, `PAYMENT_CARD`, `PAYMENT_HOLDER`, `CONTACT` muhit sozlamalari faqat admin sahifasida hali saqlanmagan bo'lsa ishlaydi.

1. Xaridor `/` da dizayn tanlaydi va `/yangi` da taklifnomasini tayyorlaydi. Uni faqat o'zi ko'rib chiqa oladi, mehmonlar havolasi hali chiqmaydi.
2. Kartaga pul o'tkazib, chek skrinshotini yuklaydi. Havola shu zahoti chiqadi va taklifnoma mehmonlarga ochiladi.
3. Siz `/admin` da yoki botda chekni bank ilovasi bilan solishtirasiz: "Pul tushgan" yoki "Bekor qilish". Bekor qilingan taklifnoma yopiladi.
   Shundan keyin yuborilgan yangi chek o'zi ochmaydi, sizning tasdig'ingizni kutadi. Boshqa taklifnomada ishlatilgan chek fayli qabul qilinmaydi.

## Sevgi va tabriklar
Bir kishiga yuboriladigan ismli maktub: sevgi izhori, uchrashuvga taklif, turmush taklifi, tabrik, kechirim. Ro'yxat va tayyor matnlar `public/cards.js` da.
Yaratish sahifasi `/tabrik` (`tabrik-yarat.*`), oluvchi ko'radigani `/t/<slug>` (`tabrik.*`), namuna `/tabrik/namuna?dizayn=<id>`.
Narxi alohida: admin sahifasida yoki `CARD_PRICE` (standart 10 000). To'lov, chek va tasdiq taklifnomaniki bilan bir xil ishlaydi. Oluvchi ochgani va javobi `rsvps` jadvaliga yoziladi.
Ochilish o'yinlari: birinchi 10 tasi `tabrik.js` (OCH), keyingi 20 tasi `tabrik-och.js` va `tabrik-och.css`, zarrali 12 tasi `tabrik-zarra.js` (minglab zarra yurak, gul, uzuk, keyin ism bo'lib yig'iladi; bosilsa keyingi sahnaga o'tadi). «Mozaika surat» da zarralar mijoz surati bo'ladi. Oxirgi 10 tasi `tabrik-jilva.js`: WebGL va canvas kinosahnalar (3D atirgul, galaktika, ipak, billur, jonli suv); WebGL yo'q telefonda fon rasmi va ism qoladi. Muqovalar: `tools/make_thumbs_tabrik.js`.
«Sevishganlar o'yini» (6 ta, `tabrik-oyin.js`, `tabrik-oyin.css`): savol-javob, yurak tutish, juftini topish, suratni yig'ish, sovg'a g'ildiragi, ikki kishilik savollar. Savol va sovg'alarni
mijoz yaratish sahifasida yozadi (`data.oyin`, `validate.js` tozalaydi), o'yin natijasi `/javob` ga `natija` bo'lib boradi va yuborgan odamga ko'rinadi. Rasmlari: `tools/dala/tabrik_oyin.py`, `tabrik_oyin_kes.py`.
Shashka va shaxmat (`tur: 'taxta'`, xat yo'q, taxta tagida bir-biriga yoziladi: `yozishma` jadvali, oxirgi 300 ta xabar): qoidalar va kompyuter raqib `public/taxta.js` da (server ham shuni ishlatadi), ko'rinishi `tabrik-taxta.js`, `tabrik-taxta.css`. Uch xil o'ynaladi: uzoqdan ikki telefonda, yonma-yon, kompyuter bilan.

So'z topish, rasm chizib topish va 4 ta yurak ham shu turda (`tur: 'taxta'`): qoidalar, so'zlar, kompyuter chizadigan rasmlar `public/topish.js` da (server ham shuni ishlatadi; yashirilgan so'z topuvchiga yuborilmaydi), ko'rinishi `tabrik-topish.js`, `tabrik-topish.css`. Yozishma va tanlash oynasi hamma ikki kishilik o'yinlarga bitta: `tabrik-qobiq.js`. Har o'yinning o'z kuyi bor (`tools/make_music.py`).
Uzoqdagi o'yin `oyinlar` jadvalida yurishlar ro'yxati bo'lib turadi: `GET/POST /api/t/<slug>/oyin`, har yurishni server tekshiradi. Kaliti bor odam yuborgan tomon, kalitsiz kirgan oluvchi. Egasi yaratish sahifasidagi «O'yinga kirish» tugmasidan kiradi. Narxi alohida (`oyinPrice`, 15 000 so'm) va 15 kunga: `invitations.muddat`. Muddat chek yuborilganda boshlanadi, tugasa sahifa yopiladi, qayta to'lansa o'yin qolgan joyidan davom etadi. Kim hozir sahifada ekani faqat xotirada. Namunada (`/tabrik/namuna`) ikkinchi odam o'rnida kompyuter.
Rasmlar o'zimizniki: `tools/dala/tabrik.py`, `tabrik_kes.py`, `tabrik_maxsus.py`, `tabrik_zarra.py`, `tabrik_jilva.py`, `tabrik_jilva_kes.py`.

## Telegram bot

Bot saytning ichida ishlaydi (`src/bot.js`, webhook), alohida server kerak emas. Yoqish:

1. Telegramda @BotFather ga `/newbot` yozing, nom bering va tokenni oling. Boshqa botingizning tokenini ishlatmang.
2. Render → taklifnoma → Environment: `TELEGRAM_BOT_TOKEN` ga tokenni qo'ying va saqlang. Token parol kabi: uni hech kimga yubormang.
3. Sayt qayta ishga tushgach, botga `/id` yozing. Chiqqan raqamni `TELEGRAM_ADMIN_IDS` ga qo'ying.
4. Botga `/start` yozing: "Siz egasisiz" desa, tayyor.

Mijoz chek yuborsa, taklifnoma ochiladi, chek esa sizga "Pul tushgan" va "Bekor qilish" tugmalari bilan keladi.
Karta raqami o'zgarsa ham bot sizga xabar beradi.
Mijoz xabar olishi uchun `/yangi` sahifasidagi "Telegramda xabar olish" tugmasini bosishi shart: bot birinchi bo'lib yoza olmaydi.
U ulanganda tahrirlash havolasi ham Telegramda qoladi. Bu havola bot tokeni bilan imzolanadi: token almashsa, eskilari ishlamaydi
(saytda berilgan asl havola ishlayveradi), mijoz tugmani qayta bosadi.

Yangi dizayn: `public/themes.js` ga qo'shiladi, ranglari va joylashuvi `public/designs.css` da (`[data-theme]`).
Naqshlar: `tools/make_images.py`, `tools/make_patterns.py`, `tools/make_scenes.py`. Fon animatsiyasi: `public/fx.js`. Katalog rasmlari: server ishlab turganda
`node tools/make_thumbs.js` (playwright kerak).

## Musiqa

- 3D dizaynlar (13 ta): `public/wow.js`; ochilish videolari va rasmlari `tools/wow3d.py` dan (Blender: `pip install bpy`).
- "To'lin oy" juftligi: suratni sun'iy intellekt chizgan (RealVisXL V5.0 Lightning, openrail++), odamlar o'ylab topilgan; skriptlar `tools/dala/` da. Mijoz surat yuklasa, orqa fon uning brauzerida olinadi (`public/cut.js`, `public/ai/`: MODNet Apache-2.0, onnxruntime-web MIT) va juftlik o'rniga o'zi qo'yiladi (`public/dala.js`). Boshqa dizaynlarda joyi `themes.js` dagi `cut` bilan belgilanadi: `sahna` (bosh sahifa manzarasida turadi) yoki `ramka` (ramkadan chiqib turadi); Bantikda surat polaroidda butun turadi.
- «Yangi» bo'limidagi 10 dizayn (tovus, lavanda, havo shari, qor shari, anor, vitraj, galaktika, muz saroyi, qog'oz gullar, royal): `public/sehr.js`, har birining ochilishi o'zicha. Rasmlarini sun'iy intellekt chizgan (RealVisXL Lightning), bezaklari BiRefNet (MIT) bilan kesilgan; skriptlar `tools/dala/sehr*.py`.
- Boshqa bayramlar (10 ta): tug'ilgan kun, yubiley, sunnat to'yi, beshik to'yi. Tadbir turi dizayndan olinadi (`themes.js` dagi `event`), matnlari va maydonlari `public/events.js` da; bitta ism (`groom`) va yosh (`age`) saqlanadi. Ochilishlari `public/sehr.js` da, rasmlari `tools/dala/bayram1.py` (ro'yxat) va `bayram2.py` (chizish) dan, `sehr_kes.py` bilan kesilgan.
- Yana 40 ta bayram dizayni (har turga 10 tadan) va 10 ta nikoh dizayni: ochilishlari `public/bayram.js` da 24 xil, dizayn birini `themes.js` dagi `och` bilan tanlaydi (`boron:gul` kabi). Nomlari, ranglari va matn kontrasti `tools/dala/bayram_tema.py` dan chiqadi, rasmlari ro'yxati `bayram3.py`, `bayram4.py`, `bayram5.py` da.
- Sunnat to'yiga yana 12 dizayn (sunnat to'yida jami 24 ta): har birining ochilishi o'ziniki (`bayram.js`: sandiq, nishon, dengiz, varrak, chopar, chopon, nurshou, qozon, shaxmat, panja, fara, suvsep). Rasmlar matni `tools/dala/sunnat.py`, kesish `sunnat_kes.py`, nom va ranglar `sunnat_tema.py` da.
- Beshik to'yiga yana 12 dizayn (jami 24): ochilishlari `bayram.js` da (yopinchiq, barglar, suvhalqa, uya, jalyuzi, kozcha, bambuk, kamalak, ip, tugma, poyezd, sirpan); rasmlar `tools/dala/beshik.py`, ranglar `beshik_tema.py`.
- Tug'ilgan kunga yana 12 dizayn (jami 27): ochilishlari `bayram.js` da (spiral, tishli, karta, gisht, erish, tilim, ekvalayzer, diafragma, piksellar, marvarid, shisha, zanjir); rasmlar `tools/dala/tugilgan.py`, ranglar `tugilgan_tema.py`.
- Yubileyga yana 12 dizayn (jami 23): ochilishlari `bayram.js` da (soatmil, bug, tor, halqa, orama, plastinka, qanot, suzani, tog, ipak, lenta, garaj); rasmlar `tools/dala/yubiley.py`, ranglar `yubiley_tema.py`.
- Himoya: `public/himoya.js` rasmlarni bosib turib saqlashni qiyinlashtiradi (ekran yozuvini brauzer taqiqlay olmaydi).
- Kirganlar: `public/kirish.js` -> `POST /api/kirish` -> `visits` jadvali (tasodifiy raqam, IP saqlanmaydi); /admin da ko'rinadi.
- «Kino» dizayni: `public/kino.js`, manzaralari `tools/make_kino.py` dan.
- Tillar (o'zbekcha, kirillcha, ruscha, inglizcha): `public/i18n.js`. Egasi o'zi yozgan matn ruscha va inglizchaga o'girilmaydi. Havolaga `?til=ru` qo'shilsa, shu tilda ochiladi.
- 47 ta tayyor kuy `public/music/` da; `-asl` bo'lmaganlarini `tools/make_music.py` noldan yasaydi (numpy va ffmpeg kerak).
  `*-asl.mp3` (10 ta) boshqalarning yozuvi: birinchi uchtasiga xizmat egasi 2026-12-28 da ruxsat olganini aytgan,
  `bantik-asl.mp3`, `raqs-asl.mp3` va `nafis-asl.mp3` ga ruxsat borligini 2026-12-29 da aytgan;
  `naqsh-asl.mp3` ga ruxsat borligini 2026-12-30 da aytgan. `mingtil-asl.mp3` ga (sevgi maktublari) 2026-12-31 da,
  `lojuvard-asl.mp3` ga 2027-01-01 da aytgan. Hujjatlari ko'rilmagan, uni saqlab qo'ying;
  ruxsat bekor bo'lsa, faylni, `tunes.js` dagi qatorini o'chirib, `themes.js` da boshqa kuyni yozing.
  Ro'yxati `public/tunes.js` da, har dizaynga mosi `public/themes.js` dagi `music` da.
- Xaridor o'z mp3 qo'shig'ini yuklashi mumkin. Brauzer undan 90 soniyagacha (ko'pi bilan 2,5 MB) bo'lak kesadi va
  faqat shu bo'lak yuboriladi. Foydalanish huquqi belgilangan vaqt bazada saqlanadi (`music.rights_at`).

## «Oq naqsh» dizayni
Mantiq `public/gips.js`, ko'rinish `designs.css` oxirida, rasmlar `public/img/gips-*.webp` (o'zimizniki; `tools/dala/naqsh*.py` yasaydi).
Eshik ochiladi, xira oyna barmoq bilan artiladi, kun tartibi zinapoyada, tilaklar panjara ortida.

## «Lojuvard konvert» dizayni
Ko'k bo'rtma konvert, bosh harfli muhr, to'lqinli zar ramka: `public/lojuvard.js`, rasmlar `public/img/lj-*.webp` (o'zimizniki; gul va muhrni
`tools/dala/lojuvard_kes.py` noldan chizadi, akvarellar `tools/dala/lojuvard.py` ro'yxatidan), kuyi `lojuvard-asl` (xizmat egasi ruxsat borligini aytgan).

## «Moviy sohil» dizayni
Lentali konvert va dengiz manzarasi: `public/sohil.js`, rasmlar `public/img/so-*.webp` (o'zimizniki, `tools/dala/sohil.py`), kuyi `sohil-asl` (xizmat egasi ruxsat borligini aytgan).

## O'nta manzarali konvert (Toskana, Oq orol, Gilos bog'i, Alp, Venetsiya, Firuza shahar, Qizg'aldoq, Oltin xazon, Tropik, Yulduzli osmon)
Sahifasi «Moviy sohil»niki (`public/sohil.js`), muqova ochilishlari va bog'ichlari `public/konvert.js`. Ro'yxat va ranglar `tools/dala/sohil10_yoz.py` dan yoziladi.
Rasmlar `public/img/so-<id>-*.webp` (o'zimizniki; `tools/dala/sohil10.py`, `sohil10_kes.py`). Hammasida `sohil-asl` kuyi.

## O'nta moddali nikoh dizayni (chinni, zumrad, qog'oz, Xiva yog'ochi, muz, sadaf, ipak, soat, gulxona, Ulug'bek)
Mantiq `public/gala.js` (o'n xil ochilish, uch xil bo'lim shakli), ro'yxat va ranglar `tools/dala/gala_yoz.py` dan `themes.js` va `designs.css` ga yoziladi.
Rasmlar `public/img/gl-*.webp` (o'zimizniki; `tools/dala/gala.py`, `gala_kes.py`). Hammasida `naqsh-asl` kuyi.

## «Oltin nur» dizayni

Bo'rtma gulli konvert, oltin nur, ravoqli manzara va tirnab ochiladigan sana. Mantiqi `public/envelope.js` da,
ko'rinishi `public/designs.css` oxirida, rasmlarini `tools/make_relief.py` noldan chizadi (numpy va pillow kerak).

## «Qirmizi gul» dizayni

Qizil konvert, yirik gulbargli va ipak bo'limlar almashib keladi. Mantiqi `public/bloom.js` da, rasmlarini
`tools/make_bloom.py` chizadi. Dress-kod liboslari xaridor tanlagan ranglarda chiqadi.

## Mijozlar fikri

To'lovi tasdiqlangan mijoz tahrirlash sahifasida baho va fikr yozadi (`public/fikr.js`), admin «Saytga chiqarish» ni bosgach bosh sahifada chiqadi. Mijoz fikrini o'zgartirsa, yana tasdiq kerak. Namunadagi «Shu dizaynni tanlash» tugmasi `public/tanlash.js` da, `?ozim` bilan chiqmaydi.
