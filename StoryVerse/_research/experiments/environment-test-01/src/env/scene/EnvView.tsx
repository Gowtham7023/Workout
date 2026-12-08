// Remotion compositions for the environment system, rendered through the SAME post chain as V3 (School.tsx):
// render -> InkPass -> AO -> lens blur pre/main -> [bloom + Neutral tone map + P3 grade look], MSAA 4.
//   EnvScene  (1080x1920): one SceneSpec (prototype location, interaction test) chosen by inputProps { env: { scene, args } }
//   EnvSheet  (1080x1080): neutral asset previews, frame i = asset ids[i] (inputProps { env: { scene: "assets", args: { ids } } })
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree, useFrame } from "@react-three/fiber";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode, EffectComposer, RenderPass, EffectPass, Pass, Effect } from "postprocessing";
import { InkPass, noInkFallback } from "../../videos/school/ink";
import { AoPass } from "../../videos/school/ao";
import { lt } from "../../videos/school/lighttest";
import { LensBlur } from "../../videos/school/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor, LOOKS, LOOKS2 } from "../../videos/school/grade";
import { EnvWorld } from "./EnvWorld";
import { sceneFor } from "../scenes";
import { texStats } from "../core/tex";

type EnvProps = { env?: { scene?: string; args?: Record<string, unknown> }; post?: { dpr?: number; ink?: boolean; lens?: boolean; msaa?: number } };
const props = () => getInputProps() as EnvProps;

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();
const useCurrentFrameRef = { f: 0 };

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene, gl, size } = useThree();
  const P = props();
  const world = useMemo(() => new EnvWorld(sceneFor(P.env?.scene ?? "studio_test", P.env?.args ?? {})), []);
  const on = { ink: P.post?.ink ?? true, lens: P.post?.lens ?? true, msaa: P.post?.msaa ?? 4 };
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    ao: new AoPass(camera as THREE.PerspectiveCamera),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: on.msaa });
    c.addPass(new RenderPass(scene, camera));
    if (on.ink) c.addPass(fx.ink as unknown as Pass);
    const L = lt();
    if (L.ao > 0 && on.ink) { fx.ao.bind(fx.ink); fx.ao.strength = L.ao; fx.ao.radius = L.aoRadius; fx.ao.tint.set(...L.aoTint); fx.ao.gain = L.aoGain; c.addPass(fx.ao as unknown as Pass); }
    if (on.lens) { c.addPass(new EffectPass(camera, fx.lens.pre)); c.addPass(new EffectPass(camera, fx.lens.main)); }
    const tail: Effect[] = [fx.bloom, fx.tone, fx.grade];
    c.addPass(new EffectPass(camera, ...tail));
    return c;
  }, [gl, scene, camera, fx]);
  useEffect(() => { composer.setSize(size.width, size.height); }, [composer, size]);
  useEffect(() => () => composer.dispose(), [composer]);
  useFrame(() => {
    gl.info.autoReset = false; gl.info.reset();
    composer.render();
    // performance probe (scripts/envrender.mjs collects ENVPERF lines): draw calls + triangles over ALL passes of this frame
    const pm = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    console.log("ENVPERF " + JSON.stringify({ f: useCurrentFrameRef.f, calls: gl.info.render.calls, tris: gl.info.render.triangles, geometries: gl.info.memory.geometries, textures: gl.info.memory.textures,
      texMP: +texStats().mpx.toFixed(1), heapMB: pm ? Math.round(pm.usedJSHeapSize / 1048576) : null }));
  }, 1);
  useCurrentFrameRef.f = f;
  const cam = camera as THREE.PerspectiveCamera;
  const target = world.update(f, cam, scene);
  noInkFallback(world.root);
  cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.3, fpt.copy(target).sub(cam.position).dot(fwd));
  fx.lens.cInf = world.spec.dof ?? 0;
  const sp = world.spec, light = sp.sky?.light ?? sp.light;
  gradeFor(fx.grade, light);
  if (lt().look > 0) {
    const env = sp.look, tag = fx.grade as unknown as { _look?: string };
    if (tag._look !== env) { fx.grade.set((lt().look >= 2 ? LOOKS2 : LOOKS)[env]); tag._look = env; }
    fx.grade.amount = 1;
  }
  return <primitive object={world.root} dispose={null} />;
};

const View: React.FC<{ w: number; h: number }> = ({ w, h }) => {
  const dpr = props().post?.dpr;
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={w} height={h} {...(dpr ? { dpr } : {})} shadows={lt().pcss ? "basic" : true}
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.05, far: 1500 }}>
        <Inner />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
export const EnvScene: React.FC = () => <View w={1080} h={1920} />;
export const EnvSheet: React.FC = () => <View w={1080} h={1080} />;
