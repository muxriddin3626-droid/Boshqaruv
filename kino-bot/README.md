# Kino bot

Kod yoki nom bo'yicha kino topib beradigan Telegram bot.

## Imkoniyatlar

- **Kod bilan:** foydalanuvchi `125` yuboradi → bot kinoni darhol yuboradi.
- **Nom bilan:** `gladiator` yozadi → mos kinolar ro'yxati tugmalar bilan chiqadi.
  Lotin/kirill farqi yo'q (`Гладиатор` = `gladiator`), `o‘`/`o'` farqi ham yo'q.
- **Skrinshot / video orqali topish:** foydalanuvchi kinodan kadr yoki qisqa video
  yuboradi → Claude qaysi kino ekanini aniqlaydi → bazada bo'lsa, darhol ko'rish tugmasi chiqadi.
  Videodan 3 ta kadr olinadi (20 MB dan katta bo'lsa — muqovasi). `ANTHROPIC_API_KEY` kerak.
- **Internetdan ma'lumot:** aniqlashda Claude web qidiruv bilan tekshiradi va kino haqida
  syujet, janr, reyting, aktyorlar, treyler hamda **qonuniy** ko'rish joylarini (Netflix, Kinopoisk,
  Okko, rasmiy YouTube va h.k.) topadi. Nom bo'yicha bazada topilmasa, "🌐 Internetdan ma'lumot topish"
  tugmasi chiqadi. Pirat sayt va torrent havolalari kod darajasida ham filtrlanadi.
- **Avtomatik qo'shish:** o'z kanalingizga (bot admin bo'lgan) video tashlasangiz,
  bot nomi, yili va kodini post matnidan o'zi ajratib, bazaga qo'shadi.
  Postni tahrirlasangiz — bazada ham yangilanadi.
- **Kanalga e'lon:** yangi kino qo'shilganda `PUBLIC_CHANNEL` ga "🎬 Ko'rish" tugmali
  post chiqadi (tugma `t.me/bot?start=125` ga olib boradi).
- **Majburiy obuna** (ixtiyoriy), `/yangi`, `/top`.
- **Admin:** `/stat`, `/ochir 125`, `/reklama` (xabarga reply qilib — hamma foydalanuvchiga yuboradi).

## Kanal posti qanday bo'lishi kerak

```
🎬 Gladiator 2 (2024)
🔢 Kod: 125
#jangari #tarjima
```

- Birinchi matnli qator yoki `Nomi: ...` — kino nomi.
- `Kod: 125` bo'lsa shu kod olinadi, bo'lmasa bot keyingi bo'sh raqamni o'zi beradi.
- Matn bo'lmasa, nom fayl nomidan olinadi (`The.Batman.2022.1080p.mkv` → *The Batman*, 2022).

## Kanalga matnsiz kino tashlasangiz (AI)

`ANTHROPIC_API_KEY` bo'lsa, kanalga tashlangan har bir yangi kino fonda Claude orqali boyitiladi:

- **Matn yo'q:** bot videodan kadrlar olib kinoni aniqlaydi, so'ng **kanal postini o'zi tahrirlaydi**:
  nom, yil, janr, reyting, qisqa syujet va kodni yozib qo'yadi. Buning uchun botga kanalda
  "Xabarlarni tahrirlash" huquqi kerak (o'chirish: `AI_EDIT_CAPTION=0`).
- **Matn bor:** sizning matningizga tegilmaydi, faqat janr/reyting/syujet/treyler topilib e'longa qo'shiladi.
- **Aniqlanmasa:** kino "Nomsiz kino" bo'lib saqlanadi va **e'lon qilinmaydi**, adminga xabar keladi.
  Post matniga nomini yozsangiz, bot uni o'sha payt boyitib, e'lon chiqaradi.

Har bir yangi kino uchun bitta AI so'rov ketadi (adminlar limiti hisoblanmaydi).

## Eski kinolarni qo'shish

Telegram botlarga kanalning **eski** postlarini o'qishga ruxsat bermaydi — bot faqat
u admin bo'lgandan keyingi postlarni ko'radi. Eski kinolarni qo'shish uchun ularni
kanaldan botga **forward** qiling (admin sifatida) — bot har birini bazaga qo'shib, kodini aytadi.

## Skrinshot orqali qidirish haqida

- Mashhur kino va seriallarni yaxshi taniydi. Kam tanilgan yoki mahalliy filmlarda xato qilishi
  yoki "aniqlay olmadim" deyishi mumkin — shuning uchun javobda ishonch darajasi ko'rsatiladi.
- Har bir so'rov pullik (Claude API + web qidiruv). Taxminan 3–10 sent;
  web qidiruvni o'chirish uchun `AI_WEB_SEARCH=0` (arzonroq, lekin ma'lumot va havolalarsiz); xarajatni cheklash uchun
  `AI_DAILY_LIMIT` (har foydalanuvchiga kunlik limit, standart 10). Adminlarga limit yo'q.
- Admin botga video yuborsa, u **bazaga qo'shiladi** (aniqlash uchun emas). Admin aniqlashni rasm bilan sinashi mumkin.

## O'rnatish

1. [@BotFather](https://t.me/BotFather) da bot yarating, tokenni oling.
2. Botni kino kanalingizga **admin** qilib qo'shing.
3. Kanal ID sini bilish uchun: botni ishga tushirib, kanalga video tashlang — log'da
   `Ro'yxatda yo'q kanaldan post keldi: ... (id: -100...)` chiqadi. Shu ID ni `SOURCE_CHANNELS` ga yozing.
4. `.env.example` ni `.env` ga nusxalab, to'ldiring.

```bash
npm install
npm start
```

Render'ga joylash uchun `render.yaml` tayyor. Bepul Render'da fayl bazasi qayta ishga
tushganda o'chib ketadi, shuning uchun [Turso](https://turso.tech) bazasini ulang.

> ⚠️ Faqat sizga tegishli yoki tarqatishga ruxsatingiz bor kinolarni joylang.
> Boshqalarning kanallaridan kontent ko'chirish mualliflik huquqini buzadi va
> kanal/bot Telegram tomonidan bloklanishiga olib keladi.
