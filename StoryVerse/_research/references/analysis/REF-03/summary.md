# Measurements: REF-03

file ·  · views None · likes None · comments None

## Hard numbers

| Metric | Measured |
|---|---|
| Format | 1080x1920 (9:16), 30.0 fps (real ~29.8), 60.6s |
| Shots / cuts | 23 shots, 22 cuts, **21.8 cuts/min** |
| Shot length | mean **2.63s**, median 2.4s, p10 0.78s, p90 4.79s, range 0.1-6.49s |
| Short / long shots | 21.7% under 1s, 26.1% over 4s |
| Shot length by quarter | Q1 2.02s (8), Q2 2.16s (8), Q3 3.56s (4), Q4 4.31s (3) |
| Opening | first cut at 0.167s, 5 cuts in the first 5s |
| Cut types | transition 16, new 4, jump 1, punch 1 |
| Punch-in scales | x0.90 |
| Cuts vs speech | 86.4% on a word start (±0.12s), 9.1% mid-word, 4.5% in a pause or with no speech |
| Split-layout changes | top half alone 0x, bottom half alone 4x |
| Camera (share of time) | handheld push/pull 83.1%, snap zoom 9.1%, push in 6.1%, untracked 1.3%, too short 0.4% |
| Zooms | push rate median 15.73%/s, 15 snap zooms inside shots |
| Face | on screen 13.6%, typical medium, centre x 0.568, eyeline y 0.448 (0 top, 1 bottom) |
| Palette | `#DCD2CD` 22% `#8792B5` 18% `#4554A0` 12% `#2238B5` 12% `#72AE83` 12% `#383241` 11% |
| Look | brightness 0.52, black 0.147, white 0.812, saturation 0.388, warmth -0.129, dark frames 0.4%, light frames 14.5% |
| Speech | 224 words, **231 wpm while talking** (222 overall), talking 96.1% of the time, first word at 0.0s, 10 words in 3s |
| Pace by tenth (wpm) | 198 238 218 188 218 277 257 218 218 188 |
| Pauses | 6.9/min over 0.25s, median 0.32s, 0 over 0.7s, longest 0.46s |
| Sentences | 17 sentences, 13.2 words each, 1 questions |
| Address | you 8.9 / I 0.4 / we 0.0 per 100 words, 1 numbers |
| Loudness | -14.1 LUFS integrated, LRA 1.8 LU, true peak -2.1 dBFS |
| Voice tone | low +9.4 dB, presence -1.0 dB, air -1.5 dB re 1 kHz, crest 9.1 dB |

## Shot list

| # | In | Length | Cut | Camera | Face | Text | Words |
|---|---|---|---|---|---|---|---|
| 1 | 0:00.0 | 0.17s | start | too short | - | - | 1 |
| 2 | 0:00.2 | 1.07s | transition | handheld push/pull | medium close-up 25% | - | 3 |
| 3 | 0:01.2 | 0.10s | new | too short | - | - | 0 |
| 4 | 0:01.3 | 0.83s | new | handheld push/pull | - | - | 3 |
| 5 | 0:02.2 | 2.50s | jump | handheld push/pull | close-up 10% | - | 6 |
| 6 | 0:04.7 | 4.87s | transition | handheld push/pull | medium close-up 5% | - | 20 |
| 7 | 0:09.5 | 4.30s | transition | handheld push/pull | medium 12% | - | 19 |
| 8 | 0:13.8 | 2.33s | transition | push in | close-up 22% | - | 7 |
| 9 | 0:16.2 | 1.37s | transition | snap zoom | medium 33% | - | 5 |
| 10 | 0:17.5 | 1.73s | transition | snap zoom | - | - | 6 |
| 11 | 0:19.3 | 0.87s | transition | handheld push/pull | - | - | 3 |
| 12 | 0:20.1 | 1.37s | transition | push in | - | - | 3 |
| 13 | 0:21.5 | 4.23s | transition | handheld push/pull | wide 12% | - | 14 |
| 14 | 0:25.7 | 3.07s | new | handheld push/pull | - | - | 11 |
| 15 | 0:28.8 | 0.77s | transition | untracked | - | - | 3 |
| 16 | 0:29.6 | 3.87s | new | handheld push/pull | medium 7% | - | 17 |
| 17 | 0:33.4 | 3.03s | transition | handheld push/pull | medium 42% | - | 14 |
| 18 | 0:36.5 | 6.23s | transition | handheld push/pull | medium 32% | - | 27 |
| 19 | 0:42.7 | 2.57s | transition | handheld push/pull | - | - | 9 |
| 20 | 0:45.3 | 2.40s | transition | snap zoom | - | - | 9 |
| 21 | 0:47.7 | 1.93s | transition | handheld push/pull | - | - | 9 |
| 22 | 0:49.6 | 4.50s | punch x0.90 | handheld push/pull | medium close-up 11% | - | 15 |
| 23 | 0:54.1 | 6.49s | transition | handheld push/pull | wide 24% | - | 20 |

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
