"""Building blocks for the framework GIFs on the paper pages: a flat compute flow (flow2d.Scene of the
2-5d-plotting-convention skill) with equation connectors, solid network blocks, pipes, zoom cones, and
drawn but realistic content (cortex, camera frames, two-photon images).

Brain surface: fsaverage5 (FreeSurfer), as shipped with nilearn; set FSAVERAGE to that folder or wheel."""
import base64, gzip, os, re, sys, zipfile, zlib
from pathlib import Path
import numpy as np
sys.path.insert(0, os.path.expanduser("~/.claude/skills/2-5d-plotting-convention/scripts"))
import flow2d as fl  # noqa: E402
import plot_25d as p25  # noqa: E402
from flow2d import DIV, ease, hold, ramp, seq, sweep  # noqa: E402,F401
from matplotlib.colors import LinearSegmentedColormap, to_rgb  # noqa: E402
from matplotlib.patches import Polygon  # noqa: E402
from scipy.ndimage import gaussian_filter, gaussian_filter1d  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402

K, W = "#000000", "#FFFFFF"
RED, NAVY, BLUE, TEAL, ROSE, ORANGE, PURPLE, STEEL, GREEN = "#C03828", "#2E4759", "#1B5E96", "#2A788E", "#C45A8A", "#D9821F", "#64459B", "#8CA3BC", "#4E8A5E"
CACHE = Path(os.environ.get("GIF_CACHE", "/tmp/summary-gifs")); CACHE.mkdir(parents=True, exist_ok=True)


def mix(a, b, t): return "#%02X%02X%02X" % tuple(int(round(255 * (x * (1 - t) + y * t))) for x, y in zip(to_rgb(a), to_rgb(b)))


# ------------------------------------------------------------------------------------------ scene
class Scene(fl.Scene):
    FPS = 25

    def __init__(self, name, out): super().__init__(name, out=out, fps=self.FPS)

    def ctx(self, x, y, s, c=K, fs=15, b=True, **k):
        """Text in the colour of its variable (allowed for headings and values that belong to one variable)."""
        t = self.tx(x, y, s, fs, b, **k); t.set_color(c); t._eq = True; self._pin(c); return t

    def head(self, x, y, n, s, c=K, fs=14):
        """Numbered panel title."""
        return self.ctx(x, y, f"{n} {s}" if n else s, c, fs)

    def link(self, t, x, y, c=None, via=104, lw=2.6):
        """Rounded connector from an equation term down to the panel it names."""
        self.f.canvas.draw(); b = t.get_window_extent(); X = (b.x0 + b.x1) / 2 / self.f.bbox.width * self.w; y0 = self.h - b.y0 / self.f.bbox.height * self.h + 7
        c = c or t.get_color(); return self.pipe([(X, y0), (X, via), (x, via), (x, y)], c, lw, r=16)

    def pipe(self, P, c, lw=3.4, r=22, z=1, glow=False, ls="-"):
        """Right-angled wire with rounded corners. Returns (X, Y) for dots()."""
        P = [np.array(p, float) for p in P]; P = [P[0]] + [p for a, p in zip(P, P[1:]) if np.hypot(*(p - a)) > .5]; out = [P[0]]
        for a, b, d in zip(P, P[1:], P[2:]):
            ra = min(r, np.hypot(*(b - a)) / 2, np.hypot(*(d - b)) / 2); u, v = (b - a) / np.hypot(*(b - a)), (d - b) / np.hypot(*(d - b)); s = np.linspace(0, 1, 14)[:, None]
            p, q = b - u * ra, b + v * ra; out += list((1 - s) ** 2 * p + 2 * s * (1 - s) * b + s ** 2 * q)
        out = np.array(out + [P[-1]]); L = np.r_[0, np.cumsum(np.hypot(*np.diff(out, axis=0).T))]; s = np.linspace(0, L[-1], 160); X, Y = np.interp(s, L, out[:, 0]), np.interp(s, L, out[:, 1])
        if glow: self.line(X, Y, mix(c, W, .72), lw * 2.6, z)
        self.line(X, Y, c, lw, z + .1, ls=ls) if ls == "-" else self.a.plot(X, Y, color=c, lw=lw, ls=ls, zorder=z + .1)
        return X, Y

    def cone(self, a, b, c="#DCE6EE", z=.5):
        """Zoom cone between two edges a = (x, y0, y1) and b = (x, y0, y1)."""
        self.a.add_patch(Polygon([(a[0], a[1]), (b[0], b[1]), (b[0], b[2]), (a[0], a[2])], closed=True, fc=mix(c, W, .45), ec="none", zorder=z))
        for i in (1, 2): self.line([a[0], b[0]], [a[i], b[i]], mix(c, NAVY, .35), 1.3, z + .1)

    def poly(self, P, fc, ec=None, lw=1.2, z=3, alpha=1): return self.a.add_patch(Polygon(P, closed=True, fc=fc, ec=ec or "none", lw=lw, zorder=z, alpha=alpha))

    def block(self, x, y, w, h, c=BLUE, d=26, z=3, lit=True):
        """Solid layer (front face at x, y, w, h; depth d). Returns the front overlay whose alpha lights it up."""
        q = d * .72; L, M, S_ = mix(c, W, .82), mix(c, W, .93), mix(c, W, .58); e = mix(c, W, .25)
        self.poly([(x, y), (x + d, y - q), (x + w + d, y - q), (x + w, y)], M, e, 1.1, z); self.poly([(x + w, y), (x + w + d, y - q), (x + w + d, y + h - q), (x + w, y + h)], S_, e, 1.1, z)
        self.poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], L, e, 1.1, z + .1)
        g0 = y + h * .30; self.poly([(x, g0), (x + w, g0 - w * .8), (x + w, g0 - w * .8 + h * .11), (x, g0 + h * .11)], W, None, 0, z + .2, .75)
        if not lit: return None
        o = self.poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], c, None, 0, z + .3, 0); return self.anim(o)

    def net(self, x, cy, hs, c=BLUE, w=30, gap=34, d=26):
        """Row of solid layers centred on cy. Returns (update(u) that sends a wave through, right end)."""
        O = [self.block(x + i * (w + gap), cy - h / 2, w, h, c, d, z=3 + .5 * i) for i, h in enumerate(hs)]

        def upd(p, a=.25, b=.55):
            for i, o in enumerate(O): o.set_alpha(.62 * np.exp(-.5 * ((p - (a + (b - a) * i / max(1, len(O) - 1))) / .055) ** 2))
        return upd, x + len(hs) * (w + gap) - gap + d

    def img(self, rgb, x, y, w, h, edge=None, lw=2.6, z=2, live=False):
        """RGB(A) picture."""
        o = self.a.imshow(rgb, extent=(x, x + w, y + h, y), aspect="auto", interpolation="bilinear", zorder=z)
        if edge: self.box(x, y, w, h, lw, edge, z + 1)
        self._lim(); return self.anim(o) if live else o

    def circ(self, x, y, s, c=K, ms=23, fs=14, lw=2.2): return super().circ(x, y, s, c, ms, fs, lw)

    def live(self, *a, **k): return self.anim(self.tx(*a, **k))

    def strip(self, M, x, y, w, h, edge, v=2.4, lw=2.8, cmap=DIV, live=True):
        o = self.im(M, x, y, w, h, v=v, cmap=cmap, edge=edge, lw=lw); return self.anim(o) if live else o


# ------------------------------------------------------------------------------------------ cortex
def _gii(raw):
    out = []
    for m in re.finditer(r"<DataArray(.*?)</DataArray>", gzip.decompress(raw).decode("latin1"), re.S):
        t = m.group(1); dt = np.float32 if "FLOAT32" in t else np.int32; b = base64.b64decode(re.search(r"<Data>(.*?)</Data>", t, re.S).group(1))
        a = np.frombuffer(zlib.decompress(b) if "GZip" in t else b, dt); dims = [int(q) for q in re.findall(r'Dim\d="(\d+)"', t)]
        out.append(a.reshape(dims, order="F" if "ColumnMajor" in t else "C"))
    return out


def _surf(name):
    src = Path(os.environ["FSAVERAGE"])
    if src.suffix == ".whl": return _gii(zipfile.ZipFile(src).read(f"nilearn/datasets/data/fsaverage5/{name}.gii.gz"))
    return _gii((src / f"{name}.gii.gz").read_bytes())


def _kmeans(X, k, seed=0, it=25):
    r = np.random.default_rng(seed); C = X[r.choice(len(X), k, replace=False)]
    for _ in range(it):
        l = cKDTree(C).query(X)[1]; C = np.array([X[l == i].mean(0) if (l == i).any() else C[i] for i in range(k)])
    return cKDTree(C).query(X)[1]


def _raster(P, F, vals, size):
    """Depth-buffered picture: P (n, 3) in pixels with z towards the viewer; returns face index and barycentrics."""
    H_, W_ = size; zb = np.full(size, -1e9); fi = np.full(size, -1); bc = np.zeros(size + (3,))
    for f, (a, b, c) in enumerate(P[F]):
        x0, x1 = int(max(0, np.floor(min(a[0], b[0], c[0])))), int(min(W_ - 1, np.ceil(max(a[0], b[0], c[0])))); y0, y1 = int(max(0, np.floor(min(a[1], b[1], c[1])))), int(min(H_ - 1, np.ceil(max(a[1], b[1], c[1]))))
        den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if x1 < x0 or y1 < y0 or abs(den) < 1e-9: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / den; v = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / den; w = 1 - u - v
        z = u * a[2] + v * b[2] + w * c[2]; ok = (u >= -1e-6) & (v >= -1e-6) & (w >= -1e-6) & (z > zb[y0:y1 + 1, x0:x1 + 1])
        zb[y0:y1 + 1, x0:x1 + 1][ok] = z[ok]; fi[y0:y1 + 1, x0:x1 + 1][ok] = f; bc[y0:y1 + 1, x0:x1 + 1][ok] = np.stack([u, v, w], -1)[ok]
    return fi, bc


class Cortex:
    """Left hemisphere from the side ("side") or both from above ("top"), cut into n regions per hemisphere.
    paint(values) returns an RGBA picture with one value per region."""
    def __init__(self, view="side", n=180, px=900):
        f = CACHE / f"cortex-{view}-{n}-{px}.npz"
        if not f.exists(): self._build(view, n, px, f)
        z = np.load(f); self.lab, self.shade, self.alpha, self.edge, self.xy, self.pos, self.net = (z[k] for k in ("lab", "shade", "alpha", "edge", "xy", "pos", "net")); self.n = len(self.pos); self.shape = self.lab.shape
        self.ratio = self.shape[1] / self.shape[0]

    @staticmethod
    def _build(view, n, px, f):
        V, F, L, S_ = [], [], [], []; off = 0
        for h, hemi in enumerate(("left", "right")[: 1 if view == "side" else 2]):
            v, t = _surf(f"pial_{hemi}"); inf = _surf(f"infl_{hemi}")[0]; sph = _surf(f"sphere_{hemi}")[0]; sul = _surf(f"sulc_{hemi}")[0].ravel()
            V.append(v * .55 + .45 * (inf * (np.ptp(v, 0) / np.ptp(inf, 0)) + v.mean(0) - inf.mean(0) * (np.ptp(v, 0) / np.ptp(inf, 0)))); F.append(t + off); off += len(v); L.append(_kmeans(np.asarray(sph, float), n, 1 + h) + h * n); S_.append(sul)
        V, F, L, S_ = np.vstack(V), np.vstack(F), np.concatenate(L), np.concatenate(S_)
        N = np.zeros_like(V); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        for i in range(3): np.add.at(N, F[:, i], fn)
        N /= np.linalg.norm(N, axis=1)[:, None]
        if view == "side": Q = np.c_[-V[:, 1], -V[:, 2], -V[:, 0]]; M = np.c_[-N[:, 1], -N[:, 2], -N[:, 0]]     # nose to the left
        else: Q = np.c_[V[:, 0], -V[:, 1], V[:, 2]]; M = np.c_[N[:, 0], -N[:, 1], N[:, 2]]                        # nose up
        s = px / np.ptp(Q[:, 0]) * .97; lo = Q[:, :2].min(0) - np.ptp(Q[:, 0]) * .015; P = np.c_[(Q[:, :2] - lo) * s, Q[:, 2] * s]; size = (int(np.ceil(P[:, 1].max() + px * .015)), px)
        fi, bc = _raster(P, F, None, size); m = fi >= 0; g = lambda q: np.where(m, (q[F[fi]] * bc).sum(-1), 0)
        light = np.array([-.35, -.55, .76]); nx = np.stack([g(M[:, i]) for i in range(3)], -1); nx /= np.linalg.norm(nx, axis=-1, keepdims=True) + 1e-9
        shade = .50 + .50 * np.clip(nx @ light, 0, 1) + .10 * np.clip(nx[..., 2], 0, 1) - .055 * np.clip(g(S_), -2, 2); spec = np.clip(nx @ np.array([-.2, -.35, .915]), 0, 1) ** 26
        lab = np.where(m, L[F[fi, 0]], -1); near = bc.argmax(-1); lab = np.where(m, L[np.take_along_axis(F[fi], near[..., None], -1)[..., 0]], -1)
        e = np.zeros(size, bool); e[:, 1:] |= lab[:, 1:] != lab[:, :-1]; e[1:] |= lab[1:] != lab[:-1]
        k = L.max() + 1; pos = np.array([V[L == i].mean(0) for i in range(k)]); xy = np.array([P[L == i, :2].mean(0) for i in range(k)]) / [size[1], size[0]]
        net = _kmeans(pos * [1, 1, 1] if view == "side" else np.c_[np.abs(pos[:, 0]), pos[:, 1:]], 7, 3)
        np.savez_compressed(f, lab=lab.astype(np.int16), shade=np.stack([shade, spec], -1).astype(np.float32), alpha=gaussian_filter(m.astype(np.float32), .8), edge=gaussian_filter((e & m).astype(np.float32), .7), xy=xy, pos=pos, net=net)

    def paint(self, v=None, cmap=DIV, vmax=2.4, vmin=None, base="#E7E9EC", only=None, step=1, lines=.10):
        lab = self.lab[::step, ::step]; sh, sp = np.moveaxis(self.shade[::step, ::step], -1, 0); C = np.tile(np.array(to_rgb(base)), (self.n + 1, 1))
        if v is not None:
            lo = -vmax if vmin is None else vmin; c = cmap(np.clip((np.asarray(v) - lo) / (vmax - lo), 0, 1))[:, :3]; keep = np.ones(self.n, bool) if only is None else only; C[:-1][keep] = c[keep]
        rgb = C[lab] * np.clip(sh, 0, 1.12)[..., None]; rgb = rgb * (1 - lines * self.edge[::step, ::step, None]) + .20 * sp[..., None]
        return np.dstack([np.clip(rgb, 0, 1), self.alpha[::step, ::step]])


def activity(cx, T, seed=0, extra=80, noise=.5):
    """Activity of every region from x(t+1) = f(x) + noise, f = a signed, mostly local network. Returns (x, f, W)."""
    r = np.random.default_rng(seed); n = cx.n; D = np.linalg.norm(cx.pos[:, None] - cx.pos[None], axis=-1); far = (r.random((n, n)) < .035) * r.normal(0, .55, (n, n))
    A = np.exp(-(D / 17) ** 2); A = A / A.sum(1, keepdims=True); A = A + far * .16 - .05 * (np.abs(D - 60) < 12) * r.random((n, n)) * .25; A *= .93 / np.abs(np.linalg.eigvals(A)).max()
    f = lambda x: np.tanh(A @ x * 1.02); Kern = np.exp(-(D / 13) ** 2); Kern /= np.linalg.norm(Kern, axis=1, keepdims=True); x = np.zeros((T + extra, n))
    for t in range(1, T + extra): x[t] = f(x[t - 1]) + noise * Kern @ r.normal(0, 1, n)
    x = x[extra:]; return x, f, A


# ------------------------------------------------------------------------------------------ mice filmed from above
def mouse_pose(k, i):
    """Loop position k (0..1) of mouse i: centre, heading, bend; units = arena radius."""
    a = 2 * np.pi * k
    if i == 0: return np.array([-.30 + .20 * np.cos(a), .06 + .24 * np.sin(a)]), a + np.pi / 2, .35 * np.sin(2 * a)
    return np.array([.30 + .16 * np.cos(2.1 - a), -.02 + .26 * np.sin(2.1 - a)]), 2.1 - a - np.pi / 2, .35 * np.sin(3 * a + 1)


SPINE_U = np.array([1.0, .72, .45, .1, -.25, -.55, -.82]); RAD = np.array([.05, .15, .19, .20, .27, .25, .10])
BODY16 = {"nose": (1, 0), "earL": (.62, .20), "earR": (.62, -.20), "neck": (.45, 0), "pawFL": (.42, .30), "pawFR": (.42, -.30), "back": (0, 0), "hipL": (-.45, .24), "hipR": (-.45, -.24), "pawBL": (-.5, .38), "pawBR": (-.5, -.38), "tail0": (-.82, 0), "tail1": (-1.25, .0), "tail2": (-1.7, 0)}
BONES = [("nose", "neck"), ("earL", "neck"), ("earR", "neck"), ("neck", "back"), ("neck", "pawFL"), ("neck", "pawFR"), ("back", "hipL"), ("back", "hipR"), ("hipL", "tail0"), ("hipR", "tail0"), ("hipL", "pawBL"), ("hipR", "pawBR"), ("tail0", "tail1"), ("tail1", "tail2")]
HEIGHT = dict(nose=.10, earL=.24, earR=.24, neck=.20, pawFL=0, pawFR=0, back=.24, hipL=.20, hipR=.20, pawBL=0, pawBR=0, tail0=.10, tail1=.04, tail2=.02)


def body(pose, s=.30, pts=None):
    """Body points of a mouse in arena units; pts = {name: (along, across)}."""
    c, h, b = pose; f = np.array([np.cos(h), np.sin(h)]); n = np.array([-f[1], f[0]])
    q = lambda u, v: c + s * (u * f + (v + b * (.30 * max(u, 0) ** 2 + .42 * min(u + .4, 0) ** 2)) * n)
    return {k: q(*v) for k, v in (pts or BODY16).items()}


def film(poses, px=(150, 200), s=.30, rot=0., tilt=1., seed=0, floor=True, blur=.7, grey=(.17, .24)):
    """Grey camera frame with dark mice on a bright round floor; also returns one mask per mouse."""
    H_, W_ = px; Y, X = np.mgrid[0:H_, 0:W_]; q = .47 * H_; U = np.stack([(X - W_ / 2) / q, (Y - H_ / 2) / (q * tilt)], -1); R = np.array([[np.cos(rot), -np.sin(rot)], [np.sin(rot), np.cos(rot)]]); U = U @ R; r = np.hypot(U[..., 0], U[..., 1])
    g = np.where(r < 1, .80 - .10 * r ** 2 + .05 * U[..., 0], .52 - .10 * np.clip(r - 1, 0, 1)); g = np.where(np.abs(r - 1.0) < .035, .93, g); rng = np.random.default_rng(5); g = g + .05 * gaussian_filter(rng.normal(0, 1, px), 3) * 3 * (r < 1)
    if not floor: g = np.full(px, 1.)
    masks = []
    for j, p in enumerate(poses):
        m = np.zeros(px); hgt = np.zeros(px); P = {f"s{i}": (u, 0) for i, u in enumerate(SPINE_U)}; B = body(p, s, P); C = np.array([B[f"s{i}"] for i in range(7)]); t = np.linspace(0, 6, 40); Cx = np.c_[np.interp(t, range(7), C[:, 0]), np.interp(t, range(7), C[:, 1])]; Rr = np.interp(t, range(7), RAD) * s
        for (cx, cy), rr in zip(Cx, Rr): d2 = (U[..., 0] - cx) ** 2 + (U[..., 1] - cy) ** 2; hgt = np.maximum(hgt, np.sqrt(np.clip(rr ** 2 - d2, 0, None)))
        E = body(p, s); ears = np.zeros(px, bool)
        for e in ("earL", "earR"): ears |= (U[..., 0] - E[e][0]) ** 2 + (U[..., 1] - E[e][1]) ** 2 < (.115 * s) ** 2
        T = np.array([E["tail0"], E["tail1"], E["tail2"]]); u = np.linspace(0, 1, 40)[:, None]; T = (1 - u) ** 2 * T[0] + 2 * u * (1 - u) * T[1] + u ** 2 * T[2]; dt = np.min(np.hypot(U[..., 0, None] - T[:, 0], U[..., 1, None] - T[:, 1]), -1); tail = dt < .032 * s + .006
        gy, gx = np.gradient(gaussian_filter(hgt, .8)); lam = np.clip(.62 - 2.2 * (gx + gy) * q * .06 / s * .3, 0, 1.3); shadow = gaussian_filter((hgt > 0).astype(float), 3.2); g = g * (1 - .22 * np.roll(shadow, (3, 3), (0, 1)))
        g = np.where(tail, .42, g); g = np.where(ears, .36, g); g = np.where(hgt > 0, grey[0] + grey[1] * lam * (hgt / (Rr.max() + 1e-9)) ** .5, g); masks.append((hgt > 0) | ears | tail)
    g = gaussian_filter(g, blur) + np.random.default_rng(seed).normal(0, .012, px); return np.clip(g, 0, 1), masks


def tint(g, masks, cols, a=.55):
    rgb = np.repeat(g[..., None], 3, -1)
    for m, c in zip(masks, cols): m = gaussian_filter(m.astype(float), .6)[..., None] * a; rgb = rgb * (1 - m) + np.array(to_rgb(c)) * m * (.65 + .8 * g[..., None])
    return np.clip(rgb, 0, 1)


# ------------------------------------------------------------------------------------------ two-photon image
CELLS = None


def cells(n=34, seed=11):
    """Centres (0..1), radii and ring depth of neurons in one field of view, evenly spread."""
    global CELLS
    if CELLS is None:
        r = np.random.default_rng(seed); C = []
        while len(C) < n:
            p = .06 + .88 * r.random(2)
            if all(np.hypot(*(p - q)) > .115 for q in C): C.append(p)
        CELLS = np.array(C), r.uniform(.026, .036, n)
    return CELLS


def twophoton(act, px=240, seed=0, shift=(0, 0), gain=1.):
    """Green calcium image; act = activity 0..1 per neuron."""
    C, R = cells(); Y, X = np.mgrid[0:px, 0:px] / px; r = np.random.default_rng(99); bg = gaussian_filter(r.normal(0, 1, (px, px)), 7); bg = (bg - bg.min()) / np.ptp(bg); fib = gaussian_filter(r.normal(0, 1, (px, px)), (1.2, 16)); fib = np.clip(fib / fib.std(), 0, 3) / 3
    g = .10 + .10 * bg + .07 * fib
    for (cx, cy), rr, a in zip(C + np.array(shift), R, act):
        d = np.hypot(X - cx, Y - cy) / rr; ring = np.exp(-((d - .72) / .30) ** 4) * .85 + .28 * (d < .7); g = np.maximum(g, ring * (.26 + .85 * a)); g = g + .10 * a * np.exp(-(d / 2.1) ** 2)
    g = g * (1 + .16 * np.random.default_rng(seed).normal(0, 1, (px, px))) + .02 * np.random.default_rng(seed + 1).normal(0, 1, (px, px)); g = gaussian_filter(np.clip(g * gain, 0, 1.2), .55)
    return np.clip(np.stack([g ** 2.2 * .55, g ** .95, g ** 2.0 * .45], -1), 0, 1)
