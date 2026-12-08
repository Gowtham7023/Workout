// Hand props for the Phase 9 characters, drawn in the hand's frame (wrist at `at`, `dir` = wrist -> fingertips,
// `s` = hand length in design units). Hanging props (suitcase, bucket) hang straight down from the grip.
import { cmul, INK } from "./draw";
type P2 = [number, number];
type InkPen = { g: CanvasRenderingContext2D; ow: number; shape: (pts: P2[], col: string, k?: [number, number, number], ow?: number) => void; fill: (pts: P2[], col: string, ow?: number) => void; line: (pts: P2[], w: number, col?: string) => void };
const rr = (x0: number, y0: number, x1: number, y1: number, r: number): P2[] => {
  const o: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]] as const)
    for (let i = 0; i <= 6; i++) { const t = ((a + 15 * i) * Math.PI) / 180; o.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return o;
};
const grip = (at: P2, dir: P2, s: number): P2 => { const l = Math.hypot(dir[0], dir[1]) || 1; return [at[0] + (dir[0] / l) * s * 0.45, at[1] + (dir[1] / l) * s * 0.45]; };

export type PropKind = "suitcase" | "book" | "bookOpen" | "mug" | "plate" | "mop" | "brush" | "bucket" | "lunchbox" | "lunch" | "leaves" | "napkin" | "barbell";
/** returns the draw callback for drawOpts.props */
export const prop = (kind: PropKind, hand: 0 | 1 = 1) => ({
  hand,
  draw: (k: InkPen, at: P2, dir: P2, s: number) => {
    const [gx, gy] = grip(at, dir, s), ow = k.ow;
    if (kind === "suitcase") {
      const w = s * 2.4, h = s * 1.7, y0 = gy + s * 0.35;
      k.line([[gx - s * 0.35, y0], [gx - s * 0.35, gy - s * 0.1], [gx + s * 0.35, gy - s * 0.1], [gx + s * 0.35, y0]], ow * 1.1, "#4a2a18");
      k.shape(rr(gx - w / 2, y0, gx + w / 2, y0 + h, s * 0.18), "#9a5b34", [0.7, 0.66, 0.7]);
      k.line([[gx - w / 2, y0 + h * 0.45], [gx + w / 2, y0 + h * 0.45]], ow * 0.6, "#6f3f22");
      for (const sx of [-0.32, 0.32]) k.fill(rr(gx + sx * w - s * 0.1, y0 - s * 0.02, gx + sx * w + s * 0.1, y0 + s * 0.2, s * 0.04), "#d9c27a", ow * 0.4);
    } else if (kind === "bucket") {
      const w = s * 1.6, h = s * 1.5, y0 = gy + s * 0.55;
      k.line([[gx - w * 0.5, y0 + s * 0.1], [gx, gy - s * 0.05], [gx + w * 0.5, y0 + s * 0.1]], ow * 0.8, "#55606a");
      k.shape([[gx - w / 2, y0], [gx + w / 2, y0], [gx + w * 0.4, y0 + h], [gx - w * 0.4, y0 + h]], "#8c99a6", [0.7, 0.7, 0.76]);
      k.fill([[gx - w / 2, y0], [gx + w / 2, y0], [gx + w / 2, y0 + s * 0.18], [gx - w / 2, y0 + s * 0.18]], "#7fc3e3", ow * 0.6);
    } else if (kind === "book" || kind === "bookOpen" || kind === "lunchbox" || kind === "lunch" || kind === "plate" || kind === "napkin") {
      const w = s * 1.6, h = s * 2.0;
      if (kind === "book") { k.shape(rr(gx - w / 2, gy - h * 0.7, gx + w / 2, gy + h * 0.3, s * 0.08), "#3f6fb5", [0.7, 0.7, 0.8]); k.line([[gx - w / 2 + s * 0.15, gy - h * 0.7], [gx - w / 2 + s * 0.15, gy + h * 0.3]], ow * 0.5, "#f7f4ec"); }
      else if (kind === "bookOpen") { for (const sd of [-1, 1]) { k.shape([[gx, gy - h * 0.55], [gx + sd * w, gy - h * 0.62], [gx + sd * w, gy + h * 0.2], [gx, gy + h * 0.27]], "#f7f4ec", [0.85, 0.85, 0.9]); for (let i = 0; i < 4; i++) k.line([[gx + sd * s * 0.2, gy - h * 0.4 + i * h * 0.16], [gx + sd * w * 0.85, gy - h * 0.44 + i * h * 0.16]], ow * 0.3, "#9aa3b5"); } }
      else if (kind === "lunchbox") { k.shape(rr(gx - w * 0.6, gy - h * 0.55, gx + w * 0.6, gy + h * 0.15, s * 0.2), "#d6453c"); k.line([[gx - w * 0.6, gy - h * 0.25], [gx + w * 0.6, gy - h * 0.25]], ow * 0.7, "#f3c13a"); }
      else if (kind === "lunch") k.shape([[gx - w * 0.45, gy - h * 0.7], [gx + w * 0.45, gy - h * 0.7], [gx + w * 0.5, gy + h * 0.2], [gx - w * 0.5, gy + h * 0.2]], "#c99a62");
      else if (kind === "plate") { k.shape([[gx - w * 0.9, gy - s * 0.25], [gx + w * 0.9, gy - s * 0.25], [gx + w * 0.75, gy + s * 0.08], [gx - w * 0.75, gy + s * 0.08]], "#f7f4ec", [0.85, 0.85, 0.9]); }
      else { k.shape(rr(gx - w * 0.6, gy - h * 0.9, gx + w * 0.6, gy + s * 0.1, s * 0.06), "#f7f4ec", [0.85, 0.85, 0.9]); k.fill(rr(gx - w * 0.25, gy - h * 0.6, gx + w * 0.25, gy - h * 0.25, s * 0.05), "#76b900", ow * 0.4); }
    } else if (kind === "mug") {
      k.shape(rr(gx - s * 0.45, gy - s * 1.1, gx + s * 0.45, gy + s * 0.05, s * 0.1), "#f7f4ec", [0.82, 0.82, 0.88]);
      k.line([[gx + s * 0.45, gy - s * 0.85], [gx + s * 0.75, gy - s * 0.7], [gx + s * 0.75, gy - s * 0.35], [gx + s * 0.45, gy - s * 0.25]], ow * 0.8);
    } else if (kind === "mop" || kind === "brush") {
      const l = Math.hypot(dir[0], dir[1]) || 1, ux = dir[0] / l, uy = dir[1] / l, px = -uy, py = ux;
      const a: P2 = [gx - px * s * 0.2 - ux * 0.1, gy - py * s * 0.2 + s * 2.8], b: P2 = [gx + px * s * 0.2, gy - s * 2.2];
      k.line([a, b], s * 0.22 + ow * 1.6, INK); k.line([a, b], s * 0.22, kind === "mop" ? "#b07a48" : "#e9e6df");
      if (kind === "mop") for (let i = -4; i <= 4; i++) { k.line([[a[0] + i * s * 0.06, a[1]], [a[0] + i * s * 0.14, a[1] + s * 0.9]], s * 0.14 + ow, INK); k.line([[a[0] + i * s * 0.06, a[1]], [a[0] + i * s * 0.14, a[1] + s * 0.9]], s * 0.14, "#d9d5cb"); }
      else k.shape(rr(a[0] - s * 0.35, a[1] - s * 0.1, a[0] + s * 0.35, a[1] + s * 0.45, s * 0.15), "#f0f0f0");
    } else if (kind === "leaves") {
      for (const [an, l] of [[-28, 1.9], [-10, 2.2], [8, 2.05], [26, 1.8]] as const) {
        const r = ((an - 90) * Math.PI) / 180, tx = gx + Math.cos(r) * l * s, ty = gy + Math.sin(r) * l * s;
        k.line([[gx, gy], [tx, ty]], ow * 0.6, "#3f6e2a");
        const mx = (gx + tx) / 2, my = (gy + ty) / 2, pts: P2[] = [];
        for (let i = 0; i <= 16; i++) { const tt = (i / 16) * Math.PI * 2; const x = Math.cos(tt) * s * 0.28, y = Math.sin(tt) * l * s * 0.5; pts.push([mx + x * Math.cos(r + Math.PI / 2) - y * Math.sin(r + Math.PI / 2), my + x * Math.sin(r + Math.PI / 2) + y * Math.cos(r + Math.PI / 2)]); }
        k.shape(pts, an % 2 ? "#5e9a3e" : "#6fae47");
      }
    } else if (kind === "barbell") {
      k.line([[gx - s * 3.2, gy], [gx + s * 3.2, gy]], s * 0.22 + ow * 1.6, INK); k.line([[gx - s * 3.2, gy], [gx + s * 3.2, gy]], s * 0.22, "#9aa1aa");
      for (const sd of [-1, 1]) k.shape(rr(gx + sd * s * 2.6 - s * 0.22, gy - s * 0.9, gx + sd * s * 2.6 + s * 0.22, gy + s * 0.9, s * 0.1), "#3a3d47");
    }
    void cmul;
  },
});

/** two-handed barbell (Phase 10B): the bar runs through both grips and past them, plates outside the hands */
export const barbellSpan = () => ({ hand: 1 as const, draw: () => {}, span: (k0: unknown, a: [number, number], b: [number, number], s: number) => {
  const k = k0 as { line: (p: [number, number][], w: number, c?: string) => void; shape: (p: [number, number][], c: string) => void; ow: number };
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, ext = Math.max(s * 1.1, L * 0.32);
  const p0: [number, number] = [a[0] - ux * ext, a[1] - uy * ext], p1: [number, number] = [b[0] + ux * ext, b[1] + uy * ext];
  k.line([p0, p1], s * 0.22 + k.ow * 1.6); k.line([p0, p1], s * 0.22, "#9aa1aa");
  for (const [c, sd] of [[a, -1], [b, 1]] as [[number, number], number][]) {
    const cx = c[0] + ux * sd * ext * 0.62, cy = c[1] + uy * sd * ext * 0.62, w = s * 0.24, h = s * 0.95;
    k.shape([[cx - ux * w - uy * h, cy - uy * w + ux * h], [cx + ux * w - uy * h, cy + uy * w + ux * h], [cx + ux * w + uy * h, cy + uy * w - ux * h], [cx - ux * w + uy * h, cy - uy * w - ux * h]], "#3a3d47");
  }
} });
