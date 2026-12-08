// StoryVerse Kit — vector shape core (Phase 9H). Original code.
// Assets are AUTHORED as control-point lists per view (front / three-quarter / side / back) in a normalised space
// (head units: x right, y down, head half-width = 1). At render time each view is resampled to a fixed point count by
// arc length (starting at the topmost point), so ANY two views of the same part can be blended point-by-point:
// turning the head morphs smoothly between authored drawings (no pops), and the left-facing views are mirrors.
export type P = [number, number];
export type ViewKey = "front" | "q" | "side" | "back";   // q = three-quarter (character facing screen right)
/** one authored shape: closed (fill) or open (stroke); `sharp` marks corner indices (no smoothing there) */
export type Shape = { pts: P[]; closed?: boolean; sharp?: number[] };
/** a shape given for every view; missing views fall back (q -> front/side blend, back -> mirrored front) */
export type Multi = Partial<Record<ViewKey, Shape | null>>;

export const N_RES = 72;

/** Catmull-Rom (centripetal-ish, tension 0.5) through the points -> dense polyline */
export const spline = (s: Shape, perSeg = 10): P[] => {
  const p = s.pts, n = p.length, closed = s.closed !== false, out: P[] = [];
  if (n < 3) return p.slice();
  const sharp = new Set(s.sharp ?? []);
  const get = (i: number) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = sharp.has(i) ? get(i) : get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = sharp.has((i + 1) % n) ? get(i + 1) : get(i + 2);
    for (let k = 0; k < perSeg; k++) {
      const t = k / perSeg, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  if (!closed) out.push(p[n - 1]);
  return out;
};

/** resample a dense polyline to m points by arc length; closed shapes start at their topmost point (consistent seams) */
export const resample = (pts: P[], m: number, closed: boolean): P[] => {
  let q = pts;
  if (closed) { let ti = 0; for (let i = 1; i < q.length; i++) if (q[i][1] < q[ti][1]) ti = i; q = [...q.slice(ti), ...q.slice(0, ti), q[ti]]; }
  const L: number[] = [0];
  for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const tot = L[L.length - 1] || 1, out: P[] = [];
  const cnt = closed ? m : m - 1;
  for (let k = 0, j = 0; k < m; k++) {
    const d = (k / cnt) * tot;
    while (j < L.length - 2 && L[j + 1] < d) j++;
    const u = (d - L[j]) / ((L[j + 1] - L[j]) || 1);
    out.push([q[j][0] + (q[j + 1][0] - q[j][0]) * u, q[j][1] + (q[j + 1][1] - q[j][1]) * u]);
  }
  return out;
};

const cache = new Map<Shape, P[]>();
/** canonical (dense + resampled) version of an authored shape */
export const canon = (s: Shape, m = N_RES): P[] => {
  let c = cache.get(s);
  if (!c || c.length !== m) {
    let d = spline(s);
    if (s.closed !== false) { let a = 0; for (let i = 0; i < d.length; i++) { const p = d[i], q = d[(i + 1) % d.length]; a += p[0] * q[1] - q[0] * p[1]; } if (a < 0) d = d.slice().reverse(); } // one winding for every closed shape (views morph point-to-point)
    c = resample(d, m, s.closed !== false); cache.set(s, c);
  }
  return c;
};
export const mirrorPts = (pts: P[]): P[] => pts.map(([x, y]) => [-x, y] as P);
/** for closed shapes, mirroring reverses the winding: re-start at the topmost point and reverse to keep correspondence */
const mirrorClosed = (pts: P[]): P[] => { const m = mirrorPts(pts); return [m[0], ...m.slice(1).reverse()]; }; // keeps the winding after a mirror
export const lerpPts = (a: P[], b: P[], t: number): P[] => a.map(([x, y], i) => [x + (b[i][0] - x) * t, y + (b[i][1] - y) * t] as P);

/** view weights for a relative yaw (radians; 0 = facing the camera, +pi/2 = facing screen right, pi = back) */
export type ViewSample = { a: ViewKey; b: ViewKey; t: number; mirror: boolean };
export const viewOf = (yaw: number): ViewSample => {
  let y = Math.atan2(Math.sin(yaw), Math.cos(yaw));
  const mirror = y < 0; if (mirror) y = -y;
  const D = Math.PI / 180;
  // keys: front 0, q 45, side 90, back 180 (back-three-quarter = blend side -> back)
  if (y <= 45 * D) return { a: "front", b: "q", t: y / (45 * D), mirror };
  if (y <= 90 * D) return { a: "q", b: "side", t: (y - 45 * D) / (45 * D), mirror };
  return { a: "side", b: "back", t: (y - 90 * D) / (90 * D), mirror };
};
/** resolve a Multi shape for a view key with fallbacks */
export const viewShape = (m: Multi, k: ViewKey): Shape | null => {
  if (m[k] !== undefined) return m[k] ?? null;
  if (k === "back") return m.front ? { ...m.front, pts: mirrorPts(m.front.pts) } : null;
  if (k === "q") return m.front ?? m.side ?? null;
  if (k === "side") return m.q ?? m.front ?? null;
  return m.q ?? m.side ?? null;
};
/** sample a Multi at a view: morphed points (null if invisible in both keys) */
export const sampleMulti = (m: Multi, v: ViewSample, n = N_RES): P[] | null => {
  const sa = viewShape(m, v.a), sb = viewShape(m, v.b);
  if (!sa && !sb) return null;
  if (!sa || !sb) { // part appears / disappears between keys: only show on the side where it exists, past halfway
    const s = sa ?? sb!, on = sa ? v.t < 0.5 : v.t >= 0.5;
    if (!on) return null;
    const c = canon(s, n); return v.mirror ? (s.closed === false ? mirrorPts(c) : mirrorClosed(c)) : c;
  }
  const closed = sa.closed !== false;
  const pts = lerpPts(canon(sa, n), canon(sb, n), v.t);
  return v.mirror ? (closed ? mirrorClosed(pts) : mirrorPts(pts)) : pts;
};
export const toPath = (pts: P[], closed: boolean, tx: (p: P) => P): Path2D => {
  const p = new Path2D();
  pts.forEach((q, i) => { const [x, y] = tx(q); if (i) p.lineTo(x, y); else p.moveTo(x, y); });
  if (closed) p.closePath();
  return p;
};
/** SVG path string (for exporting asset previews / the registry) */
export const toSvgD = (pts: P[], closed: boolean, k = 100): string =>
  pts.map(([x, y], i) => `${i ? "L" : "M"}${(x * k).toFixed(1)} ${(y * k).toFixed(1)}`).join(" ") + (closed ? " Z" : "");
/** ellipse helper for authoring */
export const ell = (cx: number, cy: number, rx: number, ry: number, n = 12, rot = 0): P[] => {
  const o: P[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, x = rx * Math.cos(a), y = ry * Math.sin(a); o.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]); }
  return o;
};
export const S = (pts: P[], closed = true, sharp?: number[]): Shape => ({ pts, closed, sharp });
