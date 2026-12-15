#!/usr/bin/env python3
"""Two-ink halftone of the studio portrait (public/work-media/images/v00.webp) for the About sheet.

The supplied poster (Sheet A-02) is only 1182 px wide with poster lettering printed over the hair,
so a clean cut-out of its dots would have to invent pixels. This script prints a fresh halftone from
the clean studio photograph of the same person, same right-facing profile: the backdrop is removed
by a flood fill from the frame edges, then every screen cell gets an orange midtone dot and an ink
dot sized by the cell's tone. Nothing is mirrored, nothing is generated.

Writes public/images/about/amin-halftone-{light,dark}.webp (transparent).
Usage: python3 scripts/portrait-halftone.py
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = 'public/work-media/images/v00.webp'
OUT = 'public/images/about/amin-halftone-{}.webp'
CROP = (300, 150, 1000, 880)    # head and shoulders; the shoulders run off the bottom edge
SCALE = 2                         # output pixels per source pixel
CELL = 13                         # screen pitch in output pixels
SS = 3                            # supersampling for smooth dots
ANGLE = np.deg2rad(45)

src = Image.open(SRC).convert('RGB')
rgb = np.asarray(src).astype(np.float32) / 255
mx, mn = rgb.max(2), rgb.min(2)
light = (mx + mn) / 2
sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
# Backdrop candidates: light, nearly grey. The flood fill keeps only what touches the frame edge.
cand = ((sat < 0.16) & (light > 0.55)).astype(np.uint8) * 255
cimg = Image.fromarray(cand).filter(ImageFilter.MedianFilter(5))
h, w = cand.shape
for seed in [(0, 0), (w - 1, 0), (0, h // 2), (w - 1, h // 2), (w // 2, 0)]:
    if cimg.getpixel(seed) == 255:
        ImageDraw.floodfill(cimg, seed, 128)
bg = np.asarray(cimg) == 128
mask = Image.fromarray(((~bg) * 255).astype(np.uint8))
mask = mask.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.2))

src_c = src.crop(CROP)
mask_c = mask.crop(CROP)
W, H = src_c.size[0] * SCALE, src_c.size[1] * SCALE
tone = np.asarray(src_c.convert('L').resize((W, H), Image.BICUBIC)).astype(np.float32) / 255
alpha = np.asarray(mask_c.resize((W, H), Image.BILINEAR)).astype(np.float32) / 255
# Gentle tone curve: open the shadows a little so the beard and hair keep their texture.
tone = np.clip((tone - 0.06) / 0.86, 0, 1) ** 0.85


def render(paper_ink, orange, ink_from_dark):
    big = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    c, s = np.cos(ANGLE), np.sin(ANGLE)
    diag = int(np.hypot(W, H) / CELL) + 2
    for i in range(-diag, diag):
        for j in range(-diag, diag):
            x = (i * c - j * s) * CELL + W / 2
            y = (i * s + j * c) * CELL + H / 2
            if not (0 <= x < W and 0 <= y < H):
                continue
            xi, yi = int(x), int(y)
            a = alpha[yi, xi]
            if a < 0.35:
                continue
            y0, y1, x0, x1 = max(0, yi - CELL // 2), yi + CELL // 2, max(0, xi - CELL // 2), xi + CELL // 2
            t = float(tone[y0:y1, x0:x1].mean())
            dark = 1 - t
            # orange carries the midtones; the ink dot carries the shadows (or the lights, on dark)
            if ink_from_dark:
                ro = CELL * 0.5 * min(1.0, (dark * 1.25) ** 0.6) if dark > 0.04 else 0
            else:  # on graphite the orange is a midtone only; shadows stay the page colour
                ro = CELL * 0.48 * (4 * t * (1 - t)) ** 0.9 if 0.08 < t < 0.97 else 0
            ink_t = (dark - 0.42) / 0.58 if ink_from_dark else (t - 0.38) / 0.62
            rk = CELL * 0.46 * max(0.0, ink_t) ** 0.55 if ink_t > 0 else 0
            for r, col, off in ((ro, orange, 0.0), (rk, paper_ink, 0.18)):
                if r <= 0.4:
                    continue
                cx, cy = (x + off * CELL) * SS, (y + off * CELL) * SS
                R = r * SS
                d.ellipse((cx - R, cy - R, cx + R, cy + R), fill=col)
    return big.resize((W, H), Image.LANCZOS)


render((28, 26, 22, 255), (236, 92, 30, 255), True).save(OUT.format('light'), 'WEBP', quality=82, method=6)
render((246, 239, 226, 255), (255, 116, 56, 255), False).save(OUT.format('dark'), 'WEBP', quality=82, method=6)
print('wrote', OUT.format('light'), OUT.format('dark'), (W, H))
