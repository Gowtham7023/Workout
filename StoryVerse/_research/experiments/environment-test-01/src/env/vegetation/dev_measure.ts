// dev tool (vegetation agent): headless size / triangle / build-time table per LOD. usage: npx tsx src/env/vegetation/dev_measure.ts [idPrefix] [season]
(globalThis as { __ENV_HEADLESS?: boolean }).__ENV_HEADLESS = true;
const THREE = await import("three");
await import("../materials/library"); await import("./index"); const R = await import("../core/registry");
const { bounds, tris } = await import("../core/geom");
const argv = (globalThis as unknown as { process: { argv: string[] } }).process.argv;
const pre = argv[2] ?? "tree_", season = argv[3];
for (const e of R.all().filter((x) => x.id.startsWith(pre) && x.kind === "mesh")) {
  const out: string[] = [];
  for (const lod of [0, 1, 2] as const) {
    const t0 = Date.now(), o = (e as import("../core/types").MeshEntry).build({ seed: 1, lod, season: season as never }), ms = Date.now() - t0;
    const b = bounds(o), s = b.getSize(new THREE.Vector3()); out.push(`L${lod} ${tris(o)}t ${ms}ms`);
    if (lod === 0) out.push(`size ${s.x.toFixed(1)},${s.y.toFixed(1)},${s.z.toFixed(1)} nominal ${(e as { size?: number[] }).size?.join(",")} miny ${b.min.y.toFixed(3)}`);
  }
  console.log(e.id.padEnd(26), out.join(" | "));
}
export {};
