// "The Emu War": shots timed to the narration (voice/words.json, 69.2 s), the bridge short's camera grammar.
export const FPS = 30;
export const TOTAL = 2085;
export const D0 = 6.0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const T = (f: number) => f / FPS;

// ---------------- places ----------------
export const HOUSE: V3 = [-20, D0, -10];   // farmhouse (front at z = -5.5)
export const ROAD_Z = 6;                   // red dirt road along x
export const FENCE_Z = 10.5;
export const FIELD = { x0: -70, x1: 90, z0: 12, z1: 110 };
export const TENT: V3 = [30, D0, -10];
export const GUN_HIDE: V3 = [21.0, D0, 31.1];  // the gun behind the hay bales
export const ROCK: V3 = [60, D0, -30];       // the coat-of-arms rock
export const RUST: V3 = [-2, D0, 30];        // the abandoned gun at the end

// ---------------- motion ----------------
/** army truck along the road: shot 3 parked, shot 6 chase (+x), shot 7 leaving (-x), shot 10 returning (+x) */
export const truckX = (f: number) => {
  if (f < 842) return 0;
  if (f < 961) return -40 + 8.5 * (T(f) - 842 / FPS);
  if (f < 1100) return -6 - 7 * Math.max(0, T(f) - 1051 / FPS);
  return -24 + 7 * (T(f) - 1584 / FPS);
};
/** emus in the chase run along the field edge, faster than the truck: they start level and pull away */
export const chaseEmuX = (f: number, i: number) => -44 + (i % 5) * 1.3 + 10.5 * (T(f) - 842 / FPS) + (i >> 1) * 0.7;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 205, light: "day" },
  { id: 2, a: 205, b: 411, light: "day", sunAz: 140 },
  { id: 3, a: 411, b: 595, light: "day", sunAz: 140 },
  { id: 4, a: 595, b: 663, light: "day" },
  { id: 5, a: 663, b: 842, light: "day", sunAz: 120 },
  { id: 6, a: 842, b: 961, light: "day", sunAz: 120 },
  { id: 7, a: 961, b: 1100, light: "day", sunAz: 140 },
  { id: 8, a: 1100, b: 1259, light: "day", sunAz: 140 },
  { id: 9, a: 1259, b: 1584, light: "day", sunAz: 130 },
  { id: 10, a: 1584, b: 1813, light: "day", sunAz: 130 },
  { id: 11, a: 1813, b: 1913, light: "day", sunAz: 140 },
  { id: 12, a: 1913, b: TOTAL, light: "golden", sunAz: 150, sunEl: 12 },
];
export const XFADE: Record<number, number> = { 3: 8, 4: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 11: 8, 12: 12 };
export const FLASH_AT = 205;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const push = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const Y = (y: number) => D0 + y;

// 1 hook: the gun crew facing the flock -> a smug emu
const S1a = (f: number) => dolly([14, Y(1.6), 22], [24, Y(1.1), 52], push(f, 0, 0.0022), { fov: 44, roll: 0.02 });
const S1b = (f: number) => dolly([26.4, Y(1.7), 52.4], [26, Y(1.55), 48], push(f, 170, 0.003, 0.007, 25), { fov: 38, roll: -0.04 });
// 2 the farmer -> emus over the hill -> emus eating wheat
const S2a = (f: number) => dolly([-16.8, Y(1.6), 7.5], [-19.6, Y(1.2), 0.6], push(f, 201, 0.0022), { fov: 42 });
const S2b = (f: number) => zoom([2, Y(13), 2], [34, Y(2), 64], 44, push(f, 320, 0.0018));
const S2c = (f: number) => dolly([31.2, Y(0.95), 31], [34, Y(0.75), 37], push(f, 368, 0.003), { fov: 40, roll: 0.03 });
// 3 the army lines up by the truck -> the cameraman
const S3a = (f: number) => dolly([0.4, Y(1.65), 18.5], [0.6, Y(1.2), 9.6], push(f, 407, 0.0022, 0.005, 30), { fov: 42 });
const S3b = (f: number) => dolly([5.2, Y(1.55), 13.6], [3.7, Y(1.35), 10.5], push(f, 551, 0.003), { fov: 38, roll: 0.04 });
// 4 day one: out of range
const S4a = (f: number) => dolly([15, Y(1.6), 8.5], [22, Y(1.0), 70], push(f, 591, 0.0016), { fov: 42 });
// 5 hide + wait -> open fire -> jam
const S5a = (f: number) => dolly([21, Y(1.7), 23.2], [22.5, Y(0.95), 46], push(f, 659, 0.0007), { fov: 44 });
const S5b = (f: number) => dolly([22.6, Y(1.15), 28.0], [21.0, Y(0.75), 31.0], push(f, 806, 0.003, 0.008, 25), { fov: 40, roll: -0.04 });
// 6 the truck chase (tracking alongside)
const S6a = (f: number) => { const x = truckX(f); return { pos: [x - 2, Y(2.4), -7] as V3, look: [x + 2, Y(1.0), 10] as V3, fov: 44, roll: 0.02 }; };
const S6b = (f: number) => { const x = truckX(f); return { pos: [x + 6, Y(2.2), -9] as V3, look: [x + 3, Y(1.0), 9] as V3, fov: 48, roll: -0.03 }; };
// 7 six days later: the camp -> the truck leaves past the watching emus
const S7a = (f: number) => dolly([27.2, Y(1.55), -2.2], [30.8, Y(0.8), -7.6], push(f, 957, 0.0022), { fov: 42 });
const S7b = (f: number) => dolly([-6, Y(2.0), 19], [-15, Y(1.2), 6], push(f, 1051, 0.002), { fov: 44 });
// 8 the report -> the emus, all fine
const S8a = (f: number) => dolly([31.2, Y(1.6), -3.6], [30.2, Y(1.35), -8.0], push(f, 1096, 0.0025), { fov: 40 });
const S8b = (f: number) => dolly([44, Y(1.75), 23.5], [44, Y(1.3), 33], push(f, 1187, 0.003, 0.007, 25), { fov: 42, roll: 0.035 });
// 9 the explanation: gun vs a crowd -> the crowd scatters -> balloon vs pigeons
const S9a = (f: number) => dolly([39.2, Y(0.8), 18.6], [43.4, Y(0.9), 36], push(f, 1255, 0.002), { fov: 40 });
const S9b = (f: number) => zoom([44, Y(17), 24], [44, Y(0), 36], 46, push(f, 1373, 0.0015), { roll: 0.02 });
const S9c = (f: number) => dolly([-12.5, Y(1.8), 11.5], [-17, Y(0.8), 1.5], push(f, 1427, 0.002), { fov: 44 });
// 10 back again -> ten bullets per emu -> emus like tanks
const S10a = (f: number) => ({ pos: [-30, Y(3), 21] as V3, look: [truckX(Math.max(f, 1584)) + 3, Y(1), 6] as V3, fov: 44 });
const S10b = (f: number) => dolly([31.2, Y(1.6), 2.8], [31.1, Y(1.05), -5.2], push(f, 1642, 0.0025), { fov: 40 });
const S10c = (f: number) => dolly([40, Y(0.35), 39.5], [40, Y(1.6), 47], push(f, 1699, 0.003), { fov: 50, roll: 0.03 });
// 11 farmers paid
const S11a = (f: number) => dolly([-17.6, Y(1.6), 7.2], [-19.4, Y(1.2), 0.9], push(f, 1809, 0.0025, 0.006, 30), { fov: 40 });
// 12 golden: the emu on the coat of arms -> the rusty gun
const S12a = (f: number) => dolly([ROCK[0] + 1.6, Y(1.0), ROCK[2] + 7.5], [ROCK[0], Y(2.6), ROCK[2]], push(f, 1909, 0.002), { fov: 42, roll: -0.02 });
const S12b = (f: number) => dolly([RUST[0] + 2.4, Y(0.9), RUST[2] + 3.6], [RUST[0], Y(0.45), RUST[2]], push(f, 2014, 0.003, 0.006, 30), { fov: 38, roll: 0.03 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 170, cut: true, s: S1b }],
  2: [{ f: 201, s: S2a }, { f: 320, cut: true, s: S2b }, { f: 368, cut: true, s: S2c }],
  3: [{ f: 407, s: S3a }, { f: 551, cut: true, s: S3b }],
  4: [{ f: 591, s: S4a }],
  5: [{ f: 659, s: S5a }, { f: 806, cut: true, s: S5b }],
  6: [{ f: 838, s: S6a }, { f: 898, cut: true, s: S6b }],
  7: [{ f: 957, s: S7a }, { f: 1051, cut: true, s: S7b }],
  8: [{ f: 1096, s: S8a }, { f: 1187, cut: true, s: S8b }],
  9: [{ f: 1255, s: S9a }, { f: 1373, cut: true, s: S9b }, { f: 1427, cut: true, s: S9c }],
  10: [{ f: 1580, s: S10a }, { f: 1642, cut: true, s: S10b }, { f: 1699, cut: true, s: S10c }],
  11: [{ f: 1809, s: S11a }],
  12: [{ f: 1909, s: S12a }, { f: 2014, cut: true, s: S12b }],
};

const KICKS: [number, number][] = [[184 / FPS, 0.8], [817 / FPS, 1.0], [1187 / FPS, 0.8], [1558 / FPS, 0.7], [2033 / FPS, 0.6]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 6 }, { f: 170, cInf: 14 }, { f: 205, cInf: 11 }, { f: 320, cInf: 0 }, { f: 368, cInf: 13 },
  { f: 411, cInf: 8 }, { f: 551, cInf: 13 }, { f: 595, cInf: 0 }, { f: 663, cInf: 5 }, { f: 806, cInf: 13 },
  { f: 842, cInf: 0 }, { f: 961, cInf: 10 }, { f: 1051, cInf: 0 }, { f: 1100, cInf: 12 }, { f: 1187, cInf: 9 },
  { f: 1259, cInf: 8 }, { f: 1373, cInf: 0 }, { f: 1427, cInf: 7 }, { f: 1584, cInf: 0 }, { f: 1642, cInf: 12 },
  { f: 1699, cInf: 10 }, { f: 1813, cInf: 11 }, { f: 1913, cInf: 6 }, { f: 2014, cInf: 13 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
