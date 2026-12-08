// The Wrong School V3: the V2 story staged with the approved Phase 9H modular kit characters (kit/stories/wrongSchool.ts).
// Same choreography, positions, timing, props, effects and expression beats as V2's stage() (cast.ts); every character is a
// rigged kit CharPlace (no V1/V2 card or R1 fallbacks). Walks use each character's posture (kit/gait.ts walkStyleOf);
// shot 10 uses the reusable push-up primitive. Derived from char/stage9.ts (the Phase 9 R1 staging).
import { stage, Stage, CamInfo } from "../../cast";
import { FPS, D0, SHOTS, BATH, ROOM, DINER, GATE, HALL, BX, BZ0, BZ1, camAt, kidZ, deckX, deckY, carX, liftK, pushK, SWING0, smooth, V3 } from "../../story";
import { DESIGNS } from "../../char/design";
import { rad, add, Pose } from "../../char/rig";
import { stand, locomote, linePath, playClips, applyOver, G, lookAt, pushup, blendPose, overheadLift, transition, handover, onSurface, smoother } from "../../char/motion";
import { EXPR, ExprName, faceAt, Face, talkAt, blinkAt, dartAt } from "../../char/face";
import { CharPlace } from "../../char/actor";
import { prop, PropKind, barbellSpan } from "../../char/props";
import { kitBody } from "../render";
import { walkStyleOf } from "../gait";
import { WS_CAST } from "./wrongSchool";

const DEF = (key: string) => WS_CAST[key];
const BO = (key: string) => kitBody(DEF(key)).B;
const SEED = (key: string) => DEF(key).seed ?? 1;
/** a kit CharPlace (design / spec are unused on the kit path) */
const mkK = (id: string, key: string, pose: Pose, face: Face, t: number, extra: Partial<CharPlace> = {}): CharPlace => ({
  id, design: DESIGNS.R1, spec: undefined as never, pose, face, blink: blinkAt(t, SEED(key) * 7 + id.length), look: dartAt(t, SEED(key)), kit: DEF(key), ...extra });

/** V2 expression names -> Phase 9 expressions */
const EX: Record<string, ExprName> = {
  neutral: "neutral", stern: "stern", grin: "happy", laugh: "laugh", whistle: "bored", nervous: "worried", shock: "shocked",
  relief: "relieved", relief_open: "happy", dazed: "confused", pained: "pained", smile: "smirk", smile_closed: "relieved", lick: "happy",
};
const F2 = (t: number) => Math.round(t * FPS);
const camPos = (id: number): V3 => camAt(id, SHOTS[id - 1].a + 8).pos as V3;
const yawTo = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);

type StandOpts = { expr: string; prop?: PropKind | "point" | null; facing?: number; headTilt?: number; wave?: boolean; k?: number; look?: V3; w?: number; waveW?: number }; // w: gesture weight (fades instead of snapping)
export const stageV3 = () => {
  // expression transitions: remember the last expression per character and when it changed
  const last = new Map<string, { e: ExprName; t: number; prev: ExprName }>();
  const faceOf = (id: string, e: ExprName, t: number): Face => {
    let r = last.get(id);
    if (!r) { r = { e, t: -10, prev: e }; last.set(id, r); }
    if (r.e !== e) { r.prev = r.e; r.e = e; r.t = t; }
    return faceAt([[0, r.prev], [r.t, r.e]], t, 0.07);
  };
  const standC = (out: CharPlace[], id: string, key: string, pos: V3, cam: V3, o: StandOpts, t: number) => {
    const B = BO(key);
    const yaw = yawTo(pos, cam) + rad(28) * (o.facing ?? 0);
    const P = stand(B, pos, yaw, t, SEED(key));
    if (o.headTilt) P.head.roll += rad(o.headTilt);
    const props: CharPlace["props"] = [];
    const pk = o.prop;
    if (pk === "point") applyOver(P, G.point(add(pos, [Math.sin(yaw + 0.9) * 3, 1.6, Math.cos(yaw + 0.9) * 3]), 1)(B, P, 1, t), o.w ?? 1);
    else if (pk === "suitcase" || pk === "bucket") { applyOver(P, G.carry(1, 1)(B, P, 1, 0), 1); props.push(prop(pk, 1)); }
    else if (pk === "mop" || pk === "brush" || pk === "leaves" || pk === "mug") { applyOver(P, G.holdFront(1, pk === "mug" ? 0.45 : 0.62, 0.3)(B, P, 1, 0), 1); props.push(prop(pk, 1)); }
    else if (pk === "barbell") { Object.assign(P, overheadLift(B, P, o.k ?? 0)); props.push(barbellSpan() as never); } // Phase 10B: full overhead press
    else if (pk) { applyOver(P, G.holdTwo(0.58, 0.6)(B, P, 1, 0), 1); props.push(prop(pk, 1)); }
    if (o.wave) applyOver(P, G.wave(pk ? 0 : 1)(B, P, 0.5, t), o.waveW ?? 1);
    if (o.look) lookAt(B, P, o.look, 0.8);
    out.push(mkK(id, key, P, faceOf(id, EX[o.expr] ?? "neutral", t), t, { props }));
  };
  const walkC = (out: CharPlace[], id: string, key: string, pos: V3, dir: [number, number], dist: number, expr: string, t: number, pk: PropKind | null = null, speed = 1.0) => {
    const B = BO(key), n = Math.hypot(dir[0], dir[1]) || 1, ux = dir[0] / n, uz = dir[1] / n;
    const start: V3 = [pos[0] - ux * dist, pos[1], pos[2] - uz * dist], path = linePath(start, [start[0] + ux * 100, start[1], start[2] + uz * 100]);
    const P = locomote(B, path, dist, { kind: "walk", speed, posture: walkStyleOf(DEF(key)) }, t, SEED(key));
    const props: CharPlace["props"] = [];
    if (pk === "bucket" || pk === "suitcase") { applyOver(P, G.carry(1, 0.8)(B, P, 1, 0), 1); props.push(prop(pk, 1)); }
    else if (pk) { applyOver(P, G.holdFront(1, 0.62, 0.3)(B, P, 1, 0), 0.85); props.push(prop(pk, 1)); }
    out.push(mkK(id, key, P, faceOf(id, EX[expr] ?? "neutral", t), t, { props }));
  };

  return (id: number, t: number, cam: CamInfo): Stage => {
    const v2 = stage(id, t, cam);
    const fx = v2.fx.filter((e) => !e.key.startsWith("blob|"));
    const places: typeof v2.places = []; // every character is a Phase 9 character (no V2 card fallbacks)
    const out: CharPlace[] = [];
    const f = F2(t), cp = camPos(id), B_ = BATH, R = ROOM, Dn = DINER, Gt = GATE;
    if (id === 1) {
      const u1 = f < 150 ? 0 : smooth((f - 150) / 10); // V3: Jensen turns to the lens over 10 frames instead of snapping
      standC(out, "jen", "jen", [B_[0] + 1.0, B_[1], B_[2] - 1.75], cp, { expr: f < 150 ? "stern" : "nervous", prop: "brush", facing: -1 + u1, headTilt: -6 * (1 - u1) }, t);
    } else if (id === 3 || id === 4) {
      const shock = id === 4, ue = shock ? "nervous" : f >= 368 ? "grin" : "smile";
      standC(out, "uncle", "uncle", [Gt[0] - 1.5, D0, Gt[2] + 3.8], cp, { expr: ue, prop: f < 378 && !shock ? "point" : null, w: f < 368 ? 1 : 1 - smooth((f - 368) / 10), facing: 1 }, t); // V3: the pointing arm lowers over 10 frames
      standC(out, "jen", "jen", [Gt[0] - 0.25, D0, Gt[2] + 4.3], cp, { expr: shock ? "shock" : "smile", prop: "suitcase" }, t);
      standC(out, "bro", "bro", [Gt[0] + 0.7, D0, Gt[2] + 4.1], cp, { expr: shock ? "shock" : "smile_closed", prop: "suitcase" }, t);
      if (id === 4 && f >= 458) {
        const spots: [number, number][] = [[-3.2, 5.6], [-1.6, 5.2], [0.4, 5.4], [2.0, 5.1], [3.5, 5.7]], ex = ["stern", "grin", "stern", "smile", "stern"];
        spots.forEach(([x, z], i) => standC(out, "tough" + i, "tough" + i, [x, D0 + 0.55, z], cp, { expr: ex[i], facing: x < 0 ? 1 : -1 }, t));
        standC(out, "head", "head", [0.2, D0, 8.2], cp, { expr: "stern", prop: null }, t);
      }
    } else if (id === 5) {
      if (f < 571) {
        const jobs: [PropKind, number, number, number, number][] = [["bucket", -5, 13, 1, 0], ["mop", 3, 11.5, -1, 0], ["leaves", -1, 15, 0.7, -0.7], ["bucket", 5.5, 15.5, -0.6, -0.8]];
        jobs.forEach(([k, x0, z0, dx, dz], i) => {
          const d = 1.1 * (t - 521 / FPS), n = Math.hypot(dx, dz);
          walkC(out, "tough" + i, "tough" + i, [x0 + (dx / n) * d, D0, z0 + (dz / n) * d], [dx, dz], d + 2, "stern", t, k, 1.1);
        });
      } else {
        const spots: [number, number][] = [[-38.5, 20.5], [-41, 18], [-37.5, 15.5], [-43, 22.5]];
        spots.forEach(([x, z], i) => standC(out, "tough" + i, "tough" + i, [x, D0, z], cp, { expr: i % 2 ? "stern" : "neutral", prop: "leaves" }, t));
      }
    } else if (id === 6) {
      standC(out, "jen", "jen", [B_[0] - 2.2, B_[1], B_[2] - 1.3], cp, { expr: f < 662 ? "neutral" : "nervous", prop: "mop" }, t);
    } else if (id === 7) {
      const z = kidZ(t), d = 0.75 * Math.max(0, t - 717 / FPS) + 1.0;
      const Bj = BO("jen"), z0 = BZ1 - 0.9 + 1.0;
      // Phase 10B: walk in the deck's local frame, then map onto the swaying, curved deck (feet ride the planks)
      const path = (dd: number) => ({ pos: [0, 0, z0 - dd] as V3, dir: [0, 0, -1] as V3 });
      const P = onSurface(locomote(Bj, path, d, { kind: "sneak", speed: 0.75 }, t, 1), (p) => [p[0] + deckX(p[2], t), p[1] + deckY(p[2], t), p[2]]);
      applyOver(P, G.holdTwo(0.9, 1.4)(Bj, P, 1, 0), 0.5); // arms out for balance
      out.push(mkK("jen", "jen", P, faceOf("jen", "worried", t), t));
      void z;
      const laugh = t >= SWING0;
      const bul: [number, number, number][] = [[BX - 1.5, BZ1 + 0.9, 1], [BX + 1.5, BZ1 + 1.3, -1], [BX - 1.4, BZ0 - 1.0, 1], [BX + 1.6, BZ0 - 1.3, -1]];
      bul.forEach(([bx, bz, fc], i) => {
        const key = "tough" + ((i + 1) % 5), B = BO(key);
        const P2 = stand(B, [bx, D0, bz], yawTo([bx, D0, bz], cp) + rad(28) * fc, t, SEED(key)); // V2 staging: bullies face the lens, cheated toward the bridge
        if (laugh) playClips(B, P2, [{ g: i % 2 ? G.cheer(1.7) : G.point([BX, D0 + 0.8, (BZ0 + BZ1) / 2], 1), t0: SWING0 + i * 0.06, t1: 99, att: 0.32 }], t); // Phase 10B: staggered, eased laugh onset
        out.push(mkK("bully" + i, key, P2, faceOf("bully" + i, laugh ? (i % 2 ? "laugh" : "happy") : "smirk", t), t));
      });
    } else if (id === 8) {
      const jp: V3 = [R[0] + 0.5, R[1], R[2] - 0.4], rp: V3 = [R[0] - 1.6, R[1], R[2] - 1.3];
      standC(out, "jen", "jen", jp, cp, { expr: f < 919 ? "smile" : "nervous", prop: "suitcase", facing: -1, look: add(rp, [0, 1.3, 0]) }, t);
      standC(out, "roomie", "roomie", rp, cp, { expr: f >= 1067 ? "dazed" : "stern", prop: f >= 1062 ? "bookOpen" : null, facing: 1, look: f < 1062 ? add(jp, [0, 1.1, 0]) : undefined }, t);
      if (f < 1062 && f >= 960) { const last2 = out[out.length - 1]; last2.talk = talkAt(t, 960 / FPS, 1050 / FPS, 6); }
    } else if (id === 9) {
      const swap = f >= 1172;
      if (f < 1202) {
        standC(out, "jen", "jen", [R[0] + 0.35, R[1], R[2] - 0.6], cp, { expr: "grin", prop: swap ? "lunch" : "lunchbox", facing: -1 }, t);
        standC(out, "roomie", "roomie", [R[0] - 0.9, R[1], R[2] - 1.0], cp, { expr: "grin", prop: swap ? "lunchbox" : "lunch", facing: 1 }, t);
        // Phase 10B handover: both reach toward each other, the lunches change hands at full reach (f1172)
        const hw = Math.max(0, Math.sin(Math.PI * (f - 1158) / 28)) * (f >= 1158 && f <= 1186 ? 1 : 0), mid: V3 = [R[0] - 0.27, R[1] + 0.62, R[2] - 0.8];
        for (const c of out.slice(-2)) c.pose = handover(c.pose, mid, hw, 0.45);
      } else if (f < 1269) {
        standC(out, "jen", "jen", [R[0] + 0.2, R[1], R[2] - 0.6], cp, { expr: "smile", facing: -1 }, t);
        standC(out, "roomie", "roomie", [R[0] - 1.2, R[1], R[2] - 1.0], cp, { expr: "relief_open", prop: "bookOpen", facing: 1 }, t);
      } else {
        const k = smoother(liftK(t)); // Phase 10B: the bar passes the face quickly and dwells at the rack and at lockout
        standC(out, "jen", "jen", [R[0] + 0.25, R[1], R[2] - 0.5], cp, { expr: k > 0.6 ? "pained" : "stern", prop: "barbell", k }, t);
        { const j = out[out.length - 1]; j.face = { ...j.face, sweat: Math.max(j.face.sweat, 0.25 + 0.45 * k) }; } // effort
        standC(out, "roomie", "roomie", [R[0] - 1.25, R[1], R[2] - 1.0], cp, { expr: "grin", prop: "point", facing: 1 }, t);
      }
    } else if (id === 10) {
      // push-ups with the reusable primitive; body side-on to the camera, head turned a little toward the lens
      const B = BO("jen"), k = pushK(t), p0: V3 = [R[0] + 0.1, R[1], R[2] - 0.5];
      const d = [cp[0] - p0[0], cp[2] - p0[2]], n = Math.hypot(d[0], d[1]) || 1, fx = d[1] / n, fz = -d[0] / n; // Phase 10B: head toward screen RIGHT, as in V2
      const look = camAt(10, 1351).look as V3, yaw = Math.atan2(fx, fz), root: V3 = [look[0] + fx * 0.02, p0[1], look[2] + fz * 0.02]; // Phase 10B: hands just right of centre so the head stays in frame
      const toward = Math.sign(fz * d[0] - fx * d[1]) || 1; // turn the face toward the lens (left = (fz, -fx))
      const P = pushup(B, root, yaw, k, t, SEED("jen"), toward * rad(35));
      const pc = out.length; void pc;
      out.push(mkK("jen", "jen", P, faceOf("jen", k > 0.6 ? "pained" : "stern", t), t, { contact: true }));
      out[out.length - 1].face = { ...out[out.length - 1].face, sweat: Math.max(out[out.length - 1].face.sweat, 0.4 + 0.5 * k) };
    } else if (id === 11) {
      const cx = carX(t), out1 = f >= 1478;
      standC(out, "jen", "jen", [Gt[0] - 0.4, D0, Gt[2] + 3.3], cp, { expr: out1 ? "relief_open" : "smile", facing: -1 }, t);
      standC(out, "bro", "bro", [Gt[0] + 0.5, D0, Gt[2] + 3.1], cp, { expr: out1 ? "relief" : "smile", facing: -1 }, t);
      if (out1) {
        // V2 slid the parents 1.8 m in 14 frames; V3 makes it a short hurried run (planted feet) that settles into the stand
        const u = smooth((f - 1478) / 14), arrive = (key: string, x0: number, z0: number, o: StandOpts) => {
          const p0: V3 = [x0, D0, z0], p1: V3 = [x0 - 0.8, D0, z0 - 1.6], d = 1.789 * u;
          standC(out, key, key, [x0 - 0.8 * u, D0, z0 - 1.6 * u], cp, o, t);
          if (f < 1498) {
            const Pw = locomote(BO(key), linePath(p0, [p0[0] + (p1[0] - p0[0]) * 50, D0, p0[2] + (p1[2] - p0[2]) * 50]), d, { kind: "run", speed: 3.6, posture: walkStyleOf(DEF(key), "hurry") }, t, SEED(key));
            const last = out[out.length - 1];
            last.pose = blendPose(Pw, last.pose, f < 1490 ? 0 : smooth((f - 1490) / 8));
          }
        };
        arrive("dad", cx + 1.0, Gt[2] + 6.2, { expr: "relief", wave: f < 1512, waveW: f < 1500 ? 1 : 1 - smooth((f - 1500) / 12), facing: 1 });
        arrive("mom", cx + 2.1, Gt[2] + 6.6, { expr: "relief_open", facing: 1 });
      }
    } else if (id === 12) {
      standC(out, "teen", "teen", [Dn[0] - 5.0, Dn[1], Dn[2] - 2.5], cp, { expr: f < 1568 ? "neutral" : "smile", prop: "plate" }, t);
    } else if (id === 13) {
      const plan = f >= 1743, boom = f >= 1808, y = Dn[1] - 0.22;
      standC(out, "p1", "p1", [Dn[0] + 1.55, y, Dn[2] - 3.0], cp, { expr: boom ? "grin" : plan ? "smile" : "smile_closed", prop: plan ? null : "mug", facing: 1 }, t);
      standC(out, "j93", "j93", [Dn[0] + 2.5, y, Dn[2] - 3.1], cp, { expr: boom ? "laugh" : plan ? "grin" : "smile", prop: plan ? "napkin" : "mug" }, t);
      standC(out, "p2", "p2", [Dn[0] + 3.45, y, Dn[2] - 3.0], cp, { expr: boom ? "relief_open" : "smile", prop: plan ? null : "mug", facing: -1 }, t);
      for (const c of out) c.contact = false;
      if (plan && !boom) out[1].talk = talkAt(t, 1745 / FPS, 1800 / FPS, 8);
    } else if (id === 14) {
      const H = HALL, girls = ["girl0", "girl1", "girl2"];
      girls.forEach((key, i) => {
        const d = 0.9 * (t - 1838 / FPS) + i * 1.6, x = H[0] - 6 + d * 0.95, z = H[2] + 9.5 - d * 0.32;
        if (x < H[0] - 0.5 && f < 2001) walkC(out, key, key, [x, D0, z], [0.95, -0.32], d + 1, i === 1 ? "grin" : "smile", t, null, 0.9);
      });
      if (f >= 1990) standC(out, "jen", "jen", [H[0] - 0.2, D0, H[2] + 8.0], cp, { expr: f < 2044 ? "neutral" : "smile_closed", prop: "mop", headTilt: f < 2044 ? 0 : -4 }, t);
    }
    void EXPR;
    return { places, fx, chars: out };
  };
};
