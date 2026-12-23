"""Generate the CashFlow PWA icons using only the Python standard library."""
import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "public"
SEGMENTS = [(12,32,12,22),(21,32,21,16),(30,32,30,20),
            (37,12,29,17),(29,17,21,13),(21,13,12,19)]

def distance(x, y, segment):
    ax, ay, bx, by = segment
    dx, dy = bx-ax, by-ay
    t = max(0, min(1, ((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)))
    return math.hypot(x-ax-t*dx, y-ay-t*dy)

def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind+data) & 0xffffffff)

def generate(size, filename):
    pixels = bytearray()
    for y in range(size):
        pixels.append(0)
        for x in range(size):
            coverage = 0
            for sy in (.25,.75):
                for sx in (.25,.75):
                    # Center the mark inside the maskable icon's safe area.
                    px = (((x+sx)/size)*512-76)/7.5
                    py = (((y+sy)/size)*512-76)/7.5
                    if 9 <= px <= 40 and 9 <= py <= 35:
                        coverage += min(distance(px,py,s) for s in SEGMENTS) <= 1.75
            pixels.extend(round(base+(255-base)*coverage/4) for base in (101,84,217))
    header = struct.pack(">IIBBBBB",size,size,8,2,0,0,0)
    (ROOT / filename).write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR",header) +
                                 chunk(b"IDAT",zlib.compress(pixels,9)) + chunk(b"IEND",b""))

for size, name in [(192,"icon-192.png"),(512,"icon-512.png"),(180,"apple-touch-icon.png")]:
    generate(size,name)
