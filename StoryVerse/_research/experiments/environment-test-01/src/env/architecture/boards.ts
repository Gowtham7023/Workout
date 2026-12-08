// Component boards for the review sheet (arch_comp scene): each board lays out one family of components side by side.
import * as THREE from "three";
import { rng } from "../core/rand";
import { mergeByMaterial } from "../core/geom";
import { R, cb, panelGeo, type P2 } from "./kit";
import { windowUnit, windowState, doorUnit, type WindowSpec, type DoorSpec } from "./components/openings";
import { buildRoof, coneRoof, domeRoof, type RoofSpec } from "./components/roofs";
import { column, railing, steps, stair, chimney, stack, awning, signBoard, cupola, type ColumnKind, type RailKind } from "./components/parts";
import { balcony, porch } from "./components/porch";
import { BOARDS } from "./preview";

const WHITE = "#ece6d8:paint";
/** a wall strip with units set into real holes */
const wallWith = (wallMat: string, h: number, items: { x: number; y: number; unit: { group: THREE.Group; hole: P2[] } }[], L: number) => {
  const g = new THREE.Group(), holes = items.map((i) => i.unit.hole.map(([a, b]) => [a + i.x, b + i.y] as P2));
  const w = new THREE.Mesh(panelGeo([[-L / 2, 0], [L / 2, 0], [L / 2, h], [-L / 2, h]], 0.35, holes), R(wallMat)); g.add(w);
  for (const i of items) { i.unit.group.position.set(i.x, i.y, 0); g.add(i.unit.group); }
  g.add(cb(L + 0.2, 0.3, 0.45, "mat_stone_ashlar", 0, 0.15, -0.1));
  return g;
};
const windowsBoard = (seed: number) => {
  const r = rng(seed), st = () => ({ ...windowState(r), shutter: "open" as const, curtain: "#a9473f:fabric", flowers: false });
  const specs: WindowSpec[] = [
    { type: "sash", w: 1.0, h: 1.8, cols: 3, rows: 2, frame: WHITE, sill: WHITE, casing: WHITE, shutters: { mat: "#3f5a46:paint" }, head: "hood", headMat: WHITE, reveal: 0.08 },
    { type: "sash", w: 1.1, h: 2.2, shape: "segmental", cols: 2, rows: 1, frame: WHITE, sill: "mat_stone_ashlar", head: "voussoir", headMat: "mat_stone_ashlar", reveal: 0.16 },
    { type: "casement", w: 1.0, h: 1.6, cols: 1, rows: 3, leaves: 2, frame: "#e9e2d2:paint", sill: "mat_stone_ashlar", shutters: { mat: "#4f7a82:paint" }, reveal: 0.2 },
    { type: "casement", w: 1.1, h: 2.3, shape: "round", cols: 1, rows: 4, leaves: 2, frame: WHITE, sill: "mat_stone_ashlar", head: "keystone", headMat: "mat_stone_ashlar", reveal: 0.2 },
    { type: "leaded", w: 0.9, h: 1.1, leaves: 2, frame: "#5a4030:paint", sill: "mat_wood_oak_planks", reveal: 0.08 },
    { type: "fixed", w: 0.9, h: 2.4, shape: "pointed", rise: 0.7, cols: 2, rows: 5, frame: "#4a4a50:metal", glass: "#6a8aa0:glass", sill: "mat_stone_ashlar", head: "voussoir", headMat: "mat_stone_ashlar", reveal: 0.25 },
    { type: "industrial", w: 2.0, h: 2.6, shape: "segmental", cols: 4, rows: 5, frame: "#3c4a4e:enamel", sill: "mat_stone_ashlar", reveal: 0.18 },
    { type: "fixed", shape: "circle", w: 1.1, h: 1.1, cols: 2, rows: 2, frame: WHITE, sill: null, head: "voussoir", headMat: "mat_stone_ashlar" },
    { type: "storefront", w: 2.6, h: 2.8, cols: 2, frame: "#9c3b34:enamel", sill: null, reveal: 0.12 },
    { type: "ribbon", w: 3.0, h: 1.6, cols: 3, frame: "#8a9098:metal", sill: "mat_concrete_cast", reveal: 0.15 },
  ];
  const items: { x: number; y: number; unit: ReturnType<typeof windowUnit> }[] = []; let x = -11.0;
  for (const s of specs) { const u = windowUnit(s, st(), 0, r, 0.35); const y = s.type === "storefront" ? 0.35 : 0.9; items.push({ x: x + s.w / 2, y, unit: u }); x += s.w + (s.shutters ? 1.4 : 0.8); }
  return wallWith("mat_brick_red", 3.8, items, 25);
};
const doorsBoard = (seed: number) => {
  const r = rng(seed);
  const specs: DoorSpec[] = [
    { type: "panel", w: 1.05, h: 2.2, transom: 0.4, leaf: "#7a3a2e:paint", frame: WHITE, casing: WHITE, hood: "bracketed", hoodMat: WHITE },
    { type: "double", w: 1.8, h: 2.5, shape: "round", transom: 0.75, leaf: "#2f4a3c:paint", frame: WHITE, head: "voussoir", headMat: "mat_stone_ashlar", reveal: 0.3 },
    { type: "glazed", w: 1.05, h: 2.25, leaf: "#33465c:paint", frame: WHITE, casing: WHITE, hood: "pediment", hoodMat: WHITE },
    { type: "castle", w: 1.6, h: 2.7, shape: "round", leaf: "mat_wood_oak_planks", frame: "mat_wood_walnut", head: "voussoir", headMat: "mat_stone_rubble", reveal: 0.4 },
    { type: "plank", w: 0.98, h: 2.15, shape: "tudor", rise: 0.35, leaf: "mat_wood_oak_planks", frame: "#4a3426:paint" },
    { type: "shop", w: 1.3, h: 2.5, transom: 0.5, leaf: "#9c3b34:enamel", frame: "#9c3b34:enamel", hood: "canopy", hoodMat: "mat_concrete_cast" },
    { type: "barn", w: 2.8, h: 3.0, leaf: "mat_wood_red_barn", frame: WHITE },
  ];
  const items: { x: number; y: number; unit: ReturnType<typeof doorUnit> }[] = []; let x = -11.5;
  for (const s of specs) { const u = doorUnit(s, 0, r, 0.35); items.push({ x: x + s.w / 2, y: 0.3, unit: u }); x += s.w + 1.6; }
  return wallWith("mat_stucco_ochre", 4.2, items, 25);
};
const roofsBoard = (seed: number) => {
  const r = rng(seed), g = new THREE.Group();
  const kinds: [string, Partial<RoofSpec>][] = [
    ["gable", { kind: "gable", pitch: 40, mat: "mat_roof_slate", gutters: true, bargeboard: WHITE, finial: "#3a3a3c:metal" }], ["hip", { kind: "hip", pitch: 30, mat: "mat_roof_clay", rafterTails: true, soffit: "mat_wood_walnut", ridge: "round" }],
    ["mansard", { kind: "mansard", pitch: 18, lower: { pitch: 72, rise: 2.0 }, mat: "mat_roof_slate", brackets: WHITE }], ["gambrel", { kind: "gambrel", pitch: 26, lower: { pitch: 62, rise: 1.8 }, mat: "mat_roof_wood_shake", bargeboard: WHITE }],
    ["pagoda", { kind: "pagoda", pitch: 34, curve: 1.9, upturn: 0.6, overhang: 1.1, mat: "mat_roof_slate", soffit: "mat_wood_walnut", ridge: "round" }], ["pyramid", { kind: "pyramid", pitch: 45, mat: "mat_roof_shingle", finial: "#3a3a3c:metal" }],
    ["sawtooth", { kind: "sawtooth", pitch: 25, teeth: 3, mat: "mat_metal_corrugated" }], ["flat", { kind: "flat", mat: "mat_concrete_pavement", parapet: { h: 0.6, coping: "mat_stone_ashlar" } }],
    ["thatch", { kind: "gable", pitch: 52, mat: "mat_roof_thatch", thick: 0.38, overhang: 0.55, soffit: "mat_roof_thatch", fascia: "mat_roof_thatch", ridge: "thatch", ridgeMat: "mat_roof_thatch", sag: 0.12 }],
  ];
  kinds.forEach(([, s], i) => {
    const cx = (i % 5) * 7.5 - 15, cz = Math.floor(i / 5) * -8 + 4, hx = 2.6, hz = 2.0, ey = 2.4;
    const b = new THREE.Group(); b.position.set(cx, 0, cz);
    b.add(cb(2 * hx, ey + (s.kind === "flat" ? 0.6 : 0), 2 * hz, s.kind === "pagoda" ? "mat_plaster_white_lime" : "mat_plaster_cream", 0, (ey + (s.kind === "flat" ? 0.6 : 0)) / 2, 0));
    const rf = buildRoof({ overhang: 0.4, thick: 0.15, soffit: WHITE, fascia: WHITE, ...s } as RoofSpec, hx, hz, ey, 0, r, 0.25);
    b.add(rf.group);
    // gable infill (end walls follow the roof profile)
    for (const sx of [-1, 1]) { const pts: P2[] = [[-hz, ey], [hz, ey]]; for (let k = 12; k >= 0; k--) { const c = -hz + (2 * hz * k) / 12; pts.push([c, rf.wallTop(sx > 0 ? "+x" : "-x", c) ?? ey]); }
      const w = new THREE.Mesh(panelGeo(pts.map(([a, y]) => [a, y - ey] as P2), 0.2), R(s.kind === "pagoda" ? "mat_plaster_white_lime" : "mat_plaster_cream")); w.position.set(sx * hx, ey, 0); w.rotation.y = sx * Math.PI / 2; b.add(w); }
    g.add(b);
  });
  const t = new THREE.Group(); t.add(cb(3.2, 3, 3.2, "mat_stone_ashlar", 0, 1.5, 0), coneRoof(1.8, 3.5, 3, "mat_roof_slate")); t.position.set(15, 0, -4); g.add(t);
  return g;
};
const columnsBoard = () => {
  const g = new THREE.Group(), ks: ColumnKind[] = ["doric", "tuscan", "ionic", "corinthian", "turned", "lacquer", "chamfered", "square", "timber"];
  ks.forEach((k, i) => { const c = column(k, k === "turned" || k === "chamfered" || k === "timber" ? 2.8 : 4.2, k === "turned" ? 0.22 : k === "lacquer" ? 0.4 : k === "timber" ? 0.24 : 0.6, k === "turned" ? WHITE : k === "lacquer" ? "#8a3a2e:paint" : k === "timber" ? "mat_wood_oak_planks" : "mat_marble_white", 0, k === "lacquer" ? "mat_stone_ashlar" : undefined); c.position.x = -8 + i * 2; g.add(c); });
  return g;
};
const stairsBoard = () => {
  const g = new THREE.Group(), r = rng(3);
  const s1 = steps(2.2, 0.9, "mat_stone_ashlar", { landing: 0.6, cheeks: "mat_stone_ashlar", rail: "iron", lod: 0 }); s1.group.position.set(-8, 0, 1); g.add(s1.group);
  g.add(cb(3, 0.9, 1.5, "mat_stone_ashlar", -8, 0.45, 1 - s1.depth - 0.6));
  const s2 = stair(1.0, 2.8, "mat_wood_oak_planks", "baluster", WHITE, 0); s2.group.position.set(-4, 0, 1.2); g.add(s2.group);
  g.add(cb(1.4, 0.1, 1.2, "mat_wood_oak_planks", -4, 2.75, 1.2 - s2.run - 0.5));
  const kinds: RailKind[] = ["baluster", "turned", "picket", "iron", "glass", "lattice", "solid", "rope"];
  kinds.forEach((k, i) => { g.add(railing([-1.5 + i * 0.1, 0, 2 - i * 0.9], [3.5, 0, 2 - i * 0.9], k === "picket" ? 1.0 : 0.95, k, k === "iron" ? "#2e2a2c:metal" : k === "glass" ? "#8a9098:metal" : k === "rope" ? "#a8916a:fabric" : k === "solid" ? "mat_stone_rubble" : WHITE, 0, { postStep: 1.6, postMat: k === "rope" ? "mat_wood_weathered" : undefined })); });
  void r;
  return g;
};
const partsBoard = (seed: number) => {
  const r = rng(seed), g = new THREE.Group();
  g.add(chimney(-9, 0, 0, 3.2, 0.9, 0.6, "mat_brick_red", 0, r, { pots: 2, capMat: "mat_stone_ashlar" }));
  g.add(chimney(-7, 0, 0, 4.0, 0.8, 0.7, "mat_stone_rubble", 0, r, { shoulders: true, pots: 1 }));
  const s = stack(8, 0.7, "mat_brick_red", "mat_brick_yellow_flemish", 0); s.position.set(-4.5, 0, 0); g.add(s);
  const c = cupola(2.0, 3.4, WHITE, "mat_roof_slate", "#e8dfc9:paint", 0); c.position.set(-1.2, 0, 0); g.add(c);
  const wall = cb(6, 4.5, 0.3, "mat_brick_yellow_flemish", 3.5, 2.25, -0.15); g.add(wall);
  const a = awning(4.6, 1.4, 0.7, ["#a8463c:fabric", "#e8dcc0:fabric"], 0); a.position.set(3.5, 2.6, 0); g.add(a);
  const sb = signBoard(4.6, 0.7, "#2e4a5a:enamel", "#efe3c4:paint", r, 0, "#d9cfb8:paint"); sb.position.set(3.5, 2.75, 0); g.add(sb);
  const b = balcony(3.0, 1.0, "mat_stone_ashlar", "iron", "#2e2a2c:metal", 0); b.position.set(3.5, 3.6, 0); g.add(b);
  const pw = cb(6.5, 3.6, 0.2, "mat_wood_painted_white", 10.5, 1.8, -0.1); g.add(pw);
  const p = porch({ w: 6, depth: 2.4, floorY: 0.6, eaveY: 3.2, post: "turned", postDia: 0.2, postMat: WHITE, rail: "baluster", railMat: WHITE, deckMat: "mat_wood_oak_planks", roofMat: "mat_roof_slate", stepsX: [0], stepsW: 1.6, brackets: WHITE }, 0, r);
  p.group.position.set(10.5, 0, 0); g.add(p.group);
  const d = domeRoof(1.6, 2.6, "mat_metal_painted_green", "mat_stone_ashlar", 0); d.position.set(17, 2.6, 0); g.add(d, cb(3.6, 2.6, 3.6, "mat_stone_ashlar", 17, 1.3, 0));
  return g;
};
BOARDS.push((s) => mergeByMaterial(windowsBoard(s)), (s) => mergeByMaterial(doorsBoard(s)), (s) => mergeByMaterial(roofsBoard(s)), () => mergeByMaterial(columnsBoard()), () => mergeByMaterial(stairsBoard()), (s) => mergeByMaterial(partsBoard(s)));
