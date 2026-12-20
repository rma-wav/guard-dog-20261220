// World's Worst Guard Dog: The Snack Heist
// One wordless 1024x1024 PNG: a proud guard dog helps a raccoon raid snacks.
//
// Selection record (20 candidates, 4 families):
// A "living ladder" family:
//  A1 dog as step-stool, raccoon climbs its head to the jar
//  A2 dog stands tall, raccoon balances on its raised paws
//  A3 dog's snout is a ramp, cookies slide down into a sack
//  A4 dog bends over, raccoon surfs its back onto the counter
//  A5 dog holds a chair steady while raccoon reaches the shelf
// B "waiter / presenter" family:
//  B1 dog holds the jar lid open like a cloche, raccoon dives in
//  B2 dog presents a tray of snacks with a towel over one paw
//  B3 dog pours the whole cookie jar into raccoon's sack
//  B4 dog rings a service bell, raccoon stuffs its cheeks
//  B5 dog holds a menu-sized cracker while raccoon loads up
// C "heist accomplice" family:
//  C1 dog holds a flashlight in its mouth, spotlighting the thief
//  C2 dog holds the loot sack open under the counter edge
//  C3 dog wears a tiny mask matching the raccoon's natural mask
//  C4 dog keeps lookout the wrong way, tail wagging, as snacks fly
//  C5 dog paws a cookie trail across the floor to the counter
// D "celebration" family:
//  D1 dog applauds while raccoon juggles three cookies
//  D2 dog and raccoon high-five over an empty jar
//  D3 dog blows a party horn as crumbs rain down
//  D4 dog poses for a photo beside the stuffed-cheek thief
//  D5 dog gives a thumbs-up paw, raccoon gives one back
//
// 5-axis scoring (instant read / dog pride / thief joy / wordless clarity /
// freshness), each 0-5, top candidates:
//  A2 5/4/4/5/3=21   B1 5/5/5/4/3=22   B3 4/4/4/5/2=19
//  C1 5/5/4/5/5=24   C2 5/4/5/5/3=22   C4 4/5/4/4/4=21
//  D2 4/5/5/4/3=21   D5 3/5/4/3/2=17
// Pairwise tournament, top 5:
//  C1 beats B1 (flashlight says "accomplice" faster than a cloche)
//  C2 beats A2 (an open loot sack reads at thumbnail size)
//  C1 beats C2 (spotlight beam ties dog, thief and snacks in one line)
//  B1 beats D2 (helping beats celebrating after the fact)
//  Final: C1+C2 merged beats B1 alone (two helping actions, one frame)
// Three compressions of the winning gag:
//  1. Cut the kitchen to wall, counter, shelf jars: nothing competes.
//  2. Merge lookout + helper: flashlight in mouth, sack in one paw,
//     presenting paw toward the thief, tail wagging with motion arcs.
//  3. One snack type repeated (cookies) so the loot reads instantly;
//     raccoon cheeks stuffed, a cookie mid-air on its way to the sack.
// Final scene: the dog, wearing a guard cap and star badge, proudly
// spotlights the raccoon with a flashlight held in its mouth while
// holding the loot sack open; the raccoon, cheeks bulging, tosses
// cookies from the counter jar into the sack. No words anywhere.

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type RGB = [number, number, number];
const OUT = 1024;
const SS = 2; // supersample factor, downsampled for anti-aliasing
const W = OUT * SS;

const INK: RGB = [59, 42, 32];
const CREAM: RGB = [255, 243, 214];
const GOLD: RGB = [242, 183, 84];
const GOLD_D: RGB = [214, 141, 52];
const BROWN: RGB = [146, 94, 52];
const RED: RGB = [214, 69, 65];
const NAVY: RGB = [44, 62, 102];
const GRAY: RGB = [128, 133, 142];
const GRAY_D: RGB = [74, 78, 88];
const TEAL: RGB = [72, 148, 146];

class Canvas {
  px = new Uint8Array(W * W * 3);
  blend(x: number, y: number, c: RGB, a: number) {
    if (x < 0 || y < 0 || x >= W || y >= W) return;
    const i = (y * W + x) * 3;
    this.px[i] = Math.round(this.px[i] * (1 - a) + c[0] * a);
    this.px[i + 1] = Math.round(this.px[i + 1] * (1 - a) + c[1] * a);
    this.px[i + 2] = Math.round(this.px[i + 2] * (1 - a) + c[2] * a);
  }
  shape(
    x0: number, y0: number, x1: number, y1: number,
    test: (x: number, y: number) => boolean, c: RGB, a = 1,
  ) {
    const xa = Math.max(0, Math.floor(x0 * SS)), xb = Math.min(W - 1, Math.ceil(x1 * SS));
    const ya = Math.max(0, Math.floor(y0 * SS)), yb = Math.min(W - 1, Math.ceil(y1 * SS));
    for (let y = ya; y <= yb; y++)
      for (let x = xa; x <= xb; x++)
        if (test(x / SS, y / SS)) this.blend(x, y, c, a);
  }
  rect(x: number, y: number, w: number, h: number, c: RGB, a = 1) {
    this.shape(x, y, x + w, y + h, (px, py) => px >= x && px < x + w && py >= y && py < y + h, c, a);
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, rot = 0, a = 1) {
    const r = Math.max(rx, ry) + 2, cos = Math.cos(-rot), sin = Math.sin(-rot);
    this.shape(cx - r, cy - r, cx + r, cy + r, (px, py) => {
      const dx = px - cx, dy = py - cy;
      const u = (dx * cos - dy * sin) / rx, v = (dx * sin + dy * cos) / ry;
      return u * u + v * v <= 1;
    }, c, a);
  }
  // ellipse with a dark outline ring of roughly `ow` pixels
  ellO(cx: number, cy: number, rx: number, ry: number, c: RGB, rot = 0, ow = 7) {
    this.ellipse(cx, cy, rx + ow, ry + ow, INK, rot);
    this.ellipse(cx, cy, rx, ry, c, rot);
  }
  circle(cx: number, cy: number, r: number, c: RGB, a = 1) {
    this.ellipse(cx, cy, r, r, c, 0, a);
  }
  circO(cx: number, cy: number, r: number, c: RGB, ow = 7) {
    this.ellO(cx, cy, r, r, c, 0, ow);
  }
  rrect(x: number, y: number, w: number, h: number, r: number, c: RGB, a = 1) {
    this.shape(x, y, x + w, y + h, (px, py) => {
      const qx = Math.max(x + r - px, 0, px - (x + w - r));
      const qy = Math.max(y + r - py, 0, py - (y + h - r));
      return qx * qx + qy * qy <= r * r && px >= x && px <= x + w && py >= y && py <= y + h;
    }, c, a);
  }
  rrectO(x: number, y: number, w: number, h: number, r: number, c: RGB, ow = 7) {
    this.rrect(x - ow, y - ow, w + 2 * ow, h + 2 * ow, r + ow, INK);
    this.rrect(x, y, w, h, r, c);
  }
  poly(pts: [number, number][], c: RGB, a = 1) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    this.shape(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (px, py) => {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)
          inside = !inside;
      }
      return inside;
    }, c, a);
  }
  capsule(x1: number, y1: number, x2: number, y2: number, r: number, c: RGB, a = 1) {
    const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy || 1;
    this.shape(
      Math.min(x1, x2) - r - 2, Math.min(y1, y2) - r - 2,
      Math.max(x1, x2) + r + 2, Math.max(y1, y2) + r + 2,
      (px, py) => {
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
        const ex = px - (x1 + t * dx), ey = py - (y1 + t * dy);
        return ex * ex + ey * ey <= r * r;
      }, c, a);
  }
  // thick outlined limb: dark pass slightly wider, then colour pass
  limb(x1: number, y1: number, x2: number, y2: number, r: number, c: RGB) {
    this.capsule(x1, y1, x2, y2, r + 7, INK);
    this.capsule(x1, y1, x2, y2, r, c);
  }
  curve(pts: [number, number][], r: number, c: RGB, a = 1) {
    for (let i = 0; i + 1 < pts.length; i++)
      this.capsule(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], r, c, a);
  }
  curveO(pts: [number, number][], r: number, c: RGB) {
    this.curve(pts, r + 7, INK);
    this.curve(pts, r, c);
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, r: number, c: RGB) {
    const pts: [number, number][] = [];
    const n = 28;
    for (let i = 0; i <= n; i++) {
      const t = a0 + ((a1 - a0) * i) / n;
      pts.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]);
    }
    this.curve(pts, r, c);
  }
  star(cx: number, cy: number, r: number, c: RGB) {
    const pts: [number, number][] = [];
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const t = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push([cx + rad * Math.cos(t), cy + rad * Math.sin(t)]);
    }
    this.poly(pts, INK);
    const inner = pts.map(([x, y]): [number, number] => [cx + (x - cx) * 0.82, cy + (y - cy) * 0.82]);
    this.poly(inner, c);
  }
  cookie(cx: number, cy: number, r: number, rot = 0) {
    this.circO(cx, cy, r, [222, 168, 96], Math.max(4, r * 0.14));
    const chips: [number, number][] = [[-0.4, -0.3], [0.35, -0.45], [0.1, 0.15], [-0.45, 0.4], [0.5, 0.45], [-0.05, -0.65]];
    for (const [u, v] of chips) {
      const x = cx + (u * Math.cos(rot) - v * Math.sin(rot)) * r;
      const y = cy + (u * Math.sin(rot) + v * Math.cos(rot)) * r;
      this.circle(x, y, r * 0.16, [110, 66, 34]);
    }
  }
  sparkle(cx: number, cy: number, r: number, c: RGB) {
    this.poly([[cx, cy - r], [cx + r * 0.28, cy - r * 0.28], [cx + r, cy],
      [cx + r * 0.28, cy + r * 0.28], [cx, cy + r], [cx - r * 0.28, cy + r * 0.28],
      [cx - r, cy], [cx - r * 0.28, cy - r * 0.28]], c);
  }
  heart(cx: number, cy: number, s: number, c: RGB) {
    this.circle(cx - s * 0.5, cy - s * 0.25, s * 0.55, c);
    this.circle(cx + s * 0.5, cy - s * 0.25, s * 0.55, c);
    this.poly([[cx - s, cy], [cx + s, cy], [cx, cy + s * 1.25]], c);
  }
  downsample(): Uint8Array {
    const out = new Uint8Array(OUT * OUT * 3);
    for (let y = 0; y < OUT; y++)
      for (let x = 0; x < OUT; x++) {
        let r = 0, g = 0, b = 0;
        for (let dy = 0; dy < SS; dy++)
          for (let dx = 0; dx < SS; dx++) {
            const i = ((y * SS + dy) * W + x * SS + dx) * 3;
            r += this.px[i]; g += this.px[i + 1]; b += this.px[i + 2];
          }
        const o = (y * OUT + x) * 3, n = SS * SS;
        out[o] = Math.round(r / n); out[o + 1] = Math.round(g / n); out[o + 2] = Math.round(b / n);
      }
    return out;
  }
}

// --- PNG encoding (no dependencies) ---
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), Buffer.from(data)]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePng(rgb: Uint8Array): Buffer {
  const raw = Buffer.alloc(OUT * (OUT * 3 + 1));
  for (let y = 0; y < OUT; y++) {
    raw[y * (OUT * 3 + 1)] = 0; // filter: none
    raw.set(rgb.subarray(y * OUT * 3, (y + 1) * OUT * 3), y * (OUT * 3 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(OUT, 0); ihdr.writeUInt32BE(OUT, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit truecolour
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", new Uint8Array(0)),
  ]);
}

// --- Scene ---
function drawScene(): Canvas {
  const c = new Canvas();

  // Kitchen wall, warm gradient with faint tiles
  for (let y = 0; y < 1024; y += 8) {
    const t = y / 1024;
    c.rect(0, y, 1024, 8, [
      Math.round(250 - 34 * t), Math.round(231 - 52 * t), Math.round(196 - 62 * t),
    ]);
  }
  for (let x = 0; x <= 1024; x += 128) c.rect(x, 0, 3, 620, [255, 255, 255], 0.16);
  for (let y = 0; y <= 620; y += 104) c.rect(0, y, 1024, 3, [255, 255, 255], 0.16);

  // Night window, top left
  c.rrectO(52, 58, 224, 262, 22, [38, 52, 92], 9);
  c.circle(205, 140, 40, [255, 238, 170]);
  c.circle(188, 128, 36, [38, 52, 92]);
  for (const [x, y, r] of [[105, 110, 9], [140, 205, 7], [235, 245, 8], [95, 270, 6]] as const)
    c.sparkle(x, y, r, [255, 244, 190]);
  c.rect(158, 58, 10, 262, INK);
  c.rect(52, 182, 224, 10, INK);

  // Shelf with plain jars (no labels, no lettering)
  c.rrectO(632, 208, 356, 20, 8, BROWN, 6);
  const jars: [number, number, number, RGB][] = [
    [652, 118, 62, [233, 150, 120]], [732, 96, 74, [150, 196, 170]],
    [824, 126, 56, [240, 205, 120]], [896, 104, 68, [170, 180, 225]],
  ];
  for (const [x, y, w, col] of jars) {
    c.rrectO(x, y, w, 208 - y, 14, col, 6);
    c.rrectO(x - 4, y - 18, w + 8, 24, 9, RED, 5);
    c.circle(x + w / 2, y + 42, 13, [255, 255, 255], 0.35);
  }

  // Floor and rug
  c.rect(0, 902, 1024, 122, [164, 108, 66]);
  for (let x = 40; x < 1024; x += 150) c.rect(x, 902, 4, 122, [130, 82, 48], 0.7);
  c.ellipse(300, 968, 285, 52, [196, 84, 76], 0, 0.85);
  c.ellipse(300, 968, 225, 38, [222, 120, 96], 0, 0.9);

  // Counter and cabinets
  c.rect(402, 648, 622, 376, [52, 110, 108]);
  for (const x of [438, 640, 842]) {
    c.rrect(x, 682, 168, 300, 18, [62, 126, 122]);
    c.rrect(x + 18, 700, 132, 264, 14, [52, 110, 108]);
    c.circle(x + 146, 832, 11, [255, 205, 64]);
  }
  c.rrectO(382, 602, 642, 54, 16, [186, 124, 72], 8);
  c.rect(398, 612, 610, 10, [226, 168, 104]);

  // Flashlight beam, tying dog to thief and jar
  c.poly([[606, 440], [692, 306], [930, 412], [806, 624], [618, 548]], [255, 214, 92], 0.46);
  c.capsule(606, 442, 700, 318, 5, [240, 190, 70], 0.8);
  c.capsule(612, 478, 812, 612, 5, [240, 190, 70], 0.8);
  c.ellipse(772, 462, 205, 168, [255, 232, 150], 0, 0.30);

  // Cookie jar on the counter, lid off and leaning
  c.ellO(492, 596, 52, 20, RED, 0.5, 6);
  c.rrectO(502, 466, 138, 142, 30, [196, 228, 232], 7);
  c.cookie(545, 548, 34, 0.4);
  c.cookie(598, 570, 30, 1.2);
  c.cookie(575, 512, 28, 2.1);
  c.rrectO(492, 442, 158, 38, 16, [150, 200, 208], 7);
  c.ellipse(571, 461, 62, 14, [92, 62, 38]);

  // Donut stack and cheese wedge, right end of the counter
  c.ellO(948, 588, 58, 26, [222, 168, 96], 0, 6);
  c.ellO(948, 560, 54, 25, [238, 138, 168], 0, 6);
  c.ellipse(948, 556, 18, 9, [186, 124, 72]);
  c.poly([[838, 606], [928, 606], [928, 548]], INK);
  c.poly([[846, 600], [920, 600], [920, 558]], [250, 198, 74]);
  c.circle(898, 586, 10, [222, 164, 48]);
  c.circle(874, 594, 7, [222, 164, 48]);

  // Raccoon tail, striped, curling up behind the body
  const tail: [number, number][] = [[848, 548], [922, 506], [952, 424], [934, 348]];
  c.curveO(tail, 40, GRAY);
  for (const [x, y] of [[902, 518], [940, 458], [944, 396]] as const)
    c.capsule(x - 28, y + 18, x + 24, y - 20, 14, GRAY_D);

  // Raccoon body and feet
  c.ellO(688, 614, 54, 24, GRAY_D, 0, 6);
  c.ellO(838, 614, 54, 24, GRAY_D, 0, 6);
  c.ellO(765, 508, 120, 114, GRAY, 0, 8);
  c.ellipse(762, 536, 74, 80, CREAM);

  // Raccoon arms: one paw in the jar, one holding a cookie high
  c.limb(682, 500, 592, 468, 30, GRAY);
  c.limb(848, 496, 904, 424, 30, GRAY);
  c.cookie(922, 404, 36, 0.7);
  c.circO(902, 428, 30, GRAY_D, 6);

  // Raccoon head: ears, mask, stuffed cheeks
  c.poly([[682, 322], [700, 252], [748, 300]], INK);
  c.poly([[690, 314], [704, 270], [736, 300]], GRAY);
  c.poly([[696, 306], [706, 282], [726, 300]], [238, 160, 168]);
  c.poly([[848, 322], [830, 252], [782, 300]], INK);
  c.poly([[840, 314], [826, 270], [794, 300]], GRAY);
  c.poly([[834, 306], [824, 282], [804, 300]], [238, 160, 168]);
  c.circO(765, 368, 94, GRAY, 8);
  c.circO(684, 430, 44, CREAM, 6);
  c.circO(846, 430, 44, CREAM, 6);
  c.ellipse(765, 428, 52, 38, CREAM);
  c.ellipse(765, 362, 90, 44, GRAY_D, -0.04);
  c.circle(724, 356, 21, [255, 255, 255]);
  c.circle(806, 356, 21, [255, 255, 255]);
  c.circle(716, 362, 10, INK);
  c.circle(798, 362, 10, INK);
  c.circle(712, 358, 3.5, [255, 255, 255]);
  c.circle(794, 358, 3.5, [255, 255, 255]);
  c.ellO(765, 408, 19, 14, INK, 0, 3);
  c.arc(765, 424, 26, 18, 0.25, Math.PI - 0.25, 6, INK);
  for (const [x, y] of [[672, 452], [700, 462], [858, 452], [832, 464]] as const)
    c.circle(x, y, 5, [160, 104, 58]);

  // Cookies mid-air on the way to the sack, with a dotted trail
  c.cookie(648, 648, 31, 0.9);
  c.cookie(618, 716, 27, 2.0);
  for (const [x, y] of [[676, 600], [664, 690], [640, 756]] as const)
    c.circle(x, y, 6, [160, 104, 58], 0.75);

  // Dog tail wagging hard, with motion arcs
  c.curveO([[190, 770], [118, 716], [104, 622]], 34, GOLD_D);
  c.arc(118, 672, 72, 104, Math.PI * 0.74, Math.PI * 1.26, 8, INK);
  c.arc(118, 672, 102, 138, Math.PI * 0.80, Math.PI * 1.20, 8, INK);

  // Dog body, belly, feet
  c.ellO(302, 702, 178, 268, GOLD, -0.07, 9);
  c.ellipse(334, 736, 108, 190, CREAM, -0.05);
  c.ellO(212, 958, 88, 38, GOLD_D, 0, 7);
  c.ellO(398, 958, 88, 38, GOLD_D, 0, 7);
  for (const x of [182, 222, 368, 408]) c.capsule(x, 936, x, 962, 5, INK);

  // Presenting paw toward the thief, pads showing
  c.limb(418, 606, 540, 512, 42, GOLD);
  c.circO(562, 498, 50, GOLD, 8);
  c.ellipse(562, 512, 24, 18, [238, 150, 150]);
  for (const [x, y] of [[532, 478], [562, 468], [592, 478]] as const)
    c.circle(x, y, 11, [238, 150, 150]);

  // Sack arm reaching to the loot sack
  c.limb(428, 724, 548, 802, 42, GOLD);

  // Loot sack, held open in front of the cabinets
  const sack: [number, number][] = [[516, 792], [704, 792], [740, 964], [482, 964]];
  c.poly(sack, [190, 145, 90]);
  c.curve([...sack, sack[0]], 8, INK);
  c.ellipse(610, 792, 100, 32, INK);
  c.ellipse(610, 790, 88, 25, [92, 62, 38]);
  c.cookie(548, 776, 35, 0.3);
  c.cookie(614, 762, 39, 1.4);
  c.cookie(678, 778, 33, 2.4);
  c.rrect(566, 856, 88, 72, 12, [168, 122, 72]);
  c.rrect(578, 868, 64, 48, 9, [190, 145, 90]);
  c.circO(540, 806, 38, GOLD, 7); // paw gripping the sack rim

  // Dog ears and head
  c.ellO(182, 348, 62, 138, BROWN, 0.34, 8);
  c.ellO(458, 322, 56, 124, BROWN, -0.42, 8);
  c.circO(320, 338, 160, GOLD, 9);
  c.ellipse(388, 414, 108, 80, CREAM, -0.06);
  c.circle(208, 428, 30, [244, 150, 140], 0.55);
  c.circle(452, 300, 24, [244, 150, 140], 0.45);

  // Guard cap, tilted, with a gold star
  const dome: [number, number][] = [];
  for (let i = 0; i <= 24; i++) {
    const t = Math.PI + (Math.PI * i) / 24;
    dome.push([318 + 142 * Math.cos(t), 238 + 100 * Math.sin(t)]);
  }
  c.poly(dome, NAVY);
  c.curve(dome, 8, INK);
  c.ellO(438, 240, 88, 26, [58, 80, 128], 0.20, 7);
  c.circle(318, 140, 15, [255, 205, 64]);
  c.star(318, 198, 30, [255, 205, 64]);

  // Happy closed eyes, raised brows: pure dopey pride
  c.arc(252, 330, 44, 34, Math.PI * 1.08, Math.PI * 1.92, 10, INK);
  c.arc(388, 322, 42, 32, Math.PI * 1.08, Math.PI * 1.92, 10, INK);
  c.arc(252, 288, 46, 30, Math.PI * 1.15, Math.PI * 1.85, 8, BROWN);
  c.arc(390, 280, 44, 28, Math.PI * 1.15, Math.PI * 1.85, 8, BROWN);

  // Snout, nose, tongue lolling out the side
  c.ellO(448, 408, 90, 64, CREAM, -0.10, 8);
  c.ellO(518, 378, 35, 27, INK, -0.2, 4);
  c.circle(506, 368, 9, [255, 255, 255], 0.85);
  c.arc(452, 432, 52, 34, 0.15, Math.PI * 0.72, 8, INK);
  c.ellO(414, 478, 30, 50, [240, 128, 140], 0.22, 6);
  c.capsule(420, 448, 408, 500, 4, [205, 92, 108]);

  // Flashlight gripped in the mouth, aimed at the thief
  c.limb(492, 430, 566, 452, 23, RED);
  c.poly([[550, 416], [616, 432], [608, 492], [546, 484]], INK);
  c.poly([[558, 426], [606, 440], [600, 482], [554, 476]], NAVY);
  c.ellipse(610, 461, 14, 26, [255, 238, 160], 0.25);

  // Collar and chest badge
  c.curveO([[228, 498], [282, 530], [352, 532], [428, 492]], 14, RED);
  c.star(322, 640, 44, [255, 205, 64]);

  // Pride sparkles and a small heart
  c.sparkle(128, 238, 26, [255, 205, 64]);
  c.sparkle(512, 168, 20, [255, 205, 64]);
  c.sparkle(566, 300, 15, [255, 205, 64]);
  c.heart(150, 520, 24, RED);
  c.heart(596, 600, 15, [238, 138, 168]);

  // Spotlight wash over the heist so the beam reads at a glance
  c.poly([[612, 442], [700, 312], [928, 414], [808, 620], [624, 544]], [255, 206, 80], 0.20);
  c.capsule(614, 444, 684, 344, 5, [238, 182, 60], 0.85);
  c.capsule(618, 480, 806, 606, 5, [238, 182, 60], 0.85);

  return c;
}

function main() {
  const png = encodePng(drawScene().downsample());
  if (OUT !== 1024) throw new Error("entry must be 1024x1024");
  if (png.length > 1048576) throw new Error(`entry.png too large: ${png.length} bytes`);
  if (png[0] !== 137 || png[1] !== 80 || png[2] !== 78 || png[3] !== 71)
    throw new Error("not a PNG");
  const dir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "entry.png"), png);
  console.log(`entry.png ${OUT}x${OUT} ${png.length} bytes`);
}

main();
