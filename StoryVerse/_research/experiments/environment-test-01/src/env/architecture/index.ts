// architecture registry module: owned by the architecture development agent. Importing this file registers every
// building prototype (buildings.ts), the bridges (bridges.ts) and the architecture preview scenes (preview.ts).
import "./buildings";
import "./bridges";
import "./preview";
import "./boards";
import "./styles";
export { buildBuilding, type BuildingSpec, type MassSpec, type FacadeSpec } from "./composer";
export { BUILDINGS } from "./buildings";
