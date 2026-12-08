// StoryVerse Kit — painting helpers: ink outlines, soft dimensional shading, colour maths, skin tone system. Original code.
import { P } from "./shape";

export type RGB = [number, number, number];
export const hex = (c: string): RGB => { const n = parseInt(c.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const toHex = (c: RGB) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const mixC = (a: string, b: string, t: number) => { const A = hex(a), B = hex(b); return toHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]); };
export const mulC = (a: string, k: number | RGB) => { const A = hex(a), K = typeof k === "number" ? [k, k, k] : k; return toHex([A[0] * K[0], A[1] * K[1], A[2] * K[2]]); };
export const lum = (c: string) => { const a = hex(c); return (0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]) / 255; };
export const rgba = (c: string, a: number) => { const A = hex(c); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; };

/** the kit ink: a deep warm plum-brown (outline colour of every part) */
export const INK = "#2a1c22";

/** shade colour for a base colour: darker, slightly cooler (lit side stays the base; P3 world light tints the card) */
export const shadeOf = (c: string, k = 0.8, cool = 0.06): string => {
  const A = hex(c), d = k;
  return toHex([A[0] * d * (1 - cool), A[1] * d * (1 - cool * 0.4), Math.min(255, A[2] * d * (1 + cool * 0.6) + 6)]);
};

// ---------------- skin tone system ----------------
/** skin = base colour + undertone; shading is derived (never a fixed grey), so any custom colour works */
export type Skin = { id: string; name: string; base: string; undertone: "neutral" | "warm" | "cool" | "olive"; shadeK?: number };
export const SKINS: Skin[] = [
  { id: "toon_white", name: "Cartoon white", base: "#fbfbfd", undertone: "cool", shadeK: 0.86 },
  { id: "ivory", name: "Off-white / ivory", base: "#f8f1e4", undertone: "neutral", shadeK: 0.86 },
  { id: "very_fair", name: "Very fair", base: "#fbe6d8", undertone: "cool" },
  { id: "fair", name: "Fair", base: "#f6dcc4", undertone: "neutral" },
  { id: "light_peach", name: "Light peach", base: "#f7d3b2", undertone: "warm" },
  { id: "beige", name: "Beige", base: "#e9c9a3", undertone: "neutral" },
  { id: "olive", name: "Olive", base: "#d6b48a", undertone: "olive" },
  { id: "tan", name: "Tan", base: "#cf9f74", undertone: "warm" },
  { id: "light_brown", name: "Light brown", base: "#b98159", undertone: "warm" },
  { id: "medium_brown", name: "Medium brown", base: "#9a6342", undertone: "neutral" },
  { id: "dark_brown", name: "Dark brown", base: "#6f4430", undertone: "warm" },
  { id: "deep_brown", name: "Deep brown", base: "#4c2e22", undertone: "cool" },
];
export const skinById = (id: string) => SKINS.find((s) => s.id === id);
/** resolve a skin (preset id or custom "#rrggbb[:undertone]") into lit / shade / blush colours */
export const resolveSkin = (spec: string) => {
  let s = skinById(spec);
  if (!s) { const [c, u] = spec.split(":"); s = { id: "custom", name: "Custom", base: c, undertone: (u as Skin["undertone"]) ?? "neutral" }; }
  const L = lum(s.base), k = s.shadeK ?? (L > 0.75 ? 0.84 : L > 0.45 ? 0.8 : 0.74);
  const tint: Record<Skin["undertone"], string> = { neutral: "#8a7a90", warm: "#a0604c", cool: "#6c6c9a", olive: "#7a7a52" };
  const shade = mixC(mulC(s.base, k), tint[s.undertone], 0.12);
  const blush = mixC(s.base, L > 0.5 ? "#ff6f7f" : "#c2405a", L > 0.5 ? 0.35 : 0.28);
  // features (eyes, brows) stay ink on light skin; very dark skin gets a slightly lifted feature colour + light sclera rim
  // darker skins (from medium brown down) also get a soft feature halo: a lifted tint of the skin itself drawn just around
  // eyes, brows and mouth, so features separate from the skin in wide shots while the skin colour and shading stay unchanged
  const glow = Math.max(0, Math.min(1, (0.46 - L) / 0.26));
  return { base: s.base, shade, blush, dark: L < 0.25, featureInk: L < 0.25 ? "#120a0c" : INK, line: L < 0.3 ? mixC(INK, "#000000", 0.4) : INK,
    featureGlow: glow > 0 ? { colour: mixC(s.base, "#fff0e4", 0.34 + 0.1 * glow), alpha: 0.6 + 0.3 * glow, k: glow } : null };
};

// ---------------- hair colours ----------------
export const HAIR_COLOURS: Record<string, string> = {
  jet_black: "#1d1619", soft_black: "#2b2427", dark_brown: "#3e2a22", brown: "#5d3d2a", chestnut: "#7a4a2c", auburn: "#8c3f26",
  copper: "#b5582c", ginger: "#c9743a", strawberry: "#d49a6a", honey: "#c99a55", golden_blond: "#ddb565", ash_blond: "#cdbb93",
  platinum: "#ece5d2", light_grey: "#c6c3c2", grey: "#8f8c8f", salt_pepper: "#6e6a6c", white: "#f2efea", blue_black: "#1c2030",
  dyed_pink: "#e07aa5", dyed_blue: "#4f7fd0", dyed_green: "#4fa071", dyed_purple: "#8a5ac0",
};
export const resolveColour = (c: string) => (c.startsWith("#") ? c : HAIR_COLOURS[c] ?? c);

// ---------------- canvas painting ----------------
export type Tx = (p: P) => P;
/** fill a path with soft dimensional shading: the base colour lit from `light` (canvas angle the light comes FROM),
 *  a soft shade band on the far side (blurred inner shadow), optional ink outline */
export const paintShaded = (g: CanvasRenderingContext2D, path: Path2D, base: string, shade: string, light: number, size: number, opt: { ow?: number; ink?: string; spread?: number; soft?: number; rim?: number; weight?: number } = {}) => {
  const lx = Math.cos(light), ly = Math.sin(light), spread = opt.spread ?? 0.22, soft = opt.soft ?? 0.18;
  // light-weighted outline (reference): an ink copy offset away from the light sits behind the fill -> thin line on the
  // lit side, a heavier line on the shadow side
  if (opt.ow && (opt.weight ?? 1) > 0 && base !== "none") { const w = (opt.weight ?? 1) * opt.ow * 0.9; g.save(); g.translate(-lx * w, -ly * w); g.lineJoin = "round"; g.lineWidth = opt.ow * 1.2; g.strokeStyle = opt.ink ?? INK; g.stroke(path); g.fillStyle = opt.ink ?? INK; g.fill(path); g.restore(); }
  g.save();
  g.fillStyle = shade; g.fill(path);
  g.clip(path);
  // the lit area = the same shape shifted toward the light, blurred: a smooth dimensional falloff on the far side
  g.filter = `blur(${Math.max(0.5, size * soft).toFixed(1)}px)`;
  g.translate(lx * size * spread, ly * size * spread);
  g.fillStyle = base; g.fill(path);
  g.restore();
  if (opt.rim) { // faint reflected light along the shadow edge (keeps dark sides from looking dirty)
    g.save(); g.clip(path); g.filter = `blur(${(size * 0.05).toFixed(1)}px)`; g.lineWidth = size * 0.06; g.strokeStyle = rgba("#ffffff", opt.rim);
    g.translate(-lx * size * 0.03, -ly * size * 0.03); g.stroke(path); g.restore();
  }
  if (opt.ow) { g.save(); g.lineJoin = "round"; g.lineCap = "round"; g.lineWidth = opt.ow * ((opt.weight ?? 1) > 0 ? 0.62 : 1); g.strokeStyle = opt.ink ?? INK; g.stroke(path); g.restore(); }
};
export const strokePath = (g: CanvasRenderingContext2D, path: Path2D, w: number, col = INK) => { g.save(); g.lineJoin = "round"; g.lineCap = "round"; g.lineWidth = w; g.strokeStyle = col; g.stroke(path); g.restore(); };
export const fillPath = (g: CanvasRenderingContext2D, path: Path2D, col: string) => { g.save(); g.fillStyle = col; g.fill(path); g.restore(); };
/** tapered open stroke (thin ends) along a polyline: hair strands, creases, brows */
export const taper = (g: CanvasRenderingContext2D, pts: P[], w: number, col: string, ends: [number, number] = [0.15, 0.15]) => {
  const n = pts.length; if (n < 2) return;
  const L: P[] = [], R: P[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const t = i / (n - 1), e = Math.min(1, t / Math.max(0.01, ends[0] * 2), (1 - t) / Math.max(0.01, ends[1] * 2));
    const hw = (w / 2) * (0.25 + 0.75 * Math.sin(Math.min(1, e) * Math.PI / 2));
    L.push([pts[i][0] - (dy / l) * hw, pts[i][1] + (dx / l) * hw]); R.push([pts[i][0] + (dy / l) * hw, pts[i][1] - (dx / l) * hw]);
  }
  const p = new Path2D(); [...L, ...R.reverse()].forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath();
  g.save(); g.fillStyle = col; g.fill(p); g.restore();
};
