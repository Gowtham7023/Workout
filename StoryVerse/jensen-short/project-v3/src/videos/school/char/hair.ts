// StoryVerse hair v2 (Phase 9, round 11). Hair is defined ON THE HEAD SPHERE, so one definition gives consistent
// front / three-quarter / side / back views:
//   - a hairline latitude per face-relative longitude (fringe clumps, side part notch, temple recession, sideburn, nape)
//   - an optional upper limit (balding crown)
//   - a shell volume per direction around the head (smooth swell, a quiff on the sweep side, lobes for curls, tufts)
//   - flow strands: a few tapered curves running from the part / crown along the hair flow to the fringe tips
//   - a soft sheen crescent on the lit side and a faint shadow of the fringe on the forehead
//   - attachments drawn behind or in front depending on where they face (bun, ponytail, long curtain)
// Written from scratch for StoryVerse; principles from analysis\reference_hair (no reference character copied).
type P2 = [number, number];
type C3 = [number, number, number];
export const HAIR_INK = "#241726";

/** minimal pen used by hair (draw.ts Ink satisfies it) */
export type HairPen = {
  g: CanvasRenderingContext2D; ow: number; light: number;
  path(pts: P2[], close?: boolean): void;
  shape(pts: P2[], col: string, shadeK?: C3, ow?: number, flat?: number): void;
  ball(pts: P2[], col: string, shadeK: C3, R: number, ow?: number): void;
  fill(pts: P2[], col: string, ow?: number): void;
  line(pts: P2[], w: number, col?: string): void;
  clip(pts: P2[], fn: () => void): void;
  soft(x: number, y: number, rx: number, ry: number, a: number, col?: string): void;
};

const hex = (c: string): C3 => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (c: C3) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const cmix = (a: string, b: string, t: number) => { const A = hex(a), B = hex(b); return toHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]); };
const lum = (c: string) => { const a = hex(c); return (0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]) / 255; };
const sm = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const SH_HAIR: C3 = [0.7, 0.68, 0.76];

export type HairKind = "fringe" | "sidepart" | "spiky" | "curly" | "buzz" | "balding" | "bun" | "pony" | "long";
/** style parameters (angles in radians on the head sphere; lon 0 = the face front, + = character's left) */
export type HairDef = {
  kind: HairKind;
  part: number;            // part longitude (0 = centre); the sweep runs away from it
  fringe: number;          // fringe latitude at its lowest point (smaller = covers more forehead)
  fringeHigh: number;      // fringe latitude next to the part
  clumps: number;          // number of fringe tips across the forehead (0 = smooth edge)
  clumpDepth: number;      // how far the tips dip (latitude)
  temple: number;          // hairline latitude at the temples (|lon| ~ 1.0)
  ear: number;             // hairline latitude above / at the ear (|lon| ~ 1.5)
  sideburn: number;        // extra dip of a small sideburn tuft in front of the ear (latitude amount, 0 = none)
  back: number;            // hairline behind the ear (|lon| ~ 2.1)
  nape: number;            // latitude at the back of the neck (|lon| ~ 2.8+)
  vol: number;             // shell swell (fraction of the head radius) at the crown
  quiff: number;           // extra swell over the forehead on the sweep side
  lobes: number; lobeAmp: number;  // curly lobes around the silhouette
  spikes: number; spikeAmp: number; // pointed tufts on the crown silhouette
  top?: number;            // balding: upper latitude limit of the hair band
  strands: number;         // flow strands
};

const BASE: Omit<HairDef, "kind"> = { part: 0.45, fringe: 0.3, fringeHigh: 0.55, clumps: 0, clumpDepth: 0, temple: 0.38, ear: 0.14, sideburn: 0.12, back: -0.3, nape: -0.5,
  vol: 0.09, quiff: 0.03, lobes: 0, lobeAmp: 0, spikes: 0, spikeAmp: 0, strands: 3 };
export const HAIR: Record<string, HairDef> = {
  // soft side-swept fringe: Jensen (kid lead) and his adult self; parted on his left, the fringe sweeps right
  fringe: { ...BASE, kind: "fringe", part: 0.55, fringe: 0.22, fringeHigh: 0.5, clumps: 0, clumpDepth: 0, temple: 0.3, ear: 0.1, sideburn: 0.1, back: -0.32, vol: 0.045, quiff: 0.02, strands: 0 },
  // combed side part, a little lift over the forehead
  sidepart: { ...BASE, kind: "sidepart", part: 0.5, fringe: 0.4, fringeHigh: 0.6, clumps: 0, clumpDepth: 0, temple: 0.44, ear: 0.16, sideburn: 0.08, back: -0.28, vol: 0.04, quiff: 0.04, strands: 0 },
  // spiky: pointed tufts on the crown, a few spikes over the forehead
  spiky: { ...BASE, kind: "spiky", part: 0.1, fringe: 0.3, fringeHigh: 0.4, clumps: 3, clumpDepth: 0.07, temple: 0.38, ear: 0.14, sideburn: 0.1, back: -0.3, vol: 0.05, quiff: 0.02, spikes: 6, spikeAmp: 0.08, strands: 0 },
  // curly: round lobes all round, scalloped fringe
  curly: { ...BASE, kind: "curly", part: 0, fringe: 0.28, fringeHigh: 0.32, clumps: 4, clumpDepth: 0.05, temple: 0.3, ear: 0.05, sideburn: 0.08, back: -0.38, vol: 0.08, quiff: 0, lobes: 9, lobeAmp: 0.04, strands: 0 },
  // close crop (mostly seen under caps)
  buzz: { ...BASE, kind: "buzz", part: 0, fringe: 0.5, fringeHigh: 0.5, clumps: 0, temple: 0.46, ear: 0.2, sideburn: 0.06, back: -0.22, vol: 0.025, quiff: 0, strands: 0 },
  // balding crown, hair band round the sides and back
  balding: { ...BASE, kind: "balding", part: 0, fringe: 0.62, fringeHigh: 0.9, clumps: 0, clumpDepth: 0, temple: 0.82, ear: 0.1, sideburn: 0.0, back: -0.3, nape: -0.45, vol: 0.035, quiff: 0, strands: 0 }, // receding band with a crown notch (no bare top)
  // combed back to a bun, centre part
  bun: { ...BASE, kind: "bun", part: 0, fringe: 0.48, fringeHigh: 0.58, clumps: 0, temple: 0.4, ear: 0.18, sideburn: 0.0, back: -0.2, nape: -0.35, vol: 0.03, quiff: 0, strands: 0 },
  // ponytail with a short fringe
  pony: { ...BASE, kind: "pony", part: -0.4, fringe: 0.3, fringeHigh: 0.5, clumps: 0, clumpDepth: 0, temple: 0.36, ear: 0.16, sideburn: 0.06, back: -0.2, nape: -0.3, vol: 0.04, quiff: 0.02, strands: 0 },
  // long straight hair framing the face, side-swept
  long: { ...BASE, kind: "long", part: -0.45, fringe: 0.3, fringeHigh: 0.55, clumps: 0, clumpDepth: 0, temple: 0.15, ear: -0.55, sideburn: 0.0, back: -0.9, nape: -0.9, vol: 0.05, quiff: 0.02, strands: 0 },
};

/** hairline latitude at face-relative longitude lon */
const hairline = (H: HairDef, lon: number) => {
  const a = Math.abs(lon), side = Math.sign(lon - H.part) || 1;
  // fringe across the forehead: high at the part, sweeping down away from it, with soft tips
  const dp = wrap(lon - H.part), sweep = sm(Math.abs(dp) / 1.1);
  let front = lerp(H.fringeHigh, H.fringe, sweep);
  if (H.clumps > 0) {
    const u = (lon + 0.95) / 1.9; // 0..1 across the forehead
    if (u > 0 && u < 1) { const ph = u * H.clumps, f = ph - Math.floor(ph), tip = Math.pow(Math.max(0, 1 - Math.abs(f - 0.5) * 2), 2.2); front -= H.clumpDepth * tip * Math.sin(Math.PI * u) ** 0.5; }
  }
  if (Math.abs(dp) < 0.12) front = Math.max(front, H.fringeHigh + 0.12 * (1 - Math.abs(dp) / 0.12)); // part notch
  void side;
  // forehead -> temple -> ear -> behind the ear -> nape: one smooth, monotonic run (no helmet rim, no U notches)
  let lat = lerp(front, H.temple, sm((a - 0.7) / 0.4));
  lat = lerp(lat, H.ear, sm((a - 1.1) / 0.45));
  lat = lerp(lat, H.back, sm((a - 1.6) / 0.55));
  lat = lerp(lat, H.nape, sm((a - 2.2) / 0.6));
  if (H.sideburn) lat -= H.sideburn * Math.exp(-(((a - 1.32) / 0.09) ** 2)); // small pointed sideburn tuft in front of the ear
  if (a > 2.35) { const u = (a - 2.35) / (Math.PI - 2.35), ph = (lon > 0 ? 1 - u : 1 + u) * 2.5, f = ph - Math.floor(ph); lat -= 0.05 * Math.pow(Math.max(0, 1 - Math.abs(f - 0.5) * 2), 2) * sm((a - 2.35) / 0.3); } // soft nape tips
  return lat;
};
/** shell radius (1 = skull) for a direction on the silhouette, given by the character longitude and latitude */
const shell = (H: HairDef, lon: number, lat: number, seed: number) => {
  let v = H.vol * (0.55 + 0.45 * sm((lat + 0.2) / 1.1));         // swell grows toward the crown
  const dp = wrap(lon - H.part);
  v += H.quiff * sm((Math.abs(dp) - 0.2) / 0.8) * sm(1 - Math.abs(wrap(lon)) / 1.4) * sm((lat - 0.2) / 0.5); // lift over the forehead
  // silhouette texture must vary ALONG the silhouette (latitude at the limb), not only across longitudes
  if (H.lobes) v += H.lobeAmp * Math.pow(Math.abs(Math.cos(lat * H.lobes * 0.75 + lon * 1.3 + seed)), 0.55);
  if (H.spikes && lat > 0.15) { const s = Math.abs(Math.sin(lat * H.spikes * 0.8 + lon * 1.1 + seed * 1.7)); v += H.spikeAmp * Math.pow(s, 4) * sm((lat - 0.15) / 0.45); }
  return 1 + v;
};

/** draw the hair for a round head of half size RW x R (centre 0,0), head yaw th (0 = facing the lens), y = down.
 *  phase "back": parts behind the skull (long curtain, ponytail/bun facing away); phase "front": the hair cap etc. */
export const drawHair = (k: HairPen, H0: HairDef, col: string, RW: number, R: number, th: number, vy: number, seed: number, phase: "back" | "front", hatLine: number | null) => {
  // under a hat the hair shows as tufts below the brim / cuff: fringe and temples come down a little
  const H: HairDef = hatLine === null ? H0 : { ...H0, fringe: H0.fringe - 0.14, fringeHigh: Math.min(H0.fringeHigh, 0.42) - 0.08, temple: H0.temple - 0.12, clumps: Math.max(H0.clumps, 3), clumpDepth: Math.max(H0.clumpDepth, 0.08) };
  const ow = k.ow, dark = lum(col) < 0.22;
  const strandCol = dark ? cmix(col, "#a89cb4", 0.42) : cmix(col, "#3a2a24", 0.38);
  const P = (lon: number, lat: number, r = 1): [number, number, number] => {
    const ls = lon + th, x = RW * r * Math.sin(ls) * Math.cos(lat), y = -R * r * Math.sin(lat), z = Math.cos(ls) * Math.cos(lat);
    return [x, y + vy * Math.max(0, z), z];
  };
  // ---------- attachments ----------
  const bunAt = H.kind === "bun" ? P(Math.PI, 0.72, 1.12) : null;
  const ponyAt = H.kind === "pony" ? P(Math.PI, 0.42, 1.06) : null;
  if (phase === "back") {
    if (H.kind === "long") { // curtain behind the head, flaring a little toward the shoulders
      const c: P2[] = [];
      for (let i = 0; i <= 24; i++) { const a = Math.PI + (i / 24) * Math.PI; c.push([Math.cos(a) * RW * 1.1, Math.sin(a) * R * 1.1 - R * 0.05]); }
      c.push([RW * 1.14, R * 0.6], [RW * 1.2, R * 1.22], [RW * 0.55, R * 1.32], [0, R * 1.26], [-RW * 0.55, R * 1.32], [-RW * 1.2, R * 1.22], [-RW * 1.14, R * 0.6]);
      k.shape(c, cmix(col, "#000000", 0.12), SH_HAIR, ow, 0.15);
    }
    if (bunAt && bunAt[2] <= 0.15) drawBun(k, col, bunAt, RW, strandCol);
    if (ponyAt && ponyAt[2] <= 0.1) drawPony(k, col, ponyAt, RW, R, th, strandCol, seed);
    return;
  }
  // ---------- hair cap ----------
  // visible hairline (front hemisphere of the shell), from the left limb to the right limb
  const lo = -Math.PI / 2 - th, hi = Math.PI / 2 - th, N = 56, edge: P2[] = [];
  for (let i = 0; i <= N; i++) {
    const lon = lerp(lo, hi, i / N), lat = hairline(H, wrap(lon));
    const r = 1 + 0.25 * (shell(H, lon, lat, seed) - 1); // the hairline lies close to the skull
    const p = P(lon, lat, r); edge.push([p[0], p[1]]);
  }
  // silhouette: the shell limb from the right hairline point, over the top, down to the left hairline point
  // region on the sphere: lower = hairline, upper = H.top (balding band) or the crown; built from its visible boundary:
  // lower curve (left limb -> right limb), the right limb arc on the shell, the upper curve back (bands only), left limb arc
  const up = (lon: number) => H.top !== undefined ? H.top : Math.PI / 2;
  const lowC = (lon: number) => Math.min(hairline(H, wrap(lon)), up(lon));
  if (H.top !== undefined) { edge.length = 0; for (let i = 0; i <= N; i++) { const lon = lerp(lo, hi, i / N), p = P(lon, lowC(lon), 1 + 0.25 * (shell(H, lon, lowC(lon), seed) - 1)); edge.push([p[0], p[1]]); } }
  const limb = (lon: number, from: number, to: number, side: number, n = 24): P2[] => {
    const o: P2[] = [];
    for (let i = 0; i <= n; i++) { const lat = lerp(from, to, i / n), r = shell(H, lon, lat, seed); o.push([side * RW * r * Math.cos(lat), -R * r * Math.sin(lat)]); }
    return o;
  };
  let cap: P2[];
  if (H.top === undefined) cap = [...edge, ...limb(hi, lowC(hi), Math.PI / 2, 1, 36), ...limb(lo, Math.PI / 2, lowC(lo), -1, 36)];
  else {
    // band: only where the hairline is below the top limit, split into runs (no zero-width sliver across the forehead)
    cap = [];
    const lonsOk: number[] = [];
    for (let i = 0; i <= N; i++) { const lon = lerp(lo, hi, i / N); if (hairline(H, wrap(lon)) < up(lon) - 0.02) lonsOk.push(i); }
    const runs: number[][] = [];
    for (const i of lonsOk) { const r = runs[runs.length - 1]; if (r && i === r[r.length - 1] + 1) r.push(i); else runs.push([i]); }
    const polys: P2[][] = [];
    for (const r of runs) {
      if (r.length < 2) continue;
      const lowP: P2[] = [], upP: P2[] = [];
      for (const i of r) { const lon = lerp(lo, hi, i / N), la = hairline(H, wrap(lon)); const p = P(lon, la, 1 + 0.25 * (shell(H, lon, la, seed) - 1)); lowP.push([p[0], p[1]]); const q = P(lon, up(lon), shell(H, lon, up(lon), seed)); upP.push([q[0], q[1]]); }
      let poly: P2[] = [...lowP];
      if (r[r.length - 1] === N) poly.push(...limb(hi, lowC(hi), up(hi), 1));
      poly.push(...upP.reverse());
      if (r[0] === 0) poly.push(...limb(lo, up(lo), lowC(lo), -1));
      polys.push(poly);
    }
    for (const poly of polys) { k.shape(poly, col, SH_HAIR, ow, 0.3); }
    if (bunAt && bunAt[2] > 0.15) drawBun(k, col, bunAt, RW, strandCol);
    return;
  }
  void hatLine;
  // fill (gentle top-light gradient), then sheen, strands and the outline
  const g = k.g;
  k.shape(cap, col, SH_HAIR, 0, 0.3);
  k.clip(cap, () => {
    // reference treatment: 2-4 short parallel sheen streaks hugging the crown (arcs along the head's latitude lines,
    // offset toward the light), plus a single curved part tick. No straight radial lines, no big crescent.
    const lx = Math.cos(k.light) >= 0 ? 1 : -1, sheen = dark ? cmix(col, "#b4aac0", 0.5) : cmix(col, "#ffffff", 0.32);
    const nS = H.kind === "buzz" ? 0 : H.kind === "curly" ? 0 : 3;
    for (let j = 0; j < nS; j++) {
      const lat = lerp(Math.max(H.fringe, H.top !== undefined ? 0 : H.fringe) + 0.32, 1.05, j / Math.max(1, nS)) + 0.04 * Math.sin(seed + j);
      const half = 0.55 - 0.1 * j, c0 = -lx * 0.25 - th * 0 + 0.08 * Math.sin(seed * 3 + j); // centred a little toward the lit side
      const pts: P2[] = []; let vis = 0;
      for (let i = 0; i <= 14; i++) { const lon = c0 + lerp(-half, half, i / 14), p = P(lon, lat, shell(H, lon, lat, seed) * 0.99); if (p[2] > 0.12) vis++; pts.push([p[0], p[1]]); }
      if (vis > 6) taper(k, pts, ow * 0.55, sheen);
    }
    if (H.kind === "sidepart" || H.kind === "fringe" || H.kind === "long" || H.kind === "pony") { // part tick
      const pts: P2[] = []; let vis = 0;
      for (let i = 0; i <= 10; i++) { const t = i / 10, lon = H.part + 0.12 * t * Math.sign(H.part || 1), lat = lerp(1.15, H.fringeHigh + 0.12, t); const p = P(lon, lat, shell(H, lon, lat, seed)); if (p[2] > 0.1) vis++; pts.push([p[0], p[1]]); }
      if (vis > 5) taper(k, pts, ow * 0.6, cmix(col, HAIR_INK, 0.6));
    }
    if (H.kind === "curly") for (let i = 0; i < 7; i++) { // little C curls
      const lon = -1.2 + (i * 2.4) / 6 + 0.25 * Math.sin(i * 2.7 + seed), lat = 0.55 + 0.3 * Math.sin(i * 1.9 + seed), c = P(lon, lat, 1.05);
      if (c[2] < 0.15) continue;
      g.save(); g.strokeStyle = strandCol; g.lineWidth = ow * 0.45; g.lineCap = "round";
      g.beginPath(); g.arc(c[0], c[1], RW * 0.09, 0.3 + i, 0.3 + i + Math.PI * 1.3); g.stroke(); g.restore();
    }
  });
  // hair outline (same weight as the head outline)
  k.fill(cap, "rgba(0,0,0,0)", ow);
  if (bunAt && bunAt[2] > 0.15) drawBun(k, col, bunAt, RW, strandCol);
  if (ponyAt && ponyAt[2] > 0.1) drawPony(k, col, ponyAt, RW, R, th, strandCol, seed);
};

/** faint shadow of the fringe on the forehead (drawn by the caller after the face, under the hair) */
export const fringeShadow = (k: HairPen, H: HairDef, RW: number, R: number, th: number, vy: number) => {
  const g = k.g, pts: P2[] = [];
  for (let i = 0; i <= 30; i++) {
    const lon = lerp(-1.3, 1.3, i / 30) - 0, ls = lon + th; if (Math.cos(ls) < 0.1) continue;
    const lat = hairline(H, lon) - 0.07;
    pts.push([RW * Math.sin(ls) * Math.cos(lat), -R * Math.sin(lat) + vy * Math.cos(ls)]);
  }
  if (pts.length < 3) return;
  g.save(); g.globalAlpha = 0.14; k.line(pts, R * 0.07, "#5a4060"); g.restore();
};


/** strands as [lon0, lat0, lon1, lat1, bow] in sphere coordinates */
const strandsOf = (H: HairDef, seed: number): number[][] => {
  const out: number[][] = [], n = H.strands;
  if (!n) return out;
  const jit = (i: number) => 0.06 * Math.sin(i * 12.9898 + seed * 78.233);
  if (H.kind === "bun") { for (let i = 0; i < n; i++) { const l = -0.9 + (1.8 * i) / (n - 1); out.push([l * 0.5, H.fringe + 0.05, l * 0.15 + Math.PI * Math.sign(l || 1) * 0.0, 1.25, 0]); } return out; }
  if (H.kind === "balding") { out.push([1.1, 0.12, 2.6, 0.2, 0], [-1.1, 0.12, -2.6, 0.2, 0]); return out; }
  // from near the part, fanning across to the far side of the fringe, bowed along the sweep
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, dir = H.part >= 0 ? -1 : 1;
    const lon0 = H.part + dir * (0.08 + 0.12 * t), lat0 = 1.05 - 0.25 * t;
    const lon1 = H.part + dir * (0.6 + 0.75 * t) + jit(i), lat1 = H.fringe + 0.12 + 0.18 * (1 - t);
    out.push([lon0, lat0, lon1, lat1, dir * 0.12]);
  }
  if (H.kind === "spiky") { out.length = 0; for (let i = 0; i < 4; i++) { const l = -0.8 + i * 0.55 + jit(i); out.push([l * 0.6, 1.2, l, 0.75, 0.05]); } }
  return out;
};

/** tapered stroke (thin at both ends) */
const taper = (k: HairPen, pts: P2[], w: number, col: string) => {
  const n = pts.length, L: P2[] = [], Rr: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const t = i / (n - 1), hw = (w / 2) * Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 0.7 + 0.01;
    L.push([pts[i][0] - (dy / l) * hw, pts[i][1] + (dx / l) * hw]); Rr.push([pts[i][0] + (dy / l) * hw, pts[i][1] - (dx / l) * hw]);
  }
  k.fill([...L, ...Rr.reverse()], col, 0);
};

const drawBun = (k: HairPen, col: string, at: [number, number, number], RW: number, strandCol: string) => {
  const r = RW * 0.36, pts: P2[] = [];
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push([at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r * 0.9]); }
  k.ball(pts, col, SH_HAIR, r, k.ow);
  k.clip(pts, () => { const g = k.g; g.save(); g.strokeStyle = strandCol; g.lineWidth = k.ow * 0.45; g.lineCap = "round";
    for (const a0 of [0.4, 2.3, 4.2]) { g.beginPath(); g.arc(at[0], at[1], r * 0.55, a0, a0 + 1.9); g.stroke(); } g.restore(); });
};
const drawPony = (k: HairPen, col: string, at: [number, number, number], RW: number, R: number, th: number, strandCol: string, seed: number) => {
  // smooth tapered tail hanging from the tie, swinging slightly away from the face
  const bx = -Math.sin(th), sway = 0.06 * Math.sin(seed * 2.3);
  const A: P2 = [at[0], at[1]], C: P2 = [at[0] + bx * RW * 0.42 + RW * sway, at[1] + R * 0.45], E: P2 = [at[0] + bx * RW * 0.3 + RW * sway * 2, at[1] + R * 1.2];
  const N = 18, mid: P2[] = [], L: P2[] = [], Rr: P2[] = [];
  for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t; mid.push([u * u * A[0] + 2 * u * t * C[0] + t * t * E[0], u * u * A[1] + 2 * u * t * C[1] + t * t * E[1]]); }
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = mid[Math.max(0, i - 1)], b = mid[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const w = RW * (0.13 + 0.12 * Math.sin(Math.PI * Math.min(1, t * 1.6)) ) * (1 - 0.85 * t ** 2);
    L.push([mid[i][0] - (dy / l) * w, mid[i][1] + (dx / l) * w]); Rr.push([mid[i][0] + (dy / l) * w, mid[i][1] - (dx / l) * w]);
  }
  const pts = [...L, ...Rr.reverse()];
  k.shape(pts, col, SH_HAIR, k.ow, 0.2);
  k.clip(pts, () => { for (const o of [-0.35, 0.3]) k.line(mid.slice(3, 15).map(([x, y], i) => [x + o * RW * 0.18 * (1 - i / 14), y] as P2), k.ow * 0.4, strandCol); });
  k.line([[A[0] - RW * 0.14, A[1] + R * 0.03], [A[0] + RW * 0.14, A[1] + R * 0.03]], k.ow * 1.8, "#e8506a"); // hair tie
};
