"""把中层背景裁成无缝横向条带（镜像拼接），供视差平铺使用。"""
from PIL import Image
import glob, os

for f in sorted(glob.glob('public/assets/bg/*-mid.webp')):
    im = Image.open(f).convert('RGBA')
    bbox = im.getchannel('A').getbbox()
    if not bbox:
        continue
    band = im.crop((0, bbox[1], im.width, bbox[3]))
    # 去掉左右透明边缘，保证拼接连续
    alpha = band.getchannel('A')
    cols = [x for x in range(band.width) if alpha.crop((x, 0, x + 1, band.height)).getextrema()[1] > 8]
    if cols:
        band = band.crop((max(0, cols[0] - 2), 0, min(band.width, cols[-1] + 3), band.height))
    w, h = band.size
    strip = Image.new('RGBA', (w * 2, h), (0, 0, 0, 0))
    strip.paste(band, (0, 0))
    strip.paste(band.transpose(Image.FLIP_LEFT_RIGHT), (w, 0))
    out = f.replace('-mid.webp', '-mid-band.webp')
    strip.save(out, 'WEBP', quality=86, method=6)
    print(out, strip.size, round(os.path.getsize(out) / 1024), 'KB')
