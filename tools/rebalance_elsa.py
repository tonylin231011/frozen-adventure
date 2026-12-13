"""统一角色帧的视觉身高：按内容包围盒高度归一化到 285px，并限制缩放幅度。
解决个别帧被画得明显偏小 / 偏大导致的动画跳变。"""
from PIL import Image
import glob, os

TARGET_H = 285
CANVAS = (256, 336)
FEET_Y = 326

for f in sorted(glob.glob('public/assets/elsa/*.png')):
    im = Image.open(f).convert('RGBA')
    bbox = im.getchannel('A').getbbox()
    if not bbox:
        continue
    h = bbox[3] - bbox[1]
    ratio = TARGET_H / h
    ratio = max(0.78, min(1.34, ratio))
    if abs(ratio - 1.0) < 0.03:
        continue
    crop = im.crop(bbox)
    new_w = max(1, round(crop.width * ratio))
    new_h = max(1, round(crop.height * ratio))
    scaled = crop.resize((new_w, new_h), Image.LANCZOS)
    out = Image.new('RGBA', CANVAS, (0, 0, 0, 0))
    x = round((CANVAS[0] - new_w) / 2)
    y = FEET_Y - new_h
    out.paste(scaled, (x, y), scaled)
    out.save(f)
    print(os.path.basename(f), h, '->', new_h, round(ratio, 3))
