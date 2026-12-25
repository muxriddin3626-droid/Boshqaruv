// "So'z topish" uchun 5 harfli so'zlar. oʻ, gʻ, sh, ch - bitta harf hisoblanadi.
const code = (word) => word.replace(/oʻ/g, 'O').replace(/gʻ/g, 'G').replace(/sh/g, 'S').replace(/ch/g, 'C');
const TOPICS = [
  ['🌿 Tabiat', 'bahor quyosh bulut daryo shamol osmon tuman oʻrmon sahro vodiy buloq chaman'],
  ['🍎 Meva va sabzavot', 'anjir gilos xurmo limon banan qovun sabzi piyoz karam qovoq shivit bodom pista'],
  ['🍲 Taom va ichimlik', 'somsa palov manti shoʻrva norin kabob qatiq holva salat guruch xamir kulcha patir tuxum qahva kakao'],
  ['🐾 Hayvonlar', 'tulki quyon sigir mushuk kuchuk qarga tovuq xoʻroz oʻrdak baliq'],
  ['🏠 Uydagi narsalar', 'divan gilam parda kitob qalam lagan qoshiq pichoq koʻrpa sochiq sovun taroq kalit qozon javon beshik savat'],
  ['👗 Kiyim va bezak', 'tufli libos atlas adras doʻppi zirak sumka kamar palto roʻmol tugma'],
  ['👨‍👩‍👧 Odamlar', 'inson kelin kuyov ustoz oshpaz hakim qoʻshni tabib sardor'],
  ['💗 His va hayot', 'sevgi kulgi hayot ishonch xayol gʻurur sovgʻa omad'],
  ['🏙️ Shahar va joylar', 'bozor shahar doʻkon saroy hovli teatr bekat yoʻlak bino'],
  ['🎵 Sanʼat', 'ertak qoʻshiq dutor rubob doira sahna surat'],
].map(([name, list]) => [name, list.split(' ').filter((w) => code(w).length === 5)]);
module.exports = { TOPICS, code };
