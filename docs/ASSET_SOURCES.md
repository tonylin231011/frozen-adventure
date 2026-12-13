# 素材来源记录

本项目所有视觉素材均为**为本项目专门生成并二次加工**的自有素材；音乐与音效由代码实时合成。
**没有使用任何电影截图、商业游戏素材、第三方音乐或网络下载的图片。**

生成方式：AI 绘图（文生图 / 图生图，统一风格参考）→ Python 抠图与归一化加工 → 落到 `public/assets/`。
原始图完整保留在 `assets-raw/`，可追溯每一张的来源与处理过程。

## 角色

| 文件 | 内容 | 参考/生成来源 | 加工 |
| --- | --- | --- | --- |
| `elsa/elsa-{idle,run,jump,fall,land,magic,hurt,victory}-*.png`（20 帧） | 艾莎全套动作 | 统一角色参考图 `https://aka.doubaocdn.com/s/xIzRddGgzR` | `process_elsa.py` + `rebalance_elsa.py`：洋红抠图 → 身高 285px 归一 → 256×336 底部对齐 |
| `anna/anna-idle-*` | 安娜 | `https://aka.doubaocdn.com/s/GmwCdutNn1`、挥手帧 `https://aka.doubaocdn.com/s/D8m14jpY6x` | 裁剪 + 高度归一 |
| `olaf/olaf-idle-*` | 雪宝 | `https://aka.doubaocdn.com/s/V2EX5BRaNL`、跳帧 `https://aka.doubaocdn.com/s/YJGINKx0DK` | 裁剪 + 高度归一 |

## 敌人与危害物

| 文件 | 内容 | 来源 |
| --- | --- | --- |
| `enemy/snowman-0/1` | 小雪人怪 | `https://aka.doubaocdn.com/s/z5ZsdjCp1V`、`https://aka.doubaocdn.com/s/YFUIfsC7Vy` |
| `enemy/snowman-frozen` | 冻结雪人 | 由雪人图程序化生成（去饱和 + 冰蓝混合 + 冰壳高光） |
| `enemy/icesprite-0/1` | 冰灵 | `https://aka.doubaocdn.com/s/VguDtbHlF1`、`https://aka.doubaocdn.com/s/UhgPQZstX7` |
| `enemy/icesprite-frozen` | 冻结冰灵 | 同上程序化生成 |
| `enemy/boss-cloud-*` | 风暴云怪 | `https://aka.doubaocdn.com/s/qXtgvbdUKY` |
| `enemy/snowball` | 滚雪球 | `https://aka.doubaocdn.com/s/0UPYcp2hir` |
| `enemy/icicle` | 落冰柱 | `https://aka.doubaocdn.com/s/i2GsuTdjKp` |
| `enemy/bunny` | 森林小兔 | `https://aka.doubaocdn.com/s/ppjrUVztQT` |

## 道具与 UI 图标

| 文件 | 内容 | 来源 |
| --- | --- | --- |
| `item/snowflake.png` | 雪花 | `https://aka.doubaocdn.com/s/OJuhHR31aV` |
| `item/crystal.png` | 魔法冰晶 | `https://aka.doubaocdn.com/s/UGfqkhSnrV` |
| `item/chest-closed.png` / `chest-open.png` | 宝箱开/关 | `https://aka.doubaocdn.com/s/u0oB2ggv8O`、`https://aka.doubaocdn.com/s/EOhh208TKw` |
| `item/heart.png` | 生命心 | `https://aka.doubaocdn.com/s/OBnV2igFom` |
| `item/magic-core.png` | 魔法核心 | `https://aka.doubaocdn.com/s/ujDDz92cBu` |
| `item/checkpoint-off/on.png` | 检查点水晶 | `https://aka.doubaocdn.com/s/g2iiF2V0Vv`、`https://aka.doubaocdn.com/s/uvmiFZwVnM` |
| `item/goal-gate.png` / `goal-gate-open.png` | 终点魔法门 | `https://aka.doubaocdn.com/s/wyhlEUQY4Z`、`https://aka.doubaocdn.com/s/9zuu5wCyYx` |
| `item/star.png` | 星星 | `https://aka.doubaocdn.com/s/Z6aiEhBgcL` |
| `ui/menu-bg.webp` | 主菜单主视觉 | `https://aka.doubaocdn.com/s/kwhQt1GYSB` |
| `ui/elsa-portrait.png` | 艾莎头像 | `https://aka.doubaocdn.com/s/O42MJ5aMms` |

## 地形与场景道具

| 文件 | 内容 | 来源 |
| --- | --- | --- |
| `tile/snow-band.png` | 雪地条带 | `https://aka.doubaocdn.com/s/GZAACpkwKH` |
| `tile/ice-band.png` | 冰面条带 | `https://aka.doubaocdn.com/s/AHGKXDVTJ7` |
| `tile/wood-band.png` | 木头条带 | `https://aka.doubaocdn.com/s/tpmUjUAdeR` |
| `tile/stone-band.png` | 石砖条带 | `https://aka.doubaocdn.com/s/MOCasjFQWY` |
| `tile/snow-lip.png` | 雪檐 | `https://aka.doubaocdn.com/s/KEirsudkxp` |
| `prop/pine-tree.png` | 松树 | `https://aka.doubaocdn.com/s/9eHQo4YVoD` |
| `prop/snow-rock.png` | 雪石 | `https://aka.doubaocdn.com/s/B1nfr1Vafd` |
| `prop/town-house.png` | 小镇木屋 | `https://aka.doubaocdn.com/s/deOceE1GVG` |
| `prop/ice-spire.png` | 冰晶柱 | `https://aka.doubaocdn.com/s/01QwnBWTA3` |
| `prop/ice-block.png` | 可破坏冰砖 | `https://aka.doubaocdn.com/s/9apCbvpxt6` |
| `prop/frozen-switch-off/on.png` | 冰冻机关 | `https://aka.doubaocdn.com/s/a4iBpGS7wa`、`https://aka.doubaocdn.com/s/vJJInmed6R` |
| `prop/wood-sign.png` | 木牌 | `https://aka.doubaocdn.com/s/8zS8NTGI99` |
| `prop/forest-lamp.png` | 森林灯 | `https://aka.doubaocdn.com/s/eYo7L9VX2x` |
| `prop/castle-window.png` | 城堡窗 | `https://aka.doubaocdn.com/s/7VDw6Opzoc` |

## 背景（每关远景 + 中景）

| 关卡 | 远景 | 中景 |
| --- | --- | --- |
| 1 阿伦黛尔冬日小镇 | `https://aka.doubaocdn.com/s/KAUBIU3VZx` | `https://aka.doubaocdn.com/s/uSnfshB4CD` |
| 2 北山冰雪之路 | `https://aka.doubaocdn.com/s/yvrsOP41ds` | `https://aka.doubaocdn.com/s/CbZpYVwU98` |
| 3 魔法森林 | `https://aka.doubaocdn.com/s/aGLuc3bVio` | `https://aka.doubaocdn.com/s/qudA8wN1yJ` |
| 4 艾莎的冰雪城堡 | `https://aka.doubaocdn.com/s/S3EfP3QnAU` | `https://aka.doubaocdn.com/s/Z61yDtTRUI` |
| 5 拯救冰雪王国 | `https://aka.doubaocdn.com/s/LPGGtLOToH` | `https://aka.doubaocdn.com/s/Uq3VDlldQg` |

中景另由 `tools/make_bg_bands.py` 裁成透明条带并做左右镜像拼接（`*-mid-band.webp`），保证横向视差平铺无缝。

## 音乐与音效

- 背景音乐：`src/systems/Music.js` 中手写的音符数据（每关一套调式/速度/动机/配器），由 WebAudio 振荡器实时合成，**不包含任何第三方音频文件**。
- 音效：`src/systems/Audio.js` 中的 `SfxEngine`，用振荡器与噪声实时合成 20 余种动作音效。
- 说明：曾尝试用 AI 生成配乐，但被版权相似度校验拦截，因此改为程序化原创音乐，规避任何版权风险。
