"""素材后处理工具：抠色、去边、裁剪、归一化、无缝镜像平铺。

用法（在项目根目录）：
    python tools/process_elsa.py
"""
import os
from PIL import Image, ImageFilter
import numpy as np


def load_rgb(path):
    im = Image.open(path)
    return im.convert('RGBA')


def key_magenta(im, sat_min=0.18, hue_range=(265.0, 352.0)):
    """抠掉品红/洋红背景（含渐变、暗角）。

    思路：HSV 粗筛洋红 → 取与图像边框相连的连通域 → 只把这些区域设透明，
    这样角色内部的粉色（腮红）不会被误伤。
    背景像素 RGB 统一替换成冰蓝白，避免双线性采样把洋红边染回来。
    """
    from scipy import ndimage

    rgb = np.asarray(im.convert('RGB')).astype(np.float32) / 255.0
    mx = rgb.max(axis=2)
    mn = rgb.min(axis=2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0.0)

    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    # 洋红：红蓝高、绿低
    magenta_like = (sat > sat_min) & (r > g + 0.06) & (b > g + 0.04) & (r > 0.35) & (b > 0.3)

    labels, n = ndimage.label(magenta_like)
    border_labels = set()
    border_labels.update(np.unique(labels[0, :]))
    border_labels.update(np.unique(labels[-1, :]))
    border_labels.update(np.unique(labels[:, 0]))
    border_labels.update(np.unique(labels[:, -1]))
    border_labels.discard(0)

    bg = np.isin(labels, list(border_labels)) if border_labels else np.zeros_like(magenta_like)

    # 膨胀 1px，吃掉描边外的一圈洋红
    bg = ndimage.binary_dilation(bg, iterations=1)

    alpha = np.where(bg, 0.0, 1.0).astype(np.float32)
    alpha = ndimage.gaussian_filter(alpha, sigma=0.9)
    alpha = np.clip((alpha - 0.12) / 0.88, 0.0, 1.0)

    # 背景像素替换为冰蓝白，消除洋红边缘污染
    safe_rgb = np.where(bg[..., None], np.array([0.80, 0.90, 0.99], dtype=np.float32), rgb)

    out = np.concatenate([safe_rgb * 255.0, alpha[..., None] * 255.0], axis=-1)
    out = np.clip(out, 0, 255).astype(np.uint8)
    out[..., 3][out[..., 3] < 16] = 0
    return Image.fromarray(out, 'RGBA')


def trim(img, pad=4, alpha_thresh=12):
    a = np.asarray(img.getchannel('A'))
    ys, xs = np.where(a > alpha_thresh)
    if len(xs) == 0:
        return img
    x0, x1 = max(0, xs.min() - pad), min(img.width, xs.max() + 1 + pad)
    y0, y1 = max(0, ys.min() - pad), min(img.height, ys.max() + 1 + pad)
    return img.crop((x0, y0, x1, y1))


def resize_h(img, h):
    w = int(round(img.width * h / img.height))
    return img.resize((max(1, w), max(1, h)), Image.LANCZOS)


def fit_into(img, cw, ch, pad=0, anchor='bottom'):
    canvas = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
    x = (cw - img.width) // 2
    y = ch - pad - img.height if anchor == 'bottom' else (ch - img.height) // 2
    canvas.alpha_composite(img, (x, y))
    return canvas


def mirror_tile(img, target_w):
    """用镜像拼接造出左右完全无缝的横向平铺图。"""
    half = img.crop((0, 0, img.width // 2, img.height))
    mirrored = half.transpose(Image.FLIP_LEFT_RIGHT)
    tile = Image.new('RGBA', (half.width * 2, img.height))
    tile.alpha_composite(half, (0, 0))
    tile.alpha_composite(mirrored, (half.width, 0))
    if target_w and target_w != tile.width:
        reps = int(np.ceil(target_w / tile.width))
        wide = Image.new('RGBA', (tile.width * reps, img.height))
        for i in range(reps):
            wide.alpha_composite(tile, (i * tile.width, 0))
        tile = wide.crop((0, 0, target_w, img.height))
    return tile


def preview(frames, path, cols=6, cell=200, bg=(120, 175, 215)):
    rows = int(np.ceil(len(frames) / cols))
    sheet = Image.new('RGBA', (cols * cell, rows * cell), bg + (255,))
    for i, f in enumerate(frames):
        im = f.copy()
        im.thumbnail((cell - 8, cell - 8), Image.LANCZOS)
        cx = (i % cols) * cell + (cell - im.width) // 2
        cy = (i // cols) * cell + (cell - im.height) // 2
        sheet.alpha_composite(im, (cx, cy))
    sheet.convert('RGB').save(path)


def ensure_dir(p):
    os.makedirs(p, exist_ok=True)
