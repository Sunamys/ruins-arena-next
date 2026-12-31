import { brush, css, ellipse, gauss, hex, mix, path, reseed, rnd, settle, sheet, smooth, stroke, wash, type Pt, type RGB, type Sheet } from './paint';
import { H, STONES, W } from './sim';
export const TEAM = ['#c8552e', '#2f7396'] as const;
const down = Math.PI / 2;
const DYE: [RGB[], RGB[]] = [['#4a1f26', '#8e3428', '#cf5f33', '#eda05a', '#fbdba0'].map(hex), ['#1b2947', '#2a5072', '#4488a3', '#8bbfc0', '#dcecd6'].map(hex)];
const HIDE = ['#2c2430', '#5a4038', '#8e6847', '#c49c69', '#f0d9a6'].map(hex), STEEL = ['#2b3040', '#55616c', '#8d9a9b', '#c9cfc0', '#f8f3da'].map(hex), STRAW = ['#4b3a34', '#8a6b40', '#c39c55', '#e8cc85', '#fdf0c4'].map(hex);


export type Tones = RGB[];
export const INKS = { /** Arthur: a madder red cloak, a navy tunic, mail, brown leather and wool, a silver sword and lance, a tanned skin and a chestnut beard. */ /* Arthur, after the owner's picture: a royal blue tunic, a rose cloak with a lining the light turns to gold, sand-colored hose, gray-brown belts, brown gloves and boots, old gold, straw-blond hair and a silver blade. */ royal: ['#141f4c', '#1d3079', '#284392', '#385aa8', '#5d82c4'].map(hex) as Tones, rose: ['#5a2a30', '#7b4045', '#925156', '#a96a69', '#c79088'].map(hex) as Tones, sand: ['#74674c', '#94855f', '#a99a74', '#bdb08b', '#d8ceac'].map(hex) as Tones, girth: ['#4a4136', '#635849', '#786c5b', '#908472', '#b4a892'].map(hex) as Tones, glove: ['#2f1f19', '#48302a', '#5d4033', '#745241', '#967660'].map(hex) as Tones, boot: ['#46362a', '#5f4b38', '#76614a', '#8d775c', '#b09b7c'].map(hex) as Tones, ochre: ['#6b4a18', '#956d28', '#b88d3c', '#d5af5c', '#f3dc9c'].map(hex) as Tones, wheat: ['#8a6a3c', '#b18f56', '#cbab70', '#dfc48f', '#f3e3bc'].map(hex) as Tones, blade: ['#66727e', '#8b98a2', '#a9b4ba', '#c6cfd0', '#eef1ea'].map(hex) as Tones, fair: ['#c98e70', '#dba685', '#e7b898', '#efc8aa', '#f7dcc4'].map(hex) as Tones, madder: ['#3f0f17', '#6d1f28', '#96303a', '#b34a4c', '#cd776d'].map(hex) as Tones, navy: ['#121a34', '#1f2f56', '#2f4576', '#486293', '#7d94b8'].map(hex) as Tones, belt: ['#2a1710', '#4a2c1e', '#6b4430', '#8a5e44', '#b08a68'].map(hex) as Tones, umber: ['#2b221f', '#443833', '#5b4d45', '#746459', '#978679'].map(hex) as Tones, silver: ['#4b5468', '#8590a3', '#bcc5cf', '#e4e8e8', '#ffffff'].map(hex) as Tones, mail: ['#3c4252', '#5f6778', '#868f9d', '#adb5bd', '#d8dcdc'].map(hex) as Tones, king: ['#c2917a', '#d5a68a', '#e4ba9c', '#efceb1', '#f8dfc8'].map(hex) as Tones, bear: ['#2a1a12', '#46301f', '#634630', '#836044', '#a98663'].map(hex) as Tones, dye: DYE, hide: HIDE, steel: STEEL, straw: STRAW, orc: ['#26382f', '#3f5f3d', '#648548', '#93aa5c', '#cfd58c'].map(hex) as Tones, elf: ['#d0a084', '#dfb294', '#ebc4a5', '#f3d3b6', '#f9e1ca'].map(hex) as Tones, human: ['#c59a80', '#d9b397', '#e8c8ae', '#f2d9c3', '#fae8d8'].map(hex) as Tones, /** The Orc's plate, its edges, and old bone. */ night: ['#050408', '#100e14', '#1d1a23', '#322e3b', '#5f596b'].map(hex) as Tones, gold: ['#6b4210', '#a8711c', '#dba530', '#f5cf5c', '#fff3b8'].map(hex) as Tones, bone: ['#5c4a3c', '#94806a', '#c9b795', '#e8dcbc', '#fbf5e0'].map(hex) as Tones, /** Quiet cloths, with hardly any stroke in them. */ linen: ['#bdb4a6', '#cbc3b5', '#d8d1c4', '#e1dbcf', '#e8e3d9'].map(hex) as Tones, wool: ['#453a3d', '#4e4246', '#584b4f', '#625459', '#6c5e63'].map(hex) as Tones, /** Black cloth, and a bleached skull. */ jet: ['#121016', '#1e1b23', '#2a2730', '#393541', '#4d4856'].map(hex) as Tones, skull: ['#a39f98', '#d6d2ca', '#efece6', '#faf8f4', '#ffffff'].map(hex) as Tones, /** Sackcloth, and the darker rags over it. */ sack: ['#5a4a3b', '#7c6a55', '#9a866b', '#b39f82', '#cdbb9d'].map(hex) as Tones, rag: ['#39322d', '#524840', '#6b5f53', '#85786a', '#a19484'].map(hex) as Tones, silk: ['#a19cab', '#d3cdd6', '#efeae8', '#fcf8f0', '#ffffff'].map(hex) as Tones, raven: ['#0b0a0c', '#151216', '#211d22', '#352e34', '#574c52'].map(hex) as Tones, ash: ['#e6dcc6', '#eee6d3', '#f4eede', '#f9f4e8', '#fdfaf2'].map(hex) as Tones, copper: ['#4a2a28', '#8a4a36', '#bf6f49', '#e0a072', '#f6d6ad'].map(hex) as Tones, hair: ['#8a7048', '#c4a560', '#e6cd88', '#f6e6b2', '#fffae0'].map(hex) as Tones, wood: ['#75604f', '#ab9070', '#d3bb93', '#eddcb8', '#fbf3dc'].map(hex) as Tones, /* The demons' own colors. */ boss: ['#2a0d16', '#5f1a20', '#9c2f29', '#cf5f3c', '#f2ab74'].map(hex) as Tones, brute: ['#33202a', '#63383c', '#955048', '#c07a5c', '#e6b48a'].map(hex) as Tones, warlock: ['#3d3546', '#6d5c70', '#a08a94', '#cdb8b4', '#efdfd0'].map(hex) as Tones, priest: ['#2f2238', '#58406a', '#8764a0', '#b592c4', '#e0c8de'].map(hex) as Tones, imp: ['#4a1616', '#90301f', '#cf5a2c', '#ec9348', '#fbd18a'].map(hex) as Tones, soot: ['#17121c', '#2c212c', '#4b323a', '#7a4a45', '#b98262'].map(hex) as Tones, brass: ['#5a3a2a', '#96602f', '#cc8f3c', '#ecc065', '#fdeaae'].map(hex) as Tones, bark: ['#2f3440', '#5b4e4a', '#8f7a62', '#c9b083'].map(hex) as Tones };
/** A tile of brushed paint. `along` is the stroke direction; `hem` tears the lower edge like worn cloth. */
export function cloth(tones: Tones, sd: number, along = down, hem: boolean | 'rags' = false): HTMLCanvasElement {
  reseed(sd); const s = sheet(128, 128, 0, 0, 2), g = s.g, all = path([[-9, -9], [137, -9], [137, 137], [-9, 137]]); g.fillStyle = css(tones[1]!); g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 9; i++) wash(g, ellipse(rnd() * 128, rnd() * 128, 30, 26), tones[1 + i % (tones.length - 1)]!, 0.4, 7, 0.4);
  brush(s, all, [-6, -16, 140, 150], { n: 1500, len: 30, w: 4.6, a: 0.5, tones, flow: () => along, light: (x, y) => (hem ? 0.72 - y / 260 : 0.5) + Math.sin(x * 0.3) * 0.13, vary: 0.2 }); settle(s, 0.5);
  if (hem) { g.globalCompositeOperation = 'destination-out'; const rags = hem === 'rags'; if (rags) for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(12 + i * 32 + rnd() * 10, 62 + rnd() * 34, 1.6 + rnd() * 2, 4 + rnd() * 6, gauss() * 0.4, 0, 7); g.fill(); } for (let x = 0; x < 132; x += 5) { const d = rags ? 6 + rnd() ** 2 * 46 : 5 + rnd() * 17; g.beginPath(); g.moveTo(x - 4, 130); g.lineTo(x, 128 - d); g.lineTo(x + 4, 130); g.fill(); } g.globalCompositeOperation = 'source-over'; } return s.c;
}
/** Weathered stone, 256 world units square: washes, long upright strokes, pits, cracks and lichen. */
export function rock(): HTMLCanvasElement {
  reseed(72); const s = sheet(256, 256, 0, 0, 2), g = s.g, all = path([[-9, -9], [265, -9], [265, 265], [-9, 265]]), tones = ['#66789c', '#96a2b4', '#c3c5c0', '#e6dcbc', '#fff0c8'].map(hex); g.fillStyle = css(tones[2]!); g.fillRect(0, 0, 256, 256);
  const around = (x: number, y: number, f: (x: number, y: number) => void) => { for (const a of [-256, 0, 256]) for (const b of [-256, 0, 256]) if (x + a > -70 && x + a < 326 && y + b > -70 && y + b < 326) f(x + a, y + b); };
  for (let i = 0; i < 34; i++) { const c = tones[[1, 3, 2, 4, 1][i % 5]!]!, r = 26 + rnd() * 34; around(rnd() * 256, rnd() * 256, (x, y) => wash(g, ellipse(x, y, r * 0.75, r), c, 0.4, 7, 0.42)); }
  // Broad pools of blue and violet shade beside warm, bare paper, with the hard edge a wash leaves where it dries.
  for (let i = 0; i < 20; i++) { const c = hex(['#6f84b4', '#f3d490', '#93a0c6', '#a6b6b4', '#7b8db4'][i % 5]!), r = 20 + rnd() * 30, x0 = rnd() * 256, y0 = rnd() * 256, sd = 4000 + i; around(x0, y0, (x, y) => { reseed(sd); wash(g, ellipse(x, y, r * 0.7, r * 1.35), c, 0.46, 3, 0.2); }); reseed(5000 + i); }
  brush(s, all, [-10, -10, 276, 286], { n: 900, len: 38, w: 11, a: 0.3, tones, flow: x => down + Math.sin(x * 0.06) * 0.3, light: (x, y) => 0.55 + Math.sin(x * 0.0736) * 0.16 + Math.sin(y * 0.049 + x * 0.0245) * 0.12, vary: 0.24 });
  for (let i = 0; i < 9; i++) { let x = rnd() * 256, y = rnd() * 200, a = down + gauss() * 0.4; for (let k = 0; k < 6; k++) { stroke(g, x, y, a, 17, 3.4, css(tones[0]!, 0.5)); x += Math.cos(a) * 14; y += Math.sin(a) * 14; a += gauss() * 0.4; } }
  for (let i = 0; i < 60; i++) wash(g, ellipse(rnd() * 256, rnd() * 256, 1 + rnd() ** 3 * 3.5, 1.4 + rnd() ** 3 * 5), tones[rnd() * 2 | 0]!, 0.3, 3, 0.45);
  for (let i = 0; i < 16; i++) { const c = hex(['#d3b660', '#93a273', '#efe0b0', '#869a78'][i % 4]!), r = 4 + rnd() * 9; around(rnd() * 256, rnd() * 256, (x, y) => wash(g, ellipse(x, y, r, r * 0.8), c, 0.5, 5, 0.5)); } settle(s, 0.5); return s.c;
}
/** Close-cropped downland turf for the bank and the barrows, 256 units square. */
export function turf(): HTMLCanvasElement {
  reseed(74); const s = sheet(256, 256, 0, 0, 2), g = s.g, t = ['#5d8a78', '#93a865', '#cdc169', '#ecd98a'].map(hex); g.fillStyle = '#b0b768'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 24; i++) wash(g, ellipse(rnd() * 256, rnd() * 256, 40, 30), t[i % 4]!, 0.3, 6, 0.4); for (let i = 0; i < 1500; i++) stroke(g, rnd() * 256, rnd() * 262, -down + gauss() * 0.6, 9 + rnd() * 11, 3, css(mix(t[rnd() * 3 | 0]!, t[3]!, rnd() * 0.5), 0.5), gauss() * 0.3); settle(s, 0.45); return s.c;
}
/** A whole tree on transparent paper, 260 by 380 units. */
export function tree(kind: number): HTMLCanvasElement {
  reseed(500 + kind * 17); const s = sheet(260, 380, 130, 376, 1.7), g = s.g, t = ([['#1f4148', '#3d6e55', '#83a257', '#e0dc86'], ['#23504f', '#4d8161', '#a0b863', '#f0e59a'], ['#4c3a3f', '#96553c', '#d18d48', '#f6d588']][kind]!).map(hex), bark = INKS.bark, tr = smooth([[-24, 4], [-11, -60], [-9, -210], [9, -210], [13, -60], [28, 4]]), tp = path(tr); g.fillStyle = css(bark[1]!); g.fill(tp); brush(s, tp, [-34, -215, 70, 222], { n: 520, len: 34, w: 5, a: 0.5, tones: bark, flow: () => down, light: x => 0.55 - x / 40 });
  const lumps: [number, number, number][] = []; for (let i = 0; i < 15; i++) lumps.push([gauss() * 58, -235 + gauss() * 62, 40 + rnd() * 22]); lumps.sort((a, b) => a[1] - b[1]).reverse();
  for (const [x, y, r] of lumps) { const o = smooth(ellipse(x, y, r, r * 0.8, 10)); g.fillStyle = css(t[0]!, 0.97); g.fill(path(o)); for (let i = 0; i < r * 7; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.82, l = Math.max(0, Math.min(0.99, 0.5 - (py - y) / r * 0.42 - (px - x) / r * 0.24 + gauss() * 0.2)) * 3, k = l | 0; stroke(g, px, py, 0.9 + gauss(), 8 + rnd() * 9, 6.5, css(mix(t[k]!, t[k + 1]!, l - k), 0.72)); } } settle(s, 0.45); return s.c;
}
export function tuft(): HTMLCanvasElement { reseed(88); const s = sheet(48, 34, 24, 33, 3); for (let i = 0; i < 34; i++) stroke(s.g, gauss() * 9, 1, -down + gauss() * 0.5, 14 + rnd() * 17, 3.6, css(mix(hex('#6b937a'), hex('#e4d480'), rnd()), 0.95), gauss() * 0.25); return s.c; }
/** The sky straight overhead: a disc that meets the top of `sky` in the same blue. */
export function zenith(): HTMLCanvasElement {
  reseed(334); const s = sheet(1024, 1024, 512, 512, 1), g = s.g; g.fillStyle = HIGH; g.fillRect(-512, -512, 1024, 1024);
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 350; wash(g, ellipse(Math.cos(a) * r, Math.sin(a) * r, 60 + rnd() * 90, 18 + rnd() * 30), hex(['#b0cbd2', '#d3dfdf', '#f8f2e4', '#bccbd9', '#d8d3de'][i % 5]!), 0.36, 8, 0.42); } settle(s, 0.35); return s.c;
}
/** The blue where the two parts of the sky meet. */
export const HIGH = '#c4d5d6';
/** Where the sun stands on the painted sky, along its width. It must agree with `SUN` in `view.ts`. */
const EAST = 666;
/** Dawn over the far downs, after a watercolor the owner made: thin washes from blue to cream, gold where the sun comes up, and streaks of bare paper for clouds. It wraps around the arena. */
export function sky(): HTMLCanvasElement {
  reseed(333); const s = sheet(1024, 384, 0, 0, 2), g = s.g, q = g.createLinearGradient(0, 0, 0, 384); q.addColorStop(0, HIGH); q.addColorStop(0.24, '#e4e5d8'); q.addColorStop(0.44, '#f7ecd3'); q.addColorStop(0.76, '#f7e8bf'); q.addColorStop(0.88, '#f3d491'); q.addColorStop(1, '#e8c478'); g.fillStyle = q; g.fillRect(0, 0, 1024, 384);
  const round = (sd: number, f: (d: number) => void) => { for (const d of [-1024, 0, 1024]) { reseed(sd); f(d); } };
  for (let i = 0; i < 30; i++) { const x = rnd() * 1024, y = 60 + rnd() * 190; round(1000 + i, d => wash(g, ellipse(x + d, y, 90 + (i % 5) * 26, 12 + (i % 4) * 7), hex(['#cfdad8', '#e2d8e2', '#fbe8c4', '#c6d5da', '#f6d9bb'][i % 5]!), 0.42, 7, 0.36)); }
  for (const [r, h, c, a] of [[250, 104, '#fae3a4', 0.55], [165, 78, '#f8d06a', 0.55], [92, 52, '#f6b93f', 0.6], [30, 25, '#fff6d0', 0.9]] as const) wash(g, ellipse(EAST, 282, r, h, 14), hex(c), a, 12, 0.22);
  for (let i = 0; i < 15; i++) { const x = rnd() * 1024, y = 90 + rnd() * 160; round(2000 + i, d => { wash(g, ellipse(x + d, y, 26 + (i % 4) * 11, 4 + i % 3 * 2.4, 12), hex('#fffdf6'), 0.85, 5, 0.3); wash(g, ellipse(x + d + 30, y + 8, 18 + (i % 3) * 8, 3, 10), hex('#fffdf6'), 0.7, 4, 0.3); }); }
  for (const [y, c, h] of [[298, '#b9bfc0', 18], [320, '#93a39f', 22], [340, '#73917f', 20]] as const) { const o: Pt[] = []; for (let x = 0; x <= 1024; x += 16) o.push([x, y - (0.5 + 0.5 * Math.sin(x / 1024 * 6.283 * 5 + y)) * h - (x % 1024 ? rnd() : 0.5) * 7]); o.push([1024, 390], [0, 390]); g.fillStyle = c; g.globalAlpha = 0.88; g.fill(path(o)); g.globalAlpha = 1; } settle(s, 0.35); return s.c;
}
/** The downland inside the bank, painted once. */
export const M = 200;
/** The clearing before the Green Chapel: moss, wet leaves and a ring worn into the ground by whoever waits there. Laid out like the other ground, but only its middle is painted. */
export function paintGlade(): Sheet {
  reseed(414); const under = sheet(W + M * 2, H + M * 2, M, M, 0.8), g = under.g, X = W / 2, Y = H / 2, spot = (r: number): Pt => { const a = rnd() * 6.283, q = Math.sqrt(rnd()) * r; return [X + Math.cos(a) * q, Y + Math.sin(a) * q]; };
  g.fillStyle = '#4c6f42'; g.fillRect(-M, -M, W + M * 2, H + M * 2);
  for (let i = 0; i < 90; i++) { const [x, y] = spot(1000); wash(g, ellipse(x, y, 80 + rnd() * 150, 55 + rnd() * 100), hex(['#6f8f45', '#39604a', '#8a9a4c', '#2f5243', '#5f8a50'][i % 5]!), 0.4, 7, 0.42); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = 300 + Math.sin(i * 2.3) * 26; wash(g, ellipse(X + Math.cos(a) * r, Y + Math.sin(a) * r, 62, 44), hex('#8d8150'), 0.4, 6, 0.4); }
  for (let i = 0; i < 130; i++) { const [x, y] = spot(820), a = rnd() * 6.283, l = 40 + rnd() * 90, w = 8 + rnd() * 18, c = Math.cos(a), n = Math.sin(a); wash(g, ellipse(0, 0, l, w, 12).map(([u, v]) => [x + u * c - v * n, y + u * n + v * c] as Pt), hex(['#a3ae55', '#3d6b52', '#7f9a4a', '#c0b266', '#2c4d42'][i % 5]!), 0.45, 4, 0.22); }
  for (let i = 0; i < 2600; i++) { const [x, y] = spot(900); stroke(g, x, y, -down + gauss() * 0.8, 8 + rnd() * 11, 2.8, css(mix(hex('#34563f'), hex('#b9c266'), rnd()), 0.45), gauss() * 0.3); }
  for (let i = 0; i < 260; i++) { const [x, y] = spot(760); stroke(g, x, y, rnd() * 6.283, 8, 5, css(hex(['#b5742c', '#8f4a22', '#d3a03c'][i % 3]!), 0.75)); }
  for (const q of STONES) { if (q.lo) continue; wash(g, ellipse(q.x + 5, q.y + 5, q.w * 0.62, q.w * 0.62), hex('#23392f'), 0.5, 8, 0.2); }
  settle(under, 0.42); return under;
}
export function paintGround(): Sheet {
  reseed(909); const under = sheet(W + M * 2, H + M * 2, M, M, 1.35), g = under.g, T = ['#5d8a78', '#93a865', '#cdc169', '#ecd98a'].map(hex);
  g.fillStyle = '#b7bb68'; g.fillRect(-M, -M, W + M * 2, H + M * 2);
  for (let i = 0; i < 165; i++) wash(g, ellipse(rnd() * W, rnd() * H, 90 + rnd() * 190, 60 + rnd() * 120), [hex('#d9d38c'), hex('#7fa264'), hex('#c6c77c'), hex('#6b9672'), hex('#e3c98b')][i % 5]!, 0.36, 8, 0.4);
  // Long loaded strokes lie across the plain: gold where the sun falls, blue-green in the hollows, and here and there bare paper.
  for (let i = 0; i < 300; i++) { const x = rnd() * W, y = rnd() * H, a = 0.35 + Math.sin(x / 700 + y / 900) * 0.5 + gauss() * 0.16, l = 70 + rnd() * 170, w = 13 + rnd() * 30, c = Math.cos(a), n = Math.sin(a); wash(g, ellipse(0, 0, l, w, 12).map(([u, v]) => [x + u * c - v * n, y + u * n + v * c] as Pt), hex(['#e2c74e', '#739a84', '#d3c665', '#86a57e', '#e6b944', '#a3a552', '#5f8d80', '#cbd08a', '#f6efd6'][i % 9]!), i % 9 === 8 ? 0.4 : 0.5, 4, 0.2); }
  const X = W / 2, Y = H / 2, chalk = hex('#efe6c8'), at = (deg: number, r: number): Pt => [X + Math.sin(deg * Math.PI / 180) * r, Y - Math.cos(deg * Math.PI / 180) * r];
  // The Avenue comes in from the Heel Stone between two low banks.
  for (const d of [-1, 1]) for (let r = 850; r < 1400; r += 34) { wash(g, ellipse(X + d * 172, Y - r, 20, 30), hex('#5f8558'), 0.4, 6, 0.35); wash(g, ellipse(X + d * 148, Y - r, 14, 28), hex('#dcd592'), 0.42, 6, 0.35); }
  // Worn paths show the routes: around the circle, up the Avenue, and from each start to the middle.
  const walk = (pts: Pt[], w: number) => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i]!, pts[i + 1]!], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 60); for (let k = 0; k <= n; k++) wash(g, ellipse(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, w, w * 0.8), hex('#e8cf9d'), 0.38, 6, 0.4); } };
  walk(Array.from({ length: 31 }, (_, i) => at(i * 12, 960)), 46); walk([at(0, 1300), at(0, 780), at(0, 200)], 58); for (const d of [-1, 1]) { walk([at(d * 63, 1080), at(d * 60, 930), at(d * 60, 700), at(d * 40, 360), at(0, 60)], 54); walk([at(d * 139, 980), at(d * 156, 760), at(d * 160, 520)], 48); }
  // The Aubrey Holes: a ring of 56 chalk marks just inside the bank.
  for (let i = 0; i < 56; i++) { const [x, y] = at((i + 0.5) * 360 / 56, 1165); wash(g, ellipse(x, y, 17, 17), chalk, 0.85, 8, 0.16); wash(g, ellipse(x + 3, y + 3, 9, 9), hex('#c9c3a4'), 0.4, 5, 0.3); }
  for (let i = 0; i < 7000; i++) { const x = rnd() * W, y = rnd() * H; stroke(g, x, y, -down + gauss() * 0.7, 8 + rnd() * 10, 2.6, css(mix(T[rnd() * 3 | 0]!, T[3]!, rnd() * 0.5), 0.42), gauss() * 0.3); }
  for (let i = 0; i < 340; i++) { const x = rnd() * W, y = rnd() * H, c = [hex('#fff5dc'), hex('#efa389'), hex('#f3cd62'), hex('#b7a9d4')][i % 4]!; for (let j = 0; j < 5; j++) stroke(g, x, y, j * 1.26, 6, 5, css(c, 0.85)); }
  // Bare trodden earth and shade at the foot of every stone.
  for (const q of STONES) { if (q.lo) continue; const c = Math.cos(q.a), n = Math.sin(q.a), foot = (m: number, dx: number, dy: number): Pt[] => [[-1, -1], [0, -1.12], [1, -1], [1.08, 0], [1, 1], [0, 1.12], [-1, 1], [-1.08, 0]].map(([a, b]) => { const u = a! * (q.w / 2 + m), v = b! * (q.d / 2 + m); return [q.x + u * c - v * n + dx, q.y + u * n + v * c + dy]; }); wash(g, foot(26, 0, 0), hex('#cdb98a'), 0.5, 8, 0.16); wash(g, foot(12, 6, 6), hex('#4f6a78'), 0.5, 9, 0.1); }
  settle(under, 0.42); return under;
}

/** The golden dragon of the Pendragons, reared up with its wings spread, for Arthur's breastplate. It is laid on in gold leaf, with the strokes that shape it scored into it. */
export function pendragon(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!, t = INKS.gold, ink = (k: number) => `rgb(${t[k]!.join()})`;
  /** A limb: a smooth line that swells and tapers from `a` to `b`. */
  const limb = (pts: [number, number][], a: number, b: number, k = 3, swell = 0) => { const at = (t: number, k: 0 | 1) => { const s = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(s)), f = s - i, p = (j: number) => pts[Math.max(0, Math.min(pts.length - 1, j))]![k], [a, b, d, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f); }; for (const [grow, tone] of [[3.5, 1], [0, k]] as const) for (let n = 0; n <= 220; n++) { const q = n / 220, w = a + (b - a) * q + swell * Math.sin(Math.PI * q) + grow; g.fillStyle = grow ? ink(tone) : ink(Math.sin(n * 0.35) > 0.86 ? 2 : tone); g.beginPath(); g.arc(at(q, 0), at(q, 1), Math.max(0.6, w), 0, 7); g.fill(); } };
  const shape = (d: string, k = 3) => { const p = new Path2D(d); g.fillStyle = ink(k); g.fill(p); g.strokeStyle = ink(1); g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(p); };
  // Wings: three fingers of bone with a scalloped web between them.
  for (const [dx, sc] of [[0, 1], [1, 0.86]] as const) { g.save(); if (dx) { g.translate(512 - 18, 34); g.scale(-sc, sc); } shape('M236 226C214 150 150 92 34 62C58 98 66 122 64 152C40 156 24 166 14 184C46 184 66 196 78 218C62 228 54 242 52 262C88 246 118 250 138 270C160 246 196 236 236 246Z', 3); limb([[232, 228], [160, 138], [40, 66]], 7, 3, 4); limb([[230, 234], [150, 176], [66, 154]], 5, 2, 4); limb([[230, 240], [150, 214], [78, 220]], 5, 2, 4); g.restore(); }
  limb([[262, 322], [306, 372], [376, 372], [404, 314], [360, 282], [332, 316], [362, 334]], 22, 5); shape('M350 322L388 316L372 350Z', 3); // tail
  limb([[232, 320], [180, 338], [168, 388], [196, 428], [168, 470]], 24, 7); limb([[274, 330], [290, 384], [262, 424], [286, 474]], 24, 7); for (const [x, y] of [[166, 472], [286, 476]] as const) for (const d of [-26, -8, 10]) limb([[x, y - 4], [x + d - 8, y + 8], [x + d - 14, y + 20]], 5, 1.5, 4);
  limb([[196, 232], [140, 262], [110, 240], [86, 262]], 13, 5); limb([[214, 274], [160, 306], [120, 304], [98, 330]], 12, 5); for (const [x, y] of [[84, 264], [96, 332]] as const) for (const d of [-14, 0, 14]) limb([[x, y], [x - 12, y + d], [x - 24, y + d + 6]], 4, 1.2, 4);
  limb([[256, 336], [226, 276], [244, 204], [276, 156], [262, 104], [214, 92]], 40, 16, 3, 6);
  for (let k = 0; k < 9; k++) { const y = 322 - k * 17, x = 226 + Math.sin(k * 0.5) * 10 + k * 2.4; g.strokeStyle = ink(1); g.lineWidth = 4; g.beginPath(); g.arc(x, y - 10, 22 - k * 0.7, 0.5, 2.5); g.stroke(); }
  shape('M262 76C240 58 208 58 186 74L140 88C130 94 130 104 142 106L190 108L146 124C144 136 156 140 168 138C196 138 226 134 250 122Z', 4); limb([[250, 76], [278, 58], [316, 58]], 9, 1.5, 4); limb([[256, 92], [284, 84], [312, 92]], 7, 1.5, 4); g.fillStyle = ink(0); g.beginPath(); g.ellipse(210, 84, 9, 6, -0.3, 0, 7); g.fill();
  g.globalCompositeOperation = 'destination-out'; g.globalCompositeOperation = 'source-over'; return c;
}
/** Mail: rows of small rings, each row over the one below, lit from above. */
export function mailed(): HTMLCanvasElement {
  const c = cloth(INKS.mail, 36), g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); const n = 12, w = c.width / n, h = c.height / 14, ring = (x: number, y: number, ink: string, wide: number) => { g.strokeStyle = ink; g.lineWidth = w * wide; g.beginPath(); g.ellipse(x, y, w * 0.43, h * 0.62, 0, 0.15, Math.PI - 0.15); g.stroke(); };
  for (let r = -1; r < 15; r++) for (let i = -1; i <= n; i++) { const x = (i + 0.5 + (r & 1) * 0.5) * w, y = r * h + h * 0.4; ring(x, y + h * 0.16, '#30364699', 0.3); ring(x, y, (i * 7 + r * 5) % 4 ? '#aab2bb' : '#ccd2d4', 0.17); } return c;
}
/** A woven border: gold, edged and scrolled in the color of the cloth it is sewn to. It repeats sideways. */
export function braid(tones: Tones): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d')!, ink = (k: number) => `rgb(${tones[k]!.join()})`, v = vine('band'), q = v.getContext('2d')!; q.globalCompositeOperation = 'source-in'; q.fillStyle = ink(1); q.fillRect(0, 0, 256, 128);
  g.drawImage(cloth(INKS.gold, 78), 0, 0, 256, 128); g.drawImage(v, 0, 14, 256, 100); g.fillStyle = ink(1); for (const y of [10, 111]) g.fillRect(0, y, 256, 7); return c;
}

/** Engravings for the Elf's gold plate: vines in a darker gold. A `band` is a scroll of curls that repeats, to run round an edge; a `panel` is two mirrored vines that trace the inside of a plate up to its point and curl into it. Clear everywhere else. */
export function vine(kind: 'band' | 'panel'): HTMLCanvasElement {
  const band = kind === 'band', W = 256, H = band ? 128 : 384, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, inks = ['#96600f', '#a06a14', '#ab751b']; let n = 0;
  // Everything is drawn once more on each side for a band, so its ends meet, or mirrored for a panel.
  const twice = (draw: () => void) => { for (const d of band ? [-1, 0, 1] : [1, -1]) { g.save(); if (band) g.translate(d * W, 0); else { g.translate(W / 2, 0); g.scale(d, 1); } draw(); g.restore(); } n++; };
  const dab = (x: number, y: number, r: number, k = n) => { g.fillStyle = inks[Math.floor(k) % 3]!; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const line = (at: (t: number) => [number, number], r0: number, r1: number) => twice(() => { for (let k = 0; k <= 240; k++) { const t = k / 240; dab(...at(t), r0 + (r1 - r0) * t, n + t * 5); } });
  /** A tendril that leaves (x, y) heading `a` and winds in on itself, to the left or right. */
  const curl = (x: number, y: number, a: number, turn: number, R: number, r: number, wind = 7.4) => { const cx = x - Math.sin(a) * R * turn, cy = y + Math.cos(a) * R * turn, b = Math.atan2(y - cy, x - cx); line(t => { const q = b + turn * wind * t, l = R * (1 - 0.82 * t ** 0.8); return [cx + Math.cos(q) * l, cy + Math.sin(q) * l]; }, r, r * 0.62); };
  const leaf = (x: number, y: number, a: number, l: number) => twice(() => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = inks[n % 3]!; g.beginPath(); g.moveTo(-3, 0); g.bezierCurveTo(l * 0.2, l * 0.5, l * 0.68, l * 0.4, l, 0); g.bezierCurveTo(l * 0.68, -l * 0.4, l * 0.2, -l * 0.5, -3, 0); g.fill(); g.restore(); });
  if (band) { const at = (x: number): [number, number] => [x, 64 + Math.sin(x / W * 2 * Math.PI) * 34]; line(t => at(t * W), 8, 8); curl(...at(22), 0.45, -1, 30, 7, 6.2); curl(...at(150), -0.45, 1, 30, 7, 6.2); leaf(...at(100), 0.95, 36); leaf(...at(228), -0.95, 36); leaf(...at(52), 0.5, 30); leaf(...at(180), -0.5, 30); return c; }
  const edge: [number, number][] = [[0, 368], [58, 346], [104, 288], [112, 206], [96, 122], [54, 56], [0, 14]], at = (t: number): [number, number] => { const s = t * (edge.length - 1), i = Math.min(edge.length - 2, Math.floor(s)), f = s - i, p = (j: number, k: 0 | 1) => (edge[Math.max(0, Math.min(edge.length - 1, j))]!)[k]; return ([0, 1] as const).map(k => 0.5 * (2 * p(i, k) + (p(i + 1, k) - p(i - 1, k)) * f + (2 * p(i - 1, k) - 5 * p(i, k) + 4 * p(i + 1, k) - p(i + 2, k)) * f * f + (3 * p(i, k) - p(i - 1, k) - 3 * p(i + 1, k) + p(i + 2, k)) * f ** 3)) as [number, number]; };
  line(at, 9.5, 6.5); curl(...at(0.17), -1.75, -1, 47, 9, 7); curl(...at(0.5), -1.95, -1, 46, 8.5, 7); curl(...at(0.77), -2.6, -1, 21, 7, 5);
  // Leaves lie along the vine, and one long one stands in the middle.
  leaf(...at(0.36), -2.05, 52); leaf(...at(0.66), -2.35, 46); leaf(0, 356, -Math.PI / 2, 74); leaf(0, 92, -Math.PI / 2, 50); return c;
}
