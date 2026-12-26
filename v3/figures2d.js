// The drawn 2D figures of v2.html, unchanged. v3.html shows them for the moves that have
// no 3D figure, while a 3D figure loads, and in browsers without WebGL.
// ---------- Figure rig ----------
// Angles are in degrees: 0 = down, 90 = toward the right, 180 = up.
// Side views face right. las/ras/ls shorten a limb that points toward or away from the viewer, ts the torso.
// "l" limbs are the far side (drawn dim), "r" limbs the near side.
const D = Math.PI / 180;
const TORSO = 52, NECK = 15, HEAD = 11, ARM = 27, LEG = 36;
const pt = (p, a, l) => [p[0] + Math.sin(a * D) * l, p[1] + Math.cos(a * D) * l];
const ft = (x, y = 208, b = 1) => ({ x, y, b });    // foot target (knee bends forward)
const hd = (x, y, b = -1) => ({ x, y, b });         // hand target (elbow bends back)

function ik(S, T, l1, l2, b) {
  const dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy) || 0.001;
  const dc = Math.min(Math.max(d, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const th = Math.atan2(dx, dy);
  const A = Math.acos((l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc));
  const a1 = th + b * A;
  return [[S[0] + Math.sin(a1) * l1, S[1] + Math.cos(a1) * l1], [S[0] + dx / d * dc, S[1] + dy / d * dc]];
}

const BASE = { x: 150, y: 136, t: 180, bend: 0, sw: 0, hw: 0,
  ts: 1, la: [0, 0], ra: [0, 0], ll: [0, 0], rl: [0, 0], las: [1, 1], ras: [1, 1], ls: [1, 1] };
function norm(p) { const o = { ...BASE, ...p }; if (o.h == null) o.h = o.t; return o; }
function mix(a, b, k) {
  if (typeof a === 'number') return a + (b - a) * k;
  if (Array.isArray(a)) return a.map((v, i) => mix(v, b[i], k));
  if (a && typeof a === 'object') { const o = {}; for (const key in a) o[key] = key === 'b' ? a[key] : mix(a[key], b[key], k); return o; }
  return a;
}
const smooth = k => k * k * (3 - 2 * k);
const tri = u => u < 0.5 ? u * 2 : 2 - u * 2;
// 0 → 1 → 0 over one loop, resting briefly at both ends so each end position can be read
const swing = u => Math.min(1, Math.max(0, (tri(u) - 0.1) / 0.8));
const ease = u => smooth(swing(u));
function poseAt(an, u) {
  if (an.fn) return norm(an.fn(u));
  const f = an.frames, n = f.length;
  let e = smooth(swing(u)); if (an.hold) e = smooth(e);
  const p = an.cycle ? u * n : e * (n - 1);
  const i = Math.min(Math.floor(p), an.cycle ? n - 1 : n - 2);
  const k = an.cycle ? smooth(p - i) : p - i;
  return mix(norm(f[i]), norm(f[(i + 1) % n]), k);
}
function solve(p) {
  const hip = [p.x, p.y], neck = pt(hip, p.t, TORSO * p.ts), head = pt(neck, p.h, NECK);
  const sL = [neck[0] - p.sw, neck[1]], sR = [neck[0] + p.sw, neck[1]];
  const hL = [p.x - p.hw, p.y], hR = [p.x + p.hw, p.y];
  const limb = (S, sp, l, sc, db) => {
    if (Array.isArray(sp)) { const E = pt(S, sp[0], l * sc[0]); return [S, E, pt(E, sp[1], l * sc[1])]; }
    return [S, ...ik(S, [sp.x, sp.y], l * sc[0], l * sc[1], sp.b ?? db)];
  };
  return { p, hip, neck, head, sL, sR, hL, hR,
    la: limb(sL, p.la, ARM, p.las, -1), ra: limb(sR, p.ra, ARM, p.ras, -1),
    ll: limb(hL, p.ll, LEG, p.ls, 1), rl: limb(hR, p.rl, LEG, p.ls, 1) };
}

// ---------- Pose helpers ----------
const A0 = Math.asin(52 / 124) / D;                       // plank angle with straight arms
const plank = a => ({ x: 62 + 72 * Math.cos(a * D), y: 206 - 72 * Math.sin(a * D), t: 90 + a,
  ll: ft(62, 206), rl: ft(62, 206), la: hd(176, 208), ra: hd(176, 208) });
const LIE = 202;                                          // shoulder height of a figure lying on the floor
const lying = (hy = LIE) => { const hx = 78 + Math.sqrt(TORSO * TORSO - (LIE - hy) ** 2);
  return { x: hx, y: hy, t: Math.atan2(78 - hx, LIE - hy) / D, h: -90 }; };
const fours = { x: 128, y: 170, t: 105, ll: ft(92, 207), rl: ft(92, 207), la: hd(178, 208), ra: hd(178, 208) };
const child = (hx, hy, t, handX) => ({ x: hx, y: hy, t, h: t - 4, ll: ft(112, 205), rl: ft(112, 205),
  la: hd(handX, 206), ra: hd(handX, 206) });
const doorStep = (x, far) => ({ x, y: 136 + (x - 150) * 0.1, ll: ft(158), rl: ft(150 + (x - 150) * 1.28),
  ra: [90, 180], ras: [(174 - x) / ARM, 1], la: far ? [90, 180] : [5, 10], las: far ? [(174 - x) / ARM, 1] : [1, 1] });
// flat bench, head to the left; s shortens the arms as the elbows drop out to the sides
const benchLie = (hx, hy, s) => ({ x: 140, y: 166, t: -90, ll: ft(172), rl: ft(172), la: hd(hx, hy), ra: hd(hx, hy), las: s, ras: s });
const flatBench = g => { g.L(62, 175, 152, 175, 6); g.L(72, 175, 72, 210, 4); g.L(142, 175, 142, 210, 4); };
// bench set to about 30 degrees
const inclLie = (hx, hy, s) => ({ x: 158, y: 180, t: 240, ll: ft(200), rl: ft(200), la: hd(hx, hy), ra: hd(hx, hy), las: s, ras: s });
const inclBench = g => { g.L(154, 188, 96, 154.5, 6); g.L(154, 188, 188, 188, 6); g.L(174, 188, 174, 210, 4); g.L(112, 164, 112, 210, 4); };
const ELBOWS_OUT = [0.55, 0.9];

// ---------- Animations ----------
const ANIMS = {
  elliptical: { dur: 1.5, fn: u => { const c = Math.cos(u * 6.283), s = Math.sin(u * 6.283);
      return { x: 150, y: 130, t: 172, ll: ft(150 - 20 * c, 199 - 6 * s), rl: ft(150 + 20 * c, 199 + 6 * s),
        la: hd(186 + 9 * c, 100), ra: hd(186 - 9 * c, 100) }; },
    props(g, j) { g.L(112, 206, 222, 206, 5); g.L(206, 206, 204, 150, 4); g.L(204, 150, ...j.la[2]); g.L(204, 150, ...j.ra[2]);
      g.L(j.ll[2][0] - 10, j.ll[2][1] + 4, j.ll[2][0] + 10, j.ll[2][1] + 4, 4); g.L(j.rl[2][0] - 10, j.rl[2][1] + 4, j.rl[2][0] + 10, j.rl[2][1] + 4, 4); } },
  rower: { dur: 4.2, cycle: true, frames: (() => {      // legs, then lean, then arms; back in the reverse order
      const f = (x, t, hx, hy) => ({ x, y: 178, t, ll: ft(218, 186), rl: ft(218, 186), la: hd(hx, hy), ra: hd(hx, hy) });
      const catchP = f(188, 160, 257, 146), legs = f(150, 160, 219, 146), lean = f(150, 200, 184, 146), pull = f(150, 200, 158, 148);
      return [catchP, legs, lean, pull, lean, legs]; })(),
    props(g, j) { g.L(110, 192, 250, 192, 4); g.L(120, 192, 120, 208, 4); g.L(250, 192, 250, 208, 4);
      g.C(276, 160, 18); g.L(j.hip[0] - 10, 186, j.hip[0] + 10, 186, 5); g.L(218, 178, 226, 194, 4);
      g.A(...j.ra[2], 276, 152, 2); } },
  bike: { dur: 1.3, fn: u => { const c = Math.cos(u * 6.283), s = Math.sin(u * 6.283);
      return { x: 136, y: 124, t: 152, ll: ft(160 - 13 * c, 176 - 13 * s), rl: ft(160 + 13 * c, 176 + 13 * s),
        la: hd(192, 104), ra: hd(192, 104) }; },
    props(g, j) { g.L(108, 206, 228, 206, 5); g.C(202, 176, 24); g.C(160, 176, 13, 2);
      g.L(126, 128, 148, 128, 6); g.L(137, 128, 152, 204, 4); g.L(192, 104, 200, 160, 4); g.L(184, 104, 198, 104, 5);
      g.L(...j.ll[2], ...j.rl[2], 3); } },
  armCircles: { dur: 5, fn: u => { const a = smooth(tri(u)) * 360;
      return { ll: ft(146), rl: ft(154), la: [a, a], ra: [a, a] }; },
    props(g) { g.C(150, 84, 54, 1.5); } },
  bandPullApart: { dur: 2, frames: [
      { sw: 17, hw: 8, la: [-80, -84], ra: [80, 84], las: [0.32, 0.32], ras: [0.32, 0.32] },
      { sw: 17, hw: 8, la: [-84, -88], ra: [84, 88] }],
    fg(g, j) { g.A(...j.la[2], ...j.ra[2], 4); } },
  doorwayOpener: { dur: 2.2, frames: [doorStep(150, true), doorStep(186, true)],
    props(g) { g.L(174, 28, 174, 210, 5); } },
  scapPushUp: { dur: 1.8, frames: [{ ...plank(A0 - 1.6), bend: -2, las: [0.935, 0.935], ras: [0.935, 0.935] }, { ...plank(A0), bend: 3 }] },
  pushUp: { dur: 3.4, fn: u => plank(A0 + (9 - A0) * ease(u)) },
  doorwayChest: { dur: 5, hold: 1, frames: [doorStep(156, false), doorStep(186, false)],
    props(g) { g.L(174, 28, 174, 210, 5); } },
  crossBody: { dur: 5, hold: 1, frames: [
      { sw: 17, hw: 8, la: [70, 74], ra: [26, -146] },
      { sw: 17, hw: 8, la: [86, 88], ra: [20, -156] }] },
  triceps: { dur: 5, hold: 1, frames: [
      { sw: 17, hw: 8, la: [185, 20], las: [1, 0.6], ra: hd(131, 57) },
      { sw: 17, hw: 8, la: [165, 8], las: [1, 0.6], ra: hd(140, 58) }] },
  childPose: { dur: 5, hold: 1, frames: [child(126, 180, 96, 219), child(118, 186, 78, 220)] },
  catCow: { dur: 3.2, frames: [{ ...fours, bend: 13, h: 55 }, { ...fours, bend: -9, h: 140 }] },
  threadNeedle: { dur: 4, frames: [
      { ...fours, t: 108, h: 150, ra: [178, 176] },
      { ...fours, t: 80, h: 66, ra: [-40, -60], ras: [0.6, 0.6] }] },
  deadHang: { dur: 3, frames: [
      { x: 147, y: 122, sw: 17, hw: 8, la: hd(131, 16), ra: hd(169, 16, 1), ll: [-4, -7], rl: [-4, -7] },
      { x: 153, y: 122, sw: 17, hw: 8, la: hd(131, 16), ra: hd(169, 16, 1), ll: [4, 7], rl: [4, 7] }],
    props(g) { g.L(96, 16, 204, 16, 5); g.L(98, 16, 98, 210, 4); g.L(202, 16, 202, 210, 4); } },
  latStretch: { dur: 5, hold: 1, frames: [
      { x: 165, y: 140, t: 152, ll: ft(158), rl: ft(158), la: hd(216, 122), ra: hd(216, 122) },
      { x: 114.5, y: 154, t: 106, h: 96, ll: ft(158), rl: ft(158), la: hd(216, 122), ra: hd(216, 122) }],
    props(g) { g.L(219, 28, 219, 210, 5); } },
  bicepsWall: { dur: 5, hold: 1, frames: [
      { x: 149, y: 137, ll: ft(144), rl: ft(144), ra: hd(95, 92, 1), la: [5, 10] },
      { x: 147, y: 137, t: 177, ll: ft(144), rl: ft(144), ra: hd(95, 92, 1), la: [5, 10] }],
    props(g) { g.L(90, 20, 90, 210, 7); } },
  forearm: { dur: 5, frames: [
      { x: 142, ra: [90, 90], hd: 178, la: hd(195, 75) },
      { x: 142, ra: [90, 90], hd: 2, la: hd(195, 93) }] },
  childPoseSide: { dur: 5, hold: 1, frames: [{ ...child(118, 186, 78, 220), la: hd(220, 206, 1), ra: hd(220, 206, 1) },
      { ...child(118, 186, 80, 206), bend: 6, la: hd(206, 206, 1), ra: hd(206, 206, 1) }] },
  legSwings: { dur: 1.6, frames: [
      { ll: ft(150), rl: [38, 32], la: [70, 82], ra: [-28, -18] },
      { ll: ft(150), rl: [-34, -52], la: [70, 82], ra: [28, 44] }],
    props(g) { g.L(204, 97, 204, 210, 4); } },
  gluteBridge: { dur: 2.6, frames: [
      { ...lying(), ll: ft(164), rl: ft(164), la: [88, 90], ra: [88, 90] },
      { ...lying(185), ll: ft(164), rl: ft(164), la: [88, 90], ra: [88, 90] }] },
  lunges: { dur: 5, cycle: true, frames: [
      { x: 150, y: 136, ll: ft(150), rl: ft(150) },
      { x: 148, y: 166, ll: ft(104), rl: ft(185) },
      { x: 150, y: 136, ll: ft(150), rl: ft(150) },
      { x: 148, y: 166, ll: ft(185), rl: ft(104) }] },
  hipCircles: { dur: 2.6, fn: u => { const c = Math.cos(u * 6.283), s = Math.sin(u * 6.283), x = 150 + 9 * c, y = 138 + 1.5 * s;
      const aL = Math.atan2(141 - (x - 8), 208 - y) / D, aR = Math.atan2(159 - (x + 8), 208 - y) / D, k = Math.hypot(9 * c, 208 - y) / 72;
      return { x, y, t: 180 + 5 * c, h: 180, sw: 17, hw: 8, ll: [aL, aL], rl: [aR, aR], ls: [k, k],
        la: hd(x - 9, y - 4, -1), ra: hd(x + 9, y - 4, 1) }; } },
  squat: { dur: 3.4, frames: [
      { x: 150, y: 136, ll: ft(150), rl: ft(150), la: [8, 12], ra: [8, 12] },
      { x: 128, y: 180, t: 140, h: 160, ll: ft(150), rl: ft(150), la: [82, 88], ra: [82, 88] }] },
  quad: { dur: 5, hold: 1, frames: [
      { ll: ft(150), rl: [0, -165], ra: hd(141, 137, 1), la: [60, 75] },
      { ll: ft(150), rl: [-14, -176], ra: hd(139, 135, 1), la: [60, 75] }],
    props(g) { g.L(198, 98, 198, 210, 4); } },
  hamstring: { dur: 5, hold: 1, frames: [
      { x: 105, y: 196, t: 172, ll: [125, -30], rl: [88, 89], la: hd(156, 184), ra: hd(156, 184) },
      { x: 105, y: 196, t: 128, h: 120, ll: [125, -30], rl: [88, 89], la: hd(176, 192), ra: hd(176, 192) }] },
  hipFlexor: { dur: 5, hold: 1, frames: [
      { x: 132, y: 172, rl: ft(90, 207), ll: ft(186), la: [0, 20], ra: [0, 20] },
      { x: 146, y: 176, t: 184, rl: ft(90, 207), ll: ft(186), la: [0, 20], ra: [0, 20] }] },
  calf: { dur: 5, hold: 1, frames: [
      { x: 170, y: 142, t: 162, rl: ft(138), ll: ft(186), la: hd(220, 100), ra: hd(220, 100) },
      { x: 175, y: 144.4, t: 162, rl: ft(138), ll: ft(186), la: hd(220, 100), ra: hd(220, 100) }],
    props(g) { g.L(225, 20, 225, 210, 7); } },
  figure4: { dur: 5, hold: 1, frames: [
      { ...lying(), ll: [172, 86], rl: ft(138, 164, -1), la: hd(130, 174), ra: hd(130, 174) },
      { ...lying(), ll: [196, 86], rl: ft(124, 165, -1), la: hd(120, 170), ra: hd(120, 170) }] },
  // ----- main lifts -----
  benchPress: { dur: 3, frames: [benchLie(98, 113, [1, 1]), benchLie(98, 152, ELBOWS_OUT)],
    props(g, j) { flatBench(g); g.P(...j.ra[2], 13); } },
  ohp: { dur: 3, frames: [
      { sw: 17, hw: 8, la: [-72, -180], ra: [72, 180] },
      { sw: 17, hw: 8, la: [-170, -178], ra: [170, 178] }],
    fg(g, j) { g.A(j.la[2][0] - 16, j.la[2][1], j.ra[2][0] + 16, j.ra[2][1], 4); } },
  inclinePress: { dur: 3, frames: [inclLie(118, 101, [1, 1]), inclLie(118, 142, ELBOWS_OUT)],
    props(g, j) { inclBench(g); g.D(...j.ra[2]); } },
  lateralRaise: { dur: 2.8, frames: [                    // soft elbows: they lead, hands stay slightly lower
      { sw: 17, hw: 8, la: [-20, 4], ra: [20, -4] },
      { sw: 17, hw: 8, la: [-90, -64], ra: [90, 64] }],
    props(g, j) { g.D(...j.la[2]); g.D(...j.ra[2]); } },
  pushdown: { dur: 2.4, frames: [
      { t: 174, ll: ft(150), rl: ft(150), la: [10, 112], ra: [10, 112] },
      { t: 174, ll: ft(150), rl: ft(150), la: [10, 12], ra: [10, 12] }],
    props(g, j) { g.L(214, 20, 214, 210, 5); g.L(214, 24, 202, 24, 5); g.A(204, 26, ...j.ra[2], 2); } },
  latPulldown: { dur: 3, frames: [
      { x: 150, y: 162, sw: 17, hw: 8, ls: [0.25, 1], la: hd(112, 60, 1), ra: hd(188, 60, -1) },
      { x: 150, y: 162, sw: 17, hw: 8, ls: [0.25, 1], la: hd(112, 108, 1), ra: hd(188, 108, -1) }],
    props(g, j) { const y = j.la[2][1]; g.A(150, y, 150, 8, 2); g.L(100, y, 200, y, 5); g.L(126, 171, 174, 171, 6); } },
  barbellRow: { dur: 2.6, frames: [
      { x: 128, y: 144, t: 115, h: 130, ll: ft(150), rl: ft(150), la: hd(175, 176), ra: hd(175, 176) },
      { x: 128, y: 144, t: 115, h: 130, ll: ft(150), rl: ft(150), la: hd(156, 150), ra: hd(156, 150) }],
    props(g, j) { g.P(...j.ra[2], 13); } },
  cableRow: { dur: 2.8, frames: [
      { x: 150, y: 178, t: 168, ll: ft(210, 186), rl: ft(210, 186), la: hd(211.5, 147), ra: hd(211.5, 147) },
      { x: 150, y: 178, t: 184, ll: ft(210, 186), rl: ft(210, 186), la: hd(160, 158), ra: hd(160, 158) }],
    props(g, j) { g.L(125, 188, 175, 188, 6); g.L(135, 188, 135, 210, 4); g.L(165, 188, 165, 210, 4);
      g.L(212, 176, 220, 196, 5); g.L(262, 120, 262, 210, 5); g.A(...j.ra[2], 262, 152, 2); } },
  facePull: { dur: 3, frames: [
      { t: 180, ll: ft(144), rl: ft(158), la: [96, 96], ra: [96, 96] },
      { t: 184, ll: ft(144), rl: ft(158), la: [102, 126], ra: [102, 126], las: [-0.68, 1], ras: [-0.68, 1] }],
    props(g, j) { g.L(240, 20, 240, 210, 5); g.L(240, 72, 232, 72, 5); g.A(232, 72, ...j.ra[2], 2); } },
  curl: { dur: 2.6, frames: [
      { ll: ft(150), rl: ft(150), la: [3, 8], ra: [3, 8] },
      { ll: ft(150), rl: ft(150), la: [3, 150], ra: [3, 150] }],
    props(g, j) { g.D(...j.ra[2]); } },
  barSquat: { dur: 3.6, frames: [
      { x: 150, y: 136, ll: ft(150), rl: ft(150), la: hd(156, 87), ra: hd(156, 87) },
      { x: 128, y: 180, t: 140, h: 160, ll: ft(150), rl: ft(150), la: hd(167, 142), ra: hd(167, 142) }],
    props(g, j) { g.P(j.neck[0] - 3, j.neck[1] + 2, 13); } },
  rdl: { dur: 3.6, frames: [
      { x: 150, y: 136, ll: ft(150), rl: ft(150), la: [2, 4], ra: [2, 4] },
      { x: 121, y: 144, t: 112, h: 128, ll: ft(150), rl: ft(150), la: [-12, -12], ra: [-12, -12] }],
    props(g, j) { g.P(...j.ra[2], 13); } },
  legPress: { dur: 3.2, frames: [
      { x: 120, y: 180, t: 235, h: 215, ll: ft(172, 134), rl: ft(172, 134), la: [70, 85], ra: [70, 85] },
      { x: 120, y: 180, t: 235, h: 215, ll: ft(156, 148), rl: ft(156, 148), la: [70, 85], ra: [70, 85] }],
    props(g, j) { const f = j.rl[2]; g.L(126, 191, 72, 159, 6); g.L(126, 191, 126, 210, 4); g.L(84, 168, 84, 210, 4);
      g.L(f[0] - 6, f[1] - 17, f[0] + 16, f[1] + 7, 6); g.L(f[0] + 5, f[1] - 5, 226, f[1] - 5 - (221 - f[0]) * 0.92, 3); } },
  legCurl: { dur: 2.8, frames: [
      { x: 130, y: 168, t: 90, h: 80, ll: [-90, -92], rl: [-90, -92], la: [50, 110], ra: [50, 110] },
      { x: 130, y: 168, t: 90, h: 80, ll: [-90, -200], rl: [-90, -200], la: [50, 110], ra: [50, 110] }],
    props(g, j) { g.L(88, 177, 196, 177, 6); g.L(100, 177, 100, 210, 4); g.L(186, 177, 186, 210, 4); g.D(...j.rl[2]); } },
  calfRaise: { dur: 2.2, nofoot: true, frames: [
      { x: 150, y: 132, ll: ft(150, 204), rl: ft(150, 204), la: hd(198, 96), ra: hd(198, 96) },
      { x: 152, y: 122, ll: ft(152, 194), rl: ft(152, 194), la: hd(198, 96), ra: hd(198, 96) }],
    props(g, j) { g.L(198, 98, 198, 210, 4); g.F(...j.rl[2], 168, 208); } },
  // ----- B-day lifts -----
  dbShoulderPress: { dur: 3, frames: [
      { sw: 17, hw: 8, la: [-72, -180], ra: [72, 180] },
      { sw: 17, hw: 8, la: [-170, -178], ra: [170, 178] }],
    props(g, j) { g.D(...j.la[2]); g.D(...j.ra[2]); } },
  dbBench: { dur: 3, frames: [benchLie(98, 113, [1, 1]), benchLie(98, 152, ELBOWS_OUT)],
    props(g, j) { flatBench(g); g.D(...j.ra[2]); } },
  dips: { dur: 3, frames: [
      { x: 141, y: 117, t: 170, la: hd(150, 120), ra: hd(150, 120), ll: [-5, -70], rl: [-5, -70] },
      { x: 138, y: 143, t: 165, la: hd(150, 120), ra: hd(150, 120), ll: [-5, -70], rl: [-5, -70] }],
    props(g) { g.L(128, 123, 172, 123, 5); g.L(150, 123, 150, 210, 4); } },
  cableFly: { dur: 3, frames: [
      { sw: 17, hw: 8, la: [-80, -85], ra: [80, 85] },
      { sw: 17, hw: 8, la: [-55, -70], ra: [55, 70], las: [0.3, 0.3], ras: [0.3, 0.3] }],
    props(g, j) { g.L(52, 30, 52, 210, 5); g.L(248, 30, 248, 210, 5); g.A(54, 44, ...j.la[2], 2); g.A(246, 44, ...j.ra[2], 2); } },
  overheadExt: { dur: 2.8, frames: [
      { ll: ft(150), rl: ft(150), la: [172, 176], ra: [172, 176] },
      { ll: ft(150), rl: ft(150), la: [172, 262], ra: [172, 262] }],
    props(g, j) { g.D(...j.ra[2]); } },
  pullUp: { dur: 3.2, frames: [
      { x: 150, y: 135.8, sw: 17, hw: 8, ls: [0.95, 0.95], la: hd(128, 30, 1), ra: hd(172, 30, -1) },
      { x: 150, y: 84, sw: 17, hw: 8, ls: [0.95, 0.95], la: hd(128, 30, 1), ra: hd(172, 30, -1) }],
    props(g) { g.L(96, 30, 204, 30, 5); g.L(98, 30, 98, 210, 4); g.L(202, 30, 202, 210, 4); } },
  dbRow: { dur: 2.6, frames: [
      { x: 118, y: 138, t: 102, h: 118, ll: ft(112), rl: ft(128), la: hd(190, 172), ra: hd(166, 180) },
      { x: 118, y: 138, t: 102, h: 118, ll: ft(112), rl: ft(128), la: hd(190, 172), ra: hd(148, 142) }],
    props(g, j) { g.L(176, 178, 240, 178, 6); g.L(186, 178, 186, 210, 4); g.L(230, 178, 230, 210, 4); g.D(...j.ra[2]); } },
  straightArmPulldown: { dur: 2.8, frames: [
      { t: 170, ll: ft(150), rl: ft(150), la: [125, 125], ra: [125, 125] },
      { t: 170, ll: ft(150), rl: ft(150), la: [20, 20], ra: [20, 20] }],
    props(g, j) { g.L(232, 20, 232, 210, 5); g.L(232, 24, 220, 24, 5); g.A(222, 26, ...j.ra[2], 2); } },
  rearDeltFly: { dur: 2.6, frames: [                     // seen from the front, plus a small side view that shows the hip hinge
      { x: 200, ts: 0.5, h: 0, sw: 17, hw: 8, ll: ft(192), rl: ft(208), la: [-14, 4], ra: [14, -4] },
      { x: 200, ts: 0.5, h: 0, sw: 17, hw: 8, ll: ft(192), rl: ft(208), la: [-90, -66], ra: [90, 66] }],
    props(g, j) { g.D(...j.la[2]); g.D(...j.ra[2]);
      const k = (j.ra[2][0] - 200) / 70, y = 178 - 40 * Math.max(0, Math.min(1, (k - 0.3) / 0.65));
      g.L(58, 208, 66, 208, 5); g.L(56, 206, 61, 174, 6); g.L(61, 174, 38, 148, 7); g.L(38, 148, 84, 132, 10);
      g.C(99, 128, 7, 5); g.L(84, 134, 84, y, 5); g.D(84, y); } },
  deadlift: { dur: 3.6, frames: [
      { x: 150, y: 137, ll: ft(150), rl: ft(150) },
      { x: 128, y: 160, t: 125, h: 145, ll: ft(150), rl: ft(150) }],
    props(g, j) { g.P(...j.ra[2], 13); } },
  splitSquat: { dur: 3.2, frames: [
      { x: 150, y: 140, ll: ft(112, 176), rl: ft(170), la: [3, 6], ra: [3, 6] },
      { x: 148, y: 166, ll: ft(112, 176), rl: ft(170), la: [3, 6], ra: [3, 6] }],
    props(g, j) { g.L(84, 182, 124, 182, 6); g.L(92, 182, 92, 210, 4); g.L(116, 182, 116, 210, 4); g.D(...j.ra[2]); } },
  legExtension: { dur: 2.6, frames: [
      { x: 130, y: 160, t: 195, h: 185, ll: [88, 5], rl: [88, 5], la: [0, 20], ra: [0, 20] },
      { x: 130, y: 160, t: 195, h: 185, ll: [88, 85], rl: [88, 85], la: [0, 20], ra: [0, 20] }],
    props(g, j) { g.L(118, 169, 162, 169, 6); g.L(120, 169, 104, 108, 6); g.L(140, 169, 140, 210, 4); g.L(118, 208, 165, 208, 4); g.D(...j.rl[2]); } },
  hipThrust: { dur: 2.8, frames: [
      { x: 132, y: 188, t: Math.atan2(88 - 132, 160 - 188) / D, h: -120, ll: ft(185), rl: ft(185), la: [80, 60], ra: [80, 60] },
      { x: 140, y: 160, t: -90, h: -100, ll: ft(185), rl: ft(185), la: [85, 80], ra: [85, 80] }],
    props(g, j) { g.L(58, 170, 98, 170, 6); g.L(66, 170, 66, 210, 4); g.L(92, 170, 92, 210, 4); g.P(j.hip[0] + 4, j.hip[1] - 8, 12); } },
  // ----- extra lifts for the full plan -----
  smithBench: { dur: 3, frames: [benchLie(98, 113, [1, 1]), benchLie(98, 152, ELBOWS_OUT)],
    props(g, j) { g.L(98, 24, 98, 210, 2); flatBench(g); g.P(...j.ra[2], 13); } },
  inclineSmith: { dur: 3, frames: [inclLie(120, 101, [1, 1]), inclLie(120, 143, ELBOWS_OUT)],
    props(g, j) { g.L(120, 24, 120, 210, 2); inclBench(g); g.P(...j.ra[2], 13); } },
  benchDips: { dur: 2.8, frames: [
      { x: 136, y: 160, t: 194, ll: ft(182), rl: ft(182), la: hd(120, 163), ra: hd(120, 163) },
      { x: 136, y: 176, t: 194, ll: ft(182), rl: ft(182), la: hd(120, 163), ra: hd(120, 163) }],
    props(g) { g.L(78, 168, 124, 168, 6); g.L(86, 168, 86, 210, 4); g.L(116, 168, 116, 210, 4); } },
  pushUpHold: { dur: 4, hold: 1, frames: [plank(A0), { ...plank(A0), bend: 1 }] },
  plankHold: { dur: 4, hold: 1, frames: [
      { x: 132.5, y: 191.5, t: 101.6, h: 95, ll: ft(62, 206), rl: ft(62, 206), la: [0, 90], ra: [0, 90] },
      { x: 132.5, y: 190, t: 102.6, h: 95, bend: 2, ll: ft(62, 206), rl: ft(62, 206), la: [0, 90], ra: [0, 90] }] },
  overheadCable: { dur: 2.8, frames: [
      { t: 176, ll: ft(142), rl: ft(160), la: [166, 176], ra: [166, 176] },
      { t: 176, ll: ft(142), rl: ft(160), la: [166, 305], ra: [166, 305] }],
    props(g, j) { g.L(92, 20, 92, 210, 5); g.A(94, 70, ...j.ra[2], 2); } },
  legRaise: { dur: 3, frames: [
      { ...lying(), ll: [98, 98], rl: [98, 98], la: [88, 90], ra: [88, 90] },
      { ...lying(), ll: [174, 178], rl: [174, 178], la: [88, 90], ra: [88, 90] }] },
  closePulldown: { dur: 3, frames: [
      { x: 150, y: 162, sw: 17, hw: 8, ls: [0.25, 1], la: [-176, 159], ra: [176, -159], las: [0.95, 0.98], ras: [0.95, 0.98] },
      { x: 150, y: 162, sw: 17, hw: 8, ls: [0.25, 1], la: [-100, 146], ra: [100, -146], las: [0.42, 0.95], ras: [0.42, 0.95] },
      { x: 150, y: 162, sw: 17, hw: 8, ls: [0.25, 1], la: [-22, 144], ra: [22, -144], las: [0.85, 0.98], ras: [0.85, 0.98] }],
    props(g, j) { const y = j.la[2][1]; g.A(150, y, 150, 8, 2); g.L(137, y, 163, y, 5); g.L(126, 171, 174, 171, 6); } },
  invertedRow: { dur: 2.8, fn: u => { const k = ease(u), a = 12 + 20.7 * k, ux = -Math.cos(a * D), uy = -Math.sin(a * D), s = [1 - 0.4 * k, 1 - 0.1 * k];
      return { x: 248 + 72 * ux, y: 206 + 72 * uy, t: Math.atan2(ux, uy) / D, ll: ft(248, 206), rl: ft(248, 206),
        la: hd(144, 129, 1), ra: hd(144, 129, 1), las: s, ras: s }; },
    props(g) { g.L(144, 24, 144, 210, 2); g.P(144, 129, 9); } },
  inclineCurl: { dur: 2.8, frames: [
      { x: 150, y: 176, t: 215, ll: ft(190), rl: ft(190), la: [-5, 5], ra: [-5, 5] },
      { x: 150, y: 176, t: 215, ll: ft(190), rl: ft(190), la: [-5, 150], ra: [-5, 150] }],
    props(g, j) { g.L(146, 185, 108, 131, 6); g.L(146, 185, 176, 185, 6); g.L(162, 185, 162, 210, 4); g.L(120, 150, 120, 210, 4); g.D(...j.ra[2]); } },
  dbRdl: { dur: 3.6, frames: [
      { x: 150, y: 136, ll: ft(150), rl: ft(150), la: [2, 4], ra: [2, 4] },
      { x: 121, y: 144, t: 112, h: 128, ll: ft(150), rl: ft(150), la: [-12, -12], ra: [-12, -12] }],
    props(g, j) { g.D(...j.ra[2]); } },
  ballCurl: { dur: 3, frames: [
      { ...lying(184), ll: ft(198, 176), rl: ft(198, 176), la: [88, 90], ra: [88, 90] },
      { ...lying(174), ll: ft(166, 176), rl: ft(166, 176), la: [88, 90], ra: [88, 90] }],
    props(g, j) { g.C(j.rl[2][0], j.rl[2][1] + 18, 15); } },
  abductor: { dur: 2.6, frames: [
      { x: 150, y: 168, sw: 17, hw: 8, la: [-12, 8], ra: [12, -8], ls: [0.15, 1], ll: [-80, 0], rl: [80, 0] },
      { x: 150, y: 168, sw: 17, hw: 8, la: [-12, 8], ra: [12, -8], ls: [0.7, 1], ll: [-80, -4], rl: [80, 4] }],
    props(g, j) { g.L(124, 177, 176, 177, 6); g.L(150, 177, 150, 210, 4); g.D(j.ll[1][0] - 7, j.ll[1][1]); g.D(j.rl[1][0] + 7, j.rl[1][1]); } },
  adductor: { dur: 2.6, frames: [
      { x: 150, y: 168, sw: 17, hw: 8, la: [-12, 8], ra: [12, -8], ls: [0.7, 1], ll: [-80, -4], rl: [80, 4] },
      { x: 150, y: 168, sw: 17, hw: 8, la: [-12, 8], ra: [12, -8], ls: [0.15, 1], ll: [-80, 0], rl: [80, 0] }],
    props(g, j) { g.L(124, 177, 176, 177, 6); g.L(150, 177, 150, 210, 4); g.D(j.ll[1][0] + 7, j.ll[1][1]); g.D(j.rl[1][0] - 7, j.rl[1][1]); } },
  wallSit: { dur: 4, hold: 1, frames: [
      { x: 114, y: 171, ll: ft(150), rl: ft(150), la: [4, 8], ra: [4, 8] },
      { x: 114, y: 173, ll: ft(150), rl: ft(150), la: [4, 8], ra: [4, 8] }],
    props(g) { g.L(104, 20, 104, 210, 7); } },
  smithSquat: { dur: 3.6, frames: [
      { x: 148, y: 136.6, ll: ft(156), rl: ft(156), la: hd(155, 87), ra: hd(155, 87) },
      { x: 123.6, y: 178, t: 152, h: 168, ll: ft(156), rl: ft(156), la: hd(156, 134), ra: hd(156, 134) }],
    props(g, j) { g.L(148, 24, 148, 210, 2); g.P(148, j.neck[1] + 2, 13); } },
};

// ---------- Muscles worked (or stretched) per animation ----------
const MUS = {
  elliptical: 'quads glutes calves', rower: 'lats quads biceps', bike: 'quads calves', armCircles: 'delts',
  bandPullApart: 'delts traps', doorwayOpener: 'chest delts', scapPushUp: 'chest delts', pushUp: 'chest triceps delts',
  doorwayChest: 'chest', crossBody: 'delts', triceps: 'triceps', childPose: 'lats lowback', catCow: 'abs lowback',
  threadNeedle: 'lats delts', deadHang: 'lats forearms', latStretch: 'lats', bicepsWall: 'biceps chest', forearm: 'forearms',
  childPoseSide: 'lats', legSwings: 'hams quads', gluteBridge: 'glutes hams', lunges: 'quads glutes', hipCircles: 'abductors',
  squat: 'quads glutes', quad: 'quads', hamstring: 'hams calves', hipFlexor: 'quads', calf: 'calves', figure4: 'glutes',
  benchPress: 'chest triceps delts', smithBench: 'chest triceps delts', dbBench: 'chest triceps delts',
  ohp: 'delts triceps', dbShoulderPress: 'delts triceps', inclinePress: 'chest delts triceps', inclineSmith: 'chest delts triceps',
  lateralRaise: 'delts', pushdown: 'triceps', latPulldown: 'lats biceps', barbellRow: 'lats traps biceps', dbRow: 'lats traps biceps',
  cableRow: 'lats traps biceps', facePull: 'delts traps', curl: 'biceps forearms', barSquat: 'quads glutes',
  rdl: 'hams glutes lowback', dbRdl: 'hams glutes lowback', legPress: 'quads glutes', legCurl: 'hams', calfRaise: 'calves',
  dips: 'chest triceps', cableFly: 'chest', overheadExt: 'triceps', overheadCable: 'triceps', pullUp: 'lats biceps',
  straightArmPulldown: 'lats', rearDeltFly: 'delts traps', deadlift: 'glutes hams lowback', splitSquat: 'quads glutes',
  legExtension: 'quads', hipThrust: 'glutes hams', benchDips: 'triceps', pushUpHold: 'chest triceps abs', plankHold: 'abs',
  legRaise: 'abs', closePulldown: 'lats biceps', invertedRow: 'lats traps biceps', inclineCurl: 'biceps',
  ballCurl: 'hams glutes', abductor: 'abductors', adductor: 'adductors', wallSit: 'quads', smithSquat: 'quads glutes',
};
const BACK = new Set(['deadHang', 'latPulldown', 'pullUp', 'closePulldown']);  // seen from behind
for (const k in ANIMS) { ANIMS[k].m = new Set((MUS[k] || '').split(' ')); ANIMS[k].back = BACK.has(k); }
ANIMS.calfRaise.nofoot = true;

// ---------- Rendering ----------
let COL = {};
function readColors() {
  const cs = getComputedStyle(document.documentElement);
  for (const k of ['body', 'body-far', 'edge', 'mus', 'mus-far', 'shorts', 'prop', 'pre', 'main', 'post', 'line']) COL[k] = cs.getPropertyValue('--' + k).trim();
}
readColors();
matchMedia('(prefers-color-scheme: light)').addEventListener('change', readColors);
const pl = (a, t) => { for (let i = 1; i < a.length; i++) if (t <= a[i][0]) { const k = (t - a[i - 1][0]) / (a[i][0] - a[i - 1][0]); return a[i - 1][1] + (a[i][1] - a[i - 1][1]) * k; } return a[a.length - 1][1]; };
const lerp2 = (P, Q, k) => [P[0] + (Q[0] - P[0]) * k, P[1] + (Q[1] - P[1]) * k];

function render(cv, an, u, accent) {
  const w = cv.clientWidth, dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (!w) return;
  const W = Math.round(w * dpr), H = Math.round(w * 230 / 300 * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const c = cv.getContext('2d');
  c.setTransform(W / 300, 0, 0, W / 300, 0, 0);
  c.clearRect(0, 0, 300, 230);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const line = (x1, y1, x2, y2, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  line(14, 212, 286, 212, COL.line, 2);
  const j = solve(poseAt(an, u)), p = j.p, M = an.m, front = p.sw > 0;
  const late = [];
  const G = {
    L: (x1, y1, x2, y2, lw = 3) => line(x1, y1, x2, y2, COL.prop, lw),
    A: (x1, y1, x2, y2, lw = 3) => line(x1, y1, x2, y2, accent, lw),
    F: (x1, y1, x2, y2) => { line(x1, y1, x2, y2, COL.edge, 8); line(x1, y1, x2, y2, COL.body, 6.5); },
    D: (x, y) => late.push(() => { c.fillStyle = accent; c.beginPath(); c.arc(x, y, 6.5, 0, 6.3); c.fill(); c.strokeStyle = COL.edge; c.lineWidth = 1; c.stroke(); }),
    P: (x, y, r) => { c.strokeStyle = accent; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.stroke(); c.fillStyle = accent; c.beginPath(); c.arc(x, y, 3, 0, 6.3); c.fill(); },
    C: (x, y, r, lw = 4) => { c.strokeStyle = COL.prop; c.lineWidth = lw; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.stroke(); },
  };
  if (an.props) an.props(G, j);

  const fillEdge = fill => { c.fillStyle = fill; c.fill(); c.strokeStyle = COL.edge; c.lineWidth = 1; c.stroke(); };
  const dot = (P, r, fill) => { c.beginPath(); c.arc(P[0], P[1], r, 0, 6.3); fillEdge(fill); };
  const poly = (pts, fill, edge) => { c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); if (edge) fillEdge(fill); else { c.fillStyle = fill; c.fill(); } };
  // "front" side of a limb segment (the side the figure faces)
  const nrm = (P, Q) => { const dx = Q[0] - P[0], dy = Q[1] - P[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };
  const seg = (P, Q, w1, w2, fill) => { const n = nrm(P, Q), a = Math.atan2(n[1], n[0]);
    c.beginPath(); c.arc(P[0], P[1], w1, a, a - Math.PI, true); c.arc(Q[0], Q[1], w2, a + Math.PI, a, true); c.closePath(); fillEdge(fill); };
  const lens = (P, Q, w, side, fill) => { const n = nrm(P, Q), a = lerp2(P, Q, 0.06), b = lerp2(P, Q, 0.94), m = lerp2(P, Q, 0.42);
    c.beginPath(); c.moveTo(a[0] + n[0] * side * 0.6, a[1] + n[1] * side * 0.6);
    c.quadraticCurveTo(m[0] + n[0] * side * w * 1.75, m[1] + n[1] * side * w * 1.75, b[0] + n[0] * side * 0.6, b[1] + n[1] * side * 0.6);
    c.closePath(); c.fillStyle = fill; c.fill(); };
  const has = (...k) => k.some(x => M.has(x));

  const limb = (l, far, arm) => {
    const base = far ? COL['body-far'] : COL.body, red = far ? COL['mus-far'] : COL.mus;
    const [w0, w1, w2] = arm ? [5.6, 4.6, 3.4] : [8.2, 6.2, 4.2], [S, E, Hd] = l;
    if (!arm) {   // foot
      if (front) dot([Hd[0], Hd[1] + 2], 4.4, base);
      else if (!an.nofoot) { let n = nrm(E, Hd); if (Hd[1] > 200 && Math.abs(n[0]) > 0.5) n = [Math.sign(n[0]), 0];   // a foot on the floor stays flat
        else if (Hd[1] > 200 && n[1] > 0.5) n = [Math.sign(Hd[0] - E[0]) || 1, 0];   // kneeling: the foot lies back along the shin
        seg([Hd[0] - n[0] * 2, Hd[1] - n[1] * 2 + 1], [Hd[0] + n[0] * 9, Hd[1] + n[1] * 9 + 1], 3.6, 2.8, base); }
    }
    seg(E, Hd, w1, w2, base); seg(S, E, w0, w1, base);
    const up = s => lens(S, E, w0, s, red), lo = s => lens(E, Hd, w1, s, red);
    if (arm) {
      if (front ? has('biceps', 'triceps') : M.has('biceps')) up(1);
      if (front ? has('biceps', 'triceps') : M.has('triceps')) up(-1);
      if (M.has('forearms')) { lo(1); lo(-1); }
      dot(Hd, 3.8, base);
    } else {
      if (front ? has('quads', 'hams') : M.has('quads')) up(1);
      if (front ? has('quads', 'hams') : M.has('hams')) up(-1);
      if (front && M.has('adductors')) { const n = nrm(S, E); up((p.x - E[0]) * n[0] + 30 * n[1] > 0 ? 1 : -1); }
      if (M.has('calves')) { lo(-1); if (front) lo(1); }
    }
  };
  const head = () => { seg(j.neck, j.head, 4.6, 4.6, COL.body); dot(j.head, 10, COL.body); };

  if (front) {
    const TL = TORSO * p.ts, ux = (j.hip[0] - j.neck[0]) / TL, uy = (j.hip[1] - j.neck[1]) / TL;
    const loc = (a, b) => [j.neck[0] + uy * a + ux * b * p.ts, j.neck[1] - ux * a + uy * b * p.ts];
    limb(j.ll, false, false); limb(j.rl, false, false);
    poly([loc(-19, -1), loc(19, -1), loc(12, 52), loc(-12, 52)], COL.body, true);
    const red = COL.mus;
    if (an.back) {
      if (M.has('traps')) poly([loc(0, -7), loc(14, 1), loc(0, 24), loc(-14, 1)], red);
      if (M.has('lats')) for (const s of [-1, 1]) poly([loc(s * 17, 9), loc(s * 2, 22), loc(s * 2, 43), loc(s * 10, 39)], red);
    } else {
      if (M.has('traps')) poly([loc(-14, -1), loc(-5, -6), loc(5, -6), loc(14, -1)], red);
      if (M.has('chest')) for (const s of [-1, 1]) { const q = loc(s * 8.5, 10); c.beginPath(); c.ellipse(q[0], q[1], 7.8, 6, Math.atan2(-ux, uy), 0, 6.3); c.fillStyle = red; c.fill(); }
      if (M.has('abs')) poly([loc(-5.5, 20), loc(5.5, 20), loc(4.5, 43), loc(-4.5, 43)], red);
    }
    poly([loc(-12.5, 43), loc(12.5, 43), loc(12.5, 57), loc(-12.5, 57)], COL.shorts, true);
    if (M.has('abductors')) for (const s of [-1, 1]) dot(loc(s * 12, 50), 5.5, red);
    if (an.back && M.has('glutes')) for (const s of [-1, 1]) dot(loc(s * 6, 51), 6, red);
    head();
    limb(j.la, false, true); limb(j.ra, false, true);
    dot(j.sL, 6.6, M.has('delts') ? red : COL.body); dot(j.sR, 6.6, M.has('delts') ? red : COL.body);
  } else {
    limb(j.ll, true, false); limb(j.la, true, true);
    // torso along a curved spine
    const ctrl = [(j.hip[0] + j.neck[0]) / 2, (j.hip[1] + j.neck[1]) / 2 - p.bend * 2];
    const at = t => { const a = 1 - t;
      const x = a * a * j.hip[0] + 2 * a * t * ctrl[0] + t * t * j.neck[0], y = a * a * j.hip[1] + 2 * a * t * ctrl[1] + t * t * j.neck[1];
      let dx = a * (ctrl[0] - j.hip[0]) + t * (j.neck[0] - ctrl[0]), dy = a * (ctrl[1] - j.hip[1]) + t * (j.neck[1] - ctrl[1]);
      const l = Math.hypot(dx, dy) || 1; return [x, y, -dy / l, dx / l]; };   // point + front normal
    const WF = [[0, 7.5], [0.3, 7.8], [0.7, 10.8], [1, 6.5]], WB = [[0, 7.5], [0.5, 6.6], [0.85, 8.2], [1, 6.2]];
    const strip = (t0, t1, s, inner, inset) => { const out = [], inn = [];
      for (let i = 0; i <= 10; i++) { const t = t0 + (t1 - t0) * i / 10, q = at(t), wd = pl(s > 0 ? WF : WB, t) - inset;
        out.push([q[0] + q[2] * s * wd, q[1] + q[3] * s * wd]); inn.unshift([q[0] + q[2] * s * inner, q[1] + q[3] * s * inner]); }
      return out.concat(inn); };
    poly(strip(0, 1, 1, 0, 0).slice(0, 11).concat(strip(0, 1, -1, 0, 0).slice(0, 11).reverse()), COL.body, true);
    const red = COL.mus;
    if (M.has('chest')) poly(strip(0.58, 0.93, 1, 1, 1.3), red);
    if (M.has('abs')) poly(strip(0.1, 0.55, 1, 1.5, 1.3), red);
    if (M.has('lats')) poly(strip(0.36, 0.84, -1, 0.5, 1.3), red);
    if (M.has('lowback')) poly(strip(0.1, 0.36, -1, 1.5, 1.3), red);
    if (M.has('traps')) poly(strip(0.8, 1, -1, 0.5, 1.3), red);
    dot(j.hip, 8.6, COL.shorts);
    head();
    limb(j.rl, false, false);
    if (M.has('glutes')) { const q = at(0); dot([q[0] - q[2] * 3.5 - q[3] * 1.5, q[1] - q[3] * 3.5 + q[2] * 1.5], 7.2, red); }
    limb(j.ra, false, true);
    if (M.has('delts')) dot(j.sR, 6.2, red);
    if (p.hd != null) { const tip = pt(j.ra[2], p.hd, 11); line(...j.ra[2], ...tip, COL.edge, 6); line(...j.ra[2], ...tip, COL.body, 4.5); }
  }
  for (const f of late) f();
  if (an.fg) an.fg(G, j);
}
