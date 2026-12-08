// StoryVerse Kit — character renderer (Phase 9H). Original code.
// The R1 rig (char/rig.ts, two-bone IK, world-locked feet, gestures, look-at) drives the pose; this renderer draws the
// modular, authored vector parts on top of it: head shape + face + hair + facial hair + glasses + hat (one head group,
// morphing between authored views as the head yaw changes), torso silhouette from the body type + outfit layers,
// thin ink limbs with tiny hands / feet, footwear. Depth sorting and P3 lighting integration follow the R1 card system.
import { Skeleton, V3, sub, dot, add, mul, Body } from "../char/rig";
import { Proj, project } from "../char/draw";
import { Face } from "../char/face";
import { P, Multi, ViewKey, viewOf, sampleMulti, toPath, ViewSample, canon, spline } from "./shape";
import { SHOES, ShoeBit } from "./assets/footwear";
import { INK, paintShaded, strokePath, fillPath, taper, strokePath as strokePath0, fillPath as fillPath0, taper as taper0, resolveSkin, resolveColour, shadeOf, mixC, rgba, lum as lumOf } from "./paint";
import { HEADS, HeadShape, FaceAnchor } from "./assets/heads";
import { BODIES, BodyType } from "./assets/bodies";
import { CharacterDef, Part, PartLayer, ZSpec } from "./types";
import { PARTS } from "./registry";

// ---------------- body from a character definition ----------------
export type KitBody = { B: Body; head: HeadShape; body: BodyType; U: number; T: number };
const extentY = (m: Multi) => { const c = canon(m.front!); let a = 1e9, b = -1e9; for (const [, y] of c) { a = Math.min(a, y); b = Math.max(b, y); } return [a, b]; };
export const kitBody = (def: CharacterDef): KitBody => {
  const head = HEADS[def.head] ?? HEADS.H01, body = BODIES[def.body] ?? BODIES.B01, T = def.height;
  const [y0, y1] = extentY(head.contour), Hh = body.head * T, U = Hh / (y1 - y0);   // U = head half-width in metres
  const headR = Hh / 2, ankleH = 0.018 * T, leg = body.leg * T, torso = (body.torsoLen - 0.05) * T;
  const torsoW = body.halfW * U;
  const B: Body = {
    headR, headW: U, neck: 0.02 * T + 0.08 * headR - (-y0 - (y1 - y0) / 2) * U * 0, torso,
    shoulderW: torsoW * body.shoulder, hipW: torsoW * 0.36, upperArm: (body.arm * T) / 2, foreArm: (body.arm * T) / 2, hand: 0.035 * T,
    thigh: (leg - ankleH) / 2, shin: (leg - ankleH) / 2, ankleH, foot: 0.085 * T, torsoW, torsoD: torsoW * 0.64,
  };
  return { B, head, body, U, T };
};

// ---------------- colours ----------------
type Pal = Record<string, string>;
const palette = (def: CharacterDef, part?: { colours?: Record<string, string> }, p?: Part): Pal => {
  const sk = resolveSkin(def.skin), hair = resolveColour(def.hair?.colour ?? def.facialHair?.colour ?? "dark_brown");
  const fh = resolveColour(def.facialHair?.colour ?? def.hair?.colour ?? "dark_brown");
  const c: Pal = { skin: sk.base, skinShade: sk.shade, blush: sk.blush, hair, hairShade: shadeOf(hair, 0.72), hairShaved: rgba(hair, 0.2), hairStubble: rgba(hair, 0.42), hairLine: lumOf(hair) < 0.2 ? mixC(hair, "#b0a4bc", 0.42) : shadeOf(hair, 0.62), facialLine: lumOf(fh) < 0.2 ? mixC(fh, "#b0a4bc", 0.42) : shadeOf(fh, 0.62), facial: fh, facialShade: shadeOf(fh, 0.72),
    ink: INK, white: "#f7f5f0", whiteShade: "#d9d6e0", metal: "#e2b64a", metalShade: "#b5862a", dark: "#2e2a33", stubble: rgba(mixC(sk.base, fh, 0.45), 0.22), stubbleHeavy: rgba(mixC(sk.base, fh, 0.6), 0.4), skinBase: sk.base, ...(p?.defaults ?? {}), ...(part?.colours ?? {}) };
  for (const k of ["c1", "c2", "c3", "c4"]) if (c[k]) c[k + "Shade"] = shadeOf(c[k], 0.8);
  return c;
};
const col = (pal: Pal, t: string | null | undefined) => (!t ? null : t.startsWith("#") ? t : pal[t] ?? t);
const zOf = (z: ZSpec, v: ViewSample) => (typeof z === "number" ? z : (v.t < 0.5 ? z[v.a] : z[v.b]) ?? z.front ?? 0);

// ---------------- drawing ----------------
export type KitOpts = { light: number; face: Face; blink: number; talk: number; look?: [number, number]; props?: { hand: 0 | 1; draw: (k: unknown, at: [number, number], dir: [number, number], s: number) => void; span?: (k: unknown, a: [number, number], b: [number, number], s: number) => void }[] };
const relYaw = (J: Proj, f: V3) => Math.atan2(dot(f, J.right), dot(f, J.normal));

export const drawKit = (g: CanvasRenderingContext2D, J: Proj, sk: Skeleton, KB: KitBody, def: CharacterDef, o: KitOpts) => {
  const su = J.su, U = KB.U / su;                 // head half-width in canvas units
  const ow = (def.style?.outline ?? 0.062) * U, limbW = (def.style?.limb ?? 0.082) * U; // outline / limb widths (primary reference)
  const skin = resolveSkin(def.skin);
  const items: { z: number; fn: () => void }[] = [];
  const vT = viewOf(relYaw(J, sk.chestFwd)), vH = viewOf(relYaw(J, sk.headFwd));
  const pelZ = project(J, sk.pelvis).z;
  const farTint = (z: number) => (z < pelZ - 0.03 ? 0.35 : 0);
  const limbCol = (f: number) => (f ? mixC(INK, "#a99cb3", f) : INK);

  // ---- legs + feet ----
  const fw = def.footwear ? PARTS[def.footwear.id] : null, fpal = palette(def, def.footwear ?? undefined, fw ?? undefined);
  // floor-length garments (gowns, robes) cover the legs and feet: draw them underneath the garment
  let extMax = 0; for (const L of PARTS[def.outfit.id]?.outfit?.extend ?? []) if (L.kind !== "stroke") for (const m of L.shapes) for (const k of ["front", "q", "side", "back"] as ViewKey[]) for (const [, y] of m[k]?.pts ?? []) extMax = Math.max(extMax, y);
  const underGarment = extMax > 1.6, garmentZ = (project(J, sk.pelvis).z + project(J, sk.chest).z) / 2 - 1;
  for (let i = 0; i < 2; i++) {
    const h = project(J, sk.hip[i]), k = project(J, sk.kn[i]), a = project(J, sk.an[i]), t = project(J, sk.toe[i]), he = project(J, sk.heel[i]);
    const far = farTint((h.z + a.z) / 2), z = (h.z + k.z + a.z) / 3 - 0.06;
    items.push({ z: underGarment ? garmentZ : z, fn: () => { const p = new Path2D(); const c = arc3([h.x, h.y], [k.x, k.y], [a.x, a.y]); c.forEach(([x, y], j) => (j ? p.lineTo(x, y) : p.moveTo(x, y))); strokePath(g, p, limbW, limbCol(far)); } });
    items.push({ z: underGarment ? garmentZ + 0.001 : Math.max(Math.max(t.z, he.z) - 0.05, z + 0.001), fn: () => drawFoot(g, [he.x, he.y], [t.x, t.y], [a.x, a.y], [k.x, k.y], U, KB, sk, J, i, far, fw, fpal, ow) });
  }

  // ---- torso + outfit ----
  const pel = project(J, sk.pelvis), ch = project(J, sk.chest);
  const axX = ch.x - pel.x, axY = ch.y - pel.y, axL = Math.hypot(axX, axY) || 1, ux = axX / axL, uy = axY / axL; // up the spine (canvas)
  const top = 0.03 * KB.T / su, bot = 0.035 * KB.T / su, len = axL + top + bot, hw = KB.body.halfW * U;
  // torso space (x half-widths, y 0 top .. 1 bottom) -> canvas
  const nx = -uy, ny = ux;   // perpendicular (points to screen right when upright: ux=0, uy=-1 -> nx=1)
  const TOR = (p: P): P => [ch.x + ux * top - ux * p[1] * len + nx * p[0] * hw, ch.y + uy * top - uy * p[1] * len + ny * p[0] * hw];
  // floor-length extensions are authored to ~2 torso lengths; rescale their lower part so the hem lands at the soles for every body
  let kF = 1; if (underGarment && extMax > 1) { let yF = 0; for (let i = 0; i < 2; i++) for (const j of [sk.heel[i], sk.toe[i]]) { const q = project(J, j); yF = Math.max(yF, -((q.x - ch.x - ux * top) * ux + (q.y - ch.y - uy * top) * uy) / len); }
    kF = Math.max(0.7, Math.min(1.2, (yF + 0.015 - 1) / (extMax - 1))); }
  const TORE = (p: P): P => TOR(p[1] > 1 ? [p[0], 1 + (p[1] - 1) * kF] : p);
  const outfit = PARTS[def.outfit.id], opal = palette(def, def.outfit, outfit);
  items.push({ z: (pel.z + ch.z) / 2, fn: () => {
    const tp = sampleMulti(KB.body.torso, vT)!; const path = toPath(tp, true, TOR);
    const base = col(opal, outfit?.outfit?.torso ?? "#e4e6ee") ?? "#e4e6ee";
    // a silhouette extension in the torso's own fabric (coat skirt, dress skirt, gown, robe, longline hem) is shaded TOGETHER
    // with the torso as one shape, so there is no seam band where they meet; other extensions keep their own shading
    const exts = outfit?.outfit?.extend ?? [], first = exts[0];
    const extPath = (L: PartLayer) => { const p = new Path2D(); for (const m of L.shapes) { const pts = sampleMulti(m, vT); if (pts) p.addPath(toPath(pts, true, TORE)); } return p; };
    const merged = !!first && first.kind !== "stroke" && col(opal, first.fill) === base;
    const ep = merged ? extPath(first) : null;
    if (ep) {
      const body = new Path2D(); body.addPath(path); body.addPath(ep);
      const lx = Math.cos(o.light), ly = Math.sin(o.light), w = ow * 0.9;
      g.save(); g.translate(-lx * w, -ly * w); g.lineJoin = "round"; g.lineWidth = ow * 1.2; g.strokeStyle = INK; g.stroke(body); g.fillStyle = INK; g.fill(body); g.restore(); // light-weighted outline underlay
      paintShaded(g, body, base, shadeOf(base, 0.72), o.light, hw, { spread: 0.5, soft: 0.3 });
    } else paintShaded(g, path, base, shadeOf(base, 0.72), o.light, hw, { ow, spread: 0.5, soft: 0.3 });
    // fabric gloss (reference study G1): a soft white streak just inside the lit edge of the garment, upper part only
    { const lx = Math.cos(o.light), ly = Math.sin(o.light), gl = Number(outfit?.defaults?.gloss ?? 0.5);
      if (gl > 0) { g.save(); g.clip(path);
        const box = new Path2D(); box.rect(-1e5, ch.y - 1e5, 2e5, 1e5 + len * 0.62); g.clip(box);
        g.translate(-lx * hw * 0.075, -ly * hw * 0.075); g.filter = `blur(${(hw * 0.02).toFixed(1)}px)`; g.lineWidth = hw * 0.045; g.strokeStyle = rgba("#ffffff", 0.5 * gl); g.stroke(path); g.restore(); } }
    g.save(); g.clip(path);
    const oLayers = (vT.mirror && outfit?.mirrorLayers) || outfit?.layers || [];
    for (const L of oLayers) if (L.zone !== "ext") drawLayer(g, L, vT, TOR, opal, hw, ow * 0.8, o.light, null);
    g.restore();
    if (ep) { // outline: torso edge outside the skirt + skirt edge outside the torso
      const outE = new Path2D(); outE.rect(-1e5, -1e5, 2e5, 2e5); outE.addPath(ep);
      g.save(); g.clip(outE, "evenodd"); strokePath(g, path, ow * 0.62); g.restore();
    } else strokePath(g, path, ow * 0.62);
    // silhouette extensions (skirts, coat tails, robes) continue the garment: fill over the torso, outline only outside it
    { const outside = new Path2D(); outside.rect(-1e5, -1e5, 2e5, 2e5); outside.addPath(path);
      const extL = oLayers.filter((L) => L.zone === "ext"), TORX = (p: P): P => TORE([p[0] * (1 + 0.5 * Math.max(0, Math.min(1, (p[1] - 0.75) / 0.8))), p[1]]); // no widening at the waist seam, full flare lower down
      exts.forEach((L, i) => {
        if (!(i === 0 && merged)) drawLayer(g, { ...L, ink: 0 }, vT, TORE, opal, hw, ow, o.light, null);
        if (i === 0 && extL.length) { // the fabric print continues down the skirt / hem (clipped to the first extension, widened to its flare)
          g.save(); g.clip(ep ?? extPath(L)); for (const E of extL) drawLayer(g, E, vT, TORX, opal, hw, ow * 0.8, o.light, null); g.restore();
        }
      });
      g.save(); g.clip(outside, "evenodd"); exts.forEach((L, i) => { if (L.kind !== "stroke" && !(i === 0 && merged)) drawLayer(g, { ...L, fill: null }, vT, TORE, opal, hw, ow * 0.9, o.light, null); });
      if (ep) strokePath(g, ep, ow * 0.62);
      g.restore(); }
    const outT = new Path2D(); outT.rect(-1e5, -1e5, 2e5, 2e5); outT.addPath(path);
    // gear that hangs from the belt (scabbards, holsters) swings back and shortens when the thighs come up (sitting, crouching)
    let sitK = 0, back = 0;
    { let s = 0, fx = 0; for (let i = 0; i < 2; i++) { const d = sub(sk.kn[i], sk.hip[i]), l = Math.hypot(d[0], d[1], d[2]) || 1; s += Math.max(0, Math.min(1, (1 - Math.abs(d[1]) / l - 0.3) / 0.5)); fx += project(J, sk.kn[i]).x - project(J, sk.hip[i]).x; }
      sitK = s / 2; back = -Math.sign(fx * nx || 1); }
    const TORH = (q: P): P => q[1] <= 0.8 ? TOR(q) : TOR([q[0] + back * (q[1] - 0.8) * 1.6 * sitK, 0.8 + (q[1] - 0.8) * (1 - 0.6 * sitK)]);
    for (const a of def.accessories ?? []) { const p = PARTS[a.id]; if (p?.attach === "torso") { const pal2 = palette(def, a, p);
      const nearQ = (vT.a === "q" && vT.t < 0.5) || (vT.b === "q" && vT.t >= 0.5);
      for (const L0 of (vT.mirror && p.mirrorLayers) || p.layers) { const L = L0.behind === "q" ? { ...L0, behind: nearQ } : L0; if (L.behind) { g.save(); g.clip(outT, "evenodd"); } drawLayer(g, L, vT, L.hang && sitK > 0.02 ? TORH : TOR, pal2, hw, ow * 0.8, o.light, null); if (L.behind) g.restore(); } } }
  } });

  // ---- arms + hands: lines emerge from behind the torso; parts that come forward are redrawn in front ----
  const torsoZ = (pel.z + ch.z) / 2;
  // two-handed props (barbell, poles): drawn between both wrists, just behind the hands so the grips sit on top
  { const w0 = project(J, sk.wr[0]), w1 = project(J, sk.wr[1]), r0 = 0.075 * U;
    for (const pr of o.props ?? []) if (pr.span) items.push({ z: Math.max(w0.z, w1.z) + 0.045, fn: () => pr.span!(propPen(g, ow), [w0.x, w0.y], [w1.x, w1.y], r0 * 3.2) }); }
  for (let i = 0; i < 2; i++) {
    const s = project(J, sk.sh[i]), e = project(J, sk.el[i]), w = project(J, sk.wr[i]);
    const hd = sk.handDir[i], hq = project(J, add(sk.wr[i], mul(hd, KB.B.hand))), far = farTint((s.z + w.z) / 2);
    const pts = arc3([s.x, s.y], [e.x, e.y], [w.x, w.y]);
    const line = (q: P[]) => { const p = new Path2D(); q.forEach(([x, y], j) => (j ? p.lineTo(x, y) : p.moveTo(x, y))); strokePath(g, p, limbW, limbCol(far)); };
    items.push({ z: torsoZ - 0.002, fn: () => line(pts) });
    const zU = (s.z + e.z) / 2, zL = (e.z + w.z) / 2;
    if (zL > torsoZ + 0.04 || zU > torsoZ + 0.05) items.push({ z: Math.max(zU, zL) + 0.03, fn: () => line(zU > torsoZ + 0.05 ? pts : pts.slice(Math.floor(pts.length / 2))) });
    items.push({ z: Math.max(zL, hq.z) + 0.05, fn: () => {
      const r = 0.075 * U * (KB.body.tags.includes("kid") ? 1.05 : 1), dx = hq.x - w.x, dy = hq.y - w.y, dl = Math.hypot(dx, dy) || 1;
      const cx = w.x + (dx / dl) * r * 0.6, cy = w.y + (dy / dl) * r * 0.6, p = new Path2D(); p.ellipse(cx, cy, r, r * 0.9, Math.atan2(dy, dx), 0, Math.PI * 2);
      fillPath(g, p, limbCol(far));
      for (const pr of o.props ?? []) if (pr.hand === i && !pr.span) pr.draw(propPen(g, ow), [w.x, w.y], [dx, dy], r * 3.2);
    } });
  }

  // ---- head group ----
  const hc = project(J, sk.headC), upv = project(J, add(sk.headC, sk.headUp)), roll = Math.atan2(upv.x - hc.x, -(upv.y - hc.y));
  const pitch = Math.asin(Math.max(-1, Math.min(1, dot(sk.headFwd, [0, 1, 0]))));
  const sq = sk.squash ?? 0;
  items.push({ z: hc.z + 0.01, fn: () => {
    g.save(); g.translate(hc.x, hc.y); g.rotate(roll); g.scale(1 - sq * 0.9, 1 + sq);
    drawHead(g, KB, def, vH, U, ow, o, -pitch, skin);
    g.restore();
  } });

  items.sort((a, b) => a.z - b.z);
  for (const it of items) it.fn();
};

/** adapter so the R1 hand props (char/props.ts) draw in kit style */
const propPen = (g: CanvasRenderingContext2D, ow: number) => {
  const path = (pts: P[], close = true) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); if (close) p.closePath(); return p; };
  return { g, ow, light: -2,
    path: (pts: P[], close = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); },
    shape: (pts: P[], c: string, _k?: unknown, w = ow) => paintShaded(g, path(pts), c, shadeOf(c, 0.75), -2.2, Math.max(4, Math.hypot(pts[0][0] - pts[Math.floor(pts.length / 2)][0], pts[0][1] - pts[Math.floor(pts.length / 2)][1])), { ow: w, spread: 0.2 }),
    fill: (pts: P[], c: string, w = 0) => { fillPath(g, path(pts), c); if (w) strokePath(g, path(pts), w); },
    line: (pts: P[], w: number, c = INK) => strokePath(g, path(pts, false), w, c) };
};
/** smooth limb through the middle joint (rounded corner for sharp bends) */
const arc3 = (a: P, k: P, b: P, n = 14): P[] => {
  const v1x = k[0] - a[0], v1y = k[1] - a[1], v2x = b[0] - k[0], v2y = b[1] - k[1];
  const cosA = (v1x * v2x + v1y * v2y) / ((Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y)) || 1), out: P[] = [];
  if (cosA < 0.45) { for (let i = 0; i <= n; i++) { const t = i / n; out.push(t < 0.5 ? [a[0] + (k[0] - a[0]) * t * 2, a[1] + (k[1] - a[1]) * t * 2] : [k[0] + (b[0] - k[0]) * (t * 2 - 1), k[1] + (b[1] - k[1]) * (t * 2 - 1)]); } return out; }
  const c: P = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); }
  return out;
};

const drawFoot = (g: CanvasRenderingContext2D, heel: P, toe: P, ank: P, kne: P, U: number, KB: KitBody, sk: Skeleton, J: Proj, i: number, far: number, fw: Part | null, pal: Pal, ow: number) => {
  let dx = toe[0] - heel[0], dy = toe[1] - heel[1], L = Math.hypot(dx, dy);
  const Lf = KB.B.foot / J.su;
  if (L < 0.6 * Lf) { const outS = Math.sign(project(J, sk.hip[i]).x - project(J, sk.pelvis).x) || (i ? -1 : 1), k = 1 - L / (0.6 * Lf); dx += (outS * 0.6 * Lf - dx) * k; dy *= 1 - k; L = Math.hypot(dx, dy); }
  const design = fw ? SHOES[fw.defaults?.shape ?? ""] : undefined, h = (design ? 0.08 : 0.07) * U; // shod feet read 15 % larger than the bare ink wedge
  if (!design) { // bare foot: the reference's ink wedge
    const a = Math.atan2(dy, dx), cx = heel[0] + dx * 0.5, cy = heel[1] + dy * 0.5 - h * 0.45;
    const p = new Path2D(); p.ellipse(cx, cy, L / 2 + h * 0.5, h, a, 0, Math.PI * 2);
    fillPath(g, p, far ? mixC(INK, "#a99cb3", far) : INK); return;
  }
  // foot-local frame (h units): e1 heel -> toe, e2 up on screen
  const e1: P = [dx / L, dy / L]; let e2: P = [-e1[1], e1[0]]; if (e2[1] > 0) e2 = [e1[1], -e1[0]];
  const loc = (p: P): P => { const rx = p[0] - heel[0], ry = p[1] - heel[1]; return [(rx * e1[0] + ry * e1[1]) / h, (rx * e2[0] + ry * e2[1]) / h]; };
  const tx = (q: P): P => [heel[0] + (e1[0] * q[0] + e2[0] * q[1]) * h, heel[1] + (e1[1] * q[0] + e2[1] * q[1]) * h];
  const d = design({ Lh: L / h, G: -0.55, A: loc(ank), K: loc(kne) });
  const tint = (c: string) => (far && c.startsWith("#") ? mixC(c, "#d8d0dc", far * 0.5) : c);
  const mk = (pts: P[], closed: boolean, sharp?: number[]) => toPath(spline({ pts, closed, sharp }, 8), closed, tx);
  const bit = (b: ShoeBit) => {
    const closed = b.closed !== false && b.kind !== "stroke", path = mk(b.pts, closed, b.sharp), c = tint(col(pal, b.fill) ?? INK);
    if (!closed) { strokePath(g, path, (b.w ?? 0.22) * h, c); return; }
    fillPath(g, path, c); if ((b.ink ?? 1) > 0) strokePath(g, path, ow * 0.45 * (b.ink ?? 1));
  };
  for (const b of d.bits) if (b.z === -1) bit(b);
  const body = mk(d.body, true, d.sharp), base = tint(col(pal, d.fill ?? "c1") ?? INK);
  paintShaded(g, body, base, shadeOf(base, 0.74), -2, h * 3, { ow: ow * 0.8, spread: 0.2 });
  g.save(); g.clip(body); for (const b of d.bits) if ((b.z ?? 1) === 1) bit(b); g.restore();
  strokePath(g, body, ow * 0.8 * 0.62);
  for (const b of d.bits) if (b.z === 2) bit(b);
};

/** draw one part layer through a coordinate transform */
const drawLayer = (g: CanvasRenderingContext2D, L: PartLayer, v: ViewSample, tx: (p: P) => P, pal: Pal, size: number, ow: number, light: number, clip: Path2D | null) => {
  for (const m of L.shapes) {
    const pts = sampleMulti(m, v); if (!pts) continue;
    const closed = (m.front ?? m.q ?? m.side ?? m.back)?.closed !== false;
    const path = toPath(pts, closed, tx);
    g.save(); if (clip) g.clip(clip, "evenodd");
    const f = col(pal, L.fill);
    if (L.kind === "taper") taper(g, pts.map(tx), (L.width ?? 0.05) * size, f ?? INK);
    else if (!closed || L.kind === "stroke") strokePath(g, path, (L.width ?? 0.04) * size, f ?? INK);
    else {
      if (f && L.shade) paintShaded(g, path, f, pal[(L.fill ?? "") + "Shade"] ?? shadeOf(f, 0.78), light, size, { ow: (L.ink ?? 1) * ow, spread: 0.18, soft: 0.16 });
      else { if (f) fillPath(g, path, f); if ((L.ink ?? 1) > 0) strokePath(g, path, (L.ink ?? 1) * ow); }
    }
    g.restore();
  }
};

// ---------------- head ----------------
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const anchorAt = (h: HeadShape, v: ViewSample): FaceAnchor & { vis: number } => {
  const get = (k: ViewKey) => (k === "back" ? null : h.face[k] ?? h.face.front!);
  const A = get(v.a), Bq = get(v.b);
  const vis = (A ? 1 - v.t : 0) + (Bq ? v.t : 0);
  const a = A ?? Bq!, b = Bq ?? A!;
  const L = (x: number | null, y: number | null) => (x === null ? y : y === null ? x : lerp(x, y, v.t));
  const m = (x: number) => (v.mirror ? -x : x);
  const e0 = L(a.eyes[0], b.eyes[0]), e1 = L(a.eyes[1], b.eyes[1]);
  // far eye disappears toward the profile: fade by the side key
  const farGone = (v.a === "q" && v.b === "side") ? v.t : v.a === "side" ? 1 : 0;
  return { eyes: [e0 === null || farGone > 0.5 ? null : m(e0), e1 === null ? null : m(e1)] as [number | null, number | null], far: lerp(a.far, b.far, v.t),
    eyeY: lerp(a.eyeY, b.eyeY, v.t), mouthX: m(lerp(a.mouthX, b.mouthX, v.t)), mouthY: lerp(a.mouthY, b.mouthY, v.t), browY: lerp(a.browY, b.browY, v.t), scale: 1, vis };
};

const drawHead = (g: CanvasRenderingContext2D, KB: KitBody, def: CharacterDef, v: ViewSample, U: number, ow: number, o: KitOpts, pitch: number, skin: ReturnType<typeof resolveSkin>) => {
  const H = KB.head, tx = (p: P): P => [p[0] * U, p[1] * U];
  const contour = sampleMulti(H.contour, v)!, headPath = toPath(contour, true, tx);
  // collect head-group layers from all head parts
  const parts: [Part, Pal][] = [];
  const add2 = (ref: { id: string; colours?: Record<string, string> } | null | undefined, extra: Record<string, string> = {}) => { if (!ref) return; const p = PARTS[ref.id]; if (p) parts.push([p, { ...palette(def, ref, p), ...extra }]); };
  add2(def.hair ? { id: def.hair.id } : null); add2(def.facialHair ? { id: def.facialHair.id } : null, {});
  add2(def.glasses ?? null); add2(def.hat ?? null); for (const a of def.accessories ?? []) if ((PARTS[a.id]?.attach ?? "head") === "head") add2(a);
  const hat = def.hat ? PARTS[def.hat.id] : null;
  const hatCover = hat?.covers ? sampleMulti(hat.covers, v) : null;
  // parts are authored on the H01 reference head (half-width 1, crown -0.8, chin 0.8): fit them to this head and view
  let mnY = 1e9, mxY = -1e9, mxX = 0; for (const [x, y] of contour) { mnY = Math.min(mnY, y); mxY = Math.max(mxY, y); mxX = Math.max(mxX, Math.abs(x)); }
  const fit = (p: P): P => [p[0] * mxX * U, p[1] * (p[1] < 0 ? -mnY / 0.8 : mxY / 0.8) * U];
  const fa = anchorAt(H, v), vy = pitch * 0.45, faceOn = fa.vis > 0.62;
  // live 3D parts are projected at the exact angle: the hat key angles are front 0, q 25, side 90, back 180 (degrees)
  const KEYPSI: Record<ViewKey, number> = { front: 0, q: 25, side: 90, back: 180 };
  const psi = KEYPSI[v.a] + (KEYPSI[v.b] - KEYPSI[v.a]) * v.t;
  const layersOf = (p: Part) => (p.live ? p.live(psi, v.mirror) : (v.mirror && p.mirrorLayers) || p.layers);
  const viewKey = v.t < 0.5 ? v.a : v.b;
  // ---- hat face clearance: a hat must never cover the eyes unless it is built to frame the face (helmets, hoods).
  // Scan each eye column from the top: where the hat coverage ends is its brim edge; if that edge is below the top of the
  // eye (head pitch, wide brims seen from below, tilted turns), the whole hat (and its hair mask) is lifted to clear it.
  let hatLift = 0;
  if (hat && faceOn) {
    const polys: P[][] = [];
    for (const L of layersOf(hat)) if (L.kind !== "stroke" && L.kind !== "taper" && L.fill && !String(L.fill).startsWith("rgba") && zOf(L.z, v) > 20)
      for (const m of L.shapes) { const pts = sampleMulti(m, v); if (pts) polys.push(pts.map(fit)); }
    for (const ex of fa.eyes) { if (ex === null) continue;
      const x = ex * U, eyeTop = (fa.eyeY + vy - 0.11) * U; let was = false, edge: number | null = null;
      for (let y = -3 * U; y < eyeTop + 0.6 * U; y += 0.01 * U) { const ins = polys.some((pg) => pip(pg, x, y)); if (ins) was = true; else if (was) { edge = y; break; } }
      if (edge !== null && edge > eyeTop - 0.02 * U && edge < eyeTop + 0.45 * U) hatLift = Math.max(hatLift, Math.min(0.3 * U, edge - (eyeTop - 0.02 * U)));
    }
  }
  const hatClip = hatCover ? (() => { const p = new Path2D(); p.rect(-4 * U, -4 * U, 8 * U, 8 * U); p.addPath(toPath(hatCover, true, (q) => { const f = fit(q); return [f[0], f[1] - hatLift]; })); return p; })() : null;
  // ---- eye occluders (eyepatch and similar): polygons in head-local canvas units, moved with the face
  const occl: P[][] = [];
  for (const [p] of parts) for (const L of (v.mirror && p.mirrorLayers) || p.layers) if (L.occludesEyes) for (const m of L.shapes) { const pts = sampleMulti(m, v); if (pts) occl.push(pts.map((q) => { const f = fit(q); return [f[0], f[1] + vy * U] as P; })); }
  const layers: { z: number; fn: () => void }[] = [];
  for (const [p, pal] of parts) {
    // hair detail strokes (flow lines, curl rings, rows) stay inside the hair masses so they never poke past the silhouette
    let hairFill: Path2D | null = null;
    // hat detail strokes (seams, folds, lining edges) are kept inside the hat's own fabric, like hair detail strokes
    if (p.category === "hat") { hairFill = new Path2D(); for (const L of layersOf(p)) if (L.kind !== "taper" && L.kind !== "stroke" && L.fill) for (const m of L.shapes) { const pts = sampleMulti(m, v); if (pts) hairFill.addPath(toPath(pts, true, (q) => { const f = fit(q); return [f[0], f[1] - hatLift]; })); } }
    if (p.category === "hair") { hairFill = new Path2D(); for (const L of layersOf(p)) if (L.kind !== "taper" && L.kind !== "stroke") for (const m of L.shapes) { const pts = sampleMulti(m, v); if (pts) hairFill.addPath(toPath(pts, true, fit)); } }
    // generic attachment rules: ear items sit under the hair seen from behind; face items and facial hair follow the face
    // under head pitch (they ride with the eyes and mouth); the hat is lifted by its face clearance
    const dy = p.category === "hat" ? -hatLift : p.anchor === "face" && faceOn ? vy * U : 0;
    for (const L of layersOf(p)) {
      const z = p.anchor === "ear" && (v.b === "back" && v.t > 0.12) ? 4 : zOf(L.z, v); // past ~100 deg the ear is behind the hair mass
      const inner = hairFill && (L.kind === "taper" || (p.category === "hat" && L.kind === "stroke" && /Shade|rgba/.test(String(L.fill)))) && !L.free ? hairFill : L.fill === "stubble" || L.fill === "stubbleHeavy" ? headPath : null; // stubble stays on the skin
      layers.push({ z, fn: () => { if (inner) { g.save(); g.clip(inner); } if (dy) { g.save(); g.translate(0, dy); } drawLayer(g, L, v, fit, pal, U, ow, o.light, L.mask === "hat" ? hatClip : null); if (dy) g.restore(); if (inner) g.restore(); } });
    }
  }
  layers.push({ z: 0, fn: () => paintShaded(g, headPath, skin.base, skin.shade, o.light, U, { ow, spread: 0.3, soft: 0.14, rim: 0.1 }) });
  if (faceOn) layers.push({ z: 10, fn: () => { g.save(); g.clip(headPath); drawFace(g, fa, U, ow, o, pitch, skin, def, v, occl); g.restore(); } });
  // comic marks that live OUTSIDE the head outline (steam puffs, shock marks): drawn on top, unclipped
  const F = o.face, top = mnY * U - hatLift;
  if ((F.steam ?? 0) > 0.05 || (F.pop ?? 0) > 0.05 || (F.zzz ?? 0) > 0.05) layers.push({ z: 40, fn: () => {
    if ((F.zzz ?? 0) > 0.05) { const sg = v.mirror ? -1 : 1; for (let k = 0; k < 3; k++) { const s2 = (0.08 + 0.04 * k) * U * F.zzz, x0 = sg * (mxX * 0.55 + 0.25 * k) * U, y0 = top - (0.05 + 0.24 * k) * U, p = new Path2D();
        p.moveTo(x0 - s2, y0 - s2); p.lineTo(x0 + s2, y0 - s2); p.lineTo(x0 - s2, y0 + s2); p.lineTo(x0 + s2, y0 + s2); strokePath(g, p, ow * 0.7, "#4a5a8a"); } }
    if ((F.steam ?? 0) > 0.05) for (const sg of [-1, 1]) { const cx = sg * (mxX + 0.15) * U, cy = (mnY * 0.35) * U;
      for (let k = 0; k < 3; k++) { const r = (0.08 + 0.03 * k) * U * F.steam, p = new Path2D(); p.ellipse(cx + sg * k * 0.1 * U, cy - k * 0.14 * U, r, r * 0.85, 0, 0, Math.PI * 2);
        g.save(); g.globalAlpha = 0.85; fillPath(g, p, "#f4f2f6"); strokePath(g, p, ow * 0.45, "#a8a2b4"); g.restore(); } }
    if ((F.pop ?? 0) > 0.05) { const p = new Path2D(); for (const [a, l] of [[-2.2, 0.16], [-1.57, 0.2], [-0.94, 0.16]]) { const x0 = Math.cos(a) * 0.3 * U, y0 = top - 0.06 * U + Math.sin(a) * 0.05 * U;
        p.moveTo(x0, y0); p.lineTo(x0 + Math.cos(a) * l * U * F.pop, y0 + Math.sin(a) * l * U * F.pop); } strokePath(g, p, ow * 0.7, INK); }
  } });
  layers.sort((a, b) => a.z - b.z);
  for (const l of layers) l.fn();
};

// ---------------- face (minimalist, expressive; reference: small dark ovals + heavy lids, short thick brows) ----------------
/** point in polygon (even-odd) */
const pip = (pg: P[], x: number, y: number) => { let c = false; for (let i = 0, j = pg.length - 1; i < pg.length; j = i++) { const [xi, yi] = pg[i], [xj, yj] = pg[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi) c = !c; } return c; };
const drawFace = (g: CanvasRenderingContext2D, A: FaceAnchor & { vis: number }, U: number, ow: number, o: KitOpts, pitch: number, skin: ReturnType<typeof resolveSkin>, def: CharacterDef, v: ViewSample, occl: P[][] = []) => {
  const F = o.face, ink = skin.featureInk, vy = pitch * 0.45;
  // darker skins: the ink features (eyes, brows, mouth line, outlines) get a thin crisp rim of lifted skin tint drawn just
  // under them, so they separate from the skin in wide shots. Skin colour / shading untouched; lid shading and blush get none.
  const fg = skin.featureGlow, gw = 1 + 0.22 * (fg?.k ?? 0), rimW = fg ? 0.014 * U * (0.6 + 0.4 * fg.k) : 0, rimC = fg ? rgba(fg.colour, fg.alpha) : "";
  const isInk = (c?: string) => !!fg && (c === ink || c === INK || (!!def.brows?.colour && c === resolveColour(def.brows.colour)));
  const strokePath = (gg: CanvasRenderingContext2D, p: Path2D, w: number, c = INK) => { if (isInk(c)) { w *= gw; strokePath0(gg, p, w + 2 * rimW, rimC); } strokePath0(gg, p, w, c); };
  const fillPath = (gg: CanvasRenderingContext2D, p: Path2D, c: string) => { if (isInk(c)) strokePath0(gg, p, 2 * rimW, rimC); fillPath0(gg, p, c); };
  const taper = (gg: CanvasRenderingContext2D, pts: P[], w: number, c: string, ends?: [number, number]) => { if (isInk(c)) taper0(gg, pts, w + 2.2 * rimW, rimC, ends); taper0(gg, pts, w, c, ends); };
  const lid = Math.max(0, Math.min(1, o.blink));
  const open = Math.max(0, F.open * (1 - lid)), wide = open > 1.08;
  const look: [number, number] = [F.lookX + (o.look?.[0] ?? 0), F.lookY + (o.look?.[1] ?? 0)];
  const gk = skin.featureGlow?.k ?? 0, er = 0.085 * U * (1 + 0.22 * gk); // darker skins: slightly fuller eyes and brows (style kept)
  const brow = (x: number, side: number, sq: number) => {
    const bi = F.browIn, bo = F.browOut, by = (A.browY + vy) * U - (wide ? 0.05 * U : 0);
    const inner: P = [x - side * 0.135 * U * sq, by - bi * 0.075 * U], outer: P = [x + side * 0.16 * U * sq, by - bo * 0.075 * U - 0.008 * U];
    const mid: P = [(inner[0] + outer[0]) / 2, (inner[1] + outer[1]) / 2 - (0.02 + F.browCurl * 0.04) * U];
    const pts: P[] = []; for (let i = 0; i <= 8; i++) { const t = i / 8, u = 1 - t; pts.push([u * u * inner[0] + 2 * u * t * mid[0] + t * t * outer[0], u * u * inner[1] + 2 * u * t * mid[1] + t * t * outer[1]]); }
    taper(g, pts, 0.078 * U * (def.brows?.weight ?? 1) * (1 + 0.3 * gk), def.brows?.colour ? resolveColour(def.brows.colour) : ink, [0.25, 0.4]);
  };
  const eyesX = A.eyes;
  eyesX.forEach((ex, i) => {
    if (ex === null) return;
    const side = i === 0 ? -1 : 1, isFar = (v.mirror ? i === 1 : i === 0) && A.far < 0.99, sq = isFar ? A.far : 1;
    const x = ex * U, y = (A.eyeY + vy) * U;
    if (occl.some((pg) => pip(pg, x, y))) { brow(x, side, sq); return; } // covered (eyepatch): no eye, the brow stays
    const winkThis = (F.wink ?? 0) > 0.5 && i === 1;
    if (winkThis) { const p = new Path2D(); p.ellipse(x, y + 0.03 * U, 0.1 * U * sq, 0.06 * U, 0, Math.PI * 1.08, Math.PI * 1.92); strokePath(g, p, ow * 0.95, ink); brow(x, side, sq); return; }
    if ((F.hearts ?? 0) > 0.4) { const r = 0.12 * U * (0.7 + 0.3 * F.hearts), p = new Path2D();
      p.moveTo(x, y + r * 0.95); p.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.7, y - r * 1.15, x, y - r * 0.35); p.bezierCurveTo(x + r * 0.7, y - r * 1.15, x + r * 1.5, y - r * 0.1, x, y + r * 0.95);
      fillPath(g, p, "#e0405a"); strokePath(g, p, ow * 0.5, ink); brow(x, side, sq); return; }
    if ((F.squeeze ?? 0) > 0.4) { // > < tightly shut eyes (belly laugh, pain, sobbing)
      const k = 0.1 * U * sq, h = 0.065 * U, p = new Path2D(), dir = -side;
      p.moveTo(x - dir * k, y - h); p.lineTo(x + dir * k * 0.9, y + 0.005 * U); p.lineTo(x - dir * k, y + h); strokePath(g, p, ow * 0.95, ink);
    } else if ((F.spiral ?? 0) > 0.4) { // dizzy spirals
      const p = new Path2D(); for (let k = 0; k <= 26; k++) { const a = k * 0.55 * side, r = 0.012 * U + k * 0.0045 * U; const px = x + Math.cos(a) * r * sq, py = y + Math.sin(a) * r; if (k) p.lineTo(px, py); else p.moveTo(px, py); }
      strokePath(g, p, ow * 0.6, ink);
    } else if (wide) { // ring eyes: white disc, ink outline, small pupil (shock / surprise); "pop" makes them bigger with pin pupils
      const rr = (0.2 + 0.05 * (F.pop ?? 0)) * U, pr = 0.05 * U * Math.max(0.55, F.pupil * (1 - 0.4 * (F.pop ?? 0)));
      const p = new Path2D(); p.ellipse(x, y, rr * sq, rr, 0, 0, Math.PI * 2); fillPath(g, p, "#ffffff"); strokePath(g, p, ow * 0.75, ink);
      const pp = new Path2D(); pp.ellipse(x + look[0] * 0.05 * U, y + look[1] * 0.04 * U, pr * sq, pr, 0, 0, Math.PI * 2); fillPath(g, pp, ink);
    } else if (open < 0.14 || (F.smile > 0.55 && open < 0.6)) { // closed / happy arcs
      const p = new Path2D(), up = F.smile > 0.3;
      p.ellipse(x, y + (up ? 0.03 : -0.01) * U, 0.1 * U * sq, 0.06 * U, 0, up ? Math.PI * 1.08 : 0.1, up ? Math.PI * 1.92 : Math.PI - 0.1);
      strokePath(g, p, ow * 0.9, ink);
    } else {
      const ry = er, rx = er * 0.74 * sq, cx = x + look[0] * 0.035 * U, cy = y + look[1] * 0.03 * U;
      const p = new Path2D(); p.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); fillPath(g, p, ink);
      // heavy upper lid: skin covers the top of the eye down to the lid line (reference neutral = half-lidded)
      const lidY = cy - ry + 2 * ry * Math.max(0, Math.min(0.85, 1.05 - open * 0.72));
      if (lidY > cy - ry * 0.95) {
        g.save(); g.clip(p); g.fillStyle = skin.base; g.fillRect(cx - rx * 2, cy - ry * 2, rx * 4, lidY - (cy - ry * 2)); g.restore();
        const l = new Path2D(); l.moveTo(cx - rx * 1.6, lidY + 0.004 * U); l.quadraticCurveTo(cx, lidY - 0.012 * U, cx + rx * 1.6, lidY + 0.006 * U * side);
        strokePath(g, l, ow * 0.8, ink);
      }
      if (F.smile > 0.15) { g.save(); g.clip(p); const s = new Path2D(); s.ellipse(cx, cy + ry * (2.1 - F.smile), rx * 1.4, ry, 0, 0, Math.PI * 2); fillPath(g, s, skin.base); g.restore(); }
    }
    brow(x, side, sq);
  });
  // mouth
  const mx = A.mouthX * U, my = (A.mouthY + vy) * U, w = 0.15 * U * F.mW * (A.eyes[0] === null ? 0.7 : 1), talk = Math.min(3, F.mOpen + o.talk * 0.55);
  const scr = F.scream ?? 0, big = Math.max(0, talk - 1);
  const curve = F.mCurve * 0.07 * U, skew = F.mSkew * 0.03 * U;
  const Lp: P = [mx - w, my - curve - skew], Rp: P = [mx + w, my - curve + skew];
  if (talk < 0.08) {
    const p = new Path2D();
    if ((F.wavy ?? 0) > 0.05) { p.moveTo(Lp[0], Lp[1]); for (let k = 1; k <= 16; k++) { const t = k / 16; p.lineTo(Lp[0] + (Rp[0] - Lp[0]) * t, Lp[1] + (Rp[1] - Lp[1]) * t + Math.sin(t * Math.PI * 4) * 0.028 * U * F.wavy + Math.sin(t * Math.PI) * curve * (1 - F.wavy)); } }
    else { p.moveTo(Lp[0], Lp[1]); p.quadraticCurveTo(mx, my + curve * 1.2, Rp[0], Rp[1]); }
    strokePath(g, p, ow * 0.85, skin.featureInk);
  } else {
    const depth = (0.06 + 0.22 * Math.min(1, talk) + 0.35 * big) * U, p = new Path2D();
    if (depth > 0.4 * U) { g.save(); g.translate(0, -(depth - 0.4 * U) * 0.3); } // very tall mouths ride up so they stay inside the head
    // D-shaped laugh (flat-ish top, round bottom) blending into a tall rounded scream (narrower, rounded top)
    const topSag = curve * 0.4 - depth * 0.1 - scr * depth * 0.35, sw = 1 - 0.3 * scr;
    const L2: P = [mx - (mx - Lp[0]) * sw, Lp[1] - scr * depth * 0.05], R2: P = [mx + (Rp[0] - mx) * sw, Rp[1] - scr * depth * 0.05];
    p.moveTo(L2[0], L2[1]); p.quadraticCurveTo(mx, my + topSag, R2[0], R2[1]);
    p.bezierCurveTo(R2[0] + w * (0.05 + 0.2 * scr), my + depth * (1.1 + 0.15 * scr) + curve * 0.4, L2[0] - w * (0.05 + 0.2 * scr), my + depth * (1.1 + 0.15 * scr) + curve * 0.4, L2[0], L2[1]); p.closePath();
    fillPath(g, p, "#3b1a22");
    g.save(); g.clip(p);
    if (F.teeth > 0.05) { const t = new Path2D(); t.rect(Lp[0] - w, my - U, 2 * w + 2 * w, U + curve * 0.4 + depth * (0.16 + 0.16 * F.teeth) * (1 - 0.6 * scr)); fillPath(g, t, "#fbf8f2");
      // tooth dividers (toothy grin / gritted teeth): short vertical lines across the top row
      if ((F.grid ?? 0) > 0.1) { const ty = my + curve * 0.4 + depth * (0.16 + 0.16 * F.teeth) * (1 - 0.6 * scr), gl = new Path2D(), n = Math.max(3, Math.round((Rp[0] - Lp[0]) / (0.07 * U)));
        for (let k = 1; k < n; k++) { const x = Lp[0] + ((Rp[0] - Lp[0]) * k) / n; gl.moveTo(x, my - 0.4 * U); gl.lineTo(x, ty); } g.save(); g.globalAlpha = F.grid; strokePath(g, gl, ow * 0.32, skin.featureInk); g.restore(); }
      if (F.teeth > 0.6 && depth > 0.16 * U) { const ln = new Path2D(); ln.moveTo(Lp[0], my + curve * 0.4 + depth * (0.16 + 0.16 * F.teeth) * (1 - 0.6 * scr)); ln.lineTo(Rp[0], my + curve * 0.4 + depth * (0.16 + 0.16 * F.teeth) * (1 - 0.6 * scr)); strokePath(g, ln, ow * 0.35, skin.featureInk); } }
    if ((F.teethLow ?? 0) > 0.05) { const by = my + depth * 1.1 + curve * 0.4, h = depth * (0.12 + 0.14 * F.teethLow), t = new Path2D(); t.rect(Lp[0] - w, by - h, 4 * w, h + U); fillPath(g, t, "#fbf8f2");
      const ln = new Path2D(); ln.moveTo(Lp[0], by - h); ln.lineTo(Rp[0], by - h); strokePath(g, ln, ow * 0.35, skin.featureInk);
      if ((F.grid ?? 0) > 0.1) { const gl = new Path2D(), n = Math.max(3, Math.round((Rp[0] - Lp[0]) / (0.07 * U))); for (let k = 1; k < n; k++) { const x = Lp[0] + ((Rp[0] - Lp[0]) * k) / n; gl.moveTo(x, by - h); gl.lineTo(x, by + U); } g.save(); g.globalAlpha = F.grid; strokePath(g, gl, ow * 0.32, skin.featureInk); g.restore(); } }
    if ((F.tongue > 0.05 || talk > 0.4) && (F.teethLow ?? 0) < 0.6) { const t = new Path2D(); t.ellipse(mx + w * 0.15, my + depth * 1.0, w * 0.5, depth * 0.45, 0, 0, Math.PI * 2); fillPath(g, t, "#e0707c"); }
    g.restore(); strokePath(g, p, ow * 0.7, skin.featureInk);
    if (depth > 0.4 * U) g.restore();
  }
  // cheeks, sweat, marks
  if (F.blush > 0.02 || def.face?.blush) for (const ex of A.eyes) if (ex !== null) { g.save(); g.filter = `blur(${(0.04 * U).toFixed(1)}px)`; const p = new Path2D(); p.ellipse(ex * U, (A.eyeY + 0.19) * U, 0.17 * U, 0.075 * U, 0, 0, Math.PI * 2); fillPath(g, p, rgba(skin.blush, 0.65 * Math.max(F.blush, def.face?.blush ?? 0))); g.restore(); }
  if (def.face?.freckles) for (const ex of A.eyes) if (ex !== null) for (let i = 0; i < 3; i++) { const p = new Path2D(); p.arc(ex * U + (i - 1) * 0.045 * U, (A.eyeY + 0.16 + (i % 2) * 0.03) * U, 0.012 * U, 0, Math.PI * 2); fillPath(g, p, shadeOf(skin.base, 0.62)); }
  if (def.face?.mark === "scar" && A.eyes[1] !== null) { const x = (A.eyes[1]! + 0.12) * U, y = (A.eyeY + 0.12) * U, p = new Path2D(); p.moveTo(x - 0.04 * U, y - 0.1 * U); p.lineTo(x + 0.04 * U, y + 0.1 * U); strokePath(g, p, ow * 0.5, mixC(skin.base, "#a0474a", 0.6)); }
  if (F.sweat > 0.05) { const sx = (v.mirror ? -1 : 1) * -0.66 * U, sy = -0.3 * U, h = 0.32 * U * F.sweat, wd = 0.11 * U * F.sweat, p = new Path2D(); p.moveTo(sx, sy - h); p.quadraticCurveTo(sx + wd * 1.2, sy, sx, sy + wd); p.quadraticCurveTo(sx - wd * 1.2, sy, sx, sy - h); fillPath(g, p, "#9fd6ff"); strokePath(g, p, ow * 0.45, "#3a5a80"); }
  // ---- comic marks (all continuous): anger vein, steam, gloom lines, blush hatching, tear streams, shock marks
  const fwd = A.eyes[0] === null ? 1 : 0; // profile: marks move toward the face
  if ((F.vein ?? 0) > 0.05) { const cx = (0.42 + 0.2 * fwd) * U * (v.mirror ? -1 : 1), cy = (A.browY - 0.24) * U, r = 0.12 * U * F.vein, p = new Path2D();
    for (const [a0, a1] of [[0.2, 1.35], [1.8, 2.95], [3.35, 4.5], [4.9, 6.05]]) { const ca = (a0 + a1) / 2; p.moveTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r); p.quadraticCurveTo(cx + Math.cos(ca) * r * 0.35, cy + Math.sin(ca) * r * 0.35, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r); }
    strokePath(g, p, ow * 0.9, "#c0303a"); }
  if ((F.gloom ?? 0) > 0.05) { const p = new Path2D(); for (let k = 0; k < 5; k++) { const x = (-0.45 + k * 0.22 + (A.eyes[0] === null ? 0.3 : 0)) * U, y0 = -0.78 * U, y1 = (-0.78 + 0.34 * F.gloom) * U; p.moveTo(x, y0); p.lineTo(x, y1); }
    g.save(); g.globalAlpha = 0.55; strokePath(g, p, ow * 0.45, "#4a3a6a"); g.restore(); }
  if ((F.hatch ?? 0) > 0.05) for (const ex of A.eyes) if (ex !== null) { const p = new Path2D(); for (let k = 0; k < 3; k++) { const x = ex * U + (k - 1) * 0.05 * U, y = (A.eyeY + 0.19) * U; p.moveTo(x + 0.02 * U, y - 0.04 * U * F.hatch); p.lineTo(x - 0.02 * U, y + 0.04 * U * F.hatch); } strokePath(g, p, ow * 0.5, mixC(skin.blush, "#b03040", 0.5)); }
  if ((F.stream ?? 0) > 0.05) for (const ex of A.eyes) if (ex !== null && !occl.some((pg) => pip(pg, ex * U, (A.eyeY + vy) * U))) { const p = new Path2D(), x = ex * U, y = (A.eyeY + 0.08) * U, h = 0.55 * U * F.stream;
    p.moveTo(x - 0.06 * U, y); p.quadraticCurveTo(x - 0.08 * U, y + h * 0.6, x - 0.05 * U, y + h); p.lineTo(x + 0.05 * U, y + h); p.quadraticCurveTo(x + 0.08 * U, y + h * 0.6, x + 0.06 * U, y); p.closePath();
    g.save(); g.globalAlpha = 0.85; fillPath(g, p, "#9fd6ff"); g.restore(); }
  if (F.tear > 0.05) for (const ex of A.eyes) if (ex !== null && !occl.some((pg) => pip(pg, ex * U, (A.eyeY + vy) * U))) { const p = new Path2D(); p.ellipse(ex * U + 0.03 * U, (A.eyeY + 0.16) * U, 0.06 * U, 0.11 * U * F.tear, 0, 0, Math.PI * 2); fillPath(g, p, "#9fd6ff"); strokePath(g, p, ow * 0.3, "#5a9ad0"); }
};
