import numpy as np, cv2
W, H = 540, 960
CAP = (0.655, 0.745)  # caption band (refs burn captions here); masked in BOTH sets for fairness
def load(path, box=None):
    im = cv2.imread(path, cv2.IMREAD_COLOR)[:, :, ::-1]  # RGB
    im = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA)
    if box:
        x0, y0, x1, y1 = box
        im = im[int(y0*H):int(y1*H), int(x0*W):int(x1*W)]
    return im.astype(np.float32) / 255.0
def lum(rgb):  # Rec.709 luma on encoded values
    return rgb[..., 0]*0.2126 + rgb[..., 1]*0.7152 + rgb[..., 2]*0.0722
def hsv(rgb):
    mx = rgb.max(-1); mn = rgb.min(-1)
    s = np.where(mx > 1e-6, (mx - mn) / np.maximum(mx, 1e-6), 0)
    return s, mx
def caption_mask(h, w, full=True):
    m = np.ones((h, w), bool)
    if full: m[int(CAP[0]*h):int(CAP[1]*h)] = False
    return m
def stats(rgb, mask=None):
    h, w, _ = rgb.shape
    if mask is None: mask = np.ones((h, w), bool)
    L = lum(rgb)
    gx = cv2.Sobel(L, cv2.CV_32F, 1, 0, ksize=3) / 4.0
    gy = cv2.Sobel(L, cv2.CV_32F, 0, 1, ksize=3) / 4.0
    g = np.hypot(gx, gy)
    # erode mask so the caption band borders are not counted as edges
    em = cv2.erode(mask.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
    edge_strong = float((g[em] > 0.15).mean())
    edge_any = float((g[em] > 0.05).mean())
    hp = L - cv2.GaussianBlur(L, (0, 0), 2.0)
    hf = float(np.abs(hp[em]).mean() * 100)          # mean |high-pass| in % of full scale
    q = (np.clip(rgb, 0, 0.9999) * 16).astype(np.int32)
    idx = (q[..., 0] * 256 + q[..., 1] * 16 + q[..., 2])[mask]
    hist = np.bincount(idx, minlength=4096).astype(np.float64); p = hist / hist.sum()
    nz = p[p > 0]
    ent = float(-(nz * np.log2(nz)).sum())
    ncol = int((p >= 0.0005).sum())
    s, v = hsv(rgb)
    sm, vm = s[mask], v[mask]
    Lm = L[mask]
    out = dict(edge_strong=edge_strong, edge_any=edge_any, hf=hf, colours=ncol, entropy=ent,
               sat_mean=float(sm.mean()), sat_std=float(sm.std()), val_mean=float(vm.mean()), val_std=float(vm.std()),
               L_p5=float(np.percentile(Lm, 5)), L_p95=float(np.percentile(Lm, 95)), L_rms=float(Lm.std()))
    # thirds (haze / depth gradient): top vs bottom third of the analysed region
    t = h // 3
    for name, sl in (("top", slice(0, t)), ("mid", slice(t, 2*t)), ("bot", slice(2*t, h))):
        mm = mask[sl]
        out[f"sat_{name}"] = float(s[sl][mm].mean()) if mm.any() else float("nan")
        out[f"rms_{name}"] = float(L[sl][mm].std()) if mm.any() else float("nan")
        out[f"edge_{name}"] = float((g[sl][em[sl]] > 0.15).mean()) if em[sl].any() else float("nan")
    return out
def labmean(rgb):
    lab = cv2.cvtColor((rgb*255).astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)
    L = lab[..., 0] * 100 / 255; a = lab[..., 1] - 128; b = lab[..., 2] - 128
    return np.array([L.mean(), a.mean(), b.mean()])
def periodicity(rgb, rmin=6):
    """max normalised autocorrelation of the high-passed luminance outside a central radius:
    ~1 = perfectly repeating pattern, ~0 = no repetition. Region should be one material."""
    L = lum(rgb); hp = L - cv2.GaussianBlur(L, (0, 0), 3.0); hp -= hp.mean()
    F = np.fft.fft2(hp); ac = np.real(np.fft.ifft2(F * np.conj(F))); ac /= ac[0, 0] + 1e-9
    ac = np.fft.fftshift(ac); h, w = ac.shape; yy, xx = np.mgrid[:h, :w]
    r = np.hypot(yy - h//2, xx - w//2)
    sel = (r > rmin) & (r < min(h, w) * 0.45)
    return float(ac[sel].max())
