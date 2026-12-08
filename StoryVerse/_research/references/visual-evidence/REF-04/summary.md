# Measurements: REF-04

file ·  · views None · likes None · comments None

## Hard numbers

| Metric | Measured |
|---|---|
| Format | 1080x1920 (9:16), 30.0 fps (real ~29.4), 64.9s |
| Shots / cuts | 18 shots, 17 cuts, **15.7 cuts/min** |
| Shot length | mean **3.61s**, median 2.17s, p10 0.76s, p90 8.23s, range 0.37-13.0s |
| Short / long shots | 22.2% under 1s, 27.8% over 4s |
| Shot length by quarter | Q1 2.98s (6), Q2 3.82s (4), Q3 3.7s (6), Q4 4.78s (2) |
| Opening | first cut at 0.867s, 5 cuts in the first 5s |
| Cut types | transition 13, new 2, jump 2 |
| Cuts vs speech | 94.1% on a word start (±0.12s), 5.9% mid-word, 0.0% in a pause or with no speech |
| Camera (share of time) | handheld push/pull 76.4%, push in 13.1%, pull out 9.1%, too short 1.3% |
| Zooms | push rate median 5.99%/s, 0 snap zooms inside shots |
| Face | on screen 8.9%, typical wide, centre x 0.528, eyeline y 0.509 (0 top, 1 bottom) |
| Palette | `#3C2E3C` 20% `#73605F` 18% `#987955` 14% `#E7B381` 13% `#514D85` 12% `#C0BCC0` 10% |
| Look | brightness 0.43, black 0.149, white 0.809, saturation 0.389, warmth +0.126, dark frames 0.4%, light frames 3.9% |
| Speech | 235 words, **220 wpm while talking** (217 overall), talking 98.8% of the time, first word at 0.0s, 13 words in 3s |
| Pace by tenth (wpm) | 213 203 240 213 240 194 222 231 203 213 |
| Pauses | 10.2/min over 0.25s, median 0.26s, 0 over 0.7s, longest 0.38s |
| Sentences | 21 sentences, 11.2 words each, 1 questions |
| Address | you 0.9 / I 0.0 / we 0.0 per 100 words, 0 numbers |
| Loudness | -14.1 LUFS integrated, LRA 2.1 LU, true peak -2.2 dBFS |
| Voice tone | low +8.6 dB, presence -2.0 dB, air -3.0 dB re 1 kHz, crest 9.0 dB |

## Shot list

| # | In | Length | Cut | Camera | Face | Text | Words |
|---|---|---|---|---|---|---|---|
| 1 | 0:00.0 | 0.87s | start | push in | - | - | 4 |
| 2 | 0:00.9 | 2.23s | transition | handheld push/pull | wide 22% | - | 9 |
| 3 | 0:03.1 | 0.37s | new | too short | - | - | 1 |
| 4 | 0:03.5 | 0.50s | transition | too short | - | - | 2 |
| 5 | 0:04.0 | 0.90s | transition | handheld push/pull | - | - | 2 |
| 6 | 0:04.9 | 13.00s | new | handheld push/pull | medium 12% | - | 47 |
| 7 | 0:17.9 | 9.00s | transition | handheld push/pull | wide 11% | - | 31 |
| 8 | 0:26.9 | 2.87s | transition | pull out | wide 27% | - | 11 |
| 9 | 0:29.7 | 2.10s | transition | push in | medium close-up 22% | - | 10 |
| 10 | 0:31.8 | 1.33s | transition | push in | - | - | 4 |
| 11 | 0:33.2 | 7.40s | transition | handheld push/pull | wide 10% | - | 25 |
| 12 | 0:40.6 | 1.37s | transition | handheld push/pull | medium 20% | - | 4 |
| 13 | 0:41.9 | 1.73s | jump | push in | - | - | 7 |
| 14 | 0:43.7 | 2.47s | transition | push in | - | - | 12 |
| 15 | 0:46.1 | 1.33s | transition | handheld push/pull | - | - | 4 |
| 16 | 0:47.5 | 7.90s | transition | handheld push/pull | - | - | 29 |
| 17 | 0:55.4 | 3.07s | jump | pull out | medium 17% | - | 10 |
| 18 | 0:58.4 | 6.50s | transition | handheld push/pull | - | - | 23 |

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
