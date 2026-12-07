"""Turn the raw 3x captures into compact WebP plates and state crops for the showreel.

Every crop keeps its position on the real page (css px) so layers line up pixel-exactly.
Run: python3 scripts/prep_assets.py
"""
import json, os
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..', 'assets')
OUT = os.path.join(ROOT, 'web')
S = 3  # capture device pixel ratio
os.makedirs(OUT, exist_ok=True)

# name: (source png, page x, page y, w, h, source offset in page px)  -- None = full page
JOBS = {
    'A_bp':    ('accueil-bp.png', None),
    'A_cards': ('accueil.png', (0, 205, 720, 345)),
    'D_def':   ('dossier.png', None),
    'D_hover': ('strip-hover-0.png', (14, 381.03, 181, 239.75), (14, 381.03)),
    'D_sel':   ('dossier-sel.png', (0, 381, 720, 790)),
    'C_full':  ('contrat.png', None),
    'M_bp':    ('messagerie-bp.png', None),
    'M_bub':   ('messagerie.png', (30, 292, 660, 250)),
    'M_focus': ('messagerie-focus.png', (30, 752, 660, 66)),
}

manifest = {}
for name, job in JOBS.items():
    src, box = job[0], job[1]
    origin = job[2] if len(job) > 2 else (0, 0)
    im = Image.open(os.path.join(ROOT, src)).convert('RGB')
    if box is None:
        x, y, w, h = 0, 0, im.width / S, im.height / S
        crop = im
    else:
        x, y, w, h = box
        l, t = round((x - origin[0]) * S), round((y - origin[1]) * S)
        crop = im.crop((l, t, l + round(w * S), t + round(h * S)))
    path = os.path.join(OUT, name + '.webp')
    crop.save(path, 'WEBP', quality=93, method=6)
    manifest[name] = {'file': name + '.webp', 'x': x, 'y': y, 'w': crop.width / S, 'h': crop.height / S}
    print(f'{name:8s} {crop.width}x{crop.height}  page box ({x},{y},{crop.width/S:.2f},{crop.height/S:.2f})  {os.path.getsize(path)//1024} KB')

json.dump(manifest, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1)
