# Measurements: REF-01

file ·  · views None · likes None · comments None

## Hard numbers

| Metric | Measured |
|---|---|
| Format | 1080x1920 (9:16), 30.0 fps (real ~29.3), 39.2s |
| Shots / cuts | 9 shots, 8 cuts, **12.3 cuts/min** |
| Shot length | mean **4.35s**, median 4.03s, p10 2.56s, p90 7.05s, range 1.63-8.33s |
| Short / long shots | 0.0% under 1s, 55.6% over 4s |
| Shot length by quarter | Q1 5.38s (2), Q2 4.98s (2), Q3 3.62s (3), Q4 3.78s (2) |
| Opening | first cut at 4.033s, 1 cuts in the first 5s |
| Cut types | transition 8 |
| Cuts vs speech | 100.0% on a word start (±0.12s), 0.0% mid-word, 0.0% in a pause or with no speech |
| Camera (share of time) | handheld push/pull 91.8%, snap zoom 8.2% |
| Zooms | push rate median None%/s, 8 snap zooms inside shots |
| Face | on screen 41.7%, typical medium close-up, centre x 0.502, eyeline y 0.329 (0 top, 1 bottom) |
| Palette | `#151111` 26% `#371E15` 15% `#342F26` 14% `#67412C` 13% `#9D6B43` 10% `#668E9F` 8% |
| Look | brightness 0.255, black 0.044, white 0.753, saturation 0.425, warmth +0.081, dark frames 62.2%, light frames 0.0% |
| Speech | 145 words, **228 wpm while talking** (222 overall), talking 97.2% of the time, first word at 0.0s, 11 words in 3s |
| Pace by tenth (wpm) | 215 245 230 215 230 230 199 184 230 245 |
| Pauses | 6.1/min over 0.25s, median 0.3s, 0 over 0.7s, longest 0.36s |
| Sentences | 10 sentences, 14.5 words each, 0 questions |
| Address | you 9.7 / I 0.0 / we 0.0 per 100 words, 0 numbers |
| Loudness | -15.6 LUFS integrated, LRA 3.5 LU, true peak -3.1 dBFS |
| Voice tone | low +8.6 dB, presence -0.4 dB, air -0.2 dB re 1 kHz, crest 9.5 dB |

## Shot list

| # | In | Length | Cut | Camera | Face | Text | Words |
|---|---|---|---|---|---|---|---|
| 1 | 0:00.0 | 4.03s | start | handheld push/pull | medium close-up 94% | - | 15 |
| 2 | 0:04.0 | 6.73s | transition | handheld push/pull | medium close-up 78% | - | 27 |
| 3 | 0:10.8 | 1.63s | transition | handheld push/pull | - | - | 5 |
| 4 | 0:12.4 | 8.33s | transition | handheld push/pull | close-up 15% | - | 30 |
| 5 | 0:20.7 | 3.20s | transition | snap zoom | medium close-up 31% | - | 13 |
| 6 | 0:23.9 | 4.83s | transition | handheld push/pull | wide 35% | - | 16 |
| 7 | 0:28.8 | 2.83s | transition | handheld push/pull | - | - | 8 |
| 8 | 0:31.6 | 4.77s | transition | handheld push/pull | medium 47% | - | 21 |
| 9 | 0:36.4 | 2.79s | transition | handheld push/pull | close-up 30% | - | 10 |

## Files

- shot_boards: `img\shots_01.jpg`
- contact_sheets: `img\sheet_01.jpg`
- contact_sheets: `img\sheet_02.jpg`
- contact_sheets: `img\sheet_03.jpg`
- contact_sheets: `img\sheet_04.jpg`
- hook_sheet: `img\hook_5s.jpg`
- palette: `img\palette.jpg`
- pacing_map: `img\pacing_map.png`

Measured by .claude/skills/reverse-video/scripts/measure.py. Cut detection covers hard cuts and fast transitions; dissolves and slow wipes need eyes. Face sizes, OCR and SFX are candidates: check them on the boards.
