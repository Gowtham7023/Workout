// V3 story integration check (no rendering): runs the V3 staging (kit/stories/stageV3.ts) for EVERY frame of the story with
// the story cameras and reports, per character instance:
//   - identity consistency: each staged id always resolves to the same kit CharacterDef (and that def passes checkDef);
//   - fallbacks: any staged character without a kit def (old R1 / V2 card) and any V2 card left in `places`;
//   - foot locking: horizontal slide of a planted ankle between consecutive frames (mm);
//   - ground contact: lowest sole point vs the staged ground height (mm, negative = penetration), excluding push-up frames;
//   - bone drift (stretching) and pose pops (max joint acceleration, mm/frame^2).
// usage: npx tsx scripts/story_check.ts   -> measurements/story_check.md
import fs from "node:fs";
import type { Skeleton } from "../src/videos/school/char/rig";
// cast.ts builds a blank canvas texture at import time: give node a minimal document (no drawing happens here)
(globalThis as { document?: unknown }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => null, style: {} }) };
const { stageV3 } = await import("../src/videos/school/kit/stories/stageV3");
const { SHOTS, camAt, FPS, TOTAL, deckX, deckY } = await import("../src/videos/school/story");
const { solve, sub, len } = await import("../src/videos/school/char/rig");
const { kitBody } = await import("../src/videos/school/kit/render");
const { checkDef } = await import("../src/videos/school/kit/agent");
const THREE = await import("three");

const st = stageV3();
type Acc = { popF?: number; cuts?: number; def: string; key: string; frames: number; shots: Set<number>; slideMax: number; slideSum: number; slideN: number; pen: number; lift: number; drift: number; pop: number; prev?: Skeleton; prev2?: Skeleton; prevF?: number; ground?: number };
let prevCam: number[] | null = null; const cutFrames: number[] = [];
const acc = new Map<string, Acc>(), fallbacks: string[] = [], cards: string[] = [], identity: string[] = [];
const sub3 = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
for (let f = 0; f < TOTAL; f++) {
  const shot = SHOTS.find((s) => f >= s.a && f < s.b)!;
  const c = camAt(shot.id, f) as { pos: number[]; look: number[] };
  const d = sub3(c.look, c.pos), n = Math.hypot(d[0], d[2]) || 1, right = { x: -d[2] / n, y: 0, z: d[0] / n };
  const cam = { pos: new THREE.Vector3(c.pos[0], c.pos[1], c.pos[2]), right: new THREE.Vector3(right.x, right.y, right.z) } as never;
  const camCut = !!prevCam && Math.hypot(c.pos[0] - prevCam[0], c.pos[1] - prevCam[1], c.pos[2] - prevCam[2]) > 0.25; prevCam = c.pos;
  if (camCut) { cutFrames.push(f); for (const a of acc.values()) { a.prev = undefined; a.prev2 = undefined; } }
  const S = st(shot.id, f / FPS, cam);
  if (S.places.length) cards.push(`f${f} shot ${shot.id}: ${S.places.length} V2 card place(s)`);
  for (const ch of S.chars ?? []) {
    if (!ch.kit) { fallbacks.push(`f${f} ${ch.id}: no kit def`); continue; }
    const k = `${shot.id}:${ch.id}`;
    let a = acc.get(k);
    if (!a) { a = { def: ch.kit.id, key: ch.id, frames: 0, shots: new Set(), slideMax: 0, slideSum: 0, slideN: 0, pen: 0, lift: 0, drift: 0, pop: 0 }; acc.set(k, a); }
    if (a.def !== ch.kit.id) identity.push(`f${f} ${ch.id}: ${a.def} -> ${ch.kit.id}`);
    a.frames++; a.shots.add(shot.id);
    const B = kitBody(ch.kit).B, s = solve(B, ch.pose), g = ch.pose.root[1], pushing = shot.id === 10;
    // a staged jump of the whole character (> 0.5 m between frames) is a camera cut / new beat: restart the frame-to-frame tracking
    if (a.prev && a.prevF === f - 1 && Math.hypot(s.pelvis[0] - a.prev.pelvis[0], s.pelvis[2] - a.prev.pelvis[2]) > 0.5) { a.cuts = (a.cuts ?? 0) + 1; a.prev = undefined; a.prev2 = undefined; }
    const bones = [0, 1].flatMap((i) => [len(sub(s.kn[i], s.hip[i])) - B.thigh, len(sub(s.an[i], s.kn[i])) - B.shin, len(sub(s.el[i], s.sh[i])) - B.upperArm * (ch.pose.armStretch ?? 1), len(sub(s.wr[i], s.el[i])) - B.foreArm * (ch.pose.armStretch ?? 1)]);
    for (const x of bones) a.drift = Math.max(a.drift, Math.abs(x));
    if (!pushing) for (let i = 0; i < 2; i++) {
      // surface-aware ground: on the rope bridge (shot 7) the ground under each foot is the deck height at that foot
      const onDeck = shot.id === 7 && ch.id === "jen", T = f / FPS, gs = (z: number, tt: number, g0: number) => onDeck ? deckY(z, tt) : g0;
      const sole = Math.min(s.toe[i][1] - gs(s.toe[i][2], T, g), s.heel[i][1] - gs(s.heel[i][2], T, g), s.an[i][1] - B.ankleH - gs(s.an[i][2], T, g));
      a.pen = Math.min(a.pen, sole);
      const down = s.an[i][1] - gs(s.an[i][2], T, g) - B.ankleH < 0.004;
      if (a.prev && a.prevF === f - 1) {
        const p = a.prev, downP = p.an[i][1] - gs(p.an[i][2], T - 1 / FPS, a.ground ?? g) - B.ankleH < 0.004;
        if (down && downP) { const lx = (q: number[], tt: number) => onDeck ? q[0] - deckX(q[2], tt) : q[0]; // slide measured in the surface frame
          const dd = Math.hypot(lx(s.an[i], T) - lx(p.an[i], T - 1 / FPS), s.an[i][2] - p.an[i][2]); a.slideMax = Math.max(a.slideMax, dd); a.slideSum += dd; a.slideN++; }
      }
    }
    if (a.prev && a.prev2 && a.prevF === f - 1) {
      const p = a.prev, q = a.prev2;
      const pv = (x: number) => { if (x > a.pop) { a.pop = x; a.popF = f; } };
      for (const j of ["headC", "pelvis"] as const) pv(len(sub(sub(s[j], p[j]), sub(p[j], q[j]))));
      for (const j of ["wr", "an"] as const) for (let i = 0; i < 2; i++) pv(len(sub(sub(s[j][i], p[j][i]), sub(p[j][i], q[j][i]))));
    }
    a.prev2 = a.prevF === f - 1 ? a.prev : undefined; a.prev = s; a.prevF = f; a.ground = g;
  }
}
const defs = new Map<string, string[]>();
for (const a of acc.values()) { const l = defs.get(a.key) ?? []; if (!l.includes(a.def)) l.push(a.def); defs.set(a.key, l); }
const rows = [...acc.entries()].map(([k, a]) => `| ${k} | ${a.def} | ${a.frames} | ${a.cuts ?? 0} | ${(a.slideMax * 1000).toFixed(2)} | ${(a.slideN ? a.slideSum / a.slideN * 1000 : 0).toFixed(3)} | ${(a.pen * 1000).toFixed(1)} | ${(a.drift * 1000).toFixed(2)} | ${(a.pop * 1000).toFixed(1)} (f${a.popF ?? "-"}) |`);
const { WS_CAST } = await import("../src/videos/school/kit/stories/wrongSchool");
const defProblems = Object.values(WS_CAST).flatMap((d) => checkDef(d));
const out = [
  "# V3 story integration check (scripts/story_check.ts)", "",
  `Camera cuts inside shots (tracking restarts): ${cutFrames.join(", ") || "none"}.`, "",
  `Frames sampled: ${TOTAL} (every frame, story cameras). Staged character instances: ${acc.size}. Distinct story characters: ${defs.size}.`, "",
  `- Characters without a kit definition (R1 / V2 fallbacks): **${fallbacks.length ? fallbacks.length + " frames" : "none"}**`,
  `- V2 card characters left in the stage: **${cards.length ? cards.length + " frames" : "none"}**`,
  `- Identity changes of a staged id inside a shot: **${identity.length || "none"}**`,
  `- Staged keys mapped to more than one definition across the story: **${[...defs.entries()].filter(([, l]) => l.length > 1).map(([k, l]) => k + "=" + l.join("/")).join(", ") || "none"}**`,
  `- Cast definitions failing checkDef: **${defProblems.length ? defProblems.join("; ") : "none"}**`, "",
  "| shot:id | kit def | frames | staged cuts | planted-foot slide max mm | slide mean mm | lowest sole vs ground mm | bone drift mm | max joint accel mm/f² (frame) |",
  "|---|---|---|---|---|---|---|---|---|", ...rows, "",
  "Shot 7 Jensen is measured against the deck surface under each foot (surface-aware). Ground contact excludes shot 10 (push-ups: hands and toes on the floor by design). Sole = lowest of toe, heel and ankle minus ankle height.",
];
fs.mkdirSync("measurements", { recursive: true }); fs.writeFileSync("measurements/story_check.md", out.join("\n") + "\n");
console.log(out.slice(0, 10).join("\n")); console.log(rows.join("\n"));
for (const x of [...fallbacks, ...cards, ...identity].slice(0, 10)) console.log(x);
