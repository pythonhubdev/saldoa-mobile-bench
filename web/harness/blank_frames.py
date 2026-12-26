"""Count blank-row frames in a screencast folder: frames where the list's magenta (#FF00FF) background shows.
Same idea as saldoa-mobile-bench's sentinel count: the list area is painted #FF00FF behind the rows, so any magenta
on screen is list area with no row drawn. A pixel counts when R>200, G<90, B>200 (JPEG tolerance).
A frame is blank when magenta covers more than 1% of the screen (3,348 px at 393x852: a full-width band 8.5 px tall,
about an eighth of a row), so 1-2 px seams between rows are not counted.
Usage: blank_frames.py <dir>  -> JSON per scroll kind: frames, blank_frames, max_blank_pct"""
import json, os, sys
import numpy as np
from PIL import Image
d = sys.argv[1]; out = {}
for f in sorted(os.listdir(d)):
    if not f.endswith('.jpg'): continue
    kind = f.split('__')[0]
    a = np.asarray(Image.open(os.path.join(d, f)).convert('RGB')).astype(np.int16)
    m = (a[..., 0] > 200) & (a[..., 1] < 90) & (a[..., 2] > 200)
    p = 100 * m.mean()
    o = out.setdefault(kind, {'frames': 0, 'blank_frames': 0, 'max_blank_pct': 0.0})
    o['frames'] += 1; o["blank_frames"] += p > 1.0; o['max_blank_pct'] = round(max(o['max_blank_pct'], p), 2)
print(json.dumps({k: {**v, 'blank_frames': int(v['blank_frames'])} for k, v in out.items()}))
