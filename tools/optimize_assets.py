"""把 public/assets 下的素材转成 WebP 并压缩，用于线上加载提速。

规则：
- *.png            -> *.webp (q=92, 保留 alpha)，删除原 png
- bg/*-mid-band    -> 宽度限制 2048, q=85
- bg/*-far|mid     -> q=82
- ui/*.webp        -> 宽度限制 1920, q=85
不做任何缩放/裁剪的角色素材，避免脚底对齐与命中盒错位。
"""
from PIL import Image
import os, sys, glob

ROOT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets')
before = after = 0


def save(im, out, q):
    im.save(out, 'WEBP', quality=q, method=6)


for path in sorted(glob.glob(os.path.join(ROOT, '**', '*'), recursive=True)):
    if not os.path.isfile(path):
        continue
    rel = os.path.relpath(path, ROOT).replace('\\', '/')
    size = os.path.getsize(path)
    before += size
    ext = os.path.splitext(path)[1].lower()
    top = rel.split('/')[0]

    if ext == '.png':
        im = Image.open(path)
        has_a = im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info)
        im = im.convert('RGBA' if has_a else 'RGB')
        out = path[:-4] + '.webp'
        save(im, out, 92)
        os.remove(path)
        after += os.path.getsize(out)
        print(f'{rel:42s} {size//1024:5d}KB -> {os.path.getsize(out)//1024:4d}KB')
        continue

    if ext != '.webp':
        after += size
        continue

    im = Image.open(path)
    keep_a = im.mode in ('RGBA', 'LA')
    im = im.convert('RGBA' if keep_a else 'RGB')

    if rel.startswith('bg/') and rel.endswith('-mid-band.webp') and im.width > 2048:
        h = round(im.height * 2048 / im.width)
        im = im.resize((2048, h), Image.LANCZOS)
        q = 85
    elif rel.startswith('bg/'):
        q = 82
    elif rel.startswith('ui/'):
        q = 85
        if im.width > 1920:
            h = round(im.height * 1920 / im.width)
            im = im.resize((1920, h), Image.LANCZOS)
    else:
        q = 88

    tmp = path + '.tmp'
    save(im, tmp, q)
    new = os.path.getsize(tmp)
    if new < size:
        os.replace(tmp, path)
        print(f'{rel:42s} {size//1024:5d}KB -> {new//1024:4d}KB  (q={q}, {im.width}x{im.height})')
        after += new
    else:
        os.remove(tmp)
        print(f'{rel:42s} {size//1024:5d}KB  (跳过，已足够小)')
        after += size

print(f'\n合计 {before/1024/1024:.2f} MB -> {after/1024/1024:.2f} MB')
