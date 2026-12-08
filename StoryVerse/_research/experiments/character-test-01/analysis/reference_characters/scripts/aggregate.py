"""Merge per-instance measurements into metrics/character_metrics.csv and compute group statistics
(REF vs V2) into metrics/summary_stats.json. Exclusion rules are explicit and printed.
Usage: python aggregate.py <metrics_dir>
"""
import json, os, sys, csv
import numpy as np

md = sys.argv[1]
M = {r['id']: r for r in json.load(open(os.path.join(md, 'char_measures.json')))}
D = {r['id']: r for r in json.load(open(os.path.join(md, 'detail_metrics.json')))}
S = {s['id']: s for s in json.load(open(os.path.join(md, 'specs.json')))}
ROBE = {'R4_f01320_walker', 'R4_f00840_bluerobe'}           # legs hidden by robe
FORESHORT = {'R5_f01650_worker'}                             # low close camera, strong perspective
rows = []
for k, r in sorted(M.items()):
    d = D.get(k, {})
    legs = [l['over_HW'] for l in r.get('limbs', []) if l['kind'].startswith('leg') and l['over_HW']]
    arms = [l['over_HW'] for l in r.get('limbs', []) if l['kind'].startswith('arm') and l['over_HW']]
    ol_ok = r.get('outline_over_HW') if (r['head_w'] >= 180 and (r.get('outline_valid_n') or 0) >= 6) else None
    row = {
        'id': k, 'group': 'V2' if r['ref'] == 'V2' else 'REF', 'video': r['ref'], 'frame': r['frame'], 'view': r.get('view'),
        'kind': r.get('kind'), 'hat_or_round_head_assumed': bool(S[k].get('round_head')),
        'head_w_px': r['head_w'], 'head_h_px': r['head_h'], 'head_h_over_w': r['head_aspect_h_over_w'],
        'total_h_px': r.get('total_h'), 'heads_tall': r.get('heads_tall'), 'head_over_height': r.get('head_to_height'),
        'height_in_head_widths': round(r['total_h'] / r['head_w'], 2) if r.get('total_h') else None,
        'torso_w_over_HW': r.get('torso_wmax_over_HW'), 'torso_h_over_HW': r.get('torso_h_over_HW'),
        'shoulder_over_HW': r.get('shoulder_over_HW'),
        'leg_over_TH': (r.get('leg_over_TH') if k not in ROBE else None),
        'leg_thick_over_HW': round(float(np.median(legs)), 4) if legs else None,
        'arm_thick_over_HW': round(float(np.median(arms)), 4) if arms else None,
        'outline_px': r.get('outline_px') if ol_ok else None, 'outline_over_HW': ol_ok,
        'sil_solidity': r.get('sil_solidity'), 'sil_P2_over_A': r.get('sil_compactness_P2_over_A'),
        'sil_poly_vertices': r.get('sil_poly_vertices'),
        'face_lum_p5_p95': d.get('face_lum_p5_p95'), 'face_grad_dir_deg': d.get('face_grad_dir_deg'),
        'face_grad_L_per_HW': d.get('face_grad_L_per_HW'),
        'torso_edge_density': d.get('torso_edge_density'), 'torso_colours': d.get('torso_colours_ge3pct'),
        'torso_lum_spread': d.get('torso_lum_spread'),
        'flags': ';'.join(x for x in ['robe' if k in ROBE else '', 'foreshortened' if k in FORESHORT else '',
                                      'round-head-assumed' if S[k].get('round_head') else '', S[k].get('notes', '')] if x),
    }
    rows.append(row)
with open(os.path.join(md, 'character_metrics.csv'), 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)

def stats(vals):
    v = np.array([x for x in vals if x is not None], float)
    if len(v) == 0:
        return None
    return {'n': int(len(v)), 'median': round(float(np.median(v)), 3), 'p25': round(float(np.percentile(v, 25)), 3),
            'p75': round(float(np.percentile(v, 75)), 3), 'min': round(float(v.min()), 3), 'max': round(float(v.max()), 3)}

keys = ['heads_tall', 'head_over_height', 'height_in_head_widths', 'head_h_over_w', 'torso_w_over_HW', 'torso_h_over_HW',
        'leg_over_TH', 'leg_thick_over_HW', 'arm_thick_over_HW', 'outline_over_HW', 'outline_px', 'sil_solidity', 'sil_P2_over_A',
        'face_lum_p5_p95', 'face_grad_dir_deg', 'torso_edge_density', 'torso_colours', 'torso_lum_spread']
out = {}
for g in ('REF', 'V2'):
    G = [r for r in rows if r['group'] == g]
    out[g] = {k: stats([r[k] for r in G]) for k in keys}
    # heads_tall without the foreshortened close-up
    out[g]['heads_tall_excl_foreshortened'] = stats([r['heads_tall'] for r in G if 'foreshortened' not in r['flags']])
    out[g]['torso_h_over_HW_excl_robes'] = stats([r['torso_h_over_HW'] for r in G if 'robe' not in r['flags']])
    out[g]['torso_edge_density_no_props'] = stats([r['torso_edge_density'] for r in G if 'prop crosses' not in r['flags']])
    out[g]['torso_edge_density_no_props_excl_REF01'] = stats([r['torso_edge_density'] for r in G if 'prop crosses' not in r['flags'] and r['video'] != 'REF-01'])
    out[g]['n_instances'] = len(G)
# height variation between characters within a shot (REF-02 f720 pair, V2 f510 pair) using totals scaled to same depth is
# not possible; report the spread of heads_tall instead.
json.dump(out, open(os.path.join(md, 'summary_stats.json'), 'w'), indent=1)
for g in out:
    print(g, out[g]['n_instances'])
    for k, v in out[g].items():
        if isinstance(v, dict):
            print('  ', k, v)
