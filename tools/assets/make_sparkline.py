"""Renders assets/sparkline@3x.png (SPEC2.md, Assets) from the same path the vector apps draw."""
from pathlib import Path
from PIL import Image, ImageDraw

XS = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 358]
YS = [40, 37, 38, 32, 33, 28, 30, 24, 25, 18, 16, 12, 8]
S, SS = 3, 4  # 3x, drawn 4x larger again and downsampled for antialiasing
W, H = 358 * S * SS, 48 * S * SS
gain = (0x2F, 0x8F, 0x3A)
pts = [(x * S * SS, y * S * SS) for x, y in zip(XS, YS)]
fill = Image.new("RGBA", (W, H), gain + (0,))
grad = Image.new("L", (1, H))
grad.putdata([int(255 * 0.16 * (1 - y / H)) for y in range(H)])
mask = Image.new("L", (W, H), 0)
ImageDraw.Draw(mask).polygon(pts + [(W, H), (0, H)], fill=255)
alpha = Image.composite(grad.resize((W, H)), Image.new("L", (W, H), 0), mask)
fill.putalpha(alpha)
ImageDraw.Draw(fill).line(pts, fill=gain + (255,), width=2 * S * SS, joint="curve")
out = Path(__file__).resolve().parents[2] / "assets/sparkline@3x.png"
fill.resize((358 * S, 48 * S), Image.LANCZOS).save(out, optimize=True)
print(out)
