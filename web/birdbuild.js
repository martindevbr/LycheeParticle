// The build of each family of birds: outline of the body when it lies level (bill to the right), head [x, y, r],
// eye [x, y, r], tail root, hip, length of the leg, folded wing [x, y, length, height], open wing [length of the
// hand feathers, of the arm feathers, how pointed 0..1], up: how upright it perches, glide: "bound" closes the
// wings between bursts of beats, "soar" holds them out. The marks of birdbook.js are painted for a head at
// 62,-28 of radius 27; fit() moves them to the head of the build.
const { max, min } = Math;
export const BUILDS = {
  finch: { p: [[83, -30], [78, -43], [63, -50], [46, -45], [30, -35], [0, -28], [-36, -17], [-66, -3], [-66, 7], [-36, 22], [4, 32], [38, 29], [62, 13], [77, -13]], head: [62, -29, 21], eye: [70, -33, 4.6], tail: [-58, 1], hip: [6, 24], leg: 1, wing: [0, 0, 1, 0.94], open: [84, 60, 0.25], up: 0.46, glide: "bound" },
  thrush: { p: [[89, -38], [84, -50], [70, -56], [54, -51], [38, -38], [6, -27], [-36, -16], [-72, -3], [-72, 6], [-38, 20], [2, 29], [38, 23], [62, 4], [80, -21]], head: [69, -37, 19], eye: [76, -41, 4.4], tail: [-63, 1], hip: [6, 20], leg: 1.25, wing: [-2, 1, 1.06, 0.86], open: [96, 64, 0.3], up: 0.5, glide: "bound" },
  tit: { p: [[78, -26], [73, -42], [56, -49], [37, -44], [18, -34], [-10, -28], [-38, -16], [-58, -2], [-57, 9], [-30, 26], [4, 34], [36, 29], [58, 12], [73, -9]], head: [55, -27, 23], eye: [65, -31, 4.8], tail: [-50, 2], hip: [6, 26], leg: 0.9, wing: [-3, 1, 0.86, 0.94], open: [72, 56, 0.05], up: 0.36, glide: "bound" },
  wren: { p: [[76, -25], [71, -39], [56, -45], [39, -40], [18, -32], [-10, -29], [-38, -18], [-54, -4], [-52, 9], [-26, 27], [6, 35], [36, 29], [58, 11], [71, -9]], head: [55, -25, 21], eye: [65, -29, 4.6], tail: [-46, -4], cock: 0.75, hip: [2, 27], leg: 1.35, wing: [-6, 2, 0.74, 0.9], open: [62, 52, 0], up: 0.22, glide: "bound" },
  pecker: { p: [[93, -35], [87, -47], [71, -52], [55, -46], [38, -33], [6, -25], [-34, -17], [-70, -4], [-70, 5], [-38, 17], [0, 24], [32, 17], [54, -5], [80, -22]], head: [73, -34, 18], eye: [80, -38, 4.4], tail: [-60, 0], hip: [2, 16], leg: 1.05, wing: [-4, 2, 1.04, 0.84], open: [92, 66, 0.1], up: 0.6, glide: "bound" },
  swallow: { p: [[83, -17], [77, -28], [63, -34], [45, -31], [24, -27], [-6, -23], [-42, -13], [-72, -2], [-72, 4], [-42, 13], [-4, 20], [32, 18], [58, 7], [76, -6]], head: [63, -17, 18], eye: [71, -21, 4], tail: [-64, 1], hip: [4, 14], leg: 0.55, wing: [-4, 6, 1.42, 0.72], open: [138, 58, 1], up: 0.3, glide: "soar" },
  king: { p: [[85, -27], [77, -45], [56, -54], [32, -49], [12, -33], [-12, -25], [-40, -12], [-56, 0], [-54, 9], [-28, 23], [4, 31], [34, 27], [56, 12], [77, -10]], head: [57, -27, 27], eye: [70, -29, 4.8], tail: [-48, 3], hip: [2, 24], leg: 0.55, wing: [-6, 3, 0.86, 0.9], open: [80, 58, 0.3], up: 0.5 },
  parrot: { p: [[87, -36], [83, -50], [66, -57], [48, -51], [32, -37], [4, -27], [-36, -16], [-74, -2], [-74, 6], [-38, 18], [0, 26], [36, 23], [60, 7], [79, -17]], head: [66, -36, 21], eye: [73, -39, 4.4], tail: [-64, 2], hip: [4, 18], leg: 0.9, wing: [0, 1, 1.14, 0.84], open: [108, 58, 0.9], up: 0.72 },
  quail: { p: [[83, -48], [79, -58], [68, -61], [56, -55], [46, -42], [24, -34], [-16, -33], [-56, -20], [-76, 2], [-66, 20], [-30, 35], [10, 41], [42, 31], [62, 6], [74, -33]], head: [69, -47, 14.5], eye: [74, -50, 3.5], tail: [-66, 2], hip: [4, 32], leg: 1, wing: [-10, 6, 0.86, 1.14], open: [70, 60, 0], up: 0.12, run: 1 },
  owl: { p: [[80, -24], [76, -44], [56, -54], [30, -48], [6, -33], [-20, -26], [-48, -13], [-66, 0], [-64, 9], [-38, 22], [0, 28], [34, 23], [58, 14], [75, -4]], head: [54, -22, 29], eye: [70, -25, 7], tail: [-58, 2], hip: [0, 22], leg: 1, wing: [0, 0, 1, 1], open: [106, 74, 0], up: 0.4, glide: "soar" },
};
export const FAMILY = { sabia: "thrush", bem_te_vi: "thrush", joao_barro: "thrush", pardal: "finch", canario: "finch", tie_sangue: "finch", cruza_bico: "finch", chapim: "tit", uirapuru: "wren", pica_pau: "pecker", andorinha: "swallow", martim_pescador: "king", periquito: "parrot", codorna: "quail", buraqueira: "owl" };
export const buildOf = key => BUILDS[FAMILY[key]] || BUILDS.finch;
export function fit(b) {
  const [hx, hy, r] = b.head, k = r / 27, deep = max(...b.p.map(q => q[1])) / 36;
  return (X, Y) => { const u = min(1, max(0, (X - 30) / 24)), f = u * u * (3 - 2 * u), bx = X * 0.98, by = Y > 0 ? Y * deep : Y * 0.96; return [bx + (hx + (X - 62) * k - bx) * f, by + (hy + (Y + 28) * k - by) * f, 1 + (k - 1) * f]; };
}
// How much the wings rest 0..1: ph runs over five beats before it starts again.
export function glideOf(key, ph) {
  const b = buildOf(key), beat = ph / 6.28319, ease = v => { v = min(1, max(0, v)); return v * v * (3 - 2 * v); }; if (!b.glide) return 0;
  const from = b.glide === "soar" ? 1.6 : 3.05; return ease((beat - from) / 0.35) * ease((4.95 - beat) / 0.35);
}
