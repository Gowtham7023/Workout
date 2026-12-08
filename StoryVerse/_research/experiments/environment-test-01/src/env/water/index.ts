// water registry module (water development agent): stylised P3 water shader + water body configurations + preview.
import "./bodies";
import "./preview";
export { waterMaterial } from "./shader";
export type { WaterLook, WaterPalette } from "./shader";
export { carve, blobOutline, polySD, sampleLine, riverSD, gridSurface, ribbonSurface, bakeGround } from "./shapes";
export { WATER_SHORE, PAL as WATER_PALETTES } from "./bodies";
