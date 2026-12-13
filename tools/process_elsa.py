"""处理艾莎的 19 张动作原图 → 统一画布、统一比例的透明 PNG 帧。"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from imgtools import key_magenta, trim, resize_h, fit_into, preview, ensure_dir, load_rgb

RAW = 'assets-raw/elsa'
OUT = 'public/assets/elsa'
META = 'public/assets/meta/elsa.json'

GROUPS = {
    'idle': ['idle-0', 'idle-1', 'idle-2'],
    'run': ['run-0', 'run-1', 'run-2', 'run-3'],
    'jump': ['jump-0', 'jump-1'],
    'fall': ['fall-0', 'fall-1'],
    'land': ['land-0', 'land-1'],
    'magic': ['magic-0', 'magic-1', 'magic-2'],
    'hurt': ['hurt-0', 'hurt-1'],
    'victory': ['victory-0', 'victory-1'],
}

TARGET_IDLE_H = 300  # 归一化后「头顶到脚底」的高度（游戏内再缩放）
PAD = 10

ensure_dir(OUT)
ensure_dir(os.path.dirname(META))

keyed = {}
for group, names in GROUPS.items():
    for n in names:
        p = os.path.join(RAW, n + '.png')
        if not os.path.exists(p):
            print('缺少原图:', p)
            continue
        im = key_magenta(load_rgb(p))
        keyed[n] = trim(im, pad=2)
        print(f'{n}: {keyed[n].size}')

if 'idle-0' not in keyed:
    raise SystemExit('缺少 idle-0，无法归一化')

scale = TARGET_IDLE_H / keyed['idle-0'].height

scaled = {}
for n, im in keyed.items():
    scaled[n] = resize_h(im, max(1, int(round(im.height * scale))))

cw = max(im.width for im in scaled.values()) + PAD * 2
ch = max(im.height for im in scaled.values()) + PAD * 2
print('画布:', cw, 'x', ch, '缩放系数:', round(scale, 4))

frames_for_preview = []
for group, names in GROUPS.items():
    for i, n in enumerate(names):
        if n not in scaled:
            continue
        out = fit_into(scaled[n], cw, ch, pad=PAD)
        name = f'elsa-{group}-{i}.png'
        out.save(os.path.join(OUT, name), optimize=True)
        frames_for_preview.append(out)
        print('  写出', name, out.size)

preview(frames_for_preview, 'assets-raw/preview-elsa.png', cols=5, cell=260)

with open(META, 'w', encoding='utf-8') as f:
    json.dump({'canvasW': cw, 'canvasH': ch, 'charH': TARGET_IDLE_H, 'groups': GROUPS}, f, ensure_ascii=False, indent=2)

print('完成，共', len(frames_for_preview), '帧')
