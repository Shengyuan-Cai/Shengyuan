"""Social Behavior Atlas (Nature Machine Intelligence 2024): from a few labelled frames to a map of social behaviour."""
from kit import *

OUT = sys.argv[1]; STILL = sys.argv[2] == "still"
M1, M2 = ROSE, TEAL


def p3(q, z, x, y, w): return np.array([x + w * (.5 + .40 * q[0] + .15 * q[1]), y + w * (.30 + .235 * q[1] - .62 * z)])


def arena(s, x, y, w):
    th = np.linspace(0, 2 * np.pi, 90); P = np.array([p3((1.08 * np.cos(t), 1.08 * np.sin(t)), 0, x, y, w) for t in th]); s.poly(P, "#EEF2F5", STEEL, 2.4, 2)
    for v in (-.6, -.2, .2, .6):
        q = np.sqrt(1.08 ** 2 - v ** 2)
        for a, b in (((-q, v), (q, v)), ((v, -q), (v, q))): A, B = p3(a, 0, x, y, w), p3(b, 0, x, y, w); s.line([A[0], B[0]], [A[1], B[1]], "#D5DCE3", 1.2, 2.1)


class Skel:
    """Two moving 3D skeletons."""
    def __init__(self, s, x, y, w, lw=3.2, ms=6.5):
        self.g = (x, y, w); self.L = [[s.anim(s.line([], [], c, lw, 6 - i)) for _ in BONES] for i, c in enumerate((M1, M2))]; self.D = [s.anim(s.a.plot([], [], "o", ms=ms, color=c, mec=W, mew=.9, zorder=8 - i)[0]) for i, c in enumerate((M1, M2))]

    def set(self, k, s=.40):
        for i in (0, 1):
            B = body(mouse_pose(k, i), s); Q = {n: p3(v, HEIGHT[n] * s * 1.25, *self.g) for n, v in B.items()}
            for l, (a, b) in zip(self.L[i], BONES): l.set_data([Q[a][0], Q[b][0]], [Q[a][1], Q[b][1]])
            q = np.array(list(Q.values())); self.D[i].set_data(q[:, 0], q[:, 1])


def sbea_track():
    s = Scene("sbea_track", OUT); px = (150, 200); sz = .40; F = 200
    e = s.eq([("$\\mathrm{new\\ scene}$", ORANGE), ("$=$", K), ("$\\mathrm{empty\\ arena}$", STEEL), ("$+$", K), ("$\\mathrm{mouse\\ 1}$", M1), ("$+$", K), ("$\\mathrm{mouse\\ 2}$", M2), ("$\\mathrm{,\\ moved\\ along\\ real\\ paths}$", K)], y=50, fs=21, cx=880)
    s.link(e[0], 560, 134); s.head(190, 158, 1, "a few labels"); s.head(560, 158, 2, "many new scenes", ORANGE); s.head(860, 158, 3, "learn", BLUE); s.head(1160, 158, 4, "four cameras"); s.head(1530, 158, 5, "3D poses with identity")
    # 1 ingredients
    g0, _ = film([], px); s.img(tint(g0, [], []), 45, 190, 250, 188, STEEL, 4); s.tx(170, 398, "empty arena", 12)
    P0 = [mouse_pose(.62, 0), mouse_pose(.62, 1)]; g, mk = film(P0, px, sz); s.img(tint(g, mk, (M1, M2), .72), 45, 425, 250, 188, K, 2.2); s.tx(170, 633, "outlined by hand", 12)
    s.box(45, 660, 250, 150, 2.2, K, 3); tr = []
    for i, c in ((0, M1), (1, M2)): q = np.array([mouse_pose(k, i)[0] for k in np.linspace(0, 1, 120)]); q = q * [120, 118] * 1.15 + [170, 735]; s.line(q[:, 0], q[:, 1], c, 3, 4); tr.append((q, s.anim(s.a.plot([], [], "o", ms=9, color=c, mec=W, zorder=8)[0])))
    s.tx(170, 830, "walking paths", 12); s.tx(170, 872, "400–800 frames", 15, True)
    w1 = [s.path((295, y), (362, 460), c, 3.2) for y, c in ((284, STEEL), (519, M1), (735, M2))]; s.circ(362, 460, "+"); w1b = s.pipe([(375, 460), (420, 460)], ORANGE)
    # 2 grid of synthetic scenes
    r = np.random.default_rng(7); cells_ = []; G = []
    for i in range(10):
        a, b = mouse_pose(r.random(), 0), mouse_pose(r.random(), 1); off = r.uniform(-.18, .18, 2); a = (a[0] + [.18, 0] + off, a[1], a[2]); b = (b[0] - [.18, 0] + off, b[1], b[2]); g, m = film([a, b] if i % 2 else [b, a], (105, 140), sz + .04, seed=i); m = m if i % 2 else m[::-1]
        x, y = 420 + 142 * (i % 2), 190 + 108 * (i // 2); G.append((tint(g, [], []), tint(g, m, (M1, M2), .6))); o = s.img(G[-1][0], x, y, 138, 104, None, live=True); cells_.append(o)
    s.box(417, 187, 286, 542, 3, ORANGE); cur = s.anim(s.box(0, 0, 138, 104, 3.4, K)); s.tx(560, 768, "labels come for free,\nalso when mice overlap", 12)
    # 3 network
    w2 = s.pipe([(703, 460), (762, 460)], ORANGE); wave, end = s.net(762, 465, [330, 230, 230, 330], w=26, gap=26, d=20); s.tx(860, 668, "finds and separates\nthe animals", 12)
    # 4 camera views
    V = [(0., 1.), (np.pi / 2, .78), (np.pi, .9), (-np.pi / 2, .7)]; ims = []; vx, vw, vh = 1050, 220, 160
    for i in range(4): y = 190 + 172 * i; ims.append(s.img(np.ones(px + (3,)), vx, y, vw, vh, K, 2.2, live=True))
    pts = [[s.anim(s.a.plot([], [], "o", ms=4.2, color=c, mec=W, mew=.6, zorder=9)[0]) for c in (mix(M1, W, .25), mix(M2, W, .25))] for _ in range(4)]
    w3 = [s.path((end - 8, 460), (vx, 270 + 172 * i), BLUE, 2.6) for i in range(4)]; s.tx(1160, 894, "body points found", 12)
    # 5 three dimensions
    ax_, ay, aw = 1330, 245, 400; arena(s, ax_, ay, aw); sk = Skel(s, ax_, ay, aw); w4 = [s.path((vx + vw, 270 + 172 * i), (1360, 420), STEEL, 2) for i in range(4)]
    s.head(1530, 590, 6, "who is who"); solo = []
    for i, (c, n) in enumerate(((M1, "mouse 1"), (M2, "mouse 2"))): x = 1355 + 185 * i; solo.append(s.img(np.ones((100, 133, 3)), x, 615, 165, 124, c, 4, live=True)); s.ctx(x + 82, 760, n, c, 13)
    s.tx(1530, 814, "learned from videos of each\nmouse alone, no labels", 12); s.tx(1530, 878, "> 85 % correct for pairs", 15, True)
    d = s.dots([(w, .02, .2, c) for w, c in zip(w1, (STEEL, M1, M2))] + [(w1b, .18, .26, ORANGE), (w2, .3, .4, ORANGE)] + [(w, .56, .7, BLUE) for w in w3] + [(w, .74, .92, STEEL) for w in w4]); n = 5
    Fm = {}
    def frame(k):
        if k not in Fm:
            z = k / 100; out = []
            for i, (rot, tl) in enumerate(V): P = [mouse_pose(z, 0), mouse_pose(z, 1)]; g, m = film(P, px, sz, rot, tl, seed=i); out.append(tint(g, m, (M1, M2), .5))
            so = [film([(np.array([0., 0.]) + .3 * np.array([np.cos(6.28 * z + i), np.sin(6.28 * z + i)]), 6.28 * z + i + 1.57, .1)], (100, 133), .55, seed=0)[0] for i in (0, 1)]; Fm[k] = out, [tint(q, [], []) for q in so]
        return Fm[k]

    def draw(u):
        j = min(int(u), n - 1); p = u - j; k = int(round(u / n * 50)) * 2 % 100; A, B = frame(k)
        for i, (rot, tl) in enumerate(V):
            ims[i].set_data(A[i]); R = np.array([[np.cos(rot), np.sin(rot)], [-np.sin(rot), np.cos(rot)]])
            for m in (0, 1): Q = np.array(list(body(mouse_pose(k / 100, m), sz).values())) @ R; pts[i][m].set_data(vx + vw / 2 + Q[:, 0] * .47 * vh, 190 + 172 * i + vh / 2 + Q[:, 1] * .47 * vh * tl)
        for o, q in zip(solo, B): o.set_data(q)
        sk.set(u / n % 1)
        for q, o in tr: z = q[int(k / 100 * 119)]; o.set_data([z[0]], [z[1]])
        i = min(9, int(u / n * 11)); cur.set_xy((420 + 142 * (i % 2), 190 + 108 * (i // 2)))
        for q, o in enumerate(cells_): o.set_data(G[q][1] if q <= i else G[q][0])
        wave(p, .4, .6); d(p if p < .995 else 1)
    s.save(draw, hold(n - 1e-6, 15) + sweep(0, n - 1e-6, 235), still_only=STILL)


def sbea_atlas():
    s = Scene("sbea_atlas", OUT); T = 240; tt = np.arange(T) / T; r = np.random.default_rng(3)
    e = s.eq([("$\\mathrm{social\\ behaviour}$", PURPLE), ("$=$", K), ("$\\mathrm{locomotion}$", NAVY), ("$+$", K), ("$\\mathrm{body\\ movement}$", ROSE), ("$+$", K), ("$\\mathrm{distance}$", TEAL)], y=50, fs=22, cx=880)
    # behaviour states with their own locomotion, movement and distance; the traces and the similarity come from them
    prof = {0: (.15, .85, .15), 1: (.85, .25, .3), 2: (.3, .4, .85), 3: (.1, .15, .55), 4: (.7, .7, .65)}; seqn = [(0, 40), (1, 34), (2, 44), (0, 30), (3, 36), (4, 28), (1, 28)]; lab = np.concatenate([[a] * b for a, b in seqn]); base = np.array([prof[a] for a in lab]).T; Z = gaussian_filter1d(base, 2.2, axis=1); fr = np.array([.07, .16, .05])
    Z = np.clip(Z + np.array([.045, .075, .03])[:, None] * np.sin(2 * np.pi * tt[None] * np.array([24, 40, 11])[:, None] + base * 9) + gaussian_filter1d(r.normal(0, .06, (3, T)), 1.2, axis=1), .02, .98); cut = np.cumsum([b for _, b in seqn])[:-1]
    s.head(215, 158, 1, "3D motion"); s.head(640, 158, 2, "split into three parts"); s.head(1055, 158, 3, "find repeats"); s.head(1500, 158, 5, "behaviour atlas", PURPLE)
    arena(s, 25, 255, 380); sk = Skel(s, 25, 255, 380, 3, 6)
    for i, c in ((0, M1), (1, M2)): q = np.array([p3(mouse_pose(k, i)[0], 0, 25, 255, 380) for k in np.linspace(0, 1, 100)]); s.line(q[:, 0], q[:, 1], mix(c, W, .5), 2.4, 3)
    s.ctx(135, 525, "mouse 1", M1, 12.5); s.ctx(295, 525, "mouse 2", M2, 12.5)
    x, w, U = 470, 340, []; ys = (212, 346, 480)
    for y, z, c, n in zip(ys, Z, (NAVY, ROSE, TEAL), ("locomotion", "body movement", "distance")):
        s.a.add_patch(__import__("matplotlib").patches.Rectangle((x, y), w, 100, fc=mix(c, W, .93), ec="none", zorder=1)); q, *_ = s.trace(x, y, w, 100, z, c, 0, 1, edge=c, lw=2.8, zero=False); U.append(q); s.ctx(x + 6, y - 14, n, c, 12, ha="left")
        for k in cut: s.line([x + k / T * w] * 2, [y, y + 100], K, 1.4, 5, ls=(0, (3, 2)))
    w1 = [s.path((395, 380), (x, y + 50), c, 3) for y, c in zip(ys, (NAVY, ROSE, TEAL))]; cu = s.anim(s.vline(x, 207, 585, 2.2))
    # similarity of every moment with every other
    D2 = ((Z[:, :, None] - Z[:, None]) ** 2).sum(0); Sm = np.exp(-gaussian_filter(D2, 2) / .09); mx, my, ms = 890, 195, 330; s.im(Sm, mx, my, ms, ms, v=1, vmin=0, cmap=seq(NAVY), edge=NAVY, lw=3); a = 0
    for k in list(cut) + [T]: s.box(mx + a / T * ms, my + a / T * ms, (k - a) / T * ms, (k - a) / T * ms, 2.6, ORANGE, 6); a = k
    h1 = s.anim(s.line([], [], K, 2, 8)); h2 = s.anim(s.line([], [], K, 2, 8)); w2 = [s.path((x + w, y + 50), (mx, 360), c, 3) for y, c in zip(ys, (NAVY, ROSE, TEAL))]; s.tx(1055, 548, "similar moments are dark", 12)
    # modules
    CM = [PURPLE, NAVY, TEAL, STEEL, ORANGE]; s.head(640, 648, 4, "cut into modules", ORANGE); rib = []; a = 0; bx, bw, by = 45, 1175, 680
    for (q, b) in seqn: s.a.add_patch(__import__("matplotlib").patches.Rectangle((bx + a / T * bw + 2, by), b / T * bw - 4, 58, fc=CM[q], ec="none", zorder=3)); rib.append((a, b, q)); a += b
    cb = s.anim(s.vline(bx, by - 10, by + 68, 3.4)); s.tx(bx, 768, "time →", 12, ha="left"); w3 = s.pipe([(1055, 565), (1055, 680)], ORANGE)
    S = []
    for i, (a, b, q) in enumerate(rib):                                 # a small skeleton snapshot for every module
        xx = bx + (a + b / 2) / T * bw; k = (a + b / 2) / T
        for m, c in ((0, M1), (1, M2)):
            B = {n: np.array([xx, 830]) + v * 78 for n, v in body(mouse_pose(k, m), .42).items()}
            for u_, v_ in BONES: s.line([B[u_][0], B[v_][0]], [B[u_][1], B[v_][1]], c, 1.8, 4)
    # atlas: density of many modules, coloured regions
    ax_, ay, aw, ah = 1300, 190, 410, 330; cen = np.array([[.24, .30], [.70, .24], [.76, .70], [.30, .76], [.52, .50]]); n = 260; own = r.choice(5, n, p=[.24, .22, .2, .18, .16]); X = np.clip(cen[own] + r.normal(0, .058, (n, 2)), .04, .96); H = np.zeros((165, 205)); np.add.at(H, ((X[:, 1] * 165).astype(int), (X[:, 0] * 205).astype(int)), 1); H = gaussian_filter(H, 9); H /= H.max()
    YY, XX = np.mgrid[0:165, 0:205]; near = np.argmin([(XX / 205 - c[0]) ** 2 + (YY / 165 - c[1]) ** 2 for c in cen], 0); rgb = np.array([to_rgb(c) for c in CM])[near]; al = np.clip(H * 1.15, 0, 1)[..., None] ** .8 * .62; s.img(1 - al * (1 - rgb), ax_, ay, aw, ah, PURPLE, 3.2)
    ed = np.zeros((165, 205), bool); ed[:, 1:] |= near[:, 1:] != near[:, :-1]; ed[1:] |= near[1:] != near[:-1]; ov = np.ones((165, 205, 4)); ov[..., 3] = gaussian_filter(ed.astype(float), .8) * 1.4; s.img(np.clip(ov, 0, 1), ax_, ay, aw, ah, None, z=2.4)
    for c in range(5): q = X[own == c]; s.a.plot(ax_ + q[:, 0] * aw, ay + q[:, 1] * ah, "o", ms=4, color=CM[c], mec=W, mew=.4, zorder=5)
    hd = s.anim(s.a.plot([], [], "o", ms=16, mfc="none", mec=K, mew=3, zorder=9)[0]); s.tx(1505, 540, "each dot is one module, 260 types", 12); w4 = s.pipe([(1220, 709), (1262, 709), (1262, 360), (1300, 360)], PURPLE)
    # phenotype space of the three groups
    s.head(1505, 582, 6, "autism model stands out"); gx, gy, gw, gh = 1330, 632, 350, 148; s.line([gx, gx, gx + gw], [gy, gy + gh, gy + gh], K, 2)
    for (cx, cy), c, l, ha, tx, ty in (((.20, .42), NAVY, "two normal", "left", .05, .02), ((.52, .72), STEEL, "mixed pair", "left", .62, .80), ((.80, .42), RED, "two mutant", "right", 1.0, .02)): q = np.c_[r.normal(cx, .045, 20), r.normal(cy, .085, 20)]; s.a.plot(gx + q[:, 0] * gw, gy + q[:, 1] * gh, "o", ms=6, color=c, mec=W, mew=.7, zorder=5); s.ctx(gx + tx * gw, gy + ty * gh - 2, l, c, 11.5, ha=ha)
    s.tx(1505, 814, "24 behaviours differ", 17, True); s.tx(1505, 850, "normal vs Shank3B mutant pairs", 12)
    d = s.dots([(q, 0, .3, c) for q, c in zip(w1, (NAVY, ROSE, TEAL))] + [(q, .3, .6, c) for q, c in zip(w2, (NAVY, ROSE, TEAL))] + [(w3, .6, .75, ORANGE), (w4, .72, 1, PURPLE)]); pick = [np.where(own == q)[0][3 + i] for i, (_, _, q) in enumerate(rib)]

    def draw(u):
        i = u * (T - 1); sk.set(u % 1)
        for q in U: q(i)
        z = x + (i + .5) / T * w; cu.set_xdata([z, z]); z = (i + .5) / T * ms; h1.set_data([mx, mx + ms], [my + z] * 2); h2.set_data([mx + z] * 2, [my, my + ms]); z = bx + (i + .5) / T * bw; cb.set_xdata([z, z]); j = next(k for k, (a, b, _) in enumerate(rib) if i < a + b); hd.set_data([ax_ + X[pick[j], 0] * aw], [ay + X[pick[j], 1] * ah]); hd.set_markeredgecolor(K); p = (u * 5) % 1; d(p if .001 < u < .999 else 0)
    s.save(draw, hold(1, 15) + sweep(0, 1, 235), still_only=STILL)


for nm in sys.argv[3:]: globals()[nm]()
