# one-off source patch for lighting round 6 (B2 AO gain, look presets, neutral shade, haze, face gradient)
import os
S = os.path.join(os.path.dirname(__file__), "..", "..", "src", "videos", "school")

def patch(name, pairs):
    p = os.path.join(S, name)
    s = open(p, encoding="utf8").read()
    for a, b in pairs:
        assert s.count(a) == 1, (name, a[:70], s.count(a))
        s = s.replace(a, b)
    open(p, "w", encoding="utf8", newline="\n").write(s)
    print("patched", name)

patch("lighttest.ts", [
("  shadowSnap: boolean;      // A2: snap the shadow camera to whole texels (stops shadow-edge crawl in camera moves)\n};",
 "  shadowSnap: boolean;      // A2: snap the shadow camera to whole texels (stops shadow-edge crawl in camera moves)\n"
 "  // ---- round 6 ----\n"
 "  aoGain: number;           // B2: occlusion gain inside the AO pass (round 1 hard-coded 2.2)\n"
 "  look: number;             // G: 1 = per-environment grade presets (grade.ts LOOKS: day / golden / interior)\n"
 "  shadeNeutral: number;     // G: 0..1 pull the world shade + lift colours toward a neutral plum of the same luminance\n"
 "  fogFarK: number;          // G: multiplies the outdoor fog far distance (lower haze density)\n"
 "  fogSat: number;           // G: 0..1 mix the fog colour toward the sky colour 3 degrees up (coloured haze)\n"
 "  faceGrad: number;         // G: multiplier on the character head / body light gradient\n"
 "};"),
("cardProxy: false, cardShOff: 0.6, shadowSnap: false };",
 "cardProxy: false, cardShOff: 0.6, shadowSnap: false,\n  aoGain: 2.2, look: 0, shadeNeutral: 0, fogFarK: 1, fogSat: 0, faceGrad: 1 };"),
])

patch("ao.ts", [
("uniform float radius; uniform float bias; uniform float pxScale; uniform float fadeNear; uniform float fadeFar;",
 "uniform float radius; uniform float bias; uniform float pxScale; uniform float fadeNear; uniform float fadeFar; uniform float gain;"),
("  occ = clamp(occ / 16.0 * 2.2, 0.0, 1.0);", "  occ = clamp(occ / 16.0 * gain, 0.0, 1.0);"),
("  strength = 0.9; radius = 0.7; bias = 0.05; debug = 0;", "  strength = 0.9; radius = 0.7; bias = 0.05; debug = 0; gain = 2.2;"),
("pxScale: { value: 1 }, fadeNear: { value: 60 }, fadeFar: { value: 160 } });",
 "pxScale: { value: 1 }, fadeNear: { value: 60 }, fadeFar: { value: 160 }, gain: { value: 2.2 } });"),
("this.aoMat.uniforms.bias.value = this.bias;", "this.aoMat.uniforms.bias.value = this.bias; this.aoMat.uniforms.gain.value = this.gain;"),
])

patch("School.tsx", [
("fx.ao.tint.set(...L.aoTint); c.addPass", "fx.ao.tint.set(...L.aoTint); fx.ao.gain = L.aoGain; c.addPass"),
("import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from \"./grade\";",
 "import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor, LOOKS } from \"./grade\";"),
("  gradeFor(fx.grade, SHOTS[id - 1].light);",
 "  gradeFor(fx.grade, SHOTS[id - 1].light);\n"
 "  if (lt().look > 0) { // round 6: per-environment look (interiors get their own preset)\n"
 "    const sh = SHOTS[id - 1], env = (sh.place === \"bath\" || sh.place === \"room\" || sh.place === \"diner\") ? \"interior\" : sh.light;\n"
 "    const tag = fx.grade as unknown as { _look?: string };\n"
 "    if (tag._look !== env) { fx.grade.set(LOOKS[env]); tag._look = env; }\n"
 "    fx.grade.amount = 1;\n"
 "  }"),
])

patch("grade.ts", [
("uniform float gradeAmount;\n", "uniform float gradeAmount;\nuniform vec3 gradeX;       // round 6 lighting test: x = highlight roll-off, y = bottom darkening, z = unused (0 = V1)\n"),
("  c *= 1.0 - gradeVig.x * smoothstep(gradeVig.y, 1.0, r);\n",
 "  c *= 1.0 - gradeVig.x * smoothstep(gradeVig.y, 1.0, r);\n"
 "  c *= 1.0 - gradeX.y * smoothstep(0.22, 0.0, uv.y);                       // weight toward the bottom edge\n"
 "  { float yy = dot(c, W); float mx = max(c.r, max(c.g, c.b));               // desaturate toward white before a channel clips\n"
 "    float k = gradeX.x * smoothstep(0.8, 1.04, mx); c = vec3(yy) + (c - vec3(yy)) * (1.0 - 0.6 * k); }\n"),
("  vig: [number, number];                         // strength, start radius\n};",
 "  vig: [number, number];                         // strength, start radius\n  x?: [number, number, number];                  // round 6: highlight roll-off, bottom darkening, unused\n};"),
("        [\"gradeAmount\", new Uniform(amount)],", "        [\"gradeAmount\", new Uniform(amount)],\n        [\"gradeX\", new Uniform(new Vector3(...(p.x ?? [0, 0, 0])))],"),
("    (u.get(\"gradeVig\")!.value as Vector2).set(...r.vig);\n  }",
 "    (u.get(\"gradeVig\")!.value as Vector2).set(...r.vig);\n    (u.get(\"gradeX\")!.value as Vector3).set(...(r.x ?? p.x ?? [0, 0, 0]));\n  }"),
("export const GRADES: Record<\"day\" | \"golden\", GradeParams> = { day: GRADE_DAY2, golden: GRADE_GOLDEN2 };",
 "export const GRADES: Record<\"day\" | \"golden\", GradeParams> = { day: GRADE_DAY2, golden: GRADE_GOLDEN2 };\n"
 "// ---- LIGHTING TEST round 6 (sandbox only): per-environment looks from the reference lighting analysis ----\n"
 "// (analysis/reference_lighting: refs p5 ~.12 / p50 ~.38 vs V1 .25 / .64; vignette corner/centre ~.68 vs V1 .97; golden\n"
 "// saturation ~.5 vs V1 ~.84 with 10-19 % single-channel clipping). Moderate on purpose: the mids are pulled ~.05-.07,\n"
 "// not to the reference mean, and the shadow tint is a low-chroma plum instead of V1's blue-violet.\n"
 "export const LOOKS: Record<\"day\" | \"golden\" | \"interior\", GradeParams> = {\n"
 "  day: { ky: [0, 0.075, 0.24, 0.55, 0.81, 0.94, 1], sat: [0.98, 1.03, 0.97], tintS: [0.004, 0.012], tintM: [0, 0.002], tintH: [-0.004, 0.002],\n"
 "    vig: [0.3, 0.3], x: [1, 0.1, 0] },\n"
 "  golden: { ky: [0, 0.08, 0.235, 0.52, 0.79, 0.93, 1], sat: [0.78, 0.8, 0.78], tintS: [0.006, 0.014], tintM: [0, 0], tintH: [-0.012, 0.006],\n"
 "    vig: [0.38, 0.28], x: [1, 0.12, 0] },\n"
 "  interior: { ky: [0, 0.075, 0.23, 0.53, 0.8, 0.93, 1], sat: [0.98, 1.04, 0.97], tintS: [0.004, 0.012], tintM: [0, 0.002], tintH: [-0.006, 0.003],\n"
 "    vig: [0.42, 0.25], x: [1, 0.12, 0] },\n"
 "};"),
])

patch("world.ts", [
("    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);",
 "    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);\n"
 "    if (LT.shadeNeutral > 0) for (const v of [TONE.uShadeCol.value, TONE.uShadeLift.value]) { // neutral plum of equal luminance\n"
 "      const y = 0.2126 * v.x + 0.7152 * v.y + 0.0722 * v.z; v.lerp(this.v.set(1.03 * y, 0.975 * y, 1.06 * y), LT.shadeNeutral); }"),
("    this.fog.near = indoor ? 200 : s.place === \"sky\" ? 120 : L.fogNear; this.fog.far = indoor ? 900 : s.place === \"sky\" ? 700 : L.fogFar;",
 "    this.fog.near = indoor ? 200 : s.place === \"sky\" ? 120 : L.fogNear; this.fog.far = indoor ? 900 : s.place === \"sky\" ? 700 : L.fogFar;\n"
 "    if (!indoor && s.place !== \"sky\") { const LT6 = lt(); this.fog.far *= LT6.fogFarK;\n"
 "      if (LT6.fogSat > 0) this.fog.color.lerp(untone(K.sky.c[1]), LT6.fogSat); }"),
("CHAR.uGrad.value = L.charGrad;", "CHAR.uGrad.value = L.charGrad * LT.faceGrad;"),
("    CHAR.uBodyGrad.value = L.bodyGrad;", "    CHAR.uBodyGrad.value = L.bodyGrad * LT.faceGrad;"),
])
