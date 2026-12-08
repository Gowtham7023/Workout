# Measurements: REF-02

file ·  · views None · likes None · comments None

## Hard numbers

| Metric | Measured |
|---|---|
| Format | 1080x1920 (9:16), 30.0 fps (real ~29.9), 64.7s |
| Shots / cuts | 21 shots, 20 cuts, **18.6 cuts/min** |
| Shot length | mean **3.08s**, median 1.33s, p10 0.23s, p90 6.87s, range 0.1-16.5s |
| Short / long shots | 33.3% under 1s, 23.8% over 4s |
| Shot length by quarter | Q1 6.27s (3), Q2 2.96s (6), Q3 1.68s (8), Q4 3.67s (4) |
| Opening | first cut at 1.333s, 2 cuts in the first 5s |
| Cut types | jump 10, new 4, transition 4, punch 2 |
| Punch-in scales | x0.93, x0.92 |
| Cuts vs speech | 90.0% on a word start (±0.12s), 5.0% mid-word, 5.0% in a pause or with no speech |
| Camera (share of time) | handheld push/pull 86.3%, push in 4.6%, snap zoom 4.0%, pan/slide 2.0%, too short 1.6%, handheld 1.5% |
| Zooms | push rate median 4.92%/s, 11 snap zooms inside shots |
| Face | on screen 6.6%, typical wide, centre x 0.603, eyeline y 0.345 (0 top, 1 bottom) |
| Palette | `#303FBB` 32% `#E2AC54` 13% `#312024` 12% `#7F4B30` 12% `#D6D9D7` 11% `#343261` 9% |
| Look | brightness 0.395, black 0.083, white 0.932, saturation 0.588, warmth -0.001, dark frames 5.8%, light frames 3.9% |
| Speech | 247 words, **235 wpm while talking** (229 overall), talking 97.5% of the time, first word at 0.0s, 12 words in 3s |
| Pace by tenth (wpm) | 232 251 223 251 223 232 204 213 251 213 |
| Pauses | 5.6/min over 0.25s, median 0.33s, 0 over 0.7s, longest 0.4s |
| Sentences | 14 sentences, 17.6 words each, 1 questions |
| Address | you 1.2 / I 0.0 / we 0.4 per 100 words, 1 numbers |
| Loudness | -14.0 LUFS integrated, LRA 2.4 LU, true peak -2.1 dBFS |
| Voice tone | low +9.2 dB, presence -0.7 dB, air -1.5 dB re 1 kHz, crest 9.2 dB |

## Shot list

| # | In | Length | Cut | Camera | Face | Text | Words |
|---|---|---|---|---|---|---|---|
| 1 | 0:00.0 | 1.33s | start | handheld push/pull | - | - | 5 |
| 2 | 0:01.3 | 0.97s | jump | handheld | - | - | 4 |
| 3 | 0:02.3 | 16.50s | jump | handheld push/pull | medium close-up 8% | - | 65 |
| 4 | 0:18.8 | 0.23s | jump | too short | - | - | 1 |
| 5 | 0:19.0 | 6.60s | jump | handheld push/pull | wide 8% | - | 26 |
| 6 | 0:25.6 | 1.07s | jump | handheld push/pull | - | - | 6 |
| 7 | 0:26.7 | 2.20s | new | handheld push/pull | - | - | 8 |
| 8 | 0:28.9 | 0.77s | new | push in | - | - | 3 |
| 9 | 0:29.7 | 6.87s | jump | handheld push/pull | wide 29% | - | 26 |
| 10 | 0:36.5 | 0.13s | jump | too short | - | - | 0 |
| 11 | 0:36.7 | 2.73s | transition | handheld push/pull | wide 9% | - | 9 |
| 12 | 0:39.4 | 1.27s | transition | pan/slide | - | - | 6 |
| 13 | 0:40.7 | 1.33s | new | push in | - | - | 3 |
| 14 | 0:42.0 | 0.90s | new | push in | - | - | 4 |
| 15 | 0:42.9 | 0.10s | punch x0.93 | too short | - | - | 1 |
| 16 | 0:43.0 | 2.33s | punch x0.92 | handheld push/pull | - | - | 7 |
| 17 | 0:45.3 | 4.63s | jump | handheld push/pull | medium close-up 6% | - | 17 |
| 18 | 0:50.0 | 2.57s | transition | snap zoom | - | - | 8 |
| 19 | 0:52.5 | 3.30s | transition | handheld push/pull | - | - | 15 |
| 20 | 0:55.8 | 8.23s | jump | handheld push/pull | - | - | 32 |
| 21 | 1:04.1 | 0.59s | jump | too short | - | - | 1 |

## Files

- shot_boards: `img\shots_01.jpg`
- contact_sheets: `img\sheet_01.jpg`
- contact_sheets: `img\sheet_02.jpg`
- contact_sheets: `img\sheet_03.jpg`
- contact_sheets: `img\sheet_04.jpg`
- contact_sheets: `img\sheet_05.jpg`
- contact_sheets: `img\sheet_06.jpg`
- hook_sheet: `img\hook_5s.jpg`
- palette: `img\palette.jpg`
- pacing_map: `img\pacing_map.png`

Measured by .claude/skills/reverse-video/scripts/measure.py. Cut detection covers hard cuts and fast transitions; dissolves and slow wipes need eyes. Face sizes, OCR and SFX are candidates: check them on the boards.
