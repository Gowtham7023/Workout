// Water textures (ORIGINAL, painted on canvases at load time, cached). All are data textures (NoColorSpace):
//  - marks(key, nCrest, nGlint): V3's approved ripple-mark painter (videos/school/paint.ts waterMarks: r = crest arc,
//    g = trough under it, b = thin glint line), reused so new water reads exactly like the V3 river at a distance.
//  - foamTex(): tileable foam "lace" (r = cell-edge network = cartoon foam lines, g = soft blobs = foam patches,
//    b = streak noise stretched along u = flow streaks / scum). Worley F2-F1 on a torus, so it tiles seamlessly.
import * as THREE from "three";
import { waterMarks } from "../../videos/school/paint";
import { rng, noise2 } from "../core/rand";

const cache = new Map<string, THREE.Texture>();
const dataTex = (t: THREE.Texture) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };

/** ripple marks (near = sparse arcs for 8 m tiles, far = dense for 40 m tiles), V3 painter */
export const marksTex = (kind: "near" | "far" | "dense") => {
  const k = "marks_" + kind; let t = cache.get(k);
  if (!t) { t = dataTex(waterMarks("env_" + kind, kind === "near" ? 30 : kind === "far" ? 220 : 90, kind === "near" ? 6 : kind === "far" ? 30 : 16)); cache.set(k, t); }
  return t;
};

/** tileable foam lace (512 px). r: worley edge network, g: soft blobs, b: streaks along u */
export const foamTex = () => {
  let t = cache.get("foam");
  if (t) return t;
  const S = 256, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const g = cv.getContext("2d")!, im = g.createImageData(S, S), d = im.data, r = rng(4242);
  const N = 46, P: [number, number][] = []; for (let i = 0; i < N; i++) P.push([r() * S, r() * S]);
  const N2 = 14, Q: [number, number, number][] = []; for (let i = 0; i < N2; i++) Q.push([r() * S, r() * S, 18 + r() * 34]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let f1 = 1e9, f2 = 1e9;
    for (const [px, py] of P) {
      let dx = Math.abs(x - px), dy = Math.abs(y - py); if (dx > S / 2) dx = S - dx; if (dy > S / 2) dy = S - dy;
      const dd = Math.hypot(dx, dy); if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd;
    }
    const a = (x / S) * Math.PI * 2, b = (y / S) * Math.PI * 2;
    const wob = noise2(Math.cos(a) * 3 + Math.sin(b) * 1.3, Math.sin(a) * 3 + Math.cos(b) * 1.1, 9);
    const edge = 1 - Math.min(1, Math.max(0, (f2 - f1 - 1.5 - wob * 5) / 6));
    let blob = 0;
    for (const [qx, qy, qr] of Q) {
      let dx = Math.abs(x - qx), dy = Math.abs(y - qy); if (dx > S / 2) dx = S - dx; if (dy > S / 2) dy = S - dy;
      blob = Math.max(blob, 1 - Math.hypot(dx, dy) / (qr * (0.8 + 0.4 * wob)));
    }
    const st = noise2(Math.cos(a) * 1.0, Math.sin(a) * 1.0 + y * 0.18, 3) * 0.65 + noise2(Math.cos(a) * 2, Math.sin(a) * 2 + y * 0.41, 5) * 0.35;
    const i = (y * S + x) * 4;
    d[i] = edge * 255; d[i + 1] = Math.min(1, Math.max(0, blob * 1.6)) * 255; d[i + 2] = st * 255; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  t = dataTex(new THREE.CanvasTexture(cv)); cache.set("foam", t);
  return t;
};
