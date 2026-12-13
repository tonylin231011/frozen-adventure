"""把 assets-raw 原图加工成 public/assets 下的最终素材。

规则：
  char : 抠品红（若需要）→ 裁剪 → 归一高度
  band : 裁剪 → 缩放高度 → 镜像拼接成左右无缝的横向平铺贴图
  bg   : 缩放 → 镜像拼接（远景/中景）→ webp
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from imgtools import key_magenta, trim, resize_h, mirror_tile, ensure_dir
from PIL import Image, ImageEnhance
import numpy as np

RAW = 'assets-raw/all'
OUT = 'public/assets'

TABLE = [
    ('anna-ref', 'anna', 'anna-idle-0', 150, 'char'),
    ('anna-wave', 'anna', 'anna-wave-0', 150, 'char'),
    ('olaf-ref', 'olaf', 'olaf-idle-0', 112, 'char'),
    ('olaf-hop', 'olaf', 'olaf-hop-0', 112, 'char'),

    ('snowman-0', 'enemy', 'snowman-0', 108, 'char'),
    ('snowman-1', 'enemy', 'snowman-1', 108, 'char'),
    ('icesprite-0', 'enemy', 'icesprite-0', 88, 'char'),
    ('icesprite-1', 'enemy', 'icesprite-1', 88, 'char'),
    ('boss-cloud-0', 'enemy', 'boss-cloud-0', 420, 'char'),
    ('snowball', 'enemy', 'snowball-0', 128, 'char'),
    ('icicle', 'enemy', 'icicle', 190, 'char'),
    ('bunny', 'prop', 'bunny', 46, 'char'),

    ('snowflake', 'item', 'snowflake', 46, 'char'),
    ('crystal', 'item', 'crystal', 48, 'char'),
    ('chest-closed', 'item', 'chest-closed', 78, 'char'),
    ('chest-open', 'item', 'chest-open', 96, 'char'),
    ('heart', 'item', 'heart', 52, 'char'),
    ('magic-core', 'item', 'magic-core', 64, 'char'),
    ('checkpoint-off', 'item', 'checkpoint-off', 150, 'char'),
    ('checkpoint-on', 'item', 'checkpoint-on', 170, 'char'),
    ('goal-gate', 'item', 'goal-gate', 300, 'char'),
    ('goal-gate-open', 'item', 'goal-gate-open', 300, 'char'),
    ('star', 'item', 'star', 60, 'char'),

    ('snow-band', 'tile', 'snow-band', 160, 'band'),
    ('ice-band', 'tile', 'ice-band', 160, 'band'),
    ('wood-band', 'tile', 'wood-band', 160, 'band'),
    ('stone-band', 'tile', 'stone-band', 160, 'band'),
    ('snow-lip', 'tile', 'snow-lip', 42, 'band'),

    ('pine-tree', 'prop', 'pine-tree', 250, 'char'),
    ('snow-rock', 'prop', 'snow-rock', 96, 'char'),
    ('town-house', 'prop', 'town-house', 260, 'char'),
    ('ice-pillar', 'prop', 'ice-pillar', 240, 'char'),
    ('ice-block', 'prop', 'ice-block', 84, 'char'),
    ('frozen-switch-off', 'prop', 'frozen-switch-off', 74, 'char'),
    ('frozen-switch-on', 'prop', 'frozen-switch-on', 96, 'char'),
    ('wood-sign', 'prop', 'wood-sign', 150, 'char'),
    ('forest-lamp', 'prop', 'forest-lamp', 190, 'char'),
    ('castle-window', 'prop', 'castle-window', 240, 'char'),

    ('bg1-far', 'bg', 'level1-far', 864, 'bg'),
    ('bg1-mid', 'bg', 'level1-mid', 864, 'bgmid'),
    ('bg2-far', 'bg', 'level2-far', 864, 'bg'),
    ('bg2-mid', 'bg', 'level2-mid', 864, 'bgmid'),
    ('bg3-far', 'bg', 'level3-far', 864, 'bg'),
    ('bg3-mid', 'bg', 'level3-mid', 864, 'bgmid'),
    ('bg4-far', 'bg', 'level4-far', 864, 'bg'),
    ('bg4-mid', 'bg', 'level4-mid', 864, 'bgmid'),
    ('bg5-far', 'bg', 'level5-far', 864, 'bg'),
    ('bg5-mid', 'bg', 'level5-mid', 864, 'bgmid'),

    ('menu-bg', 'ui', 'menu-bg', 1152, 'ui'),
    ('elsa-portrait', 'ui', 'elsa-portrait', 220, 'char'),
]

NEEDS_KEY = {'anna-wave', 'olaf-hop', 'snowman-1', 'icesprite-1'}


def load(name):
    im = Image.open(os.path.join(RAW, name + '.png'))
    return im.convert('RGBA')


def frozen_variant(src, out_path):
    im = src.copy()
    arr = np.asarray(im).astype(np.float32)
    rgb = arr[..., :3]
    lum = (rgb * np.array([0.299, 0.587, 0.114])).sum(axis=2, keepdims=True)
    ice = np.array([150.0, 205.0, 255.0])
    blend = 0.55
    arr[..., :3] = lum * (1 - blend) + ice * blend + (rgb - lum) * 0.15
    arr[..., :3] = np.clip(arr[..., :3], 0, 255)
    im = Image.fromarray(arr.astype(np.uint8), 'RGBA')
    im = ImageEnhance.Brightness(im).enhance(1.06)
    im.save(out_path, optimize=True)


def main():
    for raw, sub, name, h, mode in TABLE:
        src_path = os.path.join(RAW, raw + '.png')
        if not os.path.exists(src_path):
            print('!! missing', raw)
            continue
        im = load(raw)
        if raw in NEEDS_KEY:
            im = key_magenta(im)
        im = trim(im, pad=2)

        ensure_dir(os.path.join(OUT, sub))
        out = os.path.join(OUT, sub, name)

        if mode in ('char', 'band'):
            im = resize_h(im, h)
            if mode == 'band':
                im = mirror_tile(im, None)
            im.save(out + '.png', optimize=True)

        elif mode == 'bg':
            im = im.convert('RGB')
            im = im.resize((1536, 864), Image.LANCZOS)
            im = mirror_tile(im.convert('RGBA'), None).convert('RGB')
            im.save(out + '.webp', quality=86, method=4)

        elif mode == 'bgmid':
            im = im.resize((1536, 864), Image.LANCZOS)
            im = mirror_tile(im, None)
            im.save(out + '.webp', quality=86, method=4)

        elif mode == 'ui':
            im = im.convert('RGB').resize((1920, 1080), Image.LANCZOS)
            im.save(out + '.webp', quality=88, method=4)

        print(sub + '/' + name + ' ok ' + str(im.size))

    for src_name, out_name in [('snowman-0', 'snowman-frozen'), ('icesprite-0', 'icesprite-frozen')]:
        p = os.path.join(OUT, 'enemy', src_name + '.png')
        if os.path.exists(p):
            frozen_variant(Image.open(p), os.path.join(OUT, 'enemy', out_name + '.png'))
            print('frozen ' + out_name)


if __name__ == '__main__':
    main()
