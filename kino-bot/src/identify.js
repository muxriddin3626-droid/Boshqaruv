// Skrinshot yoki video kadrlariga qarab kino nomini aniqlaydi (Claude vision).
const Anthropic = require('@anthropic-ai/sdk');
const { z } = require('zod');
const { betaZodOutputFormat } = require('@anthropic-ai/sdk/helpers/beta/zod');

const enabled = Boolean(process.env.ANTHROPIC_API_KEY);
const client = enabled ? new Anthropic() : null;

const ResultSchema = z.object({
  identified: z.boolean().describe('Kino yoki serial ishonchli aniqlandimi'),
  title: z.string().describe("Eng mashhur nomi (o'zbek/rus auditoriyasiga tanish shaklda), aniqlanmasa bo'sh"),
  original_title: z.string().describe("Asl nomi (masalan inglizcha), bo'lmasa bo'sh"),
  other_titles: z.array(z.string()).describe('Boshqa tillardagi nomlari: ruscha, inglizcha, o\'zbekcha'),
  year: z.number().int().nullable(),
  is_series: z.boolean(),
  confidence: z.enum(['high', 'medium', 'low']),
  explanation: z.string().describe("Nimaga qarab aniqlangani, o'zbek tilida, 1-2 gap"),
});

const SYSTEM =
  "Sen kino va seriallarni kadrlar bo'yicha aniqlaydigan mutaxassissan. " +
  'Foydalanuvchi kinodan skrinshot yoki videodan olingan kadrlarni yuboradi. ' +
  "Aktyorlar, sahna, kostyumlar, ekrandagi yozuvlar va subtitrlarga qarab qaysi kino yoki serial ekanini aniqla. " +
  "Shaxsni yuzidan aniqlashga urinma: faqat taniqli kino sahnasi, rol, kostyum va kontekstga tayan. " +
  "Ishonching komil bo'lmasa, taxmin qilma: identified=false yoki confidence=low qaytar. " +
  "Rasmda kino bo'lmasa (selfi, hujjat va h.k.), identified=false qaytar.";

/**
 * @param {{data: Buffer, mediaType: string}[]} images
 * @param {string} [hint] foydalanuvchi rasm bilan yozgan izoh
 */
async function identifyMovie(images, hint) {
  if (!client) throw new Error('ANTHROPIC_API_KEY sozlanmagan');
  const content = images.map((img) => ({
    type: 'image',
    source: { type: 'base64', media_type: img.mediaType, data: img.data.toString('base64') },
  }));
  content.push({
    type: 'text',
    text:
      (images.length > 1 ? "Bu kadrlar bitta videodan olingan. " : '') +
      'Bu qaysi kino yoki serial?' +
      (hint ? `\nFoydalanuvchi izohi: ${hint}` : ''),
  });

  const response = await client.beta.messages.parse({
    model: 'claude-opus-5-5',
    max_tokens: 16000,
    output_config: { effort: 'medium', format: betaZodOutputFormat(ResultSchema) },
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: SYSTEM,
    messages: [{ role: 'user', content }],
  });

  if (response.stop_reason === 'refusal' || !response.parsed_output) return null;
  return response.parsed_output;
}

module.exports = { enabled, identifyMovie };
