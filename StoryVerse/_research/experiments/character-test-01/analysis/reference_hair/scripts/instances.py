"""Hair instances: (id, frame stem, face seed (full-res px), style key, view, note).
Seeds were read off the gridded reading aids in _browse/g1..g5.jpg (grid = full-res px)."""

INST = [
    # A: brown side-part cap (REF-01 hero boy)  -- identity hair, do not copy as-is
    ("A1", "REF-01_t00.50", (539, 935), "A", "front", "boy, eyes half shut"),
    ("A2", "REF-01_t03.00", (418, 882), "A", "front", "boy, ring eyes"),
    ("A3", "REF-01_t06.00", (572, 446), "A", "front", "boy, deadpan"),
    ("A4", "REF-01_t10.00", (440, 768), "A", "front", "boy, half lid"),
    ("A5", "REF-01_t20.00", (415, 1164), "A", "front", "boy close-up"),
    ("A6", "REF-01_t38.00", (413, 663), "A", "front", "boy grin"),
    ("A7", "REF-01_t32.00", (379, 1037), "A", "3/4", "boy small, 3/4 left"),
    # B: centre-part swept-back (REF-01 Edison)
    ("B1", "REF-01_t21.00", (441, 1112), "B", "front", "inventor close-up"),
    ("B2", "REF-01_t22.00", (456, 943), "B", "front", "inventor"),
    ("B3", "REF-01_t23.00", (450, 950), "B", "front", "inventor wink"),
    # C: grey receding band with crown notch (REF-03 boss)
    ("C1", "REF-03_t03.00", (300, 800), "C", "front", "boss"),
    ("C2", "REF-03_t04.00", (239, 785), "C", "front", "boss teeth grin"),
    ("C3", "REF-03_t14.00", (423, 908), "C", "front", "boss"),
    ("C4", "REF-03_t16.00", (322, 616), "C", "front", "boss close"),
    ("C5", "REF-03_t30.00", (474, 992), "C", "3/4", "boss peeking, tilted"),
    ("C6", "REF-03_t32.00", (657, 1140), "C", "3/4", "boss close, tilted"),
    ("C7", "REF-03_t52.00", (634, 551), "C", "3/4", "boss extreme close"),
    # D: black swoop cap (REF-03 worker)
    ("D1", "REF-03_t13.00", (818, 969), "D", "3/4", "worker 3/4 right"),
    ("D2", "REF-03_t20.00", (590, 900), "D", "front", "worker close-up"),
    ("D3", "REF-03_t16.50", (640, 1620), "D", "rear", "worker from behind"),
    ("D4", "REF-03_t17.00", (569, 1775), "D", "rear", "worker from behind"),
    # E: brown angular mop (REF-03 teal guy)
    ("E1", "REF-03_t11.00", (523, 916), "E", "front", "teal guy"),
    ("E2", "REF-03_t13.00", (489, 897), "E", "front", "teal guy, phone"),
    ("E3", "REF-03_t34.00", (739, 967), "E", "3/4", "teal guy reclined, tilted"),
    ("E4", "REF-03_t41.00", (318, 964), "E", "front", "teal guy small"),
    # F: dark cap with slanted hairline (REF-03 office extras)
    ("E5", "REF-03_t42.00", (261, 885), "E", "front", "teal guy, purple-lit"),
    ("D5", "REF-03_t42.00", (755, 871), "D", "front", "worker, front"),
    ("F3", "REF-03_t48.00", (872, 967), "F", "front", "extra, black hair"),
    ("F4", "REF-03_t48.00", (133, 1011), "F", "front", "extra with glasses"),
    ("D6", "REF-03_t41.00", (590, 964), "D", "front", "worker small front"),
    # G: pulled-back cap + topknot (REF-04 inventor)
    ("G1", "REF-04_t00.00", (294, 1081), "G", "front", "inventor"),
    ("G2", "REF-04_t04.00", (308, 990), "G", "front", "inventor"),
    ("G3", "REF-04_t44.00", (471, 923), "G", "front", "inventor small"),
    # H: hair under hats (REF-05)
    ("H1", "REF-05_t46.00", (145, 730), "H", "front", "engineer, striped cap"),
    ("H2", "REF-05_t47.00", (339, 755), "H", "3/4", "engineer 3/4"),
    ("H3", "REF-05_t55.00", (565, 366), "H", "front", "engineer front"),
    ("H4", "REF-05_t56.00", (376, 628), "H", "front", "engineer front"),
    ("H5", "REF-05_t37.00", (189, 724), "H", "3/4", "engineer near-side"),
    ("H6", "REF-05_t15.00", (764, 876), "H", "3/4", "bowler boss, grey patch"),
    ("H7", "REF-05_t30.00", (397, 1030), "H", "3/4", "bowler + glasses, dark patch"),
]

# heads cropped by the frame / door or strongly tilted: used visually only, not measured
NOMEASURE = {"C5", "C6", "C7", "F4", "H5", "H6"}
