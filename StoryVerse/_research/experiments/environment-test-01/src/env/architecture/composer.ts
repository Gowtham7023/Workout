// Building composer: BuildingSpec (masses + facade layout rules + roof + trim + options) -> assembled building.
// A mass is a rectangular block (footprint w x d, floors, plinth) with four facades. Each facade is ONE extruded wall
// panel whose outline follows the roof (gables, gambrels, sawtooth, crenels) and which is cut by real openings; units
// (windows/doors) are set into the holes at reveal depth. Trim (plinth, string courses, cornice, quoins, corner boards,
// lap siding, board-and-batten, half-timbering) is real geometry on the wall face. Seeded irregularity: window states,
// lean / ridge sag on old buildings, colour nudges. Output is merged by material (animated parts kept separate).
import * as THREE from "three";
import { mergeByMaterial, extrude } from "../core/geom";
import type { Anchor, BuildCtx, V3 } from "../core/types";
import { rng, seedOf, type Rng } from "../core/rand";
import { type MatRef, type Lod, type P2, R, cb, cbb, beam, slab, panelGeo, clipLine, bboxOf, jit, lean } from "./kit";
import { windowUnit, windowState, doorUnit, type WindowSpec, type DoorSpec, type WindowState } from "./components/openings";
import { buildRoof, type RoofSpec, type RoofOut } from "./components/roofs";
import { steps as mkSteps, chimney as mkChimney, crenelTop, type RailKind } from "./components/parts";

export type DoorPlace = { bay: number | "center"; spec: DoorSpec; steps?: boolean; stepsMat?: MatRef; cheeks?: MatRef | null; rail?: RailKind | null; landing?: number };
export type FacadeSpec = {
  skip?: boolean; blank?: boolean;
  bays?: number; margin?: number; xs?: number[];
  win?: WindowSpec | null; winGround?: WindowSpec | null; winTop?: WindowSpec | null;
  sill?: number; sillGround?: number;
  /** per floor bay pattern, e.g. ["w-dw", "wwww"]: w window, d door (ground), - blank, g ground window variant */
  pattern?: string[];
  door?: DoorPlace | null; doors?: DoorPlace[];
  gableWin?: WindowSpec | null;
};
export type Cornice = { mat: MatRef; kind: "classical" | "simple" | "frieze" | "dentil"; h?: number };
export type MassSpec = {
  x?: number; z?: number; y?: number; w: number; d: number;
  floors: number; floorH: number; groundH?: number; plinthH: number;
  wall: MatRef; wallT?: number;
  siding?: { kind: "lap" | "batten"; mat: MatRef; corner?: MatRef };
  halfTimber?: MatRef;
  plinth?: MatRef | null; plinthProj?: number;
  quoins?: MatRef; strings?: MatRef; stringYs?: number[]; cornice?: Cornice;
  roof: RoofSpec; parapetH?: number;
  crenel?: { h: number; mw?: number; gw?: number; cd?: number };
  front?: FacadeSpec; back?: FacadeSpec; left?: FacadeSpec; right?: FacadeSpec;
  chimneys?: { x: number; z: number; w?: number; d?: number; mat?: MatRef; above?: number; external?: boolean }[];
  dormers?: { side: "front" | "back"; xs: number[]; w?: number; h?: number; win: WindowSpec; wall?: MatRef; roof?: Partial<RoofSpec> }[];
  windowK?: { open?: number; shutterClosed?: number; curtains?: number; dark?: number };
  lean?: number;
};
export type BuildingSpec = {
  id: string;
  masses: MassSpec[];
  /** 0 = new .. 1 = very old (lean, sag, irregular openings) */
  age?: number;
  /** extra custom parts (porches, towers, signs, cupolas...) */
  extras?: (x: Extra) => void;
};
export type Extra = { root: THREE.Group; r: Rng; lod: Lod; anchors: Anchor[]; masses: MassBuilt[]; seed: number; params: Record<string, unknown> };
export type MassBuilt = { spec: MassSpec; roof: RoofOut; eaveY: number; hx: number; hz: number; doors: { side: string; x: number; y: number; w: number }[] };

const SIDES = [
  { key: "front", side: "+z", rot: 0 }, { key: "right", side: "+x", rot: Math.PI / 2 },
  { key: "back", side: "-z", rot: Math.PI }, { key: "left", side: "-x", rot: -Math.PI / 2 },
] as const;

/** subtract intervals from [a, b] */
const cut = (a: number, b: number, holes: [number, number][]) => {
  let segs: [number, number][] = [[a, b]];
  for (const [h0, h1] of holes) segs = segs.flatMap(([s0, s1]) => (h1 <= s0 || h0 >= s1 ? [[s0, s1]] : [[s0, Math.max(s0, h0)], [Math.min(s1, h1), s1]]).filter(([p, q]) => q - p > 0.06) as [number, number][]);
  return segs;
};

/** classical cornice profile (z out, y up), top at y = 0 */
const corniceProfile = (k: Cornice["kind"], h: number): P2[] => k === "simple"
  ? [[0, -h], [0.08, -h], [0.08, -h * 0.55], [h * 0.5, -h * 0.35], [h * 0.55, 0], [0, 0]]
  : k === "frieze" ? [[0, -h], [0.03, -h], [0.03, -0.06], [0.08, -0.06], [0.08, 0], [0, 0]]
  : [[0, -h], [0.05, -h], [0.05, -h * 0.85], [0.1, -h * 0.8], [0.12, -h * 0.62], [h * 0.45, -h * 0.5], [h * 0.62, -h * 0.28], [h * 0.75, -h * 0.2], [h * 0.75, 0], [0, 0]];

export const buildBuilding = (spec: BuildingSpec, ctx: BuildCtx) => {
  const lod = (ctx.lod ?? 1) as Lod, seed = ctx.seed ?? 1, r = rng(seedOf(spec.id, seed)), age = spec.age ?? 0;
  const root = new THREE.Group(), anchors: Anchor[] = [], built: MassBuilt[] = [];
  spec.masses.forEach((ms, mi) => {
    const mg = new THREE.Group();
    const t = ms.wallT ?? 0.3, gH = ms.groundH ?? ms.floorH, y0 = ms.y ?? 0;
    const wallTopFlat = ms.plinthH + gH + (ms.floors - 1) * ms.floorH;
    const eaveY = wallTopFlat;
    const hx = ms.w / 2, hz = ms.d / 2;
    const roofSpec: RoofSpec = { ...ms.roof, sag: (ms.roof.sag ?? 0) + (age > 0.5 ? age * 0.12 * (0.6 + r() * 0.6) : 0) };
    if (roofSpec.kind === "flat" && ms.parapetH) roofSpec.parapet = roofSpec.parapet ?? { h: ms.parapetH, coping: ms.strings ?? "mat_stone_ashlar" };
    const roof = buildRoof(roofSpec, hx, hz, eaveY, lod, r, t);
    mg.add(roof.group);
    const doors: MassBuilt["doors"] = [];
    const wk = ms.windowK ?? {};
    for (const S of SIDES) {
      const fs: FacadeSpec = (ms as Record<string, unknown>)[S.key] as FacadeSpec ?? { blank: true };
      if (fs.skip) continue;
      const frontBack = S.side === "+z" || S.side === "-z";
      const L = frontBack ? ms.w : ms.d - 2 * t, half = frontBack ? hz : hx;
      const F = new THREE.Group(); F.position.set(S.side === "+x" ? hx : S.side === "-x" ? -hx : 0, 0, S.side === "+z" ? hz : S.side === "-z" ? -hz : 0); F.rotation.y = S.rot;
      // ---- wall outline (top follows the roof) ----
      const brk = roof.wallBreaks(S.side).filter((c) => c > -L / 2 && c < L / 2);
      const topAt = (c: number) => roof.wallTop(S.side, c) ?? eaveY;
      let top: P2[];
      if (ms.crenel) {
        top = crenelTop(L + (frontBack ? 0 : 2 * t), ms.crenel.h, ms.crenel.mw, ms.crenel.gw, ms.crenel.cd).slice(2).map(([x, y]) => [Math.max(-L / 2, Math.min(L / 2, x)), y + eaveY] as P2);
      } else {
        const xs = [L / 2, ...brk.slice().sort((a, b) => b - a), -L / 2];
        top = xs.map((c) => [c, topAt(c)] as P2);
      }
      const poly: P2[] = [[-L / 2, 0], [L / 2, 0], ...top];
      // ---- openings ----
      const holes: P2[][] = [], units: THREE.Object3D[] = [], keepOut: { x0: number; x1: number; y0: number; y1: number }[] = [];
      const addHole = (h: P2[], x: number, y: number, margin: number) => { const hh = h.map(([a, b]) => [a + x, b + y] as P2); holes.push(hh); const b = bboxOf(hh); keepOut.push({ x0: b.x0 - margin, x1: b.x1 + margin, y0: b.y0 - margin, y1: b.y1 + margin }); };
      if (!fs.blank) {
        const ref = fs.win ?? fs.winGround ?? null, bayW = (ref?.w ?? 1) + 1.25, m = fs.margin ?? 0.9;
        const n = fs.bays ?? Math.max(1, Math.floor((L - 2 * m) / bayW));
        const xs = fs.xs ?? Array.from({ length: n }, (_, i) => -L / 2 + m + ((i + 0.5) * (L - 2 * m)) / n);
        const dPlaces = [...(fs.door ? [fs.door] : []), ...(fs.doors ?? [])];
        const doorBays = new Map<number, DoorPlace>();
        for (const dp of dPlaces) doorBays.set(dp.bay === "center" ? Math.floor((xs.length - 1) / 2) + (xs.length % 2 === 0 ? 0.5 : 0) : dp.bay, dp);
        for (let f = 0; f < ms.floors; f++) {
          const fy = ms.plinthH + (f === 0 ? 0 : gH + (f - 1) * ms.floorH), fh = f === 0 ? gH : ms.floorH;
          const pat = fs.pattern?.[f];
          const ws = f === 0 ? (fs.winGround !== undefined ? fs.winGround : fs.win) : f === ms.floors - 1 && fs.winTop !== undefined ? fs.winTop : fs.win;
          const bayList: { x: number; kind: string; dp?: DoorPlace }[] = xs.map((x, i) => ({ x, kind: pat ? pat[i] ?? "-" : "w" }));
          if (f === 0) for (const [b, dp] of doorBays) {
            const x = Number.isInteger(b) ? xs[b] : (xs[Math.floor(b)] + xs[Math.ceil(b)]) / 2;
            if (Number.isInteger(b)) bayList[b] = { x, kind: "d", dp }; else bayList.push({ x, kind: "d", dp });
          }
          for (const bay of bayList) {
            if (bay.kind === "-" ) continue;
            if (bay.kind === "d" && bay.dp) {
              const dp = bay.dp, du = doorUnit(dp.spec, lod, r, t);
              du.group.position.set(bay.x, fy, 0); units.push(du.group); addHole(du.hole, bay.x, fy, (dp.spec.casingW ?? 0.13) + 0.04);
              doors.push({ side: S.side, x: bay.x, y: fy, w: dp.spec.w });
              const a = local(F, [bay.x, y0 + fy, 0.2]), dir = localDir(F, [0, 0, -1]);
              const aid = `door_${mi}_${S.key}_${anchors.filter((q) => q.kind === "door").length}`;
              anchors.push({ id: aid, kind: "door", pos: a, dir, data: { width: dp.spec.w, swing: "in", hinge: "left" } });
              du.group.traverse((o) => { if (o.userData.doorLeaf) o.userData.doorLeaf.anchorId = aid; });
              if (fy > 0.08 && dp.steps !== false && y0 === 0) {
                const st = mkSteps(dp.spec.w + 0.8, fy, dp.stepsMat ?? ms.plinth ?? "mat_stone_ashlar", { landing: dp.landing ?? 0.3, cheeks: dp.cheeks, rail: dp.rail ?? null, lod });
                st.group.position.set(bay.x, 0, st.depth + (ms.plinthProj ?? 0.06)); units.push(st.group);
                anchors.push({ ...st.anchor, id: `steps_${mi}_${S.key}_${anchors.length}`, pos: local(F, [bay.x, 0, st.depth + 0.3]), dir: localDir(F, [0, 0, -1]) });
              }
              continue;
            }
            const w = bay.kind === "g" ? fs.winGround ?? ws : ws;
            if (!w) continue;
            const sill = f === 0 ? fs.sillGround ?? fs.sill ?? 0.85 : fs.sill ?? 0.85;
            const room = fh - sill - 0.32; if (room < 0.4) continue;
            const ww: WindowSpec = { ...w, h: Math.min(w.h, room) };
            const oldJ = age > 0.4 ? jit(r, 0.04 * age) : 0;
            const st: WindowState = windowState(r, wk);
            const u = windowUnit(ww, st, lod, r, t);
            u.group.position.set(bay.x + oldJ, fy + sill + oldJ * 0.5, 0); units.push(u.group); addHole(u.hole, bay.x + oldJ, fy + sill + oldJ * 0.5, (w.casing ? w.casingW ?? 0.11 : 0) + (w.shutters ? w.w / 2 + 0.08 : 0) * 0 + 0.03);
            if (w.shutters) keepOut.push({ x0: bay.x - w.w - 0.15, x1: bay.x + w.w + 0.15, y0: fy + sill - 0.05, y1: fy + sill + ww.h + 0.05 });
          }
        }
        // gable window
        if (fs.gableWin && !ms.crenel) {
          const gTop = topAt(0);
          if (gTop - eaveY > 1.4) { const gw = fs.gableWin, gh = Math.min(gw.h, (gTop - eaveY) * 0.45), u = windowUnit({ ...gw, h: gh }, windowState(r, wk), lod, r, t); const gy = eaveY + (gTop - eaveY) * 0.22; u.group.position.set(0, gy, 0); units.push(u.group); addHole(u.hole, 0, gy, 0.05); }
        }
      }
      // ---- the wall panel ----
      const u0 = frontBack ? 0 : t;
      const wall = new THREE.Mesh(panelGeo(poly, t, holes, u0), R(ms.siding ? "#cfc6b4:matte" : ms.wall)); wall.castShadow = wall.receiveShadow = true; F.add(wall);
      for (const u of units) F.add(u);
      // ---- trim ----
      const endExt = (proj: number) => (frontBack ? proj : t);
      const band = (y: number, h: number, proj: number, m: MatRef, bev = 0.015) => F.add(cbb(L + 2 * endExt(proj), h, proj + 0.01, m, 0, y + h / 2, proj / 2 - 0.005 + (frontBack ? 0 : 0.002), bev));
      if (ms.plinth && y0 === 0) band(0, ms.plinthH + 0.04, ms.plinthProj ?? 0.06, ms.plinth, 0.02);
      if (ms.strings) for (const ys of ms.stringYs ?? Array.from({ length: ms.floors - 1 }, (_, f) => ms.plinthH + gH + f * ms.floorH)) {
        const segs = cut(-L / 2 - endExt(0.05), L / 2 + endExt(0.05), keepOut.filter((k) => k.y0 < ys + 0.16 && k.y1 > ys).map((k) => [k.x0, k.x1]));
        for (const [a, b] of segs) F.add(cbb(b - a, 0.16, 0.07, ms.strings, (a + b) / 2, ys + 0.08, 0.03, 0.012));
      }
      if (ms.cornice) {
        const ch = ms.cornice.h ?? 0.4, prof = corniceProfile(ms.cornice.kind, ch), ext = frontBack ? (ch * 0.8) : t + ch * 0.8, eps = frontBack ? 0 : 0.008;
        const geo = extrude(prof.map(([z, y]) => [z + eps, y - eps] as P2), L + 2 * ext, 0); geo.rotateY(-Math.PI / 2);
        const cm = new THREE.Mesh(geo, R(ms.cornice.mat)); cm.position.y = (ms.crenel ? eaveY : eaveY) - 0.001; cm.castShadow = cm.receiveShadow = true; F.add(cm);
        if (ms.cornice.kind === "dentil" && lod === 0) for (let x = -L / 2 - ext + 0.1; x < L / 2 + ext - 0.05; x += 0.2) F.add(cb(0.09, 0.1, 0.1, ms.cornice.mat, x, eaveY - ch * 0.82 - 0.05, 0.05 + eps));
      }
      if (ms.quoins && frontBack) {
        const qh = 0.3, top0 = ms.crenel ? eaveY : eaveY - (ms.cornice ? ms.cornice.h ?? 0.4 : 0);
        for (let k = 0, y = (ms.plinth ? ms.plinthH + 0.04 : 0); y + qh <= top0 + 0.01; k++, y += qh) {
          const a = k % 2 ? 0.55 : 0.32, b = k % 2 ? 0.32 : 0.55;
          for (const sx of [-1, 1]) {
            F.add(cbb(a + 0.035, qh - 0.03, 0.04, ms.quoins, sx * (L / 2 - a / 2 + 0.0175), y + qh / 2, 0.02, lod === 0 ? 0.012 : 0));
            F.add(cbb(0.04, qh - 0.03, b, ms.quoins, sx * (L / 2 + 0.02), y + qh / 2, -b / 2 - 0.002, lod === 0 ? 0.012 : 0));
          }
        }
      }
      // lap siding (real overlapping boards) / board-and-batten, cut around openings and clipped by the wall outline
      if (ms.siding && lod < 2) {
        const sm = ms.siding.mat, ko = keepOut.map((k) => ({ ...k, x0: k.x0 - 0.01, x1: k.x1 + 0.01 }));
        const ybot = y0 === 0 ? (ms.plinth ? ms.plinthH + 0.04 : 0.05) : 0;
        if (ms.siding.kind === "lap") {
          const bh = 0.19;
          for (let y = ybot; y < 60; y += bh - 0.025) {
            const s = clipLine(poly, [0, y + bh - 0.02], [1, 0]); if (!s) break;
            const s2 = clipLine(poly, [0, y + 0.02], [1, 0]); if (!s2) break;
            const a = Math.max(s[0][0], s2[0][0]), b = Math.min(s[1][0], s2[1][0]);
            for (const [p, q] of cut(a - (frontBack ? 0 : 0), b, ko.filter((k) => k.y0 < y + bh && k.y1 > y).map((k) => [k.x0, k.x1]))) {
              const bd = cb(q - p, bh, 0.022, sm, (p + q) / 2, y + bh / 2, 0.016, -0.07); F.add(bd);
            }
          }
        } else {
          F.add(new THREE.Mesh(panelGeo(poly, 0.012, holes, u0).translate(0, 0, 0.012), R(sm)));
          for (let x = -L / 2 + 0.2; x < L / 2 - 0.1; x += 0.42) {
            const s = clipLine(poly, [x, 0], [0, 1]); if (!s) continue;
            for (const [p, q] of cut(Math.max(ybot, s[0][1]), s[1][1] - 0.02, ko.filter((k) => k.x0 < x + 0.04 && k.x1 > x - 0.04).map((k) => [k.y0, k.y1]))) F.add(cb(0.07, q - p, 0.025, sm, x, (p + q) / 2, 0.03));
          }
        }
        if (ms.siding.corner && frontBack) for (const sx of [-1, 1]) {
          const ch = topAt(sx * L / 2) - ybot;
          F.add(cb(0.15, ch, 0.05, ms.siding.corner, sx * (L / 2 - 0.06), ybot + ch / 2, 0.035), cb(0.05, ch, 0.17, ms.siding.corner, sx * (L / 2 + 0.035), ybot + ch / 2, -0.07));
        }
      }
      // half-timbering: sole/head rails per floor, posts beside openings and every ~1.1 m, braces in free bays
      if (ms.halfTimber && lod < 2) {
        const tm = ms.halfTimber, tw = 0.17, zt = 0.02;
        const floorsY = [y0 === 0 ? ms.plinthH : 0, ...Array.from({ length: ms.floors }, (_, f) => ms.plinthH + gH + f * ms.floorH)];
        const xsP = new Set<number>([-L / 2 + tw / 2, L / 2 - tw / 2]);
        for (const k of keepOut) { xsP.add(+(k.x0 - tw / 2 + 0.03).toFixed(3)); xsP.add(+(k.x1 + tw / 2 - 0.03).toFixed(3)); }
        const sorted = [...xsP].sort((a, b) => a - b), posts: number[] = [];
        for (const x of sorted) { if (posts.length && x - posts[posts.length - 1] < 0.45) continue; posts.push(x); }
        const all: number[] = [];
        for (let i = 0; i < posts.length; i++) { all.push(posts[i]); if (i < posts.length - 1) { const gap = posts[i + 1] - posts[i], n = Math.floor(gap / 1.1); for (let j = 1; j < n; j++) all.push(posts[i] + (gap * j) / n); } }
        for (let fi = 0; fi < floorsY.length - 1; fi++) {
          const ya = floorsY[fi], yb = Math.min(floorsY[fi + 1], eaveY);
          for (const yr of [ya + tw / 2, yb - tw / 2]) for (const [p, q] of cut(-L / 2, L / 2, keepOut.filter((k) => k.y0 < yr + tw / 2 && k.y1 > yr - tw / 2).map((k) => [k.x0 + 0.03, k.x1 - 0.03]))) F.add(cb(q - p, tw, 0.05, tm, (p + q) / 2, yr, zt + jit(r, 0.004)));
          for (const x of all) for (const [p, q] of cut(ya + tw, yb - tw, keepOut.filter((k) => k.x0 + 0.03 < x + tw / 2 && k.x1 - 0.03 > x - tw / 2).map((k) => [k.y0, k.y1]))) F.add(cb(tw * (0.85 + r() * 0.2), q - p, 0.05, tm, x, (p + q) / 2, zt));
          // braces in bays free of openings
          for (let i = 0; i < all.length - 1; i++) {
            const xa = all[i] + tw / 2, xb = all[i + 1] - tw / 2;
            if (xb - xa < 0.5 || keepOut.some((k) => k.x1 > xa && k.x0 < xb && k.y1 > ya && k.y0 < yb)) continue;
            const pat = (i + fi) % 3;
            if (pat === 0) F.add(beam([xa, ya + tw, zt], [xb, yb - tw, zt], tw * 0.85, 0.05, tm, [0, 0, 1]));
            else if (pat === 1) F.add(beam([xb, ya + tw, zt], [xa, yb - tw, zt], tw * 0.85, 0.05, tm, [0, 0, 1]));
            else { F.add(beam([xa, ya + tw, zt], [xb, yb - tw, zt], tw * 0.7, 0.05, tm, [0, 0, 1])); F.add(beam([xb, ya + tw, zt], [xa, yb - tw, zt], tw * 0.7, 0.045, tm, [0, 0, 1])); }
          }
        }
        // gable: king post + two struts
        const gT = topAt(0);
        if (gT - eaveY > 1) { F.add(cb(tw, gT - eaveY - 0.1, 0.05, tm, 0, (eaveY + gT) / 2, zt)); for (const sx of [-1, 1]) F.add(beam([sx * 0.1, eaveY + 0.1, zt], [sx * L * 0.3, eaveY + (gT - eaveY) * 0.25, zt], tw * 0.8, 0.05, tm, [0, 0, 1])); }
      }
      mg.add(F);
    }
    // ---- chimneys ----
    for (const c of ms.chimneys ?? []) {
      const cw = c.w ?? 0.7, cd = c.d ?? 0.55, top = roof.ridgeY + (c.above ?? 0.9);
      const base = c.external ? 0 : Math.max(0, roof.heightAt(c.x, c.z) - 0.6);
      mg.add(mkChimney(c.x, c.z, base, top, cw, cd, c.mat ?? "mat_brick_red", lod, r, { shoulders: c.external, capMat: c.external ? undefined : "mat_stone_ashlar" }));
    }
    // ---- dormers ----
    for (const dm of ms.dormers ?? []) for (const x of dm.xs) {
      const dw = dm.w ?? dm.win.w + 0.6, dh = dm.h ?? dm.win.h + 0.6, sz = dm.side === "front" ? 1 : -1;
      const zf = hz - 0.25, ys = roof.heightAt(x, sz * zf) - 0.15, D = 2.2;
      const G = new THREE.Group(); G.position.set(x, ys, sz * zf); G.rotation.y = sz > 0 ? 0 : Math.PI;
      const dr = buildRoof({ kind: "gable", pitch: 45, overhang: 0.12, gableOverhang: 0.12, thick: 0.1, mat: ms.roof.mat, soffit: ms.roof.soffit, fascia: ms.roof.fascia, along: "z", ridge: "box", ...dm.roof }, dw / 2, D / 2, dh, lod, r, 0.12);
      dr.group.position.z = -D / 2; G.add(dr.group);
      const top: P2[] = [[dw / 2, dh], ...[0.6, 0.3, 0, -0.3, -0.6].map((k) => [k * dw / 1.2 * 0.833, dr.wallTop("+z", k * dw / 1.2 * 0.833) ?? dh] as P2), [-dw / 2, dh]];
      const u = windowUnit(dm.win, windowState(r, wk), lod, r, 0.12); u.group.position.set(0, 0.35, 0);
      G.add(new THREE.Mesh(panelGeo([[-dw / 2, 0], [dw / 2, 0], ...top], 0.12, [u.hole.map(([a, b]) => [a, b + 0.35] as P2)]), R(dm.wall ?? ms.siding?.mat ?? ms.wall)), u.group);
      for (const sx of [-1, 1]) G.add(cb(0.12, dh, D, dm.wall ?? ms.siding?.mat ?? ms.wall, sx * (dw / 2 - 0.06), dh / 2, -D / 2));
      mg.add(G);
    }
    // ---- age: lean ----
    let out: THREE.Object3D = mg;
    const ln = ms.lean ?? (age > 0.5 ? age * 0.012 : 0);
    if (ln) out = lean(mg, jit(r, ln), jit(r, ln * 0.6));
    const holder = new THREE.Group(); holder.position.set(ms.x ?? 0, y0, ms.z ?? 0); holder.add(out); root.add(holder);
    // anchors were recorded in facade-local coordinates -> mass coordinates
    for (const a of anchors) if (!(a as { _done?: boolean })._done) { a.pos = [a.pos[0] + (ms.x ?? 0), a.pos[1], a.pos[2] + (ms.z ?? 0)]; (a as { _done?: boolean })._done = true; }
    built.push({ spec: ms, roof, eaveY, hx, hz, doors });
  });
  for (const a of anchors) delete (a as { _done?: boolean })._done;
  spec.extras?.({ root, r, lod, anchors, masses: built, seed, params: ctx.params ?? {} });
  // openable door leaves: pulled out before merging, re-attached as live hinge groups (userData.keep) with setOpen(k)
  root.updateMatrixWorld(true);
  const leaves: { o: THREE.Object3D; m: THREE.Matrix4 }[] = [];
  root.traverse((o) => { if (o.userData.doorLeaf?.anchorId) leaves.push({ o, m: o.matrixWorld.clone() }); });
  for (const l of leaves) l.o.parent?.remove(l.o);
  const merged = mergeByMaterial(root);
  merged.userData.anchors = anchors;
  const doors: { id: string; anchorId: string; hinge: V3; width: number; handle: V3; setOpen: (k: number) => void }[] = [];
  for (const { o, m } of leaves) {
    const d = o.userData.doorLeaf as { leaf: number; sign: number; width: number; handle: V3; anchorId: string };
    const g = new THREE.Group(); m.decompose(g.position, g.quaternion, g.scale);
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
    const leafM = mergeByMaterial(o); g.add(leafM);
    g.userData.keep = true; g.traverse((c) => { c.userData.keep = true; });
    const base = g.quaternion.clone(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    g.updateMatrixWorld(true);
    const hv = new THREE.Vector3(...d.handle).applyMatrix4(g.matrixWorld);
    const setOpen = (k: number) => { g.quaternion.copy(base).multiply(q.setFromAxisAngle(Y, d.sign * Math.max(0, Math.min(1, k)) * THREE.MathUtils.degToRad(95))); g.updateMatrixWorld(true); };
    merged.add(g);
    doors.push({ id: `${d.anchorId}_leaf${d.leaf}`, anchorId: d.anchorId, hinge: [+g.position.x.toFixed(3), +g.position.y.toFixed(3), +g.position.z.toFixed(3)], width: +d.width.toFixed(3), handle: [+hv.x.toFixed(3), +hv.y.toFixed(3), +hv.z.toFixed(3)], setOpen });
  }
  merged.userData.doors = doors;
  merged.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return merged;
};

// facade-local point -> mass-local point (facade group transform only: position + rotation about y)
const local = (F: THREE.Object3D, p: V3): V3 => { const v = new THREE.Vector3(...p).applyAxisAngle(new THREE.Vector3(0, 1, 0), F.rotation.y).add(F.position); return [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)]; };
const localDir = (F: THREE.Object3D, d: V3): V3 => { const v = new THREE.Vector3(...d).applyAxisAngle(new THREE.Vector3(0, 1, 0), F.rotation.y); return [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)]; };

/** anchors of a spec without building geometry (for registry metadata); seed-independent */
export const anchorsOf = (spec: BuildingSpec): Anchor[] => {
  (globalThis as { __ARCH_ANCHOR_ONLY?: boolean }).__ARCH_ANCHOR_ONLY = true;
  try { return (buildBuilding(spec, { seed: 1, lod: 2 }).userData.anchors as Anchor[]) ?? []; }
  finally { (globalThis as { __ARCH_ANCHOR_ONLY?: boolean }).__ARCH_ANCHOR_ONLY = false; }
};
export { cb, cbb, beam, slab, R };
