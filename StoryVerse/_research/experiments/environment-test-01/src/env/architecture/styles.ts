// Period styles: the SAME 10 x 8 m two-storey footprint composed in different periods. Each style changes structure
// (floor heights, plinth, wall build-up, window type/proportion/head, roof form + pitch + overhang, ornament, door),
// not just colours. Used by the variation sheet (arch_period scene) and as the seed of the 150-building expansion.
import { buildBuilding, type BuildingSpec, type MassSpec } from "./composer";
import type { WindowSpec, DoorSpec } from "./components/openings";
import { setPeriod } from "./preview";

const WHITE = "#ece6d8:paint", CREAM = "#e8dfc9:paint";
export type StyleRow = { period: string; floorH: number; plinth: string; wall: string; window: string; roof: string; ornament: string };
export const STYLE_TABLE: StyleRow[] = [];
const row = (r: StyleRow) => STYLE_TABLE.push(r);

export const periodHouse = (period: string): BuildingSpec => {
  const base = { w: 10, d: 8, floors: 2 } as const;
  let m: MassSpec, age = 0.2;
  switch (period) {
    case "medieval": {
      const win: WindowSpec = { type: "leaded", w: 0.85, h: 1.0, leaves: 2, frame: "#5a4030:paint", sill: "mat_wood_oak_planks", reveal: 0.06 };
      m = { ...base, groundH: 2.5, floorH: 2.4, plinthH: 0.35, wall: "mat_plaster_white_lime", wallT: 0.25, halfTimber: "#4a3426:paint", plinth: "mat_stone_rubble",
        roof: { kind: "gable", pitch: 52, overhang: 0.6, thick: 0.38, mat: "mat_roof_thatch", soffit: "mat_roof_thatch", fascia: "mat_roof_thatch", ridge: "thatch", ridgeMat: "mat_roof_thatch" },
        front: { xs: [-3, -0.6, 2.8], win, door: { bay: 1, spec: { type: "plank", w: 0.98, h: 2.1, shape: "tudor", leaf: "mat_wood_oak_planks", frame: "#4a3426:paint" } } }, back: { bays: 3, win }, left: { bays: 1, win }, right: { bays: 1, win },
        chimneys: [{ x: 5.4, z: 0, external: true, mat: "mat_stone_rubble" }] };
      age = 0.85; break;
    }
    case "georgian": {
      const win: WindowSpec = { type: "sash", w: 1.0, h: 1.9, cols: 3, rows: 2, frame: WHITE, sill: "mat_stone_ashlar", head: "keystone", headMat: "mat_stone_ashlar", reveal: 0.14 };
      const door: DoorSpec = { type: "panel", w: 1.1, h: 2.3, shape: "round", transom: 0.6, leaf: "#2e3a4e:paint", frame: WHITE, casing: WHITE, hood: "pediment", hoodMat: WHITE };
      m = { ...base, groundH: 3.4, floorH: 3.1, plinthH: 0.6, wall: "mat_brick_red", wallT: 0.38, plinth: "mat_stone_ashlar", quoins: "mat_stone_ashlar", cornice: { mat: CREAM, kind: "dentil", h: 0.45 },
        roof: { kind: "hip", pitch: 30, overhang: 0.25, thick: 0.16, mat: "mat_roof_slate", soffit: CREAM, fascia: CREAM, ridge: "box" },
        front: { bays: 5, margin: 0.8, win, door: { bay: 2, spec: door, cheeks: "mat_stone_ashlar", rail: "iron" } }, back: { bays: 4, win }, left: { bays: 2, win }, right: { bays: 2, win },
        chimneys: [{ x: -3.4, z: 0, w: 1.2, mat: "mat_brick_red" }, { x: 3.4, z: 0, w: 1.2, mat: "mat_brick_red" }] };
      age = 0.1; break;
    }
    case "victorian": {
      const win: WindowSpec = { type: "sash", w: 1.0, h: 2.2, shape: "segmental", cols: 2, rows: 1, frame: CREAM, sill: "mat_stone_ashlar", head: "voussoir", headMat: "mat_stone_ashlar", reveal: 0.14 };
      m = { ...base, groundH: 3.6, floorH: 3.3, plinthH: 0.7, wall: "mat_brick_red", wallT: 0.36, plinth: "mat_stone_ashlar", strings: "mat_stone_ashlar",
        roof: { kind: "gable", along: "z", pitch: 50, overhang: 0.45, gableOverhang: 0.4, thick: 0.18, mat: "mat_roof_slate", soffit: CREAM, fascia: CREAM, bargeboard: CREAM, finial: "#3a3a3c:metal", gutters: true, ridge: "box", ridgeMat: "#5a5f66:metal" },
        front: { bays: 2, win, door: { bay: 0, spec: { type: "glazed", w: 1.05, h: 2.3, transom: 0.45, leaf: "#5a2e2a:paint", frame: CREAM, hood: "bracketed", hoodMat: CREAM } }, gableWin: { ...win, w: 0.8, h: 1.4, shape: "round" } }, back: { bays: 2, win }, left: { bays: 3, win }, right: { bays: 3, win },
        chimneys: [{ x: -3.0, z: -1.5, mat: "mat_brick_red" }] };
      age = 0.2; break;
    }
    case "craftsman": {
      const win: WindowSpec = { type: "sash", w: 1.2, h: 1.6, cols: 3, rows: 1, frame: "#e4dcc6:paint", sill: "#e4dcc6:paint", casing: "#e4dcc6:paint", casingW: 0.14, reveal: 0.06 };
      m = { ...base, groundH: 3.0, floorH: 2.8, plinthH: 0.6, wall: "#8a9a78:paint", wallT: 0.16, siding: { kind: "lap", mat: "#8a9a78:paint", corner: "#e4dcc6:paint" }, plinth: "mat_stone_rubble",
        roof: { kind: "gable", along: "z", pitch: 28, overhang: 0.85, gableOverhang: 0.8, thick: 0.16, mat: "mat_roof_shingle", soffit: "mat_wood_oak_planks", fascia: "#e4dcc6:paint", rafterTails: true, brackets: "#e4dcc6:paint", ridge: "box", gutters: true },
        front: { bays: 2, win, door: { bay: 1, spec: { type: "glazed", w: 1.0, h: 2.2, leaf: "#7a5236:paint", frame: "#e4dcc6:paint", casing: "#e4dcc6:paint" } } }, back: { bays: 2, win }, left: { bays: 3, win }, right: { bays: 3, win } };
      age = 0.15; break;
    }
    case "mediterranean": {
      const win: WindowSpec = { type: "casement", w: 0.9, h: 1.5, cols: 1, rows: 3, leaves: 2, frame: "#e9e2d2:paint", sill: "mat_stone_ashlar", shutters: { mat: "#4f7a82:paint" }, reveal: 0.22 };
      m = { ...base, groundH: 3.1, floorH: 2.9, plinthH: 0.25, wall: "mat_stucco_ochre", wallT: 0.45, plinth: "mat_stone_ashlar",
        roof: { kind: "hip", pitch: 22, overhang: 0.6, thick: 0.14, mat: "mat_roof_clay", soffit: "mat_wood_walnut", fascia: "mat_wood_walnut", rafterTails: true, ridge: "round" },
        front: { bays: 3, win, door: { bay: 1, spec: { type: "panel", w: 1.1, h: 2.3, shape: "round", leaf: "#6a4a32:paint", frame: "#e9e2d2:paint", head: "keystone", headMat: "mat_stone_ashlar", reveal: 0.25 } } }, back: { bays: 3, win }, left: { bays: 2, win }, right: { bays: 2, win } };
      age = 0.35; break;
    }
    case "midcentury": {
      const win: WindowSpec = { type: "ribbon", w: 3.6, h: 1.4, cols: 3, frame: "#8a9098:metal", sill: "mat_concrete_cast", reveal: 0.12 };
      m = { ...base, floors: 1, groundH: 3.2, floorH: 3.2, plinthH: 0.3, wall: "mat_brick_painted_white", wallT: 0.3, plinth: "mat_stone_rubble",
        roof: { kind: "hip", pitch: 14, overhang: 1.1, thick: 0.2, mat: "mat_roof_shingle", soffit: "mat_wood_oak_planks", fascia: "#5a4a3e:paint", gutters: true, ridge: "box" },
        front: { xs: [-2.4, 2.3], pattern: ["wd"], win, sill: 0.9, door: { bay: 1, spec: { type: "glazed", w: 1.0, h: 2.2, leaf: "#c9733e:enamel", frame: "#8a9098:metal" } } }, back: { bays: 2, win, sill: 0.9 }, left: { bays: 1, win: { ...win, w: 2.4 }, sill: 0.9 }, right: { bays: 1, win: { ...win, w: 2.4 }, sill: 0.9 },
        chimneys: [{ x: 2.6, z: -1, w: 1.0, d: 0.7, mat: "mat_stone_rubble", above: 0.5 }] };
      age = 0.05; break;
    }
    case "modern": {
      const win: WindowSpec = { type: "storefront", w: 4.0, h: 2.6, cols: 3, frame: "#3a3c40:metal", sill: null, reveal: 0.3 };
      m = { ...base, groundH: 3.2, floorH: 3.1, plinthH: 0.1, wall: "mat_plaster_white_lime", wallT: 0.3, parapetH: 0.4,
        roof: { kind: "flat", pitch: 0, overhang: 0, mat: "mat_concrete_pavement", parapet: { h: 0.4, coping: "mat_metal_brushed" } },
        front: { xs: [-2.4, 2.6], pattern: ["wd", "ww"], win, winTop: { type: "ribbon", w: 4.0, h: 1.6, cols: 3, frame: "#3a3c40:metal", sill: null, reveal: 0.35 }, sill: 0.05, door: { bay: 1, spec: { type: "shop", w: 1.2, h: 2.4, leaf: "#3a3c40:metal", frame: "#3a3c40:metal", reveal: 0.3 }, steps: false } },
        back: { bays: 2, win: { type: "ribbon", w: 3, h: 1.4, cols: 2, frame: "#3a3c40:metal", sill: null } }, left: { blank: true }, right: { bays: 1, win: { type: "ribbon", w: 1.2, h: 2.2, frame: "#3a3c40:metal", sill: null } } };
      if (m.front) m.front.xs = [-2.4, 2.6];
      age = 0; break;
    }
    default: { // industrial
      const win: WindowSpec = { type: "industrial", w: 1.8, h: 2.4, shape: "segmental", cols: 3, rows: 4, frame: "#3c4a4e:enamel", sill: "mat_stone_ashlar", head: "voussoir", headMat: "mat_brick_yellow_flemish", reveal: 0.2 };
      m = { ...base, groundH: 3.8, floorH: 3.6, plinthH: 0.3, wall: "mat_brick_yellow_flemish", wallT: 0.4, plinth: "mat_concrete_cast", strings: "mat_brick_red", parapetH: 0.8,
        roof: { kind: "flat", pitch: 0, overhang: 0, mat: "mat_concrete_pavement", parapet: { h: 0.8, coping: "mat_stone_ashlar" } },
        front: { bays: 3, win, door: { bay: 1, spec: { type: "barn", w: 2.4, h: 2.9, leaf: "#3c4a4e:enamel", frame: "#3c4a4e:enamel" }, steps: false } }, back: { bays: 3, win }, left: { bays: 2, win }, right: { bays: 2, win } };
      age = 0.4;
    }
  }
  return { id: "period_" + period, age, masses: [m] };
};
export const PERIODS = ["medieval", "georgian", "victorian", "craftsman", "mediterranean", "industrial", "midcentury", "modern"];
setPeriod((p, seed, lod) => buildBuilding(periodHouse(p), { seed, lod }));

row({ period: "medieval", floorH: 2.4, plinth: "0.35 rubble", wall: "plaster + half-timber (posts/rails/braces)", window: "small leaded casements", roof: "thatch gable 52 deg, 0.38 m thick, rounded ridge", ornament: "external shouldered chimney, lean + sag" });
row({ period: "georgian", floorH: 3.1, plinth: "0.6 ashlar", wall: "brick, stone quoins", window: "6/6 sash, keystone lintel, 5-bay symmetry", roof: "hip slate 30 deg, small overhang", ornament: "dentil cornice, fanlight door with pediment, twin chimneys" });
row({ period: "victorian", floorH: 3.3, plinth: "0.7 ashlar", wall: "brick, stone string course", window: "tall 2/2 segmental sash with voussoirs", roof: "steep front gable 50 deg, bargeboard + finial", ornament: "bracketed door hood, arched gable window" });
row({ period: "craftsman", floorH: 2.8, plinth: "0.6 rubble", wall: "lap siding (real boards), wide casings", window: "3-over-1 grouped sash", roof: "low gable 28 deg, 0.85 m eaves, rafter tails, brackets", ornament: "glazed door, corner boards" });
row({ period: "mediterranean", floorH: 2.9, plinth: "0.25 ashlar", wall: "ochre stucco, 0.45 m walls", window: "casement + louvred shutters, deep reveal", roof: "clay hip 22 deg, rafter tails", ornament: "arched door with keystone" });
row({ period: "industrial", floorH: 3.6, plinth: "0.3 concrete", wall: "yellow stock brick, red bands", window: "segmental multi-pane steel", roof: "flat + parapet", ornament: "voussoirs, loading door" });
row({ period: "midcentury", floorH: 3.2, plinth: "0.3 rubble", wall: "painted brick, single storey", window: "ribbon bands", roof: "low hip 14 deg, 1.1 m eaves", ornament: "stone chimney, coloured door" });
row({ period: "modern", floorH: 3.1, plinth: "0.1", wall: "white render", window: "floor-to-ceiling glazing + ribbon", roof: "flat, thin metal coping", ornament: "none (proportion only)" });
