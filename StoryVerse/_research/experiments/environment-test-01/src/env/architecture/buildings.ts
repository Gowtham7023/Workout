// Building prototypes (Phase 11D): each is a BuildingSpec for the composer plus period-specific extras. Periods differ
// structurally (proportions, roof form, openings, ornament), not by retexturing. ctx.params can override the main
// materials / colours: { wall, roof, trim, accent }.
import * as THREE from "three";
import { register } from "../core/registry";
import type { MeshEntry, BuildCtx, Anchor } from "../core/types";
import { buildBuilding, anchorsOf, type BuildingSpec, type Extra } from "./composer";
import { type MatRef, type P2, cb, cbb, beam, rod, slab, R, jit, libIds } from "./kit";
import type { WindowSpec } from "./components/openings";
import { windowUnit, windowState, doorUnit } from "./components/openings";
import { buildRoof, coneRoof } from "./components/roofs";
import { column, railing, steps, chimney, stack, awning, signBoard, cupola, roundTower, crenelTop } from "./components/parts";
import { porch, balcony } from "./components/porch";
import { M } from "../core/geom";

type Params = { wall?: MatRef; roof?: MatRef; trim?: MatRef; accent?: MatRef };
type Def = Omit<MeshEntry, "kind" | "build" | "category" | "source" | "anchors"> & { spec: (p: Params) => BuildingSpec };
const P = (ctx: BuildCtx) => (ctx.params ?? {}) as Params;
export const BUILDINGS: Record<string, (p: Params) => BuildingSpec> = {};
const reg = (d: Def) => {
  const { spec, ...meta } = d;
  BUILDINGS[d.id] = spec;
  let cache: Anchor[] | null = null;
  const e = { kind: "mesh", category: "building", source: "original", prototype: true, ...meta, build: (ctx: BuildCtx) => buildBuilding(spec(P(ctx)), ctx) } as MeshEntry;
  Object.defineProperty(e, "anchors", { get: () => (cache ??= anchorsOf(spec({}))), enumerable: true, configurable: true });
  register(e);
};
/** add a group positioned on a mass facade (front = +z) */
const onFront = (x: Extra, o: THREE.Object3D, mi = 0) => { const m = x.masses[mi]; o.position.z += (m.spec.z ?? 0) + m.hz; o.position.x += m.spec.x ?? 0; x.root.add(o); return o; };

const CREAM = "#e8dfc9:paint", WHITE = "#ece6d8:paint", DARK = "#2e2a2c:metal";

// ======================= 1. Victorian brick school with bell cupola =======================
reg({
  id: "bld_victorian_school_01", name: "Victorian brick school (central gabled entrance bay, bell cupola)",
  tags: ["school", "brick", "victorian", "two_storey", "cupola", "sash_windows", "campus"], periods: ["victorian", "early20c"], regions: ["western_europe", "north_america"], settings: ["school", "urban", "suburban"],
  size: [23.3, 18.5, 17.7], materials: libIds("mat_brick_red", "mat_stone_ashlar", "mat_roof_slate", "mat_metal_brass", "mat_glass_clear", "mat_wood_walnut"),
  notes: "Segmental-head 2/2 sashes with stone voussoirs and sills, stone quoins + string course, bracketed eaves, hip roof with a front-gabled entrance bay, oculus in the gable, bell cupola with weather vane.",
  spec: (p) => {
    const brick = p.wall ?? "mat_brick_red", stone = "mat_stone_ashlar", slate = p.roof ?? "mat_roof_slate", trim = p.trim ?? CREAM;
    const win: WindowSpec = { type: "sash", w: 1.15, h: 2.45, shape: "segmental", rise: 0.22, cols: 2, rows: 1, frame: WHITE, sill: stone, head: "voussoir", headMat: stone, reveal: 0.16 };
    const roofB = { soffit: trim, fascia: trim, gutters: true, brackets: trim, ridge: "box" as const, ridgeMat: "#5a5f66:metal" };
    return {
      id: "bld_victorian_school_01", age: 0.15,
      masses: [
        { w: 22, d: 12, floors: 2, groundH: 4.0, floorH: 3.7, plinthH: 0.9, wall: brick, wallT: 0.42, plinth: stone, plinthProj: 0.08, quoins: stone, strings: stone, cornice: { mat: trim, kind: "frieze", h: 0.35 },
          roof: { kind: "hip", pitch: 38, overhang: 0.55, thick: 0.2, mat: slate, ...roofB },
          front: { xs: [-9.4, -7.0, -4.75, 4.75, 7.0, 9.4], win }, back: { bays: 7, win }, left: { bays: 4, win }, right: { bays: 4, win },
          chimneys: [{ x: -7.5, z: -2.5, w: 0.9, d: 0.6, mat: brick }, { x: 7.5, z: -2.5, w: 0.9, d: 0.6, mat: brick }] },
        { z: 6.6, w: 7, d: 4.6, floors: 2, groundH: 4.0, floorH: 3.7, plinthH: 0.9, wall: brick, wallT: 0.42, plinth: stone, plinthProj: 0.08, quoins: stone, strings: stone, cornice: { mat: trim, kind: "frieze", h: 0.35 },
          roof: { kind: "gable", along: "z", pitch: 44, overhang: 0.5, gableOverhang: 0.35, thick: 0.2, mat: slate, ...roofB, brackets: null, bargeboard: trim, finial: DARK },
          front: { xs: [-2.0, 0, 2.0], pattern: ["-d-", "www"], win: { ...win, w: 1.0 }, door: { bay: 1, spec: { type: "double", w: 1.8, h: 2.55, shape: "round", transom: 0.75, leaf: "#2f4a3c:paint", frame: WHITE, head: "voussoir", headMat: stone, reveal: 0.3 }, cheeks: stone, rail: "iron", landing: 0.6 },
            gableWin: { type: "fixed", shape: "circle", w: 1.3, h: 1.3, cols: 2, rows: 2, frame: WHITE, sill: null, head: "voussoir", headMat: stone } },
          left: { bays: 1, win: { ...win, w: 1.0 } }, right: { bays: 1, win: { ...win, w: 1.0 } }, back: { skip: true } },
      ],
      extras: (x) => {
        const m = x.masses[0], y = m.roof.heightAt(0, 0) - 0.5;
        const c = cupola(2.2, 3.6, WHITE, slate, trim, x.lod); c.position.set(0, y, -0.4); x.root.add(c);
      },
    };
  },
});

// ======================= 2. White clapboard farmhouse / dormitory with deep porch =======================
reg({
  id: "bld_clapboard_farmhouse_01", name: "White clapboard farmhouse / dormitory (real lap siding, deep porch, dormers)",
  tags: ["house", "dormitory", "clapboard", "porch", "dormers", "shutters", "rural", "campus"], periods: ["victorian", "early20c", "midcentury"], regions: ["north_america"], settings: ["rural", "suburban", "school"],
  size: [16.7, 11.7, 13.7], materials: libIds("mat_wood_painted_white", "mat_roof_slate", "mat_brick_red", "mat_wood_oak_planks", "mat_glass_clear", "mat_metal_brass", "mat_stone_ashlar"),
  notes: "Overlapping lap boards cut around every opening, corner boards, 6/6 sashes with casings and louvred shutters (seeded open/half/closed), deep porch with turned posts, balustrade, beadboard ceiling, brackets and centre steps; gable dormers.",
  spec: (p) => {
    const trim = p.trim ?? WHITE, sh = p.accent ?? "#3f5a46:paint";
    const win: WindowSpec = { type: "sash", w: 1.0, h: 1.75, cols: 3, rows: 2, frame: trim, sill: trim, casing: trim, casingW: 0.11, shutters: { mat: sh, louvred: true }, head: "hood", headMat: trim, reveal: 0.06 };
    return {
      id: "bld_clapboard_farmhouse_01", age: 0.2,
      masses: [{ w: 16, d: 9, floors: 2, groundH: 3.0, floorH: 2.9, plinthH: 0.7, wall: p.wall ?? "mat_wood_painted_white", wallT: 0.16, siding: { kind: "lap", mat: p.wall ?? "mat_wood_painted_white", corner: trim },
        plinth: "mat_brick_red", plinthProj: 0.04, cornice: { mat: trim, kind: "frieze", h: 0.32 },
        roof: { kind: "gable", pitch: 38, overhang: 0.45, gableOverhang: 0.3, thick: 0.16, mat: p.roof ?? "mat_roof_slate", soffit: trim, fascia: trim, gutters: true, bargeboard: trim, ridge: "box" },
        front: { bays: 5, win, door: { bay: 2, spec: { type: "panel", w: 1.05, h: 2.2, transom: 0.4, leaf: "#7a3a2e:paint", frame: trim, casing: trim, reveal: 0.08 }, steps: false } },
        back: { bays: 5, win }, left: { bays: 2, win, gableWin: { ...win, w: 0.8, h: 1.1, shutters: null } }, right: { bays: 2, win, gableWin: { ...win, w: 0.8, h: 1.1, shutters: null } },
        dormers: [{ side: "front", xs: [-4.2, 4.2], win: { type: "sash", w: 0.85, h: 1.1, cols: 2, rows: 1, frame: trim, sill: trim, casing: trim, reveal: 0.05 }, wall: p.wall ?? "mat_wood_painted_white" }],
        chimneys: [{ x: -6.6, z: 0, mat: "mat_brick_red" }, { x: 6.6, z: 0, mat: "mat_brick_red" }] }],
      extras: (x) => {
        const pr = porch({ w: 12.4, depth: 2.9, floorY: 0.7, eaveY: 3.55, post: "turned", postDia: 0.22, postMat: trim, rail: "baluster", railMat: trim, deckMat: "mat_wood_oak_planks", skirt: trim, roofMat: p.roof ?? "mat_roof_slate", fascia: trim, ceiling: "mat_wood_painted_white", stepsX: [0], stepsW: 2.2, brackets: trim }, x.lod, x.r);
        onFront(x, pr.group); for (const a of pr.anchors) x.anchors.push({ ...a, pos: [a.pos[0], a.pos[1], a.pos[2] + 4.5] });
      },
    };
  },
});

// ======================= 3. Medieval timber-framed cottage with thatch =======================
reg({
  id: "bld_medieval_cottage_01", name: "Medieval timber-framed cottage (jettied upper floor, thatch, leaded casements)",
  tags: ["cottage", "medieval", "half_timbered", "thatch", "jetty", "village", "rural"], periods: ["medieval", "renaissance"], regions: ["western_europe"], settings: ["rural", "urban"],
  size: [9.8, 9.9, 7.7], materials: libIds("mat_plaster_white_lime", "mat_roof_thatch", "mat_stone_rubble", "mat_wood_oak_planks", "mat_glass_clear", "mat_stone_ashlar", "mat_metal_brass"),
  notes: "Ground storey on a rubble plinth, upper storey jettied 0.45 m on joist ends, posts/rails/braces cut around openings, thick thatch with a rounded ridge, external stone chimney with shoulders, leaded diamond-pane casements; old: lean + sagging ridge.",
  spec: (p) => {
    const oak = p.trim ?? "#4a3426:paint", plaster = p.wall ?? "mat_plaster_white_lime";
    const win: WindowSpec = { type: "leaded", w: 0.85, h: 1.0, cols: 1, rows: 1, leaves: 2, frame: "#5a4030:paint", sill: "mat_wood_oak_planks", reveal: 0.06 };
    return {
      id: "bld_medieval_cottage_01", age: 0.8,
      masses: [
        { w: 8, d: 5.6, floors: 1, groundH: 2.45, floorH: 2.45, plinthH: 0.35, wall: plaster, wallT: 0.25, halfTimber: oak, plinth: "mat_stone_rubble", plinthProj: 0.07, roof: { kind: "none", pitch: 0, overhang: 0, mat: "mat_roof_thatch" },
          front: { xs: [-2.6, -0.3, 2.4], pattern: ["wdw"], win, door: { bay: 1, spec: { type: "plank", w: 0.98, h: 2.15, shape: "tudor", rise: 0.35, leaf: "mat_wood_oak_planks", frame: oak, reveal: 0.08 } } },
          back: { bays: 2, win }, left: { bays: 1, win }, right: { blank: true } },
        { y: 2.8, w: 8.0, d: 6.5, floors: 1, groundH: 2.3, floorH: 2.3, plinthH: 0, wall: plaster, wallT: 0.22, halfTimber: oak,
          roof: { kind: "gable", pitch: 52, overhang: 0.6, gableOverhang: 0.45, thick: 0.38, mat: p.roof ?? "mat_roof_thatch", soffit: "mat_roof_thatch", fascia: "mat_roof_thatch", ridge: "thatch", ridgeMat: "mat_roof_thatch" },
          front: { xs: [-2.4, 0.6, 2.6], win }, back: { bays: 2, win }, left: { bays: 1, win: { ...win, w: 0.7 } }, right: { blank: true } },
      ],
      extras: (x) => {
        // joist ends under the jetty + soffit boards
        for (const sz of [1, -1]) for (let xx = -3.8; xx <= 3.81; xx += 0.42) x.root.add(cb(0.13, 0.15, 0.55, oak, xx, 2.72, sz * (2.8 + 0.2)));
        for (const sz of [1, -1]) x.root.add(cb(8.0, 0.06, 0.5, "mat_wood_oak_planks", 0, 2.66, sz * 3.0));
        x.root.add(cb(8.06, 0.14, 0.16, oak, 0, 2.86, 3.18), cb(8.06, 0.14, 0.16, oak, 0, 2.86, -3.18));
        // external gable chimney on the right
        x.root.add(chimney(4.45, 0.4, 0, x.masses[1].roof.ridgeY + 1.1, 0.8, 0.7, "mat_stone_rubble", x.lod, x.r, { shoulders: true, pots: 1 }));
        // door hood (small thatch canopy on brackets)
        const h = new THREE.Group(); h.add(cbb(1.6, 0.22, 0.75, "mat_roof_thatch", 0, 2.78, 0.38, 0.08, -0.25)); h.position.x = -0.3; onFront(x, h);
      },
    };
  },
});

// ======================= 4. Stone castle keep =======================
reg({
  id: "bld_castle_keep_01", name: "Stone castle keep (crenellations, machicolation corbels, corner turrets with cones)",
  tags: ["castle", "keep", "tower", "medieval", "stone", "crenellated", "fortress", "palace"], periods: ["medieval"], regions: ["western_europe"], settings: ["military", "palace", "mountain", "rural"],
  size: [13.9, 21.5, 13.9], materials: libIds("mat_stone_ashlar", "mat_stone_rubble", "mat_roof_slate", "mat_wood_oak_planks", "mat_glass_clear", "mat_wood_walnut", "mat_fabric_canvas"),
  notes: "0.8 m walls (deep reveals), round-arched studded door with voussoirs, arrow slits, leaded windows, corbelled machicolation under crenels, four faceted round turrets with slate cones and finials, hanging banners.",
  spec: (p) => {
    const st = p.wall ?? "mat_stone_ashlar";
    const win: WindowSpec = { type: "leaded", w: 0.75, h: 1.45, shape: "round", cols: 1, rows: 1, leaves: 1, frame: "#4a3a30:paint", sill: "mat_stone_ashlar", head: "voussoir", headMat: "mat_stone_rubble", reveal: 0.35 };
    const slit: WindowSpec = { type: "slit", w: 0.16, h: 1.15, frame: st, sill: null };
    return {
      id: "bld_castle_keep_01", age: 0.4,
      masses: [{ w: 10, d: 10, floors: 3, groundH: 4.6, floorH: 4.1, plinthH: 0.5, wall: st, wallT: 0.8, plinth: "mat_stone_rubble", plinthProj: 0.3, strings: "mat_stone_rubble", stringYs: [13.2],
        roof: { kind: "flat", pitch: 0, overhang: 0, mat: "mat_stone_flagstone" }, crenel: { h: 1.4, mw: 0.9, gw: 0.6, cd: 0.75 },
        front: { bays: 3, winGround: slit, win, door: { bay: 1, spec: { type: "castle", w: 1.6, h: 2.7, shape: "round", leaf: "mat_wood_oak_planks", frame: "mat_wood_walnut", head: "voussoir", headMat: "mat_stone_rubble", reveal: 0.55 }, stepsMat: "mat_stone_rubble" } },
        back: { bays: 2, winGround: slit, win }, left: { bays: 2, winGround: slit, win }, right: { bays: 2, winGround: slit, win } }],
      extras: (x) => {
        const m = x.masses[0], top = m.eaveY;
        // machicolation corbels under the crenels
        if (x.lod < 2) for (const [rot, L] of [[0, 10], [Math.PI / 2, 10], [Math.PI, 10], [-Math.PI / 2, 10]] as const) {
          const g = new THREE.Group();
          for (let xx = -L / 2 + 1.9; xx <= L / 2 - 1.85; xx += 0.75) { g.add(cbb(0.3, 0.3, 0.28, "mat_stone_rubble", xx, top - 0.45, 0.14, 0.02), cbb(0.3, 0.25, 0.16, "mat_stone_rubble", xx, top - 0.72, 0.08, 0.02)); }
          g.position.set(Math.sin(rot) * 5, 0, Math.cos(rot) * 5); g.rotation.y = rot; x.root.add(g);
        }
        // corner turrets
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const t = roundTower(1.6, top + 2.6, st, x.lod, { slits: [3, 8.5, 14], batter: 0.25 }); t.position.set(sx * 5, 0, sz * 5); x.root.add(t);
          const cr = new THREE.Group(); // corbelled ring under the cone
          cr.add(M(new THREE.CylinderGeometry(1.85, 1.6, 0.5, 20), R("mat_stone_rubble")));
          cr.position.set(sx * 5, top + 2.35, sz * 5); x.root.add(cr);
          const c = coneRoof(1.75, 4.6, top + 2.55, "mat_roof_slate", { overhang: 0.2, finial: DARK }); c.position.x = sx * 5; c.position.z = sz * 5; x.root.add(c);
        }
        // banners on the front wall
        for (const bx of [-2.6, 2.6]) {
          const b = new THREE.Group();
          b.add(slab([[-0.55, 0], [0.55, 0], [0.55, -3.2], [0, -3.6], [-0.55, -3.2]], 0.03, "#8c2f2e:fabric", 0));
          b.add(slab([[-0.2, -0.9], [0.2, -0.9], [0.2, -2.2], [-0.2, -2.2]], 0.035, "#c9a24a:fabric", 0.005));
          b.add(rod([-0.7, 0.05, 0.02], [0.7, 0.05, 0.02], 0.03, DARK));
          b.position.set(bx, 12.2, 5.06); x.root.add(b);
        }
      },
    };
  },
});

// ======================= 5. Mediterranean stucco house =======================
reg({
  id: "bld_mediterranean_house_01", name: "Mediterranean stucco house (clay tile hip roof, rafter tails, iron balcony)",
  tags: ["house", "mediterranean", "stucco", "clay_tile", "balcony", "shutters", "villa", "coastal"], periods: ["renaissance", "early20c", "timeless"], regions: ["mediterranean"], settings: ["coastal", "urban", "rural"],
  size: [12.4, 9.4, 9.8], materials: libIds("mat_stucco_ochre", "mat_roof_clay", "mat_stone_ashlar", "mat_wood_walnut", "mat_glass_clear", "mat_metal_brass"),
  notes: "Thick walls (0.45 m) with deep reveals, low clay hip roof with exposed rafter tails, louvred teal shutters, round-arched French doors on the ground floor, wrought-iron balcony on brackets.",
  spec: (p) => {
    const sh = p.accent ?? "#4f7a82:paint", fr = "#e9e2d2:paint";
    const win: WindowSpec = { type: "casement", w: 0.95, h: 1.55, cols: 1, rows: 3, leaves: 2, frame: fr, sill: "mat_stone_ashlar", shutters: { mat: sh, louvred: true }, reveal: 0.22 };
    const french: WindowSpec = { type: "casement", w: 1.15, h: 2.3, shape: "round", cols: 1, rows: 4, leaves: 2, frame: fr, sill: "mat_stone_ashlar", head: "keystone", headMat: "mat_stone_ashlar", reveal: 0.22 };
    return {
      id: "bld_mediterranean_house_01", age: 0.35,
      masses: [{ w: 11, d: 8, floors: 2, groundH: 3.2, floorH: 3.0, plinthH: 0.3, wall: p.wall ?? "mat_stucco_ochre", wallT: 0.45, plinth: "mat_stone_ashlar", plinthProj: 0.05, strings: "#e3d2ac:paint",
        roof: { kind: "hip", pitch: 22, overhang: 0.65, thick: 0.14, mat: p.roof ?? "mat_roof_clay", soffit: "mat_wood_walnut", fascia: "mat_wood_walnut", rafterTails: true, ridge: "round" },
        front: { bays: 4, winGround: french, sillGround: 0.05, win: { ...win, h: 2.1, rows: 4 }, sill: 0.15, door: { bay: 1.5, spec: { type: "panel", w: 1.15, h: 2.35, shape: "round", leaf: "#6a4a32:paint", frame: fr, head: "keystone", headMat: "mat_stone_ashlar", reveal: 0.25 } } },
        back: { bays: 3, win }, left: { bays: 2, win }, right: { bays: 2, win },
        chimneys: [{ x: 3.2, z: -2.0, w: 0.75, d: 0.6, mat: p.wall ?? "mat_stucco_ochre", above: 0.6 }] }],
      extras: (x) => {
        const b = balcony(6.4, 1.05, "mat_stone_ashlar", "iron", DARK, x.lod, "mat_stone_ashlar"); b.position.y = 0.3 + 3.2 + 0.05; onFront(x, b);
      },
    };
  },
});

// ======================= 6. Industrial sawtooth factory with chimney stack =======================
reg({
  id: "bld_factory_sawtooth_01", name: "Industrial brick factory (sawtooth north-light roof, multi-pane steel windows, chimney stack)",
  tags: ["factory", "industrial", "brick", "sawtooth", "workshop", "chimney", "mill"], periods: ["industrial", "victorian", "early20c"], regions: ["western_europe", "north_america"], settings: ["industrial", "urban"],
  size: [20.5, 22.6, 19.5], materials: libIds("mat_brick_red", "mat_brick_yellow_flemish", "mat_roof_slate", "mat_concrete_cast", "mat_glass_clear", "mat_stone_ashlar"),
  notes: "Brick piers between bays, segmental-arched 4x6-pane steel windows (one pivot pane open), sliding braced loading door, sawtooth roof with glazed north lights (side walls follow the teeth), stepped corbel table, painted sign board, tapered round stack.",
  spec: (p) => {
    const brick = p.wall ?? "mat_brick_red", steel = "#3c4a4e:enamel";
    const win: WindowSpec = { type: "industrial", w: 2.4, h: 3.4, shape: "segmental", rise: 0.3, cols: 4, rows: 6, frame: steel, sill: "mat_stone_ashlar", head: "voussoir", headMat: "mat_brick_yellow_flemish", reveal: 0.2 };
    return {
      id: "bld_factory_sawtooth_01", age: 0.45,
      masses: [{ w: 20, d: 16, floors: 1, groundH: 5.8, floorH: 5.8, plinthH: 0.3, wall: brick, wallT: 0.45, plinth: "mat_concrete_cast", plinthProj: 0.06, strings: "mat_brick_yellow_flemish", stringYs: [5.4],
        roof: { kind: "sawtooth", pitch: 24, teeth: 4, overhang: 0, gableOverhang: 0.15, thick: 0.18, mat: p.roof ?? "mat_roof_slate" },
        front: { xs: [-7.5, -3.6, 3.6, 7.5], win, door: { bay: 1.5, spec: { type: "barn", w: 3.4, h: 3.7, leaf: "#6b4a3a:paint", frame: "#d9cfb8:paint" }, steps: false } },
        back: { bays: 4, win }, left: { bays: 4, win: { ...win, w: 2.0 } }, right: { bays: 4, win: { ...win, w: 2.0 } }, windowK: { open: 0.35, curtains: 0, dark: 0.15 } }],
      extras: (x) => {
        // brick piers between bays + corbel table
        for (const [rot, L, off, xs] of [[0, 20, 8, [-9.6, -5.55, 5.55, 9.6]], [Math.PI, 20, 8, [-9.6, -5, 0, 5, 9.6]], [Math.PI / 2, 16, 10, [-7.6, -3.8, 0, 3.8, 7.6]], [-Math.PI / 2, 16, 10, [-7.6, -3.8, 0, 3.8, 7.6]]] as const) {
          const g = new THREE.Group();
          for (const px of xs) g.add(cbb(0.55, 5.6, 0.16, brick, px, 0.3 + 2.8, 0.08, 0.02));
          if (x.lod < 2) for (let k = 0; k < 2; k++) g.add(cb(L + 0.1 + k * 0.1, 0.16, 0.08 + k * 0.07, brick, 0, 5.7 + 0.18 * k, 0.04 + k * 0.035));
          g.position.set(Math.sin(rot) * off, 0, Math.cos(rot) * off); g.rotation.y = rot; x.root.add(g); void L;
        }
        // front parapet with sign
        const s = signBoard(9, 1.0, "#2e3e46:enamel", "#e6dcc4:paint", x.r, x.lod, "#d9cfb8:paint"); s.position.set(0, 6.25, 8.02); x.root.add(s);
        // chimney stack behind
        const k = stack(22, 1.25, brick, "mat_brick_yellow_flemish", x.lod); k.position.set(-7.5, 0, -9.6); x.root.add(k);
      },
    };
  },
});

// ======================= 7. Modern concrete & glass office =======================
reg({
  id: "bld_modern_office_01", name: "Modern concrete and glass office block (ribbon windows, glazed ground floor, rooftop plant)",
  tags: ["office", "modern", "concrete", "glass", "ribbon_windows", "apartment", "downtown"], periods: ["modern", "midcentury"], regions: ["global"], settings: ["urban"],
  size: [17.3, 20.9, 13.1], materials: libIds("mat_concrete_cast", "mat_glass_clear", "mat_metal_brushed", "mat_concrete_pavement", "mat_glass_frosted"),
  notes: "Exposed slab-edge bands, 3-bay ribbon windows between piers, storefront ground floor with glass doors and a cantilevered canopy, parapet with metal coping, rooftop plant, stair bulkhead and glass balconies on the side.",
  spec: (p) => {
    const conc = p.wall ?? "mat_concrete_cast", al = "#8a9098:metal";
    const rib: WindowSpec = { type: "ribbon", w: 4.4, h: 1.95, cols: 3, frame: al, sill: conc, reveal: 0.18 };
    const store: WindowSpec = { type: "storefront", w: 4.4, h: 3.1, cols: 3, frame: al, sill: null, reveal: 0.25 };
    return {
      id: "bld_modern_office_01", age: 0,
      masses: [{ w: 16, d: 12, floors: 5, groundH: 4.3, floorH: 3.4, plinthH: 0.15, wall: conc, wallT: 0.32, strings: conc, parapetH: 1.0,
        roof: { kind: "flat", pitch: 0, overhang: 0, mat: "mat_concrete_pavement", parapet: { h: 1.0, coping: "mat_metal_brushed" } },
        front: { xs: [-5.2, 0, 5.2], win: rib, winGround: store, sillGround: 0.1, sill: 0.8, door: { bay: 1, spec: { type: "shop", w: 2.0, h: 2.6, leaf: al, frame: al, hood: "canopy", hoodMat: conc, reveal: 0.3 }, steps: false } },
        back: { xs: [-5.2, 0, 5.2], win: rib, winGround: rib, sill: 0.8 }, left: { xs: [-3.4, 3.4], win: { ...rib, w: 4.2 }, sill: 0.8 }, right: { xs: [-3.4, 3.4], win: { ...rib, w: 4.2 }, sill: 0.8 }, windowK: { curtains: 0.25, dark: 0.35, open: 0 } }],
      extras: (x) => {
        const top = x.masses[0].eaveY + 0.1;
        x.root.add(cbb(3.2, 1.4, 2.2, "#b7b9b4:metal", -3.5, top + 0.7, -2, 0.04), cbb(2.0, 1.1, 1.6, "#b7b9b4:metal", 1.8, top + 0.55, -3, 0.04));
        x.root.add(cbb(3.4, 2.6, 3.0, "mat_concrete_cast", 4.6, top + 1.3, 2.4, 0.03), cb(3.6, 0.12, 3.2, "mat_metal_brushed", 4.6, top + 2.66, 2.4));
        for (let i = 0; i < 3; i++) x.root.add(rod([-6 + i * 0.6, top, 3.5], [-6 + i * 0.6, top + 1.2, 3.5], 0.08, "mat_metal_brushed", 8));
        // glass balconies on the right side
        for (let f = 1; f < 5; f++) { const b = balcony(2.6, 1.2, "mat_concrete_cast", "glass", al, x.lod, null); b.position.set(8, 0.15 + 4.3 + (f - 1) * 3.4, 0); b.rotation.y = Math.PI / 2; x.root.add(b); }
      },
    };
  },
});

// ======================= 8. Main Street diner (two-storey brick shop) =======================
reg({
  id: "bld_mainstreet_diner_01", name: "Small-town Main Street diner (storefront glazing, striped awning, sign board)",
  tags: ["shop", "diner", "restaurant", "storefront", "awning", "main_street", "brick", "commercial"], periods: ["early20c", "midcentury"], regions: ["north_america"], settings: ["urban", "suburban"],
  size: [9.9, 8.7, 14.0], materials: libIds("mat_brick_yellow_flemish", "mat_roof_shingle", "mat_glass_clear", "mat_metal_brushed", "mat_stone_ashlar", "mat_tile_checker", "mat_metal_brass"),
  notes: "Storefront with stall riser, transom band and recessed glass door, red-and-cream scalloped awning, raised-letter sign board and a projecting blade sign, 1/1 sashes with stone hoods upstairs, bracketed metal cornice over a parapet; party walls blank.",
  spec: (p) => {
    const brick = p.wall ?? "mat_brick_yellow_flemish", red = p.accent ?? "#9c3b34:enamel";
    return {
      id: "bld_mainstreet_diner_01", age: 0.25,
      masses: [{ w: 9, d: 12, floors: 2, groundH: 4.1, floorH: 3.3, plinthH: 0.12, wall: brick, wallT: 0.35, parapetH: 1.1, cornice: { mat: "#5f6e66:enamel", kind: "classical", h: 0.55 },
        roof: { kind: "flat", pitch: 0, overhang: 0, mat: "mat_roof_shingle", parapet: { h: 1.1, coping: "mat_stone_ashlar" }, brackets: null },
        front: { xs: [-2.9, 0, 2.9], winGround: { type: "storefront", w: 2.6, h: 3.1, cols: 2, frame: red, sill: null, reveal: 0.15 }, sillGround: 0.05,
          win: { type: "sash", w: 1.0, h: 1.85, cols: 1, rows: 1, frame: WHITE, sill: "mat_stone_ashlar", head: "hood", headMat: "mat_stone_ashlar", reveal: 0.15 },
          door: { bay: 1, spec: { type: "shop", w: 1.3, h: 2.5, transom: 0.5, leaf: red, frame: red, reveal: 0.6 }, steps: false } },
        back: { bays: 2, win: { type: "sash", w: 0.9, h: 1.6, cols: 1, rows: 1, frame: WHITE, sill: "mat_stone_ashlar", head: "soldier", headMat: brick } }, left: { blank: true }, right: { blank: true }, windowK: { curtains: 0.7, dark: 0.1 } }],
      extras: (x) => {
        const a = awning(8.6, 1.5, 0.75, ["#a8463c:fabric", "#e8dcc0:fabric"], x.lod); a.position.set(0, 3.85, 0); onFront(x, a);
        const s = signBoard(7.6, 0.75, "#2e4a5a:enamel", "#efe3c4:paint", x.r, x.lod, "#d9cfb8:paint"); s.position.set(0, 4.05, 0.02); onFront(x, s);
        const blade = new THREE.Group(); blade.add(signBoard(1.4, 0.9, red, "#efe3c4:paint", x.r, x.lod, "#d9cfb8:paint")); blade.children[0].rotation.y = Math.PI / 2;
        blade.add(rod([0, 1.0, 0], [0, 1.0, 1.0], 0.03, DARK), rod([0, 0.95, 0.05], [0, 1.45, 0], 0.02, DARK)); blade.position.set(4.3, 5.2, 0.6); onFront(x, blade);
        // pilasters at the shop corners
        for (const px of [-4.3, 4.3]) onFront(x, cbb(0.4, 3.9, 0.12, "mat_stone_ashlar", px, 0.12 + 1.95, 0.06, 0.02));
      },
    };
  },
});

// ======================= 9. Ancient temple (peripteral, Doric) =======================
reg({
  id: "bld_ancient_temple_01", name: "Ancient Doric temple (stepped stylobate, fluted peristyle, pediments)",
  tags: ["temple", "ancient", "classical", "colonnade", "marble", "doric", "ruin_ready"], periods: ["ancient"], regions: ["mediterranean"], settings: ["urban", "palace", "rural"],
  size: [14.2, 11.3, 23.4], materials: libIds("mat_marble_white", "mat_roof_clay", "mat_stone_ashlar", "mat_wood_oak_planks", "mat_metal_brass"),
  notes: "Three-step crepidoma with a character-scale stair (0.17 m risers) at the front, 6 x 10 fluted Doric columns with entasis, architrave, triglyph frieze, raking cornices, low clay-tiled gable roof, cella with a large bronze-studded door.",
  spec: (p) => {
    const marble = p.wall ?? "mat_marble_white", W = 13, D = 20, sty = 1.2, colH = 6.4, ent = 1.5;
    return {
      id: "bld_ancient_temple_01", age: 0.3,
      masses: [{ y: sty, w: 7.2, d: 12.5, z: -0.8, floors: 1, groundH: colH + ent - 0.2, floorH: colH, plinthH: 0, wall: marble, wallT: 0.5, roof: { kind: "none", pitch: 0, overhang: 0, mat: marble },
        front: { pattern: ["-"], door: { bay: 0, spec: { type: "castle", w: 2.4, h: 4.2, leaf: "#7a5a32:metal", frame: marble, reveal: 0.4 }, steps: false }, xs: [0] }, back: { blank: true }, left: { blank: true }, right: { blank: true } }],
      extras: (x) => {
        // crepidoma: three big steps
        for (let k = 0; k < 3; k++) x.root.add(cbb(W + 1.2 - k * 0.6, 0.4, D + 1.2 - k * 0.6, marble, 0, 0.2 + k * 0.4, 0, 0.02));
        const st = steps(3.2, sty, marble, { tread: 0.32, lod: x.lod }); st.group.position.set(0, 0, D / 2 + 0.6 + st.depth); x.root.add(st.group);
        x.anchors.push({ ...st.anchor, id: "temple_steps", pos: [0, 0, D / 2 + 0.6 + st.depth + 0.3] });
        // peristyle
        const nf = 6, ns = 10, cw = (W - 1.6) / (nf - 1), cd = (D - 1.6) / (ns - 1);
        const col = column("doric", colH, 1.0, marble, x.lod);
        const place = (px: number, pz: number) => { const c = col.clone(); c.position.set(px, sty, pz); c.rotation.y = jit(x.r, 0.2); x.root.add(c); };
        for (let i = 0; i < nf; i++) for (const sz of [-1, 1]) place(-W / 2 + 0.8 + i * cw, sz * (D / 2 - 0.8));
        for (let j = 1; j < ns - 1; j++) for (const sx of [-1, 1]) place(sx * (W / 2 - 0.8), -D / 2 + 0.8 + j * cd);
        // entablature: architrave + frieze (+ triglyphs) + cornice
        const ey = sty + colH;
        x.root.add(cbb(W - 0.6, 0.7, D - 0.6, marble, 0, ey + 0.35, 0, 0.02));
        x.root.add(cbb(W - 0.7, 0.62, D - 0.7, marble, 0, ey + 0.7 + 0.31, 0, 0.01));
        if (x.lod < 2) {
          for (let i = 0; i < nf * 2 - 1; i++) for (const sz of [-1, 1]) x.root.add(cb(0.32, 0.6, 0.06, "#e2dccf:paint", -W / 2 + 0.8 + i * cw / 2, ey + 1.01, sz * (D / 2 - 0.33)));
          for (let j = 0; j < ns * 2 - 1; j++) for (const sx of [-1, 1]) x.root.add(cb(0.06, 0.6, 0.32, "#e2dccf:paint", sx * (W / 2 - 0.33), ey + 1.01, -D / 2 + 0.8 + j * cd / 2));
        }
        x.root.add(cbb(W + 0.1, 0.2, D + 0.1, marble, 0, ey + 1.42, 0, 0.03));
        // roof + pediments
        const rf = buildRoof({ kind: "gable", along: "z", pitch: 15, overhang: 0.25, gableOverhang: 0.25, thick: 0.25, mat: p.roof ?? "mat_roof_clay", soffit: marble, fascia: marble, ridge: "round", ridgeMat: "mat_roof_clay" }, W / 2 + 0.05, D / 2 + 0.05, ey + 1.52, x.lod, x.r, 0.5);
        x.root.add(rf.group);
        for (const sz of [-1, 1]) {
          const pts: P2[] = [[-W / 2, 0], [W / 2, 0]];
          for (let i = 8; i >= 0; i--) { const c = -W / 2 + (W * i) / 8; pts.push([c, (rf.wallTop("+z", c) ?? ey + 1.52) - (ey + 1.52)]); }
          const tym = slab(pts.slice(0, 2).concat(pts.slice(2)), 0.5, marble, 0); tym.position.set(0, ey + 1.52, sz * (D / 2 - 0.25)); x.root.add(tym);
          if (x.lod < 2) { const lib = cb(0.45, 0.45, 0.06, "#c9a24a:metal", 0, ey + 2.2, sz * (D / 2 + 0.01)); x.root.add(lib); }
        }
        x.root.add(cbb(W + 0.2, 0.12, 1.0, marble, 0, ey + 1.58, D / 2 - 0.4, 0.02), cbb(W + 0.2, 0.12, 1.0, marble, 0, ey + 1.58, -D / 2 + 0.4, 0.02));
      },
    };
  },
});

// ======================= 10. Red timber barn =======================
reg({
  id: "bld_red_barn_01", name: "Red timber barn (gambrel roof, board-and-batten, braced sliding doors, hay loft, vent cupola)",
  tags: ["barn", "farm", "rural", "gambrel", "board_and_batten", "red", "agricultural"], periods: ["victorian", "early20c", "midcentury"], regions: ["north_america"], settings: ["rural"],
  size: [11.0, 11.5, 15.7], materials: libIds("mat_wood_red_barn", "mat_roof_wood_shake", "mat_stone_rubble", "mat_glass_clear", "mat_wood_weathered"),
  notes: "Gambrel profile carried by the end walls, real battens cut around openings, white-trimmed braced X doors on a track, loft door with hay hoist beam, four-pane windows with casings, louvred vent cupola with weather vane, rubble foundation.",
  spec: (p) => {
    const red = p.wall ?? "mat_wood_red_barn", wt = p.trim ?? WHITE;
    const w4: WindowSpec = { type: "fixed", w: 0.8, h: 0.8, cols: 2, rows: 2, frame: wt, casing: wt, casingW: 0.1, sill: wt, reveal: 0.04 };
    return {
      id: "bld_red_barn_01", age: 0.5,
      masses: [{ w: 10, d: 14, floors: 1, groundH: 4.3, floorH: 4.3, plinthH: 0.35, wall: red, wallT: 0.16, siding: { kind: "batten", mat: red, corner: wt }, plinth: "mat_stone_rubble", plinthProj: 0.05,
        roof: { kind: "gambrel", along: "z", pitch: 26, lower: { pitch: 62, rise: 2.6 }, overhang: 0.35, gableOverhang: 0.35, thick: 0.14, mat: p.roof ?? "mat_roof_wood_shake", soffit: wt, fascia: wt, bargeboard: wt, ridge: "box" },
        front: { xs: [-3.4, 0, 3.4], pattern: ["w-w"], win: w4, sill: 1.4, door: { bay: 1, spec: { type: "barn", w: 3.4, h: 3.5, leaf: red, frame: wt }, steps: false } },
        back: { xs: [0], pattern: ["-"], door: { bay: 0, spec: { type: "barn", w: 3.0, h: 3.3, leaf: red, frame: wt }, steps: false } },
        left: { bays: 4, win: w4, sill: 1.5 }, right: { bays: 4, win: w4, sill: 1.5 } }],
      extras: (x) => {
        const m = x.masses[0], ey = m.eaveY;
        // hay loft door + hoist beam
        const loft = new THREE.Group();
        loft.add(cb(1.9, 2.0, 0.04, red, 0, ey + 1.25, 0.04));
        loft.add(beam([-0.95, ey + 0.25, 0.08], [0.95, ey + 0.25, 0.08], 0.12, 0.04, wt, [0, 0, 1]), beam([-0.95, ey + 2.25, 0.08], [0.95, ey + 2.25, 0.08], 0.12, 0.04, wt, [0, 0, 1]),
          beam([-0.95, ey + 0.25, 0.08], [-0.95, ey + 2.25, 0.08], 0.12, 0.04, wt, [0, 0, 1]), beam([0.95, ey + 0.25, 0.08], [0.95, ey + 2.25, 0.08], 0.12, 0.04, wt, [0, 0, 1]),
          beam([-0.9, ey + 0.3, 0.09], [0.9, ey + 2.2, 0.09], 0.1, 0.04, wt, [0, 0, 1]), beam([0.9, ey + 0.3, 0.09], [-0.9, ey + 2.2, 0.09], 0.1, 0.04, wt, [0, 0, 1]));
        loft.add(cb(0.22, 0.22, 1.6, "mat_wood_weathered", 0, ey + 3.3, 0.5), rod([0, ey + 3.2, 1.2], [0, ey + 1.0, 1.2], 0.012, "#a8916a:fabric"));
        onFront(x, loft);
        // vent cupola on the ridge
        const c = new THREE.Group(), y = m.roof.ridgeY - 0.2;
        c.add(cbb(1.3, 1.1, 1.3, red, 0, y + 0.55, 0, 0.02));
        if (x.lod < 2) for (let k = 0; k < 4; k++) { const g = new THREE.Group(); for (let i = 0; i < 5; i++) g.add(cb(0.9, 0.06, 0.04, wt, 0, y + 0.3 + i * 0.13, 0.66, -0.5)); g.rotation.y = (k * Math.PI) / 2; c.add(g); }
        const cr = buildRoof({ kind: "pyramid", pitch: 40, overhang: 0.18, thick: 0.08, mat: p.roof ?? "mat_roof_wood_shake", soffit: wt, fascia: wt, finial: DARK }, 0.65, 0.65, y + 1.1, x.lod, x.r);
        c.add(cr.group);
        c.add(rod([0, y + 1.75, 0], [0, y + 2.5, 0], 0.015, DARK), slab([[-0.35, 0], [0.3, 0], [0.42, 0.08], [0.3, 0.16], [-0.35, 0.16], [-0.45, 0.25], [-0.45, -0.1]], 0.015, DARK, 0).translateY(y + 2.25));
        x.root.add(c);
      },
    };
  },
});

// ======================= 11. East Asian house with curved pagoda roofs =======================
reg({
  id: "bld_east_asian_hall_01", name: "East Asian timber hall (stone platform, red columns, two-tier upturned roofs)",
  tags: ["east_asian", "pagoda_roof", "temple_hall", "timber", "lattice_windows", "upturned_eaves"], periods: ["medieval", "renaissance", "timeless"], regions: ["east_asia"], settings: ["urban", "rural", "palace", "mountain"],
  size: [13.0, 8.8, 11.1], materials: libIds("mat_roof_slate", "mat_stone_ashlar", "mat_wood_walnut", "mat_plaster_white_lime", "mat_glass_frosted", "mat_metal_brass"),
  notes: "Raised stone platform with steps, lacquered round columns on stone drums carrying simplified bracket sets, lattice windows (frosted paper), lower skirt roof + upper hip roof with concave profiles, upturned corners, rafter tails and corner ornaments.",
  spec: (p) => {
    const lac = p.accent ?? "#8a3a2e:paint", wall = p.wall ?? "mat_plaster_white_lime", tile = p.roof ?? "mat_roof_slate";
    const lat: WindowSpec = { type: "lattice", w: 1.6, h: 1.4, cols: 6, rows: 5, leaves: 2, frame: lac, glass: "mat_glass_frosted", sill: lac, reveal: 0.06 };
    const roofB = { soffit: "mat_wood_walnut", fascia: lac, ridge: "round" as const, ridgeMat: "#4a4f58:ceramic" };
    return {
      id: "bld_east_asian_hall_01", age: 0.2,
      masses: [
        { w: 10, d: 7, floors: 1, groundH: 3.6, floorH: 3.6, plinthH: 0.9, wall, wallT: 0.25, halfTimber: lac, plinth: "mat_stone_ashlar", plinthProj: 1.0,
          roof: { kind: "skirt", depth: 1.6, pitch: 30, curve: 1.8, upturn: 0.55, overhang: 1.5, thick: 0.18, mat: tile, ...roofB },
          front: { xs: [-3.2, 0, 3.2], win: lat, sill: 0.7, door: { bay: 1, spec: { type: "double", w: 1.9, h: 2.5, leaf: lac, frame: lac, hardware: "mat_metal_brass", reveal: 0.1 }, steps: false } },
          back: { bays: 3, win: lat, sill: 0.7 }, left: { bays: 2, win: lat, sill: 0.7 }, right: { bays: 2, win: lat, sill: 0.7 } },
        { y: 4.5, w: 6.6, d: 3.8, floors: 1, groundH: 2.2, floorH: 2.2, plinthH: 0, wall, wallT: 0.2, halfTimber: lac,
          roof: { kind: "pagoda", pitch: 34, curve: 1.9, upturn: 0.7, overhang: 1.6, thick: 0.18, mat: tile, ...roofB },
          front: { bays: 3, win: { ...lat, w: 1.2, h: 0.9 }, sill: 0.6 }, back: { bays: 3, win: { ...lat, w: 1.2, h: 0.9 }, sill: 0.6 }, left: { blank: true }, right: { blank: true } },
      ],
      extras: (x) => {
        // front colonnade under the deep eave + bracket sets
        for (let i = 0; i < 6; i++) for (const sz of [1, -1]) {
          const px = -5.6 + i * 2.24, c = column("lacquer", 3.55, 0.36, lac, x.lod, "mat_stone_ashlar"); c.position.set(px, 0.9, sz * 4.4); x.root.add(c);
          x.root.add(cbb(0.5, 0.18, 0.5, lac, px, 4.5, sz * 4.4, 0.02), cbb(0.9, 0.14, 0.32, "#3f6a5a:paint", px, 4.66, sz * 4.4, 0.02));
        }
        for (const sz of [1, -1]) x.root.add(cbb(12.0, 0.26, 0.3, lac, 0, 4.32, sz * 4.4, 0.02));
        const st = steps(3.0, 0.9, "mat_stone_ashlar", { tread: 0.32, lod: x.lod }); st.group.position.set(0, 0, 4.5 + st.depth); x.root.add(st.group);
        x.anchors.push({ ...st.anchor, id: "hall_steps", pos: [0, 0, 4.5 + st.depth + 0.3] });
      },
    };
  },
});

// ======================= 12. Stone chapel with west tower and spire =======================
reg({
  id: "bld_stone_chapel_01", name: "Stone chapel (lancet windows, rose window, buttresses, west tower with slate spire)",
  tags: ["church", "chapel", "gothic", "stone", "spire", "bell_tower", "village"], periods: ["medieval", "victorian"], regions: ["western_europe", "north_america"], settings: ["rural", "urban", "school"],
  size: [8.7, 19.2, 17.1], materials: libIds("mat_stone_rubble", "mat_stone_ashlar", "mat_roof_slate", "mat_glass_clear", "mat_wood_oak_planks", "mat_metal_brass"),
  notes: "Nave with steep slate roof, pointed lancets with stone labels between stepped buttresses, rose window in the east gable, square west tower with louvred belfry openings and a steep pyramid spire; pointed double door on steps.",
  spec: (p) => {
    const st = p.wall ?? "mat_stone_rubble", ash = "mat_stone_ashlar", slate = p.roof ?? "mat_roof_slate", lead = "#4a4a50:metal";
    const lancet: WindowSpec = { type: "fixed", w: 0.9, h: 2.9, shape: "pointed", rise: 0.75, cols: 2, rows: 5, frame: lead, glass: "#6a8aa0:glass", sill: ash, head: "voussoir", headMat: ash, reveal: 0.3 };
    return {
      id: "bld_stone_chapel_01", age: 0.4,
      masses: [
        { z: -2.0, w: 7.2, d: 13, floors: 1, groundH: 5.4, floorH: 5.4, plinthH: 0.45, wall: st, wallT: 0.6, plinth: ash, plinthProj: 0.1,
          roof: { kind: "gable", along: "z", pitch: 52, overhang: 0.3, gableOverhang: 0.15, thick: 0.18, mat: slate, soffit: "mat_wood_walnut", fascia: "mat_wood_walnut", ridge: "box", ridgeMat: lead, gutters: true },
          front: { skip: true }, back: { blank: true, gableWin: { type: "fixed", shape: "circle", w: 1.9, h: 1.9, cols: 4, rows: 4, frame: lead, glass: "#6a8aa0:glass", sill: null, head: "voussoir", headMat: ash, reveal: 0.3 } },
          left: { bays: 4, win: lancet, sill: 1.6, margin: 1.2 }, right: { bays: 4, win: lancet, sill: 1.6, margin: 1.2 } },
        { z: 5.4, w: 3.4, d: 3.4, floors: 3, groundH: 4.2, floorH: 3.8, plinthH: 0.45, wall: st, wallT: 0.6, plinth: ash, plinthProj: 0.1, quoins: ash, strings: ash,
          roof: { kind: "pyramid", pitch: 74, overhang: 0.25, thick: 0.14, mat: slate, soffit: "mat_wood_walnut", fascia: "mat_wood_walnut", ridge: "box", ridgeMat: lead, finial: "mat_metal_brass" },
          front: { xs: [0], win: { ...lancet, w: 0.5, h: 1.4, cols: 1, rows: 2 }, winTop: { type: "fixed", w: 0.95, h: 1.7, shape: "pointed", cols: 1, rows: 8, frame: "mat_wood_weathered", glass: "#3b3431:matte", sill: ash, head: "voussoir", headMat: ash, reveal: 0.3 }, door: { bay: 0, spec: { type: "double", w: 1.5, h: 2.4, shape: "pointed", rise: 0.7, leaf: "mat_wood_oak_planks", frame: "mat_wood_walnut", head: "voussoir", headMat: ash, reveal: 0.4 }, stepsMat: ash } },
          left: { xs: [0], pattern: ["-", "w", "w"], win: { ...lancet, w: 0.5, h: 1.4, cols: 1, rows: 2 }, winTop: { type: "fixed", w: 0.95, h: 1.7, shape: "pointed", cols: 1, rows: 8, frame: "mat_wood_weathered", glass: "#3b3431:matte", sill: ash, reveal: 0.3 } },
          right: { xs: [0], pattern: ["-", "w", "w"], win: { ...lancet, w: 0.5, h: 1.4, cols: 1, rows: 2 }, winTop: { type: "fixed", w: 0.95, h: 1.7, shape: "pointed", cols: 1, rows: 8, frame: "mat_wood_weathered", glass: "#3b3431:matte", sill: ash, reveal: 0.3 } },
          back: { skip: true } },
      ],
      extras: (x) => {
        // stepped buttresses between the lancets
        for (const sx of [-1, 1]) for (const z of [-8.0, -4.75, -1.5, 1.75, 4.2].map((z) => z - 0.05)) {
          if (z > 4) continue;
          const b = new THREE.Group();
          b.add(cbb(0.55, 3.4, 0.7, ash, 0, 1.7, 0.35, 0.02), cbb(0.5, 2.0, 0.45, ash, 0, 4.2, 0.22, 0.02));
          b.add(beam([0, 3.4, 0.7], [0, 3.75, 0.45], 0.55, 0.06, ash, [0, 1, 1]), beam([0, 5.2, 0.45], [0, 5.6, 0.05], 0.5, 0.06, ash, [0, 1, 1]));
          b.position.set(sx * 3.6, 0, z); b.rotation.y = sx * Math.PI / 2; x.root.add(b);
        }
      },
    };
  },
});

// ======================= 13. Mid-century hospital wing =======================
reg({
  id: "bld_hospital_wing_01", name: "Mid-century hospital wing (banded windows, entrance canopy and ramp, rooftop plant)",
  tags: ["hospital", "clinic", "institutional", "midcentury", "brick", "flat_roof"], periods: ["midcentury", "modern"], regions: ["global"], settings: ["urban", "suburban"],
  size: [24.6, 12.1, 14.8], materials: libIds("mat_brick_yellow_flemish", "mat_concrete_cast", "mat_concrete_pavement", "mat_glass_clear", "mat_metal_brushed"),
  notes: "Three storeys of paired steel casements on continuous concrete sill bands, flat roof with parapet, cantilevered entrance canopy on columns, accessible ramp with rails, red-cross sign, rooftop plant.",
  spec: (p) => {
    const brick = p.wall ?? "mat_brick_yellow_flemish", conc = "mat_concrete_cast", st = "#7d848a:metal";
    const win: WindowSpec = { type: "casement", w: 2.2, h: 1.55, cols: 2, rows: 2, leaves: 3, frame: st, sill: conc, reveal: 0.12 };
    return {
      id: "bld_hospital_wing_01", age: 0.1,
      masses: [{ w: 24, d: 11, floors: 3, groundH: 3.6, floorH: 3.3, plinthH: 0.45, wall: brick, wallT: 0.35, plinth: conc, plinthProj: 0.05, strings: conc, stringYs: [0.45 + 0.8, 0.45 + 3.6 + 0.8, 0.45 + 6.9 + 0.8], parapetH: 0.8,
        roof: { kind: "flat", pitch: 0, overhang: 0, mat: "mat_concrete_pavement", parapet: { h: 0.8, coping: conc } },
        front: { bays: 7, win, door: { bay: 3, spec: { type: "shop", w: 2.2, h: 2.6, transom: 0.4, leaf: st, frame: st, reveal: 0.2 }, steps: false } },
        back: { bays: 7, win }, left: { bays: 3, win: { ...win, w: 1.6, leaves: 2 } }, right: { bays: 3, win: { ...win, w: 1.6, leaves: 2 } }, windowK: { curtains: 0.6, dark: 0.2, open: 0.1 } }],
      extras: (x) => {
        const cz = 5.5;
        const can = new THREE.Group();
        can.add(cbb(6.0, 0.28, 3.6, conc, 0, 3.4, cz + 1.8, 0.03));
        for (const sx of [-1, 1]) can.add(column("square", 3.26, 0.24, "mat_metal_brushed", x.lod).translateX(sx * 2.6).translateZ(cz + 3.3));
        x.root.add(can);
        // landing + ramp (1:12) with rails, and steps
        x.root.add(cbb(5.2, 0.45, 2.0, conc, 0, 0.225, cz + 1.0, 0.02));
        const ramp = slab([[0, 0], [5.4, 0], [0, 0.45]], 1.3, conc, 0); ramp.position.set(3.6, 0, cz + 1.0); x.root.add(ramp);
        x.root.add(railing([2.95, 0.45, cz + 1.65], [8.9, 0.02, cz + 1.65], 0.9, "iron", "mat_metal_brushed", x.lod, { postStep: 2 }), railing([2.95, 0.45, cz + 0.35], [8.9, 0.02, cz + 0.35], 0.9, "iron", "mat_metal_brushed", x.lod, { postStep: 2 }));
        const s = steps(3.0, 0.45, conc, { lod: x.lod }); s.group.position.set(0, 0, cz + 2.0 + s.depth); x.root.add(s.group);
        x.anchors.push({ ...s.anchor, id: "hospital_steps", pos: [0, 0, cz + 2.0 + s.depth + 0.3] });
        // red cross sign on the parapet
        const sg = new THREE.Group(); sg.add(cbb(1.6, 1.6, 0.12, WHITE, 0, 0.8, 0, 0.03), cb(1.1, 0.34, 0.04, "#b03a34:enamel", 0, 0.8, 0.07), cb(0.34, 1.1, 0.04, "#b03a34:enamel", 0, 0.8, 0.07));
        sg.position.set(-8, x.masses[0].eaveY - 1.2, 5.56); x.root.add(sg);
        const top = x.masses[0].eaveY + 0.1;
        x.root.add(cbb(3.0, 1.3, 2.0, "#b7b9b4:metal", 6, top + 0.65, -2, 0.04), cbb(2.0, 1.0, 1.4, "#b7b9b4:metal", -5, top + 0.5, -1.5, 0.04));
      },
    };
  },
});

void crenelTop; void doorUnit; void windowUnit; void windowState; void chimney;
