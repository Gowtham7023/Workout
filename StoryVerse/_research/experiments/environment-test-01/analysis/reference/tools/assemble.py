import os, sys, csv, json
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
OUT = r"C:\StoryVerse\_research\experiments\environment-test-01\analysis\reference"
from inkdens import res as INK
frames = list(csv.DictReader(open(os.path.join(OUT, "measurements_frames.csv"))))
keys = ["edge_strong","edge_any","hf","colours","entropy","sat_mean","sat_std","val_mean","L_rms","L_p5","L_p95","sat_top","sat_bot","rms_top","rms_bot","flat_frac","flat_frac_top"]
def med(rs): return {k: round(float(np.median([float(r[k]) for r in rs])), 4) for k in keys} | {"n": len(rs)}
by = {}
for s in ("R1","R2","R3","R4","R5","V3"): by[s] = med([r for r in frames if r["source"] == s])
by["REF_all"] = med([r for r in frames if r["source"] in ("R1","R2","R3","R4","R5")])
INT = {"ringroom","lab","clockroom","galley","darkroom","bossoffice","openoffice","corridor","smallroom","darkcorridor","throne","hall","banquet","pullman","station","bath","room","roomgold","diner","prison","mechanism"}
SKIP = {"diagram","corkboard","soup","section","promo","ringfloor","sky","railclose","canyonrock","ballast"}
io = {}
for g in ("REF","V3"):
    for kind in ("interior","exterior"):
        rs = [r for r in frames if (r["source"]=="V3")==(g=="V3") and r["source"]!="R6" and r["env"] not in SKIP and ((r["env"] in INT)==(kind=="interior"))]
        io[f"{g}_{kind}"] = med(rs) | {"frames": [r["frame"] for r in rs]}
reg = list(csv.DictReader(open(os.path.join(OUT, "measurements_regions.csv"))))
regsum = {}
for cat in ("ground","facade","interior_bg"):
    for g in ("R","V"):
        rs = [r for r in reg if r["category"]==cat and r["frame"][0]==g]
        regsum[f"{cat}_{'REF' if g=='R' else 'V3'}"] = {k: round(float(np.median([float(r[k]) for r in rs])), 4) for k in ("edge_strong","edge_any","hf","colours","entropy","sat_mean","L_rms")} | {"n": len(rs), "frames": [r["frame"] for r in rs], "ink_line_density": round(float(np.median(INK[(cat, g)])), 4)}
depth = list(csv.DictReader(open(os.path.join(OUT, "measurements_depth.csv"))))
con = list(csv.DictReader(open(os.path.join(OUT, "measurements_contrast.csv"))))
consum = {g: {k: round(float(np.median([float(r[k]) for r in con if r["source"][0]==g[0]])), 2) for k in ("dL","dE76","bg_hf","bg_edge_strong","bg_Lrms")} for g in ("REF","V3")}
ceiling = {"V3_f0920_room": 17.2, "V3_f1000_room": 9.9, "V3_f1060_room": 7.1, "V3_f1150_room": 13.1, "V3_f1300_room": 2.0, "V3_f0030_bath": 12.4, "V3_f0650_bath": 25.3, "V3_f1650_diner": 13.6, "V3_f1560_diner": 3.6}
props = {
 "_method": "distinct environment props/set-dressing types visible in the frame, counted by eye (not instances; characters and hero prop excluded). Approximate; +-2.",
 "R3_008.0s_smallroom": 8, "R2_044.0s_galley": 8, "R1_021.5s_lab": 10, "R3_050.0s_darkcorridor": 6, "R4_027.5s_citygate": 14, "R4_032.5s_farm": 12, "R4_044.0s_castlenight": 8,
 "V3_f0920_room": 3, "V3_f1150_room": 2, "V3_f1650_diner": 4, "V3_f0030_bath": 5, "V3_f0540_dorm": 0, "V3_f0290_dorm": 1, "V3_f1450_gate": 3}
pal = json.load(open(os.path.join(OUT, "_palettes.json")))
doc = {
 "about": "Phase 11A environment measurements. All metrics on frames resized to 540x960 (V3 1440x2560 and REF 1080x1920 alike), caption band y 0.655-0.745 masked in BOTH sets. See PHASE_11_ENVIRONMENT_REFERENCE_ANALYSIS.md section 'Measurements' for definitions and limits.",
 "definitions": {
  "edge_strong": "share of pixels with Sobel gradient magnitude of Rec.709 luma > 0.15 (luma 0-1)",
  "edge_any": "same with threshold 0.05 (includes soft texture)",
  "hf": "mean |luma - GaussianBlur(sigma 2px)| x100: high-frequency (texture/detail) energy",
  "colours": "number of 16-level-per-channel RGB bins holding >=0.05% of pixels",
  "entropy": "Shannon entropy (bits) of that 4096-bin colour histogram",
  "sat_mean": "mean HSV saturation", "L_rms": "std of luma (global contrast)", "L_p5/L_p95": "5th/95th percentile luma (black/white point)",
  "sat_top/bot, rms_top/bot": "saturation / luma std in the top and bottom third of the analysed area",
  "flat_frac": "share of 16x16 px blocks with luma std < 0.012 and range < 0.06 (empty / featureless area; DOF blur also counts)",
  "flat_frac_top": "same, top third of the frame only",
  "dE76 / dL": "CIELAB difference between the mean colour of a face box and an adjacent background box (boxes in measure_boxes_contrast.jpg)",
  "ink_line_density": "share of pixels that are thin dark strokes (morphological black-hat > 40 on 0-255 luma and luma < 90, 7px ellipse)",
  "sat_ratio_far_near": "mean saturation of the far band / near band (lower = stronger aerial perspective)"},
 "whole_frame_medians_by_source": by,
 "interior_vs_exterior_medians": io,
 "region_medians": regsum,
 "depth_bands": depth,
 "face_vs_background": {"medians": consum, "rows": con},
 "v3_flat_grey_ceiling_share_percent": ceiling,
 "manual_prop_counts": props,
 "palettes_kmeans6": pal,
}
json.dump(doc, open(os.path.join(OUT, "measurements.json"), "w"), indent=1)
for f in ("_tmp_summary.json", "_palettes.json"):
    p = os.path.join(OUT, f)
    if os.path.exists(p): os.remove(p)
print(json.dumps(regsum, indent=0)[:1500]); print(consum)
