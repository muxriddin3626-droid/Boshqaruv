// Skrinshot / video kadrlari yoki nom bo'yicha kinoni aniqlaydi va internetdan
// u haqida ma'lumot topadi (Claude + web qidiruv).
const Anthropic = require('@anthropic-ai/sdk');
const { z } = require('zod');
const { betaZodOutputFormat } = require('@anthropic-ai/sdk/helpers/beta/zod');

const enabled = Boolean(process.env.ANTHROPIC_API_KEY);
const client = enabled ? new Anthropic() : null;
const WEB = process.env.AI_WEB_SEARCH !== '0';

const LinkSchema = z.object({ name: z.string(), url: z.string() });

const ResultSchema = z.object({
  identified: z.boolean().describe('Kino yoki serial ishonchli aniqlandimi'),
  title: z.string().describe("Eng mashhur nomi (o'zbek/rus auditoriyasiga tanish shaklda), aniqlanmasa bo'sh"),
  original_title: z.string().describe("Asl nomi (masalan inglizcha), bo'lmasa bo'sh"),
  other_titles: z.array(z.string()).describe("Boshqa tillardagi nomlari: ruscha, inglizcha, o'zbekcha"),
  year: z.number().int().nullable(),
  is_series: z.boolean(),
  confidence: z.enum(['high', 'medium', 'low']),
  explanation: z.string().describe("Nimaga qarab aniqlangani, o'zbek tilida, 1-2 gap"),
  plot: z.string().describe("Syujet, o'zbek tilida (lotin), 2-3 gap, spoylersiz"),
  genres: z.array(z.string()).describe("Janrlar o'zbek tilida"),
  rating: z.string().describe("Masalan 'IMDb 8.5' yoki 'Kinopoisk 8.1', bilinmasa bo'sh"),
  cast: z.array(z.string()).describe('Asosiy aktyorlar, 3-5 ta'),
  trailer_url: z.string().describe("Rasmiy treyler havolasi (YouTube), topilmasa bo'sh"),
  legal_watch: z
    .array(LinkSchema)
    .describe('Kino QONUNIY ko\'riladigan rasmiy xizmatlar va havolalar, topilmasa bo\'sh ro\'yxat'),
});

const SYSTEM = `Sen kino va seriallarni aniqlaydigan va ular haqida ma'lumot beradigan yordamchisan.

Aniqlash:
- Foydalanuvchi kinodan skrinshot, videodan olingan kadrlar yoki kino nomini yuboradi.
- Sahna, kostyumlar, ekrandagi yozuvlar, subtitrlar, logotiplar va kontekstga qarab kino yoki serialni aniqla.
- Shaxsni yuzidan aniqlashga urinma: taniqli sahna, rol, kostyum va kontekstga tayan.
- Taxminingni web qidiruv bilan tekshir (masalan, subtitr matni yoki sahna tavsifi bo'yicha).
- Ishonching komil bo'lmasa, taxmin qilma: identified=false yoki confidence=low qaytar.
- Rasmda kino bo'lmasa (selfi, hujjat va h.k.), identified=false qaytar.

Ma'lumot (faqat aniqlangan bo'lsa):
- Syujet, janr, reyting, aktyorlar va treylerni web qidiruv orqali aniqlashtir.
- legal_watch ga FAQAT rasmiy, litsenziyali xizmatlarni yoz (masalan Netflix, Amazon Prime Video, Apple TV,
  Disney+, Kinopoisk, Okko, Ivi, Megogo, Start, Wink, kinostudiya yoki telekanalning rasmiy YouTube kanali).
  Pirat saytlar, torrentlar, "bepul onlayn ko'rish" saytlari, Telegram kanallar hech qachon yozilmasin.
- Barcha havolalar web qidiruv natijalarida haqiqatda uchragan bo'lishi kerak, o'zingdan havola to'qima.
  Ishonchli havola topilmasa, bo'sh qoldir.`;

const PIRACY_RE = /torrent|rutor|rutracker|kinogo|hdrezka|rezka|lordfilm|filmix|baskino|zetflix|seasonvar|t\.me\//i;

function safeUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !PIRACY_RE.test(u.href) ? u.href : '';
  } catch (_) {
    return '';
  }
}

function sanitize(r) {
  return {
    ...r,
    trailer_url: safeUrl(r.trailer_url),
    legal_watch: (r.legal_watch || [])
      .map((l) => ({ name: l.name, url: safeUrl(l.url) }))
      .filter((l) => l.name && l.url)
      .slice(0, 5),
  };
}

async function ask(content, withWeb) {
  const messages = [{ role: 'user', content }];
  const params = {
    model: 'claude-opus-5-5',
    max_tokens: 16000,
    output_config: { effort: 'medium', format: betaZodOutputFormat(ResultSchema) },
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: SYSTEM,
    messages,
  };
  if (withWeb) {
    params.tools = [
      { type: 'web_search_20260318', name: 'web_search', max_uses: 4 },
      { type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 2 },
    ];
  }

  let response;
  let container;
  for (let i = 0; i < 4; i++) {
    response = await client.beta.messages.parse({ ...params, ...(container ? { container } : {}) });
    if (response.container?.id) container = response.container.id;
    // Server tomonidagi qidiruv tsikli to'xtab qolsa, javobni o'zgartirmasdan qo'shib davom ettiramiz.
    if (response.stop_reason !== 'pause_turn') break;
    messages.push({ role: 'assistant', content: response.content });
  }

  if (response.stop_reason === 'refusal' || !response.parsed_output) return null;
  return sanitize(response.parsed_output);
}

async function run(content) {
  if (!client) throw new Error('ANTHROPIC_API_KEY sozlanmagan');
  if (!WEB) return ask(content, false);
  try {
    return await ask(content, true);
  } catch (err) {
    // Web qidiruv ishlamasa (masalan, tashkilotda o'chirilgan bo'lsa), usiz qayta urinamiz.
    if (err instanceof Anthropic.BadRequestError || err instanceof Anthropic.PermissionDeniedError) {
      console.error("Web qidiruv bilan so'rov rad etildi, usiz urinilmoqda:", err.message);
      return ask(content, false);
    }
    throw err;
  }
}

/**
 * @param {{data: Buffer, mediaType: string}[]} images
 * @param {string} [hint] foydalanuvchi rasm bilan yozgan izoh
 */
async function identifyMovie(images, hint) {
  const content = images.map((img) => ({
    type: 'image',
    source: { type: 'base64', media_type: img.mediaType, data: img.data.toString('base64') },
  }));
  content.push({
    type: 'text',
    text:
      (images.length > 1 ? 'Bu kadrlar bitta videodan olingan. ' : '') +
      'Bu qaysi kino yoki serial? U haqida ma\'lumot va qonuniy ko\'rish joylarini top.' +
      (hint ? `\nFoydalanuvchi izohi: ${hint}` : ''),
  });
  return run(content);
}

/** Bazada topilmagan nom bo'yicha internetdan ma'lumot qidiradi. */
async function lookupByName(name) {
  return run([
    {
      type: 'text',
      text: `Foydalanuvchi shu kinoni qidiryapti: "${name}". Qaysi kino yoki serial ekanini aniqla, ` +
        "u haqida ma'lumot va qonuniy ko'rish joylarini top. Nom xato yozilgan bo'lishi mumkin.",
    },
  ]);
}

module.exports = { enabled, identifyMovie, lookupByName };
