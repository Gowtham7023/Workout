"""Run the same hair measurement on our rejected R1 heads (read-only source sheets)."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from measure_hair import measure, overlay
SRC = r"C:\StoryVerse\_research\experiments\character-test-01\sheets\R1_preview"
R1 = [
    ("R1_jen_front", "R1_jen_turn.png", (192, 258), "front"),
    ("R1_jen_34", "R1_jen_turn.png", (516, 258), "3/4"),
    ("R1_jen_side", "R1_jen_turn.png", (882, 240), "side"),
    ("R1_jen_back", "R1_jen_turn.png", (1090, 294), "rear"),
    ("R1_jen_close", "R1_jen_turn.png", (168, 1212), "front"),
    ("R1_roomie_front", "R1_roomie_turn.png", (186, 240), "front"),
    ("R1_roomie_34", "R1_roomie_turn.png", (504, 228), "3/4"),
    ("R1_roomie_side", "R1_roomie_turn.png", (870, 228), "side"),
    ("R1_roomie_back", "R1_roomie_turn.png", (1090, 268), "rear"),
    ("R1_bro_front", "R1_bro_turn.png", (192, 240), "front"),
    ("R1_bro_side", "R1_bro_turn.png", (870, 258), "side"),
    ("R1_bro_back", "R1_bro_turn.png", (1090, 282), "rear"),
]
res = {}
for iid, f, seed, view in R1:
    try:
        img, face, comp, hairreg, out = measure(os.path.join(SRC, f), seed, tol=5)
    except Exception as e:
        print(iid, "FAILED", e); continue
    out.update(id=iid, frame=f, view=view, seed=seed)
    res[iid] = out
    overlay(img, face, comp, out, os.path.join(ROOT, "metrics", "overlays", iid + ".jpg"))
    hl = out["hairline"]
    print(iid, "RW=%.0f t/RW=%.3f" % (out["RW"], out["outline_t_RW"]), "hl:", [hl.get(u) for u in (-0.9, -0.6, -0.3, 0.0, 0.3, 0.6, 0.9)],
          "ov:", [out["overhang"].get(p) for p in (-135, -90, -60, -30, 0, 30, 60, 90, 135)], out["hair_rgb"], len(out["strands"]))
json.dump(res, open(os.path.join(ROOT, "metrics", "r1_hair_metrics.json"), "w"), indent=1)
