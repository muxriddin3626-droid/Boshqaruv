// Kanal posti matnidan kino nomi, yili va kodini ajratib oladi.

const EMOJI_RE = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu;

function cleanLine(line) {
  return line
    .replace(EMOJI_RE, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[@#]\S+/g, '')
    .replace(/^[\s\-–—•|*_:>]+/, '')
    .replace(/^(nomi|kino nomi|film|kino|название|name)\s*[:\-–]\s*/i, '')
    .replace(/[\s\-–—|*_:]+$/, '')
    .trim();
}

function parseCaption(caption, fileName) {
  const text = caption || '';
  const codeMatch = text.match(/(?:kod|kodi|code|код)\s*[:№#\-–]?\s*(\d{1,7})/i);
  const YEAR_RE = /\b(19[2-9]\d|20[0-4]\d)\b/;
  const yearMatch = text.match(YEAR_RE) || (fileName || '').replace(/[._]/g, ' ').match(YEAR_RE);

  let title = '';
  let source = 'caption';
  const named = text.match(/(?:nomi|kino nomi|название)\s*[:\-–]\s*(.+)/i);
  if (named) title = cleanLine(named[1]);
  if (!title) {
    for (const raw of text.split('\n')) {
      if (/(?:kod|kodi|code|код)\s*[:№#\-–]?\s*\d/i.test(raw)) continue;
      const line = cleanLine(raw);
      if (line.length >= 2 && /\p{L}/u.test(line)) {
        title = line;
        break;
      }
    }
  }
  if (!title && fileName) {
    source = 'file';
    title = fileName
      .replace(/\.[a-z0-9]{2,4}$/i, '')
      .replace(/[._]+/g, ' ')
      .replace(/\b(1080p|720p|480p|webrip|web-dl|bluray|hdrip|x264|x265|hevc)\b.*$/i, '')
      .trim();
  }
  // Yil alohida ko'rsatiladi, shuning uchun nom oxiridagi "(2024)" ni olib tashlaymiz.
  title = title.replace(/[\s(\[]*\b(19[2-9]\d|20[0-4]\d)\b[)\]]*\s*$/, '').trim() || title;
  if (title.length > 120) title = `${title.slice(0, 117)}...`;

  return {
    title: title || 'Nomsiz kino',
    source: title ? source : 'none', // caption | file | none
    year: yearMatch ? Number(yearMatch[1]) : null,
    code: codeMatch ? Number(codeMatch[1]) : null,
  };
}

module.exports = { parseCaption };
