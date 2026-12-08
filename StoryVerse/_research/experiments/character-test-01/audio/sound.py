# Sound for "The Wrong School": original synthesized score + SFX event table + final mix.
# Mix standard (skill): voice unchanged, music +3 dB, SFX -6 dB relative to the house balance (music bed -13 LU and
# SFX -8 LU under the voice -> -10 / -14), music ducked 3 dB under speech, master -15 LUFS, true peak <= -1 dBTP,
# exact picture length (2085 frames / 30 fps = 69.5 s), 48 kHz stereo 24-bit.
import json, os, sys
import numpy as np
from dsp import (SR, ns, tt, rng, lp, hp, bp, st, pan, place, dbg, read_wav, write_wav, integrated, momentary, true_peak,
                 fades, make_ir, convolve_st, colored, smooth_noise, widen)
import instruments as I
import sfx_gen as S

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FPS = 30
TOTAL = 2085
DUR = TOTAL / FPS
N = ns(DUR)
fr = lambda f: f / FPS
W = json.load(open(os.path.join(ROOT, "voice", "words.json")))
word = lambda i: W[i]["s"]

# shot boundaries (frames) mirrored from story.ts
SHOT = {1: (0, 190), 2: (190, 283), 3: (283, 432), 4: (432, 521), 5: (521, 632), 6: (632, 717), 7: (717, 899), 8: (899, 1117),
        9: (1117, 1355), 10: (1355, 1437), 11: (1437, 1532), 12: (1532, 1611), 13: (1611, 1838), 14: (1838, TOTAL)}
ts = lambda i: (fr(SHOT[i][0]), fr(SHOT[i][1]))


def env_span(n, fin=0.4, fout=0.6):
    e = np.ones(n); a, b = min(n, ns(fin)), min(n, ns(fout))
    if a: e[:a] = np.linspace(0, 1, a)
    if b: e[n - b:] *= np.linspace(1, 0, b)
    return e


# ================================================================ music
BPM = 104.0
BEAT = 60 / BPM
BAR = 4 * BEAT
CH = {"F": [53, 57, 60], "C": [48, 52, 55], "Bb": [46, 50, 53], "Dm": [50, 53, 57], "Gm": [55, 58, 62], "Am": [57, 60, 64],
      "C7": [48, 52, 55, 58], "A7": [45, 49, 52, 55], "Eb": [51, 55, 58], "Db": [49, 53, 56]}
# (start s, end s, style, chords per bar)
SECTIONS = [
    (0.0, fr(190), "hook", ["F", "Dm", "Bb", "C7"]),
    (fr(190), fr(283), "sky", ["Bb", "F", "Bb", "C"]),
    (fr(283), fr(432), "arrive", ["F", "Bb", "F", "C7"]),
    (fr(432), fr(717), "trouble", ["Dm", "Gm", "Dm", "A7"]),
    (fr(717), fr(853), "bridge", ["Dm", "Dm", "Gm", "A7"]),
    (fr(853), fr(951), "walk", ["F", "C", "F", "C"]),
    (fr(951), fr(1067), "uh-oh", ["Dm", "Dm", "Bb", "A7"]),
    (fr(1067), fr(1355), "trade", ["F", "Am", "Bb", "C7"]),
    (fr(1355), fr(1437), "night", ["Bb", "F", "Gm", "C"]),
    (fr(1437), fr(1611), "home", ["F", "Bb", "F", "C7"]),
    (fr(1611), fr(1838), "diner", ["F", "Dm", "Gm", "C7"]),
    (fr(1838), DUR, "finale", ["Bb", "F", "Dm", "C", "Bb", "F", "C7", "F"]),
]
MELODY = {  # scale degrees over each bar (F major, MIDI), None = rest; 8 eighths per bar
    "hook": [72, None, 74, 72, 69, None, 67, None],
    "arrive": [69, 72, None, 74, 72, None, 69, 67],
    "trade": [72, 74, 76, None, 74, 72, 69, None],
    "home": [76, None, 74, 72, 74, None, 72, None],
    "diner": [72, 72, 74, None, 77, 76, 74, None],
    "finale": [77, None, 76, 74, 72, None, 74, 76],
}


def music():
    r = rng(2019)
    out = np.zeros((2, N))
    for (a, b, style, chords) in SECTIONS:
        bar0 = a
        k = 0
        while bar0 < b - 0.05:
            ch = CH[chords[k % len(chords)]]
            root = ch[0] - 12
            bar_end = min(b, bar0 + BAR)
            for beat in range(4):
                t = bar0 + beat * BEAT
                if t >= bar_end - 0.02:
                    break
                if style in ("hook", "arrive", "walk", "trade", "home", "diner", "finale"):
                    # bass on 1 + 3, chord pluck on 2 + 4
                    if beat % 2 == 0:
                        place(out, pan(I.pluck(I.m2f(root if beat == 0 else root + 7), 0.75, r, 0.6, 0.35), -0.1), t, 0.9)
                    else:
                        for m in ch:
                            place(out, pan(I.pluck(I.m2f(m), 0.32, r, 0.35, 0.6), 0.25), t, 0.6)
                    if style in ("diner", "finale", "walk"):
                        place(out, pan(I.brush(0.35 if beat % 2 else 0.22, r), 0.2), t, 0.7)
                elif style in ("trouble", "bridge", "uh-oh"):
                    place(out, pan(I.pluck(I.m2f(root), 0.8, r, 0.9, 0.25), -0.15), t, 0.9)
                    if style == "bridge" and beat % 2:
                        place(out, pan(I.snare(0.25, r, 0.2), 0.1), t, 0.5)
                    if style == "uh-oh" and beat == 0:
                        place(out, I.brass(I.m2f(root - 12), BEAT * 1.8, 0.55, r, "tuba"), t, 0.5)
                elif style in ("sky", "night"):
                    for i2, m in enumerate(ch):
                        place(out, pan(I.vibes(I.m2f(m + 12), 0.35, r, 1.6), -0.3 + 0.3 * i2), t + i2 * BEAT / 3, 0.55)
            if style in ("sky", "night", "home", "finale", "trouble"):
                place(out, I.pad([I.m2f(m) for m in ch], min(BAR, bar_end - bar0), 0.32 if style != "trouble" else 0.22, r, 0.5, 0.6), bar0, 0.55)
            mel = MELODY.get(style)
            if mel:
                for i2, m in enumerate(mel):
                    t = bar0 + i2 * BEAT / 2
                    if m is None or t >= bar_end - 0.05:
                        continue
                    inst = I.glock if style in ("hook", "diner", "finale") else I.musicbox
                    place(out, pan(inst(I.m2f(m + (0 if k % 2 == 0 else -2 if style != "finale" else 0)), 0.5, r), 0.15), t, 0.45)
            if style == "finale":
                place(out, I.brass(I.m2f(root + 12), BAR * 0.95, 0.4, r, "soft"), bar0, 0.35)
            bar0 += BAR
            k += 1
    # punctuation
    place(out, I.cymbal(0.5, r, 2.0), fr(186), 0.5)                    # into the flash
    place(out, I.brass(I.m2f(50), 0.5, 0.9, r, "stab"), fr(436), 0.8)  # "It isn't."
    for (t, vel) in I.snare_roll(fr(785), fr(797), 0.2, 0.7, r):           # bullies swing
        place(out, pan(I.snare(vel, r, 0.2, buzz=True), 0.1), t, 0.5)
    place(out, I.cymbal(0.6, r, 2.4), fr(1806), 0.6)                    # NVIDIA
    place(out, I.glock(I.m2f(84), 0.8, r, 2.0), fr(1808), 0.6)
    place(out, I.triangle(0.5, r), fr(2063), 0.6)                      # last word
    # end: let the last chord ring out to the final frame
    out *= np.clip((DUR - np.arange(N) / SR) / 1.2, 0, 1)[None, :] ** 0.5
    ir = make_ir(1.4, 7)
    wet = convolve_st(out, ir)[:, :N]
    return out * 0.85 + wet * 0.25


# ================================================================ SFX
def sfx():
    r = rng(1993)
    out = np.zeros((2, N))
    add = lambda x, t, g=1.0, p=0.0: place(out, pan(x, p) if np.ndim(x) == 1 else x, t, g)
    # 1 bathroom: brush scrubbing until he turns, room drip; "By accident" bonk
    a, b = ts(1)
    for k in range(int((fr(148) - a) / 0.32)):
        t = a + 0.15 + k * 0.32
        x = bp(colored(ns(0.22), r, 0.2), 1800, 6500) * np.exp(-((tt(0.22) - 0.1) / 0.06) ** 2)
        add(x, t, 0.12, 0.1)
    for t in np.arange(a + 0.8, b, 1.7):
        add(S.clink(r, 2600, 0.05, 0.5), t, 0.06, -0.4)
    add(S.whoosh(0.5, r, 0.4), fr(150), 0.35)
    # flash whoosh into the sky
    add(S.whoosh(0.9, r, 0.75, 500, 4000), fr(176), 0.5)
    # 2 jet airliner: filtered roar + whine, gliding pan
    a, b = ts(2)
    n = ns(b - a + 0.6)
    jet = lp(colored(n, r, 1.2), 900) * 0.6 + bp(colored(n, r, 0.3), 2500, 5200) * 0.12
    jet *= env_span(n, 0.5, 0.6)
    add(widen(jet, r), a - 0.1, 0.18)
    # outdoor beds: breeze + birds for campus shots
    for i in (3, 4, 5, 7, 11):
        a, b = ts(i)
        n = b - a + 0.3
        add(S.breeze(n, r, 0.6) * env_span(ns(n), 0.3, 0.3)[None, :], a - 0.15, 0.15)
        add(S.bird_chirps(n, r, 0.6) * env_span(ns(n), 0.3, 0.3), a - 0.15, 0.1, 0.3)
    add(S.whoosh(0.3, r, 0.5, 900, 3000), fr(391) - 0.05, 0.2)        # thought bubble pops in
    add(S.oof(r, "oh", 160, 1.3), fr(437), 0.12, -0.1)                   # brothers' gasp
    # 5 jobs: footsteps in the yard; field insects
    for k in range(10):
        add(S.stroll_step(r, 0.4), fr(521) + 0.2 + k * 0.42, 0.08, (k % 3 - 1) * 0.4)
    a, b = ts(5)
    add(S.crickets(b - fr(571), r, 2) * env_span(ns(b - fr(571)), 0.3, 0.3), fr(571), 0.03, 0.2)
    # 6 bathroom again: mop squish + drip
    a, b = ts(6)
    for k in range(4):
        add(lp(colored(ns(0.35), r, 0.5), 1400) * np.exp(-tt(0.35) / 0.12), a + 0.4 + k * 0.6, 0.1, -0.2)
    add(S.whoosh(0.4, r, 0.4), fr(662) - 0.1, 0.25)
    # 7 rope bridge: river, creaks, plank steps, bullies' laughter, swing whooshes
    a, b = ts(7)
    add(S.water_bed(b - a + 0.4, r, 0.6), a - 0.2, 0.12)
    for k in range(int((b - a) / 0.68)):
        t = a + 0.25 + k * 0.68
        add(S.stroll_step(r, 0.2), t, 0.1, 0.0)
    for k in range(int((b - fr(795)) / (1 / 0.85 / 2))):
        t = fr(795) + k / 0.85 / 2
        add(S.creak(0.45, r, 90, 150, S.TIMBER), t, 0.12, 0.3 if k % 2 else -0.3)
        add(S.whoosh(0.5, r, 0.5, 300, 1500), t - 0.1, 0.12)
    for k in range(5):
        add(S.hurrah(r, 150 + 10 * k, 1.1, kid=True), fr(800) + k * 0.33, 0.07, -0.6 + 0.3 * k)
    # 8 bedroom: door creak, swirl wobble
    add(S.creak(0.8, r, 60, 120, S.WOOD), fr(899) - 0.1, 0.15, 0.5)
    sw = np.sin(2 * np.pi * np.cumsum(700 + 250 * np.sin(2 * np.pi * 5 * tt(0.9))) / 48000) * np.exp(-tt(0.9) / 0.5) * 0.3
    add(sw, fr(1067), 0.12, -0.2)
    # 9 the trade: paper rustle on the swap, page flip, barbell clanks + grunts
    add(hp(colored(ns(0.4), r, 0.0), 2000) * np.exp(-((tt(0.4) - 0.15) / 0.1) ** 2), fr(1170), 0.12)
    add(hp(colored(ns(0.3), r, 0.0), 3000) * np.exp(-tt(0.3) / 0.08), fr(1203), 0.1)
    t0 = fr(1290)
    for k in range(8):
        t = t0 + (k + 0.5) / 0.8
        if fr(1269) < t < fr(1355):
            add(S.clink(r, 900, 0.25, 0.7), t, 0.12, 0.1)
            add(S.oof(r, "ugh", 210, 1.25), t - 0.05, 0.08)
    # 10 push-ups at sunset: crickets + a puff on every dip
    a, b = ts(10)
    add(S.crickets(b - a + 0.4, r, 3) * env_span(ns(b - a + 0.4), 0.3, 0.3), a - 0.2, 0.06, -0.2)
    k = 0
    while True:
        t = fr(1355) + (k + 0.5) / 1.15
        if t > b:
            break
        add(S.oof(r, "oof", 220, 1.3), t, 0.06); k += 1
    # 11 the parents' car: engine approach, brake, door
    a, b = ts(11)
    n = ns(1.6)
    eng = lp(colored(n, r, 1.0), 400) * (0.6 + 0.4 * np.sin(2 * np.pi * 28 * tt(1.6))) * np.linspace(0.3, 1.0, n) * np.exp(-np.clip(tt(1.6) - 1.3, 0, None) / 0.15)
    add(eng, a, 0.25, -0.6)
    add(S.creak(0.3, r, 300, 200, S.SMALLMETAL), a + 1.3, 0.05)
    add(lp(colored(ns(0.25), r, 1.0), 300) * np.exp(-tt(0.25) / 0.05), fr(1478) + 0.1, 0.3, -0.3)
    # 12 dish station: running water + plate clinks
    a, b = ts(12)
    add(bp(colored(ns(b - a), r, 0.3), 600, 6000) * env_span(ns(b - a), 0.2, 0.3), a, 0.05, -0.3)
    for k in range(6):
        add(S.clink(r, 2400 + 300 * k, 0.15, 0.8), a + 0.4 + k * 0.42, 0.08, -0.3)
    # 13 diner: murmur, cups, the chip sparkle on NVIDIA
    a, b = ts(13)
    for v in range(4):
        add(S.babble(b - a, r, 110 + 40 * v, 1.0 + 0.05 * v) * env_span(ns(b - a), 0.5, 0.5), a, 0.012, -0.6 + 0.4 * v)
    for t in (fr(1640), fr(1700), fr(1760)):
        add(S.clink(r, 3100, 0.1, 0.6), t, 0.07, 0.2)
    sp = np.zeros(ns(1.2))
    for k in range(10):
        x = I.glock(I.m2f(96 + (k % 4) * 2), 0.4, r, 0.6)
        i = ns(k * 0.06)
        m = min(len(x), len(sp) - i)
        sp[i:i + m] += x[:m]
    add(sp, fr(1806), 0.16, 0.1)
    add(S.whoosh(0.6, r, 0.3, 800, 5000), fr(1800), 0.25)
    # 14 golden: birds, breeze, footsteps, a soft chime on the reveal
    a, b = ts(14)
    add(S.breeze(b - a + 0.3, r, 0.5) * env_span(ns(b - a + 0.3), 0.4, 0.8)[None, :], a - 0.15, 0.13)
    add(S.bird_chirps(b - a, r, 0.4, "blackbird") * env_span(ns(b - a), 0.4, 0.8), a, 0.1, 0.2)
    for k in range(9):
        add(S.stroll_step(r, 0.3), a + 0.3 + k * 0.5, 0.05, -0.2 + 0.05 * k)
    add(I.vibes(I.m2f(81), 0.5, r, 2.5), fr(1970), 0.12)
    # light whooshes on the place changes
    for i in (3, 6, 7, 8, 11, 12, 13):
        add(S.whoosh(0.45, r, 0.5, 500, 2600), ts(i)[0] - 0.22, 0.12)
    return out


# ================================================================ mix
def main():
    voice, sr = read_wav(os.path.join(ROOT, "voice", "voice.wav"))
    assert sr == SR
    v = np.zeros((2, N)); vv = st(voice)
    v[:, :min(N, vv.shape[1])] = vv[:, :N]
    mus, fx = music(), sfx()
    Lv = integrated(v)
    # speech key from words.json: duck music 3 dB while words are spoken (80 ms attack, 300 ms release)
    key = np.zeros(N)
    for w in W:
        key[ns(max(0, w["s"] - 0.08)):ns(min(DUR, w["e"] + 0.3))] = 1
    k2 = np.convolve(key, np.ones(ns(0.12)) / ns(0.12), "same")
    duck = dbg(-3.0 * np.clip(k2, 0, 1))
    mus = mus * dbg(Lv - 10.0 - integrated(mus))         # music bed -13 LU +3 dB = -10 LU under the voice
    fx = fx * dbg(Lv - 14.0 - integrated(fx))            # SFX -8 LU -6 dB = -14 LU under the voice
    mus = mus * duck[None, :]
    mix = v + mus + fx
    g = dbg(-15.0 - integrated(mix))
    mix *= g
    tp = true_peak(mix)
    if tp > -1.2:
        # gentle look-ahead limiter: smoothed gain reduction where the 4x-oversampled peak exceeds the ceiling
        from scipy.signal import resample_poly
        up = np.abs(resample_poly(mix, 4, 1, axis=1)).max(axis=0)
        pk = up.reshape(-1, 4).max(axis=1)[:N]
        lim = dbg(-1.2)
        gr = np.minimum(1.0, lim / np.maximum(pk, 1e-9))
        from scipy.ndimage import minimum_filter1d, uniform_filter1d
        win = ns(0.006)
        gr = uniform_filter1d(minimum_filter1d(gr, 2 * win), win)
        mix *= gr[None, :]
    mix = fades(mix, 0.002, 0.05)
    os.makedirs(os.path.join(ROOT, "out", "school"), exist_ok=True)
    write_wav(os.path.join(ROOT, "out", "school", "mix.wav"), mix)
    write_wav(os.path.join(ROOT, "out", "school", "stem_music.wav"), mus * g)
    write_wav(os.path.join(ROOT, "out", "school", "stem_sfx.wav"), fx * g)
    print("voice LUFS", round(Lv, 2), "mix LUFS", round(integrated(mix), 2), "true peak", round(true_peak(mix), 2), "len", mix.shape[1] / SR)


if __name__ == "__main__":
    main()
