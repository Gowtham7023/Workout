// "The Bridge That Fell for a Song": our original 67 s short in the flat-characters-in-a-3D-toon-world style.
// One three.js world (world.ts) posed per frame from the story timeline (story.ts). Post chain (look-match pass):
//   InkPass (world ink lines, own pass) -> lens blur pre + main (thin-lens DOF per shot from dofAt) ->
//   [bloom (emissive only) + NEUTRAL tone mapping + colour grade] (one merged EffectPass), MSAA 4.
// Ink runs before the DOF so lines blur with what they belong to; bloom after the DOF so glows defocus with their
// source; the grade is display-referred, so it comes after tone mapping. Every pixel-sized parameter is specified at
// 1080x1920 and scaled with the output size, so stills at --scale 0.5 and the 1440x2560 final match.
// Place changes crossfade by stacking a second canvas for the fade frames; the hook ends on a 4-frame white flash.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree, useFrame } from "@react-three/fiber";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode, EffectComposer, RenderPass, EffectPass, Pass, Effect } from "postprocessing";
import { World } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { AoPass } from "./ao";
import { lt } from "./lighttest";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor, LOOKS, LOOKS2 } from "./grade";
import { TOTAL, FLASH_AT, SHOTS, layersAt, dofAt } from "./story";
import { labOverride, LAB } from "./char/lab";
import { stage9 } from "./char/stage9";
import { stageV3 } from "./kit/stories/stageV3";

export const SCHOOL_FRAMES = TOTAL;

/** A/B switches for test stills only (Remotion inputProps `{ post: { ink: false, ... } }`); everything is on by default. */
type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean; comp: boolean; msaa: number };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false, comp: true, msaa: 4, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

/** Bloom for emissive sources only (depth.md 6.4). Its MIP chain always starts at 540x960 (half of 1080x1920),
 *  whatever the output size, so the glow keeps the same size relative to the frame (e-fold ~30 px at 1080p,
 *  ~1.5 % of the frame height) at 540, 1080 and 1440 widths. ADD blend: HDR-safe (SCREEN darkens values > 1). */
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useKit = () => {
  const [kit] = useState(() => ({}));
  return kit;
};

const Inner: React.FC<{ id: number; kit: object; fOff?: number }> = ({ id, fOff = 0 }) => {
  const f = useCurrentFrame() + fOff;
  const { camera, scene } = useThree();
  const world = useMemo(() => {
    const w = new World(), ip = getInputProps() as { lab?: { scene: string; design?: string; arch?: "card" | "D"; views?: "free" | "two" }; cast9?: { design?: string } };
    if (ip.lab) w.override = labOverride(ip.lab.scene, ip.lab.design ?? "R1", fOff, ip.lab.arch, ip.lab.views);
    else if (ip.cast9) w.override = { stage: stage9(ip.cast9.design ?? "R1") };
    // V3 default: every story character is an approved modular kit character ({ v2cast: true } restores the V2 cards for A/B tests)
    else if (!(getInputProps() as { v2cast?: boolean }).v2cast) w.override = { stage: stageV3() };
    return w;
  }, [fOff]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    ao: new AoPass(camera as THREE.PerspectiveCamera),
    grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }), // film grain, OFF by default (inputProps post.grain): the reference measures no grain and it quadruples the file size
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  // Manual postprocessing composer (the @react-three/postprocessing wrapper renders nothing under Remotion 4.0.5xx /
  // R3F 9 on Linux). Same chain: render -> ink -> lens pre -> lens main -> [bloom + tone + grade (+ grain)].
  const { gl, size } = useThree();
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: on.msaa });
    c.addPass(new RenderPass(scene, camera));
    if (on.ink) c.addPass(fx.ink as unknown as Pass);
    const L = lt();
    if (L.ao > 0 && on.ink) { fx.ao.bind(fx.ink); fx.ao.strength = L.ao; fx.ao.radius = L.aoRadius; fx.ao.tint.set(...L.aoTint); fx.ao.gain = L.aoGain; c.addPass(fx.ao as unknown as Pass); }
    if (on.lens && on.pre) c.addPass(new EffectPass(camera, fx.lens.pre));
    if (on.lens) c.addPass(new EffectPass(camera, fx.lens.main));
    const tail: Effect[] = [];
    if (on.bloom) tail.push(fx.bloom);
    tail.push(fx.tone);
    if (on.grade) tail.push(fx.grade);
    if (on.grain) tail.push(fx.grain);
    c.addPass(new EffectPass(camera, ...tail));
    return c;
  }, [gl, scene, camera, fx, on]);
  useEffect(() => { composer.setSize(size.width, size.height); }, [composer, size]);
  useEffect(() => () => composer.dispose(), [composer]);
  useFrame(() => { if (on.comp) composer.render(); }, 1);
  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene));
  noInkFallback(world.root);
  // thin-lens focus: distance along the view axis to the shot's focus point (default: the camera's look target)
  // lab scenes outlive their borrowed shot: hold that shot's opening lens and focus on the lab camera's own target
  const d = world.override?.cam ? { ...dofAt(fOff), focus: undefined } : dofAt(f); // lab cameras only; story staging keeps the story lens
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, SHOTS[id - 1].light);
  if (lt().look > 0) { // round 6: per-environment look (interiors get their own preset)
    const sh = SHOTS[id - 1], env = (sh.place === "bath" || sh.place === "room" || sh.place === "diner") ? "interior" : sh.light;
    const tag = fx.grade as unknown as { _look?: string };
    if (tag._look !== env) { fx.grade.set((lt().look >= 2 ? LOOKS2 : LOOKS)[env]); tag._look = env; }
    fx.grade.amount = 1;
  }
  fx.grain.seed = f; // deterministic per frame
  return (
    <>
      <primitive object={world.root} dispose={null} />
    </>
  );
};

/** test stills only: inputProps `{ post: { dpr: 0.5 } }` forces the WebGL buffer size (R3F clamps dpr to >= 1 by default) */
const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; kit: object; alpha: number; fOff?: number }> = ({ id, kit, alpha, fOff }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows={lt().pcss ? "basic" : true} gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.2, far: 1500 }}>
      <Inner id={id} kit={kit} fOff={fOff} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const SchoolShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      <Audio src={staticFile("school/mix.wav")} />
    </AbsoluteFill>
  );
};

/** Phase 9 character lab: one story set + light, the lab scene's own camera and staging (inputProps { lab: { scene, design } }) */
export const LabShort: React.FC = () => {
  const kit = useKit();
  const ip = getInputProps() as { lab?: { scene: string } };
  const sc = LAB[ip.lab?.scene ?? "walk"];
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ShotView id={sc.shot} kit={kit} alpha={1} fOff={SHOTS[sc.shot - 1].a + 10} />
    </AbsoluteFill>
  );
};
