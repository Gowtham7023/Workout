// one-off: measure left/right asymmetry of every hairstyle's front view (area-weighted point cloud vs its mirror)
import { HAIRS } from "../src/videos/school/kit/assets/hair";
import { canon, viewShape } from "../src/videos/school/kit/shape";
const out: [string, number][] = [];
for (const h of HAIRS) {
  let sx = 0, n = 0, d = 0;
  const pts: [number, number][] = [];
  for (const L of h.layers) for (const m of L.shapes) { const s = viewShape(m, "front"); if (s) for (const p of canon(s, 48)) pts.push(p as [number, number]); }
  for (const [x] of pts) { sx += x; n++; }
  // mirror distance: for each point, nearest mirrored point
  for (const [x, y] of pts) { let best = 9; for (const [u, v] of pts) { const dd = Math.hypot(-u - x, v - y); if (dd < best) best = dd; } d += best; }
  out.push([h.id, d / Math.max(1, n) + Math.abs(sx / Math.max(1, n))]);
}
out.sort((a, b) => b[1] - a[1]);
console.log(out.map(([k, v]) => `${k} ${v.toFixed(3)}`).join("\n"));
