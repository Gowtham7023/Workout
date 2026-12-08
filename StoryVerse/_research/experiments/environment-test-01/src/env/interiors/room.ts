// Room construction kit (Phase 11D): parametric interior shell with real openings, trims, ceiling, fixtures and a
// camera-friendly cutaway. Frame: interior footprint centred on the origin, x in [-w/2, w/2], z in [-d/2, d/2],
// finished floor at y = 0 (slab below, 0.03 m), the FRONT wall (z = +d/2) faces the default camera.
//
// Walls: back (z = -d/2, U = +x), front (z = +d/2, U = -x), left (x = -w/2, U = -z), right (x = +w/2, U = +z).
// An opening's `at` is its centre offset from the wall centre along U (back: +x, front: -x, left: toward the back,
// right: toward the front). Everything mounted on a wall (fixtures, decor) uses the same wall frame: wallPt().
import * as THREE from "three";
import { M, box, extrude } from "../core/geom";
import { mat, colorMat } from "../materials/library";
import { rng } from "../core/rand";
import type { Anchor, V3 } from "../core/types";
import { A, bx, cy, bar, lt, sph, pipe, ex, grp, glow, noCast, shade, D2R, lightPool } from "./kit";

export type WallSide = "back" | "front" | "left" | "right";
/** a surface: library material id ("mat_…") or a colour material "#hex" / "#hex:finish" */
export type Surf = string;
export const surf = (s: Surf): THREE.Material => {
  if (s.startsWith("mat_")) return mat(s);
  const [hex, fin] = s.split(":");
  return colorMat(hex, (fin as never) ?? "paint");
};
export type Opening = {
  wall: WallSide; kind: "door" | "window" | "arch" | "pass";
  at: number; w: number; h: number; sill?: number;
  /** windows: grid of panes [cols, rows]; doors: leaf open angle (deg, 0 shut) */
  panes?: [number, number]; open?: number; hinge?: "left" | "right"; swing?: "in" | "out";
  dress?: "curtains" | "blinds" | "none"; view?: "garden" | "town" | "yard" | "none"; dressCol?: Surf; frameCol?: string; leafCol?: string; glazedDoor?: boolean;
  id?: string;
};
/** pool = strength of the additive light-pool decal (0 = none; defaults per kind); poolY = height of the lit surface
 *  under a ceiling fixture (floor 0, or a table top) */
export type Fixture = ({ pool?: number; poolY?: number; poolR?: number }) & (
  | { kind: "pendant" | "dome" | "globe" | "lantern"; x: number; z: number; drop?: number; col?: string }
  | { kind: "panel"; x: number; z: number; w?: number; d?: number }
  | { kind: "chandelier"; x: number; z: number; drop?: number; arms?: number }
  | { kind: "sconce"; wall: WallSide; at: number; y?: number; col?: string }
  | { kind: "bulb"; x: number; z: number; drop?: number });
export type WallDeco =
  | { kind: "radiator"; wall: WallSide; at: number; w?: number }
  | { kind: "vent"; wall: WallSide; at: number; y?: number }
  | { kind: "switch"; wall: WallSide; at: number }
  | { kind: "outlet"; wall: WallSide; at: number }
  | { kind: "pipe"; wall: WallSide; at: number };
export type RoomSpec = {
  w: number; d: number; h: number; wallT?: number;
  floor: Surf;
  /** lower zone (below dado) and upper zone wall surfaces; dado = rail height (0 = single surface) */
  wall: { upper: Surf; lower?: Surf; dado?: number; wainscot?: "panel" | "boards" | "none"; trim?: string; frieze?: Surf };
  /** per-side overrides */
  wallBySide?: Partial<Record<WallSide, { upper: Surf; lower?: Surf }>>;
  ceiling?: { surf: Surf; beams?: { dir: "x" | "z"; n: number; w?: number; h?: number; surf?: Surf }; coffers?: number; none?: boolean; slope?: never };
  skirting?: { h?: number; col?: string } | false;
  crown?: { size?: number; col?: string } | false;
  openings?: Opening[];
  fixtures?: Fixture[];
  deco?: WallDeco[];
  /** walls omitted ("omit") or cut down to a low half-wall ("low") for filming from outside the footprint */
  cutaway?: Partial<Record<WallSide, "omit" | "low">>;
  seed?: number;
};
export type RoomOut = { root: THREE.Group; anchors: Anchor[]; wallPt: (side: WallSide, at: number, y: number, out?: number) => THREE.Vector3; wallYaw: (side: WallSide) => number; spec: RoomSpec };

/** wall frame: origin on the interior face at the wall's start corner, U along the wall, N into the room */
export const wallFrame = (side: WallSide, w: number, d: number) => {
  const F: Record<WallSide, { O: V3; U: V3; N: V3; L: number }> = {
    back: { O: [-w / 2, 0, -d / 2], U: [1, 0, 0], N: [0, 0, 1], L: w },
    front: { O: [w / 2, 0, d / 2], U: [-1, 0, 0], N: [0, 0, -1], L: w },
    left: { O: [-w / 2, 0, d / 2], U: [0, 0, -1], N: [1, 0, 0], L: d },
    right: { O: [w / 2, 0, -d / 2], U: [0, 0, 1], N: [-1, 0, 0], L: d },
  };
  const f = F[side];
  const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...f.U), new THREE.Vector3(0, 1, 0), new THREE.Vector3(...f.N)).setPosition(...f.O);
  return { ...f, m, yaw: Math.atan2(f.N[0], f.N[2]) };
};

/** box in wall-local coordinates (u along the wall, y up, t into the room) with continuous metre UVs */
const wallBox = (u0: number, u1: number, y0: number, y1: number, t0: number, t1: number, m: THREE.Matrix4, vertical = false) => {
  const g = box(u1 - u0, y1 - y0, t1 - t0, true);
  g.translate((u0 + u1) / 2, (y0 + y1) / 2, (t0 + t1) / 2);
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let a: number, b: number;
    if (Math.abs(n.getZ(i)) > 0.5) [a, b] = [x, y]; else if (Math.abs(n.getX(i)) > 0.5) [a, b] = [z, y]; else [a, b] = [x, z];
    if (vertical) uv.setXY(i, b, a); else uv.setXY(i, a, b);
  }
  g.applyMatrix4(m);
  return g;
};

export const buildRoom = (S: RoomSpec): RoomOut => {
  const r = rng(S.seed ?? 1), root = grp("room"), anchors: Anchor[] = [];
  const T = S.wallT ?? 0.16, { w, d, h } = S;
  const trimHex = S.wall.trim ?? "#ece4d2";
  const trimM = colorMat(trimHex, "enamel"), trimDark = colorMat(shade(trimHex, -2), "enamel");
  const shell = grp("shell"), trims = grp("trims"), ceilG = grp("ceiling"), fixG = grp("fixtures"), openG = grp("openings");
  root.add(shell, trims, ceilG, fixG, openG);

  // ---- floor slab (top at y = 0) ----
  const fl = M(box(w + 2 * T, 0.03, d + 2 * T), surf(S.floor), [0, -0.03, 0]); fl.castShadow = false; shell.add(fl);

  const opens = S.openings ?? [];
  const sides: WallSide[] = ["back", "left", "right", "front"];
  for (const side of sides) {
    const cut = S.cutaway?.[side];
    if (cut === "omit") continue;
    const F = wallFrame(side, w, d), ext = side === "back" || side === "front" ? T : 0;
    const H = cut === "low" ? 0.95 : h;
    const ws = S.wallBySide?.[side], upM = surf(ws?.upper ?? S.wall.upper), loM = surf(ws?.lower ?? S.wall.lower ?? ws?.upper ?? S.wall.upper);
    const dado = S.wall.dado ?? 0, boards = S.wall.wainscot === "boards";
    const holes = cut === "low" ? [] : opens.filter((o) => o.wall === side).map((o) => {
      const c = F.L / 2 + o.at, y0 = o.kind === "window" ? (o.sill ?? 0.9) : 0;
      return { o, u0: c - o.w / 2, u1: c + o.w / 2, y0, y1: Math.min(H - 0.05, y0 + o.h) };
    }).sort((a, b) => a.u0 - b.u0);
    // vertical strips between opening edges
    const cuts = [-ext, ...holes.flatMap((x) => [x.u0, x.u1]), F.L + ext];
    const pieces: [number, number, number, number][] = [];
    for (let i = 0; i < cuts.length - 1; i++) {
      const u0 = cuts[i], u1 = cuts[i + 1]; if (u1 - u0 < 1e-4) continue;
      const hole = holes.find((x) => x.u0 <= u0 + 1e-4 && x.u1 >= u1 - 1e-4);
      if (!hole) pieces.push([u0, u1, 0, H]);
      else { if (hole.y0 > 0.001) pieces.push([u0, u1, 0, hole.y0]); if (hole.y1 < H - 0.001) pieces.push([u0, u1, hole.y1, H]); }
    }
    for (const [u0, u1, y0, y1] of pieces) {
      if (dado > 0 && y0 < dado && y1 > dado) {
        shell.add(M(wallBox(u0, u1, y0, dado, -T, 0, F.m, boards), loM));
        shell.add(M(wallBox(u0, u1, dado, y1, -T, 0, F.m), upM));
      } else shell.add(M(wallBox(u0, u1, y0, y1, -T, 0, F.m, boards && y1 <= dado + 1e-4), y1 <= dado + 1e-4 ? loM : upM));
    }
    if (cut === "low") { // capped half wall
      trims.add(M(wallBox(-ext, F.L + ext, H, H + 0.04, -T - 0.02, 0.02, F.m), trimM));
      continue;
    }
    // ---- trims along the interior face (skip door / arch spans) ----
    const solidSpans = (y: number) => {
      const blocks = holes.filter((x) => x.y0 <= y && x.y1 >= y).map((x) => [x.u0 - 0.1, x.u1 + 0.1]);
      const spans: [number, number][] = []; let s = 0;
      for (const [a, b] of blocks.sort((p, q) => p[0] - q[0])) { if (a > s + 0.02) spans.push([s, a]); s = Math.max(s, b); }
      if (F.L > s + 0.02) spans.push([s, F.L]);
      return spans;
    };
    if (S.skirting !== false) {
      const sh = S.skirting?.h ?? 0.13, sk = colorMat(S.skirting?.col ?? shade(trimHex, -1), "enamel");
      for (const [a, b] of solidSpans(0.05)) {
        trims.add(M(wallBox(a, b, 0, sh, 0, 0.022, F.m), sk));
        trims.add(M(wallBox(a, b, sh, sh + 0.018, 0, 0.012, F.m), sk));
      }
    }
    if (dado > 0) {
      for (const [a, b] of solidSpans(dado)) {
        trims.add(M(wallBox(a, b, dado - 0.03, dado + 0.035, 0, 0.026, F.m), trimM));
        trims.add(M(wallBox(a, b, dado + 0.035, dado + 0.05, 0, 0.034, F.m), trimM));
        if (S.wall.wainscot === "panel") {
          // stiles + rails proud of the lower zone: reads as raised-and-fielded panelling under the ink pass
          const panM = surf(ws?.lower ?? S.wall.lower ?? S.wall.upper);
          const yb = (S.skirting === false ? 0 : (S.skirting?.h ?? 0.13)) + 0.02, n = Math.max(1, Math.round((b - a) / 0.75)), pw = (b - a) / n;
          trims.add(M(wallBox(a, b, yb, yb + 0.07, 0, 0.016, F.m), panM));
          trims.add(M(wallBox(a, b, dado - 0.1, dado - 0.03, 0, 0.016, F.m), panM));
          for (let k = 0; k <= n; k++) { const u = a + k * pw; trims.add(M(wallBox(Math.max(a, u - 0.04), Math.min(b, u + 0.04), yb + 0.07, dado - 0.1, 0, 0.016, F.m), panM)); }
          // fielded centre (bevel suggestion: a slightly proud inner board)
          for (let k = 0; k < n; k++) { const u = a + k * pw; trims.add(M(wallBox(u + 0.12, u + pw - 0.12, yb + 0.15, dado - 0.18, 0, 0.008, F.m), panM)); }
        }
      }
    }
    if (S.wall.frieze) for (const [a, b] of solidSpans(H - 0.2)) shell.add(M(wallBox(a, b, H - 0.42, H - 0.001, 0, 0.004, F.m), surf(S.wall.frieze)));
    if (S.crown !== false) {
      const cs = S.crown?.size ?? 0.12, cm = colorMat(S.crown?.col ?? trimHex, "enamel");
      const prof: [number, number][] = [[0, 0], [cs, 0], [cs, -cs * 0.18], [cs * 0.82, -cs * 0.24], [cs * 0.62, -cs * 0.42], [cs * 0.4, -cs * 0.62], [cs * 0.22, -cs * 0.8], [cs * 0.14, -cs * 0.94], [0, -cs]];
      const g = extrude(prof, F.L + 0.002);
      const mm = new THREE.Matrix4().makeBasis(new THREE.Vector3(...F.N), new THREE.Vector3(0, 1, 0), new THREE.Vector3(...F.U).negate())
        .setPosition(F.O[0] + F.U[0] * F.L / 2, h, F.O[2] + F.U[2] * F.L / 2);
      g.applyMatrix4(mm);
      const c = M(g, cm); c.castShadow = false; trims.add(c);
    }
    // ---- openings ----
    for (const ho of holes) buildOpening(openG, ho.o, ho.u0, ho.u1, ho.y0, ho.y1, T, F, r, trimHex, anchors);
  }

  // ---- ceiling (never casts: the camera-relative sun keeps lighting the room, as in V3) ----
  const ce = S.ceiling ?? { surf: "#efe6cf" };
  if (!ce.none) {
    const cm = surf(ce.surf);
    ceilG.add(M(box(w + 2 * T, 0.12, d + 2 * T), cm, [0, h, 0]));
    if (ce.beams) {
      const B = ce.beams, bw = B.w ?? 0.18, bh = B.h ?? 0.22, bm = surf(B.surf ?? "mat_wood_walnut");
      for (let i = 1; i <= B.n; i++) {
        const f = i / (B.n + 1);
        if (B.dir === "x") ceilG.add(M(box(w, bh, bw), bm, [0, h - bh, -d / 2 + d * f]));
        else ceilG.add(M(box(bw, bh, d), bm, [-w / 2 + w * f, h - bh, 0]));
      }
    }
    if (ce.coffers) {
      const n = ce.coffers, bm = colorMat(shade(trimHex, -1), "enamel");
      for (let i = 1; i < n; i++) ceilG.add(M(box(w, 0.14, 0.14), bm, [0, h - 0.14, -d / 2 + (d * i) / n]));
      const nx = Math.max(2, Math.round((n * w) / d));
      for (let i = 1; i < nx; i++) ceilG.add(M(box(0.14, 0.14, d), bm, [-w / 2 + (w * i) / nx, h - 0.14, 0]));
    }
    noCast(ceilG);
  }

  // ---- fixtures ----
  const wallPt = (side: WallSide, at: number, y: number, out = 0) => { const F = wallFrame(side, w, d); return new THREE.Vector3(F.O[0] + F.U[0] * (F.L / 2 + at) + F.N[0] * out, y, F.O[2] + F.U[2] * (F.L / 2 + at) + F.N[2] * out); };
  const wallYaw = (side: WallSide) => wallFrame(side, w, d).yaw;
  for (const fx of S.fixtures ?? []) fixG.add(buildFixture(fx, h, wallPt, wallYaw, r));
  noCast(fixG);
  for (const dc of S.deco ?? []) {
    const o = buildWallDeco(dc, r); const p = wallPt(dc.wall, dc.at, 0); o.position.copy(p); o.rotation.y = wallYaw(dc.wall); fixG.add(o);
  }
  anchors.push(...doorAnchors(S));
  return { root, anchors, wallPt, wallYaw, spec: S };
};

/** door anchors of a room spec (static: computed without building) - stand 0.45 m inside the door, facing it */
export const doorAnchors = (S: RoomSpec): Anchor[] => (S.openings ?? []).filter((o) => o.kind === "door" && S.cutaway?.[o.wall] !== "omit" && S.cutaway?.[o.wall] !== "low").map((o, i) => {
  const F = wallFrame(o.wall, S.w, S.d), c = F.L / 2 + o.at;
  const x = F.O[0] + F.U[0] * c + F.N[0] * 0.45, z = F.O[2] + F.U[2] * c + F.N[2] * 0.45;
  return A.door(o.id ?? `door_${i}`, +x.toFixed(3), 0, +z.toFixed(3), [-F.N[0], 0, -F.N[2]], +o.w.toFixed(2), o.swing ?? "in", o.hinge ?? "left");
});

// ---------------- openings: doors, windows, arches ----------------
const buildOpening = (G: THREE.Object3D, o: Opening, u0: number, u1: number, y0: number, y1: number, T: number, F: ReturnType<typeof wallFrame>, r: () => number, trimHex: string, anchors: Anchor[]) => {
  const g = grp(o.kind); g.applyMatrix4(F.m); G.add(g);
  const fc = colorMat(o.frameCol ?? trimHex, "enamel"), fw = 0.085, uc = (u0 + u1) / 2, ow = u1 - u0;
  // jamb linings (reveals) + casings on the interior face
  bx(g, 0.025, y1 - y0, T, fc, u0 + 0.0125, y0, -T / 2, 0); bx(g, 0.025, y1 - y0, T, fc, u1 - 0.0125, y0, -T / 2, 0);
  bx(g, ow, 0.025, T, fc, uc, y1 - 0.025, -T / 2, 0);
  if (o.kind !== "pass") {
    bx(g, fw, y1 - y0 + fw, 0.026, fc, u0 - fw / 2 + 0.01, y0, 0.013, 0.006);
    bx(g, fw, y1 - y0 + fw, 0.026, fc, u1 + fw / 2 - 0.01, y0, 0.013, 0.006);
    bx(g, ow + 2 * fw + 0.04, fw + 0.02, 0.034, fc, uc, y1 - 0.01, 0.017, 0.008); // head casing with a cap
    bx(g, ow + 2 * fw + 0.08, 0.025, 0.05, fc, uc, y1 + fw + 0.01, 0.025, 0.006);
  }
  if (o.kind === "door") {
    // plinth blocks
    bx(g, fw + 0.02, 0.16, 0.036, fc, u0 - fw / 2 + 0.01, 0, 0.018, 0.005); bx(g, fw + 0.02, 0.16, 0.036, fc, u1 + fw / 2 - 0.01, 0, 0.018, 0.005);
    const hingeR = (o.hinge ?? "left") === "right", lw = ow - 0.05, lh = y1 - y0 - 0.03, lc = colorMat(o.leafCol ?? "#8a5a3a", "enamel");
    const leaf = grp("door_leaf"), pivot = grp("door_pivot");
    pivot.position.set(hingeR ? u1 - 0.03 : u0 + 0.03, 0.01, -0.03); pivot.add(leaf); g.add(pivot);
    const sx = hingeR ? -1 : 1, lx = sx * lw / 2;
    bx(leaf, lw, lh, 0.045, lc, lx, 0, -0.0225, 0.008);
    // raised panels (4) or a glazed upper half
    const pm = colorMat(shade(o.leafCol ?? "#8a5a3a", 1), "enamel");
    const rows = o.glazedDoor ? [[0.12, lh * 0.42]] : [[0.14, lh * 0.36], [lh * 0.5, lh * 0.9]];
    for (const [ya, yb] of rows) for (const k of [-1, 1]) bx(leaf, lw * 0.36, yb - ya, 0.012, pm, lx + k * lw * 0.22, ya, 0.004, 0.006);
    if (o.glazedDoor) { const gl = bx(leaf, lw * 0.74, lh * 0.4, 0.012, mat("mat_glass_frosted"), lx, lh * 0.5, 0, 0); gl.castShadow = false; }
    const brass = mat("mat_metal_brass");
    for (const t of [0.03, -0.075]) { lt(leaf, [[0.0001, 0], [0.012, 0], [0.012, 0.03], [0.028, 0.05], [0.026, 0.07], [0.0001, 0.075]], brass, sx * (lw - 0.07), 1.0, t, 12, [t > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0]); }
    bx(leaf, 0.035, 0.16, 0.006, brass, sx * (lw - 0.07), 0.93, 0.003, 0.002);
    const open = (o.open ?? 0) * D2R * (o.swing === "out" ? -1 : 1);
    pivot.rotation.y = -sx * open;
  }
  if (o.kind === "window") {
    // stool (sill board) + apron
    bx(g, ow + 2 * fw + 0.06, 0.035, T * 0.5 + 0.07, fc, uc, y0 - 0.035, -T * 0.25 + 0.035 + 0.0, 0.01);
    bx(g, ow + 2 * fw - 0.02, 0.1, 0.022, fc, uc, y0 - 0.135, 0.011, 0.005);
    // sash frame + mullions in the middle of the wall
    const [nc, nr] = o.panes ?? [2, 3], sm = colorMat(o.frameCol ?? trimHex, "enamel"), t0 = -T * 0.55, bw = 0.05;
    if ((o.view ?? "garden") !== "none") viewCard(g, o.view ?? "garden", uc, ow, y0, y1, -T - 0.9, r);
    bx(g, ow, bw, 0.06, sm, uc, y0, t0, 0.006); bx(g, ow, bw, 0.06, sm, uc, y1 - bw, t0, 0.006);
    bx(g, bw, y1 - y0, 0.06, sm, u0 + bw / 2, y0, t0, 0.006); bx(g, bw, y1 - y0, 0.06, sm, u1 - bw / 2, y0, t0, 0.006);
    bx(g, ow, 0.06, 0.07, sm, uc, y0 + (y1 - y0) * 0.5 - 0.03, t0 + 0.005, 0.006); // meeting rail
    for (let i = 1; i < nc; i++) bx(g, 0.028, y1 - y0 - 0.06, 0.035, sm, u0 + (ow * i) / nc, y0 + 0.03, t0, 0);
    for (let j = 1; j < nr * 2; j++) if (j !== nr) bx(g, ow - 0.06, 0.028, 0.035, sm, uc, y0 + ((y1 - y0) * j) / (nr * 2) - 0.014, t0, 0);
    const dress = o.dress ?? "none";
    if (dress === "curtains") {
      const cm = surf(o.dressCol ?? "mat_fabric_blue_cotton"), rodY = y1 + fw + 0.12, span = ow + 0.7;
      bar(g, [uc - span / 2, rodY, 0.1], [uc + span / 2, rodY, 0.1], 0.014, mat("mat_metal_brass"));
      for (const s of [-1, 1]) { sph(g, 0.03, mat("mat_metal_brass"), uc + s * (span / 2 + 0.02), rodY, 0.1); bx(g, 0.03, 0.05, 0.1, mat("mat_metal_brass"), uc + s * (span / 2 - 0.08), rodY - 0.02, 0.05, 0.005); }
      for (const s of [-1, 1]) {
        const pw = 0.36 + r() * 0.12, len = rodY - 0.04 - Math.max(0.02, y0 - 0.25 - r() * 0.15);
        g.add(curtain(pw, len, cm, uc + s * (span / 2 - pw / 2 - 0.04), rodY - 0.04, 0.1, r));
        bx(g, 0.05, 0.05, 0.05, cm, uc + s * (span / 2 - pw / 2 - 0.04), y0 + 0.05, 0.13, 0.015); // tie-back
      }
    } else if (dress === "blinds") {
      const cm = surf(o.dressCol ?? "#e6dcc4:plastic"), down = 0.25 + r() * 0.35, top = y1 - 0.04, bottom = top - (y1 - y0) * down;
      bx(g, ow + 0.04, 0.05, 0.06, cm, uc, top - 0.01, 0.04, 0.006);
      for (let y = top - 0.04; y > bottom; y -= 0.032) { const s = M(box(ow - 0.02, 0.004, 0.045), cm, [uc, y, 0.04], [0.5, 0, 0]); g.add(s); }
      bx(g, ow, 0.02, 0.05, cm, uc, bottom - 0.02, 0.04, 0.004);
      bar(g, [u1 - 0.08, top, 0.065], [u1 - 0.08, bottom - 0.25, 0.065], 0.003, cm, 4);
    }
  }
  if (o.kind === "arch") {
    // keystone on a round-headed casing suggestion
    bx(g, 0.14, 0.2, 0.05, fc, uc, y1 + 0.02, 0.025, 0.01);
  }
};

/** exterior view card behind a window (emissive, never shadowed): sky bands, far hills, trees or roofs */
const viewCard = (g: THREE.Object3D, kind: string, uc: number, ow: number, y0: number, y1: number, t: number, r: () => number) => {
  const W = ow + 2.4, yb = Math.max(0.01, y0 - 1.0), yt = y1 + 1.0, v = grp("view"); g.add(v);
  const bands = ["#a9cdea", "#8fbbe6", "#76a8de"], bh = (yt - yb) / 3;
  bands.forEach((c, i) => v.add(M(box(W, bh + 0.01, 0.02), glow(c, 1.0), [uc, yb + i * bh, t])));
  // a few cloud puffs
  for (let i = 0; i < 3; i++) { const cx = uc + (r() - 0.5) * W * 0.8, cy0 = y1 - 0.1 + r() * 0.8; for (let k = 0; k < 3; k++) sph(v, 0.18 + r() * 0.12, glow("#f4f2ec", 1.0), cx + (k - 1) * 0.22, cy0 + (k === 1 ? 0.08 : 0), t + 0.03, [1.4, 0.8, 0.2], 10, 6); }
  const hz = y0 + (y1 - y0) * (0.18 + r() * 0.15);
  const hill = (col: string, base: number, amp: number, dz: number, seed: number) => {
    const pts: [number, number][] = [[-W / 2, yb]];
    for (let i = 0; i <= 16; i++) { const x = -W / 2 + (W * i) / 16; pts.push([x, hz - base + amp * (0.5 + 0.5 * Math.sin(i * 0.9 + seed) * Math.cos(i * 0.37 + seed * 2))]); }
    pts.push([W / 2, yb]);
    ex(v, pts, 0.02, glow(col, 0.95), uc, 0, t + dz);
  };
  if (kind === "town") {
    hill("#9fb4c4", 0, 0.25, 0.04, 1);
    for (let i = 0; i < 7; i++) { const bw = 0.35 + r() * 0.4, bh2 = 0.3 + r() * 0.9, x = uc - W / 2 + 0.3 + (i / 6) * (W - 0.6); v.add(M(box(bw, hz - yb + bh2, 0.02), glow(["#c98a6a", "#b8a48a", "#9a8a8a", "#c4a070"][i % 4], 0.9), [x, yb, t + 0.06]));
      v.add(M(extrude([[-bw / 2 - 0.05, 0], [bw / 2 + 0.05, 0], [0, 0.25]], 0.02), glow("#7a5a5a", 0.9), [x, hz + bh2, t + 0.06])); }
  } else if (kind === "yard") {
    hill("#a8b8a0", 0, 0.2, 0.04, 2); v.add(M(box(W, hz - yb, 0.02), glow("#b8b0a0", 0.9), [uc, yb, t + 0.06]));
    for (let i = 0; i < 4; i++) v.add(M(box(0.08, 1.2, 0.02), glow("#8a8278", 0.85), [uc - W / 2 + 0.5 + i * (W / 4), yb, t + 0.08]));
  } else {
    hill("#a6c49a", 0, 0.35, 0.04, 3); hill("#88b070", 0.15, 0.3, 0.06, 5);
    for (let i = 0; i < 4; i++) { const x = uc + (r() - 0.5) * W * 0.8, s0 = 0.35 + r() * 0.3; sph(v, s0, glow(["#5f9050", "#6a9a4a", "#4f8048"][i % 3], 0.9), x, hz + s0 * 0.6, t + 0.1, [1, 1.2, 0.2], 10, 6); v.add(M(box(0.07, s0, 0.02), glow("#6a5040", 0.9), [x, hz - 0.1, t + 0.09])); }
  }
  noCast(v); v.traverse((c) => { c.receiveShadow = false; });
};

/** pleated curtain panel: wavy profile extruded downward (top at y) */
const curtain = (w: number, len: number, m: THREE.Material, x: number, y: number, z: number, r: () => number) => {
  const n = 22, folds = Math.max(3, Math.round(w / 0.09)), amp = 0.03 + r() * 0.01, th = 0.012, pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const u = -w / 2 + (w * i) / n; pts.push([u, Math.sin((i / n) * folds * Math.PI * 2) * amp]); }
  for (let i = n; i >= 0; i--) { const u = -w / 2 + (w * i) / n; pts.push([u, Math.sin((i / n) * folds * Math.PI * 2) * amp - th]); }
  const geo = extrude(pts, len); geo.rotateX(-Math.PI / 2); // extrusion axis z -> y (centred)
  const me = M(geo, m, [x, y - len / 2, z]);
  return me;
};

// ---------------- light fixtures (emissive bulbs bloom through the P3 post chain) ----------------
const buildFixture = (f: Fixture, h: number, wallPt: RoomOut["wallPt"], wallYaw: RoomOut["wallYaw"], r: () => number) => {
  const g = grp(f.kind), metal = colorMat("#3e3a3c", "metal"), brass = mat("mat_metal_brass");
  if (f.kind === "sconce") {
    const p = wallPt(f.wall, f.at, f.y ?? 1.75); g.position.copy(p); g.rotation.y = wallYaw(f.wall);
    lt(g, [[0.0001, 0], [0.05, 0], [0.05, 0.012], [0.0001, 0.016]], brass, 0, 0, 0.0, 12, [Math.PI / 2, 0, 0]);
    pipe(g, [[0, 0, 0.01], [0, 0.02, 0.08], [0, 0.07, 0.12]], 0.008, brass);
    sph(g, 0.035, glow("#ffe0a6", 3.2), 0, 0.12, 0.12);
    lt(g, [[0.05, 0], [0.1, 0], [0.085, 0.14], [0.045, 0.16]], colorMat(f.col ?? "#f0d9a8", "emissive", { emissiveK: 1.5 }), 0, 0.06, 0.12, 16);
    if ((f.pool ?? 0.32) > 0) lightPool(g, [0, 0.1, 0.008], [0, 0, 1], 1.3, 1.7, "#ffc070", f.pool ?? 0.32, 1);
    return g;
  }
  const { x, z } = f as { x: number; z: number };
  g.position.set(x, h, z);
  const pk = f.pool ?? (f.kind === "panel" ? 0.12 : f.kind === "chandelier" ? 0.3 : 0.26), pr = f.poolR ?? (f.kind === "chandelier" ? 3.2 : f.kind === "panel" ? 2.6 : 2.0);
  if (pk > 0) lightPool(g, [0, -h + (f.poolY ?? 0) + 0.004, 0], [0, 1, 0], pr, pr, f.kind === "panel" ? "#e8f0ff" : "#ffc070", pk);
  if (f.kind === "panel") {
    const pw = f.w ?? 1.2, pd = f.d ?? 0.32;
    bx(g, pw + 0.06, 0.06, pd + 0.06, colorMat("#d8d4ca", "enamel"), 0, -0.06, 0, 0.01);
    bx(g, pw, 0.012, pd, glow("#f4f6ee", 1.9), 0, -0.07, 0, 0);
    for (const s of [-1, 1]) bx(g, pw, 0.02, 0.012, colorMat("#d8d4ca", "enamel"), 0, -0.075, s * pd * 0.18, 0);
    return g;
  }
  const drop = (f as { drop?: number }).drop ?? (f.kind === "chandelier" ? 0.9 : 0.75);
  bar(g, [0, 0, 0], [0, -drop, 0], 0.006, metal, 5);
  lt(g, [[0.0001, -0.005], [0.06, -0.005], [0.05, -0.03], [0.0001, -0.035]], metal, 0, 0, 0, 12); // canopy
  const yb = -drop;
  if (f.kind === "pendant" || f.kind === "dome") {
    const col = (f as { col?: string }).col ?? (f.kind === "dome" ? "#4f6a5a" : "#c9a36a");
    const R0 = f.kind === "dome" ? 0.24 : 0.17;
    const prof: [number, number][] = f.kind === "dome" ? [[0.03, 0], [0.05, -0.04], [0.12, -0.1], [0.2, -0.18], [R0, -0.24], [R0 - 0.01, -0.245]] : [[0.025, 0], [0.06, -0.03], [0.13, -0.14], [R0, -0.22], [R0 - 0.01, -0.225]];
    const sh = lt(g, prof, colorMat(col, "enamel", {}), 0, yb, 0, 20); (sh.material as THREE.Material).side = THREE.DoubleSide;
    lt(g, prof.map(([a, b]) => [a * 0.96, b - 0.004] as [number, number]), colorMat("#f2e6c8", "emissive", { emissiveK: 1.4 }), 0, yb, 0, 20);
    sph(g, 0.055, glow("#ffe2a8", 3.4), 0, yb - (f.kind === "dome" ? 0.17 : 0.15), 0);
  } else if (f.kind === "globe") {
    sph(g, 0.15, colorMat("#f6ead0", "emissive", { emissiveK: 1.8 }), 0, yb - 0.15, 0);
    cy(g, 0.05, 0.05, 0.04, brass, 0, yb - 0.02, 0, 12);
  } else if (f.kind === "lantern") {
    cy(g, 0.1, 0.12, 0.04, metal, 0, yb - 0.04, 0, 6); cy(g, 0.12, 0.12, 0.03, metal, 0, yb - 0.36, 0, 6);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; bar(g, [Math.cos(a) * 0.115, yb - 0.04, Math.sin(a) * 0.115], [Math.cos(a) * 0.115, yb - 0.33, Math.sin(a) * 0.115], 0.006, metal, 4); }
    cy(g, 0.09, 0.09, 0.26, colorMat("#ffd89a", "emissive", { emissiveK: 2.2 }), 0, yb - 0.33, 0, 6);
  } else if (f.kind === "bulb") {
    cy(g, 0.018, 0.018, 0.05, metal, 0, yb - 0.05, 0, 8); sph(g, 0.045, glow("#ffdca0", 3.6), 0, yb - 0.09, 0, [1, 1.25, 1]);
  } else if (f.kind === "chandelier") {
    const n = (f as { arms?: number }).arms ?? 6;
    lt(g, [[0.0001, 0], [0.05, 0.02], [0.03, 0.1], [0.06, 0.18], [0.02, 0.3], [0.0001, 0.32]], brass, 0, yb - 0.1, 0, 14);
    lt(g, [[0.1, 0], [0.42, 0.02], [0.44, 0.05], [0.1, 0.05]], brass, 0, yb - 0.02, 0, 24);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, cx = Math.cos(a) * 0.46, cz = Math.sin(a) * 0.46;
      pipe(g, [[Math.cos(a) * 0.05, yb + 0.05, Math.sin(a) * 0.05], [Math.cos(a) * 0.3, yb - 0.02, Math.sin(a) * 0.3], [cx, yb + 0.08, cz]], 0.011, brass, 6);
      lt(g, [[0.0001, 0], [0.04, 0], [0.045, 0.03], [0.0001, 0.035]], brass, cx, yb + 0.08, cz, 10);
      cy(g, 0.014, 0.014, 0.09, colorMat("#f4ecd8", "ceramic"), cx, yb + 0.11, cz, 8);
      sph(g, 0.024, glow("#ffd890", 3.8), cx, yb + 0.225, cz, [1, 1.5, 1], 8, 6);
    }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; sph(g, 0.018, colorMat("#eef2f0", "glass"), Math.cos(a) * 0.3, yb - 0.12 - r() * 0.04, Math.sin(a) * 0.3, [1, 1.6, 1], 6, 5); }
  }
  return g;
};

// ---------------- wall-mounted believability details ----------------
const buildWallDeco = (dc: WallDeco, r: () => number) => {
  const g = grp(dc.kind), enamel = colorMat("#e6dfcf", "enamel"), plate = colorMat("#efe9dc", "plastic");
  if (dc.kind === "radiator") {
    const w = dc.w ?? 1.0, n = Math.round(w / 0.065), hh = 0.62;
    for (let i = 0; i < n; i++) bx(g, 0.05, hh, 0.15, enamel, -w / 2 + (i + 0.5) * (w / n), 0.12, 0.11, 0.02);
    bar(g, [-w / 2, 0.19, 0.11], [w / 2, 0.19, 0.11], 0.022, enamel); bar(g, [-w / 2, 0.7, 0.11], [w / 2, 0.7, 0.11], 0.022, enamel);
    for (const s of [-1, 1]) bx(g, 0.05, 0.12, 0.12, enamel, s * (w / 2 - 0.08), 0, 0.11, 0.01);
    pipe(g, [[w / 2 + 0.02, 0.19, 0.11], [w / 2 + 0.1, 0.19, 0.11], [w / 2 + 0.1, 0.0, 0.11]], 0.014, colorMat("#9a8f80", "metal"));
    lt(g, [[0.0001, 0], [0.03, 0], [0.03, 0.03], [0.0001, 0.035]], mat("mat_metal_brass"), w / 2 + 0.1, 0.26, 0.11, 10);
  } else if (dc.kind === "vent") {
    const y = dc.y ?? 2.4;
    bx(g, 0.42, 0.26, 0.02, enamel, 0, y, 0.01, 0.006);
    for (let i = 0; i < 6; i++) g.add(M(box(0.36, 0.012, 0.03), colorMat("#bdb6a8", "enamel"), [0, y + 0.04 + i * 0.034, 0.02], [-0.6, 0, 0]));
  } else if (dc.kind === "switch") {
    bx(g, 0.08, 0.12, 0.012, plate, 0, 1.12, 0.006, 0.004); bx(g, 0.018, 0.035, 0.016, colorMat("#d8d0c0", "plastic"), 0, 1.163, 0.012, 0.004, [r() > 0.5 ? 0.3 : -0.3, 0, 0]);
  } else if (dc.kind === "outlet") {
    bx(g, 0.08, 0.12, 0.012, plate, 0, 0.3, 0.006, 0.004);
    for (const y of [0.335, 0.375]) for (const x of [-0.012, 0.012]) bx(g, 0.006, 0.016, 0.004, colorMat("#2e2a2c", "matte"), x, y, 0.013, 0);
  } else if (dc.kind === "pipe") {
    pipe(g, [[0, 0, 0.06], [0, 2.9, 0.06]], 0.03, colorMat("#8a8f8a", "enamel"));
    for (const y of [0.6, 1.6, 2.5]) bx(g, 0.08, 0.04, 0.07, colorMat("#6a6a6a", "metal"), 0, y, 0.035, 0.005);
  }
  return g;
};
export { buildFixture, buildWallDeco };
void sph; void cy;
