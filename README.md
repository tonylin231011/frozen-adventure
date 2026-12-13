# 冰雪奇缘：魔法王国大冒险 (Frozen Adventure)

面向 5～6 岁儿童的高清 2D 卡通横版冒险游戏。Phaser 3 + Vite + JavaScript，浏览器运行，优先适配 Android 平板横屏，用于家庭私人娱乐。

> 当前版本：**第一关 MVP 已可完整游玩**（从主菜单进入 → 移动/跳跃/魔法/收集/受伤复活 → 终点过关 → 存档解锁）。第 2～5 关有完整关卡数据与独立场景美术，但部分新机制尚未实现，详见 `DEVELOPMENT_LOG.md` 的「当前状态」。

---

## 快速开始

```bash
npm install      # 安装依赖
npm run dev      # 启动开发服务器，默认 http://localhost:5180/
npm run build    # 生产构建，输出到 dist/
npm run preview  # 本地预览 dist 构建产物
```

其他脚本：

| 命令 | 作用 |
| --- | --- |
| `npm run assets` | 重新加工 `assets-raw/` 里的原始素材到 `public/assets/`（需要 Python + pillow/numpy/scipy） |
| `npm run elsa` | 单独重新处理艾莎 20 帧动作素材（抠图 + 身高归一化） |
| `npm run test:play` | 真实浏览器功能验收（15 项），需要先启动 dev server |
| `npm run test:run` | 自动试玩机器人：让程序自己从起点玩到终点，验证关卡可通关 |

> 自动化测试需要本机安装 Edge（Chromium 内核）：`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`。

---

## 操作方式

- 键盘：`←`/`→`（A/D）移动，`↑`/`W`/`空格` 跳跃（长按跳更高），`J` 释放冰雪魔法，右上角按钮或 `Esc` 暂停。
- 触屏（平板）：左下角左右方向按钮，右下角跳跃按钮（大按钮）与魔法按钮；顶部显示生命、雪花数、冰晶数、暂停键；底部是关卡进度条。
- 所有触控判定区都大于图标本身，适合幼儿手指。

## 目录结构

```
index.html              入口（横屏适配、触控优化）
src/
  main.js               游戏实例与场景注册
  config.js             分辨率、物理手感参数、层级、配色
  data/assets.js        素材清单
  data/levels.js        五个关卡的数据（平台/道具/敌人/机关/提示…）
  objects/Player.js     艾莎：移动、跳跃、动画状态机
  objects/Enemy.js      敌人与危害物（雪人、冰灵、雪球、冰柱、风暴云）
  systems/LevelBuilder.js  数据驱动建关：背景视差、地形、道具、敌人、机关
  systems/SaveManager.js   LocalStorage 存档
  systems/Audio.js       WebAudio 实时合成音效
  systems/Music.js       程序化原创背景音乐（每关不同主题）
  ui/UiFactory.js       全部 UI 纹理与控件（Graphics 程序化生成，无外部图片）
  scenes/               Boot / Preload / Menu / WorldMap / Game / Hud / Pause /
                        LevelComplete / Settings / HowToPlay / Ending
tools/                  素材加工与自动化测试脚本
public/assets/          游戏运行素材（elsa / enemy / item / tile / prop / bg / ui）
assets-raw/             原始生成图与预览（可追溯）
dist/                   生产构建产物
```

## 文档

- `GAME_DESIGN.md` — 玩法设计、关卡结构、物理与数值
- `ART_GUIDE.md` — 美术规范、角色一致性、素材生产流程
- `DEVELOPMENT_LOG.md` — 开发过程、关键决策、问题修复与当前进度
- `TEST_REPORT.md` — 测试环境、用例与结果、已知问题
- `docs/ASSET_SOURCES.md` — 素材来源与加工记录（全部为项目自制/程序生成）

## 素材与版权

角色形象、场景、道具均由本项目通过 AI 绘图生成并按统一规范加工，**未使用任何电影截图、商业游戏素材或第三方音乐**。背景音乐与音效全部由代码实时合成（原创音符数据），详见 `docs/ASSET_SOURCES.md`。
