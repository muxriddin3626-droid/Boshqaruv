# Taklifnoma — onlayn to'y taklifnomalari

Ma'lumotlar to'ldiriladi, tayyor havola mehmonlarga yuboriladi.

- `/` — taklifnoma yaratish. Yaratilgach ikkita havola chiqadi: mehmonlar uchun va faqat egasi uchun.
- `/t/<slug>` — taklifnoma: muhr va ipak parda, bosh surat, sana va sanoq (Toshkent vaqti), manzil,
  kun tartibi, dress-kod, anketa, sovg'a kartasi, tilaklar, musiqa.
- `/t/namuna` — namuna (hech narsa saqlanmaydi).
- `/#<slug>.<kalit>` — tahrirlash, mehmonlar javobi, tilaklarni o'chirish. Kalit bazada faqat xesh
  ko'rinishida turadi, yo'qolsa tiklab bo'lmaydi.

## Ishga tushirish

```bash
npm install
npm start      # http://localhost:3000
npm test
```

Sozlamalar `.env.example` faylida. Render'ning bepul tarifida disk vaqtinchalik: `TURSO_DATABASE_URL` va
`TURSO_AUTH_TOKEN` berilmasa, taklifnomalar har qayta ishga tushganda o'chib ketadi.

Bezak rasmlari `tools/make_images.py` bilan chizilgan (numpy va pillow kerak).
