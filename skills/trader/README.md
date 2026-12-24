# Trader skill

Claude uchun treyder yordamchisi: 11 ta vosita. Bepul, API kalit so'ramaydi va o'zi savdo ochmaydi.

1. **Chart screener**: ko'p grafikni skanerlab, setap qidiradi
2. **News monitor**: so'nggi yangiliklar va ularning savdoga ta'siri
3. **Entry timer**: kirish, kutish yoki kirmaslik
4. **Time machine**: bitimni minglab ssenariyda simulyatsiya qiladi
5. **Risk calculator**: pozitsiya hajmini hisoblaydi
6. **Backtester**: setapni tarixda tekshiradi
7. **Levels**: support, resistance va trend
8. **Correlation**: bir-biriga bog'liq pozitsiyalarni topadi
9. **Trade manager**: ochiq savdoda stopni ko'chirish yoki chiqish
10. **Journal**: savdo kundaligi va statistika
11. **Morning brief**: kunlik reja

## O'rnatish

- **Claude ilovasi:** `trader.skill` faylini skill sifatida yuklang.
- **Claude Code:** `trader` papkasini `~/.claude/skills/` ichiga nusxalang.

## Misollar

- "BTC 4 soatlikda long ochsam bo'ladimi? Balansim 1000$, risk 1%"
- "Eng ko'p savdo qilinadigan 50 ta juftlikdan setap top"
- "Mana XAUUSD CSV fayli, stop va targetni simulyatsiya qil"

Kripto narxlari Binance'dan olinadi. Binance ba'zi hududlardagi serverlarga, jumladan ayrim bulut serverlariga javob bermaydi. Bunday holda CSV yuklang. Forex, oltin va aksiyalar uchun TradingView yoki MetaTrader'dan CSV yuklang.

## Ogohlantirish

Bu tahlil vositasi, moliyaviy maslahat emas. Simulyatsiya va backtest o'tmishga asoslanadi va foydani kafolatlamaydi.
