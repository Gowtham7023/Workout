// In-engine bridge for the Phase 9 characters: one camera-facing card per character, redrawn every frame from the
// solved skeleton (no pose cache needed: the rig makes every frame unique), lit by the P3 world light through a
// simplified card material (tint + shadow floor; form shading is painted by draw.ts from the real sun direction),
// and grounded by PER-FOOT contact shadows placed at the world-space feet (they follow both feet when walking).
import * as THREE from "three";
import { LFB, CHAR } from "../shade";
import { NOINK } from "../ink";
import { blobMaterial } from "../cardshade";
import { Body, Pose, Skeleton, solve, V3 } from "./rig";
import { Design, Spec, bodyOf } from "./design";
import { drawCharacter, Proj, DrawOpts } from "./draw";
import { Face } from "./face";
import { Mesh3DChar } from "./mesh3d";
import { drawKit, kitBody } from "../kit/render";

export const SU = 0.00216;                  // metres per design unit (same scale as V2 cards)
export const CW = 1000, CH = 1200, CX = 500, SY = 1150; // card design size, root at (CX, SY)
const GEO = (() => { const g = new THREE.PlaneGeometry(CW * SU, CH * SU); g.translate((CW / 2 - CX) * SU, (SY - CH / 2) * SU, 0); return g; })();

/** card material: scene tint + shadow floor (V2 cardShade minus its UV-zone gradient and rim, which assumed the V2 layout) */
const cardMat = () => {
  const m = new THREE.MeshLambertMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, transparent: false });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, CHAR);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uCharTint; uniform float uCharShade;")
      .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
      .replace("vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;",
        `vec3 tintK = mix( vec3( 1.0 ), uCharTint, 0.55 );
         tintK /= pow( max( dot( tintK, vec3( 0.2126, 0.7152, 0.0722 ) ), 0.2 ), 0.7 );
         vec3 outgoingLight = diffuseColor.rgb * tintK * mix( uCharShade, 1.0, sunVis ) * 1.03;`);
  };
  m.customProgramCacheKey = () => "sv9card";
  return m;
};

export type PropDraw = NonNullable<DrawOpts["props"]>[number];
export type CharPlace = {
  id: string; design: Design; spec: Spec; pose: Pose; face: Face; blink: number; talk?: number; look?: [number, number];
  props?: PropDraw[]; contact?: boolean; views?: "free" | "two"; arch?: "card" | "D";
  kit?: import("../kit/types").CharacterDef;   // Phase 9H: draw with the modular kit renderer
};

/** tier the canvas resolution by camera distance (sized for the 1440x2560 final) */
const tier = (d: number): number => (d < 3.2 ? 1.7 : d < 6.5 ? 1.0 : d < 16 ? 0.48 : 0.24);

const contactTex = new Map<number, THREE.CanvasTexture>();
const contactOf = (level: number, col: [number, number, number]) => {
  const key = level * 1000 + Math.round(col[0] * 100);
  let t = contactTex.get(key);
  if (!t) {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d")!, k = level / 8; // 1 = full strength
    g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 64);
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    const cc = col.map((v) => 1 - (1 - v) * k).map((v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
    for (const [r, f] of [[0, 0], [0.35, 0.05], [0.55, 0.3], [0.75, 0.7], [1, 1]] as const)
      gr.addColorStop(r, `rgb(${cc.map((v) => Math.round(v + (255 - v) * f)).join(",")})`);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
    contactTex.set(key, t);
  }
  return t;
};

class CharActor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial;
  cv = document.createElement("canvas"); tex: THREE.CanvasTexture;
  blobs: THREE.Mesh[] = [];
  constructor(parent: THREE.Object3D) {
    this.cv.width = 16; this.cv.height = 16;
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.mat = cardMat(); this.mat.map = this.tex;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(GEO, this.mat); this.mesh.customDepthMaterial = this.dmat;
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    this.mesh.rotation.order = "YXZ"; parent.add(this.mesh);
    for (let i = 0; i < 6; i++) { // 0-1 feet, 2 pelvis pool, 3-4 hands on the floor, 5 chest (low poses)
      const b = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blobMaterial(contactOf(8, [0.3, 0.28, 0.36])));
      b.rotation.set(-Math.PI / 2, 0, 0); b.layers.set(NOINK); b.renderOrder = 0.5; b.visible = false; parent.add(b); this.blobs.push(b);
    }
  }
  hide() { this.mesh.visible = false; for (const b of this.blobs) b.visible = false; }
  draw(c: CharPlace, cam: THREE.Camera, sun: THREE.Vector3, contactCol: [number, number, number]): { B: Body; sk: Skeleton } {
    const KB = c.kit ? kitBody(c.kit) : null;
    const B = KB ? KB.B : bodyOf(c.design, c.spec), sk = solve(B, c.pose), root = c.pose.root;
    const yaw = Math.atan2(cam.position.x - root[0], cam.position.z - root[2]);
    this.mesh.visible = true; this.mesh.position.set(root[0], root[1], root[2]); this.mesh.rotation.set(0, yaw, 0);
    const right: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], normal: V3 = [Math.sin(yaw), 0, Math.cos(yaw)];
    const J: Proj = { root, right, normal, su: SU, cx: CX, sy: SY };
    const dist = cam.position.distanceTo(new THREE.Vector3(root[0], root[1] + 1, root[2]));
    const k = tier(dist), w = Math.round(CW * k), h = Math.round(CH * k);
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; this.tex.dispose(); }
    const g = this.cv.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(k, 0, 0, k, 0, 0);
    const light = Math.atan2(-sun.y, sun.x * right[0] + sun.z * right[2]);
    if (KB && c.kit) drawKit(g, J, sk, KB, c.kit, { light, face: c.face, blink: c.blink, talk: c.talk ?? 0, look: c.look, props: c.props as never });
    else drawCharacter(g, J, sk, B, c.design, c.spec, { light, face: c.face, blink: c.blink, talk: c.talk ?? 0, look: c.look, props: c.props, views: c.views });
    this.tex.needsUpdate = true;
    // contact shadows: one per foot (fading and widening as the foot lifts) + a soft pool under the pelvis
    const show = c.contact !== false;
    for (let i = 0; i < 2; i++) {
      const b = this.blobs[i], a = sk.an[i], toe = sk.toe[i], heel = sk.heel[i];
      const lift = Math.max(0, a[1] - root[1] - B.ankleH), f = Math.max(0, 1 - lift / (0.45 * (B.thigh + B.shin)));
      b.visible = show && f > 0.05;
      if (!b.visible) continue;
      const lvl = Math.max(1, Math.round(8 * f * f));
      (b.material as THREE.MeshBasicMaterial).map = contactOf(lvl, contactCol);
      const cx = (toe[0] + heel[0]) / 2, cz = (toe[2] + heel[2]) / 2, L = Math.hypot(toe[0] - heel[0], toe[2] - heel[2]);
      b.position.set(cx, root[1] + 0.02, cz); // same lift as the V2 blobs (grass sits slightly above the ground plane) b.rotation.set(-Math.PI / 2, 0, Math.atan2(toe[2] - heel[2], toe[0] - heel[0]) * -1);
      const grow = 1 + 0.6 * (1 - f);
      b.scale.set((L * 1.7 + 0.08) * grow, (2 * B.headW * 0.34 + 0.04) * grow, 1);
    }
    const p = this.blobs[2];
    p.visible = show; (p.material as THREE.MeshBasicMaterial).map = contactOf(4, contactCol);
    p.position.set(sk.pelvis[0], root[1] + 0.018, sk.pelvis[2]); p.rotation.set(-Math.PI / 2, 0, -c.pose.yaw);
    p.scale.set(B.torsoW * 2.6, B.torsoD * 2.6, 1);
    // hands resting on the floor (push-ups, crawling, leaning) get their own contact; a low chest gets a soft pool
    for (let i = 0; i < 2; i++) {
      const b = this.blobs[3 + i], w = sk.wr[i], hgt = w[1] - root[1];
      b.visible = show && hgt < 0.12;
      if (!b.visible) continue;
      const f = 1 - hgt / 0.12;
      (b.material as THREE.MeshBasicMaterial).map = contactOf(Math.max(1, Math.round(7 * f)), contactCol);
      const hd = sk.handDir[i];
      b.position.set(w[0] + hd[0] * B.hand * 0.4, root[1] + 0.018, w[2] + hd[2] * B.hand * 0.4); b.rotation.set(-Math.PI / 2, 0, -c.pose.yaw);
      b.scale.set(B.hand * 2.4, B.hand * 2.0, 1);
    }
    { const b = this.blobs[5], ch = sk.chest, hgt = ch[1] - root[1];
      b.visible = show && hgt < 0.55;
      if (b.visible) {
        (b.material as THREE.MeshBasicMaterial).map = contactOf(Math.max(1, Math.round(6 * (1 - hgt / 0.55))), contactCol);
        b.position.set((ch[0] + sk.pelvis[0]) / 2, root[1] + 0.017, (ch[2] + sk.pelvis[2]) / 2); b.rotation.set(-Math.PI / 2, 0, -c.pose.yaw);
        b.scale.set(B.torsoW * 2.4, B.torso * 1.6, 1);
      } }
    return { B, sk };
  }
}

/** manages the per-character actors of one world root */
export class CharSystem {
  private actors = new Map<string, CharActor>();
  private meshes = new Map<string, Mesh3DChar>();
  last = new Map<string, { B: Body; sk: Skeleton }>();
  constructor(private parent: THREE.Object3D) {}
  update(list: CharPlace[], cam: THREE.Camera, sun: THREE.Vector3, golden: boolean) {
    const seen = new Set<string>();
    const col: [number, number, number] = golden ? [0.28, 0.24, 0.34] : [0.3, 0.29, 0.36];
    this.last.clear();
    for (const c of list) {
      if (c.arch === "D") { // architecture D prototype: 3D meshes driven by the same rig
        let m = this.meshes.get(c.id); if (!m) { m = new Mesh3DChar(this.parent, c.spec); this.meshes.set(c.id, m); }
        const B = bodyOf(c.design, c.spec), sk = solve(B, c.pose); m.g.visible = true; m.update(sk, B, c.face); this.last.set(c.id, { B, sk }); seen.add("D|" + c.id); continue;
      }
      let a = this.actors.get(c.id);
      if (!a) { a = new CharActor(this.parent); this.actors.set(c.id, a); }
      a.mesh.castShadow = golden; this.last.set(c.id, a.draw(c, cam, sun, col)); seen.add(c.id);
    }
    for (const [id, a] of this.actors) if (!seen.has(id)) a.hide();
    for (const [id, m] of this.meshes) if (!seen.has("D|" + id)) m.g.visible = false;
  }
}
