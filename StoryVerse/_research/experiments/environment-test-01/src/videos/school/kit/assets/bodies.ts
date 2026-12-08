// Body types (authored torso contours + proportions). Torso space: x in torso half-widths (front belly = 1), y from 0 at
// the shoulder line to 1 at the torso bottom (the hip line sits just above). Proportions are fractions of total height T.
import { P, Multi, S } from "../shape";

export type BodyType = {
  id: string; name: string; tags: string[];
  torso: Multi;
  head: number;     // head height / T
  aspectK?: number; // extra head width factor
  torsoLen: number; // shoulder line -> torso bottom, / T
  halfW: number;    // torso half-width at the belly, / head half-width
  leg: number;      // hip joint -> ground, / T
  arm: number;      // shoulder -> wrist, / T
  shoulder: number; // shoulder joint x, / torso half-width
  stance: number;   // feet apart, / torso half-width
  bend?: number;    // resting spine bend (radians; elders lean)
};

const T = (front: P[], q: P[], side: P[]): Multi => ({ front: S(front), q: S(q), side: S(side) });
const mirrorX = (pts: P[]): P[] => pts.map(([x, y]) => [-x, y] as P);
/** build a torso multi from a front half-profile (right side, top -> bottom) + a side profile (front = right) */
const sym = (half: P[]): P[] => [...half, ...mirrorX(half.slice(1, -1)).reverse()];

// T01 standard: rounded trapezoid, narrow shoulders, soft belly, almost flat seat (the primary reference body)
const T01h: P[] = [[0, -0.05], [0.48, -0.035], [0.74, 0.03], [0.84, 0.2], [0.9, 0.46], [0.97, 0.72], [0.99, 0.88], [0.9, 0.99], [0.48, 1.035], [0, 1.045]];
const T01s: P[] = [[-0.02, -0.05], [0.3, -0.03], [0.5, 0.08], [0.6, 0.34], [0.68, 0.68], [0.66, 0.9], [0.42, 1.03], [0, 1.045], [-0.4, 1.02],
  [-0.6, 0.9], [-0.62, 0.6], [-0.56, 0.3], [-0.46, 0.06], [-0.28, -0.035]];
// T02 slim: longer, straighter sides, less taper
const T02h: P[] = [[0, -0.05], [0.48, -0.04], [0.76, 0.04], [0.84, 0.24], [0.88, 0.52], [0.92, 0.78], [0.92, 0.92], [0.82, 1.0], [0.44, 1.035], [0, 1.04]];
// T03 stout: pear, wide belly low, round seat
const T03h: P[] = [[0, -0.05], [0.42, -0.04], [0.66, 0.05], [0.8, 0.22], [0.94, 0.48], [1.02, 0.72], [1.0, 0.9], [0.86, 1.0], [0.46, 1.05], [0, 1.06]];
const T03s: P[] = [[-0.02, -0.05], [0.28, -0.02], [0.52, 0.12], [0.72, 0.4], [0.84, 0.7], [0.76, 0.94], [0.44, 1.05], [0, 1.06], [-0.42, 1.03],
  [-0.62, 0.9], [-0.64, 0.6], [-0.58, 0.3], [-0.46, 0.06], [-0.26, -0.035]];
// T04 kid: short, round, small shoulders
const T04h: P[] = [[0, -0.06], [0.44, -0.04], [0.7, 0.06], [0.86, 0.28], [0.96, 0.56], [0.98, 0.8], [0.88, 0.96], [0.46, 1.03], [0, 1.04]];
// T05 broad: square shoulders, straight sides (strong adults)
const T05h: P[] = [[0, -0.05], [0.56, -0.04], [0.86, 0.02], [0.96, 0.16], [0.98, 0.44], [0.98, 0.74], [0.96, 0.9], [0.86, 0.99], [0.46, 1.03], [0, 1.04]];
// T06 curvy: narrower waist at ~0.5, wider hips
const T06h: P[] = [[0, -0.05], [0.44, -0.04], [0.72, 0.04], [0.82, 0.2], [0.8, 0.44], [0.9, 0.68], [0.99, 0.86], [0.9, 0.98], [0.48, 1.035], [0, 1.045]];

// ---- expansion batch 7 torsos
// T09 athletic: V-taper, broad shoulders, narrow waist, firm seat
const T09h: P[] = [[0, -0.05], [0.6, -0.04], [0.9, 0.04], [0.98, 0.2], [0.92, 0.46], [0.8, 0.72], [0.78, 0.88], [0.72, 0.98], [0.4, 1.03], [0, 1.04]];
// T10 pear: narrow shoulders, wide low hips
const T10h: P[] = [[0, -0.05], [0.36, -0.04], [0.58, 0.06], [0.68, 0.26], [0.78, 0.5], [0.96, 0.74], [1.04, 0.9], [0.94, 1.0], [0.5, 1.05], [0, 1.06]];
// T11 petite: small, softly rounded, slight waist
const T11h: P[] = [[0, -0.05], [0.44, -0.04], [0.7, 0.05], [0.8, 0.24], [0.8, 0.48], [0.88, 0.72], [0.9, 0.88], [0.8, 0.98], [0.44, 1.03], [0, 1.04]];
// T12 heavyset: big rounded barrel, wide everywhere
const T12h: P[] = [[0, -0.05], [0.5, -0.04], [0.8, 0.06], [0.98, 0.26], [1.06, 0.5], [1.06, 0.74], [0.98, 0.92], [0.8, 1.02], [0.44, 1.06], [0, 1.07]];
// T13 hunched elder: narrow sloping shoulders, soft round middle
const T13h: P[] = [[0, -0.05], [0.34, -0.03], [0.56, 0.08], [0.72, 0.28], [0.86, 0.52], [0.94, 0.76], [0.92, 0.92], [0.78, 1.0], [0.42, 1.04], [0, 1.05]];
// T14 lanky teen: long narrow column, bony shoulders
const T14h: P[] = [[0, -0.05], [0.5, -0.04], [0.74, 0.03], [0.78, 0.2], [0.76, 0.5], [0.78, 0.8], [0.78, 0.93], [0.7, 1.0], [0.38, 1.03], [0, 1.04]];
// T15 round belly: small shoulders, big round belly ball
const T15h: P[] = [[0, -0.05], [0.4, -0.04], [0.62, 0.06], [0.82, 0.24], [1.04, 0.5], [1.1, 0.7], [1.02, 0.88], [0.8, 1.0], [0.42, 1.05], [0, 1.06]];
const q = (h: P[], k = 0.88): P[] => sym(h).map(([x, y]) => [x * k + (x > 0 ? 0.04 : -0.02), y] as P);
const sideOf = (h: P[], depth = 0.64, belly = 0.06): P[] => {
  const o: P[] = [];
  for (const [x, y] of h) o.push([x * depth + belly * Math.sin(Math.PI * Math.min(1, Math.max(0, y))), y]);
  for (const [x, y] of h.slice(1, -1).reverse()) o.push([-x * depth * 0.95, y]);
  return o;
};

export const BODIES: Record<string, BodyType> = {
  B01: { id: "B01", name: "standard", tags: ["default", "adult", "teen"], torso: T(sym(T01h), q(T01h), T01s),
    head: 0.33, torsoLen: 0.35, halfW: 0.8, leg: 0.31, arm: 0.3, shoulder: 0.66, stance: 0.42 },
  B02: { id: "B02", name: "slim tall", tags: ["adult", "tall"], torso: T(sym(T02h), q(T02h, 0.86), sideOf(T02h, 0.6, 0.04)),
    head: 0.27, torsoLen: 0.38, halfW: 0.7, leg: 0.34, arm: 0.33, shoulder: 0.68, stance: 0.4 },
  B03: { id: "B03", name: "stout", tags: ["adult", "heavy"], torso: T(sym(T03h), q(T03h, 0.9), T03s),
    head: 0.3, torsoLen: 0.38, halfW: 1.0, leg: 0.28, arm: 0.3, shoulder: 0.58, stance: 0.36 },
  B04: { id: "B04", name: "kid", tags: ["kid", "child"], torso: T(sym(T04h), q(T04h), sideOf(T04h, 0.66, 0.08)),
    head: 0.37, torsoLen: 0.31, halfW: 0.7, leg: 0.28, arm: 0.27, shoulder: 0.62, stance: 0.42 },
  B05: { id: "B05", name: "broad", tags: ["adult", "strong"], torso: T(sym(T05h), q(T05h, 0.9), sideOf(T05h, 0.66, 0.05)),
    head: 0.29, torsoLen: 0.37, halfW: 0.9, leg: 0.32, arm: 0.32, shoulder: 0.74, stance: 0.44 },
  B06: { id: "B06", name: "curvy", tags: ["adult"], torso: T(sym(T06h), q(T06h), sideOf(T06h, 0.62, 0.05)),
    head: 0.3, torsoLen: 0.37, halfW: 0.78, leg: 0.32, arm: 0.3, shoulder: 0.64, stance: 0.36 },
  B07: { id: "B07", name: "elder", tags: ["elder"], torso: T(sym(T01h), q(T01h), T01s),
    head: 0.3, torsoLen: 0.37, halfW: 0.82, leg: 0.3, arm: 0.3, shoulder: 0.64, stance: 0.42, bend: 0.12 },
  B08: { id: "B08", name: "toddler", tags: ["kid", "small"], torso: T(sym(T04h), q(T04h), sideOf(T04h, 0.7, 0.1)),
    head: 0.42, torsoLen: 0.28, halfW: 0.72, leg: 0.26, arm: 0.25, shoulder: 0.6, stance: 0.46 },
  // ---- expansion batch 7
  B09: { id: "B09", name: "athletic", tags: ["adult", "sport", "hero"], torso: T(sym(T09h), q(T09h, 0.9), sideOf(T09h, 0.62, 0.07)),
    head: 0.28, torsoLen: 0.36, halfW: 0.9, leg: 0.34, arm: 0.33, shoulder: 0.78, stance: 0.46 },
  B10: { id: "B10", name: "pear", tags: ["adult"], torso: T(sym(T10h), q(T10h, 0.9), sideOf(T10h, 0.66, 0.04)),
    head: 0.3, torsoLen: 0.38, halfW: 0.86, leg: 0.3, arm: 0.29, shoulder: 0.52, stance: 0.4 },
  B11: { id: "B11", name: "petite", tags: ["adult", "small"], torso: T(sym(T11h), q(T11h), sideOf(T11h, 0.6, 0.05)),
    head: 0.33, torsoLen: 0.33, halfW: 0.68, leg: 0.31, arm: 0.28, shoulder: 0.62, stance: 0.36 },
  B12: { id: "B12", name: "heavyset tall", tags: ["adult", "heavy", "tall"], torso: T(sym(T12h), q(T12h, 0.92), sideOf(T12h, 0.78, 0.12)),
    head: 0.26, torsoLen: 0.4, halfW: 1.08, leg: 0.32, arm: 0.32, shoulder: 0.62, stance: 0.4 },
  B13: { id: "B13", name: "hunched elder", tags: ["elder", "frail"], torso: T(sym(T13h), q(T13h), sideOf(T13h, 0.62, 0.06)),
    head: 0.31, torsoLen: 0.36, halfW: 0.76, leg: 0.29, arm: 0.3, shoulder: 0.56, stance: 0.38, bend: 0.26 },
  B14: { id: "B14", name: "lanky teen", tags: ["teen", "tall", "thin"], torso: T(sym(T14h), q(T14h, 0.86), sideOf(T14h, 0.56, 0.03)),
    head: 0.29, torsoLen: 0.36, halfW: 0.62, leg: 0.36, arm: 0.34, shoulder: 0.7, stance: 0.4 },
  B15: { id: "B15", name: "round belly", tags: ["adult", "heavy", "jolly"], torso: T(sym(T15h), q(T15h, 0.92), sideOf(T15h, 0.8, 0.18)),
    head: 0.31, torsoLen: 0.36, halfW: 1.02, leg: 0.28, arm: 0.29, shoulder: 0.54, stance: 0.38 },
};
