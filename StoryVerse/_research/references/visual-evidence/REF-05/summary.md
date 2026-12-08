# Measurements: REF-05

file ·  · views None · likes None · comments None

## Hard numbers

| Metric | Measured |
|---|---|
| Format | 1080x1920 (9:16), 30.0 fps (real ~29.7), 65.3s |
| Shots / cuts | 7 shots, 6 cuts, **5.5 cuts/min** |
| Shot length | mean **9.32s**, median 3.93s, p10 0.55s, p90 22.71s, range 0.23-32.37s |
| Short / long shots | 28.6% under 1s, 42.9% over 4s |
| Shot length by quarter | Q1 14.69s (3), Q2 Nones (0), Q3 10.1s (2), Q4 0.5s (2) |
| Opening | first cut at 3.767s, 1 cuts in the first 5s |
| Cut types | new 4, transition 2 |
| Cuts vs speech | 100.0% on a word start (±0.12s), 0.0% mid-word, 0.0% in a pause or with no speech |
| Split-layout changes | top half alone 1x, bottom half alone 7x |
| Camera (share of time) | handheld push/pull 98.5%, snap zoom 1.2%, too short 0.4% |
| Zooms | push rate median None%/s, 3 snap zooms inside shots |
| Face | on screen 11.9%, typical medium close-up, centre x 0.516, eyeline y 0.42 (0 top, 1 bottom) |
| Palette | `#97736D` 18% `#3F2C3E` 18% `#763236` 14% `#7C98D3` 14% `#D3CBC7` 12% `#C54E2D` 10% |
| Look | brightness 0.438, black 0.141, white 0.793, saturation 0.46, warmth +0.105, dark frames 6.9%, light frames 2.3% |
| Speech | 220 words, **206 wpm while talking** (202 overall), talking 98.3% of the time, first word at 0.0s, 10 words in 3s |
| Pace by tenth (wpm) | 202 211 202 193 221 175 211 202 211 193 |
| Pauses | 6.4/min over 0.25s, median 0.28s, 0 over 0.7s, longest 0.32s |
| Sentences | 18 sentences, 12.2 words each, 1 questions |
| Address | you 2.7 / I 0.5 / we 0.0 per 100 words, 1 numbers |
| Loudness | -14.1 LUFS integrated, LRA 3.2 LU, true peak -2.2 dBFS |
| Voice tone | low +9.3 dB, presence -0.4 dB, air -1.3 dB re 1 kHz, crest 9.3 dB |

## Shot list

| # | In | Length | Cut | Camera | Face | Text | Words |
|---|---|---|---|---|---|---|---|
| 1 | 0:00.0 | 3.77s | start | handheld push/pull | medium close-up 12% | - | 12 |
| 2 | 0:03.8 | 7.93s | new | handheld push/pull | medium 3% | - | 27 |
| 3 | 0:11.7 | 32.37s | transition | handheld push/pull | medium close-up 14% | - | 110 |
| 4 | 0:44.1 | 3.93s | new | handheld push/pull | medium close-up 53% | - | 14 |
| 5 | 0:48.0 | 16.27s | transition | handheld push/pull | medium close-up 3% | - | 54 |
| 6 | 1:04.3 | 0.23s | new | too short | - | - | 1 |
| 7 | 1:04.5 | 0.76s | new | snap zoom | - | - | 2 |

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
