// One-sided parts and mirrored views (Phase 9H). The left-facing views are drawn by MIRRORING the right-facing ones,
// which would move a one-sided item to the other side of the body when the character turns the other way (an eyepatch
// jumping eyes, a holster jumping hips). A part's `mirrorLayers` are used instead of its layers in mirrored views:
// each shape is replaced by its OTHER-SIDE counterpart (the same item placed on the character's other side, as seen
// from the right-facing views), so after mirroring the item stays on the same body side.
// Counterparts are registered where shapes are built (torso wrap, face wrap, eye / ear / crown helpers, 3D hats);
// unregistered shapes fall back to a generic rule.
import { Multi, Shape, P } from "./shape";
import { Part, PartLayer } from "./types";

const OTHER = new WeakMap<Multi, () => Multi>();
const cache = new WeakMap<Multi, Multi>();
/** register the other-side counterpart of a shape (built lazily) */
export const setOther = <T extends Multi>(m: T, f: () => Multi): T => { OTHER.set(m, f); return m; };
export const hasOther = (m: Multi) => OTHER.has(m);
const mx = (s: Shape | null | undefined): Shape | null | undefined => (s ? { ...s, pts: s.pts.map(([x, y]) => [-x, y] as P) } : s);
/** generic counterparts: torso pieces mirror across the body and keep their profile position (hanging gear on the far
 *  hip shows past the body); head pieces mirror front / back and are hidden in the turned views (far side of the head) */
export const otherOf = (m: Multi, torso: boolean): Multi => {
  let o = cache.get(m); if (o) return o;
  const f = OTHER.get(m);
  o = f ? f() : torso ? { front: mx(m.front), q: mx(m.q), side: m.side, back: mx(m.back) } : { front: mx(m.front), q: null, side: null, back: mx(m.back) };
  cache.set(m, o); return o;
};
/** give a part its mirrored-view layers. Torso pieces without a registered counterpart are drawn behind the body. */
export const oneSided = (p: Part, torso = p.attach === "torso" || p.category === "outfit"): Part => {
  p.mirrorLayers = p.layers.map((L): PartLayer => {
    const generic = L.shapes.some((m) => !hasOther(m));
    if (p.category === "outfit") return { ...L, shapes: L.shapes.map((m) => (hasOther(m) ? otherOf(m, true) : m)) }; // per-view garment shapes are already symmetric
    return { ...L, shapes: L.shapes.map((m) => otherOf(m, torso)), behind: L.behind || (torso && generic ? "q" : undefined) }; // far-side gear peeks past the body in 3/4; in profile it hangs below / beside the body and stays visible
  });
  return p;
};
