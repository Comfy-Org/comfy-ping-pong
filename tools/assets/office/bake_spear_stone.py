"""Bake the honed stone patterns visible inside and outside 201 Spear.

The interior repeat is 3 m. The outside repeat follows seven columns and three
courses of the existing entrance mesh. Inclusions are drawn at estimated scale.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[3] / 'src/world/textures'
rng = np.random.default_rng(20117)


def cloud(w, h, scale):
    noise = rng.normal(128, 37, (max(3, h // scale), max(3, w // scale)))
    small = Image.fromarray(noise.clip(0, 255).astype('uint8'))
    return (np.asarray(small.resize((w, h), Image.Resampling.BICUBIC)).astype(float) - 128) / 37


def stone(w, h, dark=False):
    y, x = np.mgrid[:h, :w]
    broad = cloud(w, h, 42)
    medium = cloud(w, h, 9)
    grit = rng.normal(0, 1, (h, w))
    if dark:
        base = np.array([66, 65, 64]) + rng.uniform(-3, 3)
        tone = broad * 1.9 + medium * 2.4 + grit * 6.5
    else:
        base = np.array([212, 203, 186]) + rng.uniform(-5, 5)
        drift = x * rng.uniform(-.17, .17) + broad * 5
        band = np.sin((y + drift) / rng.uniform(9, 20) + rng.uniform(0, 6.28))
        tone = broad * 4.4 + medium * 2.7 + grit * 2.8 + band * (1.5 + medium * .75)
    im = Image.fromarray((base + tone[..., None]).clip(0, 255).astype('uint8'))
    d = ImageDraw.Draw(im, 'RGBA')
    for _ in range(w * h // (29 if dark else 63)):
        u, v = rng.uniform([0, 0], [w, h])
        length = rng.uniform(.45, 2.8)
        color = (221, 216, 201, 46) if dark else (98, 86, 67, 34)
        d.ellipse((u, v, u + length, v + rng.uniform(.35, 1.1)), fill=color)
    if not dark:
        for _ in range(w * h // 1500):
            u, v = rng.uniform([0, 0], [w, h])
            radius = rng.uniform(1, 4)
            d.arc((u, v, u + 2 * radius, v + radius), 18, 145, fill=(109, 98, 81, 43))
            d.line((u, v + 1, u + radius, v), fill=(250, 241, 218, 78))
    return im


def lay(im, box, dark=False):
    left, top, right, bottom = box
    tile = stone(right - left, bottom - top, dark)
    d = ImageDraw.Draw(tile)
    d.line((0, 0, tile.width - 1, 0), fill='#a19a8c')
    d.line((0, 0, 0, tile.height - 1), fill='#a8a294')
    im.paste(tile, (left, top))


def save(im, name):
    im.save(OUT / (name + '.webp'), quality=86, method=6)


def lobby():
    side = 960
    field = Image.new('RGB', (side, side))
    for row in range(6):
        for col in range(4):
            lay(field, (240 * col, 160 * row, 240 * (col + 1), 160 * (row + 1)))
    save(field, 'hall-honed-stone')
    for col, row in [(0, 1), (1, 1), (2, 4), (3, 4)]:
        x, y = col * 240, row * 160
        lay(field, (x, y, x + 240, y + 80), dark=True)
    save(field, 'reception-inlaid-stone')


def entrance():
    width, height = 120, 208
    field = Image.new('RGB', (7 * width, 3 * height))
    for row in range(3):
        for col in range(7):
            lay(field, (col * width, row * height, (col + 1) * width, (row + 1) * height),
                dark=col == (2 if row < 2 else 5))
    save(field, 'spear-threshold-stone')


if __name__ == '__main__':
    lobby()
    entrance()
