(globalThis as any).__ENV_HEADLESS = true;
(globalThis as any).document = { createElement: () => ({ width: 0, height: 0, getContext: () => null, style: {} }) };
const THREE = await import("three");
await import("../src/env/assets/index");
const { location } = await import("../src/env/core/registry");
const { buildLocation } = await import("../src/env/assembly/assemble");
for (const id of ["loc_forest", "loc_village_medieval", "loc_modern_street"]) {
  const S = buildLocation(location(id).config, {}); S.build();
  const cs = S.chars!(0, { pos: new THREE.Vector3(...S.cam(0).pos), right: new THREE.Vector3(1, 0, 0) });
  console.log(id, "cam", S.cam(0).pos, cs.map((c) => c.id + " root " + c.pose.root.map((v) => v.toFixed(2)).join(",") + " pelvisH " + c.pose.pelvisH.toFixed(2)));
}
