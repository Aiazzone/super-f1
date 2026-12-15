"""Draws the app icons: chequered-flag background with "sF1" in red pixel letters, outlined in white.

    python tools/make_icons.py

Writes icons/icon-192.png, icon-512.png (rounded tile, transparent corners) and the
-maskable versions (square, letters kept inside the Android safe zone).
Drawn on a small pixel grid, then enlarged x4 without smoothing so it stays pixel art.
"""
import pathlib
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
WHITE, RED, DARK = (245, 245, 240, 255), (232, 32, 42, 255), (8, 9, 12, 255)
CHK_W, CHK_B = (240, 240, 236, 255), (17, 17, 20, 255)

FONT = {
    's': ['.....', '.....', '.####', '#....', '.###.', '....#', '####.'],
    'F': ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
    '1': ['..#..', '.##..', '###..', '..#..', '..#..', '..#..', '#####'],
}


def art(size, full_bg, u):
    """The drawing on a size x size grid: chequered flag everywhere, "sF1" in the middle."""
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    sq = size // 8
    for r in range(8):
        for c in range(8):
            d.rectangle([c * sq, r * sq, c * sq + sq - 1, r * sq + sq - 1], fill=CHK_W if (r + c) % 2 == 0 else CHK_B)
    if not full_bg:   # rounded tile: clear the corners
        m = Image.new('L', (size, size), 0)
        ImageDraw.Draw(m).rounded_rectangle([0, 0, size - 1, size - 1], radius=size // 6, fill=255)
        im.putalpha(m)
    # "sF1": red letters, white outline, thin dark edge so it reads on white squares too
    w = 17 * u
    x0, y0 = (size - w) // 2, (size - 7 * u) // 2
    cells = []
    x = x0
    for ch in 'sF1':
        for r, row in enumerate(FONT[ch]):
            for c, v in enumerate(row):
                if v == '#':
                    cells.append((x + c * u, y0 + r * u))
        x += 6 * u
    ol = max(2, u // 3)
    for grow, col in ((ol + 2, DARK), (ol, WHITE), (0, RED)):
        for px, py in cells:
            d.rectangle([px - grow, py - grow, px + u - 1 + grow, py + u - 1 + grow], fill=col)
    return im


def save(im, name, px):
    big = im.resize((im.width * 4, im.height * 4), Image.NEAREST)
    big.resize((px, px), Image.LANCZOS if px != big.width else Image.NEAREST).save(ROOT / 'icons' / name)


if __name__ == '__main__':
    tile = art(128, False, 7)
    mask = art(160, True, 6)         # smaller letters: they stay inside the Android safe zone
    for px in (192, 512):
        save(tile, f'icon-{px}.png', px)
        save(mask, f'icon-{px}-maskable.png', px)
    print('icone scritte in', ROOT / 'icons')
