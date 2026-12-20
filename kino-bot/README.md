# Kino bot

Kod yoki nom bo'yicha kino topib beradigan Telegram bot.

## Imkoniyatlar

- **Kod bilan:** foydalanuvchi `125` yuboradi → bot kinoni darhol yuboradi.
- **Nom bilan:** `gladiator` yozadi → mos kinolar ro'yxati tugmalar bilan chiqadi.
  Lotin/kirill farqi yo'q (`Гладиатор` = `gladiator`), `o‘`/`o'` farqi ham yo'q.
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

## Eski kinolarni qo'shish

Telegram botlarga kanalning **eski** postlarini o'qishga ruxsat bermaydi — bot faqat
u admin bo'lgandan keyingi postlarni ko'radi. Eski kinolarni qo'shish uchun ularni
kanaldan botga **forward** qiling (admin sifatida) — bot har birini bazaga qo'shib, kodini aytadi.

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
