"""Generate the CashFlow logo and install icons with the standard library."""
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "public"
RIBBON = [(39,15),(25,15),(13,27),(13,39),(25,50),(39,50),(47,42),
          (28,42),(21,35),(21,30),(29,22),(39,22)]
ARROW = [(29,34),(40,23),(35,23),(35,17),(51,17),(51,33),
         (45,33),(45,27),(33,39)]

def points(polygon):
    return " ".join(f"{x},{y}" for x,y in polygon)

def inside(x,y,polygon):
    hit = False
    for (ax,ay),(bx,by) in zip(polygon,polygon[1:]+polygon[:1]):
        if (ay > y) != (by > y) and x < (bx-ax)*(y-ay)/(by-ay)+ax:
            hit = not hit
    return hit

def chunk(kind,data):
    return struct.pack(">I",len(data))+kind+data+struct.pack(">I",zlib.crc32(kind+data)&0xffffffff)

def generate(size,filename):
    pixels = bytearray()
    for y in range(size):
        pixels.append(0)
        for x in range(size):
            coverage = [0,0]
            for sy in (.25,.75):
                for sx in (.25,.75):
                    px,py = (x+sx)*64/size,(y+sy)*64/size
                    if inside(px,py,ARROW):
                        coverage[1] += 1
                    elif inside(px,py,RIBBON):
                        coverage[0] += 1
            t = (x+y+1)/(2*size)
            bg = [a+(b-a)*t for a,b in zip((81,64,197),(48,32,128))]
            pixels.extend(round(base*(1-sum(coverage)/4)+255*coverage[0]/4+mint*coverage[1]/4)
                          for base,mint in zip(bg,(117,240,206)))
    header = struct.pack(">IIBBBBB",size,size,8,2,0,0,0)
    (ROOT/filename).write_bytes(b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",header)+
                               chunk(b"IDAT",zlib.compress(pixels,9))+chunk(b"IEND",b""))

(ROOT/"mark.svg").write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs><linearGradient id="tile" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
    <stop stop-color="#5140c5"/><stop offset="1" stop-color="#302080"/>
  </linearGradient></defs>
  <rect width="64" height="64" rx="16" fill="url(#tile)"/>
  <polygon points="{points(RIBBON)}" fill="#ffffff"/>
  <polygon points="{points(ARROW)}" fill="#75f0ce"/>
</svg>
''')
for size,name in [(192,"icon-192.png"),(512,"icon-512.png"),(180,"apple-touch-icon.png")]:
    generate(size,name)
