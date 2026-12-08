"""Build normalised construction metrics (numbers only) for the blank base from n020 measurements,
and draw an annotated measurement image.
Usage: python build_spec.py <reference_kit_dir>
Reads measure/n020_raw.json, measure/n020_head_contour.json, measure/n020_face.json,
       measure/n020_colors.json, measure/n020_head_shade_band.json, measure/n122_raw.json, measure/n125_raw.json
Writes metrics/reference_kit_metrics.json and annotated/n020_measurements.png
Coordinate system: units = HW (outer head width incl. outline). x = 0 on the body axis
(head-fill centroid x), +x = character's left side on screen right; y = 0 at the top of the head
outline, +y down. TOT = total height (head top to sole).
"""
import sys, os, json, math
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

R = sys.argv[1]
J = lambda p: json.load(open(os.path.join(R, p)))
raw = J('measure/n020_raw.json'); hc = J('measure/n020_head_contour.json')
face = J('measure/n020_face.json'); col = J('measure/n020_colors.json')
band = J('measure/n020_head_shade_band.json')
HW = raw['head']['outer_width_px']; TOP = raw['char_bbox'][1]; BOT = raw['char_bbox'][3]; TOT = BOT - TOP + 1
AX = raw['head']['centroid_inner'][0]
def N(x, y): return [round((x - AX) / HW, 3), round((y - TOP) / HW, 3)]

# head contour re-based on body axis
ox, oy, ow, oh = hc['outer_bbox_px']
ocx, ocy = ox + ow / 2, oy + oh / 2
def rebase(pts): return [[round(p[0] + (ocx - AX) / HW, 3), round(p[1] + (ocy - TOP) / HW, 3)] for p in pts]
head = dict(
    outer_points16=rebase(hc['outer_points_HW']), fill_points16=rebase(hc['fill_points_HW']),
    outer_points32=rebase(hc['outer_points_32_HW']), fill_points32=rebase(hc['fill_points_32_HW']),
    point_order='angle 0,22.5,...,337.5 deg from outer-bbox centre; 0 = +x, 90 = +y (down)',
    outer_width_HW=1.0, outer_height_HW=round(raw['head']['outer_height_px'] / HW, 3),
    fill_width_HW=round(raw['head']['inner_width_px'] / HW, 3), fill_height_HW=round(raw['head']['inner_height_px'] / HW, 3),
    widest_at_frac_of_head_height=round(raw['head']['widest_row_frac_from_top'], 3),
    head_height_over_TOT=round(raw['head']['outer_height_px'] / TOT, 3), HW_over_TOT=round(HW / TOT, 3),
    fill_fourier=hc['fill_fourier'],
    ellipse_deviation_HW_by_angle={int(a): round(v, 3) for a, v in raw['head']['ellipse_deviation_by_angle_HW'][::3]},
    outline_px_by_angle=raw['head']['outline_thickness_by_angle_px'],
)
th = {int(k): v / HW for k, v in raw['head']['outline_thickness_by_angle_px'].items() if v < 60 and v > 3}
head['outline_HW'] = dict(min=round(min(th.values()), 3), max=round(max(th.values()), 3),
                          thick_side_angles='0-50 deg (screen right / lower right)', thin_side_angles='150-300 deg (left, top)',
                          model='t(theta) = 0.019 + 0.064 * max(0, cos(theta - 25deg))^1.0 HW (fit by eye to measured values)')
# torso
rows = {int(k): v for k, v in raw['torso']['rows'].items()}
y0, y1 = raw['torso']['fill_top'], raw['torso']['fill_bottom']
hb = raw['head']['bottom_px']
tpts_L, tpts_R = [], []
for v in [0.0, 0.05, 0.15, 0.3, 0.45, 0.6, 0.72, 0.8, 0.88, 0.94, 0.98, 1.0]:
    y = int(round(hb + v * (y1 - hb)))
    y = min(max(y, min(rows)), max(rows))
    x0, x1 = rows[y]
    tpts_L.append(N(x0, y)); tpts_R.append(N(x1, y))
torso_front = tpts_R + tpts_L[::-1]
widths = {round((y - hb) / (y1 - hb), 2): round((rows[y][1] - rows[y][0] + 1) / HW, 3) for y in range(hb, y1 + 1, 16) if y in rows}
torso = dict(front_fill_polygon=torso_front, note='fill edge (inside outline); top section is hidden behind the head; y from head top',
             visible_top_y_HW=round((hb - TOP) / HW, 3), fill_bottom_y_HW=round((y1 - TOP) / HW, 3),
             outer_bottom_y_HW=round((raw['torso']['bottom_outer'] - TOP) / HW, 3),
             fill_width_HW_by_v=widths, max_fill_width_HW=round(max(r[1] - r[0] + 1 for r in rows.values()) / HW, 3),
             outline_HW=dict(left=round(6 / HW, 3), right=round(15 / HW, 3), bottom=round(raw['torso']['outline_bottom_px'] / HW, 3)),
             visible_height_over_TOT=round((raw['torso']['bottom_outer'] - hb) / TOT, 3))
# limbs (manually transcribed from the outline-run table printed in measure step; px in n020)
armL = [(436, 940), (424, 960), (398, 1000), (375, 1050), (360, 1100), (355, 1150), (355, 1180), (359, 1210)]
armR = [(643, 940), (655, 960), (690, 1020), (704, 1050), (719, 1100), (725, 1150), (724, 1180), (720, 1210)]
legL = [(497, 1272), (488, 1347), (482, 1422), (479, 1497), (477, 1542)]
legR = [(581, 1272), (590, 1347), (596, 1422), (598, 1497), (599, 1542)]
limbs = dict(
    arm_centreline_left=[N(*p) for p in armL], arm_centreline_right=[N(*p) for p in armR],
    arm_stroke_HW=round(17 / HW, 3), arm_length_over_TOT=round(sum(math.dist(armL[i], armL[i + 1]) for i in range(len(armL) - 1)) / TOT, 3),
    hand_center_left=N(363, 1238), hand_center_right=N(715, 1238), hand_size_HW=[round(47 / HW, 3), round(42 / HW, 3)],
    leg_centreline_left=[N(*p) for p in legL], leg_centreline_right=[N(*p) for p in legR],
    leg_stroke_HW=round(17 / HW, 3), leg_length_over_TOT=round((BOT - raw['torso']['bottom_outer']) / TOT, 3),
    leg_spacing_hip_HW=round((581 - 497) / HW, 3), leg_spacing_ankle_HW=round((599 - 477) / HW, 3),
    foot=dict(length_HW=round(44 / HW, 3), thickness_HW=round(20 / HW, 3), direction='outward, toe angled ~25 deg below horizontal', colour='same ink as legs'),
)
# face (convert fill-HW units to outer HW; y from head top)
fb = face['head_fill_bbox']; s = fb[2] / HW
def fpos(f):
    bx, by, bw, bh = f['bbox_px']
    cx = bx + bw / 2; cy = by + bh / 2
    return dict(centre=N(cx, cy), size_HW=[round(bw / HW, 3), round(bh / HW, 3)], rgb=f['mean_rgb'])
fe = face['features']
names = {}
for f in fe:
    cx = f['bbox_px'][0] + f['bbox_px'][2] / 2; cy = f['bbox_px'][1]
    if f['area_px'] < 500: names['mouth'] = fpos(f)
    elif f['bbox_px'][3] < 25: names['brow_screenleft' if cx < AX else 'brow_screenright'] = fpos(f)
    else: names['eye_screenleft' if cx < AX else 'eye_screenright'] = fpos(f)
names['eye_parts'] = dict(lid_bar_width_HW=round(66 / HW, 3), lid_bar_thickness_HW=round(6 / HW, 3), lid_top_dome_HW=round(4 / HW, 3),
                          pupil_width_HW=round(34 / HW, 3), pupil_depth_below_lid_HW=round(21 / HW, 3), pupil_shape='half-ellipse hanging from lid, narrowing to a rounded point')
names['brow_parts'] = dict(length_HW=round(61 / HW, 3), max_thickness_HW=round(17 / HW, 3), shape='tapered lens; screen-right brow raised 0.038 HW and tilted (skeptical)')
names['mouth_parts'] = dict(width_HW=round(40 / HW, 3), height_HW=round(11 / HW, 3), shape='lens, flat bottom, convex top')
names['ink_rgb'] = [36, 25, 29]
shade = dict(
    head=dict(base='#FFFFFF', shade_edge_rgb=[203, 199, 205], shade_edge_hex='#CBC7CD',
              crescent_width_HW_by_angle={a: w for a, w, _ in band[::3]},
              model='crescent = head minus head offset by (-0.165, -0.117) HW (light from upper-left); soft ramp over ~0.12 HW then flat',
              row_through_centre=col['head_row_through_centre']),
    torso=dict(flat_rgb=[203, 207, 218], flat_hex='#CBCFDA', right_edge_rgb=[144, 149, 168], right_edge_hex='#9095A8',
               rim_highlight_rgb=[220, 224, 233], rim_highlight_hex='#DCE0E9', rim_width_u=0.04,
               model='flat from u=0.05 to 0.45, then linear to right edge (u = 0 left fill edge .. 1 right)',
               rows=col['torso_rows']),
    outline_rgb=dict(head=[39, 26, 35], torso=[41, 26, 33], limbs=[41, 26, 33], hex='#29191F (approx; JPEG noise +/-4)'),
)
variants = {}
for n in ('122', '125'):
    d = J(f'measure/n{n}_raw.json'); hw = d['head']['outer_width_px']; t = d['total_height_px']
    rr = {int(k): v for k, v in d['torso']['rows'].items()}
    variants[n] = dict(HW_over_standard=round(hw / HW, 3), TOT_over_standard=round(t / TOT, 3),
                       head_H_over_W=round(d['head']['outer_height_px'] / hw, 3),
                       torso_max_fill_width_over_standard_HW=round(max(v[1] - v[0] + 1 for v in rr.values()) / HW, 3))
out = dict(source='frames_every5/n020.jpg (0.67 s), blank base, front; cross-checked on 01_primary_base_reference.png',
           px=dict(HW=HW, TOT=TOT, axis_x=AX, head_top=TOP, sole=BOT),
           TOT_in_HW=round(TOT / HW, 3), head=head, torso=torso, limbs=limbs, face=names, shading=shade,
           body_variants=dict(n122_thin=variants['122'], n125_wide=variants['125']),
           idle_bob=dict(amplitude_px_peak_to_peak=16, amplitude_TOT=round(16 / TOT, 4), period_frames=37.5, period_s=1.25,
                         note='whole figure translates vertically, sinusoidal; height constant within 0.6%'))
os.makedirs(os.path.join(R, 'metrics'), exist_ok=True)
json.dump(out, open(os.path.join(R, 'metrics', 'reference_kit_metrics.json'), 'w'), indent=1)

# ---------- annotated image ----------
im = Image.open(os.path.join(R, 'frames_every5', 'n020.jpg')).convert('RGB')
im = Image.fromarray((np.asarray(im) * 0.55).astype(np.uint8))
dr = ImageDraw.Draw(im)
try: font = ImageFont.truetype('arial.ttf', 18)
except Exception: font = ImageFont.load_default()
P = lambda p: (AX + p[0] * HW, TOP + p[1] * HW)
pts = [P(p) for p in head['outer_points16']]
dr.line(pts + [pts[0]], fill=(255, 220, 0), width=2)
for i, p in enumerate(pts): dr.ellipse([p[0] - 5, p[1] - 5, p[0] + 5, p[1] + 5], fill=(255, 220, 0)); dr.text((p[0] + 6, p[1] - 8), str(i), fill=(255, 255, 0), font=font)
fp = [P(p) for p in head['fill_points16']]
dr.line(fp + [fp[0]], fill=(0, 220, 255), width=1)
tp = [P(p) for p in torso['front_fill_polygon']]
dr.line(tp + [tp[0]], fill=(255, 120, 0), width=2)
for k in ('arm_centreline_left', 'arm_centreline_right', 'leg_centreline_left', 'leg_centreline_right'):
    q = [P(p) for p in limbs[k]]; dr.line(q, fill=(0, 255, 120), width=2)
for k in ('hand_center_left', 'hand_center_right'):
    c = P(limbs[k]); rr = 23.5; dr.ellipse([c[0] - rr, c[1] - rr * 0.9, c[0] + rr, c[1] + rr * 0.9], outline=(0, 255, 120), width=2)
X0 = 790
def hl(y, txt):
    dr.line([(300, y), (X0, y)], fill=(255, 255, 255), width=1); dr.text((X0 + 6, y - 10), txt, fill=(255, 255, 255), font=font)
hl(TOP, f'head top  y=0')
hl(raw['head']['bottom_px'], f'head bottom {head["outer_height_px" if False else "outer_height_HW"]:.3f} HW = {head["head_height_over_TOT"]:.3f} TOT')
hl(raw['torso']['bottom_outer'], f'torso bottom {(raw["torso"]["bottom_outer"]-TOP)/TOT:.3f} TOT')
hl(BOT, f'sole  TOT={TOT/HW:.3f} HW')
wy = int(TOP + raw['head']['widest_row_frac_from_top'] * raw['head']['outer_height_px'])
dr.line([(AX - HW / 2 + (ocx - AX), wy), (AX + HW / 2 + (ocx - AX), wy)], fill=(255, 60, 60), width=2)
dr.text((300, wy - 30), 'HW (outer) widest at 0.39 head-H', fill=(255, 90, 90), font=font)
dr.text((760, 700), 'outline 0.06-0.085 HW\n(shadow side)', fill=(255, 200, 200), font=font)
dr.text((180, 760), 'outline\n0.02 HW', fill=(255, 200, 200), font=font)
dr.text((180, 1100), f'arm {limbs["arm_stroke_HW"]} HW', fill=(120, 255, 160), font=font)
dr.text((620, 1420), f'leg {limbs["leg_stroke_HW"]} HW', fill=(120, 255, 160), font=font)
crop = im.crop((150, 600, 1060, 1600))
os.makedirs(os.path.join(R, 'annotated'), exist_ok=True)
crop.save(os.path.join(R, 'annotated', 'n020_measurements.png'))
print(json.dumps({k: out[k] for k in ('TOT_in_HW', 'body_variants', 'idle_bob')}, indent=1))
print('head', {k: head[k] for k in ('outer_points16', 'fill_points16', 'outer_height_HW', 'head_height_over_TOT', 'HW_over_TOT', 'outline_HW')})
print('torso', json.dumps(torso, indent=None)[:1800])
print('limbs', json.dumps(limbs)[:1500])
print('face', json.dumps(names)[:1500])
