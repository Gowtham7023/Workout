# Sound for "The Emu War": original synthesized score + SFX event table + final mix.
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
SHOT = {1: (0, 205), 2: (205, 411), 3: (411, 595), 4: (595, 663), 5: (663, 842), 6: (842, 961), 7: (961, 1100), 8: (1100, 1259),
        9: (1259, 1584), 10: (1584, 1813), 11: (1813, 1913), 12: (1913, TOTAL)}
ts = lambda i: (fr(SHOT[i][0]), fr(SHOT[i][1]))


def env_span(n, fin=0.4, fout=0.6):
    e = np.ones(n); a, b = min(n, ns(fin)), min(n, ns(fout))
    if a: e[:a] = np.linspace(0, 1, a)
    if b: e[n - b:] *= np.linspace(1, 0, b)
    return e


# ================================================================ music
BPM = 112.0
BEAT = 60 / BPM
BAR = 4 * BEAT
CH = {"Bb": [46, 50, 53], "F": [41, 45, 48], "Eb": [51, 55, 58], "Gm": [43, 46, 50], "Cm": [48, 51, 55], "F7": [41, 45, 48, 51],
      "C": [48, 52, 55], "Dm": [50, 53, 57], "D7": [50, 54, 57, 60], "Am": [45, 48, 52]}
SECTIONS = [
    (0.0, fr(205), "march", ["Bb", "Eb", "F7", "Bb"]),
    (fr(205), fr(320), "farm", ["Bb", "Eb", "Bb", "F"]),
    (fr(320), fr(411), "trouble", ["Gm", "Cm", "Gm", "D7"]),
    (fr(411), fr(595), "march", ["Bb", "Eb", "F7", "Bb"]),
    (fr(595), fr(773), "sneak", ["Gm", "Gm", "Cm", "D7"]),
    (fr(842), fr(961), "chase", ["Bb", "F7", "Bb", "F7"]),
    (fr(961), fr(1100), "sad", ["Gm", "Cm", "F", "Bb"]),
    (fr(1100), fr(1187), "march", ["Bb", "Eb", "F7", "Bb"]),
    (fr(1187), fr(1584), "farm", ["Eb", "Bb", "Cm", "F7"]),
    (fr(1584), fr(1813), "march", ["Bb", "Gm", "Eb", "F7"]),
    (fr(1813), fr(1913), "farm", ["Bb", "Eb", "F", "Bb"]),
    (fr(1913), DUR, "finale", ["Eb", "Bb", "Cm", "F7", "Eb", "Bb", "F7", "Bb"]),
]
MELODY = {
    "march": [70, None, 70, 72, 74, None, 72, 70],
    "farm": [74, None, 72, 70, 72, None, 70, None],
    "chase": [70, 72, 74, 77, 74, 72, 70, 72],
    "finale": [75, None, 74, 72, 74, None, 77, None],
}
STYLE_MAP = {"march": "diner", "farm": "trade", "trouble": "trouble", "sneak": "bridge", "chase": "diner", "sad": "night", "finale": "finale"}


def music():
    r = rng(2019)
    out = np.zeros((2, N))
    for (a, b, style0, chords) in SECTIONS:
        style = STYLE_MAP[style0]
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
            mel = MELODY.get(style0)
            if mel:
                for i2, m in enumerate(mel):
                    t = bar0 + i2 * BEAT / 2
                    if m is None or t >= bar_end - 0.05:
                        continue
                    inst = I.fife if False else (I.glock if style in ("hook", "diner", "finale") else I.musicbox)
                    place(out, pan(inst(I.m2f(m + (0 if k % 2 == 0 else -2 if style != "finale" else 0)), 0.5, r), 0.15), t, 0.45)
            if style == "finale":
                place(out, I.brass(I.m2f(root + 12), BAR * 0.95, 0.4, r, "soft"), bar0, 0.35)
            bar0 += BAR
            k += 1
    # punctuation
    place(out, I.cymbal(0.5, r, 2.0), fr(201), 0.5)                     # into the flash
    place(out, I.brass(I.m2f(46), 0.4, 0.8, r, "stab"), fr(184), 0.7)  # "The birds won."
    for (t, vel) in I.snare_roll(fr(752), fr(773), 0.2, 0.8, r):        # the flock walks up
        place(out, pan(I.snare(vel, r, 0.2, buzz=True), 0.1), t, 0.5)
    place(out, I.brass(I.m2f(34), 1.2, 0.7, r, "tuba", fall=-5), fr(817), 0.8)  # the jam: sad tuba slide
    place(out, I.brass(I.m2f(41), 0.5, 0.8, r, "stab"), fr(1187), 0.7)  # "Unluckily"
    place(out, I.cymbal(0.4, r, 2.4), fr(1913), 0.5)
    place(out, I.triangle(0.5, r), fr(2039), 0.6)
    # end: let the last chord ring out to the final frame
    out *= np.clip((DUR - np.arange(N) / SR) / 1.2, 0, 1)[None, :] ** 0.5
    ir = make_ir(1.4, 7)
    wet = convolve_st(out, ir)[:, :N]
    return out * 0.85 + wet * 0.25


# ================================================================ SFX
def emu_steps(r, n, dur, rate):
    out = np.zeros(ns(dur))
    for k in range(int(dur * rate * n)):
        t = r.uniform(0, dur - 0.1)
        x = lp(colored(ns(0.08), r, 1.0), 900) * np.exp(-tt(0.08) / 0.015)
        i = ns(t); out[i:i + len(x)] += x * r.uniform(0.4, 1.0)
    return out


def emu_boom(r):
    t = tt(0.9)
    x = np.sin(2 * np.pi * np.cumsum(70 + 15 * np.exp(-t / 0.2)) / 48000) * np.exp(-t / 0.25) * (1 - np.exp(-t / 0.02))
    return x * 0.8


def gunfire(r, dur):
    out = np.zeros(ns(dur))
    for k in range(int(dur * 9)):
        x = (hp(colored(ns(0.12), r, 0.5), 300) * np.exp(-tt(0.12) / 0.02)) + lp(colored(ns(0.12), r, 1.5), 200) * np.exp(-tt(0.12) / 0.04)
        i = ns(k / 9 + r.uniform(0, 0.01)); m = min(len(x), len(out) - i)
        if m > 0: out[i:i + m] += x[:m]
    return out


def sfx():
    r = rng(1932)
    out = np.zeros((2, N))
    add = lambda x, t, g=1.0, p=0.0: place(out, pan(x, p) if np.ndim(x) == 1 else x, t, g)
    # outdoor bed under the whole film: breeze, distant birds (magpie-ish), a few emu booms
    add(S.breeze(DUR, r, 0.6) * env_span(N, 0.3, 1.0)[None, :], 0, 0.12)
    add(S.bird_chirps(DUR, r, 0.35, "blackbird") * env_span(N, 0.5, 1.0), 0, 0.06, 0.3)
    for t in (fr(60), fr(330), fr(620), fr(1190), fr(1720), fr(1960)):
        add(emu_boom(r), t, 0.25, -0.2)
    # hook: running emus, the crew's nervous shuffle
    add(emu_steps(r, 10, fr(170) - 0.2, 2.5), 0.2, 0.08, 0.2)
    add(S.whoosh(0.9, r, 0.75, 500, 4000), fr(192), 0.5)
    # the flood of emus over the hill + pecking
    add(emu_steps(r, 25, fr(368) - fr(320), 2.5) * env_span(ns(fr(368) - fr(320)), 0.4, 0.3), fr(320), 0.12)
    for k in range(9):
        add(S.clink(r, 900, 0.05, 0.3), fr(372) + k * 0.4, 0.05, (k % 3 - 1) * 0.4)
    # army arrives: truck idle, boots, the camera crank
    add(lp(colored(ns(5.0), r, 1.0), 300) * (0.6 + 0.3 * np.sin(2 * np.pi * 22 * tt(5.0))) * env_span(ns(5.0), 0.5, 0.8), fr(411), 0.12, -0.3)
    for k in range(6):
        add(S.stroll_step(r, 0.4), fr(440) + k * 0.4, 0.07)
    for k in range(int(1.4 / 0.09)):
        add(S.clink(r, 1600, 0.04, 0.4), fr(553) + k * 0.09, 0.04, 0.3)
    # day one: flock thunders away
    add(emu_steps(r, 18, fr(663) - fr(595), 2.5) * env_span(ns(fr(663) - fr(595)), 0.3, 0.3), fr(595), 0.07)
    # the ambush: walking flock, open fire, the jam
    add(emu_steps(r, 8, fr(773) - fr(663), 1.2), fr(663), 0.06)
    add(gunfire(r, (817 - 773) / 30), fr(773), 0.28, 0.1)
    add(S.clink(r, 700, 0.3, 1.0), fr(817), 0.35, 0.1)
    add(lp(colored(ns(0.6), r, 1.0), 2500) * np.exp(-tt(0.6) / 0.2), fr(818), 0.12)
    add(emu_steps(r, 24, 0.8, 3.0), fr(820), 0.1)
    # the chase: truck engine roaring, emus overtaking
    a, b = ts(6)
    n = ns(b - a)
    eng = lp(colored(n, r, 1.0), 500) * (0.7 + 0.3 * np.sin(2 * np.pi * 35 * tt(b - a))) * env_span(n, 0.3, 0.4)
    add(eng, a, 0.3, -0.2)
    add(emu_steps(r, 12, b - a, 3.0) * env_span(n, 0.3, 0.3), a, 0.12, 0.3)
    add(S.whoosh(0.5, r, 0.4, 600, 3000), fr(898) - 0.1, 0.2)
    # six days later: casings tinkle, the truck drives off
    for k in range(5):
        add(S.clink(r, 3600 + 200 * k, 0.08, 0.6), fr(975) + k * 0.31, 0.06, 0.2)
    n = ns(1.6)
    add(lp(colored(n, r, 1.0), 400) * np.linspace(1.0, 0.2, n), fr(1055), 0.22, -0.5)
    # the report: pen scratch; the emus' smug boom
    add(bp(colored(ns(1.2), r, 0.0), 2500, 7000) * (0.5 + 0.5 * np.sin(2 * np.pi * 6 * tt(1.2))) * 0.6, fr(1125), 0.06)
    add(emu_boom(r), fr(1190), 0.3)
    # the explanation: scatter, the balloon toss, pigeons, splash
    add(emu_steps(r, 22, 1.6, 3.0), fr(1375), 0.1)
    add(S.whoosh(0.6, r, 0.5, 400, 2500), fr(1440), 0.15)
    for k in range(16):
        flap = bp(colored(ns(0.5), r, 0.3), 400, 2500) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 14 * tt(0.5)))) * np.exp(-tt(0.5) / 0.25)
        add(flap, fr(1504) + r.uniform(0, 0.3), 0.06, r.uniform(-0.8, 0.8))
    add(S.splash_big(r) if hasattr(S, "splash_big") else S.whoosh(0.4, r), fr(1558), 0.22)
    # back again + ten bullets: cartridge clicks; emus like tanks: heavy slow steps
    for k in range(10):
        add(S.clink(r, 2900, 0.06, 0.6), fr(1650) + k * 0.12, 0.06)
    for k in range(4):
        add(lp(colored(ns(0.25), r, 1.5), 180) * np.exp(-tt(0.25) / 0.06), fr(1705) + k * 0.55, 0.35)
    # paid: coins jingle
    for k in range(8):
        add(S.clink(r, 3000 + 300 * (k % 4), 0.12, 0.8), fr(1851) + k * 0.05, 0.08, 0.1)
    # whooshes on the place changes
    for i in (3, 4, 6, 7, 8, 9, 10, 11, 12):
        add(S.whoosh(0.45, r, 0.5, 500, 2600), ts(i)[0] - 0.22, 0.1)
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
    os.makedirs(os.path.join(ROOT, "out", "emu"), exist_ok=True)
    write_wav(os.path.join(ROOT, "out", "emu", "mix.wav"), mix)
    write_wav(os.path.join(ROOT, "out", "emu", "stem_music.wav"), mus * g)
    write_wav(os.path.join(ROOT, "out", "emu", "stem_sfx.wav"), fx * g)
    print("voice LUFS", round(Lv, 2), "mix LUFS", round(integrated(mix), 2), "true peak", round(true_peak(mix), 2), "len", mix.shape[1] / SR)


if __name__ == "__main__":
    main()
