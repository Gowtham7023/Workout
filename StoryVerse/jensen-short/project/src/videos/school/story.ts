// "The Wrong School": timeline of shots timed to the narration (voice/words.json, voice.wav 69.09 s), camera grammar
// from the bridge short (smootherstep glides 18-40 f, cuts on big reframes, every hold creeps in, flip kicks on impacts).
export const FPS = 30;
export const TOTAL = 2085;
export const D0 = 6.0; // ground level (m)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- places ----------------
/** interiors float high above the valley (never seen from outside); floors at y = IN */
export const IN = 400;
export const BATH: V3 = [0, IN, 0];     // dorm bathroom: toilets along the back wall z = -4
export const ROOM: V3 = [60, IN, 0];    // dorm bedroom
export const DINER: V3 = [120, IN, 0];  // diner: dish station (x -5) and booth (x +2.5)
export const TOILET_X = [-7, -5, -3, -1, 1, 3, 5, 7, 9, 11];
export const RZ = -42, RW = 10;         // river along x, centre z and width
export const BX = 14;                   // rope bridge x
export const BZ0 = RZ - RW / 2 - 2.5, BZ1 = RZ + RW / 2 + 2.5; // bridge ends (z)
export const HALL: V3 = [26, D0, -3];   // Huang Hall (2019)
export const GATE: V3 = [0, D0, 22];
export const FIELD = { x0: -72, x1: -34, z0: -4, z1: 34 };
export const PLANE_Y = 230;

// ---------------- story physics ----------------
/** rope bridge sway (m at mid-span) by time: calm, then the bullies swing it */
export const SWING0 = 795 / FPS;
export const sway = (t: number) => {
  const a = t < SWING0 ? 0.03 : Math.min(0.85, 0.85 * smooth((t - SWING0) / 0.6));
  return a * Math.sin(2 * Math.PI * 0.85 * (t - SWING0));
};
/** the kid on the bridge walks from the near bank (BZ1) toward the far bank */
export const kidZ = (t: number) => BZ1 - 0.9 - 0.75 * Math.max(0, t - 717 / FPS);
/** plane flight: along +x */
export const planeX = (t: number) => -60 + 38 * (t - 190 / FPS);
/** parents' car arriving at the gate */
export const carX = (t: number) => { const u = clamp01((t - 1437 / FPS) / 1.4); return -34 + 30 * easeOut(u); };
/** push-up cycle 0 (up) .. 1 (down), ~1.2 per second */
export const pushK = (t: number) => 0.5 - 0.5 * Math.cos(2 * Math.PI * 1.15 * (t - 1355 / FPS));
/** barbell lift 0 (chest) .. 1 (overhead) */
export const liftK = (t: number) => 0.5 - 0.5 * Math.cos(2 * Math.PI * 0.8 * (t - 1290 / FPS));

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Place = "bath" | "sky" | "campus" | "room" | "diner";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number; hall?: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 190, light: "day", place: "bath", sunAz: 160, sunEl: 62 },
  { id: 2, a: 190, b: 283, light: "day", place: "sky" },
  { id: 3, a: 283, b: 432, light: "day", place: "campus" },
  { id: 4, a: 432, b: 521, light: "day", place: "campus" },
  { id: 5, a: 521, b: 632, light: "day", place: "campus" },
  { id: 6, a: 632, b: 717, light: "day", place: "bath", sunAz: 150, sunEl: 62 },
  { id: 7, a: 717, b: 899, light: "day", place: "campus" },
  { id: 8, a: 899, b: 1117, light: "day", place: "room", sunAz: 160, sunEl: 58 },
  { id: 9, a: 1117, b: 1355, light: "day", place: "room", sunAz: 160, sunEl: 58 },
  { id: 10, a: 1355, b: 1437, light: "golden", place: "room", sunAz: 150, sunEl: 22 },
  { id: 11, a: 1437, b: 1532, light: "day", place: "campus" },
  { id: 12, a: 1532, b: 1611, light: "day", place: "diner", sunAz: 160, sunEl: 60 },
  { id: 13, a: 1611, b: 1838, light: "day", place: "diner", sunAz: 160, sunEl: 60 },
  { id: 14, a: 1838, b: TOTAL, light: "golden", place: "campus", hall: true },
];
/** crossfades (frames) at place/time changes; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 3: 8, 6: 8, 7: 8, 8: 8, 10: 10, 11: 8, 12: 8, 13: 12, 14: 12 };
export const FLASH_AT = 190;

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
const T = (f: number) => f / FPS;
/** push-in factor since f0 (exp of the accumulated rate), `punch` raises the rate for n frames with 8 f soft edges */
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
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });
const at = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];

// shot 1: bathroom, the kid scrubbing toilet 5 (x = 1)
const S1a = (f: number) => dolly(at(BATH, -2.6, 2.1, 4.4), at(BATH, 0.6, 0.85, -2.6), push(f, 0, 0.0025), { fov: 44 });
const S1b = (f: number) => dolly(at(BATH, 1.9, 1.15, 1.6), at(BATH, 0.9, 0.85, -1.9), push(f, 93, 0.002), { fov: 40, roll: 0.03 });
const S1c = (f: number) => dolly(at(BATH, 1.5, 1.05, 0.7), at(BATH, 1.0, 0.95, -1.6), push(f, 152, 0.003, 0.007, 30), { fov: 36, roll: -0.04 });
// shot 2: the plane over the clouds, tracking alongside
const S2a = (f: number) => { const x = planeX(T(f)); return dolly([x - 30, PLANE_Y + 9, 52], [x + 4, PLANE_Y, 0], push(f, 186, 0.0015), { fov: 40, roll: 0.03 }); };
const S2b = (f: number) => { const x = planeX(T(f)); return dolly([x + 44, PLANE_Y - 6, 30], [x - 2, PLANE_Y + 1, 0], push(f, 244, 0.002), { fov: 40, roll: -0.04 }); };
// shot 3: the uncle and the brothers at the gate -> the campus in the hills -> the uncle's daydream
const S3a = (f: number) => dolly(at(GATE, 1.0, 1.5, 9.8), at(GATE, -0.3, 1.25, 4.2), push(f, 279, 0.0025), { fov: 40 });
const S3b = (f: number) => zoom([-34, D0 + 30, 78], [2, D0 + 4, -6], 42, push(f, 331, 0.0018));
const S3c = (f: number) => dolly(at(GATE, 0.6, 1.75, 7.6), at(GATE, -0.9, 1.75, 4.2), push(f, 368, 0.0025, 0.006, 30), { fov: 40, roll: 0.035 });
// shot 4: "It isn't." the brothers' faces -> the troubled kids on the porch
const S4a = (f: number) => dolly(at(GATE, 0.3, 1.1, 6.6), at(GATE, -0.3, 1.0, 3.6), push(f, 432, 0.003, 0.008, 20), { fov: 38, roll: -0.04 });
const S4b = (f: number) => dolly([1.5, D0 + 1.6, 15.5], [0, D0 + 1.4, 6.0], push(f, 458, 0.0025), { fov: 42 });
// shot 5: every student gets a job -> the big boys in the tobacco field
const S5a = (f: number) => dolly([-8, D0 + 2.2, 22], [-2, D0 + 1.0, 10], push(f, 521, 0.002), { fov: 44, roll: 0.02 });
const S5b = (f: number) => dolly([-30, D0 + 2.2, 26], [-44, D0 + 1.3, 16], push(f, 571, 0.002), { fov: 42 });
// shot 6: the smallest boy (mop + bucket) and the endless row of toilets
const S6a = (f: number) => dolly(at(BATH, -8.2, 1.2, 1.6), at(BATH, 2.5, 0.7, -3.2), push(f, 628, 0.002, 0.007, 35), { fov: 46, roll: -0.03 });
// shot 7: the rope bridge, the bullies, the swing, he keeps walking
const S7a = (f: number) => dolly([BX + 15, D0 + 4.5, RZ + 15], [BX, D0 + 0.2, RZ], push(f, 713, 0.0018), { fov: 44 });
const S7b = (f: number) => dolly([BX - 3.8, D0 + 1.5, BZ1 + 5.5], [BX - 0.3, D0 + 1.2, BZ1 + 0.4], push(f, 754, 0.0025), { fov: 40, roll: 0.03 });
const S7c = (f: number) => zoom([BX + 12, D0 + 2.0, RZ + 3], [BX, D0 + 0.4, RZ], 44, push(f, 793, 0.002), { roll: -0.04 });
const S7d = (f: number) => { const z = kidZ(T(f)); return dolly([BX + 3.0, D0 + 1.3, z - 2.6], [BX, D0 + 1.0, z + 0.2], 1, { fov: 40, roll: 0.03 }); };
// shot 8: the bedroom: he arrives, the roommate, the scars, the book
const S8a = (f: number) => dolly(at(ROOM, 1.6, 1.6, 4.6), at(ROOM, -0.6, 1.0, -1.0), push(f, 895, 0.002), { fov: 46 });
const S8b = (f: number) => dolly(at(ROOM, -0.4, 1.95, 2.0), at(ROOM, -1.6, 1.75, -1.4), push(f, 945, 0.002, 0.006, 35), { fov: 38, roll: -0.03 });
const S8c = (f: number) => dolly(at(ROOM, 0.2, 1.7, 2.8), at(ROOM, -1.4, 1.35, -1.3), push(f, 1062, 0.0025), { fov: 40, roll: 0.035 });
// shot 9: the trade: lunches, reading, bench press
const S9a = (f: number) => dolly(at(ROOM, 0.2, 1.45, 4.4), at(ROOM, -0.2, 1.1, -0.9), push(f, 1113, 0.0022), { fov: 42 });
const S9b = (f: number) => dolly(at(ROOM, -0.5, 1.5, 4.8), at(ROOM, -0.5, 1.15, -0.8), push(f, 1202, 0.0022), { fov: 40, roll: -0.03 });
const S9c = (f: number) => dolly(at(ROOM, 1.4, 1.2, 3.0), at(ROOM, 0.2, 1.0, -0.7), push(f, 1269, 0.0025, 0.006, 30), { fov: 40, roll: 0.035 });
// shot 10: push-ups at sunset
const S10a = (f: number) => dolly(at(ROOM, 2.6, 0.7, 2.6), at(ROOM, 0.4, 0.35, -0.6), push(f, 1351, 0.003), { fov: 40, roll: -0.03 });
// shot 11: the parents' car at the gate
const S11a = (f: number) => dolly(at(GATE, 9.5, 2.2, 13), at(GATE, -2.5, 1.0, 4.5), push(f, 1433, 0.002), { fov: 44 });
const S11b = (f: number) => dolly(at(GATE, 3.4, 1.5, 9.6), at(GATE, -2.2, 1.2, 4.6), push(f, 1492, 0.0025), { fov: 40, roll: 0.03 });
// shot 12: the dish station
const S12a = (f: number) => dolly(at(DINER, -4.2, 1.6, 1.9), at(DINER, -5.0, 1.25, -2.3), push(f, 1528, 0.0025, 0.006, 30), { fov: 42 });
// shot 13: the booth, 1993: three friends, the napkin, the chip
const S13a = (f: number) => dolly(at(DINER, 5.6, 1.9, 3.2), at(DINER, 2.5, 1.0, -2.6), push(f, 1607, 0.0018), { fov: 44 });
const S13b = (f: number) => dolly(at(DINER, 2.6, 1.35, 1.0), at(DINER, 2.5, 1.2, -2.6), push(f, 1743, 0.0025), { fov: 40, roll: -0.03 });
const S13c = (f: number) => dolly(at(DINER, 2.5, 1.32, 0.0), at(DINER, 2.5, 1.32, -2.4), push(f, 1804, 0.003, 0.008, 25), { fov: 36, roll: 0.04 });
// shot 14: golden: Huang Hall, the little boy with the mop, crane out
const S14a = (f: number) => zoom([HALL[0] - 22, D0 + 6.5, HALL[2] + 30], [HALL[0], D0 + 4.0, HALL[2]], 42, push(f, 1834, 0.0015));
const S14b = (f: number) => dolly([HALL[0] - 3.5, D0 + 1.7, HALL[2] + 14], [HALL[0], D0 + 3.2, HALL[2] + 4.5], push(f, 1954, 0.0025), { fov: 42 });
const S14c = (f: number) => dolly([HALL[0] + 1.2, D0 + 0.85, HALL[2] + 11.8], [HALL[0] - 0.2, D0 + 1.4, HALL[2] + 8.0], push(f, 2001, 0.003, 0.006, 30), { fov: 38, roll: 0.03 });
const CRANE_END: Shot = { pos: [HALL[0] - 6, D0 + 18, HALL[2] + 40], look: [HALL[0], D0 + 4, HALL[2]], fov: 44 };
const S14d = (f: number): Shot => {
  const a = full(S14c(2044)), s = glide((f - 2044) / 40);
  return { pos: a.pos.map((v, i) => v + (CRANE_END.pos[i] - v) * s) as V3, look: a.look.map((v, i) => v + (CRANE_END.look[i] - v) * s) as V3, fov: a.fov + (44 - a.fov) * s, roll: a.roll * (1 - s) };
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 93, cut: true, s: S1b }, { f: 152, cut: true, s: S1c }],
  2: [{ f: 186, s: S2a }, { f: 244, cut: true, s: S2b }],
  3: [{ f: 279, s: S3a }, { f: 331, cut: true, s: S3b }, { f: 368, cut: true, s: S3c }],
  4: [{ f: 432, s: S4a }, { f: 458, cut: true, s: S4b }],
  5: [{ f: 521, s: S5a }, { f: 571, cut: true, s: S5b }],
  6: [{ f: 628, s: S6a }],
  7: [{ f: 713, s: S7a }, { f: 754, cut: true, s: S7b }, { f: 793, cut: true, s: S7c }, { f: 853, cut: true, s: S7d }],
  8: [{ f: 895, s: S8a }, { f: 945, cut: true, s: S8b }, { f: 1062, cut: true, s: S8c }],
  9: [{ f: 1113, s: S9a }, { f: 1202, cut: true, s: S9b }, { f: 1269, cut: true, s: S9c }],
  10: [{ f: 1351, s: S10a }],
  11: [{ f: 1433, s: S11a }, { f: 1492, dur: 30, s: S11b }],
  12: [{ f: 1528, s: S12a }],
  13: [{ f: 1607, s: S13a }, { f: 1743, cut: true, s: S13b }, { f: 1804, dur: 22, s: S13c }],
  14: [{ f: 1834, s: S14a }, { f: 1954, cut: true, s: S14b }, { f: 2001, cut: true, s: S14c }, { f: 2044, cut: true, s: S14d }],
};
// shot keys' f0 for the push lines above sit 4 f before the shot start so the crossfade layer is already creeping
void rolled;

/** impact kicks: image offset flips sign every frame, decays over 7 f */
const KICKS: [number, number][] = [[160 / FPS, 0.8], [436 / FPS, 0.9], [SWING0, 0.8], [1808 / FPS, 1.1]];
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
  { f: 0, cInf: 10 }, // bathroom wide-ish: soft walls, kid sharp
  { f: 93, cInf: 13 }, // kid MS
  { f: 190, cInf: 0 }, // plane over the clouds
  { f: 283, cInf: 10 }, // gate MS
  { f: 331, cInf: 0 }, // campus establishing
  { f: 368, cInf: 12 }, // uncle daydream MS
  { f: 432, cInf: 14 }, // brothers' faces
  { f: 458, cInf: 7 }, // porch
  { f: 521, cInf: 0 }, // yard, field
  { f: 632, cInf: 6 }, // endless toilets: mild
  { f: 717, cInf: 0 }, // bridge wide
  { f: 754, cInf: 12 }, // bullies MS
  { f: 793, cInf: 0 }, // swing wide
  { f: 853, cInf: 11 }, // he keeps walking
  { f: 899, cInf: 8 }, // bedroom
  { f: 945, cInf: 14 }, // roommate CU
  { f: 1062, cInf: 11 },
  { f: 1117, cInf: 8 },
  { f: 1269, cInf: 10 },
  { f: 1355, cInf: 10 }, // push-ups
  { f: 1437, cInf: 0 }, // car at the gate
  { f: 1492, cInf: 8 },
  { f: 1532, cInf: 12 }, // dish station
  { f: 1611, cInf: 7 }, // booth wide
  { f: 1743, cInf: 12 }, // napkin
  { f: 1838, cInf: 0 }, // Huang Hall golden wide
  { f: 1958, cInf: 5 },
  { f: 2005, cInf: 12 }, // the little boy looks up
  { f: 2044, dur: 30, cInf: 0 }, // crane out
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

// ---------------- rope bridge shape ----------------
/** 0 at the far bank end, 1 at the near bank end */
export const bridgeU = (z: number) => clamp01((z - BZ0) / (BZ1 - BZ0));
/** deck centre line: sags 0.55 m at mid-span, swings sideways by sway(t) */
export const deckX = (z: number, t: number) => BX + sway(t) * Math.sin(Math.PI * bridgeU(z));
export const deckY = (z: number, t: number) => D0 + 0.35 - 0.55 * Math.sin(Math.PI * bridgeU(z)) + 0.12 * Math.abs(sway(t)) * Math.sin(Math.PI * bridgeU(z));
/** deck roll about the span: the swing tips the planks */
export const deckRoll = (z: number, t: number) => -0.35 * sway(t) * Math.sin(Math.PI * bridgeU(z)) * 2 * Math.PI * 0.85 * 0.2;
