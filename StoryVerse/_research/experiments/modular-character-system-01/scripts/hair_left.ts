import { HAIRS } from "../src/videos/school/kit/assets/hair";
import { canon, viewShape, N_RES, P } from "../src/videos/school/kit/shape";
// asymmetry of the closed hair masses only: area-normalised mirror distance (nearest point), ignoring detail strokes
const out: [string, number][] = [];
for (const h of HAIRS) { const pts: P[] = [];
  for (const L of h.layers) if (L.kind !== "taper" && L.kind !== "stroke") for (const m of L.shapes) { const s = viewShape(m, "front"); if (s && s.closed !== false) pts.push(...canon(s, N_RES)); }
  let d = 0; for (const [x, y] of pts) { let b = 9; for (const [u, v] of pts) b = Math.min(b, Math.hypot(-u - x, v - y)); d += b; }
  out.push([h.id, pts.length ? d / pts.length : 0]); }
out.sort((a, b) => b[1] - a[1]); console.log(out.map(([k, v]) => `${k}:${v.toFixed(3)}`).join(" "));
