// Architecture D prototype (Phase 9B evidence only): the SAME rig rendered as stylised 3D meshes (capsule limbs,
// ellipsoid head and torso, two-tone world material, real shadows, world ink lines and AO), with the face as a canvas
// decal that turns with the head. Used to compare D against the 2D-drawn character (C) in identical poses and light.
import * as THREE from "three";
import { twoTone } from "../shade";
import { Skeleton, Body, V3, sub, len } from "./rig";
import { Spec } from "./design";
import { Face } from "./face";

const Y = new THREE.Vector3(0, 1, 0);
const lam = (c: string) => twoTone(new THREE.MeshLambertMaterial({ color: c }));
const cap = (m: THREE.Material) => { const g = new THREE.Mesh(new THREE.CapsuleGeometry(1, 1, 6, 14), m); g.castShadow = true; g.receiveShadow = true; return g; };
const placeCap = (o: THREE.Mesh, a: V3, b: V3, r: number) => {
  const d = sub(b, a), L = Math.max(1e-3, len(d));
  o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  o.quaternion.setFromUnitVectors(Y, new THREE.Vector3(d[0] / L, d[1] / L, d[2] / L));
  o.scale.set(r, Math.max(0.001, (L + 2 * r) / 3), r); // unit capsule is 3 tall (1 + two unit caps)
};

export class Mesh3DChar {
  g = new THREE.Group();
  parts: Record<string, THREE.Mesh> = {};
  faceCv = document.createElement("canvas"); faceTex: THREE.CanvasTexture; face: THREE.Mesh;
  constructor(parent: THREE.Object3D, S: Spec) {
    const top = lam(S.top.color), bot = lam(S.bottom.color), skin = lam(S.skin), shoe = lam(S.shoes.color), hair = lam(S.hair.color);
    for (const k of ["ua0", "la0", "ua1", "la1"]) this.parts[k] = cap(top);
    for (const k of ["th0", "sh0", "th1", "sh1"]) this.parts[k] = cap(bot);
    this.parts.torso = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), top);
    this.parts.head = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), skin);
    this.parts.hair = new THREE.Mesh(new THREE.SphereGeometry(1.04, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), hair);
    for (const k of ["h0", "h1"]) this.parts[k] = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), skin);
    for (const k of ["f0", "f1"]) this.parts[k] = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), shoe);
    for (const m of Object.values(this.parts)) { m.castShadow = true; m.receiveShadow = true; this.g.add(m); }
    this.faceCv.width = 256; this.faceCv.height = 256;
    this.faceTex = new THREE.CanvasTexture(this.faceCv); this.faceTex.colorSpace = THREE.SRGBColorSpace;
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.faceTex, transparent: true, depthWrite: false }));
    this.g.add(this.face); parent.add(this.g);
  }
  update(sk: Skeleton, B: Body, F: Face) {
    const p = this.parts, aw = B.headW * 0.12, lw = B.headW * 0.14;
    for (let i = 0; i < 2; i++) {
      placeCap(p["ua" + i], sk.sh[i], sk.el[i], aw); placeCap(p["la" + i], sk.el[i], sk.wr[i], aw * 0.85);
      placeCap(p["th" + i], sk.hip[i], sk.kn[i], lw); placeCap(p["sh" + i], sk.kn[i], sk.an[i], lw * 0.85);
      const w = sk.wr[i], hd = sk.handDir[i];
      p["h" + i].position.set(w[0] + hd[0] * B.hand * 0.4, w[1] + hd[1] * B.hand * 0.4, w[2] + hd[2] * B.hand * 0.4); p["h" + i].scale.setScalar(B.hand * 0.42);
      const t = sk.toe[i], h = sk.heel[i];
      p["f" + i].position.set((t[0] + h[0]) / 2, (t[1] + h[1]) / 2 + B.ankleH * 0.4, (t[2] + h[2]) / 2);
      p["f" + i].lookAt(t[0], t[1] + B.ankleH * 0.4, t[2]); p["f" + i].scale.set(B.headW * 0.2, B.ankleH * 0.9, B.foot * 0.55);
    }
    const c = sk.chest, pl = sk.pelvis, mid: V3 = [(c[0] + pl[0]) / 2, (c[1] + pl[1]) / 2, (c[2] + pl[2]) / 2];
    p.torso.position.set(mid[0], mid[1], mid[2]);
    p.torso.quaternion.setFromUnitVectors(Y, new THREE.Vector3(...sub(c, pl)).normalize());
    p.torso.rotateY(Math.atan2(sk.chestFwd[0], sk.chestFwd[2]));
    p.torso.scale.set(B.torsoW, len(sub(c, pl)) * 0.62, B.torsoD);
    const hc = sk.headC;
    for (const k of ["head", "hair"]) {
      const m = p[k]; m.position.set(hc[0], hc[1], hc[2]); m.scale.set(B.headW, B.headR, B.headW * 0.92);
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...sk.headLeft).negate(), new THREE.Vector3(...sk.headUp), new THREE.Vector3(...sk.headFwd)));
    }
    // face decal: a plane just in front of the head, facing along the head direction
    const g = this.faceCv.getContext("2d")!;
    g.clearRect(0, 0, 256, 256); g.fillStyle = "#241726";
    const eo = Math.max(0.1, F.open);
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 46, 120, 11, 15 * eo, 0, 0, Math.PI * 2); g.fill(); }
    g.lineWidth = 9; g.strokeStyle = "#241726"; g.lineCap = "round";
    g.beginPath(); g.moveTo(92, 182 - 24 * F.mCurve); g.quadraticCurveTo(128, 182 + 26 * F.mCurve, 164, 182 - 24 * F.mCurve); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 24, 82 - 14 * F.browIn); g.lineTo(128 + s * 66, 82 - 14 * F.browOut); g.stroke(); }
    this.faceTex.needsUpdate = true;
    const f = sk.headFwd;
    this.face.position.set(hc[0] + f[0] * B.headW * 0.93, hc[1] + f[1] * B.headW * 0.93, hc[2] + f[2] * B.headW * 0.93);
    this.face.quaternion.copy(p.head.quaternion); this.face.scale.set(B.headW * 1.5, B.headR * 1.5, 1);
  }
}
