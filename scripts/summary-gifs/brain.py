"""Surrogate brain (Nature Methods 2025) and cost-efficiency spectrum (PNAS 2026)."""
from kit import *
from matplotlib.collections import LineCollection

OUT = sys.argv[1]; STILL = sys.argv[2] == "still"


# ---------------------------------------------------------------------------------------- shared simulated brain
def sim(T=60, seed=0):
    cx = Cortex("side"); x, f, A = activity(cx, T, seed); s = x.std(); g = lambda q: f(q * s) / s
    return cx, x / s, g, A, np.argsort(cx.net + 1e-3 * cx.pos[:, 1] / 200)


def carpet(s, X, order, x, y, w, h, T, every=2):
    o = s.im(X[:T, order[::every]].T, x, y, w, h, v=2.4, edge=RED, lw=2.8); return o


def npi_train():
    cx, X, f, A, order = sim(); T = 40; P = np.vstack([X[:1], [f(q) for q in X[:-1]]]); rows = order[::4]; t0 = 24; n = 12; reg = int(np.argsort(-X[:T].std(0))[3])
    s = Scene("npi_train", OUT)
    e = s.eq([("$x_{t-2},\\ x_{t-1},\\ x_t$", RED), ("$\\longrightarrow$", K), ("$f$", BLUE), ("$\\longrightarrow$", K), ("$\\hat{x}_{t+1}$", ORANGE), ("$\\approx$", K), ("$x_{t+1}$", RED)], y=50, fs=24, cx=850)
    s.link(e[0], 567, 134); s.link(e[2], 838, 134); s.link(e[4], 1140, 134)
    s.head(235, 158, 1, "brain activity"); s.head(567, 158, 2, "last 3 steps", RED); s.head(838, 158, 3, "surrogate brain", BLUE); s.head(1140, 158, 4, "next step", ORANGE); s.head(1510, 158, 5, "one region over time")
    br = s.img(cx.paint(X[t0], step=2), 45, 190, 380, 380 / cx.ratio, live=True)
    carpet(s, X, order, 45, 510, 380, 200, T); s.axis(45, 711, 380, [(q / (T * .72), t) for q, t in ((0, "0"), (10, "10"), (20, "20 s"))]); s.tx(235, 770, "360 regions × time", 12)
    cw = 380 / T; win = s.anim(s.box(0, 506, 3 * cw, 208, 3, K)); nxt = s.anim(s.box(0, 506, cw, 208, 3, ORANGE))
    y, h = 215, 440; S = [s.strip(X[[0]][:, rows].T, 500 + 48 * k, y, 38, h, RED) for k in range(3)]
    for k, l in enumerate(("t−2", "t−1", "t")): s.tx(519 + 48 * k, 678, l, 10.5)
    w1 = s.path((425, 610), (500, 435), RED, 3.4); w2 = s.pipe([(634, 435), (700, 435)], RED)
    wave, end = s.net(700, 445, [430, 290, 116, 145], w=36, gap=40)
    for k, (l, hh) in enumerate((("3N", 430), ("2N", 290), ("0.8N", 116), ("N", 145))): s.tx(718 + 76 * k, 445 + hh / 2 + 22, l, 12)
    s.tx(985, 735, "one network\nper person", 12, ha="center")
    pr = s.strip(P[[0]][:, rows].T, 1072, y, 38, h, ORANGE); re_ = s.strip(X[[0]][:, rows].T, 1172, y, 38, h, RED); s.tx(1074, 680, "predicted", 12); s.tx(1204, 680, "recorded", 12)
    w3 = s.pipe([(end - 12, 435), (1072, 435)], ORANGE); s.line([1110, 1172], [435, 435], K, 2.6); s.circ(1141, 435, "−")
    w4 = s.pipe([(1141, 452), (1141, 790), (832, 790), (832, 625)], ROSE, 3, ls=(0, (4, 2))); s.ctx(987, 818, "the error trains the network", ROSE, 14)
    # one region over time
    bx, by, bw, bh = 1310, 200, 400, 250; s.box(bx, by, bw, bh, 2.8, K, 3); i0 = t0 - 11; tt = np.arange(i0, t0 + n); m = len(tt)
    a, *_ = s.trace(bx, by, bw, bh, X[tt, reg], RED, -3.1, 3.1, lw=3.6); b, *_ = s.trace(bx, by, bw, bh, P[tt, reg], ORANGE, -3.1, 3.1, lw=2.6)
    s.axis(bx, by + bh, bw, [((q + .5) / m, f"{q * .72:.0f}") for q in (0, 7, 14, 21)]); s.tx(1510, by + bh + 46, "time (s)", 12, family="Arial")
    s.ctx(1325, 222, "recorded", RED, 12, ha="left"); s.ctx(1325, 430, "predicted", ORANGE, 12, ha="left")
    # does the network behave like the brain: which regions move together
    fc = lambda Q: np.corrcoef(Q[:, order[::3]].T); r = np.random.default_rng(4); L = np.zeros((2600, cx.n)); R = np.zeros_like(L); ker = np.exp(-(np.linalg.norm(cx.pos[:, None] - cx.pos[None], axis=-1) / 13) ** 2); ker /= np.linalg.norm(ker, axis=1, keepdims=True)
    for q in (L, R):
        for t in range(1, len(q)): q[t] = f(q[t - 1]) + .6 * ker @ r.normal(0, 1, cx.n)
    s.head(1510, 546, 6, "who moves together")
    for M, x, c, l in ((fc(L), 1310, RED, "real brain"), (fc(R), 1550, BLUE, "network")): s.im(M, x, 575, 160, 160, v=.7, edge=c, lw=2.8); s.tx(x + 80, 757, l, 12)
    s.tx(1510, 642, "≈", 24, True); s.tx(1510, 802, "r = 0.97", 21, True); s.tx(1510, 850, "averaged over 800 people", 12)
    d = s.dots([(w1, 0, .16, RED), (w2, .14, .26, RED), (w3, .52, .68, ORANGE), (w4, .72, .99, ROSE)])

    def draw(u):
        j = min(int(u), n - 1); p = u - j; t = t0 + j; br.set_data(cx.paint(X[t], step=2)); win.set_x(45 + (t - 2) * cw); nxt.set_x(45 + (t + 1) * cw)
        for k in range(3): S[k].set_data(X[[t - 2 + k]][:, rows].T)
        g = ramp(p, .55, .68); prev = P[t] if j else P[t0 + n]; pr.set_data((prev * (1 - g) + P[t + 1] * g)[rows][:, None]); re_.set_data(((X[t] if j else X[t0 + n]) * (1 - g) + X[t + 1] * g)[rows][:, None])
        wave(p); d(p if p < .995 else 1); k = t - i0 + ramp(p, .55, .7) - 1 + (1 if j or p > .55 else 0) * 0; k = min(m - 1, max(0, k)); a(k); b(k)
    s.save(draw, hold(n - 1e-6, 20) + sweep(0, n - 1e-6, 25 * n - 24), still_only=STILL)


def npi_perturb():
    cx, X, f, A, order = sim(); n = cx.n; dl = .5; ts = range(5, 55, 5); base = np.array([f(X[t]) for t in ts])
    EC = np.array([np.mean([f(X[t] + dl * np.eye(n)[i]) for t in ts], 0) - base.mean(0) for i in range(n)]); np.fill_diagonal(EC, 0); v = np.quantile(np.abs(EC[EC != 0]), .985); EC /= v
    show = order[::3]; m = len(show); score = np.abs(EC[show]).sum(1); vis = cx.alpha.shape; ex = []
    for i in np.argsort(-score):                                          # strong senders, spread over the brain
        if all(np.hypot(*(cx.xy[show[i]] - cx.xy[show[j]])) > .24 for j in ex) and (cx.lab == show[i]).sum() > 900: ex.append(int(i))
        if len(ex) == 5: break
    t = 20; rows = order[::4]; s = Scene("npi_perturb", OUT)
    e = s.eq([("$f(x_t + \\Delta_i)$", ORANGE), ("$-$", K), ("$f(x_t)$", TEAL), ("$=$", K), ("$\\mathrm{effect\\ of\\ region}\\ i\\ \\mathrm{on\\ all\\ others}$", PURPLE)], y=50, fs=23, cx=880)
    s.link(e[0], 225, 134); s.link(e[4], 1198, 134)
    s.head(225, 158, 1, "nudge one region", ORANGE); s.head(690, 158, 2, "same network, frozen", BLUE); s.head(1198, 158, 3, "what changes", PURPLE); s.head(1545, 158, 4, "every region")
    b1 = s.img(cx.paint(X[t], step=2), 45, 185, 350, 350 / cx.ratio, live=True); b2 = s.img(cx.paint(X[t], step=2), 45, 545, 350, 350 / cx.ratio)
    pt = s.anim(s.a.plot([], [], "o", ms=13, mfc="none", mec=ORANGE, mew=3.4, zorder=15)[0]); s.ctx(225, 520, "without the nudge", TEAL, 15)
    s1 = s.strip(X[[t]][:, rows].T, 425, 195, 38, 300, ORANGE); s.strip(X[[t]][:, rows].T, 425, 555, 38, 300, TEAL, live=False); s.tx(444, 876, "$x_t$", 15); s.tx(444, 516, "$x_t+\\Delta_i$", 14)
    cell = s.anim(s.box(420, 0, 48, 10, 3.2, K)); cy = 525
    w1 = s.path((463, 345), (552, cy - 24), ORANGE, 3.4); w2 = s.path((463, 705), (552, cy + 24), TEAL, 3.4)
    wave, end = s.net(552, cy, [430, 290, 116, 145], w=36, gap=40); s.tx(690, 815, "Δ = half a standard\ndeviation of the signal", 12)
    o1 = s.strip(base[:1][:, rows].T, 925, 195, 38, 300, ORANGE); o2 = s.strip(base[:1][:, rows].T, 925, 555, 38, 300, TEAL, live=False)
    w3 = s.path((end - 14, cy - 12), (925, 345), ORANGE, 3.4); w4 = s.path((end - 14, cy + 12), (925, 705), TEAL, 3.4); w5 = s.path((963, 345), (1010, cy - 14), ORANGE, 3.4); w6 = s.path((963, 705), (1010, cy + 14), TEAL, 3.4); s.tx(944, 876, "next step", 12)
    x0, wd = 1062, 275; hb = wd / cx.ratio; r = s.img(cx.paint(EC[0], step=2, vmax=1), x0, cy - hb / 2, wd, hb, live=True); w7 = s.pipe([(1010, cy), (1062, cy)], PURPLE); s.circ(1010, cy, "−"); p2 = s.anim(s.a.plot([], [], "o", ms=11, mfc=ORANGE, mec=K, mew=2, zorder=15)[0])
    mx, my, ms = 1395, 215, 320; M = s.anim(s.im(np.zeros((m, m)), mx, my, ms, ms, v=1, edge=PURPLE, lw=2.8)); row = s.anim(s.box(mx - 4, 0, ms + 8, ms / m + 6, 3, ORANGE))
    cols = [TEAL, ROSE, ORANGE, GREEN, STEEL, PURPLE, NAVY]; nt = cx.net[show]
    for k in range(7):
        q = np.where(nt == k)[0]; s.a.add_patch(__import__("matplotlib").patches.Rectangle((mx - 20, my + q[0] / m * ms), 10, len(q) / m * ms, fc=cols[k], ec=W, lw=1, zorder=4)); s.a.add_patch(__import__("matplotlib").patches.Rectangle((mx + q[0] / m * ms, my + ms + 9), len(q) / m * ms, 10, fc=cols[k], ec=W, lw=1, zorder=4))
    s.tx(mx + ms / 2, my + ms + 38, "to region", 12); s.tx(mx - 38, my + ms / 2, "from region", 12, rotation=90)
    s.im(np.linspace(-1, 1, 100)[None], mx + 70, 640, 165, 14, v=1); s.ctx(mx + 60, 647, "inhibits", NAVY, 12, ha="right"); s.ctx(mx + 245, 647, "excites", RED, 12, ha="left")
    s.tx(1545, 722, "r = 0.95", 21, True); s.tx(1545, 790, "with the true connections\nof a simulated brain", 12)
    s.tx(1198, 672, "red: goes up\nblue: goes down", 12); w8 = [s.path((x0 + wd - 6, cy), (mx - 24, my + (i + .5) / m * ms), PURPLE, 3) if 0 else None for i in ex]
    d = s.dots([(w1, 0, .16, ORANGE), (w2, 0, .16, TEAL), (w3, .44, .58, ORANGE), (w4, .44, .58, TEAL), (w5, .56, .68, ORANGE), (w6, .56, .68, TEAL), (w7, .66, .76, PURPLE)])

    def draw(u):
        j = min(int(u), 4); p = min(u - j, 1); fill = ramp(u, 5, 6); i = show[ex[j]]; q = X[t].copy(); q[i] += 2.6; rgb = cx.paint(X[t], step=2); mk = cx.lab[::2, ::2] == i; rgb[mk, :3] = np.array(to_rgb(ORANGE)) * np.clip(cx.shade[::2, ::2, 0][mk], 0, 1.1)[:, None]; b1.set_data(np.clip(rgb, 0, 1))
        pt.set_data([45 + 350 * cx.xy[i, 0]], [185 + 350 / cx.ratio * cx.xy[i, 1]]); z = q[rows].copy(); k = int(np.argmin(np.abs(np.arange(len(rows)) - np.where(order == i)[0][0] / 4))); z[k] = 2.4; s1.set_data(z[:, None]); cell.set_y(195 + (k + .5) / len(rows) * 300 - 5)
        g = ramp(p, .66, .8); o1.set_data((base[0] + 1.6 * EC[i] * ramp(p, .5, .6))[rows][:, None]); r.set_data(cx.paint(EC[i] * g, step=2, vmax=1)); p2.set_data([x0 + wd * cx.xy[i, 0]], [cy - hb / 2 + hb * cx.xy[i, 1]])
        on = np.zeros(m, bool); on[ex[:j]] = True; on[ex[j]] = g > .5
        if fill > 0: on[: int(np.ceil(fill * m))] = True
        M.set_data(np.ma.array(EC[np.ix_(show, show)], mask=~np.repeat(on[:, None], m, 1))); ri = ex[j] if fill <= 0 or fill >= 1 else min(m - 1, int(fill * m)); row.set_y(my + ri / m * ms - 3); row.set_visible(True)
        wave(p); d(p if p < .995 else 1)
    s.save(draw, hold(6, 25) + [min(q, 6) for q in sweep(0, 5, 195)] + sweep(5, 6, 30) + hold(6, 1), still_only=STILL)


# ---------------------------------------------------------------------------------------- cost and efficiency
class Net:
    """Coarse network on the brain seen from above; W(λ) minimises (1−λ)·|W − W0|² + λ·Σ D·W² for white input."""
    def __init__(self, k=40, seeds=12):
        self.cx = Cortex("top", k); p = self.cx.pos; self.n = n = len(p); self.off = ~np.eye(n, dtype=bool); D = np.linalg.norm(p[:, None] - p[None], axis=-1); self.D = D / D[self.off].mean()
        self.W0 = [self._w(s) for s in range(seeds)]; self.lam = np.linspace(.04, .96, 47); C = np.array([[self.ce(self.adj(l, w)) for l in self.lam] for w in self.W0]).mean(0); sm = lambda v: gaussian_filter1d(v, 2.5, mode="nearest"); self.C, self.E = sm(C[:, 0]), sm(C[:, 1])

    def _w(self, s): r = np.random.default_rng(s + 5); w = r.gamma(1.1, 1, (self.n,) * 2) * np.exp(-.55 * self.D); w[~self.off] = 0; return w
    def fit(self, l, w=None): return (1 - l) * (self.W0[0] if w is None else w) / ((1 - l) + l * self.D ** 2)
    def adj(self, l, w=None, dens=.15): f = self.fit(l, w); A = f >= np.sort(f[self.off])[-int(dens * self.off.sum())]; A[~self.off] = False; return A
    def steps(self, A):
        d = np.where(A, 1., np.inf); np.fill_diagonal(d, 0)
        for k in range(self.n): d = np.minimum(d, d[:, [k]] + d[[k]])
        return d
    def ce(self, A): d = self.steps(A); return (A * self.D).sum() / self.D[self.off].sum(), (1 / d[self.off]).mean()
    def at(self, l): return np.interp(l, self.lam, self.C), np.interp(l, self.lam, self.E)
    def path(self, A, a, b):
        prev = {a: None}; q = [a]
        while q:
            x = q.pop(0)
            if x == b: break
            for y in sorted(np.where(A[x])[0], key=lambda y: self.D[y, b]):
                if y not in prev: prev[y] = x; q.append(y)
        out = [b]
        while b in prev and prev[out[-1]] is not None: out.append(prev[out[-1]])
        return out[::-1]


def links(N, A, x, y, w, h, top=None, l=None):
    B = np.argwhere(np.triu(A | A.T, 1)); D = N.D[B[:, 0], B[:, 1]]
    if top and len(B) > top: q = np.argsort(-np.maximum(N.fit(l)[B[:, 0], B[:, 1]], N.fit(l)[B[:, 1], B[:, 0]]))[:top]; B, D = B[q], D[q]
    q = np.argsort(D); B, D = B[q], D[q]; P = N.cx.xy * [w, h] + [x, y]; far = np.clip((D - .75) / .55, 0, 1)
    return P[B], [to_rgb(mix(NAVY, RED, t)) + (.50 + .25 * t,) for t in far], P


def ce_model():
    cx, X, f, A, order = sim(); n = cx.n; D = np.linalg.norm(cx.pos[:, None] - cx.pos[None], axis=-1); D /= D[~np.eye(n, dtype=bool)].mean(); np.fill_diagonal(D, 1); r = np.random.default_rng(2)
    W0 = A * 6 + r.normal(0, .09, (n, n)); Wf = .3 * W0 / (.3 + .7 * D); show = order[::2]; m = len(show); rows = order[::4]; P = np.vstack([X[:1], [f(q) for q in X[:-1]]]); t0, nt, T = 14, 8, 30; Nn = Net()
    s = Scene("ce_model", OUT)
    e = s.eq([("$\\mathrm{loss}\\ =\\ (1-\\lambda)\\,\\|$", K), ("$x_{t+1}$", RED), ("$-$", K), ("$W$", BLUE), ("$x_t$", RED), ("$\\|^2\\ +$", K), ("$\\lambda$", ORANGE), ("$\\sum$", K), ("$D_{ij}$", TEAL), ("$W_{ij}^2$", BLUE)], y=56, fs=22, cx=800)
    s.link(e[3], 697, 134, via=110); s.link(e[6], 1490, 134, via=110)
    s.head(200, 158, 1, "brain activity", RED); s.head(697, 158, 2, "connections W", BLUE); s.head(1050, 158, 3, "next step", RED); s.head(1490, 158, 5, "λ prunes long links", ORANGE)
    br = s.img(cx.paint(X[0], step=2), 45, 185, 310, 310 / cx.ratio, live=True); cw = 310 / T; s.im(X[:T, order[::2]].T, 45, 445, 310, 150, v=2.4, edge=RED, lw=2.8); s.tx(200, 618, "360 regions × time", 12); win = s.anim(s.box(0, 441, cw, 158, 3, K)); nx = s.anim(s.box(0, 441, cw, 158, 3, ORANGE))
    S1 = s.strip(X[[0]][:, rows].T, 395, 190, 36, 405, RED); s.tx(413, 618, "$x_t$", 15); w1 = s.path((355, 520), (395, 392), RED, 3.4)
    mx, my, ms = 495, 190, 405; s.im(Wf[np.ix_(show, show)], mx, my, ms, ms, v=np.quantile(np.abs(Wf), .985), edge=BLUE, lw=4); row = s.anim(s.box(mx - 4, 0, ms + 8, ms / m + 7, 3, K)); s.line([431, 495], [392, 392], RED, 3.4); s.circ(463, 392, "×")
    S2 = s.strip(P[[0]][:, rows].T, 965, 190, 36, 405, ORANGE); S3 = s.strip(X[[0]][:, rows].T, 1095, 190, 36, 405, RED); s.tx(983, 618, "predicted", 12); s.tx(1113, 618, "recorded", 12); w2 = s.pipe([(900, 392), (965, 392)], BLUE); s.line([1001, 1095], [392, 392], K, 2.6); s.circ(1048, 392, "−"); cell = s.anim(s.box(960, 0, 46, 11, 3, K))
    # distance
    s.head(250, 676, 4, "distance D", TEAL); cm = seq(TEAL); seed = int(show[20]); bd = s.img(cx.paint(D[seed], cmap=cm, vmin=0, vmax=2.1, step=2), 45, 700, 255, 255 / cx.ratio, live=True); star = s.anim(s.a.plot([], [], "o", ms=10, mfc=ORANGE, mec=K, mew=2, zorder=15)[0])
    s.im(D[np.ix_(show, show)], 345, 700, 180, 180, v=2.1, vmin=0, cmap=cm, edge=TEAL, lw=2.8); rd = s.anim(s.box(341, 0, 188, 9, 3, ORANGE)); w3 = s.pipe([(525, 790), (678, 790), (678, 595)], TEAL); s.circ(678, 690, "λ", ORANGE); s.tx(735, 690, "long links cost more", 12, ha="left"); s.tx(735, 760, "R² = 0.744", 21, True, ha="left"); s.tx(735, 802, "on held-out brain activity, λ = 0.7", 12, ha="left")
    # what lambda does
    for k, (l, x) in enumerate(((.1, 1270), (.9, 1500))):
        wd = 205; h = wd / Nn.cx.ratio; s.img(Nn.cx.paint(step=2, base="#EEF1F4", lines=0), x, 200, wd, h); B, c, Q = links(Nn, Nn.adj(l), x, 200, wd, h, 230, l); s.a.add_collection(LineCollection(B, colors=c, lw=1.5, zorder=6)); s.a.plot(Q[:, 0], Q[:, 1], "o", ms=4, color=NAVY, mec=W, mew=.5, zorder=7); s.tx(x + wd / 2, 200 + h + 24, f"λ = {l}", 16, True)
    s.line([1300, 1340], [540, 540], RED, 4); s.tx(1352, 540, "long link", 12, ha="left"); s.line([1520, 1560], [540, 540], NAVY, 4); s.tx(1572, 540, "short link", 12, ha="left")
    # which lambda fits: agreement with the EC of the surrogate brain, value at 0.7 from the paper
    s.tx(1490, 640, "λ = 0.7 fits best", 21, True); s.tx(1490, 702, "closest to the connections found by\nnudging a surrogate brain: r = 0.82", 12); s.tx(1490, 772, "100 people, repeated in 100 others", 12)
    d = s.dots([(w1, 0, .15, RED), (w2, .35, .5, BLUE), (w3, .6, .95, TEAL)]); ys = np.linspace(8, m - 9, nt).astype(int)

    def draw(u):
        j = min(int(u), nt - 1); p = u - j; t = t0 + j; br.set_data(cx.paint(X[t], step=2)); win.set_x(45 + t * cw); nx.set_x(45 + (t + 1) * cw); S1.set_data(X[[t]][:, rows].T); g = ramp(p, .45, .6); a0 = t if j else t0 + nt; S2.set_data((P[a0] * (1 - g) + P[t + 1] * g)[rows][:, None]); S3.set_data((X[a0] * (1 - g) + X[t + 1] * g)[rows][:, None])
        i = ys[j] + (ys[min(j + 1, nt - 1)] - ys[j]) * ramp(p, .8, 1); row.set_y(my + i / m * ms - 3); cell.set_y(190 + i / m * 405 - 4); q = show[ys[j]]; bd.set_data(cx.paint(D[q], cmap=cm, vmin=0, vmax=2.1, step=2)); star.set_data([45 + 255 * cx.xy[q, 0]], [700 + 255 / cx.ratio * cx.xy[q, 1]]); rd.set_y(700 + i / m * 180 - 4); d(p if p < .995 else 1)
    s.save(draw, hold(nt - 1e-6, 25) + sweep(0, nt - 1e-6, 30 * nt - 20), still_only=STILL)


def ce_spectrum():
    N = Net(); s = Scene("ce_spectrum", OUT); L = np.round(np.arange(.04, .961, .02), 2); AD = {l: N.adj(l) for l in L}; P0 = {}
    e = s.eq([("$\\lambda\\ \\mathrm{up}$", ORANGE), ("$\\longrightarrow$", K), ("$\\mathrm{cost} = \\sum\\ \\mathrm{length\\ of\\ links}$", RED), ("$\\mathrm{falls,}$", K), ("$\\mathrm{efficiency} = \\mathrm{mean}\\ (1\\,/\\,\\mathrm{steps})$", TEAL), ("$\\mathrm{falls\\ too}$", K)], y=50, fs=20, cx=880)
    s.link(e[0], 235, 134); s.link(e[2], 660, 134); s.head(235, 158, 1, "turn λ", ORANGE); s.head(660, 158, 2, "cost: how much wire", RED); s.head(660, 528, 3, "efficiency: few steps", TEAL); s.head(1130, 158, 4, "one spectrum"); s.head(1540, 158, 5, "tasks shift it")
    x, y, w = 40, 190, 395; h = w / N.cx.ratio; s.img(N.cx.paint(step=2, base="#EEF1F4", lines=0), x, y, w, h); lc = s.anim(s.a.add_collection(LineCollection([], lw=1.7, zorder=6))); Q = N.cx.xy * [w, h] + [x, y]; s.anim(s.a.plot(Q[:, 0], Q[:, 1], "o", ms=5.5, color=NAVY, mec=W, mew=.7, zorder=7)[0])
    s.line([75, 395], [775, 775], STEEL, 7); kn = s.anim(s.a.plot([], [], "o", ms=19, color=ORANGE, mec=W, mew=2, zorder=9)[0]); lt = s.live(235, 822, "", 19, True); s.tx(75, 806, "0", 12, family="Arial"); s.tx(395, 806, "1", 12, family="Arial")
    s.line([95, 135], [868, 868], RED, 4); s.tx(147, 868, "long link", 12, ha="left"); s.line([285, 325], [868, 868], NAVY, 4); s.tx(337, 868, "short link", 12, ha="left")
    # cost: histogram of link lengths
    hx, hy, hw, hh = 510, 190, 300, 225; ed = np.linspace(.15, 1.95, 13); H = {l: np.histogram(N.D[AD[l]], ed)[0] for l in L}; top = max(q.max() for q in H.values()); bars = []; bw = hw / 12
    for k in range(12): b = s.a.add_patch(__import__("matplotlib").patches.Rectangle((hx + k * bw + 2, hy + hh), bw - 4, 0, fc=mix(NAVY, RED, float(np.clip(((ed[k] + ed[k + 1]) / 2 - .75) / .55, 0, 1))), zorder=4)); bars.append(s.anim(b))
    ghost = [s.poly([(hx + k * bw + 2, hy + hh), (hx + k * bw + 2, hy + hh * (1 - v / top)), (hx + (k + 1) * bw - 2, hy + hh * (1 - v / top)), (hx + (k + 1) * bw - 2, hy + hh)], "none", STEEL, 1.3, 3) for k, v in enumerate(H[L[0]])]; s.line([hx, hx + hw], [hy + hh] * 2, K, 2); s.tx(hx + hw / 2, hy + hh + 24, "link length →", 12); s.tx(hx + hw, hy + 14, "cost", 12, ha="right"); cb = s.poly([(hx + hw - 130, hy + 34)] * 4, RED, None, 0, 5); s.anim(cb); s.box(hx + hw - 130, hy + 34, 130, 20, 1.6, K, 6)
    # efficiency: route between two far regions
    a, b = int(np.argmin(N.cx.pos[:40, 1])), int(np.argmax(N.cx.pos[:, 1] * (np.arange(80) >= 40) - 1e3 * (np.arange(80) < 40))); ew = 235; eh = ew / N.cx.ratio; ex, ey = 520, 556; s.img(N.cx.paint(step=2, base="#EEF1F4", lines=0), ex, ey, ew, eh); q2 = N.cx.xy * [ew, eh] + [ex, ey]; s.a.plot(q2[:, 0], q2[:, 1], "o", ms=3.5, color=STEEL, zorder=5)
    rt = s.anim(s.a.plot([], [], "-o", color=TEAL, lw=4, ms=9, mec=W, mew=1.2, zorder=8)[0]); s.a.plot(q2[[a, b], 0], q2[[a, b], 1], "o", ms=13, color=ORANGE, mec=K, mew=1.8, zorder=9); st = s.live(772, 610, "", 17, True, ha="left"); s.tx(772, 670, "from back\nto front", 12, ha="left"); s.tx(772, 752, "efficiency", 12, ha="left"); eb = s.poly([(772, 774)] * 4, TEAL, None, 0, 5); s.anim(eb); s.box(772, 774, 110, 20, 1.6, K, 6)
    PA = {l: N.path(AD[l], a, b) for l in L}
    # spectrum
    ax = s.inset(985, 205, 290, 480); ax.plot(N.C, N.E, color=STEEL, lw=7, solid_capstyle="round", zorder=2); ax.set_xlim(N.C.min() - .006, N.C.max() + .006); ax.set_ylim(N.E.min() - .012, N.E.max() + .012); ax.set_xlabel("cost"); ax.set_ylabel("efficiency"); ax.set_xticks([]); ax.set_yticks([])
    c7 = N.at(.7); ax.plot(*c7, "o", ms=21, mfc=W, mec=K, mew=2.6, zorder=4); ax.annotate("resting\nbrain", c7, xytext=(18, -46), textcoords="offset points", fontsize=14, fontweight="bold"); mv = s.anim(ax.plot([], [], "o", ms=13, color=ORANGE, mec=W, mew=1.5, zorder=6)[0]); p25.style_result_axes(ax, 12); [ax.spines[q].set_visible(False) for q in ("top", "right")]
    s.tx(1130, 800, "λ = 0.7", 21, True); s.tx(1130, 842, "much cheaper, still efficient", 12)
    # rest -> task; both groups share the start, depression moves less
    go = []
    for yy, name, l1, c in ((200, "healthy", .36, TEAL), (520, "depression", .58, PURPLE)):
        a2 = s.inset(1440, yy, 250, 215); a2.plot(N.C, N.E, color=mix(STEEL, W, .35), lw=6, solid_capstyle="round"); a2.set_xlim(ax.get_xlim()); a2.set_ylim(ax.get_ylim()); a2.set_xticks([]); a2.set_yticks([]); [a2.spines[q].set_visible(False) for q in ("top", "right")]; a2.set_xlabel("cost"); a2.set_ylabel("efficiency"); p25.style_result_axes(a2, 11)
        ln = s.anim(a2.plot([], [], color=c, lw=6, solid_capstyle="round", zorder=5)[0]); hd = s.anim(a2.plot([], [], "o", ms=13, color=c, mec=W, mew=1.5, zorder=7)[0]); a2.plot(*c7, "o", ms=12, mfc=W, mec=K, mew=2.2, zorder=6); s.ctx(1462, yy + 14, name, c, 15, ha="left"); q = a2.transData.transform(N.at(.7)); s.tx(q[0] / s.f.bbox.width * s.w - 14, s.h - q[1] / s.f.bbox.height * s.h - 16, "rest", 12, ha="right"); q = a2.transData.transform(N.at(l1)); s.tx(q[0] / s.f.bbox.width * s.w + 12, s.h - q[1] / s.f.bbox.height * s.h + 24, "task", 12, ha="left"); go.append((ln, hd, l1))
    s.tx(1565, 800, "smaller shift", 21, True); s.tx(1565, 842, "same start, less change", 12)

    def draw(u):                                                        # 0..1 λ up, 1..1.6 back to 0.7, 1.6..2.6 task
        lam = .06 + .88 * ramp(u, 0, 1) if u < 1.05 else .94 - .24 * ramp(u, 1.1, 1.5); l = L[np.argmin(np.abs(L - lam))]; B, c, _ = links(N, AD[l], x, y, w, h, 330, l); lc.set_segments(B); lc.set_color(c); kn.set_data([75 + 320 * lam], [775]); lt.set_text(f"λ = {lam:.2f}"); C, E_ = N.at(lam); mv.set_data([C], [E_]); w1, w2 = 130 * C / N.C.max() * .97, 110 * (E_ - .45) / (N.E.max() - .45) * .97; cb.set_xy([(hx + hw - 130, hy + 34), (hx + hw - 130 + w1, hy + 34), (hx + hw - 130 + w1, hy + 54), (hx + hw - 130, hy + 54)]); eb.set_xy([(772, 774), (772 + w2, 774), (772 + w2, 794), (772, 794)])
        for k, v in enumerate(H[l]): bars[k].set_height(-hh * v / top)
        rt.set_data(q2[PA[l], 0], q2[PA[l], 1]); st.set_text(f"{len(PA[l]) - 1} steps"); g = ramp(u, 1.6, 2.5) if u >= 1.05 else 0
        for ln, hd, l1 in go: z = np.linspace(.7, .7 + (l1 - .7) * g, 30); xy = np.array([N.at(q) for q in z]); ln.set_data(xy[:, 0], xy[:, 1]); hd.set_data(*xy[-1:].T)
    s.save(draw, hold(2.7, 30) + sweep(0, 1.05, 130) + sweep(1.05, 2.7, 80) + hold(2.7, 15), still_only=STILL)


for nm in sys.argv[3:]: globals()[nm]()
