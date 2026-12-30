"""Spinal cord two-photon imaging (J Headache Pain 2026) and graph network for EEG (IEEE TNSRE 2022)."""
from kit import *
from matplotlib.collections import LineCollection
from matplotlib.patches import Circle, Ellipse, Rectangle

OUT = sys.argv[1]; STILL = sys.argv[2] == "still"
AIR, PINCH, ICE = ORANGE, RED, BLUE


# ------------------------------------------------------------------------------------------ mouse from the side, spinal cord
def side_mouse(px=(230, 420)):
    """Shaded mouse seen from the side, nose to the right (RGBA)."""
    H_, W_ = px; Y, X = np.mgrid[0:H_, 0:W_].astype(float); h = np.zeros(px)
    C = np.array([(95, 150, 44), (130, 138, 56), (175, 134, 60), (220, 138, 54), (262, 142, 44), (300, 146, 38), (330, 152, 30), (356, 160, 19), (376, 166, 9)], float); t = np.linspace(0, 8, 90); P = np.c_[[np.interp(t, range(9), C[:, i]) for i in range(3)]].T
    for x, y, r in P: h = np.maximum(h, np.sqrt(np.clip(r ** 2 - (X - x) ** 2 - (Y - y) ** 2, 0, None)))
    legs = np.zeros(px)
    for x, y, a, b in ((112, 194, 26, 9), (268, 192, 20, 7), (100, 178, 24, 20), (262, 176, 12, 20)): legs = np.maximum(legs, 22 * np.sqrt(np.clip(1 - ((X - x) / a) ** 2 - ((Y - y) / b) ** 2, 0, None)))
    u = np.linspace(0, 1, 80); tx, ty = 62 - 52 * u, 160 + 38 * np.sin(u * 1.9); tail = np.min((X[..., None] - tx) ** 2 + (Y[..., None] - ty) ** 2 - (5 - 3 * u) ** 2, -1) < 0
    m = (h > 0) | (legs > 0); z = gaussian_filter(np.maximum(h, legs), 1.4); gy, gx = np.gradient(z); lam = np.clip(.80 - .20 * gx - .30 * gy * -1 * -1, .35, 1.08); g = np.where(m, lam, 1); rgb = np.stack([g * .70, g * .72, g * .76], -1); rgb[tail & ~m] = (.86, .72, .70)
    ear = ((X - 306) / 20) ** 2 + ((Y - 112) / 23) ** 2; rgb[ear < 1] = (.62, .60, .63); rgb[ear < .5] = (.86, .72, .70); eye = (X - 344) ** 2 + (Y - 148) ** 2; rgb[eye < 20] = (.08, .08, .10); rgb[(X - 346) ** 2 + (Y - 146) ** 2 < 2.5] = 1; nose = (X - 384) ** 2 + (Y - 166) ** 2 < 18; rgb[nose] = (.86, .55, .55)
    return np.dstack([np.clip(gaussian_filter(rgb, (.7, .7, 0)), 0, 1), gaussian_filter((m | tail | (ear < 1) | nose).astype(float), .8)])


def cord(px=(300, 420)):
    """Cross section of the spinal cord, back side up: white matter, butterfly of grey matter, layers I-II in green (RGBA)."""
    H_, W_ = px; Y, X = np.mgrid[0:H_, 0:W_].astype(float); x, y = np.abs(X - W_ / 2) / (W_ / 2), (Y - H_ / 2) / (H_ / 2)
    out = (x / .97) ** 2 + (y / .95) ** 2 < 1; el = lambda cx, cy, a, b, r=0.: (((x - cx) * np.cos(r) + (y - cy) * np.sin(r)) / a) ** 2 + ((-(x - cx) * np.sin(r) + (y - cy) * np.cos(r)) / b) ** 2 < 1
    dorsal, ventral, mid = el(.34, -.40, .155, .40, .32), el(.33, .38, .24, .33, -.2), el(0, .02, .36, .13); grey = gaussian_filter((dorsal | ventral | mid).astype(float), 5) > .5; grey &= out
    rgb = np.ones(px + (3,)) * np.array(to_rgb("#F1ECE3")); rgb[grey] = to_rgb("#D9C3BC"); dep = gaussian_filter(grey.astype(float), 9); top = grey & (y < -.36)
    band = top & (dep < .80); rgb[band] = to_rgb(mix(GREEN, W, .35)); rgb[top & (dep < .62)] = to_rgb(GREEN)
    rgb[(x < .012) & (y < -.10)] = to_rgb("#CFC4B8"); rgb[(x < .03) & (y > .22)] = 1; rgb[(X - W_ / 2) ** 2 + (Y - H_ / 2) ** 2 < 16] = to_rgb("#8C6F68"); e = gaussian_filter(out.astype(float), 2.4); rgb *= (1 - .32 * ((e < .93) & out))[..., None]; rgb *= (1 - .10 * np.clip(y, -1, 1))[..., None]
    return np.dstack([np.clip(gaussian_filter(rgb, (.8, .8, 0)), 0, 1), gaussian_filter(out.astype(float), .8)])


def bump(t, on, dur, tail, rise=1.2): return np.where(t < on, 0, np.where(t < on + dur, 1 - np.exp(-(t - on) / rise), (1 - np.exp(-dur / rise)) * np.exp(-np.clip(t - on - dur, 0, None) / tail)))


def neurons(seed=4):
    """Which stimuli each of the 34 neurons answers, in the proportions of the paper (air, pinch, ice)."""
    share = [((0, 1, 0), 26.0), ((1, 1, 1), 16.1), ((0, 0, 0), 17.8), ((0, 1, 1), 12.2), ((0, 0, 1), 8.8), ((1, 1, 0), 8.3), ((1, 0, 1), 6.5), ((1, 0, 0), 4.1)]; cnt = [int(round(34 * p / 99.8)) for _, p in share]; cnt[0] += 34 - sum(cnt); return np.concatenate([[k] * c for (k, _), c in zip(share, cnt)])


def spine_record():
    r = np.random.default_rng(5); T = 300; t = np.linspace(0, 120, T); ST = [("air puff", 12, 10, AIR), ("pinch", 42, 15, PINCH), ("ice", 80, 15, ICE)]; G = neurons(); amp = r.uniform(.65, 1.1, (34, 3)); R = sum(np.outer(G[:, k] * amp[:, k], bump(t, on, du, 5.)) for k, (_, on, du, _) in enumerate(ST)); R = np.clip(R + gaussian_filter1d(r.normal(0, .09, R.shape), 1.2, axis=1), -.1, 1.25)
    perm = r.permutation(34); s = Scene("spine_record", OUT); star = int(np.where(G.sum(1) == 3)[0][1]); C, _ = cells(); near = int(np.argmin(np.hypot(*(C - [.84, .74]).T))); k = int(np.where(perm == near)[0][0]); perm[[star, k]] = perm[[k, star]]; inv = np.argsort(perm)   # example cell answers all three, bottom right
    e = s.eq([("$\\Delta F / F_0$", GREEN), ("$=$", K), ("$($", K), ("$F$", GREEN), ("$-$", K), ("$F_0$", STEEL), ("$)\\,/\\,F_0$", K), ("$\\mathrm{\\ \\ how\\ much\\ brighter\\ a\\ neuron\\ gets}$", K)], y=50, fs=23, cx=880)
    s.head(215, 158, 1, "tiny microscope"); s.head(215, 552, 2, "spinal cord", GREEN); s.head(640, 158, 3, "neurons light up", GREEN); s.head(1130, 158, 4, "every neuron over time"); s.head(1130, 632, 5, "one neuron", GREEN); s.head(1560, 158, 6, "who answers what")
    s.img(side_mouse(), 25, 292, 385, 211); s.line([150, 150], [352, 380], RED, 6, 6); s.block(126, 262, 48, 84, NAVY, 18, 7, lit=False); s.block(138, 346, 24, 22, STEEL, 9, 7, lit=False); c = np.linspace(0, 1, 40); s.line(155 + 180 * c, 248 - 60 * np.sin(c * 1.6) + 20 * c, K, 3.4, 5); s.tx(262, 262, "2.8 g, free\nto move", 12, ha="left"); beam = s.anim(s.line([150, 150], [368, 392], RED, 7, 8))
    x, y, w, h = 55, 580, 320, 228; s.img(cord(), x, y, w, h); s.tx(215, 834, "layers I–II, about 200 µm deep", 12); bx, by = x + w * .665, y + h * .125; s.box(bx - 22, by - 12, 44, 34, 3, K, 9)
    fx, fy, fs_ = 450, 190, 380; s.cone((bx + 22, by - 12, by + 22), (fx, fy, fy + fs_)); im = s.img(np.zeros((240, 240, 3)), fx, fy, fs_, fs_, GREEN, 3.4, live=True); s.anim(s.line([fx + 15, fx + 60], [fy + fs_ - 18] * 2, W, 4, 9)); s.tx(640, 594, "420 µm wide, 5 images per second", 12)
    cx, cy = np.array([fx, fy]) + C[perm[star]] * fs_; s.anim(s.a.add_patch(Circle((cx, cy), 21, fc="none", ec=ORANGE, lw=3.2, zorder=9))); now = [s.ctx(560, 650, "", K, 19)]; now[0] = s.anim(now[0])
    # all neurons
    hx, hy, hw, hh = 910, 215, 440, 330; s.im(R, hx, hy, hw, hh, v=1.1, vmin=0, cmap=seq(GREEN), edge=GREEN, lw=2.8); X_ = lambda q: hx + q / 120 * hw
    for n, on, du, c in ST: s.line([X_(on), X_(on + du)], [hy - 10] * 2, c, 7, 6); s.ctx(X_(on + du / 2), hy - 27 if 0 else hy + hh + 20, n, c, 12)
    s.box(hx - 4, hy + star / 34 * hh - 2, hw + 8, hh / 34 + 4, 2.8, ORANGE, 7); cu = s.anim(s.vline(hx, hy - 16, hy + hh, 2.4)); w1 = s.path((fx + fs_, 380), (hx, 380), GREEN, 3.4)
    ty, th = 660, 150
    for n, on, du, c in ST: s.a.add_patch(Rectangle((X_(on), ty), du / 120 * hw, th, fc=mix(c, W, .80), ec="none", zorder=1))
    q, *_ = s.trace(hx, ty, hw, th, R[star], GREEN, -.2, 1.35, lw=3.4); s.box(hx, ty, hw, th, 2.4, ORANGE, 3); s.axis(hx, ty + th, hw, [(0, "0"), (.25, "30"), (.5, "60"), (.75, "90"), (1, "120")]); s.tx(1130, ty + th + 54, "time (s)", 13, family="Arial"); cu2 = s.anim(s.vline(hx, ty, ty + th, 2.4)); w2 = s.pipe([(cx + 21, cy), (870, cy), (870, 720), (hx, 720)], ORANGE, 2.8, z=6); s.anim(s.a.lines[-1])
    # Venn diagram with the shares of the paper
    vx, vy, vr = 1560, 385, 98; K3 = [(vx - 62, vy - 52, AIR), (vx + 62, vy - 52, PINCH), (vx, vy + 56, ICE)]; V = [s.anim(s.a.add_patch(Circle((a, b), vr, fc=c, ec="none", alpha=.22, zorder=3))) for a, b, c in K3]; [s.a.add_patch(Circle((a, b), vr, fc="none", ec=c, lw=3, zorder=4)) for a, b, c in K3]
    for a, b, v, z in ((-105, -72, "4", 12), (105, -72, "26", 19), (0, 110, "9", 13), (0, -92, "8", 12), (-62, 28, "7", 12), (64, 28, "12", 14), (0, -14, "16", 16)): s.live(vx + a, vy + b, v, z, True)
    s.ctx(vx - 95, vy - 170, "air puff", AIR, 13); s.ctx(vx + 95, vy - 170, "pinch", PINCH, 13); s.ctx(vx, vy + 176, "ice", ICE, 13); s.tx(vx, 610, "% of all neurons", 12); s.tx(vx, 700, "26 % only pinch", 19, True); s.tx(vx, 746, "16 % answer to all three", 13); s.tx(vx, 780, "18 % answer to none", 13); w3 = s.pipe([(hx + hw, 385), (vx - 162, 385)], K, 2.6); s.tx(vx, 846, "stays the same over 3 weeks\nin healthy mice", 12)
    d = s.dots([(w1, 0, .5, GREEN), (w2, .3, .8, ORANGE), (w3, .5, 1, K)]); cache = {}

    def draw(u):
        i = u * (T - 1); a = np.array([np.interp(i, range(T), R[j]) for j in range(34)]); a = np.array([np.interp(round(u * 48) / 48 * (T - 1), range(T), R[j]) for j in range(34)]); im.set_data(twophoton(np.clip(a[inv], 0, 1.2))); q(i); z = hx + i / (T - 1) * hw; cu.set_xdata([z, z]); cu2.set_xdata([z, z]); tt = i / (T - 1) * 120; lab, col = "no stimulus", K
        for k, (n, on, du, c) in enumerate(ST):
            V[k].set_alpha(.22 + .5 * float(on <= tt <= on + du))
            if on <= tt <= on + du: lab, col = n, c
        now[0].set_text(lab); now[0].set_color(col); beam.set_alpha(.55 + .45 * np.cos(2 * np.pi * u * 12)); p = (u * 6) % 1; d(p if .001 < u < .999 else 0)
    s._pin(AIR); s.save(draw, hold(.53, 12) + sweep(.53, 1, 100) + sweep(0, .53, 113), still_only=STILL)


def spine_weeks():
    r = np.random.default_rng(9); T = 330; t = np.linspace(0, 165, T); tail = (13, 19, 34, 50); days = ("before", "day 7", "day 14", "day 21"); CO = [STEEL, mix(ROSE, W, .35), ROSE, RED]; amp = r.uniform(.45, 1.0, 34) * (r.random(34) < .72); star = 12; amp[star] = 1
    Rn = [np.clip(np.outer(amp, bump(t, 15, 30, q)) + gaussian_filter1d(np.random.default_rng(k).normal(0, .05, (34, T)), 1.2, axis=1), -.1, 1.2) for k, q in enumerate(tail)]; mean = [bump(t, 15, 30, q) + gaussian_filter1d(np.random.default_rng(20 + k).normal(0, .035, T), 1.5) for k, q in enumerate(tail)]; auc = [np.cumsum(np.clip(m, 0, None)) * (t[1] - t[0]) for m in mean]
    s = Scene("spine_weeks", OUT); e = s.eq([("$\\mathrm{AUC}$", RED), ("$=$", K), ("$\\sum$", K), ("$\\Delta F / F_0$", GREEN), ("$\\mathrm{\\ \\ the\\ whole\\ response,\\ not\\ only\\ its\\ peak}$", K)], y=52, fs=23, cx=880)
    s.head(640, 130, 1, "the same neurons, before and after a nerve injury", GREEN); iw = 262; xs = [45 + 312 * k for k in range(4)]; I, Q, F, Cu, A, N = [], [], [], [], [], []; C, _ = cells()
    for k, x in enumerate(xs):
        s.ctx(x + iw / 2, 172, days[k], CO[k] if k != 1 else CO[1], 15); I.append(s.img(np.zeros((240, 240, 3)), x, 195, iw, iw, CO[k], 4, live=True)); s.anim(s.a.add_patch(Circle((x + C[star, 0] * iw, 195 + C[star, 1] * iw), 16, fc="none", ec=ORANGE, lw=2.8, zorder=9)))
        by, bh = 560, 170; s.a.add_patch(Rectangle((x + 15 / 165 * iw, by), 30 / 165 * iw, bh, fc=mix(RED, W, .86), ec="none", zorder=1)); s.line([x, x + iw], [by + bh] * 2, K, 2)
        yy = by + bh * (1 - np.clip(mean[k], 0, None) / 1.2); s.a.fill_between(x + t / 165 * iw, yy, by + bh, color=mix(CO[k], W, .86), lw=0, zorder=1.5); P = s.anim(s.a.fill_between(x + t / 165 * iw, yy, by + bh, color=mix(CO[k], W, .55), lw=0, zorder=2)); F.append(P); clip = Rectangle((x, by - 5), iw, bh + 10, transform=s.a.transData); P.set_clip_path(clip); A.append(clip)
        q, *_ = s.trace(x, by, iw, bh, mean[k], CO[k], 0, 1.2, lw=3.4, zero=False); Q.append(q); Cu.append(s.anim(s.vline(x, by, by + bh, 2))); s.axis(x, by + bh, iw, [(15 / 165, "15"), (75 / 165, "75"), (1, "165")]); s.a.add_patch(Rectangle((x, 822), iw, 26, fc="#EEF1F4", ec="none", zorder=1)); N.append(s.anim(s.a.add_patch(Rectangle((x, 822), 0, 26, fc=CO[k], ec="none", zorder=3))))
        if k < 3: s.line([x + iw + 8, x + iw + 42], [326, 326], K, 2.6)
    s.ctx(73 + iw * .165, 578 - 34, "30 s pinch", RED, 12); s.head(700, 508, 2, "response of an average neuron"); s.tx(640, 784, "time (s)", 13, family="Arial"); s.tx(640, 884, "bar = area under the curve (AUC). It grows because the response lasts longer", 13); bolt = np.array([(0, -20), (-10, 4), (-1, 4), (-6, 22), (11, -4), (2, -4), (8, -20)]) + [332, 326]; s.line([312, 353], [326, 326], W, 8, 2); s.poly(bolt, ORANGE, K, 1.4, 9)
    # what changed
    s.head(1520, 130, 3, "what changes in 3 weeks"); gx, gw, gh = 1370, 300, 120; rows = [("peak", [1, 1, 1, 1], "same", NAVY), ("AUC", [a[-1] / auc[0][-1] for a in auc], "grows", RED), ("force the paw tolerates", [1, .55, .28, .1], "0.2 → 0.02 g", PURPLE)]; H = []
    for i, (n, v, l, c) in enumerate(rows):
        y = 190 + 225 * i; s.line([gx, gx, gx + gw], [y, y + gh, y + gh], K, 2); v = np.array(v) / max(v); X = gx + 35 + np.arange(4) * 77; Y = y + gh - 8 - v * (gh - 24); s.line(X, Y, mix(c, W, .4), 3, 3); s.a.plot(X, Y, "o", ms=8, color=c, mec=W, mew=1, zorder=5); s.ctx(gx, y - 18, n, c, 13, ha="left"); s.tx(gx + gw + 6, y - 18, l, 14, True, ha="right") if i < 2 else s.tx(gx + gw + 6, y + 38, l, 14, True, ha="right")
        for q, lb in zip(X, ("before", "7", "14", "21")): s.tx(q, y + gh + 18, lb, 11.5, family="Arial")
    s.tx(1520, 814, "days after the injury", 13, family="Arial"); s.tx(1520, 876, "air puff: peak and AUC\nstay the same", 13)

    def draw(u):
        i = u * (T - 1)
        for k, x in enumerate(xs):
            a = np.array([np.interp(round(u * 36) / 36 * (T - 1), range(T), Rn[k][j]) for j in range(34)]); I[k].set_data(twophoton(np.clip(a, 0, 1.2), px=200, seed=200 * k)); Q[k](i); z = x + i / (T - 1) * iw; Cu[k].set_xdata([z, z]); A[k].set_width(max(1, z - x)); N[k].set_width(iw * np.interp(i, range(T), auc[k]) / auc[3][-1] * .97)
    s.save(draw, hold(.47, 15) + sweep(.47, 1, 90) + hold(1, 25) + sweep(0, .47, 95), still_only=STILL)


# ------------------------------------------------------------------------------------------ EEG
def electrodes():
    out = [(0, 0)]
    for q, n in ((.24, 6), (.48, 13), (.72, 19), (.95, 24)): out += [(q * np.cos(a), q * np.sin(a)) for a in np.linspace(0, 2 * np.pi, n, endpoint=False) + q]
    return np.array(out) * .93


EL = electrodes(); EL = EL[np.argsort(EL[:, 1])]; NE = len(EL); CM = 10.5                                  # head radius in cm
_a = np.hypot(EL[:, 0], EL[:, 1]) * np.pi / 2 * .93; _d = EL / (np.hypot(EL[:, 0], EL[:, 1])[:, None] + 1e-9); P3 = np.c_[_d * np.sin(_a)[:, None], np.cos(_a)] * CM
DQ = np.linalg.norm(P3[:, None] - P3[None], axis=-1); ADJ = np.minimum(1, 5 / np.maximum(DQ, 1e-6) ** 2); OFF = ~np.eye(NE, dtype=bool); TH = np.sort(ADJ[OFF])[-int(.2 * OFF.sum())]
_r = np.random.default_rng(8); SM = np.exp(-(DQ / 5) ** 2); SM /= SM.sum(1, keepdims=True); LEFTRIGHT = np.where(EL[:, 0] > 0, 1, -1) * np.exp(-((np.abs(EL[:, 0]) - .45) ** 2 + EL[:, 1] ** 2) / .12)
FEAT = np.clip(.5 + .33 * LEFTRIGHT[:, None] * np.abs(np.sin(np.arange(128) / 9.)) + .55 * SM @ gaussian_filter1d(_r.normal(0, 1, (NE, 128)), 2, axis=1) * 1.6, 0, 1)


def scalp(s, x, y, R, fc="#F3F5F7"):
    """Head from above, nose up; returns electrode positions."""
    s.poly([(x - R * .16, y - R * .97), (x, y - R * 1.17), (x + R * .16, y - R * .97)], fc, NAVY, 2.4, 1)
    for g in (-1, 1): s.a.add_patch(Ellipse((x + g * R * 1.03, y), R * .15, R * .42, fc=fc, ec=NAVY, lw=2.4, zorder=1))
    s.a.add_patch(Circle((x, y), R, fc=fc, ec=NAVY, lw=2.8, zorder=2)); return EL * R + [x, y]


def edges(P, sel=None):
    I, J = np.where(np.triu(ADJ >= TH, 1)); k = np.ones(len(I), bool) if sel is None else sel[I] & sel[J]; return P[np.c_[I[k], J[k]]], ADJ[I[k], J[k]]


def eeg(n, T, seed=3):
    r = np.random.default_rng(seed); t = np.arange(T) / 125.; out = []
    for i in range(n): f1, f2 = r.uniform(9, 13), r.uniform(18, 26); a = 1 + .7 * gaussian_filter1d(r.normal(0, 1, T), 18) * 5; b = .5 + .5 * gaussian_filter1d(r.normal(0, 1, T), 14) * 5; out.append(a * np.sin(2 * np.pi * f1 * t + r.random() * 6) + b * np.sin(2 * np.pi * f2 * t + r.random() * 6) + r.normal(0, .15, T))
    return np.array(out)


def gsnn_graph():
    s = Scene("gsnn_graph", OUT); hot = seq(PURPLE); n = 6; r = np.random.default_rng(2)
    e = s.eq([("$A_{mn}$", TEAL), ("$=$", K), ("$\\min\\,(\\,1,\\ \\ \\delta\\,/$", K), ("$q_{mn}^2$", ORANGE), ("$)$", K), ("$\\mathrm{\\ \\ \\ close\\ electrodes\\ get\\ strong\\ links}$", K)], y=50, fs=23, cx=880)
    s.head(215, 158, 1, "EEG signals", RED); s.head(615, 158, 2, "describe each signal", PURPLE); s.head(630, 526, 3, "measure distance q", ORANGE); s.head(1080, 158, 4, "link strength A", TEAL); s.head(1530, 158, 5, "brain graph", TEAL)
    Ph = scalp(s, 215, 335, 125); dots1 = s.a.scatter(Ph[:, 0], Ph[:, 1], s=46, c=[RED], ec=W, lw=.8, zorder=5); act = s.anim(dots1); T = 420; E_ = eeg(7, T); wn = 170; base = 505; tl = []
    for i in range(7): tl.append(s.anim(s.line([], [], RED if i != 3 else K, 1.9, 5)))
    s.box(45, base, 340, 285, 2.4, RED, 3); s.tx(215, base + 306, "9–13 and 18–26 Hz", 12); s.tx(215, base + 356, "“imagine moving your left\nor right hand”", 12)
    fx, fy, fw, fh = 480, 195, 270, 225; s.im(FEAT, fx, fy, fw, fh, v=1, vmin=0, cmap=hot, edge=PURPLE, lw=2.8); rb = s.anim(s.box(fx - 4, 0, fw + 8, fh / NE + 5, 2.6, K)); s.tx(615, 460, "63 rows × 128 numbers:\nhow irregular each is", 12); w1 = s.path((385, 620), (480, 308), RED, 3.2)
    # pairs of electrodes: near, middle, far
    prs = []
    for q in (2.4, 14, 5, 3.6, 9, 4.2): c = np.argwhere(np.abs(DQ - q) < .5); c = c[(c[:, 0] < c[:, 1])]; prs.append(c[r.integers(len(c))] if len(c) else np.array(np.unravel_index(np.argmin(np.abs(DQ + 99 * ~OFF - q)), DQ.shape)))
    Q2 = scalp(s, 515, 670, 88); s.a.plot(Q2[:, 0], Q2[:, 1], "o", ms=3.4, color=STEEL, zorder=4); ln = s.anim(s.line([], [], ORANGE, 4, 6)); en = s.anim(s.a.plot([], [], "o", ms=10, color=ORANGE, mec=K, mew=1.6, zorder=8)[0]); lq = s.live(515, 800, "", 15, True)
    ax = s.inset(690, 580, 190, 190); z = np.linspace(.3, 18, 200); ax.plot(z, np.minimum(1, 5 / z ** 2), color=TEAL, lw=4.5); ax.set_xlabel("q (cm)"); ax.set_ylabel("A"); ax.set_xticks([0, 8, 16]); ax.set_yticks([0, 1]); ax.set_ylim(-.04, 1.12); p25.style_result_axes(ax, 11.5); [ax.spines[k].set_visible(False) for k in ("top", "right")]; mk = s.anim(ax.plot([], [], "o", ms=12, color=ORANGE, mec=K, mew=1.6, zorder=6)[0]); la = s.live(785, 875, "", 17, True)
    # adjacency
    ax0, ay, as_ = 920, 195, 320; M = s.anim(s.im(np.zeros((NE, NE)), ax0, ay, as_, as_, v=1, vmin=0, cmap=seq(TEAL), edge=TEAL, lw=4)); cell = s.anim(s.box(0, 0, 14, 14, 3, ORANGE)); s.tx(1080, 542, "63 × 63 channels", 12); w2 = s.pipe([(886, 672), (940, 672), (940, 517)], ORANGE); s.tx(1130, 650, "only 20 %", 21, True); s.tx(1130, 700, "of the pairs keep a clear link", 12); s.tx(1130, 780, "δ = 5", 15, True); s.tx(1130, 816, "sets how fast links fade", 12)
    P = scalp(s, 1530, 400, 175); B, wt = edges(P); lc = s.anim(s.a.add_collection(LineCollection(B, colors=TEAL, lw=.5 + 3 * wt, alpha=.42, zorder=4))); nd = s.anim(s.a.scatter(P[:, 0], P[:, 1], s=130, c=hot(np.clip((FEAT[:, 20] - .2) * 1.5, 0, 1)), ec=K, lw=1, zorder=6)); hi = s.anim(s.line([], [], ORANGE, 6, 7)); w3 = s.pipe([(ax0 + as_, 355), (1344, 355)], TEAL); w4 = s.pipe([(740, 250), (850, 250), (850, 132 if 0 else 176), (880, 176)], PURPLE) if 0 else None
    s.line([1375, 1425], [645, 645], TEAL, 5); s.tx(1440, 645, "link: close together", 12, ha="left"); s.a.plot([1400], [696], "o", ms=13, color=PURPLE, mec=K); s.tx(1440, 696, "node: one electrode\nwith its 128 numbers", 12, ha="left", va="center"); s.tx(1530, 790, "the shape of the head\nis built into the model", 15, True)
    d = s.dots([(w1, 0, .3, RED), (w2, .45, .62, ORANGE), (w3, .72, .95, TEAL)]); full = ADJ * OFF; ordr = np.argsort(np.argsort(np.where(OFF, DQ, 99).min(1)))

    def draw(u):
        j = min(int(u), n - 1); p = u - j; v = round(u / n * 72) / 72; o = int(v * (T - wn)) % (T - wn); m, k = prs[j]
        for i, l in enumerate(tl): l.set_data(45 + np.arange(wn) / (wn - 1) * 340, base + 28 + 38 * i - 8.5 * E_[i, o:o + wn])
        dots1.set_sizes(46 + 60 * np.clip(np.sin(2 * np.pi * v * 6 + EL[:, 1] * 4 + EL[:, 0] * 2), 0, 1)); g = ramp(p, .12, .35); ln.set_data([Q2[m, 0], Q2[m, 0] + g * (Q2[k, 0] - Q2[m, 0])], [Q2[m, 1], Q2[m, 1] + g * (Q2[k, 1] - Q2[m, 1])]); en.set_data(Q2[[m, k], 0], Q2[[m, k], 1]); q = DQ[m, k]; lq.set_text(f"q = {q:.1f} cm"); mk.set_data([q], [ADJ[m, k]]); la.set_text(f"A = {ADJ[m, k]:.2f}")
        rb.set_y(fy + m / NE * fh - 3); cs = as_ / NE; cell.set_xy((ax0 + k * cs - 5, ay + m * cs - 5)); cell.set_width(cs + 10); cell.set_height(cs + 10); f = 1 if u >= n - 1e-3 else (.12 + .88 * ramp(u, 0, n - .5)); M.set_data(np.ma.array(full, mask=np.add.outer(ordr, ordr) / 2 / NE > f + .02)); lc.set_segments(B[: int(len(B) * f)]); on = ramp(p, .7, .85); hi.set_data(P[[m, k], 0], P[[m, k], 1]); hi.set_alpha(on if ADJ[m, k] >= TH else on * .0); d(p if p < .995 else 1)
    s.save(draw, hold(n - 1e-6, 25) + sweep(0, n - 1e-6, 225), still_only=STILL)


ACC = [("clean", 82.41), ("flicker", 81.91), ("eyes closed", 79.79), ("news", 79.69), ("numbers", 79.32), ("vibration", 78.35)]


def gsnn_decode():
    s = Scene("gsnn_decode", OUT); hot = seq(PURPLE); n = 4; H0 = FEAT[:, 20]; Wt = ADJ * (ADJ >= TH) * OFF + np.eye(NE); H1 = Wt @ H0 / Wt.sum(1); H1 = (H1 - H1.min()) / np.ptp(H1); att = np.exp(-((np.abs(EL[:, 0]) - .45) ** 2 + EL[:, 1] ** 2) / .22) + .12 * _r.random(NE); keep = np.argsort(-att)[:26]; sel = np.zeros(NE, bool); sel[keep] = True
    e = s.eq([("$H$", TEAL), ("$=$", K), ("$A$", TEAL), ("$X$", PURPLE), ("$W$", BLUE), ("$\\mathrm{\\ \\ \\ each\\ electrode\\ listens\\ to\\ its\\ neighbours}$", K)], y=50, fs=23, cx=880)
    s.head(210, 158, 1, "brain graph", PURPLE); s.head(590, 158, 2, "mix with neighbours", TEAL); s.head(960, 158, 3, "keep the best", ORANGE); s.head(1270, 158, 4, "left or right?", BLUE); s.head(1575, 158, 6, "still works when"); s.head(620, 600, 5, "forget which data it came from", ROSE)
    P = scalp(s, 210, 345, 135); B, wt = edges(P); s.a.add_collection(LineCollection(B, colors=TEAL, lw=.6 + 3 * wt, alpha=.45, zorder=4)); s.a.scatter(P[:, 0], P[:, 1], s=80, c=hot(H0), ec=K, lw=.8, zorder=6); i0 = int(np.argmin(np.hypot(EL[:, 0] - .45, EL[:, 1]))); s.a.add_patch(Circle(P[i0], 34, fc="none", ec=K, lw=3, zorder=9)); s.tx(210, 524, "colour = signal strength", 12)
    # zoom on one electrode and its neighbours
    zx, zy, R = 590, 345, 130; s.a.add_patch(Circle((zx, zy), R + 12, fc="#F6F8FA", ec=K, lw=3, zorder=2)); s.poly([(P[i0, 0] + 8, P[i0, 1] - 33), (zx - 60, zy - R + 1), (zx - 60, zy + R - 1), (P[i0, 0] + 8, P[i0, 1] + 33)], mix("#DCE6EE", W, .35), None, 0, .5); nb = np.argsort(-(ADJ * OFF)[i0])[:6]; ang = np.arctan2(*(EL[nb] - EL[i0]).T[::-1]); ang = np.sort(ang) * .25 + np.linspace(-np.pi, np.pi, 7)[:-1] * .75; L = []
    for a, k in zip(ang, nb): q = np.array([zx, zy]) + 100 * np.array([np.cos(a), np.sin(a)]); L.append((s.line([q[0], zx], [q[1], zy], TEAL, 2 + 9 * ADJ[i0, k], 4), 0, .22, PURPLE)); s.a.plot(*q, "o", ms=23, color=hot(H0[k]), mec=K, mew=1.6, zorder=7)
    w_in = [((np.linspace(l[0].get_xdata()[0], zx, 60), np.linspace(l[0].get_ydata()[0], zy, 60)), 0, .28, PURPLE) for l in L]; ctr = s.anim(s.a.plot([zx], [zy], "o", ms=36, color=hot(H1[i0]), mec=K, mew=2.4, zorder=8)[0]); s.tx(590, 524, "thick link = close neighbour", 12)
    # attention
    hx, hy = 960, 345; P2 = scalp(s, hx, hy, 122); s.a.plot(P2[~sel, 0], P2[~sel, 1], "o", ms=5, color="#C9D0D7", zorder=4); B2, w2_ = edges(P2, sel); lc = s.anim(s.a.add_collection(LineCollection(B2, colors=ORANGE, lw=1 + 3 * w2_, alpha=.6, zorder=4))); kp = s.anim(s.a.scatter(P2[keep, 0], P2[keep, 1], s=95, c=hot(H1[keep]), ec=K, lw=1.2, zorder=6)); s.tx(960, 502, "attention scores every\nelectrode, the rest is dropped", 12); wa = s.pipe([(733, 345), (hx - 136, 345)], TEAL)
    # classifier
    b1 = s.block(1145, 262, 24, 166, BLUE, 18); b2 = s.block(1190, 296, 24, 98, BLUE, 18, 3.5); wb = s.pipe([(hx + 134, 345), (1145, 345)], ORANGE); wc = s.pipe([(1232, 345), (1252, 345)], BLUE); hd = []
    for i, (nm, c) in enumerate((("left", NAVY), ("right", BLUE))): y = 270 + 100 * i; s.box(1262, y, 125, 44, 2.4, K, 5); q = s.a.add_patch(Rectangle((1262, y), 0, 44, fc=c, ec="none", zorder=4)); hd.append(s.anim(q)); s.ctx(1262, y - 18, nm + " hand", c, 13, ha="left")
    # domain adversarial branch
    wd = s.pipe([(hx, 555), (hx, 730), (850, 730)], ROSE, 3.4); s.circ(hx, 660, "−", ROSE); s.tx(hx + 34, 646, "learning signal is flipped,", 12, ha="left"); s.tx(hx + 34, 684, "so the source becomes invisible", 12, ha="left"); bd = s.block(815, 680, 24, 100, ROSE, 18); X, Y = [], []
    for i, (x, tt) in enumerate(((75, "before"), (430, "after"))):
        s.box(x, 640, 250, 180, 2.4, ROSE if i else STEEL, 3); s.tx(x + 125, 842, tt, 13, True); q = _r.normal(0, 1, (2, 34, 2)) * [26, 22]; off = np.array([[-58, 22], [58, -22]]) * (.05 if i else 1)
        for m, c in ((0, NAVY), (1, ORANGE)): s.a.plot(*(q[m] + off[m] + [x + 125, 730]).T, "o", ms=6, color=c, mec=W, mew=.7, zorder=5)
    s.tx(378, 730, "→", 26, True); s.line([680, 815], [730, 730], ROSE, 3.4); s.ctx(230, 880, "training data", NAVY, 13); s.ctx(520, 880, "new data", ORANGE, 13)
    # accuracy, values of the paper
    ax = s.inset(1578, 200, 140, 470); yy = np.arange(6)[::-1]; ax.hlines(yy, 50, [v for _, v in ACC], color=mix(BLUE, W, .55), lw=6); ax.plot([v for _, v in ACC], yy, "o", ms=13, color=BLUE, mec=W); ax.axvline(50, color=K, lw=1.8, ls=(0, (3, 2))); ax.set_xlim(48, 108); ax.set_ylim(-.6, 5.6); ax.set_xticks([50, 100]); ax.set_yticks(yy, [k for k, _ in ACC]); ax.set_xlabel("accuracy (%)"); p25.style_result_axes(ax, 11.5); [ax.spines[k].set_visible(False) for k in ("top", "right", "left")]; ax.tick_params(axis="y", length=0)
    s.tx(1530, 806, "78–82 % correct", 21, True); s.tx(1530, 852, "16 people, guessing gives 50 %", 13)
    d = s.dots([(w[0], w[1], w[2], w[3]) for w in w_in] + [(wa, .32, .44, TEAL), (wb, .56, .64, ORANGE), (wc, .70, .75, BLUE), (wd, .62, .82, ROSE)]); PR = [(.88, .12), (.17, .83), (.79, .21), (.10, .90)]; tr = [18, 55, 90, 110]

    def draw(u):
        j = min(int(u), n - 1); p = u - j; h0 = PR[j - 1]; g = ramp(p, .74, .86); v = np.array(h0) * (1 - g) + np.array(PR[j]) * g; g2 = ramp(p, .25, .34); ctr.set_markerfacecolor(hot(H0[i0] * (1 - g2) + H1[i0] * g2) if p < .97 else hot(H1[i0]))
        for q, a in zip(hd, v): q.set_width(125 * a)
        f = ramp(p, .42, .58) if 0 < p < .99 else 1; kp.set_sizes(np.full(len(keep), 25 + 85 * f)); lc.set_alpha(.15 + .5 * f)
        for b, c in ((b1, .65), (b2, .69), (bd, .84)): b.set_alpha(.62 * np.exp(-.5 * ((p - c) / .03) ** 2))
        d(p if p < .995 else 1)
    s.save(draw, hold(n - 1e-6, 25) + sweep(0, n - 1e-6, 225), still_only=STILL)


for nm in sys.argv[3:]: globals()[nm]()
