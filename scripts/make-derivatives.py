#!/usr/bin/env python3
"""Responsive derivatives. Pillow only; sources stay unchanged.

  python3 scripts/make-derivatives.py work-media
      -> public/work-media/sized/<name>-{480,960}.webp for every image wider than 960 px,
         plus src/site/derivatives.json (src -> available widths) used for srcset.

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


def work_media() -> None:
    """480/960 px copies of every work image wider than 960 px, for srcset; writes src/site/derivatives.json."""
    import json
    folder = ROOT / 'public/work-media/images'
    sized = ROOT / 'public/work-media/sized'  # kept apart: check-work-media counts the files in images/
    sized.mkdir(parents=True, exist_ok=True)
    manifest: dict[str, list[int]] = {}
    for f in sorted(folder.glob('*.webp')):
        im = Image.open(f)
        if im.width <= 960:
            continue
        im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB')
        widths = []
        for w in (480, 960):
            out = sized / f'{f.stem}-{w}.webp'
            if not out.exists():
                im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(out, quality=80, method=6)
            widths.append(w)
        manifest[f'/work-media/images/{f.name}'] = widths + [im.width]
    (ROOT / 'src/site/derivatives.json').write_text(json.dumps(manifest, indent=1) + '\n')
    print(f'{len(manifest)} images have 480/960 px derivatives')


if __name__ == '__main__':
    if sys.argv[1:2] == ['work-media']:
        work_media()
    elif sys.argv[1:2] == ['data-hall'] and len(sys.argv) == 3:
        data_hall(Path(sys.argv[2]))
    else:
        sys.exit(__doc__)
