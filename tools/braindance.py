"""Makes avatar/page/assets/braindance.webp: a wide view of the surface of the moon with the earth above it, for the band of light around her eyes.

The earth is a photograph by NASA's EPIC camera (2018-09-12 22:03 UTC, over the Pacific), graded to gold and black with a blue
edge; the ground is a landscape computed here. Quick test, with
https://epic.gsfc.nasa.gov/archive/natural/2018/09/12/png/epic_1b_20180912220346.png in this folder:
    uv run --with numpy --with pillow python braindance.py epic_1b_20180912220346.png braindance.webp 900
"""
import sys, numpy as np
from PIL import Image, ImageFilter
src, out, W = sys.argv[1], sys.argv[2], int(sys.argv[3]); H = round(W / 4.8); rng = np.random.default_rng(4)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
mix = lambda a, b, t: np.asarray(a, float) * (1 - t[..., None]) + np.asarray(b, float) * t[..., None]
S = 2; w, h = W * S, H * S; X, Y = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h)
CENTRE, RADIUS, HORIZON = (.205, .47), .44, .72  # of the earth, in heights of the picture; where the ground begins

# ---- the earth
photo = np.asarray(Image.open(src).convert("RGB").filter(ImageFilter.MedianFilter(3))).astype(float) / 255; lum = photo @ [.3, .5, .2]
rows, cols = np.where(lum > .06); cy, cx, r0 = (rows.min() + rows.max()) / 2, (cols.min() + cols.max()) / 2, (rows.max() - rows.min() + cols.max() - cols.min()) / 4
ex, ey = (X - CENTRE[0]) * w / h / RADIUS, (Y - CENTRE[1]) / RADIUS; turn = np.deg2rad(-24); r = np.hypot(ex, ey)
sx, sy = cx + (ex * np.cos(turn) - ey * np.sin(turn)) * r0, cy + (ex * np.sin(turn) + ey * np.cos(turn)) * r0
i, j = np.clip(sx.astype(int), 0, lum.shape[1] - 2), np.clip(sy.astype(int), 0, lum.shape[0] - 2); f, g = np.clip(sx - i, 0, 1), np.clip(sy - j, 0, 1)
bright = (lum[j, i] * (1 - f) + lum[j, i + 1] * f) * (1 - g) + (lum[j + 1, i] * (1 - f) + lum[j + 1, i + 1] * f) * g
ring = np.clip((np.minimum(r, .999) * 60).astype(int), 0, 59); haze = np.array([np.percentile(bright[ring == k], 12) if (ring == k).any() else 0 for k in range(60)]); bright = bright - np.interp(np.minimum(r, 1) * 60, np.arange(60) + .5, haze)
cloud = np.clip(bright / .42, 0, 1)
bands = lambda x, n, soft=.32: (lambda k, t: (k + step(.5 - soft / 2, .5 + soft / 2, t)) / n)(np.floor(x * n), x * n - np.floor(x * n))
cloud = .45 * cloud + .55 * bands(cloud, 5)                                       # painted in a few tones
sun = np.hypot(ex - .06, (ey - .34) * 1.15); gold = np.exp(-(sun / 1.05) ** 2); depth = 1 - .25 * step(.1, -1, ey)
c = mix((.42, .31, .17), (1, .90, .66), np.clip(gold * 1.15, 0, 1)) * (cloud ** .85)[..., None]
sea = np.array([.020, .045, .085]) + np.array([.50, .33, .12]) * (np.exp(-(sun / .30) ** 2) * .5)[..., None] + np.array([1, .86, .55]) * (np.exp(-(sun / .085) ** 2) * .85)[..., None]
earth = (np.maximum(c, 0) + sea * (1 - cloud)[..., None]) * depth[..., None]
low = step(-1.3, .2, ey); edge = step(.93, 1, r) * low; earth = mix(earth, (.16, .42, .58), edge * .7) + np.array([.55, .92, 1]) * (step(.985, .999, r) * low * .55)[..., None]
inside = np.clip((1 - r) * RADIUS * h + .5, 0, 1); air = np.exp(-np.maximum(r - 1, 0) / .007) * low * (1 - inside) * .7 + np.exp(-np.maximum(r - 1, 0) / .05) * low * (1 - inside) * .13

# ---- the sky
sky = np.zeros((h, w, 3)) + [.004, .005, .010]
for _ in range(900):
    x, y, a = rng.integers(2, w - 2), rng.integers(2, int(h * HORIZON)), rng.random() ** 3; sky[y, x] += a * np.array([.9, .95, 1]); sky[y, x + 1] += a * .5; sky[y + 1, x] += a * .4
picture = sky * (1 - inside)[..., None] + earth * inside[..., None] + np.array([.22, .66, .92]) * air[..., None]

# ---- the ground: heights, seen from standing height, nearest first; the light comes low from behind
G = 1024; k = np.fft.fftfreq(G) * G; kx, kz = np.meshgrid(k, k); amount = np.hypot(kx, kz); amount[0, 0] = 1
wild = lambda power, seed: (lambda f: f / f.std())(np.real(np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).normal(size=(G, G))) * amount ** -power)))
ridge = 1 - np.abs(np.clip(wild(1.9, 2) / 2, -1, 1)); land = .085 * wild(2.5, 1) + .045 * ridge ** 4 + .0050 * wild(1.5, 3) + .0016 * wild(1.0, 5)
mx, mz = np.meshgrid(np.arange(G), np.arange(G))
for _ in range(300):
    x, z, s = rng.random() * G, rng.random() * G, 6 + 95 * rng.random() ** 4; d = np.hypot((mx - x + G / 2) % G - G / 2, (mz - z + G / 2) % G - G / 2) / s
    land += s * .0021 * (np.where(d < 1, d ** 2 - 1, 0) * .9 + .42 * np.exp(-((d - 1.02) / .22) ** 2))
SCALE = 9.0 / G; gz, gx = np.gradient(land, SCALE); n = np.stack([-gx, np.ones_like(gx), -gz], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); L = np.array([-.62, .40, .52]); L /= np.linalg.norm(L)
lit = np.clip(n @ L, 0, 1); far = np.linspace(0, 60, 60); shade = np.ones_like(land)
for t in range(1, 46):  # what stands in its way
    shade = np.minimum(shade, step(.03, -.01, np.roll(land, (-round(t * L[2] / .81), -round(t * L[0] / .81)), (0, 1)) - land - t * SCALE * L[1] / .81))
tone = np.clip(.10 + lit * 1.42 * (.14 + .86 * shade), 0, 1.25) * (.92 + .05 * wild(1.2, 7))
hills = wild(2.6, 11); EYE, FOCUS, top = .92, h * 1.15, np.full(w, h, int); ground = np.zeros((h, w)); seen = np.zeros((h, w), bool); mist = np.zeros((h, w)); z = 1.55; column = np.arange(w)
while z < 90:
    px = ((column - w / 2) / FOCUS * z / SCALE + 300) % G; pz = (z / SCALE) % G; a, b = px.astype(int), int(pz); fx, fz = px - a, pz - b; a2, b2 = (a + 1) % G, (b + 1) % G
    at = lambda m: (m[b, a] * (1 - fx) + m[b, a2] * fx) * (1 - fz) + (m[b2, a] * (1 - fx) + m[b2, a2] * fx) * fz
    # Far away only wide, low hills are left of it, or it would stand up in needles.
    flat = 1 / (1 + (z / 4.2) ** 2); hx = ((column - w / 2) / FOCUS * z * 5 + 200) % G; hill = hills[int(z * 9) % G, hx.astype(int)]
    y = np.clip(HORIZON * h + (EYE - at(land) * flat - hill * .010 * z * (1 - flat)) * FOCUS / z, 0, h).astype(int); t = at(tone) * (.35 + .65 * flat) + (.50 + .13 * hill) * .65 * (1 - flat)
    for q in np.where(y < top)[0]:
        ground[y[q]:top[q], q] = t[q]; seen[y[q]:top[q], q] = True; mist[y[q]:top[q], q] = z; top[q] = y[q]
    z *= 1.0022 if z < 12 else 1.006
ground = np.asarray(Image.fromarray(np.clip(ground * 200, 0, 255).astype("uint8")).filter(ImageFilter.MedianFilter(5))) / 200.
ground = .4 * ground + .6 * bands(np.clip(ground, 0, .999), 6, .4); distance = step(3, 40, mist)
soil = mix((.020, .022, .034), (.86, .85, .84), np.clip(ground, 0, 1) ** 1.12) * (1 - .5 * distance)[..., None] * np.array([1, .985, .965])
picture = np.where(seen[..., None], soil, picture)

im = (np.clip(picture, 0, 1) ** (1 / 1.12)).reshape(H, S, W, S, 3).mean((1, 3))
Image.fromarray((im * 255 + .5).astype("uint8")).save(out, quality=86, method=6); print(out, W, H)
