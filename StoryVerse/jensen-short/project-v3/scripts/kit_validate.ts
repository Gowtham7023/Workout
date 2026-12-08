// Kit asset registry validator + exporter.
// build: node_modules/.bin/esbuild scripts/kit_validate.ts --bundle --platform=node --format=esm --outfile=out/kit_validate.mjs && node out/kit_validate.mjs
// Writes: assets/registry.json (every asset: id, category, name, tags, views, layers, file), assets/svg/<id>_<view>.svg
// (vector previews of each authored view), measurements/kit_validation.md (counts vs targets, duplicates, missing views,
// unknown references in character definitions, morph-topology warnings).
import fs from "node:fs";
import { ALL_PARTS } from "../src/videos/school/kit/registry";
import { HEADS } from "../src/videos/school/kit/assets/heads";
import { BODIES } from "../src/videos/school/kit/assets/bodies";
import { SKINS, HAIR_COLOURS } from "../src/videos/school/kit/paint";
import { BASES, ALL_PROTOS as PROTOS } from "../src/videos/school/kit/characters";
import { EXPR } from "../src/videos/school/char/face";
import { checkDef } from "../src/videos/school/kit/agent";
import { canon, toSvgD, viewShape, ViewKey, Multi } from "../src/videos/school/kit/shape";

const VIEWS: ViewKey[] = ["front", "q", "side", "back"];
const TARGET: Record<string, number> = { body: 15, head: 15, skin: 12, hair: 100, hairColour: 20, face: 50, facialhair: 40, hat: 75, outfit: 500, accessory: 100, footwear: 30, character: 150, views: 4 };
fs.mkdirSync("assets/svg", { recursive: true });
const sig = (m: Multi) => VIEWS.map((v) => { const s = viewShape(m, v); return s ? canon(s, 24).map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(";") : "-"; }).join("|");
const reg: object[] = [], sigs = new Map<string, string>(), dups: string[] = [], missing: string[] = [];
for (const p of ALL_PARTS) {
  const views = new Set<ViewKey>();
  let svgPaths: Record<string, string[]> = {};
  for (const L of p.layers) for (const m of L.shapes) for (const v of VIEWS) { const s = viewShape(m, v); if (s) { views.add(v); (svgPaths[v] ??= []).push(`<path d="${toSvgD(canon(s), s.closed !== false)}" fill="${s.closed !== false ? "#bbb" : "none"}" stroke="#2a1c22" stroke-width="3"/>`); } }
  for (const L of p.outfit?.extend ?? []) for (const m of L.shapes) for (const v of VIEWS) if (viewShape(m, v)) views.add(v);
  const surfaceOnly = p.category === "outfit" || p.category === "footwear" || p.attach === "torso";
  for (const [v, paths] of Object.entries(svgPaths)) fs.writeFileSync(`assets/svg/${p.id}_${v}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-160 -200 320 360">${paths.join("")}</svg>`);
  const s = p.layers.map((L) => L.shapes.map(sig).join("/")).join("#") + (p.outfit ? JSON.stringify(p.outfit.torso) : "") + (p.category === "footwear" ? `shape:${p.defaults?.shape}` : "");
  if (s && sigs.has(s)) dups.push(`${p.id} duplicates ${sigs.get(s)}`); else sigs.set(s, p.id);
  const vs = surfaceOnly ? VIEWS : [...views];
  if (!surfaceOnly && vs.length < 3 && p.category !== "glasses") missing.push(`${p.id}: views ${vs.join(",") || "none"}`);
  reg.push({ id: p.id, category: p.category, name: p.name, tags: p.tags, period: p.period ?? null, attach: p.attach ?? (["outfit", "footwear"].includes(p.category) ? "torso" : "head"),
    views: vs, layers: p.layers.length + (p.outfit?.extend?.length ?? 0), svg: Object.keys(svgPaths).map((v) => `assets/svg/${p.id}_${v}.svg`), status: "prototype" });
}
const count = (c: string) => ALL_PARTS.filter((p) => p.category === c).length;
const chars = [...BASES, ...PROTOS], refErr: string[] = [];
const ids = new Set(ALL_PARTS.map((p) => p.id));
for (const c of chars) refErr.push(...checkDef(c)); // shared with the Character Agent (kit/agent.ts)
const charSig = new Map<string, string>(), charDups: string[] = [];
for (const c of chars) { const k = JSON.stringify([c.body, c.head, c.hair?.id, c.hat?.id, c.facialHair?.id, c.glasses?.id, c.outfit.id, (c.accessories ?? []).map((a) => a.id).sort()]); if (charSig.has(k)) charDups.push(`${c.id} looks like ${charSig.get(k)}`); else charSig.set(k, c.id); }
const ids2 = chars.map((c) => c.id), dupIds = ids2.filter((x, i) => ids2.indexOf(x) !== i);
const counts: [string, number, number][] = [
  ["Body types", Object.keys(BODIES).length, TARGET.body], ["Head shapes", Object.keys(HEADS).length, TARGET.head], ["Skin tone presets", SKINS.length, TARGET.skin],
  ["Hairstyles", count("hair"), TARGET.hair], ["Hair colour presets", Object.keys(HAIR_COLOURS).length, TARGET.hairColour], ["Face / expression designs", Object.keys(EXPR).length, TARGET.face],
  ["Beards and moustaches", count("facialhair"), TARGET.facialhair], ["Hats and headwear", count("hat"), TARGET.hat], ["Outfits", count("outfit") - 1, TARGET.outfit],
  ["Accessories (incl. glasses)", count("accessory") + count("glasses"), TARGET.accessory], ["Footwear", count("footwear"), TARGET.footwear], ["Premade characters", PROTOS.length, TARGET.character], ["Viewing angles", 4, TARGET.views],
];
fs.writeFileSync("assets/registry.json", JSON.stringify({ generated: new Date().toISOString(), heads: Object.keys(HEADS), bodies: Object.keys(BODIES), skins: SKINS.map((s) => s.id), hairColours: Object.keys(HAIR_COLOURS), expressions: Object.keys(EXPR), parts: reg, characters: chars.map((c) => c.id) }, null, 1));
for (const c of chars) fs.writeFileSync(`characters/${c.id}.json`, JSON.stringify(c, null, 1));
const md = ["# Kit validation (scripts/kit_validate.ts)", "", "| Component | Implemented now | Mandatory minimum | Status |", "|---|---|---|---|",
  ...counts.map(([n, a, t]) => `| ${n} | ${a} | ${t} | ${a >= t ? "MET" : `${Math.round((a / t) * 100)} % (expanding in batches)`} |`), "",
  `Duplicates detected: ${dups.length ? dups.join("; ") : "none"}`, `Parts with fewer than 3 authored views: ${missing.length ? missing.join("; ") : "none"}`,
  `Character definitions with unknown references: ${refErr.length ? refErr.join("; ") : "none"}`,
  `Characters with identical part sets: ${charDups.length ? charDups.join("; ") : "none"}`, `Duplicate character ids: ${dupIds.length ? dupIds.join(", ") : "none"}`, "", `Registry: assets/registry.json (${reg.length} parts), vector previews: assets/svg/, character files: characters/*.json`];
fs.writeFileSync("measurements/kit_validation.md", md.join("\n") + "\n");
console.log(md.join("\n"));
