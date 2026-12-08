"""Extract selected frames (read-only on sources) into ./frames at 720 px tall.
Run: python extract_frames.py   (sequential ffmpeg calls, low memory)
"""
import os, subprocess, json

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "frames")
os.makedirs(OUT, exist_ok=True)
VID = r"C:\StoryVerse\_research\references\videos"
V1 = r"C:\StoryVerse\jensen-short\project\out\the-wrong-school.mp4"

# (source, time_s, label, tags)  tags: env (indoor/outdoor_day/golden/night/dark_interior/underwater), framing (wide/medium/closeup)
SEL = [
    # REF-01: dark interior, single practical bulb
    ("REF-01", 2.0, "s1_bulb_mcu", "dark_interior,closeup"),
    ("REF-01", 8.0, "s2_bulb_medium", "dark_interior,medium"),
    ("REF-01", 22.0, "s5_bar_wide", "dark_interior,wide"),
    ("REF-01", 26.0, "s6_underwater", "underwater,medium"),
    ("REF-01", 34.0, "s8_redroom", "dark_interior,medium"),
    ("REF-01", 38.0, "s9_close", "dark_interior,closeup"),
    ("REF-01", 14.0, "s4_move_a", "dark_interior,medium,move"),
    ("REF-01", 14.5, "s4_move_b", "dark_interior,medium,move"),
    # REF-02: ship day -> storm night -> galley interior
    ("REF-02", 1.0, "s1_day_deck", "outdoor_day,closeup"),
    ("REF-02", 10.0, "s3_day_faces", "outdoor_day,medium"),
    ("REF-02", 22.0, "s5_dusk_deck", "night,medium"),
    ("REF-02", 33.0, "s9_storm_deck", "night,medium"),
    ("REF-02", 41.5, "s13_storm_wide", "night,wide"),
    ("REF-02", 44.5, "s16_galley", "indoor,medium"),
    ("REF-02", 58.0, "s20_godrays", "night,wide"),
    ("REF-02", 10.5, "s3_move_b", "outdoor_day,medium,move"),
    # REF-03: office interiors (cool), one sunbeam, one lamp-lit
    ("REF-03", 3.5, "s5_office_mcu", "indoor,closeup"),
    ("REF-03", 7.0, "s6_door", "indoor,medium"),
    ("REF-03", 11.5, "s7_sunbeam", "indoor,medium"),
    ("REF-03", 23.5, "s13_office_wide", "indoor,wide"),
    ("REF-03", 31.5, "s16_close", "indoor,closeup"),
    ("REF-03", 57.0, "s23_lamp_dark", "dark_interior,medium"),
    ("REF-03", 23.0, "s13_move_a", "indoor,wide,move"),
    ("REF-03", 24.0, "s13_move_b", "indoor,wide,move"),
    # REF-04: castle interior, day exterior, golden, night
    ("REF-04", 2.0, "s2_hall", "indoor,closeup"),
    ("REF-04", 10.0, "s6_hall_medium", "indoor,medium"),
    ("REF-04", 22.0, "s7_throne", "indoor,medium"),
    ("REF-04", 28.0, "s8_city_day", "outdoor_day,wide"),
    ("REF-04", 30.8, "s9_sunset", "golden,wide"),
    ("REF-04", 32.4, "s10_golden_farm", "golden,wide"),
    ("REF-04", 36.0, "s11_night_field", "night,medium"),
    ("REF-04", 41.2, "s13_night_wall", "night,medium"),
    ("REF-04", 46.8, "s15_day_wide", "outdoor_day,wide"),
    ("REF-04", 57.0, "s17_golden_close", "golden,closeup"),
    ("REF-04", 9.0, "s6_move_a", "indoor,medium,move"),
    ("REF-04", 9.5, "s6_move_b", "indoor,medium,move"),
    # REF-05: canyon day, water, train interior, golden explosion
    ("REF-05", 2.0, "s1_canyon", "outdoor_day,medium"),
    ("REF-05", 8.0, "s2_water", "outdoor_day,wide"),
    ("REF-05", 20.0, "s3_canyon_pair", "outdoor_day,medium"),
    ("REF-05", 33.0, "s3_station_hall", "indoor,wide"),
    ("REF-05", 29.7, "s3_carriage_window", "outdoor_day,closeup"),
    ("REF-05", 46.0, "s4_canyon_faces", "outdoor_day,closeup"),
    ("REF-05", 55.0, "s5_canyon_rail", "outdoor_day,medium"),
    ("REF-05", 64.9, "s7_golden", "golden,medium"),
    ("REF-05", 13.7, "s3_move_a", "outdoor_day,closeup,move"),
    ("REF-05", 14.2, "s3_move_b", "outdoor_day,closeup,move"),
    # V1 (the-wrong-school.mp4)
    ("V1", 1.5, "s1_bathroom_wide", "indoor,wide"),
    ("V1", 6.0, "s3_bathroom_close", "indoor,closeup"),
    ("V1", 11.6, "s8_aerial_school", "outdoor_day,wide"),
    ("V1", 12.8, "s9_day_faces", "outdoor_day,closeup"),
    ("V1", 16.0, "s12_porch", "outdoor_day,medium"),
    ("V1", 25.5, "s17_river", "outdoor_day,medium"),
    ("V1", 31.5, "s21_dorm_close", "indoor,closeup"),
    ("V1", 46.0, "s26_purple_floor", "indoor,medium"),
    ("V1", 48.5, "s27_day_wide", "outdoor_day,wide"),
    ("V1", 62.5, "s30_golden_wide", "golden,wide"),
    ("V1", 67.8, "s32_golden_close", "golden,closeup"),
    ("V1", 53.0, "s28_move_a", "indoor,medium,move"),
    ("V1", 53.5, "s28_move_b", "indoor,medium,move"),
]


def src_path(src):
    return V1 if src == "V1" else os.path.join(VID, src + ".mp4")


def main():
    index = []
    for src, t, label, tags in SEL:
        name = f"{src}_t{t:05.1f}_{label}.jpg"
        dst = os.path.join(OUT, name)
        if not os.path.exists(dst):
            cmd = ["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.3f}", "-i", src_path(src),
                   "-frames:v", "1", "-vf", "scale=-2:720:flags=area", "-q:v", "2", dst]
            subprocess.run(cmd, check=True)
        index.append({"src": src, "t": t, "label": label, "tags": tags.split(","), "file": "frames/" + name})
    with open(os.path.join(HERE, "frame_index.json"), "w") as f:
        json.dump(index, f, indent=1)
    print(len(index), "frames")


if __name__ == "__main__":
    main()
