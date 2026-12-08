// The Wrong School staged with the Phase 9 character system. Same choreography, positions, timing, props and expression
// beats as the V2 stage() (cast.ts); characters become rigged CharPlaces (world-space walks with planted feet, idle
// life, gestures, look-at, talking). V2 effects (thought bubble, swirl, bubbles, chip burst) are kept; V2 contact blobs
// are replaced by per-foot contact shadows. Shot 10 uses the reusable push-up primitive (motion.ts pushup).
import { stage, Stage, CamInfo } from "../cast";
import { FPS, D0, SHOTS, BATH, ROOM, DINER, GATE, HALL, BX, BZ0, BZ1, camAt, kidZ, deckX, deckY, carX, liftK, pushK, SWING0, smooth, V3 } from "../story";
import { DESIGNS, CAST, bodyOf, Design } from "./design";
import { rad, add } from "./rig";
import { stand, locomote, linePath, playClips, applyOver, G, lookAt, pushup } from "./motion";
import { EXPR, ExprName, faceAt, Face, talkAt } from "./face";
import { CharPlace } from "./actor";
import { mk } from "./lab";
import { prop, PropKind } from "./props";

/** V2 expression names -> Phase 9 expressions */
const EX: Record<string, ExprName> = {
  neutral: "neutral", stern: "stern", grin: "happy", laugh: "laugh", whistle: "bored", nervous: "worried", shock: "shocked",
  relief: "relieved", relief_open: "happy", dazed: "confused", pained: "pained", smile: "smirk", smile_closed: "relieved", lick: "happy",
};
const F2 = (t: number) => Math.round(t * FPS);
const camPos = (id: number): V3 => camAt(id, SHOTS[id - 1].a + 8).pos as V3;
const yawTo = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);

type StandOpts = { expr: string; prop?: PropKind | "point" | null; facing?: number; headTilt?: number; wave?: boolean; k?: number; look?: V3 };
export const stage9 = (designId: string) => {
  const D: Design = DESIGNS[designId] ?? DESIGNS.R1;
  // expression transitions: remember the last expression per character and when it changed
  const last = new Map<string, { e: ExprName; t: number; prev: ExprName }>();
  const faceOf = (id: string, e: ExprName, t: number): Face => {
    let r = last.get(id);
    if (!r) { r = { e, t: -10, prev: e }; last.set(id, r); }
    if (r.e !== e) { r.prev = r.e; r.e = e; r.t = t; }
    return faceAt([[0, r.prev], [r.t, r.e]], t, 0.07);
  };
  const standC = (out: CharPlace[], id: string, key: string, pos: V3, cam: V3, o: StandOpts, t: number) => {
    const B = bodyOf(D, CAST[key]);
    const yaw = yawTo(pos, cam) + rad(28) * (o.facing ?? 0);
    const P = stand(B, pos, yaw, t, CAST[key].seed);
    if (o.headTilt) P.head.roll += rad(o.headTilt);
    const props: CharPlace["props"] = [];
    const pk = o.prop;
    if (pk === "point") applyOver(P, G.point(add(pos, [Math.sin(yaw + 0.9) * 3, 1.6, Math.cos(yaw + 0.9) * 3]), 1)(B, P, 1, t), 1);
    else if (pk === "suitcase" || pk === "bucket") { applyOver(P, G.carry(1, 1)(B, P, 1, 0), 1); props.push(prop(pk, 1)); }
    else if (pk === "mop" || pk === "brush" || pk === "leaves" || pk === "mug") { applyOver(P, G.holdFront(1, pk === "mug" ? 0.45 : 0.62, 0.3)(B, P, 1, 0), 1); props.push(prop(pk, 1)); }
    else if (pk === "barbell") { const k = o.k ?? 0; applyOver(P, G.holdTwo(0.62 - 1.05 * k, 1.35)(B, P, 1, 0), 1); props.push(prop(pk, 1)); }
    else if (pk) { applyOver(P, G.holdTwo(0.58, 0.6)(B, P, 1, 0), 1); props.push(prop(pk, 1)); }
    if (o.wave) applyOver(P, G.wave(pk ? 0 : 1)(B, P, 0.5, t), 1);
    if (o.look) lookAt(B, P, o.look, 0.8);
    out.push(mk(id, key, D, P, faceOf(id, EX[o.expr] ?? "neutral", t), t, { props }));
  };
  const walkC = (out: CharPlace[], id: string, key: string, pos: V3, dir: [number, number], dist: number, expr: string, t: number, pk: PropKind | null = null, speed = 1.0) => {
    const B = bodyOf(D, CAST[key]), n = Math.hypot(dir[0], dir[1]) || 1, ux = dir[0] / n, uz = dir[1] / n;
    const start: V3 = [pos[0] - ux * dist, pos[1], pos[2] - uz * dist], path = linePath(start, [start[0] + ux * 100, start[1], start[2] + uz * 100]);
    const P = locomote(B, path, dist, { kind: "walk", speed }, t, CAST[key].seed);
    const props: CharPlace["props"] = [];
    if (pk === "bucket" || pk === "suitcase") { applyOver(P, G.carry(1, 0.8)(B, P, 1, 0), 1); props.push(prop(pk, 1)); }
    else if (pk) { applyOver(P, G.holdFront(1, 0.62, 0.3)(B, P, 1, 0), 0.85); props.push(prop(pk, 1)); }
    out.push(mk(id, key, D, P, faceOf(id, EX[expr] ?? "neutral", t), t, { props }));
  };

  return (id: number, t: number, cam: CamInfo): Stage => {
    const v2 = stage(id, t, cam);
    const fx = v2.fx.filter((e) => !e.key.startsWith("blob|"));
    const places: typeof v2.places = []; // every character is a Phase 9 character (no V2 card fallbacks)
    const out: CharPlace[] = [];
    const f = F2(t), cp = camPos(id), B_ = BATH, R = ROOM, Dn = DINER, Gt = GATE;
    if (id === 1) {
      standC(out, "jen", "jen", [B_[0] + 1.0, B_[1], B_[2] - 1.75], cp, { expr: f < 150 ? "stern" : "nervous", prop: "brush", facing: f < 150 ? -1 : 0, headTilt: f < 150 ? -6 : 0 }, t);
    } else if (id === 3 || id === 4) {
      const shock = id === 4, ue = shock ? "nervous" : f >= 368 ? "grin" : "smile";
      standC(out, "uncle", "uncle", [Gt[0] - 1.5, D0, Gt[2] + 3.8], cp, { expr: ue, prop: f < 368 && !shock ? "point" : null, facing: 1 }, t);
      standC(out, "jen", "jen", [Gt[0] - 0.25, D0, Gt[2] + 4.3], cp, { expr: shock ? "shock" : "smile", prop: "suitcase" }, t);
      standC(out, "bro", "bro", [Gt[0] + 0.7, D0, Gt[2] + 4.1], cp, { expr: shock ? "shock" : "smile_closed", prop: "suitcase" }, t);
      if (id === 4 && f >= 458) {
        const spots: [number, number][] = [[-3.2, 5.6], [-1.6, 5.2], [0.4, 5.4], [2.0, 5.1], [3.5, 5.7]], ex = ["stern", "grin", "stern", "smile", "stern"];
        spots.forEach(([x, z], i) => standC(out, "tough" + i, "tough" + i, [x, D0 + 0.55, z], cp, { expr: ex[i], facing: x < 0 ? 1 : -1 }, t));
        standC(out, "head", "head", [0.2, D0, 8.2], cp, { expr: "stern", prop: null }, t);
        const hb = bodyOf(D, CAST.head); void hb;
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
      const Bj = bodyOf(D, CAST.jen), z0 = BZ1 - 0.9 + 1.0;
      const path = (dd: number) => { const zz = z0 - dd; return { pos: [deckX(zz, t), deckY(zz, t), zz] as V3, dir: [0, 0, -1] as V3 }; };
      const P = locomote(Bj, path, d, { kind: "sneak", speed: 0.75 }, t, 1);
      applyOver(P, G.holdTwo(0.9, 1.4)(Bj, P, 1, 0), 0.5); // arms out for balance
      out.push(mk("jen", "jen", D, P, faceOf("jen", "worried", t), t));
      void z;
      const laugh = t >= SWING0;
      const bul: [number, number, number][] = [[BX - 1.5, BZ1 + 0.9, 1], [BX + 1.5, BZ1 + 1.3, -1], [BX - 1.4, BZ0 - 1.0, 1], [BX + 1.6, BZ0 - 1.3, -1]];
      bul.forEach(([bx, bz, fc], i) => {
        const key = "tough" + ((i + 1) % 5), B = bodyOf(D, CAST[key]);
        const P2 = stand(B, [bx, D0, bz], yawTo([bx, D0, bz], [BX, D0, (BZ0 + BZ1) / 2]) + rad(25) * fc, t, CAST[key].seed);
        if (laugh) playClips(B, P2, [{ g: i % 2 ? G.cheer(1.7) : G.point([BX, D0 + 0.8, (BZ0 + BZ1) / 2], 1), t0: SWING0, t1: 99 }], t);
        out.push(mk("bully" + i, key, D, P2, faceOf("bully" + i, laugh ? (i % 2 ? "laugh" : "happy") : "smirk", t), t));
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
      } else if (f < 1269) {
        standC(out, "jen", "jen", [R[0] + 0.2, R[1], R[2] - 0.6], cp, { expr: "smile", facing: -1 }, t);
        standC(out, "roomie", "roomie", [R[0] - 1.2, R[1], R[2] - 1.0], cp, { expr: "relief_open", prop: "bookOpen", facing: 1 }, t);
      } else {
        const k = liftK(t);
        standC(out, "jen", "jen", [R[0] + 0.25, R[1], R[2] - 0.5], cp, { expr: k > 0.6 ? "pained" : "stern", prop: "barbell", k }, t);
        standC(out, "roomie", "roomie", [R[0] - 1.25, R[1], R[2] - 1.0], cp, { expr: "grin", prop: "point", facing: 1 }, t);
      }
    } else if (id === 10) {
      // push-ups with the reusable primitive; body side-on to the camera, head turned a little toward the lens
      const B = bodyOf(D, CAST.jen), k = pushK(t), p0: V3 = [R[0] + 0.1, R[1], R[2] - 0.5];
      const d = [cp[0] - p0[0], cp[2] - p0[2]], n = Math.hypot(d[0], d[1]) || 1, fx = -d[1] / n, fz = d[0] / n; // head toward screen right
      const look = camAt(10, 1351).look as V3, yaw = Math.atan2(fx, fz), root: V3 = [look[0] + fx * 0.32, p0[1], look[2] + fz * 0.32]; // body centred in frame
      const toward = Math.sign(fz * d[0] - fx * d[1]) || 1; // turn the face toward the lens (left = (fz, -fx))
      const P = pushup(B, root, yaw, k, t, CAST.jen.seed, toward * rad(35));
      const pc = out.length; void pc;
      out.push(mk("jen", "jen", D, P, faceOf("jen", k > 0.6 ? "pained" : "stern", t), t, { contact: true }));
      out[out.length - 1].face = { ...out[out.length - 1].face, sweat: Math.max(out[out.length - 1].face.sweat, 0.4 + 0.5 * k) };
    } else if (id === 11) {
      const cx = carX(t), out1 = f >= 1478;
      standC(out, "jen", "jen", [Gt[0] - 0.4, D0, Gt[2] + 3.3], cp, { expr: out1 ? "relief_open" : "smile", facing: -1 }, t);
      standC(out, "bro", "bro", [Gt[0] + 0.5, D0, Gt[2] + 3.1], cp, { expr: out1 ? "relief" : "smile", facing: -1 }, t);
      if (out1) {
        const u = smooth((f - 1478) / 14);
        standC(out, "dad", "dad", [cx + 1.0 - 0.8 * u, D0, Gt[2] + 6.2 - 1.6 * u], cp, { expr: "relief", wave: f < 1496, facing: 1 }, t);
        standC(out, "mom", "mom", [cx + 2.1 - 0.8 * u, D0, Gt[2] + 6.6 - 1.6 * u], cp, { expr: "relief_open", facing: 1 }, t);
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
