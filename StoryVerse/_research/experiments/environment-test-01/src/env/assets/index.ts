// Imports every registry module (side effects: register()). The ONLY place that knows all category modules.
import "../materials/library";
import "../terrain";
import "../water";
import "../atmos";
import "../vegetation";
import "../architecture";
import "../interiors";
import "../props";
import "../locations";
export { all, counts, byCategory, query, get } from "../core/registry";
