"""Generate the CashFlow rupee mark and install icons using the standard library."""
import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "public"
# A custom rupee glyph, drawn on the same 64-unit canvas in SVG and PNG.
START = (18, 14)
SEGMENTS = [
    ("L", 46, 14), ("L", 46, 19), ("L", 37, 19),
    ("C", 39, 21, 40, 23, 40, 24), ("L", 46, 24), ("L", 46, 29),
    ("L", 40, 29), ("C", 39, 35, 34, 39, 27, 40),
    ("L", 43, 51), ("L", 34, 51), ("L", 18, 40), ("L", 18, 35),
    ("L", 25, 35), ("C", 30, 35, 34, 33, 35, 29),
    ("L", 18, 29), ("L", 18, 24), ("L", 34, 24),
    ("C", 32, 20, 29, 19, 25, 19), ("L", 18, 19),
]

def glyph():
    polygon = [START]
    path = f"M{START[0]} {START[1]}"
    for segment in SEGMENTS:
        op, *v = segment
        path += op + " ".join(map(str, v))
        if op == "L":
            polygon.append(tuple(v))
        else:
            x0, y0 = polygon[-1]
            x1, y1, x2, y2, x3, y3 = v
            for step in range(1, 17):
                t = step / 16
                u = 1 - t
                polygon.append((u**3*x0+3*u*u*t*x1+3*u*t*t*x2+t**3*x3,
                                u**3*y0+3*u*u*t*y1+3*u*t*t*y2+t**3*y3))
    return polygon, path + "Z"

POLYGON, PATH = glyph()

def inside(x, y):
    hit = False
    for (ax, ay), (bx, by) in zip(POLYGON, POLYGON[1:] + POLYGON[:1]):
        if (ay > y) != (by > y) and x < (bx-ax)*(y-ay)/(by-ay)+ax:
            hit = not hit
    return hit

def tile_inside(x, y):
    dx = max(16-x, 0, x-48)
    dy = max(16-y, 0, y-48)
    return dx*dx + dy*dy <= 16*16

def chunk(kind, data):
    return struct.pack(">I", len(data))+kind+data+struct.pack(">I", zlib.crc32(kind+data)&0xffffffff)

def generate(size, filename, maskable=False):
    pixels = bytearray()
    for y in range(size):
        pixels.append(0)
        for x in range(size):
            rgba = [0, 0, 0, 0]
            for sy in (.25, .75):
                for sx in (.25, .75):
                    px, py = (x+sx)*64/size, (y+sy)*64/size
                    if not maskable and not tile_inside(px, py):
                        continue
                    t = (px+py)/128
                    color = (255,255,255) if 17 <= px <= 47 and 13 <= py <= 52 and inside(px,py) else (
                        117+(72-117)*t, 97+(51-97)*t, 223+(174-223)*t)
                    for i, c in enumerate(color):
                        rgba[i] += c
                    rgba[3] += 255
            alpha = rgba[3]
            pixels.extend([round(c*255/alpha) if alpha else 0 for c in rgba[:3]] + [round(alpha/4)])
    header = struct.pack(">IIBBBBB",size,size,8,6,0,0,0)
    (ROOT/filename).write_bytes(b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",header)+
                                chunk(b"IDAT",zlib.compress(pixels,9))+chunk(b"IEND",b""))

(ROOT/"mark.svg").write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs><linearGradient id="tile" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
    <stop stop-color="#7561df"/><stop offset="1" stop-color="#4833ae"/>
  </linearGradient></defs>
  <rect width="64" height="64" rx="16" fill="url(#tile)"/>
  <path d="{PATH}" fill="#fff"/>
</svg>
''')
for size, name in [(192,"icon-192.png"),(512,"icon-512.png"),(180,"apple-touch-icon.png")]:
    generate(size, name, maskable=name == "apple-touch-icon.png")
generate(512, "icon-maskable-512.png", maskable=True)
