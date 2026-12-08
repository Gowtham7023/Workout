// Head shapes (authored). Head units: x right, y down, the front contour's half-width = 1 (heights ~0.8 = wide heads).
// Every head gives front / q (three-quarter, facing screen right) / side (profile, facing right); back = mirrored front.
// Face anchors per view: where the eyes / brows / mouth sit (eye x positions, far-eye scale, mouth x) — interpolated in turns.
import { P, Multi, S } from "../shape";

export type FaceAnchor = { eyes: [number | null, number | null]; far: number; eyeY: number; mouthX: number; mouthY: number; browY: number; scale: number };
export type HeadShape = { id: string; name: string; contour: Multi; face: Partial<Record<"front" | "q" | "side", FaceAnchor>>; aspect: number; tags: string[] };

const FA = (eyes: [number | null, number | null], far: number, mouthX: number, o: Partial<FaceAnchor> = {}): FaceAnchor =>
  ({ eyes, far, eyeY: -0.02, mouthX, mouthY: 0.34, browY: -0.24, scale: 1, ...o });
/** standard anchors (front, q, side) shared by most heads; individual heads override eyeY / mouthY */
const STD = (o: Partial<FaceAnchor> = {}) => ({
  front: FA([-0.28, 0.28], 1, 0, o),
  q: FA([-0.04, 0.5], 0.82, 0.34, o),
  side: FA([null, 0.7], 0, 0.76, { ...o, mouthY: (o.mouthY ?? 0.34) + 0.02 }),
});
/** scale / skew helper to derive related heads from one authored set */
const tx = (pts: P[], sx: number, sy: number, skew = 0, dy = 0): P[] => pts.map(([x, y]) => [x * sx + y * skew, y * sy + dy] as P);
const H = (front: P[], q: P[], side: P[]): Multi => ({ front: S(front), q: S(q), side: S(side) });

// H01 "classic": wide, gently irregular (flatter crown on the right, fuller left cheek, chin a touch right)
const H01f: P[] = [[0.02, -0.8], [0.42, -0.78], [0.76, -0.62], [0.96, -0.32], [1.0, 0.0], [0.94, 0.3], [0.76, 0.56], [0.46, 0.74], [0.08, 0.8],
  [-0.32, 0.77], [-0.66, 0.62], [-0.9, 0.38], [-1.0, 0.06], [-0.96, -0.28], [-0.78, -0.58], [-0.42, -0.76]];
const H01q: P[] = [[0.0, -0.81], [0.42, -0.77], [0.74, -0.6], [0.92, -0.3], [0.96, 0.02], [0.9, 0.32], [0.72, 0.58], [0.42, 0.75], [0.04, 0.79],
  [-0.36, 0.74], [-0.7, 0.56], [-0.94, 0.3], [-1.02, -0.02], [-0.96, -0.34], [-0.76, -0.62], [-0.4, -0.78]];
const H01s: P[] = [[-0.05, -0.8], [0.36, -0.76], [0.68, -0.6], [0.86, -0.32], [0.92, -0.02], [0.9, 0.26], [0.78, 0.52], [0.52, 0.72], [0.12, 0.8],
  [-0.3, 0.76], [-0.66, 0.58], [-0.9, 0.3], [-0.98, -0.02], [-0.92, -0.36], [-0.7, -0.64], [-0.38, -0.78]];

// H02 "soft round": rounder (W/H ~1.12), smooth, slightly fuller jaw
const H02f: P[] = [[0, -0.88], [0.5, -0.8], [0.86, -0.52], [1.0, -0.12], [0.98, 0.26], [0.82, 0.6], [0.48, 0.84], [0, 0.9], [-0.48, 0.84], [-0.84, 0.58],
  [-1.0, 0.22], [-0.98, -0.16], [-0.84, -0.54], [-0.48, -0.81]];
const H02q: P[] = [[0.02, -0.88], [0.5, -0.8], [0.84, -0.52], [0.96, -0.12], [0.94, 0.26], [0.78, 0.6], [0.44, 0.84], [-0.02, 0.9], [-0.5, 0.82],
  [-0.86, 0.56], [-1.02, 0.18], [-0.98, -0.2], [-0.82, -0.56], [-0.46, -0.82]];
const H02s: P[] = [[-0.02, -0.88], [0.44, -0.8], [0.78, -0.54], [0.92, -0.16], [0.92, 0.2], [0.8, 0.54], [0.5, 0.82], [0.04, 0.9], [-0.46, 0.82],
  [-0.84, 0.54], [-1.0, 0.16], [-0.96, -0.24], [-0.78, -0.58], [-0.42, -0.83]];

// H03 "egg": taller (W/H ~1.0), narrower chin, rounder crown
const H03f: P[] = [[0, -1.0], [0.5, -0.92], [0.84, -0.64], [0.98, -0.24], [0.94, 0.18], [0.76, 0.56], [0.42, 0.84], [0, 0.92], [-0.42, 0.84],
  [-0.76, 0.56], [-0.94, 0.18], [-0.98, -0.24], [-0.84, -0.64], [-0.5, -0.92]];

// H04 "wide flat-top": very wide, flatter crown, broad cheeks (stout adults)
const H04f: P[] = [[0, -0.7], [0.5, -0.69], [0.84, -0.56], [1.02, -0.26], [1.06, 0.06], [0.98, 0.36], [0.76, 0.6], [0.4, 0.74], [0, 0.77], [-0.4, 0.74],
  [-0.76, 0.6], [-0.98, 0.36], [-1.06, 0.06], [-1.02, -0.26], [-0.84, -0.56], [-0.5, -0.69]];

// H05 "bean": tall crown tilted back, small chin (kids / quirky characters)
const H05f: P[] = [[-0.08, -0.92], [0.36, -0.88], [0.72, -0.66], [0.94, -0.3], [0.98, 0.06], [0.86, 0.42], [0.58, 0.68], [0.18, 0.8], [-0.24, 0.78],
  [-0.62, 0.62], [-0.9, 0.32], [-1.0, -0.06], [-0.92, -0.46], [-0.6, -0.8]];

// H06 "square-jaw": wide crown, squared jaw corners (strong adult men, soldiers)
const H06f: P[] = [[0, -0.8], [0.48, -0.78], [0.82, -0.6], [0.98, -0.28], [1.0, 0.1], [0.96, 0.44], [0.82, 0.66], [0.44, 0.78], [0, 0.8], [-0.44, 0.78],
  [-0.82, 0.66], [-0.96, 0.44], [-1.0, 0.1], [-0.98, -0.28], [-0.82, -0.6], [-0.48, -0.78]];

// ---- expansion batch 7 heads (front contours; q / side derived)
const sm = (pts: P[]): P[] => pts; // (authoring marker)
// H07 heart: wide temples, cheeks taper to a small pointed chin
const H07f: P[] = sm([[0, -0.78], [0.5, -0.8], [0.88, -0.6], [1.04, -0.26], [0.98, 0.1], [0.78, 0.42], [0.46, 0.68], [0.12, 0.86], [0, 0.9], [-0.12, 0.86], [-0.46, 0.68], [-0.78, 0.42], [-0.98, 0.1], [-1.04, -0.26], [-0.88, -0.6], [-0.5, -0.8]]);
// H08 long oval: tall, narrow (W/H ~0.8)
const H08f: P[] = [[0, -1.1], [0.46, -1.02], [0.8, -0.76], [0.96, -0.36], [1.0, 0.04], [0.94, 0.44], [0.74, 0.8], [0.4, 1.02], [0, 1.08], [-0.4, 1.02], [-0.74, 0.8], [-0.94, 0.44], [-1.0, 0.04], [-0.96, -0.36], [-0.8, -0.76], [-0.46, -1.02]];
// H09 small round (toddler): nearly circular, big forehead, low small chin
const H09f: P[] = [[0, -0.98], [0.52, -0.88], [0.88, -0.56], [1.0, -0.12], [0.96, 0.3], [0.76, 0.62], [0.42, 0.82], [0, 0.88], [-0.42, 0.82], [-0.76, 0.62], [-0.96, 0.3], [-1.0, -0.12], [-0.88, -0.56], [-0.52, -0.88]];
// H10 pear / big jaw: narrow crown, heavy wide jowls
const H10f: P[] = [[0, -0.82], [0.4, -0.78], [0.68, -0.6], [0.84, -0.3], [0.96, 0.04], [1.06, 0.36], [0.98, 0.62], [0.66, 0.8], [0, 0.86], [-0.66, 0.8], [-0.98, 0.62], [-1.06, 0.36], [-0.96, 0.04], [-0.84, -0.3], [-0.68, -0.6], [-0.4, -0.78]];
// H11 lemon: pointed crown tip and pointed chin, full sides
const H11f: P[] = [[0, -0.98], [0.28, -0.86], [0.7, -0.66], [0.96, -0.32], [1.02, 0.04], [0.94, 0.4], [0.68, 0.68], [0.26, 0.86], [0, 0.94], [-0.26, 0.86], [-0.68, 0.68], [-0.94, 0.4], [-1.02, 0.04], [-0.96, -0.32], [-0.7, -0.66], [-0.28, -0.86]];
// H12 squircle: boxy with big rounded corners (robots, blocky comedians)
const H12f: P[] = [[0, -0.82], [0.54, -0.8], [0.84, -0.68], [0.98, -0.4], [1.02, 0.0], [1.0, 0.4], [0.92, 0.7], [0.62, 0.8], [0, 0.82], [-0.62, 0.8], [-0.92, 0.7], [-1.0, 0.4], [-1.02, 0.0], [-0.98, -0.4], [-0.84, -0.68], [-0.54, -0.8]];
// H13 peanut: pinched at the temples, wide crown and wide cheeks
const H13f: P[] = [[0, -0.9], [0.52, -0.84], [0.88, -0.6], [0.9, -0.3], [0.84, -0.1], [0.96, 0.18], [0.98, 0.46], [0.76, 0.72], [0.36, 0.86], [0, 0.88], [-0.36, 0.86], [-0.76, 0.72], [-0.98, 0.46], [-0.96, 0.18], [-0.84, -0.1], [-0.9, -0.3], [-0.88, -0.6], [-0.52, -0.84]];
// H14 onion: round body, small point on top, narrow chin
const H14f: P[] = [[0, -1.02], [0.18, -0.86], [0.58, -0.74], [0.9, -0.48], [1.02, -0.1], [0.96, 0.3], [0.74, 0.62], [0.38, 0.84], [0, 0.9], [-0.38, 0.84], [-0.74, 0.62], [-0.96, 0.3], [-1.02, -0.1], [-0.9, -0.48], [-0.58, -0.74], [-0.18, -0.86]];
// H15 wide oval long-chin: wide cheekbones, long jaw sloping to a rounded chin (villains, grumps)
const H15f: P[] = [[0, -0.76], [0.5, -0.74], [0.86, -0.54], [1.04, -0.2], [1.02, 0.16], [0.86, 0.48], [0.6, 0.78], [0.3, 0.98], [0, 1.04], [-0.3, 0.98], [-0.6, 0.78], [-0.86, 0.48], [-1.02, 0.16], [-1.04, -0.2], [-0.86, -0.54], [-0.5, -0.74]];
const derive = (f: P[], qk = 0.97, sk = 0.92) => H(f, tx(f, qk, 1, 0, 0).map(([x, y]) => [x + (x < 0 ? -0.04 : -0.02), y] as P), tx(f, sk, 1, 0, 0).map(([x, y]) => [x - 0.04 + (y > 0.3 && x > 0 ? -0.04 : 0), y] as P));

export const HEADS: Record<string, HeadShape> = {
  H01: { id: "H01", name: "classic wide", contour: H(tx(H01f, 1, 1.06), tx(H01q, 1, 1.06), tx(H01s, 1, 1.06)), face: STD(), aspect: 1.25, tags: ["default", "adult", "kid"] },
  H02: { id: "H02", name: "soft round", contour: H(H02f, H02q, H02s), face: STD({ eyeY: -0.04, mouthY: 0.38, browY: -0.28 }), aspect: 1.12, tags: ["kid", "gentle"] },
  H03: { id: "H03", name: "egg", contour: derive(H03f), face: STD({ eyeY: 0.0, mouthY: 0.42, browY: -0.24 }), aspect: 1.0, tags: ["tall", "elder"] },
  H04: { id: "H04", name: "wide flat-top", contour: derive(H04f, 0.97, 0.9), face: STD({ eyeY: 0.0, mouthY: 0.34, browY: -0.22 }), aspect: 1.38, tags: ["stout", "adult"] },
  H05: { id: "H05", name: "bean", contour: derive(H05f), face: STD({ eyeY: 0.02, mouthY: 0.4, browY: -0.22 }), aspect: 1.15, tags: ["kid", "quirky"] },
  H06: { id: "H06", name: "square jaw", contour: derive(H06f), face: STD({ eyeY: -0.02, mouthY: 0.38 }), aspect: 1.25, tags: ["adult", "strong"] },
  // ---- expansion batch 7
  H07: { id: "H07", name: "heart", contour: derive(H07f), face: STD({ eyeY: -0.06, mouthY: 0.4, browY: -0.28 }), aspect: 1.2, tags: ["adult", "gentle", "female"] },
  H08: { id: "H08", name: "long oval", contour: derive(H08f), face: STD({ eyeY: -0.08, mouthY: 0.5, browY: -0.34 }), aspect: 0.92, tags: ["tall", "thin", "elder"] },
  H09: { id: "H09", name: "small round", contour: derive(H09f), face: STD({ eyeY: 0.06, mouthY: 0.44, browY: -0.18 }), aspect: 1.08, tags: ["baby", "toddler", "kid"] },
  H10: { id: "H10", name: "pear jowls", contour: derive(H10f, 0.97, 0.94), face: STD({ eyeY: -0.04, mouthY: 0.42, browY: -0.26 }), aspect: 1.25, tags: ["adult", "heavy", "elder"] },
  H11: { id: "H11", name: "lemon", contour: derive(H11f), face: STD({ eyeY: -0.02, mouthY: 0.42 }), aspect: 1.1, tags: ["quirky", "kid"] },
  H12: { id: "H12", name: "squircle", contour: derive(H12f, 0.96, 0.9), face: STD({ eyeY: -0.04, mouthY: 0.38 }), aspect: 1.25, tags: ["blocky", "robot", "comedy"] },
  H13: { id: "H13", name: "peanut", contour: derive(H13f), face: STD({ eyeY: 0.06, mouthY: 0.44, browY: -0.18 }), aspect: 1.1, tags: ["quirky", "comedy"] },
  H14: { id: "H14", name: "onion", contour: derive(H14f), face: STD({ eyeY: 0.0, mouthY: 0.42, browY: -0.22 }), aspect: 1.12, tags: ["kid", "quirky"] },
  H15: { id: "H15", name: "long chin", contour: derive(H15f), face: STD({ eyeY: -0.08, mouthY: 0.48, browY: -0.3 }), aspect: 1.15, tags: ["villain", "grump", "adult"] },
};
