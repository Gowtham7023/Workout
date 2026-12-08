// StoryVerse Kit preview sheets (neutral background, consistent camera / scale / light). inputProps { kit: KitSheetProps }
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { solve, Pose, V3, rad } from "../char/rig";
import { Proj } from "../char/draw";
import { stand, locomote, linePath, applyOver, G, sit, WalkStyle } from "../char/motion";
import { walkStyleOf } from "./gait";
import { EXPR, ExprName, NEUTRAL, Face } from "../char/face";
import { drawKit, kitBody } from "./render";
import { CharacterDef } from "./types";
import { CHARS } from "./characters";
import { SKINS } from "./paint";

export type KitSheetProps = { kind: "bases" | "turn" | "skins" | "grid" | "faces" | "poses" | "gaits"; ids?: string[]; title?: string; cols?: number;
  defs?: CharacterDef[]; variants?: { label: string; patch: Partial<CharacterDef> }[]; base?: string; views?: number[]; expr?: string; closeup?: boolean; focus?: "feet"; labelSize?: number; styles?: WalkStyle[] };
export const KS_W = 2400, KS_H = 1500;
const SU = 0.00216, LIGHT = rad(-125);
const ROOT: V3 = [0, 0, 0];
const BG = (g: CanvasRenderingContext2D) => { const bg = g.createLinearGradient(0, 0, 0, KS_H); bg.addColorStop(0, "#f2eee6"); bg.addColorStop(1, "#e2dbd0"); g.fillStyle = bg; g.fillRect(0, 0, KS_W, KS_H); };
const label = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size = 26, c = "#2a2230", maxW = 0) => { g.fillStyle = c; g.font = `600 ${size}px Arial`; if (maxW) { const w = g.measureText(s).width; if (w > maxW) g.font = `600 ${Math.max(9, size * maxW / w).toFixed(1)}px Arial`; } g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = 4; g.strokeStyle = "rgba(242,238,230,0.9)"; g.strokeText(s, x, y); g.fillText(s, x, y); };

/** draw a character with feet at (x, y) px; `scale` px per design unit */
export const figure = (g: CanvasRenderingContext2D, def: CharacterDef, P: Pose, x: number, y: number, scale: number, face: Face, extra: { blink?: number; talk?: number } = {}) => {
  const KB = kitBody(def), sk = solve(KB.B, P);
  const J: Proj = { root: [P.root[0], 0, P.root[2]], right: [1, 0, 0], normal: [0, 0, 1], su: SU, cx: 0, sy: 0 };
  g.save(); g.translate(x, y); g.scale(scale, scale);
  g.fillStyle = "rgba(60,40,70,0.14)"; g.beginPath(); g.ellipse(0, 4, 150, 26, 0, 0, Math.PI * 2); g.fill();
  drawKit(g, J, sk, KB, def, { light: LIGHT, face, blink: extra.blink ?? 0, talk: extra.talk ?? 0 });
  g.restore();
};
export const standPose = (def: CharacterDef, yaw: number) => { const KB = kitBody(def); const P = stand(KB.B, ROOT, yaw, 0.5, def.seed ?? 1, 0); if (KB.body.bend) P.bend += KB.body.bend; return P; };
const headY = (def: CharacterDef, P: Pose) => { const KB = kitBody(def); return (P.pelvisH + KB.B.torso + KB.B.neck + KB.B.headR) / SU; };

export const KitSheet: React.FC = () => {
  const f = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  const props = ((getInputProps() as { kit?: KitSheetProps }).kit ?? { kind: "bases" }) as KitSheetProps;
  useLayoutEffect(() => {
    const cv = ref.current; if (!cv) return;
    const g = cv.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); BG(g);
    const defs: CharacterDef[] = props.defs ?? (props.ids ?? ["K1"]).map((i) => CHARS[i]).filter(Boolean);
    if (props.title) label(g, props.title, KS_W / 2, 52, 38);
    const yaws = props.views ?? [0, 42, 90, 180];
    if (props.kind === "bases") {
      // rows = candidates, columns = views + a close-up
      const rows = defs.length, rh = (KS_H - 80) / rows;
      defs.forEach((d, r) => {
        const tall = kitBody(d).T / SU, sc = Math.min(1.0, (rh * 0.86) / tall), y0 = 80 + r * rh;
        label(g, d.name, 150, y0 + rh / 2, 28);
        yaws.forEach((yw, c) => { const P = standPose(d, rad(yw)); figure(g, d, P, 420 + c * 330, y0 + rh - 30, sc, NEUTRAL); });
        const P = standPose(d, rad(12)), cs = sc * 2.1;
        g.save(); g.beginPath(); g.rect(1760, y0 + 6, 620, rh - 12); g.clip();
        figure(g, d, P, 2070, y0 + rh * 0.42 + headY(d, P) * cs, cs, EXPR.neutral); g.restore();
      });
    } else if (props.kind === "turn") {
      const d = defs[0], tall = kitBody(d).T / SU, sc = Math.min(1.15, 600 / tall, 260 / (kitBody(d).U * 2.6 / SU)); // room for hats and wide bodies
      const turns = [0, 22, 42, 65, 90, 135, 180, -42];
      turns.forEach((yw, i) => { const P = standPose(d, rad(yw)); figure(g, d, P, 160 + i * 295, 830, sc, NEUTRAL); label(g, `${yw}°`, 160 + i * 295, 870, 24); });
      const ex: ExprName[] = ["neutral", "laugh", "crying", "rage", "shocked", "panic", "flustered", "suspicious"];
      ex.forEach((e, i) => {
        const P = standPose(d, rad(i % 2 ? -14 : 12)), cs = Math.min(sc * 1.1, 250 / (kitBody(d).U * 3.0 / SU));
        g.save(); g.beginPath(); g.rect(10 + i * 297, 900, 287, 560); g.clip();
        figure(g, d, P, 153 + i * 297, 1190 + headY(d, P) * cs, cs, EXPR[e]); g.restore(); label(g, e, 153 + i * 297, 1488, 24);
      });
    } else if (props.kind === "skins") {
      const base = CHARS[props.base ?? "K1"], n = SKINS.length, cols = 6, cw = KS_W / cols, rh = (KS_H - 90) / 2;
      SKINS.forEach((s, i) => {
        const d = { ...base, skin: s.id }, P = standPose(d, rad(i % 2 ? -18 : 18)), c = i % cols, r = Math.floor(i / cols);
        const tall = kitBody(d).T / SU, sc = Math.min(1.0, (rh * 0.84) / tall);
        figure(g, d, P, c * cw + cw / 2, 90 + (r + 1) * rh - 40, sc, i % 3 === 0 ? EXPR.happy : i % 3 === 1 ? EXPR.neutral : EXPR.smirk);
        label(g, s.name, c * cw + cw / 2, 90 + (r + 1) * rh - 8, 22);
      });
      void n;
    } else if (props.kind === "grid") {
      // any list of defs (or one base with variants), each in one view, uniform scale
      const list: { d: CharacterDef; label: string; e?: string }[] = props.variants ? props.variants.map((v) => ({ d: { ...CHARS[props.base ?? "K1"], ...v.patch } as CharacterDef, label: v.label, e: (v.patch as { expression?: string }).expression })) : defs.map((d) => ({ d, label: d.name }));
      const cols = props.cols ?? Math.min(8, list.length), rows = Math.ceil(list.length / cols), cw = KS_W / cols, rh = (KS_H - 80) / rows;
      const tallest = Math.max(...list.map((l) => kitBody(l.d).T)) / SU;
      list.forEach((l, i) => {
        const c = i % cols, r = Math.floor(i / cols), yw = props.views ? props.views[i % props.views.length] : (i % 2 ? -20 : 20);
        const P = standPose(l.d, rad(yw));
        if (props.focus === "feet") { // knees-down close-up (footwear)
          const KB = kitBody(l.d), cs = (rh * 0.62) / ((0.2 * KB.T) / SU), y0 = 80 + r * rh;
          g.save(); g.beginPath(); g.rect(c * cw + 4, y0 + 2, cw - 8, rh - 34); g.clip();
          figure(g, l.d, P, c * cw + cw / 2, y0 + rh * 0.8, cs, NEUTRAL); g.restore();
        } else if (props.closeup) {
          const cs = Math.min(cw / 360, (rh * 0.9) / 360) * 0.8, y0 = 80 + r * rh; // room for wide hair masses (puffs, pigtails, braids)
          g.save(); g.beginPath(); g.rect(c * cw + 4, y0 + 2, cw - 8, rh - 34); g.clip();
          figure(g, l.d, P, c * cw + cw / 2, y0 + rh * 0.5 + headY(l.d, P) * cs, cs, (l as { e?: string }).e ? EXPR[(l as { e?: string }).e as ExprName] : props.expr ? EXPR[props.expr as ExprName] : NEUTRAL); g.restore();
        } else {
          const sc = Math.min(1.1, (rh * 0.82) / tallest, (cw * 1.55) / tallest);
          figure(g, l.d, P, c * cw + cw / 2, 80 + (r + 1) * rh - 40, sc, props.expr ? EXPR[props.expr as ExprName] : i % 3 === 0 ? EXPR.happy : i % 3 === 1 ? NEUTRAL : EXPR.smirk);
        }
        label(g, l.label.replace(/_/g, " "), c * cw + cw / 2, 80 + (r + 1) * rh - 8, props.labelSize ?? 22, "#2a2230", cw - 10);
      });
    } else if (props.kind === "faces") {
      const d = defs[0], names = ((props as { names?: string[] }).names ?? Object.keys(EXPR)) as ExprName[], cols = names.length > 24 ? 9 : 6, rows = Math.ceil(names.length / cols), cw = KS_W / cols, rh = (KS_H - 80) / rows;
      names.forEach((e, i) => {
        const c = i % cols, r = Math.floor(i / cols), P = standPose(d, rad(c % 2 ? -12 : 10)), cs = (rh * 0.62) / (kitBody(d).B.headR * 2 / SU), y0 = 80 + r * rh;
        g.save(); g.beginPath(); g.rect(c * cw + 4, y0 + 2, cw - 8, rh - 34); g.clip();
        figure(g, d, P, c * cw + cw / 2, y0 + rh * 0.42 + headY(d, P) * cs, cs, EXPR[e]); g.restore();
        label(g, e, c * cw + cw / 2, y0 + rh - 10, names.length > 24 ? 20 : 22);
      });
    } else if (props.kind === "gaits") {
      // one row per character / style: 4 side-on phases of one walk stride, a three-quarter walk frame, a side-on run frame
      const rows = props.styles ? props.styles.map((w) => ({ d: { ...defs[0], walk: w } as CharacterDef, w, lab: w })) : defs.map((d) => ({ d, w: walkStyleOf(d), lab: `${d.name}: ${walkStyleOf(d)}` }));
      const rh = (KS_H - 90) / rows.length, cols = ["stride 1", "stride 2", "stride 3", "stride 4", "3/4 walk", "run"];
      const tall = Math.max(...rows.map((r) => kitBody(r.d).T / SU)), sc = Math.min(0.75, (rh * 0.8) / tall);
      cols.forEach((c, k) => label(g, c, 520 + k * 315, 82, 22));
      rows.forEach(({ d, w, lab }, r) => {
        const B = kitBody(d).B, y = 90 + (r + 1) * rh - 18;
        label(g, lab, 190, y - rh * 0.45, 24, "#2a2230", 360);
        cols.forEach((c, k) => {
          const side = k < 4 || k === 5, dir: V3 = side ? [1, 0, 0] : [0.7, 0, 0.71];
          const P = locomote(B, linePath([0, 0, 0], dir), k === 5 ? 0.9 : k < 4 ? 0.3 + k * 0.145 : 0.6, { kind: k === 5 ? "run" : "walk", speed: k === 5 ? 3 : 1.1, posture: w }, 0.5);
          figure(g, d, P, 520 + k * 315, y, sc, EXPR[(d.expression ?? "neutral") as ExprName] ?? NEUTRAL);
        });
      });
    } else if (props.kind === "poses") {
      const d = defs[0], KB = kitBody(d), B = KB.B, tall = KB.T / SU, sc = Math.min(1.0, 600 / tall);
      const poses: [string, (P: Pose) => void, Face, number][] = [
        ["wave", (P) => applyOver(P, G.wave(1)(B, P, 0.5, 0.1), 1), EXPR.happy, 20], ["point", (P) => applyOver(P, G.point([3, 1.4, 1], 1)(B, P, 1, 1), 1), EXPR.determined, 25],
        ["shrug", (P) => applyOver(P, G.shrug()(B, P, 1, 0), 1), EXPR.confused, -10], ["think", (P) => applyOver(P, G.think()(B, P, 1, 0), 1), EXPR.thinking, 20],
        ["hands on hips", (P) => applyOver(P, G.akimbo()(B, P, 1, 0), 1), EXPR.smirk, -15], ["cheer", (P) => applyOver(P, G.cheer()(B, P, 1, 0.1), 1), EXPR.excited, 0],
        ["walk", () => {}, EXPR.happy, 60], ["run", () => {}, EXPR.determined, 75], ["sit", () => {}, EXPR.relieved, 30],
        ["startle", (P) => applyOver(P, G.startle()(B, P, 1, 0), 1), EXPR.shocked, -5], ["slump", (P) => applyOver(P, G.slump()(B, P, 1, 0), 1), EXPR.sad, 10], ["face-palm", (P) => applyOver(P, G.facepalm(1)(B, P, 1, 0), 1), EXPR.embarrassed, 15],
      ];
      poses.forEach(([n, fn, fc, yw], i) => {
        const c = i % 6, r = Math.floor(i / 6), x = 200 + c * 400, y = 690 + r * 700;
        let P: Pose;
        if (n === "walk") P = locomote(B, linePath([0, 0, 0], [Math.sin(rad(yw)), 0, Math.cos(rad(yw))]), 0.55, { kind: "walk", speed: 1.1 }, 0.5);
        else if (n === "run") P = locomote(B, linePath([0, 0, 0], [1, 0, 0.25]), 0.75, { kind: "run", speed: 3 }, 0.5);
        else if (n === "sit") P = sit(B, ROOT, rad(yw), 0.45, 1, 0.5, 1);
        else { P = standPose(d, rad(yw)); fn(P); }
        if (n === "sit") { g.fillStyle = "#b5653f"; g.fillRect(x - 80, y - (0.45 + 0.04) / SU * sc, 160, 24); }
        figure(g, d, P, x, y, sc, fc); label(g, n, x, y + 46, 24);
      });
    }
    void f;
  }, [f, props]);
  return (<AbsoluteFill><canvas ref={ref} width={KS_W} height={KS_H} style={{ width: "100%", height: "100%" }} /></AbsoluteFill>);
};
