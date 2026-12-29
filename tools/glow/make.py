#!/usr/bin/env python3
"""Bakes the page background (colour plus the two soft glows) into dithered PNGs for Android.

Low-alpha SVG gradients band into visible rings on phone screens. These images draw the same gradients
as Ground's SVG (same centres, radii and stops) with a little noise mixed in, which hides the bands.
Run: python3 tools/glow/make.py   (needs numpy and Pillow; output goes to assets/images/ground-*.png)
"""
import numpy as np
from PIL import Image

W, H = 540, 1170
THEMES = {
    'dark': {'bg': (0x15, 0x17, 0x1D), 'g1': ((211, 66, 10), 0.20), 'g2': ((80, 110, 170), 0.20)},
    'light': {'bg': (0xF4, 0xF1, 0xEC), 'g1': ((211, 66, 10), 0.12), 'g2': ((110, 140, 200), 0.16)},
}


def layer(cx, cy, rx, ry):
    """Alpha of an SVG radial gradient with stops 0 -> full and 0.7 -> none, sizes as fractions of the box."""
    y, x = np.mgrid[0:H, 0:W]
    d = np.sqrt(((x + 0.5) / W - cx) ** 2 / rx**2 + ((y + 0.5) / H - cy) ** 2 / ry**2)
    return np.clip(1 - d / 0.7, 0, 1)


rng = np.random.default_rng(7)
for name, th in THEMES.items():
    img = np.ones((H, W, 3)) * np.array(th['bg'], float)
    for (col, a), geo in ((th['g1'], (0.5, 0.22, 0.88, 0.36)), (th['g2'], (1.0, 0.82, 0.82, 0.33))):
        al = layer(*geo)[..., None] * a
        img = img * (1 - al) + np.array(col, float) * al
    img += rng.uniform(-0.75, 0.75, img.shape)  # dither: breaks the 8-bit steps into noise
    Image.fromarray(np.clip(np.round(img), 0, 255).astype(np.uint8), 'RGB').save(f'assets/images/ground-{name}.png', optimize=True)
    print(name, 'done')
