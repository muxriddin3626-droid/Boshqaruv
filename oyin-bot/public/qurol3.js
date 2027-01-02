// Kontra qurollari: hammasi shu yerda yasaladi, fayl yuklanmaydi. Stvol -z ga qaragan, dasta (oʻng qoʻl joyi) markazda.
import { paint, weld } from './hajm.js';

const store = new WeakMap();
function looks(T) {
  if (!store.has(T)) store.set(T, {
    po: paint(T, '#2a2d31', 0.34, { metalness: 0.75 }), qora: paint(T, '#17181a', 0.62), yog: paint(T, '#8a4a20', 0.45), yashil: paint(T, '#4d5a36', 0.6), kumush: paint(T, '#a9adb3', 0.26, { metalness: 0.85 }), oyna: paint(T, '#2a4d7a', 0.05, { metalness: 0.9, emissive: '#16324f' }),
  });
  return store.get(T);
}
// Har qurol: bo'yoq -> qismlar. box: [en, bo'y, uzun], tube: [radius, uzunlik] (z bo'ylab).
function parts(T, kind) {
  const box = (x, y, z, at, turn = 0, round = 0.25) => [new T.RoundedBoxGeometry(x, y, z, 2, Math.min(x, y, z) * round), at, [turn, 0, 0]];
  const tube = (r, long, at, n = 14) => [new T.CylinderGeometry(r, r, long, n).rotateX(Math.PI / 2), at];
  // Yon ko'rinishi chizib olinadigan qism: nuqtalar [z, y].
  const side = (wide, points) => {
    const s = new T.Shape();
    points.forEach(([z, y], k) => (k ? s.lineTo(-z, y) : s.moveTo(-z, y)));
    return [new T.ExtrudeGeometry(s, { depth: wide - 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }).translate(0, 0, -(wide - 0.008) / 2).rotateY(Math.PI / 2), [0, 0, 0]];
  };
  if (kind === 'usp' || kind === 'deagle') {
    const big = kind === 'deagle';
    const k = big ? 1.18 : 1;
    const top = big ? 'kumush' : 'po';
    return {
      [top]: [box(0.03 * k, 0.034 * k, 0.2 * k, [0, 0.052 * k, -0.058 * k]), tube(0.0085 * k, 0.035, [0, 0.052 * k, -0.17 * k]), box(0.004, 0.01, 0.012, [0, 0.073 * k, -0.148 * k]), box(0.016, 0.01, 0.01, [0, 0.073 * k, 0.034 * k])],
      qora: [side(0.027 * k, [[0.045, 0.036], [-0.13 * k, 0.036], [-0.13 * k, 0.018], [-0.045, 0.014], [-0.018, -0.02], [-0.004, -0.098 * k], [0.052, -0.098 * k], [0.034, -0.005]]), [new T.TorusGeometry(0.021, 0.0035, 6, 14).rotateY(Math.PI / 2), [0, 0.003, -0.052]], ...[0, 1, 2, 3].map((j) => box(0.0315 * k, 0.026, 0.003, [0, 0.054 * k, 0.012 + j * 0.0075]))],
    };
  }
  if (kind === 'ak') return {
    po: [box(0.04, 0.056, 0.25, [0, 0.04, -0.075]), box(0.037, 0.022, 0.215, [0, 0.074, -0.06], 0, 0.45), tube(0.0095, 0.3, [0, 0.05, -0.47]), tube(0.0125, 0.05, [0, 0.05, -0.62]), box(0.012, 0.046, 0.014, [0, 0.082, -0.57]), tube(0.01, 0.19, [0, 0.081, -0.3]), box(0.02, 0.018, 0.05, [0, 0.09, -0.185]),
      box(0.026, 0.085, 0.066, [0, -0.02, -0.135], 0.16), box(0.026, 0.08, 0.064, [0, -0.085, -0.158], 0.42), box(0.026, 0.065, 0.06, [0, -0.135, -0.19], 0.66), [new T.TorusGeometry(0.024, 0.004, 6, 14).rotateY(Math.PI / 2), [0, -0.003, -0.062]]],
    yog: [box(0.044, 0.044, 0.17, [0, 0.042, -0.29], 0, 0.4), box(0.034, 0.028, 0.15, [0, 0.082, -0.285], 0, 0.45), side(0.036, [[0.05, 0.062], [0.05, 0.018], [0.13, 0.002], [0.33, -0.062], [0.335, 0.045], [0.14, 0.056]]), side(0.03, [[0.03, 0.016], [-0.014, 0.016], [0.012, -0.092], [0.052, -0.082]])],
    qora: [box(0.038, 0.11, 0.012, [0, -0.008, 0.338], 0.05)],
  };
  if (kind === 'm4') return {
    qora: [box(0.04, 0.062, 0.21, [0, 0.042, -0.06]), tube(0.026, 0.2, [0, 0.052, -0.265], 18), side(0.03, [[0.03, 0.016], [-0.014, 0.016], [0.012, -0.095], [0.052, -0.086]]), tube(0.014, 0.16, [0, 0.055, 0.12]), side(0.034, [[0.15, 0.076], [0.15, 0.02], [0.2, -0.025], [0.265, -0.055], [0.27, 0.078]]), box(0.026, 0.1, 0.06, [0, -0.032, -0.122], 0.06), box(0.026, 0.085, 0.058, [0, -0.11, -0.137], 0.26)],
    po: [tube(0.0085, 0.24, [0, 0.052, -0.47]), tube(0.0125, 0.05, [0, 0.052, -0.605]), box(0.01, 0.05, 0.016, [0, 0.088, -0.4]), box(0.02, 0.013, 0.14, [0, 0.112, -0.045]), box(0.016, 0.034, 0.016, [0, 0.09, -0.11]), box(0.016, 0.034, 0.016, [0, 0.09, 0.02]), [new T.TorusGeometry(0.023, 0.004, 6, 14).rotateY(Math.PI / 2), [0, -0.002, -0.058]], ...[0, 1, 2, 3, 4].map((j) => tube(0.0275, 0.006, [0, 0.052, -0.19 - j * 0.038], 18))],
  };
  if (kind === 'mp5') return {
    qora: [box(0.036, 0.06, 0.24, [0, 0.042, -0.06]), box(0.042, 0.046, 0.14, [0, 0.03, -0.235], 0, 0.45), side(0.029, [[0.03, 0.014], [-0.014, 0.014], [0.01, -0.09], [0.05, -0.082]]), tube(0.01, 0.2, [0.012, 0.05, 0.15]), tube(0.01, 0.2, [-0.012, 0.05, 0.15]), side(0.03, [[0.24, 0.076], [0.24, -0.05], [0.262, -0.055], [0.262, 0.078]])],
    po: [tube(0.016, 0.2, [0, 0.075, -0.2]), tube(0.0105, 0.11, [0, 0.048, -0.35]), [new T.TorusGeometry(0.018, 0.004, 6, 16), [0, 0.09, -0.33]], box(0.018, 0.02, 0.022, [0, 0.083, 0.035]), box(0.022, 0.085, 0.04, [0, -0.022, -0.125], 0.1), box(0.022, 0.075, 0.039, [0, -0.09, -0.137], 0.28), box(0.022, 0.05, 0.038, [0, -0.14, -0.155], 0.46), [new T.TorusGeometry(0.022, 0.004, 6, 14).rotateY(Math.PI / 2), [0, -0.004, -0.058]]],
  };
  return { // awp
    yashil: [side(0.05, [[-0.33, 0.045], [-0.33, 0.004], [-0.09, -0.01], [-0.03, 0], [0, -0.03], [0.02, -0.1], [0.065, -0.095], [0.085, -0.02], [0.15, -0.035], [0.37, -0.07], [0.37, 0.05], [0.27, 0.075], [0.12, 0.055], [0.06, 0.035]])],
    qora: [tube(0.0135, 0.5, [0, 0.062, -0.55]), tube(0.02, 0.07, [0, 0.062, -0.83]), box(0.032, 0.05, 0.27, [0, 0.055, -0.09], 0, 0.4), box(0.028, 0.06, 0.09, [0, -0.03, -0.125]), box(0.052, 0.125, 0.018, [0, -0.01, 0.376]), tube(0.014, 0.2, [0, 0.128, -0.06]), tube(0.022, 0.07, [0, 0.128, -0.19], 20), tube(0.02, 0.06, [0, 0.128, 0.065], 20), box(0.014, 0.05, 0.02, [0, 0.1, -0.11]), box(0.014, 0.05, 0.02, [0, 0.1, 0]), tube(0.0125, 0.03, [0.026, 0.128, -0.06])],
    po: [tube(0.007, 0.05, [0.03, 0.066, 0.005]), [new T.SphereGeometry(0.011, 10, 8), [0.046, 0.055, 0.03]], [new T.TorusGeometry(0.022, 0.004, 6, 14).rotateY(Math.PI / 2), [0, -0.018, -0.045]]],
    oyna: [tube(0.019, 0.002, [0, 0.128, -0.2255], 20), tube(0.017, 0.002, [0, 0.128, 0.0955], 20)],
  };
}
const ready = new WeakMap();
// Natija guruh: muzzle - oʻt chiqadigan joy, fore - chap qoʻl joyi.
export function gun(T, kind) {
  if (!ready.has(T)) ready.set(T, {});
  const all = ready.get(T);
  all[kind] ||= Object.entries(parts(T, kind)).map(([look, list]) => [weld(T, list), look]);
  const g = new T.Group();
  for (const [shape, look] of all[kind]) g.add(new T.Mesh(shape, looks(T)[look]));
  const small = kind === 'usp' || kind === 'deagle';
  g.muzzle = { usp: [0, 0.052, -0.2], deagle: [0, 0.062, -0.23], ak: [0, 0.05, -0.66], m4: [0, 0.052, -0.64], mp5: [0, 0.048, -0.42], awp: [0, 0.062, -0.88] }[kind];
  g.fore = small ? [0.004, -0.05, 0.012] : { ak: [0, 0.012, -0.29], m4: [0, 0.02, -0.27], mp5: [0, 0, -0.235], awp: [0, 0.005, -0.25] }[kind];
  g.small = small;
  return g;
}
