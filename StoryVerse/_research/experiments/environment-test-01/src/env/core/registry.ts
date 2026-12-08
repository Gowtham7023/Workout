// The indexed environment registry. Category modules call `register(...)` at import time; `loadAll()` (assets/index.ts)
// imports every module. Lookups are by id; queries filter by category / tags / period / setting / region.
import type { Entry, Category, MeshEntry, MaterialEntry, PresetEntry, LocationEntry, Period, Setting } from "./types";

const REG = new Map<string, Entry>();
const DUPES: string[] = [];

export const register = <T extends Entry>(...entries: T[]): T[] => {
  for (const e of entries) {
    if (REG.has(e.id)) DUPES.push(e.id);
    REG.set(e.id, e);
  }
  return entries;
};
export const duplicates = () => DUPES.slice();
export const get = (id: string) => REG.get(id);
export const mesh = (id: string) => { const e = REG.get(id); if (!e || e.kind !== "mesh") throw new Error(`env registry: no mesh asset "${id}"`); return e as MeshEntry; };
export const material = (id: string) => { const e = REG.get(id); if (!e || e.kind !== "material") throw new Error(`env registry: no material "${id}"`); return e as MaterialEntry; };
export const preset = <T,>(id: string) => { const e = REG.get(id); if (!e || e.kind !== "preset") throw new Error(`env registry: no preset "${id}"`); return e as PresetEntry<T>; };
export const location = (id: string) => { const e = REG.get(id); if (!e || e.kind !== "location") throw new Error(`env registry: no location "${id}"`); return e as LocationEntry; };
export const all = () => [...REG.values()];
export const byCategory = (c: Category) => all().filter((e) => e.category === c);

export type Query = { category?: Category; tags?: string[]; anyTags?: string[]; period?: Period; setting?: Setting; region?: string; prototype?: boolean };
/** filter the registry; tags = all required, anyTags = at least one */
export const query = (q: Query) => all().filter((e) =>
  (!q.category || e.category === q.category) &&
  (!q.tags || q.tags.every((t) => e.tags.includes(t))) &&
  (!q.anyTags || q.anyTags.some((t) => e.tags.includes(t))) &&
  (!q.period || !e.periods || e.periods.includes(q.period) || e.periods.includes("timeless")) &&
  (!q.setting || !e.settings || e.settings.includes(q.setting) || e.settings.includes("any")) &&
  (!q.region || !e.regions || e.regions.includes(q.region) || e.regions.includes("global")) &&
  (q.prototype === undefined || !!e.prototype === q.prototype));

export const counts = () => {
  const c: Record<string, number> = {};
  for (const e of REG.values()) c[e.category] = (c[e.category] ?? 0) + 1;
  return c;
};
