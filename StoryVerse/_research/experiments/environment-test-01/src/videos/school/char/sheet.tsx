// Character design sheets (Phase 9C): a 2D canvas composition that draws turnarounds, poses and expression sheets with
// the SAME rig + renderer used in-engine (no separate art). inputProps: { sheet: { kind, design, cast, ... } }
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { DESIGNS, CAST, bodyOf, Spec, Design } from "./design";
import { solve, Pose, V3, rad } from "./rig";
import { drawCharacter, Proj, cmul } from "./draw";
import { stand, locomote, linePath, applyOver, G, sit, Over } from "./motion";
import { EXPR, ExprName, NEUTRAL, Face, mixFace } from "./face";

export type SheetProps = { kind: "turn" | "poses" | "faces" | "cast" | "compare" | "walk" | "hair"; design?: string; designs?: string[]; cast?: string; casts?: string[]; title?: string };
export const SHEET_W = 2400, SHEET_H = 1500;
const SU = 0.00216, LIGHT = rad(-120);

/** draw one figure with its feet at (x, y) px, `scale` px per design unit, character yaw (0 = facing the viewer) */
const figure = (g: CanvasRenderingContext2D, D: Design, S: Spec, P: Pose, x: number, y: number, scale: number, face: Face, extra: { blink?: number; talk?: number; views?: "free" | "two" } = {}) => {
  const B = bodyOf(D, S), sk = solve(B, P);
  const J: Proj = { root: [P.root[0], 0, P.root[2]], right: [1, 0, 0], normal: [0, 0, 1], su: SU, cx: 0, sy: 0 };
  g.save(); g.translate(x, y); g.scale(scale, scale);
  // ground shadow ellipse (sheet only)
  g.fillStyle = "rgba(60,40,70,0.16)"; g.beginPath(); g.ellipse(0, 4, 190, 34, 0, 0, Math.PI * 2); g.fill();
  drawCharacter(g, J, sk, B, D, S, { light: LIGHT, face, blink: extra.blink ?? 0, talk: extra.talk ?? 0, views: extra.views });
  g.restore();
};
const label = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size = 30, col = "#2a2230") => {
  g.fillStyle = col; g.font = `600 ${size}px Arial`; g.textAlign = "center"; g.fillText(s, x, y);
};

const ROOT: V3 = [0, 0, 0];

export const CharSheet: React.FC = () => {
  const f = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  const props = ((getInputProps() as { sheet?: SheetProps }).sheet ?? { kind: "turn", design: "S1", cast: "jen" }) as SheetProps;
  useLayoutEffect(() => {
    const cv = ref.current; if (!cv) return;
    const g = cv.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    const bg = g.createLinearGradient(0, 0, 0, SHEET_H); bg.addColorStop(0, "#f4efe6"); bg.addColorStop(1, "#e4dccf");
    g.fillStyle = bg; g.fillRect(0, 0, SHEET_W, SHEET_H);
    const t = f / 30;
    const D = DESIGNS[props.design ?? "S1"], S = CAST[props.cast ?? "jen"];
    if (props.kind === "turn") {
      // front, 3/4, side, back, + walking, sitting, expressive, close-up
      label(g, props.title ?? `${D.label}  -  ${S.name}`, SHEET_W / 2, 56, 40);
      const B = bodyOf(D, S), yaws: [number, string][] = [[0, "front"], [rad(40), "three-quarter"], [rad(90), "side"], [rad(180), "back"]];
      const sc = Math.min(1.25, 680 / ((S.height * 1.04) / SU)); // fit tall characters on the sheet
      yaws.forEach(([y, n], i) => { const P = stand(B, ROOT, y, 0.5, S.seed, 0); figure(g, D, S, P, 190 + i * 300, 760, sc, NEUTRAL); label(g, n, 190 + i * 300, 810); });
      // walking (three-quarter), running, sitting, expressive
      const Pw = locomote(B, linePath([0, 0, 0], [Math.sin(rad(60)), 0, Math.cos(rad(60))]), 0.55, { kind: "walk", speed: 1.1 }, t);
      figure(g, D, S, Pw, 1400, 760, sc, EXPR.happy); label(g, "walk", 1400, 810);
      const Pr = locomote(B, linePath([0, 0, 0], [1, 0, 0.2]), 0.7, { kind: "run", speed: 3 }, t);
      figure(g, D, S, Pr, 1700, 760, sc, EXPR.determined); label(g, "run", 1700, 810);
      const Pe = stand(B, ROOT, rad(-20), 0.5, S.seed, 0); applyOver(Pe, G.cheer()(B, Pe, 0.5, 0.15), 1);
      figure(g, D, S, Pe, 2000, 760, sc, EXPR.excited); label(g, "expressive", 2000, 810);
      const Pp = stand(B, ROOT, rad(25), 0.5, S.seed, 0); applyOver(Pp, G.point([3, 1.4, 1], 1)(B, Pp, 1, 1), 1);
      figure(g, D, S, Pp, 2250, 760, sc, EXPR.determined); label(g, "point", 2250, 810);
      // bottom row: facial close-ups (head and shoulders)
      const fx: ExprName[] = ["neutral", "happy", "sad", "angry", "surprised", "worried", "thinking", "embarrassed"];
      fx.forEach((e, i) => {
        const P = stand(B, ROOT, i % 2 ? rad(-18) : rad(14), 0.5, S.seed, 0);
        const hy = (P.pelvisH + B.torso + B.neck + B.headR) / SU;
        g.save(); g.beginPath(); g.rect(30 + i * 296, 860, 284, 600); g.clip();
        figure(g, D, S, P, 172 + i * 296, 1170 + hy * 0.93, 0.93, EXPR[e]);
        g.restore();
        label(g, e, 172 + i * 296, 1488, 26);
      });
    } else if (props.kind === "compare") {
      // several designs side by side, same character and pose, front + 3/4
      const ds = (props.designs ?? ["S1", "C2", "C3"]).map((k) => DESIGNS[k]);
      label(g, props.title ?? `design candidates  -  ${S.name}`, SHEET_W / 2, 56, 40);
      const colW = SHEET_W / ds.length;
      ds.forEach((Dd, i) => {
        const B = bodyOf(Dd, S), x0 = colW * i + colW / 2;
        const P1 = stand(B, ROOT, 0, 0.5, S.seed, 0), P2 = stand(B, ROOT, rad(45), 0.5, S.seed, 0);
        applyOver(P2, G.wave(1)(B, P2, 0.5, 0.12), 1);
        figure(g, Dd, S, P1, x0 - colW * 0.22, 1300, 1.6, NEUTRAL);
        figure(g, Dd, S, P2, x0 + colW * 0.22, 1300, 1.6, EXPR.happy);
        label(g, Dd.label, x0, 1400, 36);
      });
    } else if (props.kind === "cast") {
      const ids = props.casts ?? Object.keys(CAST);
      label(g, props.title ?? `${D.label}  -  cast line-up`, SHEET_W / 2, 56, 40);
      const n = ids.length, cols = Math.min(n, 10), rows = Math.ceil(n / cols), cw = SHEET_W / cols;
      ids.forEach((id, i) => {
        const Sx = CAST[id], B = bodyOf(D, Sx), r = Math.floor(i / cols), c = i % cols;
        const P = stand(B, ROOT, rad(i % 2 ? -22 : 22), 0.5, Sx.seed, 0);
        const exprs: ExprName[] = ["neutral", "happy", "smirk", "stern", "surprised", "thinking", "excited", "worried"];
        const tallest = Math.max(...ids.map((q) => CAST[q].height)) * 1.04 / SU;
        figure(g, D, Sx, P, cw * c + cw / 2, (rows === 1 ? 1300 : 700 + r * 700), rows === 1 ? Math.min(1.3, 1180 / tallest) : Math.min(0.95, 610 / tallest), EXPR[exprs[i % exprs.length]]);
        label(g, Sx.name, cw * c + cw / 2, (rows === 1 ? 1360 : 740 + r * 700), 24);
      });
    } else if (props.kind === "hair") {
      // head close-ups: one column per character, rows = views (front, three-quarter, side, back), optional "before" row
      const ids = props.casts ?? ["jen"], views: [number, string][] = [[0, "front"], [rad(42), "3/4"], [rad(90), "side"], [rad(180), "back"]];
      const before = props.designs?.[0] ? DESIGNS[props.designs[0]] : null;
      const rowsV = before ? [[null, "before (R1)"] as [number | null, string], ...views] : views;
      label(g, props.title ?? `${D.label} - hair views`, SHEET_W / 2, 50, 36);
      const cw = SHEET_W / ids.length, rh = (SHEET_H - 80) / rowsV.length;
      ids.forEach((id, c) => {
        const Sx = CAST[id];
        rowsV.forEach(([yaw, name], r) => {
          const Dd = yaw === null ? before! : D, B = bodyOf(Dd, Sx);
          const P = stand(B, ROOT, yaw ?? rad(15), 0.5, Sx.seed, 0);
          const hy = (P.pelvisH + B.torso + B.neck + B.headR * 0.95) / SU, sc = Math.min(1.25, (rh * 0.42) / (B.headR / SU));
          const x0 = c * cw, y0 = 80 + r * rh;
          g.save(); g.beginPath(); g.rect(x0 + 6, y0 + 4, cw - 12, rh - 30); g.clip();
          figure(g, Dd, Sx, P, x0 + cw / 2, y0 + rh * 0.47 + hy * sc, sc, yaw === Math.PI || yaw === rad(180) ? NEUTRAL : EXPR[r % 2 ? "happy" : "neutral"]);
          g.restore();
          label(g, `${Sx.name} - ${name}`, x0 + cw / 2, y0 + rh - 8, 22);
        });
      });
    } else if (props.kind === "faces") {
      // 18 expressions as head-and-shoulder close-ups, 6 x 3
      const B = bodyOf(D, S), names = Object.keys(EXPR) as ExprName[];
      label(g, props.title ?? `${D.label}  -  ${S.name}  -  expression library`, SHEET_W / 2, 56, 40);
      names.forEach((e, i) => {
        const c = i % 6, r = Math.floor(i / 6), x = 200 + c * 400, y = 120 + r * 460;
        const P = stand(B, ROOT, rad(c % 2 ? -15 : 12), 0.5, S.seed, 0);
        const hy = (P.pelvisH + B.torso + B.neck + B.headR) / SU, sc = 1.35;
        g.save(); g.beginPath(); g.rect(x - 190, y, 380, 420); g.clip();
        figure(g, D, S, P, x, y + 210 + hy * sc, sc, EXPR[e]);
        g.restore();
        label(g, e, x, y + 448, 28);
      });
    } else if (props.kind === "poses" || props.kind === "walk") {
      const B = bodyOf(D, S);
      label(g, props.title ?? `${D.label}  -  ${S.name}  -  ${props.kind}`, SHEET_W / 2, 56, 40);
      if (props.kind === "walk") {
        // walk cycle strip: 8 frames across one cycle, side view, with the world-locked foot marks
        const path = linePath([0, 0, 0], [1, 0, 0]);
        for (let i = 0; i < 8; i++) {
          const d = 0.15 * i + t * 0.0, P = locomote(B, path, d, { kind: "walk", speed: 1.1 }, 0);
          figure(g, D, S, P, 300 + d / SU * 1.0 - 0 + i * 140, 1250, 1.0, EXPR.neutral);
        }
      } else {
        const poses: [string, (P: Pose) => Over | null, Face, number][] = [
          ["wave", (P) => G.wave(1)(B, P, 0.5, 0.1), EXPR.happy, rad(20)], ["shrug", (P) => G.shrug()(B, P, 1, 0), EXPR.confused, rad(-10)],
          ["think", (P) => G.think()(B, P, 1, 0), EXPR.thinking, rad(25)], ["explain", (P) => G.explain()(B, P, 1, 0.3), EXPR.happy, rad(-25)],
          ["face-palm", (P) => G.facepalm(1)(B, P, 1, 0), EXPR.embarrassed, rad(15)], ["hands on hips", (P) => G.akimbo()(B, P, 1, 0), EXPR.determined, rad(-15)],
          ["arms crossed", (P) => G.crossArms()(B, P, 1, 0), EXPR.stern, rad(20)], ["startle", (P) => G.startle()(B, P, 1, 0), EXPR.shocked, rad(-5)],
          ["slump", (P) => G.slump()(B, P, 1, 0), EXPR.sad, rad(10)], ["cheer", (P) => G.cheer()(B, P, 1, 0.1), EXPR.excited, rad(-10)],
          ["carry", (P) => G.carry(1)(B, P, 1, 0), EXPR.neutral, rad(50)], ["sit", () => null, EXPR.relieved, rad(30)],
        ];
        poses.forEach(([n, fn, fc, yaw], i) => {
          const c = i % 6, r = Math.floor(i / 6), x = 200 + c * 400, y = 680 + r * 700;
          const P = n === "sit" ? sit(B, ROOT, yaw, 0.42 * B.thigh / 0.2 * 0.2 + 0.3, 1, 0.5, S.seed) : stand(B, ROOT, yaw, 0.5, S.seed, 0);
          const o = fn(P); if (o) applyOver(P, o, 1);
          if (n === "sit") { g.fillStyle = cmul("#b5653f", 1); g.fillRect(x - 70, y - (0.3 + 0.04) / SU * 1.05, 140, 26); }
          figure(g, D, S, P, x, y, 1.05, fc);
          label(g, n, x, y + 50);
        });
      }
    }
    void mixFace;
  }, [f, props]);
  return (
    <AbsoluteFill>
      <canvas ref={ref} width={SHEET_W} height={SHEET_H} style={{ width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
};
