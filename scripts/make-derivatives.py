#!/usr/bin/env python3
"""Responsive derivatives for the data hall views. Pillow only; sources stay unchanged.

  python3 scripts/make-derivatives.py data-hall <folder with dc-01.jpg .. dc-04.jpg>
      -> public/images/data-hall/{entrance,aisle,overview,overhead}-{480,960,1440,1920,2336}.webp + -960.jpg
         (04 entrance, 03 aisle, 01 overview, 02 overhead: AI-generated concept views supplied by the owner)
"""
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent


def data_hall(src: Path) -> None:
    out = ROOT / 'public/images/data-hall'
    out.mkdir(parents=True, exist_ok=True)
    for num, name in (('04', 'entrance'), ('03', 'aisle'), ('01', 'overview'), ('02', 'overhead')):
        im = Image.open(src / f'dc-{num}.jpg').convert('RGB')
        for w in (480, 960, 1440, 1920, im.width):
            r = im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            r.save(out / f'{name}-{w}.webp', quality=82, method=6)
        im.resize((960, round(im.height * 960 / im.width)), Image.LANCZOS).save(out / f'{name}-960.jpg', quality=82, optimize=True, progressive=True)


if __name__ == '__main__':
    if sys.argv[1:2] == ['data-hall'] and len(sys.argv) == 3:
        data_hall(Path(sys.argv[2]))
    else:
        sys.exit(__doc__)
