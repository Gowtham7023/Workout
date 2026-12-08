import { HAIRS } from "../src/videos/school/kit/assets/hair";
console.log(HAIRS.filter((h) => h.mirrorLayers).map((h) => h.id).join(" "));
