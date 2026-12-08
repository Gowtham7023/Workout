// Furnished interior templates (category "interior", ids int_*). Each = room-kit shell + registered furniture at FIXED
// positions (so registry anchors are static and valid for every seed) + seeded dressing (palettes, clutter, posters,
// drawer / door states, wear). Frame: room centred on the origin, floor y = 0, front wall (+z) cut away for filming.
// userData on the built object: anchors (exact), sun (world direction TOWARD the sun for previews), lanes, room spec.
import * as THREE from "three";
import { register, mesh as meshOf } from "../core/registry";
import type { MeshEntry, Anchor, V3, Period, Setting, BuildCtx } from "../core/types";
import { rng, seedOf, type Rng } from "../core/rand";
import { mergeByMaterial } from "../core/geom";
import { buildRoom, doorAnchors, type RoomSpec, type RoomOut, type WallSide } from "./room";
import { A, moveAnchors, grp, pickR, rr, D2R, bx, cy, bar, sph, pipe, lt, C, glow, mat, lightPool, type P3 } from "./kit";
import * as Dc from "./decor";

export type Item = { id: string; tag: string; x: number; z: number; yaw?: number; y?: number; params?: Record<string, unknown> };
export type Lane = { x0: number; z0: number; x1: number; z1: number };
export type Template = {
  id: string; name: string; tags: string[]; settings: Setting[]; periods: Period[]; size: V3; notes?: string;
  room: (r: Rng) => RoomSpec;
  items: Item[];
  dress: (root: THREE.Object3D, room: RoomOut, r: Rng, ctx: BuildCtx) => void;
  cams: Anchor[]; extra?: Anchor[]; lanes: Lane[]; sun: V3;
};

const itemAnchors = (items: Item[]) => items.flatMap((it) => {
  const def = meshOf(it.id);
  return moveAnchors(def.anchors ?? [], it.tag, it.x, it.y ?? 0, it.z, (it.yaw ?? 0) * D2R);
});
const laneSpawns = (lanes: Lane[]) => lanes.map((l, i) => A.spawn(`lane_${i}`, +((l.x0 + l.x1) / 2).toFixed(2), +((l.z0 + l.z1) / 2).toFixed(2), [0, 0, -1]));
export const templateAnchors = (t: Template) => [...doorAnchors(t.room(rng(1))), ...itemAnchors(t.items), ...(t.extra ?? []), ...laneSpawns(t.lanes), ...t.cams];

export const TEMPLATES = new Map<string, Template>();
export const defineInterior = (t: Template) => {
  TEMPLATES.set(t.id, t);
  const anchors = templateAnchors(t);
  const build = (ctx: BuildCtx) => {
    const r = rng(seedOf(ctx.seed, t.id)), spec = { ...t.room(r), seed: seedOf(ctx.seed, t.id, "room") };
    const room = buildRoom(spec), root = grp(t.id);
    root.add(room.root);
    for (const it of t.items) {
      const o = meshOf(it.id).build({ seed: seedOf(ctx.seed, t.id, it.tag), lod: ctx.lod ?? 1, params: it.params });
      o.position.set(it.x, it.y ?? 0, it.z); o.rotation.y = (it.yaw ?? 0) * D2R; root.add(o);
    }
    t.dress(root, room, rng(seedOf(ctx.seed, t.id, "dress")), ctx);
    const out = ctx.params?.merge === false ? root : mergeByMaterial(root);
    out.name = t.id;
    out.userData = { anchors, sun: t.sun, lanes: t.lanes, room: spec, template: t.id };
    return out;
  };
  register<MeshEntry>({ kind: "mesh", id: t.id, category: "interior", name: t.name, tags: ["interior", ...t.tags], periods: t.periods, regions: ["global"], settings: ["interior", ...t.settings],
    size: t.size, materials: [], deps: [...new Set(t.items.map((i) => i.id))], anchors, source: "original", prototype: true, build,
    notes: `${t.notes ?? ""} Cutaway: front wall (+z) omitted; cam anchors are 9:16 portrait presets (data.lookX/Y/Z, fov). Lanes (walkable, >= 0.9 m): ${JSON.stringify(t.lanes)}` });
};

/** helper: wall-mounted item group at (wall, at), y handled by the decor function */
const W = (root: THREE.Object3D, room: RoomOut, side: WallSide, at: number, out = 0) => Dc.onWall(root, room.wallPt(side, at, 0, out), room.wallYaw(side));

// =====================================================================================================
// 1. SCHOOL CLASSROOM
// =====================================================================================================
const deskXs = [-1.5, 0.0, 1.5], deskZs = [-2.35, -1.55, 0.15, 0.95];
defineInterior({
  id: "int_classroom", name: "School classroom (desks in rows, chalkboard, teacher's desk, tall windows)", tags: ["school", "classroom", "desks", "chalkboard"],
  settings: ["school"], periods: ["early20c", "midcentury", "modern"], size: [9.65, 3.74, 8.32],
  notes: "Pupils face -x (the chalkboard on the left wall); windows (blinds) on the right wall let the sun in; door on the back wall.",
  room: (r) => {
    const [lo, up, tr] = pickR(r, [["#4f6e5a", "#8fb39a", "#e6dfcf"], ["#4a6688", "#8fb0cc", "#ece4d2"], ["#7a5a44", "#9cbc8a", "#e6dccb"], ["#3f6a6a", "#d0b070", "#ebe3d0"]]);
    return {
      w: 8.4, d: 7.2, h: 3.2, floor: "mat_linoleum_school",
      wall: { upper: up, lower: lo, dado: 1.05, wainscot: "panel", trim: tr },
      ceiling: { surf: "#e6dcc4", coffers: 6 }, crown: { size: 0.15 }, skirting: { h: 0.14 },
      openings: [
        ...[-2.3, -0.1, 2.1].map((at) => ({ wall: "right" as const, kind: "window" as const, at, w: 1.5, h: 1.75, sill: 0.95, panes: [3, 2] as [number, number], dress: "blinds" as const, view: "garden" as const })),
        { wall: "back", kind: "door", at: 2.9, w: 1.0, h: 2.15, hinge: "right", open: 28, glazedDoor: true, leafCol: "#6a4a32", id: "door_main" },
      ],
      fixtures: [-2.2, 0.2, 2.4].flatMap((x) => [-1.6, 1.2].map((z) => ({ kind: "globe" as const, x, z, drop: 0.75, pool: 0.3, poolR: 2.4 }))),
      deco: [
        ...[-2.3, -0.1, 2.1].map((at) => ({ kind: "radiator" as const, wall: "right" as const, at, w: 1.1 })),
        { kind: "vent", wall: "back", at: -0.6, y: 2.55 }, { kind: "switch", wall: "back", at: 2.25 }, { kind: "outlet", wall: "back", at: -1.1 }, { kind: "outlet", wall: "left", at: -2.6 },
      ],
      cutaway: { front: "omit" },
    };
  },
  items: [
    ...deskXs.flatMap((x, i) => deskZs.map((z, j) => ({ id: "fur_school_desk_combo", tag: `desk_r${i + 1}c${j + 1}`, x, z, yaw: -90 }))),
    { id: "fur_teacher_desk", tag: "teacher_desk", x: -3.0, z: 1.9, yaw: 90 },
    { id: "fur_classroom_chair", tag: "teacher_chair", x: -3.7, z: 1.75, yaw: 90 },
    { id: "fur_bookshelf", tag: "shelf_1", x: -3.3, z: -3.42, params: { w: 1.0, h: 1.95 } },
    { id: "fur_bookshelf", tag: "shelf_2", x: -2.25, z: -3.42, params: { w: 1.0, h: 1.95 } },
    { id: "fur_filing_cabinet", tag: "cabinet", x: 0.9, z: -3.25 },
  ],
  dress: (root, room, r) => {
    Dc.wallBoard(W(root, room, "left", 0.6), r, 3.4, 0.9, 1.25, true);
    Dc.clock(W(root, room, "left", 0.6), r, 2.72);
    Dc.poster(W(root, room, "left", -2.75), r, 0.5, 0.7, 1.4);
    Dc.poster(W(root, room, "back", -0.95), r, 0.6, 0.85, 1.35); Dc.framed(W(root, room, "back", -0.15), r, 0.55, 0.45, 1.6);
    Dc.corkboard(W(root, room, "back", 0.85), r, 1.0, 0.7, 1.55);
    Dc.coatHooks(W(root, room, "back", 1.75), r, 3, 1.5);
    Dc.poster(W(root, room, "right", -1.2), r, 0.42, 0.6, 1.3); Dc.poster(W(root, room, "right", 1.0), r, 0.42, 0.6, 1.3);
    Dc.globe(root, r, 0.9, 1.32, -3.25);
    Dc.plant(root, r, 4.13, 0.95, -2.7, 0.9); Dc.plant(root, r, 4.13, 0.95, 2.5, 0.8);
    // pupils' things: backpacks by the desks, a ball, the bin
    for (const x of deskXs) for (const z of deskZs) if (r() < 0.35) Dc.clutter(root, r, "backpack", x + 0.42, z + (r() < 0.5 ? 0.38 : -0.38), rr(r, -1, 1));
    Dc.clutter(root, r, "bin", -2.4, 2.7); Dc.clutter(root, r, "ball", 3.6, 3.2);
    // pull-down map roll above the board
    bar(W(root, room, "left", 0.6), [-1.0, 2.62, 0.08], [1.0, 2.62, 0.08], 0.04, C("#e8dcc0", "matte"));
  },
  cams: [
    A.cam("cam_main", [2.9, 1.5, 3.9], [-1.8, 1.05, -1.0], 50, "3/4 from the open front: board, rows, door"),
    A.cam("cam_pupils", [-3.6, 1.45, 3.3], [0.9, 0.95, -1.6], 48, "from the teacher's corner: pupils' faces, windows behind"),
    A.cam("cam_close", [1.1, 1.1, -0.65], [-3.8, 1.35, -0.4], 44, "over a pupil's shoulder toward the board"),
  ],
  extra: [A.stand("teacher_spot", -3.6, 0.0, [1, 0, 0]), A.stand("board", -3.75, -0.6, [-1, 0, 0])],
  lanes: [{ x0: -1.9, x1: 2.0, z0: -1.2, z1: -0.2 }, { x0: -2.5, x1: 3.9, z0: 1.35, z1: 3.6 }, { x0: 2.1, x1: 3.85, z0: -3.3, z1: 3.6 }, { x0: -4.0, x1: -2.0, z0: -2.4, z1: 1.1 }],
  sun: [1, 0.78, 0.38],
});

// =====================================================================================================
// 2. DORMITORY BEDROOM
// =====================================================================================================
defineInterior({
  id: "int_dorm_bedroom", name: "Dormitory bedroom (bunk bed, two study desks, wardrobe, personal clutter)", tags: ["dormitory", "bedroom", "school", "bunk", "teen"],
  settings: ["school"], periods: ["midcentury", "modern"], size: [6.58, 3.45, 6.34],
  notes: "Bunk on the left (head at the back), desk under the right window, desk B + door on the back wall, wardrobe front right.",
  room: (r) => {
    const [up, tr] = pickR(r, [["#6f86a8", "#e6dfcf"], ["#7f9a7a", "#ece4d2"], ["#5f8a8a", "#e8e0cc"], ["#8a7aa0", "#ece4d2"]]);
    return {
      w: 5.2, d: 6.0, h: 2.8, floor: "mat_wood_oak_planks",
      wall: { upper: up, lower: "mat_wood_pine_boards", dado: 1.0, wainscot: "boards", trim: tr },
      ceiling: { surf: "#e8e0cc", beams: { dir: "x", n: 4, w: 0.12, h: 0.14, surf: "mat_wood_pine_boards" } }, crown: { size: 0.1 },
      openings: [
        { wall: "right", kind: "window", at: -0.4, w: 1.3, h: 1.45, sill: 0.95, panes: [2, 2], dress: "curtains", dressCol: pickR(r, ["mat_fabric_red_plaid", "mat_fabric_blue_cotton", "#c9a75a:fabric", "#6f9a6a:fabric"]), view: "town" },
        { wall: "back", kind: "door", at: 1.6, w: 1.0, h: 2.1, hinge: "left", open: 0, leafCol: "#7a5a3a", id: "door_main" },
      ],
      fixtures: [{ kind: "pendant", x: 0.1, z: 0.3, drop: 0.6, col: "#c9a36a", pool: 0.28 }, { kind: "sconce", wall: "left", at: 1.2, y: 1.95, pool: 0.3 }],
      deco: [{ kind: "radiator", wall: "right", at: 0.75, w: 0.8 }, { kind: "switch", wall: "back", at: 2.25 }, { kind: "outlet", wall: "back", at: 0.3 }, { kind: "outlet", wall: "right", at: -1.3 }],
      cutaway: { front: "omit" },
    };
  },
  items: [
    { id: "fur_bunk_bed", tag: "bunk", x: -2.04, z: -1.9 },
    { id: "fur_study_desk", tag: "desk_a", x: 2.3, z: -0.4, yaw: -90 },
    { id: "fur_office_chair", tag: "chair_a", x: 1.7, z: -0.55, yaw: 90 },
    { id: "fur_study_desk", tag: "desk_b", x: -0.25, z: -2.68 },
    { id: "fur_wooden_chair", tag: "chair_b", x: -0.4, z: -2.1, yaw: 180 },
    { id: "fur_wardrobe", tag: "wardrobe", x: 2.29, z: 1.75, yaw: -90 },
    { id: "fur_bookshelf", tag: "shelf", x: -2.42, z: 1.0, yaw: 90, params: { w: 0.9, h: 1.55 } },
    { id: "fur_rug", tag: "rug", x: 0.0, z: 0.6, yaw: 8, params: { w: 2.0, d: 1.4 } },
    { id: "fur_desk_lamp", tag: "lamp_a", x: 2.45, z: -0.05, y: 0.72, yaw: -90, params: { kind: "arm" } },
    { id: "fur_desk_lamp", tag: "lamp_b", x: 0.15, z: -2.8, y: 0.72, params: { kind: "arm" } },
    { id: "fur_floor_lamp", tag: "floor_lamp", x: -2.2, z: 2.25 },
  ],
  dress: (root, room, r) => {
    const up = room.spec.wall.upper;
    const stripeCol = "#" + new THREE.Color(up).offsetHSL(0, -0.05, 0.06).getHexString();
    Dc.stripes(W(root, room, "back", 0), 5.2, 1.06, 2.66, stripeCol); Dc.stripes(W(root, room, "left", 0), 6.0, 1.06, 2.66, stripeCol);
    Dc.stripes(W(root, room, "right", 0), 6.0, 1.06, 2.66, stripeCol);
    Dc.corkboard(W(root, room, "back", -0.25, 0.012), r, 0.9, 0.55, 1.35);
    Dc.pennant(W(root, room, "back", 0.72, 0.012), r, 2.1, 0.55);
    Dc.poster(W(root, room, "left", 0.9, 0.012), r, 0.42, 0.58, 1.98); Dc.poster(W(root, room, "left", -0.3, 0.012), r, 0.5, 0.7, 1.25);
    Dc.mirror(W(root, room, "right", 0.62, 0.012), 0.42, 0.65, 1.2);
    Dc.clock(W(root, room, "right", -0.4, 0.012), r, 2.45, 0.13);
    Dc.stringLights(root, room.wallPt("back", -2.4, 2.5, 0.06).toArray() as P3, room.wallPt("back", 0.9, 2.5, 0.06).toArray() as P3, 14, 0.18);
    Dc.clutter(root, r, "clothes", -1.05, -0.45); Dc.clutter(root, r, "shoes", 0.9, 1.7, 0.6); Dc.clutter(root, r, "backpack", 1.25, -1.5, -0.7);
    Dc.clutter(root, r, "ball", -1.75, 2.6); Dc.clutter(root, r, "bin", 0.55, -2.75);
    Dc.plant(root, r, 2.48, 0.95, -0.85, 0.7);
  },
  cams: [
    A.cam("cam_main", [1.0, 1.45, 3.3], [-1.2, 1.05, -1.6], 52, "the whole room from the open front"),
    A.cam("cam_bunk", [1.3, 1.3, 0.9], [-2.2, 1.0, -1.6], 50, "bunk bed and desk B"),
    A.cam("cam_desk", [0.2, 1.25, 1.0], [2.4, 1.0, -0.6], 48, "desk under the window (backlit)"),
  ],
  extra: [A.stand("middle", 0.2, 0.6, [0, 0, 1])],
  lanes: [{ x0: -1.3, x1: 1.3, z0: -0.8, z1: 3.0 }, { x0: 0.6, x1: 2.0, z0: -2.55, z1: -1.0 }],
  sun: [1, 0.8, 0.15],
});

// =====================================================================================================
// 3. INDUSTRIAL WORKSHOP
// =====================================================================================================
const lumberRack = (g: THREE.Object3D, r: Rng) => {
  const steel = C("#4f5a5a", "enamel");
  for (const x of [-1.0, 0, 1.0]) { bx(g, 0.06, 2.4, 0.06, steel, x, 0, 0.04, 0.006); for (const y of [0.8, 1.4, 2.0]) bar(g, [x, y, 0.05], [x, y + 0.03, 0.5], 0.02, steel, 6); }
  for (const y of [0.8, 1.4, 2.0]) for (let k = 0; k < 3 + Math.floor(r() * 3); k++) bx(g, rr(r, 2.0, 2.8), 0.04, rr(r, 0.08, 0.16), pickR(r, [mat("mat_wood_pine_boards"), mat("mat_wood_oak_planks")]), rr(r, -0.2, 0.2), y + 0.03 + k * 0.045, 0.15 + rr(r, 0, 0.25), 0.006);
};
const hoist = (g: THREE.Object3D, x: number, y: number, z: number, len: number) => {
  const steel = C("#5a5f66", "metal");
  bx(g, 0.22, 0.2, 0.14, C("#d9a441", "enamel"), x, y - 0.2, z, 0.02);
  for (let i = 0; i < Math.floor(len / 0.07); i++) { const me = bx(g, 0.03, 0.06, 0.012, steel, x + 0.05, y - 0.26 - i * 0.07, z, 0, [0, (i % 2) * Math.PI / 2, 0]); void me; }
  pipe(g, [[x + 0.05, y - 0.26 - len, z], [x + 0.05, y - 0.36 - len, z + 0.05], [x + 0.05, y - 0.32 - len, z + 0.09]], 0.014, steel, 6);
};
defineInterior({
  id: "int_workshop", name: "Industrial workshop (workbenches, drill press, lumber rack, steel beams, high windows)", tags: ["workshop", "industrial", "factory", "garage", "tools"],
  settings: ["industrial"], periods: ["industrial", "early20c", "midcentury"], size: [11.44, 5.09, 9.25],
  notes: "Clerestory windows on the back wall + two on the right; steel beams across x; dome pendants; island bench (no pegboard) in the middle.",
  room: (r) => ({
    w: 10, d: 8, h: 4.6, floor: "mat_concrete_pavement",
    wall: { upper: pickR(r, ["mat_brick_yellow_flemish", "mat_brick_red"]), lower: pickR(r, ["#4f6a5a", "#5d6f80", "#6a5a4a"]), dado: 1.35, wainscot: "none", trim: "#8a9090" },
    ceiling: { surf: "mat_wood_pine_boards", beams: { dir: "x", n: 5, w: 0.2, h: 0.36, surf: "#4a5058:enamel" } }, crown: false, skirting: false,
    openings: [
      ...[-3.3, -1.1, 1.1, 3.3].map((at) => ({ wall: "back" as const, kind: "window" as const, at, w: 1.7, h: 1.3, sill: 2.75, panes: [4, 2] as [number, number], view: "yard" as const, frameCol: "#5a6066" })),
      ...[-2.0, 0.7].map((at) => ({ wall: "right" as const, kind: "window" as const, at, w: 1.6, h: 1.7, sill: 1.3, panes: [3, 3] as [number, number], view: "yard" as const, frameCol: "#5a6066" })),
      { wall: "right", kind: "door", at: 2.9, w: 1.1, h: 2.3, hinge: "right", open: 0, leafCol: "#4f6a5a", frameCol: "#5a6066", id: "door_side" },
    ],
    fixtures: [-3.0, 0.2, 3.0].flatMap((x) => [-2.2, 1.2].map((z) => ({ kind: "dome" as const, x, z, drop: 1.45, col: "#4f6a5a", pool: 0.24, poolR: 2.6 }))),
    deco: [{ kind: "pipe", wall: "back", at: -4.7 }, { kind: "pipe", wall: "left", at: 3.6 }, { kind: "vent", wall: "left", at: 1.5, y: 3.2 }, { kind: "switch", wall: "right", at: 2.15 }, { kind: "outlet", wall: "back", at: -2.0 }, { kind: "outlet", wall: "back", at: 0.5 }],
    cutaway: { front: "omit" },
  }),
  items: [
    { id: "fur_workbench", tag: "bench_1", x: -3.3, z: -3.55, params: { length: 2.2 } },
    { id: "fur_workbench", tag: "bench_2", x: -0.7, z: -3.55, params: { length: 2.2 } },
    { id: "fur_drill_press", tag: "drill", x: 1.6, z: -3.6 },
    { id: "fur_filing_cabinet", tag: "tool_cabinet", x: 2.6, z: -3.62 },
    { id: "fur_workbench", tag: "island", x: 0.4, z: 0.3, yaw: 180, params: { length: 2.0, pegboard: false } },
    { id: "fur_stool", tag: "stool_1", x: -3.7, z: -2.6, yaw: 180 },
    { id: "fur_stool", tag: "stool_2", x: 0.0, z: -0.5, yaw: 0 },
    { id: "fur_locker_bank", tag: "lockers", x: -4.74, z: -1.2, yaw: 90, params: { n: 4 } },
    { id: "fur_drill_press", tag: "drill_2", x: -2.6, z: 0.5, yaw: 90 },
  ],
  dress: (root, room, r) => {
    lumberRack(W(root, room, "left", -2.0), r);
    hoist(root, 2.6, 4.24, 0.9, 1.3);
    Dc.clutter(root, r, "barrel", 4.3, 2.0); Dc.clutter(root, r, "barrel", 3.65, 2.45); Dc.clutter(root, r, "crate", 4.1, 3.2, 0.3); Dc.clutter(root, r, "crate", 3.3, 3.4, -0.2);
    Dc.clutter(root, r, "boxes", -4.3, 1.0); Dc.clutter(root, r, "bin", -2.0, -2.6);
    Dc.fireExt(W(root, room, "right", 2.05), 0.9);
    Dc.poster(W(root, room, "back", 3.6), r, 0.5, 0.7, 1.55); Dc.poster(W(root, room, "left", 0.2), r, 0.55, 0.75, 1.5);
    Dc.clock(W(root, room, "left", -0.6), r, 3.0, 0.2);
    Dc.wallShelf(W(root, room, "back", 3.5), r, 1.2, 2.35, "jars");
    // sawhorses with a plank
    for (const x of [2.2, 3.4]) { const s = grp("sawhorse"); s.position.set(x, 0, -0.6); root.add(s); bx(s, 0.09, 0.09, 0.9, mat("mat_wood_pine_boards"), 0, 0.62, 0, 0.008); for (const sz of [-1, 1]) for (const sx of [-1, 1]) bar(s, [0, 0.64, sz * 0.36], [sx * 0.24, 0, sz * 0.4], 0.025, mat("mat_wood_pine_boards"), 6); }
    bx(root, 1.9, 0.05, 0.3, mat("mat_wood_oak_planks"), 2.8, 0.71, -0.6, 0.008, [0, 0.05, 0]);
    // overhead services: a ventilation duct with hangers along the back wall, conduit runs, a hanging work lamp
    const duct = C("#9aa0a6", "metal");
    pipe(root, [[-4.9, 3.75, -3.55], [4.9, 3.75, -3.55]], 0.2, duct, 14);
    for (let x = -4.4; x < 4.6; x += 1.6) { lt(root, [[0.205, 0], [0.22, 0.02], [0.205, 0.05]], C("#6a6f74", "metal"), x, 3.75, -3.55, 16, [0, 0, Math.PI / 2]); bar(root, [x, 3.95, -3.55], [x, 4.42, -3.55], 0.012, C("#4a4f55", "metal"), 5); }
    for (const z of [-3.82, -3.88]) pipe(root, [[-4.9, 3.25 + (z + 3.82) * 3, z], [4.9, 3.25 + (z + 3.82) * 3, z]], 0.018, C("#7a6a4a", "metal"), 6);
    Dc.poster(W(root, room, "left", 1.6), r, 1.1, 0.5, 2.6); Dc.poster(W(root, room, "back", -2.2), r, 0.9, 0.42, 2.12);
    const wl = grp("work_lamp"); wl.position.set(-0.7, 0, -3.0); root.add(wl);
    pipe(wl, [[0, 4.42, 0], [0, 2.3, 0]], 0.004, C("#2e2a2c", "rubber"), 4); lt(wl, [[0.02, 0], [0.05, -0.04], [0.12, -0.14], [0.13, -0.15]], C("#d9a441", "enamel"), 0, 2.3, 0, 14).traverse((c) => { ((c as THREE.Mesh).material as THREE.Material).side = THREE.DoubleSide; });
    sph(wl, 0.04, glow("#ffe0a8", 3.2), 0, 2.2, 0); lightPool(root, [-0.7, 0.884, -3.4], [0, 1, 0], 1.4, 0.9, "#ffc070", 0.3);
  },
  cams: [
    A.cam("cam_main", [3.6, 1.7, 4.4], [-1.6, 1.2, -1.8], 54, "3/4 wide from the open front"),
    A.cam("cam_bench", [-1.2, 1.4, -0.9], [-3.4, 1.1, -3.5], 48, "at the back workbenches"),
    A.cam("cam_high", [0.0, 2.7, 4.3], [0.0, 1.3, -2.0], 58, "high wide: beams, pendants, clerestory"),
  ],
  extra: [A.stand("island_worker", 0.4, -0.45, [0, 0, 1])],
  lanes: [{ x0: -4.4, x1: 4.6, z0: 1.3, z1: 3.9 }, { x0: -4.3, x1: 3.2, z0: -2.9, z1: -1.4 }, { x0: -1.4, x1: -0.5, z0: -1.4, z1: 1.3 }],
  sun: [0.55, 0.85, -0.6],
});

// =====================================================================================================
// 4. DINER
// =====================================================================================================
const jukebox = (g: THREE.Object3D) => {
  bx(g, 0.8, 1.1, 0.6, C("#8a3a2a", "enamel"), 0, 0, 0.3, 0.03);
  lt(g, [[0.0001, 0], [0.4, 0], [0.4, 0.02], [0.0001, 0.02]], glow("#ffc070", 1.8), 0, 1.1, 0.3, 24, [Math.PI / 2, 0, 0]);
  bx(g, 0.62, 0.3, 0.02, C("#d8eef0", "glass"), 0, 0.62, 0.61, 0.01); for (let i = 0; i < 3; i++) bx(g, 0.05, 0.9, 0.02, glow(["#ff8a6a", "#8ad8ff", "#ffe08a"][i], 2.4), -0.3 + i * 0.3, 0.1, 0.61, 0.01);
  bx(g, 0.5, 0.18, 0.02, mat("mat_metal_brushed"), 0, 0.25, 0.61, 0.005);
};
defineInterior({
  id: "int_diner", name: "Diner (booths under the windows, chrome counter with stools, menu board, neon)", tags: ["diner", "restaurant", "cafe", "midcentury", "booth"],
  settings: ["urban"], periods: ["midcentury", "modern"], size: [10.25, 3.29, 8.25],
  notes: "Booths (yaw 90) against the back windows; counter along z on the right with the kitchen line behind it.",
  room: (r) => {
    const [lo, up] = pickR(r, [["#b8363a", "#7fb0a8"], ["#2f6a8a", "#e0b878"], ["#3f7a5a", "#e8c8a0"], ["#b8363a", "#8fb4c8"]]);
    return {
      w: 9, d: 7, h: 3.1, floor: "mat_tile_checker",
      wall: { upper: up, lower: lo, dado: 1.0, wainscot: "none", trim: "#c9ced4" },
      ceiling: { surf: "#e6e2d6" }, crown: { size: 0.1, col: "#c9ced4" }, skirting: { h: 0.1, col: "#2e2a2c" },
      openings: [
        ...[-3.0, -0.7].map((at) => ({ wall: "back" as const, kind: "window" as const, at, w: 1.8, h: 1.15, sill: 1.1, panes: [3, 1] as [number, number], dress: "blinds" as const, dressCol: "#e6dcc4:plastic", view: "town" as const, frameCol: "#c9ced4" })),
        { wall: "left", kind: "window", at: 0.2, w: 1.4, h: 1.15, sill: 1.1, panes: [2, 1], view: "town", frameCol: "#c9ced4" },
        { wall: "left", kind: "door", at: -1.9, w: 1.0, h: 2.15, hinge: "left", open: 0, glazedDoor: true, leafCol: lo, frameCol: "#c9ced4", id: "door_front" },
      ],
      fixtures: [
        ...[-3.0, -0.7].map((x) => ({ kind: "dome" as const, x, z: -2.82, drop: 1.05, col: lo, pool: 0.3, poolY: 0.755, poolR: 1.6 })),
        ...[-1.8, -0.5, 0.8].map((z) => ({ kind: "globe" as const, x: 2.55, z, drop: 0.8, pool: 0.22, poolY: 1.0, poolR: 1.5 })),
        { kind: "panel", x: -1.6, z: 1.0, w: 1.4, d: 0.4, pool: 0.08 },
      ],
      deco: [{ kind: "vent", wall: "right", at: 1.6, y: 2.6 }, { kind: "switch", wall: "left", at: -2.75 }, { kind: "outlet", wall: "back", at: 1.4 }],
      cutaway: { front: "omit" },
    };
  },
  items: [
    { id: "fur_diner_booth", tag: "booth_1", x: -3.0, z: -2.82, yaw: 90 },
    { id: "fur_diner_booth", tag: "booth_2", x: -0.7, z: -2.82, yaw: 90 },
    { id: "fur_diner_counter", tag: "counter", x: 2.75, z: -0.5, yaw: -90, params: { length: 3.6 } },
    ...[-1.8, -0.9, 0.0, 0.9].map((z, i) => ({ id: "fur_counter_stool", tag: `stool_${i + 1}`, x: 2.0, z, yaw: 90 })),
    ...[-2.9, -0.7].flatMap((x, i) => [
      { id: "fur_dining_table", tag: `table_${i + 1}`, x, z: 0.75, params: { length: 1.0, depth: 0.8, dress: false, wood: "enamel:#d8d0c0" } },
      { id: "fur_classroom_chair", tag: `table_${i + 1}_n`, x, z: 0.0 },
      { id: "fur_classroom_chair", tag: `table_${i + 1}_s`, x, z: 1.5, yaw: 180 },
    ]),
    { id: "fur_kitchen_counter", tag: "back_counter", x: 4.18, z: -1.4, yaw: -90, params: { length: 2.4, color: "#c9ced4", sink: true } },
    { id: "fur_stove", tag: "grill", x: 4.13, z: 0.6, yaw: -90, params: { color: "#c9ced4" } },
    { id: "fur_refrigerator", tag: "fridge", x: 4.12, z: 1.75, yaw: -90, params: { color: "#c9ced4" } },
  ],
  dress: (root, room, r) => {
    Dc.menuBoard(W(root, room, "right", -1.2, 0.01), r, 2.2, 0.85, 1.95);
    Dc.neon(W(root, room, "back", 2.4, 0.01), 2.05, pickR(r, ["#ff6a6a", "#ff8ad0", "#8ad8ff"]));
    jukebox(W(root, room, "back", 1.1, 0.02));
    Dc.clock(W(root, room, "back", 3.6, 0.01), r, 2.55, 0.2);
    Dc.framed(W(root, room, "left", -0.9, 0.01), r, 0.5, 0.4, 1.55); Dc.poster(W(root, room, "left", 1.3, 0.01), r, 0.5, 0.7, 1.35);
    Dc.framed(W(root, room, "back", -1.85, 0.01), r, 0.38, 0.5, 1.45, false);
    Dc.plant(root, r, -4.1, 0, 2.9, 1.4);
    Dc.coatHooks(W(root, room, "left", -0.9, 0.01), r, 2, 1.25);
  },
  cams: [
    A.cam("cam_main", [-3.9, 1.4, 3.15], [0.6, 1.05, -1.5], 50, "from the door side: tables, booths, counter, menu board"),
    A.cam("cam_booth", [-1.85, 1.3, -0.4], [-3.0, 0.95, -2.9], 46, "into booth 1"),
    A.cam("cam_counter", [0.4, 1.35, 2.6], [2.3, 1.05, -1.0], 48, "along the counter stools"),
  ],
  extra: [A.stand("waiter", 3.5, -0.5, [-1, 0, 0])],
  lanes: [{ x0: -4.2, x1: 1.5, z0: -1.95, z1: -0.65 }, { x0: 0.5, x1: 1.7, z0: -2.4, z1: 3.3 }, { x0: -4.2, x1: 1.5, z0: 2.25, z1: 3.3 }, { x0: 3.2, x1: 3.8, z0: -2.6, z1: 2.4 }],
  sun: [-0.45, 0.8, -0.6],
});

// =====================================================================================================
// 5. KITCHEN
// =====================================================================================================
defineInterior({
  id: "int_kitchen", name: "Family kitchen (counter + sink under the window, stove, fridge, table for four)", tags: ["kitchen", "home", "dining", "family"],
  settings: ["suburban", "rural"], periods: ["midcentury", "modern"], size: [6.64, 3.24, 5.84],
  notes: "Galley along the back wall, table in the middle, door on the left, window over the sink and one on the right.",
  room: (r) => ({
    w: 4.8, d: 4.6, h: 2.8, floor: pickR(r, ["mat_tile_terracotta", "mat_tile_checker", "mat_wood_oak_planks"]),
    wall: { upper: pickR(r, ["#8aa87a", "#7fa0b8", "#c9a75a", "#9a8ab4"]), lower: "mat_tile_subway", dado: 1.25, wainscot: "none", trim: "#ece4d2" },
    ceiling: { surf: "#ece4d2", beams: { dir: "z", n: 3, w: 0.14, h: 0.16, surf: "mat_wood_walnut" } }, crown: { size: 0.09 },
    openings: [
      { wall: "back", kind: "window", at: -1.4, w: 1.1, h: 0.95, sill: 1.25, panes: [2, 2], dress: "curtains", dressCol: pickR(r, ["mat_fabric_red_plaid", "#e8d8b0:fabric", "mat_fabric_blue_cotton"]), view: "garden" },
      { wall: "right", kind: "window", at: 0.55, w: 1.0, h: 1.2, sill: 1.0, panes: [2, 2], dress: "curtains", dressCol: "#e8d8b0:fabric", view: "garden" },
      { wall: "left", kind: "door", at: -0.9, w: 0.95, h: 2.1, hinge: "right", open: 0, leafCol: pickR(r, ["#5d7896", "#7a5a3a", "#6f8f7a"]), id: "door_back" },
    ],
    fixtures: [{ kind: "pendant", x: 0.1, z: 0.75, drop: 0.85, col: pickR(r, ["#3f6a4a", "#b8363a", "#e0b040"]), pool: 0.32, poolY: 0.745, poolR: 1.7 }, { kind: "sconce", wall: "left", at: 0.9, y: 1.8 }],
    deco: [{ kind: "radiator", wall: "right", at: 0.55, w: 0.8 }, { kind: "switch", wall: "left", at: -0.3 }, { kind: "outlet", wall: "back", at: 0.3 }],
    cutaway: { front: "omit" },
  }),
  items: [
    { id: "fur_kitchen_counter", tag: "counter", x: -0.6, z: -1.98, params: { length: 2.6, sink: true } },
    { id: "fur_stove", tag: "stove", x: 1.12, z: -1.97 },
    { id: "fur_refrigerator", tag: "fridge", x: 2.0, z: -1.92 },
    { id: "fur_dining_table", tag: "table", x: 0.1, z: 0.75, params: { length: 1.4, depth: 0.85 } },
    { id: "fur_wooden_chair", tag: "chair_1", x: -0.3, z: 0.13 }, { id: "fur_wooden_chair", tag: "chair_2", x: 0.5, z: 0.13 },
    { id: "fur_wooden_chair", tag: "chair_3", x: -0.3, z: 1.37, yaw: 180 }, { id: "fur_wooden_chair", tag: "chair_4", x: 0.5, z: 1.37, yaw: 180 },
  ],
  dress: (root, room, r) => {
    Dc.wallShelf(W(root, room, "right", -1.0, 0.01), r, 1.0, 1.65, "plates");
    Dc.wallShelf(W(root, room, "left", 0.95, 0.01), r, 0.9, 1.55, "jars");
    Dc.clock(W(root, room, "left", 0.2, 0.01), r, 2.15, 0.15);
    Dc.poster(W(root, room, "left", -1.8, 0.01), r, 0.36, 0.5, 1.4); // calendar
    // pan rail above the stove
    const pr = W(root, room, "back", 1.12, 0.01); bar(pr, [-0.5, 1.75, 0.08], [0.5, 1.75, 0.08], 0.012, mat("mat_metal_brass"));
    for (let i = 0; i < 3; i++) { const x = -0.35 + i * 0.35; pipe(pr, [[x, 1.75, 0.08], [x, 1.68, 0.1]], 0.006, mat("mat_metal_brass"), 4); cy(pr, 0.11 - i * 0.015, 0.11 - i * 0.015, 0.02, C(pickR(r, ["#3e3a3c", "#b8603e", "#8a9090"]), "metal"), x, 1.42 - i * 0.02, 0.12, 16, [Math.PI / 2, 0, 0]); bx(pr, 0.03, 0.16, 0.012, C("#3e3a3c", "metal"), x, 1.52, 0.12, 0.004); }
    Dc.plant(root, r, -1.4, 1.25, -2.25, 0.6); Dc.plant(root, r, 2.25, 1.0, 0.85, 0.65);
    Dc.clutter(root, r, "bin", -2.05, -1.0); Dc.clutter(root, r, "shoes", -2.0, -0.2, 1.4);
    // bread, bowl of fruit on the table
    const t = grp("table_set"); t.position.set(0.1, 0.745, 0.75); root.add(t);
    lt(t, [[0.0001, 0], [0.08, 0], [0.17, 0.08], [0.18, 0.09], [0.0001, 0.02]], C("#e8dcc0", "ceramic"), 0, 0, 0, 16);
    for (let i = 0; i < 5; i++) sph(t, 0.045, C(pickR(r, ["#c9573f", "#e0b040", "#7aa04a"]), "plastic"), rr(r, -0.08, 0.08), 0.1, rr(r, -0.08, 0.08));
    for (const [x, z] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) lt(t, [[0.0001, 0], [0.1, 0], [0.125, 0.018], [0.12, 0.02], [0.095, 0.006], [0.0001, 0.006]], C("#ece6d8", "ceramic"), x, 0, z, 18);
  },
  cams: [
    A.cam("cam_main", [1.9, 1.5, 2.95], [-0.6, 1.05, -1.4], 52, "3/4 from the front: counter, stove, table"),
    A.cam("cam_table", [-1.9, 1.25, 2.1], [0.6, 0.9, 0.2], 48, "family at the table"),
  ],
  extra: [A.stand("cook", 1.12, -1.25, [0, 0, -1])],
  lanes: [{ x0: -1.9, x1: 2.2, z0: -1.3, z1: -0.35 }, { x0: -2.2, x1: -0.95, z0: -1.3, z1: 2.2 }, { x0: 1.2, x1: 2.2, z0: -0.35, z1: 2.2 }],
  sun: [0.85, 0.7, -0.35],
});

// =====================================================================================================
// 6. LIBRARY / READING ROOM
// =====================================================================================================
const ladder = (g: THREE.Object3D) => {
  const w = mat("mat_wood_walnut");
  for (const x of [-0.22, 0.22]) bx(g, 0.05, 2.5, 0.05, w, x, 0, 0.55, 0.006, [-0.2, 0, 0], true);
  for (let i = 1; i < 8; i++) bar(g, [-0.22, i * 0.3, 0.55 - i * 0.3 * Math.tan(0.2) + 0.0], [0.22, i * 0.3, 0.55 - i * 0.3 * Math.tan(0.2)], 0.018, w, 6);
  bar(g, [-0.4, 2.45, 0.08], [0.4, 2.45, 0.08], 0.015, mat("mat_metal_brass"));
};
defineInterior({
  id: "int_library", name: "Library / reading room (panelled, coffered ceiling, chandelier, reading tables, armchairs)", tags: ["library", "reading_room", "study", "palace", "school", "books"],
  settings: ["school", "palace", "urban"], periods: ["victorian", "early20c", "midcentury"], size: [9.25, 3.99, 7.82],
  notes: "Shelves on the back and left walls, tall curtained windows on the right; reading corner front-right; piano front-left.",
  room: (r) => ({
    w: 8, d: 7.5, h: 3.6, floor: "mat_parquet_herringbone",
    wall: { upper: pickR(r, ["#4f6a5a", "#4a5a7a", "#7a3a3a", "#5a6a4a"]), lower: "mat_wood_walnut", dado: 1.0, wainscot: "panel", trim: "#d8c8a0" },
    ceiling: { surf: "#e8dcc0", coffers: 4 }, crown: { size: 0.2 }, skirting: { h: 0.18 },
    openings: [
      ...[-1.8, 1.1].map((at) => ({ wall: "right" as const, kind: "window" as const, at, w: 1.4, h: 2.2, sill: 0.75, panes: [2, 4] as [number, number], dress: "curtains" as const, dressCol: "mat_fabric_green_velvet", view: "garden" as const })),
      { wall: "back", kind: "door", at: 0, w: 1.2, h: 2.3, hinge: "left", open: 18, leafCol: "#5a3a28", id: "door_main" },
    ],
    fixtures: [{ kind: "chandelier", x: -0.3, z: 0.2, drop: 1.0, arms: 8, pool: 0.3 }, { kind: "sconce", wall: "right", at: -0.35, y: 2.0 }, { kind: "sconce", wall: "back", at: -0.95, y: 2.3, pool: 0.25 }, { kind: "sconce", wall: "back", at: 0.95, y: 2.3, pool: 0.25 }],
    deco: [{ kind: "radiator", wall: "right", at: -0.35, w: 0.7 }],
    cutaway: { front: "omit" },
  }),
  items: [
    ...[-3.4, -2.4, -1.4, 1.4, 2.4, 3.4].map((x, i) => ({ id: "fur_bookshelf", tag: `shelf_b${i + 1}`, x, z: -3.57, params: { w: 1.0, h: 2.4, wood: "walnut" } })),
    ...[-2.4, -1.4, -0.4, 0.6].map((z, i) => ({ id: "fur_bookshelf", tag: `shelf_l${i + 1}`, x: -3.83, z, yaw: 90, params: { w: 1.0, h: 2.4, wood: "walnut" } })),
    { id: "fur_dining_table", tag: "reading_table", x: -1.2, z: -0.6, params: { length: 1.6, depth: 0.9, dress: false, wood: "walnut" } },
    { id: "fur_wooden_chair", tag: "chair_1", x: -1.6, z: -1.25, params: { wood: "walnut" } }, { id: "fur_wooden_chair", tag: "chair_2", x: -0.8, z: -1.25, params: { wood: "walnut" } },
    { id: "fur_wooden_chair", tag: "chair_3", x: -1.6, z: 0.05, yaw: 180, params: { wood: "walnut" } }, { id: "fur_wooden_chair", tag: "chair_4", x: -0.8, z: 0.05, yaw: 180, params: { wood: "walnut" } },
    { id: "fur_desk_lamp", tag: "lamp_1", x: -1.65, z: -0.75, y: 0.74, params: { kind: "banker" } }, { id: "fur_desk_lamp", tag: "lamp_2", x: -0.75, z: -0.45, y: 0.74, yaw: 180, params: { kind: "banker" } },
    { id: "fur_rug", tag: "rug", x: 2.0, z: 1.7, params: { w: 2.6, d: 1.8 } },
    { id: "fur_armchair", tag: "armchair_1", x: 1.3, z: 1.85, yaw: 30, params: { fabric: "mat_leather_brown" } },
    { id: "fur_armchair", tag: "armchair_2", x: 3.0, z: 1.35, yaw: -60, params: { fabric: "mat_leather_brown" } },
    { id: "fur_floor_lamp", tag: "floor_lamp", x: 2.75, z: 2.55 },
    { id: "fur_piano", tag: "piano", x: -3.68, z: 2.3, yaw: 90 },
    { id: "fur_stool", tag: "piano_stool", x: -2.95, z: 2.3, yaw: -90, params: { wood: "walnut" } },
  ],
  dress: (root, room, r) => {
    ladder(W(root, room, "back", -2.4, 0.18));
    const st = grp("globe_stand"); st.position.set(3.3, 0, -1.15); root.add(st); lt(st, [[0.0001, 0], [0.2, 0], [0.18, 0.03], [0.04, 0.1], [0.05, 0.6], [0.12, 0.64], [0.0001, 0.66]], mat("mat_wood_walnut"), 0, 0, 0, 16);
    Dc.globe(root, r, 3.3, 0.64, -1.15);
    Dc.framed(W(root, room, "right", -0.35, 0.01), r, 0.6, 0.75, 1.15, true);
    Dc.clock(W(root, room, "left", 1.65, 0.01), r, 2.6, 0.2);
    Dc.framed(W(root, room, "left", 1.65, 0.01), r, 0.9, 0.6, 1.55, true);
    // books left on the reading table, a side table with tea in the reading corner
    const t = grp("table_books"); t.position.set(-1.2, 0.74, -0.6); root.add(t);
    for (let i = 0; i < 3; i++) bx(t, rr(r, 0.16, 0.22), 0.04, 0.26, C(pickR(r, ["#8c2f3a", "#2f4f7a", "#3f6a4a", "#b8863a"]), "matte"), 0.15 + rr(r, -0.02, 0.02), i * 0.04, 0.05, 0.004, [0, rr(r, -0.3, 0.3), 0]);
    bx(t, 0.34, 0.012, 0.26, mat("mat_paper_old"), -0.25, 0, 0.1, 0, [0, 0.2, 0]);
    const s = grp("side_table"); s.position.set(2.05, 0, 2.35); root.add(s); lt(s, [[0.0001, 0], [0.18, 0], [0.04, 0.05], [0.03, 0.5], [0.25, 0.52], [0.25, 0.55], [0.0001, 0.55]], mat("mat_wood_walnut"), 0, 0, 0, 18);
    lt(s, [[0.0001, 0], [0.04, 0], [0.045, 0.07], [0.0001, 0.07]], C("#ece6d8", "ceramic"), 0.08, 0.55, 0, 12);
    Dc.plant(root, r, 3.5, 0, 3.2, 1.6);
    lightPool(root, [-0.3, 0.004, 0.2], [0, 1, 0], 4.2, 4.2, "#ffc070", 0.12);
  },
  cams: [
    A.cam("cam_main", [0.6, 1.55, 3.9], [-1.4, 1.3, -2.4], 52, "panelled room, shelves, reading table, chandelier"),
    A.cam("cam_reading", [-0.2, 1.3, 3.75], [2.3, 0.95, 0.7], 46, "reading corner: armchairs, floor lamp, windows"),
    A.cam("cam_table", [0.7, 1.35, -1.8], [-1.6, 0.9, -0.4], 46, "reading table with banker's lamps"),
  ],
  extra: [A.stand("browse_back", -1.9, -2.9, [0, 0, -1])],
  lanes: [{ x0: -0.2, x1: 1.0, z0: -3.0, z1: 3.7 }, { x0: -3.4, x1: 3.5, z0: -3.0, z1: -1.6 }, { x0: -3.3, x1: 0.9, z0: 0.6, z1: 1.6 }],
  sun: [1, 0.7, 0.25],
});
void sph;
