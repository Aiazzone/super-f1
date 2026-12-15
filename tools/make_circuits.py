"""Builds src/circuits.js: the centre lines of the real circuits, ready for the game.

Source: the GeoJSON circuits of https://github.com/bacinger/f1-circuits
(MIT licence, (c) Tomislav Bacinger). Each centre line is:
  1. projected from longitude/latitude to metres;
  2. scaled to game pixels (about 2.2 px per metre, more where two parts of the circuit run so
     close that the wide game track would overlap);
  3. smoothed where a corner is tighter than the game cars can take (the game track is wider
     than a real one, so hairpins are opened a little);
  4. written as a list of points every 12 px, starting at the start/finish line.
    python tools/make_circuits.py            (downloads the GeoJSON files)
    python tools/make_circuits.py <folder>   (reads <id>.geojson files from a folder)
Uses only the Python standard library.
"""
import json
import math
import pathlib
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = 'https://raw.githubusercontent.com/bacinger/f1-circuits/master/circuits/{}.geojson'
# game id, source id, track width in px (street circuits are narrower)
CIRCUITS = [
    ('mel', 'au-1953', 82), ('sha', 'cn-2004', 88), ('suz', 'jp-1962', 84), ('jed', 'sa-2021', 76),
    ('mia', 'us-2022', 80), ('mtl', 'ca-1978', 80), ('bcn', 'es-1991', 88), ('rbr', 'at-1969', 88),
    ('sil', 'gb-1948', 88), ('spa', 'be-1925', 86), ('hun', 'hu-1986', 84), ('zan', 'nl-1948', 80),
    ('mad', 'es-2026', 80), ('bak', 'az-2016', 72), ('cota', 'us-2012', 88), ('mex', 'mx-1962', 86),
    ('int', 'br-1940', 84), ('lvs', 'us-2023', 80), ('qat', 'qa-2004', 88), ('yas', 'ae-2009', 86),
    # the four circuits of the first version keep their ids (records, saved championships)
    ('valle', 'it-1922', 88), ('riva', 'mc-1929', 70), ('dune', 'bh-2002', 90), ('neon', 'sg-2008', 76),
]
PX_PER_M = 2.2
STEP = 12


def load(src, folder):
    if folder:
        data = json.loads((pathlib.Path(folder) / (src + '.geojson')).read_text(encoding='utf-8'))
    else:
        with urllib.request.urlopen(URL.format(src)) as r:
            data = json.loads(r.read().decode('utf-8'))
    g = data['features'][0]['geometry']
    c = g['coordinates'][0] if g['type'] == 'MultiLineString' else g['coordinates']
    lat0 = sum(p[1] for p in c) / len(c)
    kx, ky = 111320 * math.cos(math.radians(lat0)), 110540
    pts = [((p[0] - c[0][0]) * kx, -(p[1] - c[0][1]) * ky) for p in c]   # metres, y down like the screen
    if math.dist(pts[0], pts[-1]) < 1:
        pts = pts[:-1]
    return pts


def resample(pts, step):
    n = len(pts); seg = [math.dist(pts[i], pts[(i + 1) % n]) for i in range(n)]; tot = sum(seg)
    m = max(8, round(tot / step)); out = []; i = 0; acc = 0
    for k in range(m):
        t = k * tot / m
        while acc + seg[i] < t:
            acc += seg[i]; i += 1
        f = (t - acc) / seg[i] if seg[i] else 0
        a, b = pts[i], pts[(i + 1) % n]
        out.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
    return out


def radius(p, i, k):
    n = len(p); a, b, c = p[(i - k) % n], p[i], p[(i + k) % n]
    A, B, C = math.dist(b, c), math.dist(a, c), math.dist(a, b)
    cr = abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))
    return 1e9 if cr < 1e-6 else A * B * C / (2 * cr)


def smooth(p, passes, w=.5, only=None):
    n = len(p)
    for _ in range(passes):
        q = list(p)
        for i in range(n):
            if only is not None and not only[i]:
                continue
            a, b = p[(i - 1) % n], p[(i + 1) % n]
            q[i] = (p[i][0] + ((a[0] + b[0]) / 2 - p[i][0]) * w, p[i][1] + ((a[1] + b[1]) / 2 - p[i][1]) * w)
        p = q
    return p


def close_pairs(p, target):
    """Pairs of points of two different parts of the circuit nearer than target
    (crossings, like Suzuka's bridge, do not count). Also returns the smallest distance."""
    n = len(p); best = 1e9; cell = {}; pairs = []; cs = max(60, int(target))
    for i, (x, y) in enumerate(p):
        cell.setdefault((int(x // cs), int(y // cs)), []).append(i)
    for i, (x, y) in enumerate(p):
        cx, cy = int(x // cs), int(y // cs)
        ti = math.atan2(p[(i + 1) % n][1] - p[i - 1][1], p[(i + 1) % n][0] - p[i - 1][0])
        for gx in (cx - 1, cx, cx + 1):
            for gy in (cy - 1, cy, cy + 1):
                for j in cell.get((gx, gy), []):
                    if j <= i:
                        continue
                    di = abs(i - j); di = min(di, n - di); d = math.dist(p[i], p[j])
                    if di * STEP < d * 1.3 + 28:
                        continue
                    tj = math.atan2(p[(j + 1) % n][1] - p[j - 1][1], p[(j + 1) % n][0] - p[j - 1][0])
                    if abs(math.sin(ti - tj)) > .5:
                        continue
                    best = min(best, d)
                    if d < target:
                        pairs.append((i, j, d))
    return pairs, best


def build(src, tw, folder):
    m = load(src, folder)
    m = smooth(resample(m, 4), 6)                      # GPS jitter
    rmin = tw / 2 + 26
    scale = PX_PER_M
    p = resample([(x * scale, y * scale) for x, y in m], STEP)
    target = tw + 30
    for it in range(400):
        moved = False
        # open the corners that are too tight
        tight = [radius(p, i, 3) < rmin * 1.15 for i in range(len(p))]
        if any(tight):
            grow = list(tight)
            for i in range(len(p)):
                if tight[i]:
                    for j in range(-3, 4):
                        grow[(i + j) % len(p)] = True
            p = smooth(p, 1, .5, grow); moved = True
        # push apart two parts of the circuit that run too close (the game track is wide)
        pairs, g = close_pairs(p, target)
        if pairs:
            # each point moves by the average of its pushes, at most 2 px a round: stable
            n = len(p); acc = [[0.0, 0.0, 0] for _ in range(n)]
            for i, j, d in pairs:
                dx, dy = (p[j][0] - p[i][0]) / max(d, 1e-3), (p[j][1] - p[i][1]) / max(d, 1e-3)
                for k in range(-4, 5):
                    w = 1 - abs(k) / 5; a, b = (i + k) % n, (j + k) % n
                    acc[a][0] -= dx * w; acc[a][1] -= dy * w; acc[a][2] += 1
                    acc[b][0] += dx * w; acc[b][1] += dy * w; acc[b][2] += 1
            q = []
            for v, (ax, ay, c) in zip(p, acc):
                if c:
                    ax /= c; ay /= c; L = math.hypot(ax, ay)
                    if L > 1e-6:
                        k = min(2.0, 2.0 * L) / L; ax *= k; ay *= k
                q.append((v[0] + ax, v[1] + ay))
            p = smooth(q, 1, .3); moved = True
        p = resample(p, STEP)
        if not moved:
            break
    pairs, g = close_pairs(p, target)
    # start at the original first point (the start/finish line of the data)
    s0 = min(range(len(p)), key=lambda i: math.dist(p[i], (m[0][0] * scale, m[0][1] * scale)))   # pushes move it a little
    p = p[s0:] + p[:s0]
    x0, y0 = p[0]
    flat = []
    for x, y in p:
        flat += [round(x - x0), round(y - y0)]
    L = len(p) * STEP
    return flat, scale, g, L


def main(folder=None):
    lines = ["'use strict';",
             '// GENERATED by tools/make_circuits.py from https://github.com/bacinger/f1-circuits',
             '// (MIT licence, (c) Tomislav Bacinger): centre lines in game pixels, one point every '
             + str(STEP) + ' px, from the start/finish line.',
             'const CIRCUIT_PTS = {']
    for gid, src, tw in CIRCUITS:
        flat, scale, gap, L = build(src, tw, folder)
        print(f'{gid:5} {src}  {scale:.2f} px/m  lap {L} px  gap {gap:.0f}  points {len(flat) // 2}')
        lines.append(f"  {gid}: [{','.join(map(str, flat))}],")
    lines.append('};')
    (ROOT / 'src' / 'circuits.js').write_text('\n'.join(lines) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
