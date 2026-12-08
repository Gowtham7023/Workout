# V3 story integration check (scripts/story_check.ts)

Camera cuts inside shots (tracking restarts): 93, 152, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254, 255, 256, 257, 258, 259, 260, 261, 262, 263, 264, 265, 266, 267, 268, 269, 270, 271, 272, 273, 274, 275, 276, 277, 278, 279, 280, 281, 282, 283, 331, 368, 432, 458, 521, 571, 632, 717, 754, 793, 853, 899, 945, 1062, 1117, 1202, 1269, 1355, 1437, 1502, 1503, 1504, 1505, 1506, 1507, 1508, 1509, 1510, 1511, 1512, 1513, 1532, 1611, 1743, 1838, 1954, 2001, 2049, 2050, 2051, 2052, 2053, 2054, 2055, 2056, 2057, 2058, 2059, 2060, 2061, 2062, 2063, 2064, 2065, 2066, 2067, 2068, 2069, 2070, 2071, 2072, 2073, 2074, 2075, 2076, 2077, 2078, 2079, 2080.

Frames sampled: 2085 (every frame, story cameras). Staged character instances: 40. Distinct story characters: 23.

- Characters without a kit definition (R1 / V2 fallbacks): **none**
- V2 card characters left in the stage: **none**
- Identity changes of a staged id inside a shot: **none**
- Staged keys mapped to more than one definition across the story: **none**
- Cast definitions failing checkDef: **none**

| shot:id | kit def | frames | staged cuts | planted-foot slide max mm | slide mean mm | lowest sole vs ground mm | bone drift mm | max joint accel mm/f² (frame) |
|---|---|---|---|---|---|---|---|---|
| 1:jen | ws_jensen | 190 | 0 | 5.85 | 0.192 | 0.0 | 0.00 | 6.7 (f160) |
| 3:uncle | ws_uncle | 149 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 57.9 (f378) |
| 3:jen | ws_jensen | 149 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f316) |
| 3:bro | ws_brother | 149 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f351) |
| 4:uncle | ws_uncle | 89 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f488) |
| 4:jen | ws_jensen | 89 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f470) |
| 4:bro | ws_brother | 89 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f505) |
| 4:tough0 | ws_tough0 | 63 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f518) |
| 4:tough1 | ws_tough1 | 63 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f502) |
| 4:tough2 | ws_tough2 | 63 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f485) |
| 4:tough3 | ws_tough3 | 63 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f469) |
| 4:tough4 | ws_tough4 | 63 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f504) |
| 4:head | ws_headmaster | 63 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f471) |
| 5:tough0 | ws_tough0 | 111 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 48.0 (f569) |
| 5:tough1 | ws_tough1 | 111 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 43.8 (f543) |
| 5:tough2 | ws_tough2 | 111 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 57.3 (f549) |
| 5:tough3 | ws_tough3 | 111 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 50.8 (f568) |
| 6:jen | ws_jensen | 85 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f673) |
| 7:jen | ws_jensen | 182 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 67.7 (f776) |
| 7:bully0 | ws_tough1 | 182 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 74.6 (f804) |
| 7:bully1 | ws_tough2 | 182 | 0 | 0.18 | 0.005 | 0.0 | 0.00 | 76.9 (f801) |
| 7:bully2 | ws_tough3 | 182 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 56.7 (f803) |
| 7:bully3 | ws_tough4 | 182 | 0 | 0.13 | 0.004 | 0.0 | 0.00 | 86.7 (f809) |
| 8:jen | ws_jensen | 218 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f930) |
| 8:roomie | ws_roomie | 218 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.2 (f1007) |
| 9:jen | ws_jensen | 238 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 159.9 (f1280) |
| 9:roomie | ws_roomie | 238 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 27.9 (f1159) |
| 10:jen | ws_jensen | 82 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 16.3 (f1430) |
| 11:jen | ws_jensen | 95 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f1439) |
| 11:bro | ws_brother | 95 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f1524) |
| 11:dad | ws_dad | 54 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 243.9 (f1487) |
| 11:mom | ws_mom | 54 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 245.4 (f1487) |
| 12:teen | ws_diner_teen | 79 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f1563) |
| 13:p1 | ws_pal1 | 227 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f1786) |
| 13:j93 | ws_jensen_1993 | 227 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f1700) |
| 13:p2 | ws_pal2 | 227 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 0.1 (f1668) |
| 14:girl0 | ws_girl0 | 163 | 0 | 0.07 | 0.073 | 0.0 | 0.00 | 41.2 (f1858) |
| 14:girl1 | ws_girl1 | 140 | 0 | 0.07 | 0.073 | 0.0 | 0.00 | 39.9 (f1961) |
| 14:girl2 | ws_girl2 | 87 | 0 | 0.07 | 0.073 | 0.0 | 0.00 | 41.7 (f1845) |
| 14:jen | ws_jensen | 95 | 0 | 0.00 | 0.000 | 0.0 | 0.00 | 15.5 (f2044) |

Shot 7 Jensen is measured against the deck surface under each foot (surface-aware). Ground contact excludes shot 10 (push-ups: hands and toes on the floor by design). Sole = lowest of toe, heel and ankle minus ankle height.
