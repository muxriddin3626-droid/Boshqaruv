// Videodan bir nechta kadrni JPEG ko'rinishida ajratib oladi (ffmpeg orqali).
const { execFile } = require('child_process');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const ffmpegPath = require('ffmpeg-static');

function run(args) {
  return new Promise((resolve, reject) => {
    execFile(ffmpegPath, args, { timeout: 60000 }, (err, _out, stderr) => (err ? reject(new Error(stderr || err.message)) : resolve()));
  });
}

/**
 * @param {Buffer} video
 * @param {number} duration sekundlarda (Telegram beradi)
 * @param {number} count nechta kadr
 */
async function extractFrames(video, duration, count = 3) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'kino-'));
  try {
    const input = path.join(dir, 'in.mp4');
    await fs.writeFile(input, video);
    const frames = [];
    const d = Math.max(Number(duration) || 1, 1);
    for (let i = 0; i < count; i++) {
      const t = ((i + 1) * d) / (count + 1);
      const out = path.join(dir, `f${i}.jpg`);
      try {
        await run(['-ss', t.toFixed(2), '-i', input, '-frames:v', '1', '-vf', 'scale=1024:-2', '-q:v', '3', '-y', out]);
        frames.push({ data: await fs.readFile(out), mediaType: 'image/jpeg' });
      } catch (err) {
        console.error(`Kadr ${i} olinmadi:`, err.message.slice(-200));
      }
    }
    return frames;
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

module.exports = { extractFrames };
