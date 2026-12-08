// Automated environment validator (headless, no rendering). usage: npx tsx scripts/env_validate.ts [category|idPrefix ...]
// Writes measurements/env_validate.json + .md. MEASURABLE checks only; visual quality is judged on renders separately.
//  ids: unique, well-formed | counts vs prototype + final minimums | metadata completeness | material + dependency refs
//  mesh assets: builds without error, finite geometry (no NaN), bbox vs nominal size, floating / sunken base,
//   anchors inside the bounds, triangle budget, deterministic for a seed (two builds hash-identical), seeds vary
//  presets: sky / weather data shape | locations: assemble, spawns walkable, cameras outside collision footprints,
//   assembled twice -> identical (continuity), all referenced assets resolvable
import fs from "node:fs";
(globalThis as { __ENV_HEADLESS?: boolean }).__ENV_HEADLESS = true;
const THREE = await import("three");
const R = await import("../src/env/assets/index");
const { duplicates } = await import("../src/env/core/registry");
const { MINIMUMS, PROTOTYPE_MINIMUMS, CATEGORIES } = await import("../src/env/core/types");
const { bounds, tris } = await import("../src/env/core/geom");
const filt = process.argv.slice(2);
const entries = R.all().filter((e) => !filt.length || filt.some((f) => e.category === f || e.id.startsWith(f)));
type Row = { id: string; category: string; ok: boolean; problems: string[]; warnings: string[]; tris?: number; size?: number[]; ms?: number };
const rows: Row[] = [];
const ID = /^[a-z][a-z0-9_]{2,63}$/;
const hashObj = (o: THREE.Object3D) => {
  let h = 0, n = 0; o.updateMatrixWorld(true);
  o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh) return; const p = m.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i += Math.max(1, Math.floor(p.count / 400))) { h = (h * 31 + Math.round(p.getX(i) * 1000) * 7 + Math.round(p.getY(i) * 1000) * 13 + Math.round(p.getZ(i) * 1000) * 17) | 0; n++; } });
  return `${h}:${n}`;
};
const nanFree = (o: THREE.Object3D) => { let ok = true; o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh) return; const a = m.geometry.attributes.position.array as ArrayLike<number>; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) { ok = false; break; } }); return ok; };
const TRI_BUDGET: Record<string, number> = { building: 60000, interior: 120000, tree: 25000, vegetation: 8000, furniture: 8000, prop: 6000, vehicle: 20000, terrain: 300000, landscape: 150000, road: 60000, water: 80000, location: 2_000_000 };

for (const e of entries) {
  const r: Row = { id: e.id, category: e.category, ok: true, problems: [], warnings: [] };
  const bad = (s: string) => { r.problems.push(s); r.ok = false; };
  if (!ID.test(e.id)) bad("id format (lowercase snake_case, 3-64 chars)");
  if (!(CATEGORIES as readonly string[]).includes(e.category)) bad(`unknown category ${e.category}`);
  if (!e.name) bad("missing name"); if (!e.tags?.length) bad("missing tags"); if (!e.source) bad("missing source/license");
  if (typeof e.source === "object" && (!e.source.license || !e.source.url)) bad("third-party asset without license/url");
  for (const m of e.materials ?? []) { const x = R.get(m); if (!x || x.kind !== "material") bad(`unknown material ${m}`); }
  for (const d of e.deps ?? []) if (!R.get(d)) bad(`unknown dependency ${d}`);
  if (e.kind === "mesh") {
    try {
      const t0 = Date.now(), o = e.build({ seed: 1, lod: 0 }); r.ms = Date.now() - t0;
      if (!nanFree(o)) bad("NaN/Infinity in geometry");
      const b = bounds(o), s = b.getSize(new THREE.Vector3()); r.size = [s.x, s.y, s.z].map((v) => +v.toFixed(2)); r.tris = tris(o);
      if (!Number.isFinite(s.x) || s.x <= 0) bad("empty geometry");
      if (e.size) e.size.forEach((v, i) => { const got = [s.x, s.y, s.z][i]; if (v > 0 && Math.abs(got - v) > Math.max(0.12, v * 0.35)) bad(`size ${["w", "h", "d"][i]} ${got.toFixed(2)} vs nominal ${v}`); });
      else r.warnings.push("no nominal size");
      const grounded = !e.floats && !["terrain", "landscape", "water", "road"].includes(e.category);
      if (grounded && Math.abs(b.min.y) > 0.05) bad(`base at y=${b.min.y.toFixed(3)} (floating or sunken; origin must be on the ground)`);
      for (const a of e.anchors ?? []) { const p = new THREE.Vector3(...a.pos); if (!b.clone().expandByScalar(0.6).containsPoint(p)) bad(`anchor ${a.id} outside bounds`); }
      const budget = TRI_BUDGET[e.category]; if (budget && r.tris > budget) r.warnings.push(`tris ${r.tris} > budget ${budget}`);
      const h1 = hashObj(o), h2 = hashObj(e.build({ seed: 1, lod: 0 })), h3 = hashObj(e.build({ seed: 2, lod: 0 }));
      if (h1 !== h2) bad("not deterministic for a seed");
      if (h1 === h3 && ["tree", "vegetation", "terrain", "landscape"].includes(e.category)) r.warnings.push("seed does not vary the shape");
      if (["furniture", "interior"].includes(e.category) && !(e.anchors?.length)) r.warnings.push("no interaction anchors");
    } catch (err) { bad(`build failed: ${(err as Error).message.slice(0, 160)}`); }
  } else if (e.kind === "material") {
    try { const m = e.make(); if (!m) bad("make() returned nothing"); if (!(e.tile > 0)) bad("tile must be > 0"); } catch (err) { bad(`make failed: ${(err as Error).message}`); }
  } else if (e.kind === "preset") {
    const d = e.data as Record<string, unknown>;
    if (e.category === "sky" && !(d?.light === "day" || d?.light === "golden")) bad("sky preset needs light: day|golden");
    if (e.category === "weather" && typeof d?.kind !== "string") bad("weather preset needs kind");
  } else if (e.kind === "location") {
    try {
      const { assemble } = await import("../src/env/assembly/assemble");
      const c = e.config, refs = [c.terrain?.asset, ...(c.roads ?? []).map((x) => x.asset), ...(c.water ?? []).map((x) => x.asset), c.sky, c.weather,
        ...(["buildings", "interiors", "furniture", "props", "vehicles", "vegetation"] as const).flatMap((k) => (c[k] ?? []).map((p) => p.asset)), ...(c.scatter ?? []).flatMap((s) => s.assets)].filter(Boolean) as string[];
      for (const id of refs) if (!R.get(id)) bad(`unknown asset ${id}`);
      if (r.ok) {
        const t0 = Date.now(), A = assemble(c); r.ms = Date.now() - t0; r.tris = tris(A.root);
        for (const s of c.spawns) if (!A.isWalkable(s.pos[0], s.pos[1])) bad(`spawn ${s.id} not walkable`);
        for (const cam of c.cameras) if (A.footprints.some((f) => cam.pos[0] > f.x0 && cam.pos[0] < f.x1 && cam.pos[2] > f.z0 && cam.pos[2] < f.z1 && cam.pos[1] > f.y0 && cam.pos[1] < f.y1)) bad(`camera ${cam.id} inside geometry`);
        const h1 = hashObj(A.root), h2 = hashObj(assemble(c).root); if (h1 !== h2) bad("assembly not deterministic (continuity)");
        if (!A.anchors.length && c.indoor) r.warnings.push("indoor location without interaction anchors");
        r.size = [A.stats.placed, A.stats.scattered, A.stats.instancedMeshes];
      }
    } catch (err) { bad(`assemble failed: ${(err as Error).message.slice(0, 200)}`); }
  }
  rows.push(r);
}
const counts = R.counts(), dup = duplicates();
const cats = CATEGORIES.map((c) => ({ c, n: counts[c] ?? 0, proto: entries.filter((e) => e.category === c && e.prototype).length, pmin: PROTOTYPE_MINIMUMS[c], fmin: MINIMUMS[c] }));
const failed = rows.filter((r) => !r.ok);
const md = ["# Environment validation (scripts/env_validate.ts)", "", `Entries checked: ${rows.length}. Failed: ${failed.length}. Duplicate ids: ${dup.length ? dup.join(", ") : "none"}.`, "",
  "| Category | Registered | Prototype entries | Prototype minimum | Status | Final minimum | Final status |", "|---|---|---|---|---|---|---|",
  ...cats.map((x) => `| ${x.c} | ${x.n} | ${x.proto} | ${x.pmin} | ${x.proto >= x.pmin ? "MET" : "not yet"} | ${x.fmin} | ${x.n >= x.fmin ? "MET" : `${x.n}/${x.fmin}`} |`),
  `| **total** | ${cats.reduce((s, x) => s + x.n, 0)} | | ${cats.reduce((s, x) => s + x.pmin, 0)} | | ${cats.reduce((s, x) => s + x.fmin, 0)} | |`, "",
  "## Problems", failed.length ? failed.map((r) => `- **${r.id}**: ${r.problems.join("; ")}`).join("\n") : "none", "",
  "## Warnings", rows.filter((r) => r.warnings.length).map((r) => `- ${r.id}: ${r.warnings.join("; ")}`).join("\n") || "none", "",
  "## Mesh / location details", "| id | category | tris | size w,h,d (locations: placed, scattered, instanced meshes) | build ms |", "|---|---|---|---|---|",
  ...rows.filter((r) => r.tris !== undefined).map((r) => `| ${r.id} | ${r.category} | ${r.tris} | ${r.size?.join(", ")} | ${r.ms} |`)].join("\n");
fs.mkdirSync("measurements", { recursive: true });
fs.writeFileSync("measurements/env_validate.md", md + "\n");
fs.writeFileSync("measurements/env_validate.json", JSON.stringify({ counts, rows }, null, 1));
console.log(md.split("\n").slice(0, 24).join("\n"));
if (failed.length) { console.log("\nFAILED:"); for (const r of failed.slice(0, 40)) console.log(" ", r.id, "-", r.problems.join("; ")); }
process.exitCode = failed.length ? 1 : 0;
