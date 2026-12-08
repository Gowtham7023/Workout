// StoryVerse character renderer (Phase 9): draws a solved 3D skeleton (rig.ts) into a 2D canvas as an inked cartoon,
// projected onto the character's camera-facing card. Parts are depth-sorted every frame (near/far limbs swap
// naturally when the character turns), head / torso / clothing / hair / face follow the body yaw continuously
// (front -> three-quarter -> side -> back), limbs are tapered tubes with a light-to-shade gradient across them,
// and every part gets a thick-thin ink outline. Written from scratch for StoryVerse.
import { Skeleton, V3, sub, dot, add, mul, Body, HandPose } from "./rig";
import { Design, Spec } from "./design";
import { Face } from "./face";
import { drawHair, fringeShadow, HAIR } from "./hair";
const HAIR_OF: Record<string, string> = { bowl: "fringe", spiky: "spiky", parted: "sidepart", curly: "curly", long: "long", bun: "bun", buzz: "buzz", grey: "balding", pony: "pony" };

export const INK = "#241726";
type P2 = [number, number];
type C3 = [number, number, number];

// ---------------- colour helpers ----------------
const hex = (c: string): C3 => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (c: C3) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const cmul = (c: string, m: C3 | number) => { const k = typeof m === "number" ? [m, m, m] : m; const a = hex(c); return toHex([a[0] * k[0], a[1] * k[1], a[2] * k[2]]); };
export const cmix = (a: string, b: string, t: number) => { const A = hex(a), B = hex(b); return toHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]); };
const SH_SKIN: C3 = [0.9, 0.8, 0.8];   // lit -> shade ratios (plum-neutral shade, matches the P3 look)
const SH_CLOTH: C3 = [0.7, 0.68, 0.74];
const SH_HAIR: C3 = [0.62, 0.6, 0.66];

/** card projection: world -> card design units (x right, y down; sole line at SY), depth toward the camera */
export type Proj = { root: V3; right: V3; normal: V3; su: number; cx: number; sy: number };
export const project = (J: Proj, p: V3): { x: number; y: number; z: number } => {
  const d = sub(p, J.root);
  return { x: J.cx + dot(d, J.right) / J.su, y: J.sy - d[1] / J.su, z: dot(d, J.normal) };
};
const P = (J: Proj, p: V3): P2 => { const q = project(J, p); return [q.x, q.y]; };

// ---------------- geometry helpers ----------------
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
/** outline polygon of a tube through pts with per-point half widths; round caps at both ends */
const tube = (pts: P2[], hw: number[], capN = 8): P2[] => {
  const n = pts.length, L: P2[] = [], R: P2[] = [];
  const nrm = (i: number): P2 => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [-dy / l, dx / l];
  };
  for (let i = 0; i < n; i++) {
    const [nx, ny] = nrm(i), w = hw[i];
    L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); R.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
  }
  const cap = (c: P2, from: P2, w: number, dir: number): P2[] => {
    const a0 = Math.atan2(from[1] - c[1], from[0] - c[0]), out: P2[] = [];
    for (let k = 1; k < capN; k++) { const a = a0 + dir * Math.PI * (k / capN); out.push([c[0] + Math.cos(a) * w, c[1] + Math.sin(a) * w]); }
    return out;
  };
  // walk L forward, cap at the end (from L to R side), R backward, cap at the start
  const endCap = cap(pts[n - 1], L[n - 1], hw[n - 1], -1), startCap = cap(pts[0], R[0], hw[0], -1);
  return [...L, ...endCap, ...R.reverse(), ...startCap];
};
/** smooth polyline through a-b-c (quadratic through the middle joint, keeps the joint position) */
const bend = (a: P2, b: P2, c: P2, n = 8): P2[] => {
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n; out.push(t < 0.5 ? [lerp(a[0], b[0], t * 2), lerp(a[1], b[1], t * 2)] : [lerp(b[0], c[0], t * 2 - 1), lerp(b[1], c[1], t * 2 - 1)]); }
  // round the corner at b with a short Chaikin pass
  for (let it = 0; it < 2; it++) {
    const q: P2[] = [out[0]];
    for (let i = 0; i < out.length - 1; i++) {
      const A = out[i], B = out[i + 1];
      q.push([0.75 * A[0] + 0.25 * B[0], 0.75 * A[1] + 0.25 * B[1]], [0.25 * A[0] + 0.75 * B[0], 0.25 * A[1] + 0.75 * B[1]]);
    }
    q.push(out[out.length - 1]);
    out.splice(0, out.length, ...q);
  }
  return out;
};
/** quadratic arc that passes exactly through the middle joint: a continuous bend with no corner (reference limbs) */
const arc3 = (a: P2, k: P2, b: P2, n = 14): P2[] => {
  const v1x = k[0] - a[0], v1y = k[1] - a[1], v2x = b[0] - k[0], v2y = b[1] - k[1];
  const cosA = (v1x * v2x + v1y * v2y) / ((Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y)) || 1);
  if (cosA < 0.45) return bend(a, k, b, 8); // sharp bend (> ~63 deg): keep the joint, round the corner
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); }
  return out;
};
const ellPts = (cx: number, cy: number, rx: number, ry: number, rot = 0, n = 40, a0 = 0, a1 = Math.PI * 2): P2[] => {
  const o: P2[] = [];
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, x = rx * Math.cos(a), y = ry * Math.sin(a); o.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]); }
  return o;
};
const centroid = (pts: P2[]): P2 => { let x = 0, y = 0; for (const p of pts) { x += p[0]; y += p[1]; } return [x / pts.length, y / pts.length]; };

// ---------------- canvas pen ----------------
export class Ink {
  constructor(public g: CanvasRenderingContext2D, public ow: number, public light: number) {}
  path(pts: P2[], close = true) { const g = this.g; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); }
  /** fill with a linear light->shade gradient along the light direction, then an ink outline */
  shape(pts: P2[], col: string, shadeK: C3 = SH_CLOTH, ow = this.ow, flat = 0.25) {
    const g = this.g, [cx, cy] = centroid(pts), dx = Math.cos(this.light), dy = Math.sin(this.light);
    let lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { const d = (x - cx) * dx + (y - cy) * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const gr = g.createLinearGradient(cx + dx * hi, cy + dy * hi, cx + dx * lo, cy + dy * lo);
    gr.addColorStop(0, col); gr.addColorStop(flat, col); gr.addColorStop(1, cmul(col, shadeK));
    this.path(pts); g.fillStyle = gr; g.fill();
    if (ow > 0) { g.lineWidth = ow; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  /** round head-like fill: radial light->shade */
  ball(pts: P2[], col: string, shadeK: C3, R: number, ow = this.ow) {
    const g = this.g, [cx, cy] = centroid(pts);
    const gx = cx + Math.cos(this.light) * 0.42 * R, gy = cy + Math.sin(this.light) * 0.42 * R;
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, 1.35 * R);
    gr.addColorStop(0, col); gr.addColorStop(0.62, col); gr.addColorStop(1, cmul(col, shadeK));
    this.path(pts); g.fillStyle = gr; g.fill();
    if (ow > 0) { g.lineWidth = ow; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  fill(pts: P2[], col: string, ow = 0) { const g = this.g; this.path(pts); g.fillStyle = col; g.fill(); if (ow) { g.lineWidth = ow; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); } }
  line(pts: P2[], w: number, col = INK, cap: CanvasLineCap = "round") { const g = this.g; g.lineCap = cap; g.lineJoin = "round"; this.path(pts, false); g.lineWidth = w; g.strokeStyle = col; g.stroke(); }
  dot(x: number, y: number, r: number, col = INK) { const g = this.g; g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2); g.fillStyle = col; g.fill(); }
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts); g.clip(); fn(); g.restore(); }
  /** soft dark blob (ambient occlusion / contact under the chin, in creases) */
  soft(x: number, y: number, rx: number, ry: number, a: number, col = "#2a1d30") {
    const g = this.g; g.save(); g.translate(x, y); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); const c = hex(col);
    gr.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${a})`); gr.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore();
  }
}

export type DrawOpts = {
  light: number;     // canvas angle the key light comes FROM
  face: Face;
  blink: number;     // 0..1
  talk: number;      // 0..1 extra mouth opening
  look?: [number, number]; // extra eye offset
  views?: "free" | "two"; // "two" = snap yaw to front / side only (cut-out comparison)
  props?: { hand: 0 | 1; draw: (k: Ink, at: P2, dir: P2, s: number) => void }[];
};

/** yaw of a body direction relative to the camera: 0 = faces the camera, +pi/2 = faces screen-right */
const relYaw = (J: Proj, f: V3) => Math.atan2(dot(f, J.right), dot(f, J.normal));

export const drawCharacter = (g: CanvasRenderingContext2D, J: Proj, sk: Skeleton, B: Body, D: Design, S0: Spec, o: DrawOpts) => {
  // reference style: near-white faces (a faint trace of each character's skin tone keeps them distinguishable)
  const S: Spec = D.pale ? { ...S0, skin: cmix(S0.skin, "#ffffff", D.pale) } : S0;
  const su = J.su, HW = (2 * B.headW) / su;              // full head width in design units
  const k = new Ink(g, D.ol * HW, o.light);
  const items: { z: number; fn: () => void }[] = [];
  let thT = relYaw(J, sk.chestFwd), thH = relYaw(J, sk.headFwd);
  if (o.views === "two") { const snap = (t: number) => (Math.abs(Math.sin(t)) > 0.6 ? Math.sign(Math.sin(t)) * Math.PI / 2 : Math.cos(t) > 0 ? 0 : Math.PI); thT = snap(thT); thH = snap(thH); }
  const facingAway = Math.cos(thH) < -0.15; // the HEAD decides front/back (torso back details use thT below)

  // ---- legs (+ shoes) ----
  const legCol = S.bottom.kind === "shorts" ? S.skin : S.bottom.kind === "dress" || S.bottom.kind === "skirt" ? cmix(S.skin, "#f2e6da", 0.25) : S.bottom.color;
  const legHW = (D.legW * HW) / 2, legHW2 = legHW * D.taper * (S.bottom.kind === "dress" ? 0.85 : 1);
  const pelZ = project(J, sk.pelvis).z, pelX = project(J, sk.pelvis).x;
  /** far-side limbs read lighter (reference depth cue: +35-45 grey levels) */
  const farK = (z: number) => (z < pelZ - 0.03 ? D.farLight : 0);
  const stick = D.limb === "stick" || D.limb === "ink";
  /** stick limb: an ink stroke with a narrow colour core along a smooth arc (reference construction) */
  const stickLimb = (pts: P2[], w: number, col: string, far: number) => {
    const ink = far ? cmix(INK, "#a79bb0", far) : INK, c = far ? cmix(col, "#d8d0dc", far * 0.8) : col;
    k.line(pts, w, ink);
    const core = w - 2 * D.coreInk * HW;
    if (D.limb !== "ink" && core > 0.5) k.line(pts, core, c);
  };
  for (let i = 0; i < 2; i++) {
    const h = project(J, sk.hip[i]), kq = project(J, sk.kn[i]), a = project(J, sk.an[i]), t = project(J, sk.toe[i]), he = project(J, sk.heel[i]);
    const z = (h.z + kq.z + a.z) / 3 - 0.06, far = farK((h.z + a.z) / 2);
    if (stick) items.push({ z, fn: () => stickLimb(arc3([h.x, h.y], [kq.x, kq.y], [a.x, a.y]), legHW * 2, legCol, far) });
    else items.push({ z, fn: () => {
      const pts = bend([h.x, h.y], [kq.x, kq.y], [a.x, a.y]);
      const hw = pts.map((_, j) => lerp(legHW, legHW2, j / (pts.length - 1)));
      k.shape(tube(pts, hw), legCol, SH_CLOTH);
      // trouser crease / knee fold when bent
      const kb = Math.abs((kq.x - (h.x + a.x) / 2)) / (legHW * 4 + 1);
      if (kb > 0.25 && S.bottom.kind === "trousers") k.line([[kq.x - legHW * 0.6, kq.y - legHW * 0.2], [kq.x + legHW * 0.3, kq.y + legHW * 0.4]], k.ow * 0.45);
      if (S.bottom.kind === "trousers") { // hem
        k.line([[a.x - legHW2 * 1.05, a.y - legHW2 * 0.9], [a.x + legHW2 * 1.05, a.y - legHW2 * 0.9]], k.ow * 0.4, cmul(legCol, 0.6));
      }
    } });
    // shoe: capsule from heel to toe, front-on it becomes an oval
    items.push({ z: Math.max(t.z, he.z) - 0.05 + (i === 0 ? 0.001 : 0), fn: () => {
      const shoeH = HW * 0.075 * (D.shoeK / 0.36), Lf = B.foot / su;
      let dx = t.x - he.x, dy = t.y - he.y, L = Math.hypot(dx, dy);
      if (L < 0.62 * Lf) { // foot pointing at / away from the lens: splay it outward so it still reads as a shoe (L shape)
        const out = Math.sign(project(J, sk.hip[i]).x - pelX) || (i === 0 ? -1 : 1), k2 = 1 - L / (0.62 * Lf);
        dx = lerp(dx, out * 0.62 * Lf, k2); dy = lerp(dy, 0, k2); L = Math.hypot(dx, dy);
      }
      const ang = Math.atan2(dy, dx), cx = he.x + dx / 2, cy = he.y + dy / 2 - shoeH * 0.35;
      const heelP: P2 = [cx - Math.cos(ang) * L / 2, cy - Math.sin(ang) * L / 2], toeP: P2 = [cx + Math.cos(ang) * L / 2, cy + Math.sin(ang) * L / 2 - shoeH * 0.1];
      const shoe = stick ? tube([heelP, toeP], [shoeH * 0.8, shoeH * 1.05], 8) : ellPts(cx, cy, Math.max(L, HW * 0.16) / 2 + shoeH * 0.35, shoeH, ang, 36);
      const fw = L, far2 = farK((t.z + he.z) / 2);
      const base = D.shoeInk ? cmix(S.shoes.color, INK, D.shoeInk) : S.shoes.color;
      const col = far2 ? cmix(base, "#d8d0dc", far2 * 0.6) : base;
      k.shape(shoe, col, [0.72, 0.7, 0.76]);
      const sole = D.shoeInk ? cmul(col, 0.7) : S.shoes.sole ?? cmul(col, 0.55);
      k.clip(shoe, () => k.fill(ellPts(cx, cy + shoeH * 0.95, fw / 2 + shoeH * 0.6, shoeH * 0.45, ang, 24), sole));
      k.fill(shoe, "rgba(0,0,0,0)", k.ow * 0.85);
      if (!D.shoeInk && S.shoes.kind === "sneaker" && L > HW * 0.12) for (let q = 0; q < 2; q++) k.dot(lerp(he.x, t.x, 0.45 + q * 0.12), cy - shoeH * 0.45, k.ow * 0.35, cmul(col, 0.55));
    } });
  }

  // ---- hips: a capsule in the trouser colour joining both thighs under the torso ----
  if (!stick && (S.bottom.kind === "trousers" || S.bottom.kind === "shorts")) {
    const hl = project(J, sk.hip[0]), hr = project(J, sk.hip[1]);
    items.push({ z: Math.min(hl.z, hr.z) - 0.04, fn: () => k.shape(tube([[hl.x, hl.y + legHW * 0.2], [hr.x, hr.y + legHW * 0.2]], [legHW * 1.25, legHW * 1.25]), S.bottom.color, SH_CLOTH) });
  }
  // ---- torso ----
  const pel = project(J, sk.pelvis), ch = project(J, sk.chest), nk = project(J, sk.neck);
  const ax = [ch.x - pel.x, ch.y - pel.y] as P2, axL = Math.hypot(ax[0], ax[1]) || 1, ux: P2 = [ax[0] / axL, ax[1] / axL], nx: P2 = [-ux[1], ux[0]];
  const tw = (B.torsoW * Math.abs(Math.cos(thT)) + B.torsoD * Math.abs(Math.sin(thT))) / su;
  const bottomY = -0.1 * (B.torso / su), topY = axL + 0.06 * (B.torso / su);
  const T2W = (s: number, w: number): P2 => [pel.x + ux[0] * s + nx[0] * w, pel.y + ux[1] * s + nx[1] * w];
  const torsoPts: P2[] = [];
  {
    const N = 26, top = D.torsoTopK, bot = D.torsoBotK * (S.build === "stout" ? 1.12 : 1);
    // bean: rounded seat, widest at the belly (~30 % up), tapering to narrow shoulders
    const wAt = (s: number) => { const t = (s - bottomY) / (topY - bottomY); return tw * (t < 0.3 ? lerp(bot * 0.9, 1.04, smooth(t / 0.3)) : lerp(1.04, top, smooth((t - 0.3) / 0.7) ** 1.15)); };
    for (let i = 0; i <= N; i++) { const s = lerp(bottomY, topY, i / N); torsoPts.push(T2W(s, wAt(s))); }
    // rounded top (shoulders) and bottom (seat)
    const topC = T2W(topY, 0), rT = tw * top;
    for (let i = 1; i < 12; i++) { const a = (i / 12) * Math.PI; torsoPts.push([topC[0] + nx[0] * rT * Math.cos(a) + ux[0] * rT * 0.38 * Math.sin(a), topC[1] + nx[1] * rT * Math.cos(a) + ux[1] * rT * 0.38 * Math.sin(a)]); }
    for (let i = N; i >= 0; i--) { const s = lerp(bottomY, topY, i / N); torsoPts.push(T2W(s, -wAt(s))); }
    const botC = T2W(bottomY, 0), rB = tw * bot;
    for (let i = 1; i < 12; i++) { const a = Math.PI + (i / 12) * Math.PI; torsoPts.push([botC[0] + nx[0] * rB * Math.cos(a) - ux[0] * rB * 0.42 * Math.sin(a) * -1, botC[1] + nx[1] * rB * Math.cos(a) + ux[1] * rB * 0.42 * Math.sin(a)]); }
  }
  const torsoZ = (pel.z + ch.z) / 2;
  items.push({ z: torsoZ, fn: () => {
    const top = S.top, col = top.color;
    // dress / skirt below the top
    if (S.bottom.kind === "dress" || S.bottom.kind === "skirt") {
      const hem = (B.torso / su) * 0.62, flare = tw * 1.25;
      const dr: P2[] = [T2W(axL * 0.45, tw * 0.95), T2W(-hem, flare), T2W(-hem - flare * 0.12, 0), T2W(-hem, -flare), T2W(axL * 0.45, -tw * 0.95)];
      const sm = bend(dr[0], dr[1], dr[2], 6).concat(bend(dr[2], dr[3], dr[4], 6).slice(1));
      k.shape(sm, S.bottom.color, SH_CLOTH);
      for (const s of [-0.35, 0.3]) k.line([T2W(-hem * 0.2, s * tw), T2W(-hem * 0.95, s * flare * 1.1)], k.ow * 0.4, cmul(S.bottom.color, 0.7));
    }
    k.shape(torsoPts, col, SH_CLOTH, k.ow, 0.3);
    k.clip(torsoPts, () => {
      const cs = Math.sin(thT), off = cs * tw * 0.85; // centre-line offset as the body turns
      const front = Math.cos(thT) > -0.15;
      // trousers waist band visible under jackets / tops
      if (S.bottom.kind === "trousers" || S.bottom.kind === "shorts") {
        const wb: P2[] = [T2W(bottomY - 2, tw * 1.2), T2W(axL * 0.12, tw * 1.2), T2W(axL * 0.12, -tw * 1.2), T2W(bottomY - 2, -tw * 1.2)];
        void wb; if (top.kind === "suit" || top.kind === "shirt") k.line([T2W(bottomY + axL * 0.12, tw * 1.2), T2W(bottomY + axL * 0.12, -tw * 1.2)], k.ow * 0.5, cmul(top.color, 0.55));
      }
      if (S.extras?.apron && front) {
        const ap: P2[] = [T2W(axL * 0.62, off + tw * 0.55), T2W(axL * 0.62, off - tw * 0.55), T2W(bottomY - 10, off - tw * 0.75), T2W(bottomY - 10, off + tw * 0.75)];
        k.shape(ap, S.extras.apron, [0.85, 0.84, 0.88], k.ow * 0.6);
      }
      if (front) {
        if (top.kind === "jacket" || top.kind === "suit" || top.kind === "cardigan") {
          // opening line + lapels/collar
          k.line([T2W(axL * 0.95, off), T2W(bottomY + 2, off + cs * 2)], k.ow * 0.55, cmul(col, 0.55));
          const lap = top.kind === "suit" ? 0.42 : 0.3;
          for (const s of [-1, 1]) k.fill([T2W(axL * 1.04, off + s * tw * 0.12), T2W(axL * (1 - lap), off + s * tw * 0.02), T2W(axL * 0.98, off + s * tw * 0.5)], cmul(top.trim ?? col, 0.92), k.ow * 0.45);
          if (top.kind === "suit") {
            k.fill([T2W(axL * 0.98, off - tw * 0.1), T2W(axL * 0.6, off - tw * 0.04), T2W(axL * 0.6, off + tw * 0.04), T2W(axL * 0.98, off + tw * 0.1)], "#f3efe6", 0);
            if (top.tie) k.shape([T2W(axL * 0.95, off - tw * 0.05), T2W(axL * 0.48, off - tw * 0.09), T2W(axL * 0.42, off), T2W(axL * 0.48, off + tw * 0.09), T2W(axL * 0.95, off + tw * 0.05)], top.tie, SH_CLOTH, k.ow * 0.4);
          }
          const nb = top.kind === "cardigan" ? 4 : 3;
          for (let i = 0; i < nb; i++) { const q = T2W(lerp(axL * 0.55, bottomY + axL * 0.15, i / Math.max(1, nb - 1)), off + tw * 0.07); k.dot(q[0], q[1], HW * 0.022, INK); k.dot(q[0], q[1], HW * 0.016, top.buttons ?? cmul(col, 0.7)); }
          if (top.pocket) for (const s of [-1, 1]) { const a = T2W(axL * 0.2, off + s * tw * 0.42), b = T2W(axL * 0.2, off + s * tw * 0.78); k.line([a, b], k.ow * 0.45, cmul(col, 0.55)); }
        } else if (top.kind === "hoodie") {
          k.line([T2W(axL * 0.9, off - tw * 0.08), T2W(axL * 0.55, off - tw * 0.1)], k.ow * 0.35, "#f4efe4");
          k.line([T2W(axL * 0.9, off + tw * 0.08), T2W(axL * 0.5, off + tw * 0.1)], k.ow * 0.35, "#f4efe4");
          const pk: P2[] = [T2W(axL * 0.35, off - tw * 0.5), T2W(axL * 0.35, off + tw * 0.5), T2W(axL * 0.05, off + tw * 0.62), T2W(axL * 0.05, off - tw * 0.62)];
          k.fill(pk, cmul(col, 0.9), k.ow * 0.45);
        } else if (top.kind === "shirt") {
          for (const s of [-1, 1]) k.fill([T2W(axL * 1.04, off + s * tw * 0.02), T2W(axL * 0.84, off + s * tw * 0.08), T2W(axL * 0.97, off + s * tw * 0.42)], cmul(col, 1.08), k.ow * 0.45);
          for (let i = 0; i < 3; i++) { const q = T2W(lerp(axL * 0.75, axL * 0.3, i / 2), off); k.dot(q[0], q[1], HW * 0.012, cmul(col, 0.6)); }
          if (!top.trim) k.line([T2W(axL * 0.85, off), T2W(bottomY, off)], k.ow * 0.3, cmul(col, 0.7));
        } else if (top.kind === "tshirt") {
          k.line(ellPts(T2W(axL, off)[0], T2W(axL, off)[1], tw * 0.32, tw * 0.14, Math.atan2(ux[1], ux[0]) + Math.PI / 2, 16, 0, Math.PI), k.ow * 0.5, cmul(col, 0.62));
        }
        // costume accents: shirt under the opening, suspenders, belt + buckle, neckerchief
        if (top.under && (top.kind === "jacket" || top.kind === "suit" || top.kind === "cardigan"))
          k.fill([T2W(axL * 1.05, off - tw * 0.24), T2W(axL * 0.62, off), T2W(axL * 1.05, off + tw * 0.24)], top.under, k.ow * 0.35);
        if (top.suspenders) for (const sd of [-1, 1]) k.fill([T2W(axL * 1.05, off + sd * tw * 0.42), T2W(axL * 1.05, off + sd * tw * 0.27), T2W(bottomY, off + sd * tw * 0.3), T2W(bottomY, off + sd * tw * 0.45)], top.suspenders, k.ow * 0.3);
        if (top.belt) {
          const y0 = bottomY + axL * 0.1, y1 = y0 + axL * 0.09;
          k.fill([T2W(y0, tw * 1.3), T2W(y1, tw * 1.3), T2W(y1, -tw * 1.3), T2W(y0, -tw * 1.3)], top.belt, k.ow * 0.3);
          const b0 = T2W(y0 - axL * 0.01, off - tw * 0.12), b1 = T2W(y1 + axL * 0.01, off + tw * 0.12);
          k.fill([[b0[0], b0[1]], [b1[0], b0[1]], [b1[0], b1[1]], [b0[0], b1[1]]], "#d9b34a", k.ow * 0.35);
        }
        if (top.scarf) k.shape([T2W(axL * 1.06, off - tw * 0.62), T2W(axL * 1.06, off + tw * 0.62), T2W(axL * 0.55, off + tw * 0.08)], top.scarf, SH_CLOTH, k.ow * 0.4);
        // fabric folds: two soft creases near the waist on the shade side
        const sd = Math.cos(o.light) > 0 ? -1 : 1;
        k.line([T2W(axL * 0.3, sd * tw * 0.55), T2W(axL * 0.12, sd * tw * 0.72)], k.ow * 0.35, cmul(col, 0.68));
      } else {
        // back: centre seam + collar band
        k.line([T2W(axL * 0.95, -off), T2W(bottomY + 4, -off)], k.ow * 0.35, cmul(col, 0.62));
      }
      // collar / neckline band under the head
      k.soft(nk.x, nk.y + (B.headR / su) * 0.05, tw * 0.75, (B.headR / su) * 0.32, 0.38);
      // belt line / hem
      if (top.kind === "jacket" || top.kind === "hoodie") k.line([T2W(bottomY + axL * 0.1, tw * 1.2), T2W(bottomY + axL * 0.1, -tw * 1.2)], k.ow * 0.4, cmul(top.trim ?? col, 0.85));
    });
    k.fill(torsoPts, "rgba(0,0,0,0)", k.ow);
  } });

  // ---- arms + hands ----
  const sleeves = S.top.sleeves ?? "full";
  const armHW = (D.armW * HW) / 2, armHW2 = armHW * D.taper;
  for (let i = 0; i < 2; i++) {
    const s = project(J, sk.sh[i]), e = project(J, sk.el[i]), w = project(J, sk.wr[i]);
    const hd = sk.handDir[i], hq = project(J, add(sk.wr[i], mul(hd, B.hand))), hdir: P2 = [hq.x - w.x, hq.y - w.y];
    const zU = (s.z + e.z) / 2 + 0.03, zL = (e.z + w.z) / 2 + 0.035, farA = farK((s.z + w.z) / 2);
    if (D.limb === "ink") { // reference construction: the arm line emerges from behind the body edge; only parts that
      // really come forward (gestures across the chest, pointing at the lens) are redrawn over the torso
      const pts = arc3([s.x, s.y], [e.x, e.y], [w.x, w.y]);
      items.push({ z: torsoZ - 0.002, fn: () => stickLimb(pts, armHW * 2, S.top.color, farA) });
      const fwdU = zU - 0.03 > torsoZ + 0.05, fwdL = zL - 0.035 > torsoZ + 0.04;
      if (fwdL || fwdU) items.push({ z: Math.max(zU, zL), fn: () => stickLimb(fwdU ? pts : pts.slice(Math.floor(pts.length / 2)), armHW * 2, S.top.color, farA) });
      items.push({ z: Math.max(zL, hq.z) + 0.02, fn: () => drawHand(k, D, S, [w.x, w.y], [hq.x - w.x, hq.y - w.y], sk.handPose[i], (B.hand / su), i === 0 ? 1 : -1, sk.handRoll[i], o, i as 0 | 1, farA) });
      continue;
    }
    if (stick) { // whole arm as one smooth ink stroke with a sleeve-coloured core (skin core below short sleeves)
      const skinFore = sleeves === "short" || sleeves === "none";
      items.push({ z: Math.max(zU, zL), fn: () => {
        const pts = arc3([s.x, s.y], [e.x, e.y], [w.x, w.y]);
        stickLimb(pts, armHW * 2, skinFore ? S.skin : S.top.color, farA);
        if (skinFore) stickLimb(pts.slice(0, 6), armHW * 2.5, S.top.color, farA); // short sleeve
      } });
      items.push({ z: Math.max(zL, hq.z) + 0.02, fn: () => drawHand(k, D, S, [w.x, w.y], [hq.x - w.x, hq.y - w.y], sk.handPose[i], (B.hand / su), i === 0 ? 1 : -1, sk.handRoll[i], o, i as 0 | 1, farA) });
      continue;
    }
    const upper = () => {
      const pts = bend([s.x, s.y], [lerp(s.x, e.x, 0.5), lerp(s.y, e.y, 0.5)], [e.x, e.y], 4);
      k.shape(tube(pts, pts.map(() => armHW * 1.02)), sleeves === "none" ? S.skin : S.top.color, sleeves === "none" ? SH_SKIN : SH_CLOTH);
    };
    const lower = () => {
      const skinFore = sleeves === "short" || sleeves === "none";
      const pts = bend([e.x, e.y], [lerp(e.x, w.x, 0.5), lerp(e.y, w.y, 0.5)], [w.x, w.y], 4);
      const hw = pts.map((_, j) => lerp(armHW * (skinFore ? 0.86 : 1), armHW2, j / (pts.length - 1)));
      k.shape(tube(pts, hw), skinFore ? S.skin : S.top.color, skinFore ? SH_SKIN : SH_CLOTH);
      if (skinFore) k.fill(ellPts(e.x, e.y, armHW * 1.12, armHW * 0.9, Math.atan2(w.y - e.y, w.x - e.x)), S.top.color, k.ow * 0.8); // short sleeve end
      if (!skinFore) { // cuff
        const c = [lerp(e.x, w.x, 0.86), lerp(e.y, w.y, 0.86)] as P2, a = Math.atan2(w.y - e.y, w.x - e.x);
        k.line([[c[0] - Math.sin(a) * armHW2 * 1.05, c[1] + Math.cos(a) * armHW2 * 1.05], [c[0] + Math.sin(a) * armHW2 * 1.05, c[1] - Math.cos(a) * armHW2 * 1.05]], k.ow * 0.45, cmul(S.top.trim ?? S.top.color, 0.7));
      }
      // elbow fold when bent
      const bendAmt = Math.abs((e.x - s.x) * (w.y - e.y) - (e.y - s.y) * (w.x - e.x)) / ((Math.hypot(e.x - s.x, e.y - s.y) * Math.hypot(w.x - e.x, w.y - e.y)) || 1);
      if (bendAmt > 0.5 && !skinFore) k.line([[e.x - armHW * 0.5, e.y], [e.x + armHW * 0.2, e.y + armHW * 0.3]], k.ow * 0.35, cmul(S.top.color, 0.6));
    };
    const hand = () => drawHand(k, D, S, [w.x, w.y], hdir, sk.handPose[i], (B.hand / su), i === 0 ? 1 : -1, sk.handRoll[i], o, i as 0 | 1);
    items.push({ z: zU, fn: upper });
    items.push({ z: zL, fn: lower });
    items.push({ z: Math.max(zL, hq.z) + 0.02, fn: hand });
  }

  // ---- head ----
  const hc = project(J, sk.headC), R = B.headR / su, RW = B.headW / su;
  const upv = project(J, add(sk.headC, sk.headUp)), roll = Math.atan2(upv.x - hc.x, -(upv.y - hc.y));
  const pitch = Math.asin(Math.max(-1, Math.min(1, dot(sk.headFwd, [0, 1, 0]))));
  const sq = sk.squash ?? 0;
  items.push({ z: hc.z + 0.01, fn: () => drawHead(k, D, S, hc.x, hc.y + R * sq * 0.9, RW * (1 - sq * 0.9), R * (1 + sq), thH, roll, -pitch, o, facingAway) });

  items.sort((a, b) => a.z - b.z);
  for (const it of items) it.fn();
};

// ---------------- hands ----------------
const drawHand = (k: Ink, D: Design, S: Spec, at: P2, dir: P2, pose: HandPose, L: number, side: number, roll: number, o: DrawOpts, idx: 0 | 1, far = 0) => {
  const g = k.g, a = Math.atan2(dir[1], dir[0]), Lp = Math.max(L * 0.55, Math.hypot(dir[0], dir[1]));
  const s = L, mirror = side * (Math.cos(roll) >= 0 ? 1 : -1);
  g.save(); g.translate(at[0], at[1]); g.rotate(a); g.scale(Lp / L, mirror);
  // local frame: x along the hand (0 = wrist), y = thumb side negative
  const skin = far ? cmix(S.skin, "#e8e0ea", far * 0.6) : S.skin, ow = k.ow * (D.limb === "stick" ? 0.55 : 0.85);
  const palm = ellPts(s * 0.42, 0, s * 0.42, s * 0.3);
  const finger = (x0: number, y0: number, ang: number, l: number, w: number) => { const pts: P2[] = [[x0, y0], [x0 + Math.cos(ang) * l, y0 + Math.sin(ang) * l]]; return tube(pts, [w, w * 0.9], 6); };
  const parts: P2[][] = [];
  if (D.handStyle === "ink") {
    const r = s * 0.46, cx = s * 0.36, ink = far ? cmix(INK, "#a79bb0", far) : INK;
    const blob = pose === "point" ? ellPts(cx, 0, r * 0.95, r * 0.85) : pose === "open" || pose === "wave" ? ellPts(cx * 1.15, 0, r * 1.15, r * 0.95) : ellPts(cx, 0, r, r * 0.88);
    k.fill(blob, ink, 0);
    if (pose === "point") k.line([[cx + r * 0.6, -r * 0.2], [cx + r * 2.1, -r * 0.3]], r * 0.62, ink);
    if (pose === "open" || pose === "wave") k.line([[cx * 0.9, -r * 0.5], [cx * 0.6, -r * 1.35]], r * 0.55, ink);
    g.restore();
    for (const pr of o.props ?? []) if (pr.hand === idx) pr.draw(k, at, dir, s);
    return;
  } else if (D.handStyle === "mitten") {
    if (pose === "fist" || pose === "grip") parts.push(ellPts(s * 0.38, 0, s * 0.38, s * 0.32));
    else if (pose === "point") { parts.push(ellPts(s * 0.34, s * 0.04, s * 0.34, s * 0.28)); parts.push(finger(s * 0.55, -s * 0.12, -0.05, s * 0.55, s * 0.09)); }
    else if (pose === "open" || pose === "wave") parts.push(ellPts(s * 0.5, 0, s * 0.5, s * 0.33));
    else parts.push(ellPts(s * 0.45, 0, s * 0.45, s * 0.28));
    parts.push(finger(s * 0.28, -s * 0.2, -1.0 + (pose === "open" || pose === "wave" ? -0.3 : 0), s * 0.26, s * 0.085)); // thumb
  } else {
    parts.push(palm);
    const fw = s * 0.085;
    if (pose === "fist" || pose === "grip") { for (let i = 0; i < 4; i++) parts.push(ellPts(s * 0.78, -s * 0.2 + i * s * 0.13, s * 0.11, s * 0.075)); }
    else if (pose === "point") { parts.push(finger(s * 0.7, -s * 0.16, -0.05, s * 0.62, fw)); for (let i = 1; i < 4; i++) parts.push(ellPts(s * 0.76, -s * 0.17 + i * s * 0.13, s * 0.1, s * 0.07)); }
    else if (pose === "thumb") { for (let i = 0; i < 4; i++) parts.push(ellPts(s * 0.76, -s * 0.18 + i * s * 0.12, s * 0.1, s * 0.07)); }
    else if (pose === "relaxed") { parts.push(ellPts(s * 0.62, s * 0.02, s * 0.34, s * 0.27)); for (let i = 0; i < 3; i++) parts.push(ellPts(s * 0.86, -s * 0.12 + i * s * 0.12, s * 0.12, s * 0.075)); }
    else { const spread = pose === "open" || pose === "wave" ? 0.32 : 0.12; for (let i = 0; i < 4; i++) { const ang = (i - 1.5) * spread * 0.5; parts.push(finger(s * 0.72, -s * 0.19 + i * s * 0.125, ang, s * (i === 0 || i === 3 ? 0.4 : 0.48), fw)); } }
    parts.push(finger(s * 0.3, -s * 0.22, pose === "thumb" ? -1.55 : -1.1 + (pose === "open" || pose === "wave" ? -0.35 : 0), s * 0.34, fw * 1.05)); // thumb
  }
  // outline pass then fill pass, so fingers merge into one inked silhouette
  for (const pp of parts) k.fill(pp, INK, 0);
  g.lineWidth = ow * 2; g.strokeStyle = INK; g.lineJoin = "round";
  for (const pp of parts) { k.path(pp); g.stroke(); }
  for (const pp of parts) k.fill(pp, skin, 0);
  // a little form shading on the palm away from the light
  k.soft(s * 0.45, s * 0.22 * mirror, s * 0.4, s * 0.22, 0.12);
  g.restore();
  for (const pr of o.props ?? []) if (pr.hand === idx) pr.draw(k, at, dir, s);
};

// ---------------- head, hair, face ----------------
const drawHead = (k: Ink, D: Design, S: Spec, cx: number, cy: number, RW: number, R: number, th: number, roll: number, pitch: number, o: DrawOpts, away: boolean) => {
  const g = k.g;
  g.save(); g.translate(cx, cy); g.rotate(roll);
  const ow = k.ow;
  // head contour: slightly squared circle, chin a touch narrower
  const head: P2[] = [];
  for (let i = 0; i < 64; i++) {
    const t = (i / 64) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = D.headRound ? 1 : 2 / (s < 0 ? 2.15 : 2.45);
    const X = Math.sign(c) * Math.abs(c) ** e * (1 - 0.06 * Math.max(0, s)), Y = Math.sign(s) * Math.abs(s) ** e;
    head.push([RW * X, R * Y]);
  }
  const hs = S.hair.style, hairCol = S.hair.color;
  if (D.hairV === 2) { // hair v2 (hair.ts): sphere-defined hairlines, volume, flow strands, sheen
    const Hd = HAIR[S.hair.v2 ?? HAIR_OF[hs]], vy = pitch * R * 0.45, SHH2: C3 = D.pale ? [0.88, 0.88, 0.94] : SH_SKIN;
    drawHair(k, Hd, hairCol, RW, R, th, vy, S.seed, "back", null);
    k.ball(head, S.skin, SHH2, RW);
    if (!away) k.clip(head.map(([x, y]) => [x * 1.01, y * 1.01] as P2), () => { drawFace(k, D, S, RW, R, th, pitch, o); fringeShadow(k, Hd, RW, R, th, vy); });
    drawHair(k, Hd, hairCol, RW, R, th, vy, S.seed, "front", S.hat ? 1 : null);
    if (S.hat) drawHat(k, S.hat, RW, R, th, away);
    g.restore();
    return;
  }
  // longitude of a screen x on the head (front hemisphere), then the hairline height there
  const lonAt = (x: number) => Math.asin(Math.max(-1, Math.min(1, x / RW))) - th;
  const fringe = hs === "bowl" ? -0.3 : hs === "buzz" ? -0.5 : hs === "grey" ? -0.62 : hs === "spiky" ? -0.4 : hs === "curly" ? -0.38 : -0.42;
  const backLat = hs === "buzz" || hs === "grey" ? 0.25 : hs === "bowl" ? 0.4 : 0.55;
  const hairY = (x: number) => {
    const lon = Math.abs(lonAt(x)), side = smooth((lon - 0.7) / 1.3);
    let lat = lerp(fringe, backLat, side);
    if (hs === "bowl") lat = lerp(-0.3, 0.42, smooth((lon - 1.0) / 0.55));
    if (hs === "parted") lat += 0.08 * Math.sin(lonAt(x) * 3 + 1);
    return Math.sin(lat * 1.2) * R;
  };
  // behind the head: long hair, bun, ponytail
  if (hs === "long") k.shape([[-RW * 1.05, -R * 0.2], [-RW * 1.12, R * 1.25], [RW * 1.12, R * 1.25], [RW * 1.05, -R * 0.2], [0, -R * 1.1]], hairCol, SH_HAIR);
  if (hs === "bun" && Math.cos(th) < 0.95) { const bx = -Math.sin(th) * RW * 0.9; k.ball(ellPts(bx, -R * 0.85, RW * 0.34, R * 0.3), hairCol, SH_HAIR, RW * 0.34); }
  if (hs === "pony") { const bx = -Math.sin(th) * RW * 1.0; k.shape([[bx - RW * 0.12, -R * 0.4], [bx - RW * 0.28, R * 0.9], [bx + RW * 0.05, R * 1.0], [bx + RW * 0.18, -R * 0.35]], hairCol, SH_HAIR); }
  // skin
  const SHH: C3 = D.pale ? [0.88, 0.88, 0.94] : SH_SKIN;
  if (!away || hs === "buzz" || hs === "grey") k.ball(head, S.skin, SHH, RW);
  // ears (show toward the side views)
  for (const sd of [-1, 1]) {
    const lon = sd * Math.PI / 2 + th, vis = Math.cos(lon);
    void vis;
    const ex = Math.sin(sd * Math.PI / 2 - th) * RW * 0.98;
    if (!D.noEars && Math.cos(sd * Math.PI / 2 - th) > -0.05 && Math.abs(Math.sin(th)) > 0.18 && !(hs === "long")) {
      const er = ellPts(ex, R * 0.12, RW * 0.13 * Math.max(0.35, Math.cos(sd * Math.PI / 2 - th)), R * 0.17);
      k.ball(er, S.skin, SH_SKIN, RW * 0.15, ow * 0.8);
    }
  }
  if (away && hs !== "buzz" && hs !== "grey") k.ball(head, S.skin, SHH, RW);
  // hair cap: head contour pushed out by the hair volume, cut below the hairline
  const vol = hs === "buzz" || hs === "grey" ? 1.02 : hs === "curly" ? 1.13 : hs === "spiky" ? 1.08 : 1.09;
  const cap: P2[] = [];
  const N = 90;
  for (let i = 0; i <= N; i++) {
    const t = Math.PI / 2 + (i / N) * Math.PI * 2; // start at the chin, go round (the kept run above the hairline is contiguous)
    const c = Math.cos(t), s = Math.sin(t), e = D.headRound ? 1 : 2 / (s < 0 ? 2.15 : 2.45);
    let X = Math.sign(c) * Math.abs(c) ** e * RW * vol, Y = Math.sign(s) * Math.abs(s) ** e * R * vol;
    if (hs === "spiky" && s < -0.2) { const sp = Math.abs(Math.sin((i / N) * Math.PI * 9 + th * 2)); X *= 1 + 0.07 * sp; Y *= 1 + 0.09 * sp; }
    if (hs === "curly") { const b = Math.abs(Math.sin((i / N) * Math.PI * 14)); X *= 1 + 0.035 * b; Y *= 1 + 0.035 * b; }
    if (Y < hairY(X) || (away && Y < R * 0.62)) cap.push([X, Y]);
  }
  if (cap.length > 3 && !(hs === "grey" && !away && false)) {
    // close along the hairline (fringe edge), drawn as a slightly wavy line
    const last = cap[cap.length - 1], first = cap[0], edge: P2[] = [];
    for (let i = 1; i < 24; i++) {
      const x = lerp(last[0], first[0], i / 24);
      let y = away ? R * 0.62 : hairY(x) * 0.999;
      if (hs === "bowl") y += R * 0.035 * Math.abs(Math.sin(i * 0.8));
      if (hs === "spiky" || hs === "parted") y -= R * 0.05 * Math.max(0, Math.sin(i * 0.55 + th));
      edge.push([x, Math.min(y, Math.sqrt(Math.max(0, 1 - (x / (RW * vol)) ** 2)) * R * vol)]);
    }
    const hairPts = [...cap, ...edge];
    if (hs === "grey") { // grey: only the sides / back ring (bald crown)
      k.clip(head, () => k.shape(hairPts, hairCol, SH_HAIR, 0));
      k.clip(hairPts, () => k.fill(ellPts(0, -R * 0.55, RW * 0.6, R * 0.42), S.skin));
      k.fill(head, "rgba(0,0,0,0)", ow);
    } else {
      k.shape(hairPts, hairCol, SH_HAIR, ow, 0.2);
      // strands: a few short ink strokes following the hair flow, plus a soft sheen band
      k.clip(hairPts, () => {
        const sx = -Math.sin(th) * RW * 0.25;
        for (let i = -2; i <= 2; i++) k.line([[sx + i * RW * 0.22, -R * 0.95], [sx + i * RW * 0.26 + RW * 0.05, -R * 0.55]], ow * 0.35, cmul(hairCol, hairCol === "#221a1f" ? 2.2 : 0.7));
        k.soft(-Math.cos(k.light) * -RW * 0.3, -R * 0.62, RW * 0.5, R * 0.16, 0.16, "#ffffff");
      });
    }
  } else k.fill(head, "rgba(0,0,0,0)", ow);
  if (S.hat) drawHat(k, S.hat, RW, R, th, away);
  if (!away) k.clip(head.map(([x, y]) => [x * 1.01, y * 1.01] as P2), () => drawFace(k, D, S, RW, R, th, pitch, o));
  g.restore();
};

/** headwear, turning with the head (th = head yaw relative to the camera) */
const drawHat = (k: Ink, H: NonNullable<Spec["hat"]>, RW: number, R: number, th: number, away: boolean) => {
  const cc = H.color, ow = k.ow, sx = Math.sin(th);
  const dome = (top: number, bot: number, wk = 1.06): P2[] => {
    const pts: P2[] = [];
    for (let i = 0; i <= 40; i++) { const t = Math.PI + (i / 40) * Math.PI; pts.push([Math.cos(t) * RW * wk, bot + Math.sin(t) * (bot - top)]); }
    return pts;
  };
  if (H.kind === "cap") {
    const crown = dome(-R * 1.08, -R * 0.28); k.shape(crown, cc, SH_CLOTH);
    if (!away) { const vw = RW * (0.55 + 0.45 * Math.abs(sx)); k.shape(ellPts(sx * RW * 0.75 + Math.sign(sx || 1) * RW * 0.15 * Math.abs(sx), -R * 0.3, vw, R * 0.12), cmul(cc, 0.85), SH_CLOTH); }
    k.dot(-sx * RW * 0.05, -R * 1.06, ow * 0.6, cmul(cc, 0.7));
  } else if (H.kind === "beanie") {
    const crown = dome(-R * 1.16, -R * 0.36, 1.07); k.shape(crown, cc, SH_CLOTH);
    k.shape([[-RW * 1.09, -R * 0.52], [RW * 1.09, -R * 0.52], [RW * 1.09, -R * 0.3], [-RW * 1.09, -R * 0.3]], cmul(cc, 0.85), SH_CLOTH); // rib cuff
    k.clip(crown, () => { for (let i = -3; i <= 3; i++) k.line([[i * RW * 0.22 - sx * RW * 0.2, -R * 1.1], [i * RW * 0.26 - sx * RW * 0.2, -R * 0.55]], ow * 0.3, cmul(cc, 0.72)); });
    k.ball(ellPts(-sx * RW * 0.1, -R * 1.2, RW * 0.17, RW * 0.16), H.band ?? cmul(cc, 1.15), SH_CLOTH, RW * 0.17, ow * 0.8);
  } else if (H.kind === "flatcap") {
    const crown = dome(-R * 1.02, -R * 0.42, 1.08); k.shape(crown, cc, SH_CLOTH);
    if (!away) k.shape(ellPts(sx * RW * 0.55, -R * 0.42, RW * (0.7 + 0.3 * Math.abs(sx)), R * 0.1, 0, 30), cmul(cc, 0.82), SH_CLOTH);
    k.line([[-RW * 0.9, -R * 0.75], [RW * 0.9, -R * 0.8]], ow * 0.35, cmul(cc, 0.65));
  } else if (H.kind === "fedora") {
    k.shape(ellPts(0, -R * 0.62, RW * 1.42, R * 0.13), cmul(cc, 0.9), SH_CLOTH); // brim
    const crown: P2[] = [[-RW * 0.78, -R * 0.62], [-RW * 0.72, -R * 1.32], [-RW * 0.15, -R * 1.42], [0, -R * 1.34], [RW * 0.15, -R * 1.42], [RW * 0.72, -R * 1.32], [RW * 0.78, -R * 0.62]];
    k.shape(crown, cc, SH_CLOTH);
    k.shape([[-RW * 0.77, -R * 0.66], [RW * 0.77, -R * 0.66], [RW * 0.76, -R * 0.84], [-RW * 0.76, -R * 0.84]], H.band ?? "#2a2230", SH_CLOTH, ow * 0.5);
  } else if (H.kind === "headband") {
    k.clip(ellPts(0, 0, RW * 1.12, R * 1.12), () => k.shape([[-RW * 1.2, -R * 0.7], [RW * 1.2, -R * 0.78], [RW * 1.2, -R * 0.56], [-RW * 1.2, -R * 0.48]], cc, SH_CLOTH, ow * 0.6));
  } else if (H.kind === "bow") {
    const bx = -sx * RW * 0.2 + RW * 0.55, by = -R * 0.92;
    for (const sd of [-1, 1]) k.shape([[bx, by], [bx + sd * RW * 0.32, by - R * 0.17], [bx + sd * RW * 0.34, by + R * 0.15]], cc, SH_CLOTH, ow * 0.7);
    k.ball(ellPts(bx, by, RW * 0.08, RW * 0.08), cmul(cc, 0.85), SH_CLOTH, RW * 0.08, ow * 0.6);
  }
};

const drawFace = (k: Ink, D: Design, S: Spec, RW: number, R: number, th: number, pitch: number, o: DrawOpts) => {
  const F = o.face, ow = k.ow, U = RW;            // U = head half width
  const vy = pitch * R * 0.45;                    // features slide up/down with the head pitch
  const feat = (lon: number, lat: number): { x: number; y: number; vis: number; sq: number } => {
    const L = lon + th, c = Math.cos(L);
    return { x: Math.sin(L) * U * 0.98, y: lat * R + vy, vis: c, sq: Math.max(0.15, c) };
  };
  const lid = Math.max(o.blink, 0);
  // ---- eyes ----
  const eyeLon = 0.36, eyeLat = 0.12, er = U * 0.16 * D.eyeK;
  const look: [number, number] = [F.lookX + (o.look?.[0] ?? 0), F.lookY + (o.look?.[1] ?? 0)];
  const eyes: { x: number; y: number; sq: number; side: number }[] = [];
  for (const sd of [-1, 1]) {
    const e = feat(sd * eyeLon, eyeLat);
    if (e.vis < 0.12) continue;
    eyes.push({ x: e.x, y: e.y, sq: e.sq, side: sd });
    const open = Math.max(0, F.open * (1 - lid));
    if (D.faceStyle === "sclera" && F.open * (1 - lid) > 1.08) {
      const rx = er * 1.3 * e.sq, ry = er * 1.4 * Math.max(0.05, open) / 1.3;        // shock / surprise eyes ~0.23 HW
      if (open < 0.14 || (F.smile > 0.55 && open < 0.55)) {
        // closed / happy-arc eye
        const up = F.smile > 0.3 ? -1 : 1;
        k.line(ellPts(e.x, e.y + up * -er * 0.25, rx, er * 0.45, 0, 14, up < 0 ? Math.PI : 0.15, up < 0 ? Math.PI * 2 : Math.PI - 0.15), ow * 0.85);
      } else {
        const ey = ellPts(e.x, e.y, rx, ry);
        k.fill(ey, "#fbf8f2", ow * 0.75);
        k.clip(ey, () => {
          const px = e.x + look[0] * rx * 0.55 + Math.sin(th) * rx * 0.25, py = e.y + look[1] * ry * 0.45;
          k.dot(px, py, er * 0.42 * F.pupil * e.sq, INK);
          k.dot(px - er * 0.12, py - er * 0.14, er * 0.11, "#ffffff");
          // upper lid shade + lower lid lift for smiles
          if (F.smile > 0) k.fill(ellPts(e.x, e.y + ry * (1.9 - F.smile * 1.0), rx * 1.3, ry), S.skin, 0);
          k.soft(e.x, e.y - ry * 0.9, rx, ry * 0.45, 0.25);
        });
        k.line(ellPts(e.x, e.y, rx, ry, 0, 16, Math.PI * 1.05, Math.PI * 1.95), ow * 0.95); // heavier upper lid
      }
    } else {
      // dot style (V2 lineage): black oval eye with a lid line; happy arcs; closed dashes
      const rx = er * 0.62 * e.sq, ry = er * 0.88 * Math.max(0.05, open);           // dot eyes 0.10 x 0.14 HW
      if (open < 0.14 || (F.smile > 0.55 && open < 0.55)) k.line(ellPts(e.x, e.y + er * 0.1, er * 0.5 * e.sq, er * 0.32, 0, 12, Math.PI * 1.1, Math.PI * 1.9), ow * 0.9);
      else {
        k.fill(ellPts(e.x + look[0] * er * 0.2, e.y + look[1] * er * 0.15, rx, ry), INK);
        k.dot(e.x + look[0] * er * 0.2 - rx * 0.35, e.y - ry * 0.4, rx * 0.28, "#ffffff");
        if (open < 0.85) k.line([[e.x - er * 0.55 * e.sq, e.y - ry * 0.9], [e.x + er * 0.55 * e.sq, e.y - ry * 0.9]], ow * 0.8);
      }
    }
    // brows
    const bi = F.browIn, bo = F.browOut, by = e.y - er * (F.open > 1.08 ? 1.55 : 1.2);
    const inner: P2 = [e.x - sd * er * 0.75 * e.sq, by - bi * er * 0.5], outer: P2 = [e.x + sd * er * 0.85 * e.sq, by - bo * er * 0.5];
    const mid: P2 = [(inner[0] + outer[0]) / 2, (inner[1] + outer[1]) / 2 - F.browCurl * er * 0.45];
    const bk = D.browK ?? 1, bp = bend(inner, mid, outer, 4), wv = bp.map((_, i) => lerp(er * 0.2 * bk, er * 0.13 * bk, i / (bp.length - 1)));
    k.fill(tube(bp, wv, 5), cmul(S.hair.color === "#8a8a90" ? "#6a6a70" : S.hair.color, 0.9), 0);
  }
  // ---- nose ----
  const n = feat(0, 0.32);
  if (!D.noNose && n.vis > 0.05) {
    const side = Math.sin(th);
    const nx0 = n.x + side * U * 0.05, sd = Math.cos(k.light) > 0 ? -1 : 1;
    k.line(ellPts(nx0, n.y, U * 0.055, R * 0.045, 0, 10, sd > 0 ? -0.5 * Math.PI : 0.5 * Math.PI, sd > 0 ? 0.5 * Math.PI : 1.5 * Math.PI), ow * 0.6, cmul(S.skin, 0.6));
  }
  // ---- cheeks / blush / freckles ----
  if (F.blush > 0.01) for (const e of eyes) k.soft(e.x + e.side * U * 0.08, e.y + R * 0.3, U * 0.17 * e.sq, R * 0.08, 0.55 * F.blush, "#e8506a");
  if (S.extras?.freckles) for (const e of eyes) for (let i = 0; i < 3; i++) k.dot(e.x + (i - 1) * U * 0.05, e.y + R * 0.28 + (i % 2) * R * 0.03, U * 0.012, cmul(S.skin, 0.65));
  // ---- mouth ----
  const m = feat(0.04 * F.mSkew, 0.52), talkOpen = Math.min(1, F.mOpen + o.talk * 0.55);
  if (m.vis > 0.05) {
    const w = U * 0.31 * F.mW * m.sq, curve = F.mCurve * R * 0.09, skew = F.mSkew * R * 0.04;
    const L: P2 = [m.x - w, m.y - curve - skew], Rr: P2 = [m.x + w, m.y - curve + skew], C: P2 = [m.x, m.y + curve * 0.6];
    if (talkOpen < 0.08 && F.teeth < 0.5) k.line(bend(L, C, Rr, 6), ow * 0.95, INK);
    else if (talkOpen < 0.08) { // clenched teeth
      const hh = R * 0.08, box: P2[] = [[L[0], L[1] - hh * 0.6], [Rr[0], Rr[1] - hh * 0.6], [Rr[0], Rr[1] + hh * 0.6], [L[0], L[1] + hh * 0.6]];
      k.fill(box, "#fbf8f2", ow * 0.8);
      k.line([[L[0], (L[1] + Rr[1]) / 2], [Rr[0], (L[1] + Rr[1]) / 2]], ow * 0.4);
      for (let i = 1; i < 4; i++) k.line([[lerp(L[0], Rr[0], i / 4), L[1] - hh * 0.6], [lerp(L[0], Rr[0], i / 4), L[1] + hh * 0.6]], ow * 0.35);
    } else {
      // rounded "D" mouth: upper lip follows the smile curve, lower lip is a half-ellipse below it (no pointed V)
      const depth = R * (0.1 + 0.3 * talkOpen), up = arc3(L, [m.x, m.y + curve * 0.2 - depth * 0.12], Rr, 12);
      const lo: P2[] = [];
      for (let i = 1; i < 16; i++) { const u = i / 16, x = lerp(Rr[0], L[0], u), yb = lerp(Rr[1], L[1], u) + curve * 0.55 * Math.sin(Math.PI * u); lo.push([x, yb + depth * Math.sin(Math.PI * u) ** 0.85]); }
      const mouthPts = [...up, ...lo];
      k.fill(mouthPts, D.pale ? "#3a1a20" : "#5a1e28", 0);
      k.clip(mouthPts, () => {
        if (F.teeth > 0.05) { const tb = m.y + curve * 0.2 + depth * (0.25 + 0.5 * F.teeth); k.fill([[L[0] - w, L[1] - R], [Rr[0] + w, Rr[1] - R], [Rr[0] + w, tb], [L[0] - w, tb]], "#fbf8f2"); }
        if (F.tongue > 0.05) k.fill(ellPts(m.x + w * 0.15, m.y + curve * 0.6 + depth * 0.9, w * 0.5, depth * 0.55), "#e46e7a");
      });
      k.fill(mouthPts, "rgba(0,0,0,0)", ow * 0.6);
    }
  }
  // ---- moustache, glasses, scars, sweat, tears ----
  if (S.extras?.moustache && m.vis > 0.1) for (const sd of [-1, 1]) k.fill(tube([[m.x + sd * U * 0.02, m.y - R * 0.13], [m.x + sd * U * 0.24 * m.sq, m.y - R * 0.07]], [R * 0.05, R * 0.025], 5), S.extras.moustache);
  if (S.extras?.glasses && eyes.length) {
    for (const e of eyes) k.line(ellPts(e.x, e.y, er * 1.05 * e.sq, er * 0.95), ow * 0.6, "#3a2f3c");
    if (eyes.length === 2) k.line([[eyes[0].x + er * eyes[0].sq, eyes[0].y], [eyes[1].x - er * eyes[1].sq, eyes[1].y]], ow * 0.6, "#3a2f3c");
  }
  if (S.extras?.scars) { const sc = cmix(S.skin, "#a0474a", 0.55), e0 = feat(0.55, 0.25); if (e0.vis > 0.1) { k.line([[e0.x, e0.y - R * 0.12], [e0.x + U * 0.12, e0.y + R * 0.12]], ow * 0.55, sc); for (let i = 1; i < 4; i++) { const t = i / 4; k.line([[e0.x + U * 0.12 * t - U * 0.035, e0.y - R * 0.12 + R * 0.24 * t + R * 0.02], [e0.x + U * 0.12 * t + U * 0.035, e0.y - R * 0.12 + R * 0.24 * t - R * 0.02]], ow * 0.3, sc); } } }
  if (F.sweat > 0.05) { // sweat drop on the temple
    const sx = (Math.sin(th) < 0 ? 1 : -1) * U * 0.62, sy = -R * 0.18, h = R * 0.22 * F.sweat, wd = U * 0.09 * F.sweat;
    const drop: P2[] = [[sx, sy - h]]; for (let i = 0; i <= 12; i++) { const a = Math.PI * (i / 12); drop.push([sx + Math.cos(a) * wd * -1, sy + Math.sin(a) * wd * 1.1]); }
    k.fill(drop.slice(1).reverse().concat([[sx, sy - h]]), "#a9dcff", ow * 0.4);
  }
  if (F.tear > 0.05) for (const e of eyes) k.fill(ellPts(e.x + e.side * U * 0.05, e.y + R * 0.2, U * 0.04, R * 0.07 * F.tear), "#a9dcff", ow * 0.4);
};
