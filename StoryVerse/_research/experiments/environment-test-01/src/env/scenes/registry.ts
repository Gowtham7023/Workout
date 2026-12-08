// Named preview / test scenes. Kept in its own module (evaluated before any area module) so area preview files can
// `import { SCENES } from "../scenes"` and register at import time without a circular-initialisation error.
import type { SceneSpec } from "../scene/types";
export const SCENES: Record<string, (args: Record<string, unknown>) => SceneSpec> = {};
