/**
 * 五个关卡的数据定义（数据驱动，LevelBuilder 负责实例化）
 *
 * 坐标约定：x 为左边界世界坐标，y 为该平台「顶面」y 坐标；w/h 为宽高。
 * 地面顶部 groundY = 630，世界高 720，因此地面厚 90。
 */

const GY = 630;
const GH = 90;

const G = (x, w, style = 'snow') => ({ x, y: GY, w, h: GH, style });
const P = (x, y, w, h = 44, style = 'snow') => ({ x, y, w, h, style });

/** 一排雪花（等距） */
const row = (x0, x1, y, n, type = 'snowflake') => {
  const out = [];
  const gap = (x1 - x0) / Math.max(1, n - 1);
  for (let i = 0; i < n; i++) out.push({ type, x: Math.round(x0 + gap * i), y });
  return out;
};

/** 弧形雪花（抛物线形排列，跳跃时全部吃到） */
const arc = (x0, y0, x1, y1, n) => {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * (1 - Math.pow(2 * t - 1, 2));
    out.push({ type: 'snowflake', x: Math.round(x), y: Math.round(y) });
  }
  return out;
};

const LEVELS = [
  // ============================================================ 1
  {
    id: 1,
    name: '阿伦黛尔冬日小镇',
    en: 'Arendelle Winter Town',
    theme: 'town',
    bgm: 'bgm-town',
    width: 5400,
    bg: { far: 'bg1-far', mid: 'bg1-mid' },
    sky: ['#dff2ff', '#bfe2f8'],
    platforms: [
      G(0, 1000),
      G(1100, 800),
      G(2000, 860),
      G(2960, 1640),
      G(4600, 800),
      P(1000, 518, 130),
      P(1500, 470, 150),
      P(1760, 372, 130),
      P(2260, 470, 160),
      P(2700, 386, 140),
      P(3180, 500, 170),
      P(3430, 398, 130),
      P(4020, 468, 150),
      P(4280, 286, 120, 40), // 隐藏高台（需要冰平台）
      P(4700, 480, 170),
    ],
    items: [
      ...row(280, 900, 560, 6),
      ...arc(960, 500, 1140, 396, 4),
      ...row(1200, 1860, 560, 6),
      ...row(1500, 1650, 430, 3),
      ...arc(1900, 501, 2110, 390, 4),
      ...row(2200, 2820, 560, 6),
      ...row(3180, 3360, 460, 3),
      ...row(3100, 3680, 560, 5),
      ...row(4020, 4190, 428, 3),
      ...row(4640, 5120, 560, 5),
      { type: 'crystal', x: 1560, y: 420 },
      { type: 'crystal', x: 2730, y: 336 },
      { type: 'crystal', x: 3460, y: 348 },
      { type: 'crystal', x: 4300, y: 236 },
      { type: 'crystal', x: 4740, y: 430 },
      { type: 'chest', x: 4380, y: 286 },
      { type: 'chest', x: 5000, y: 630 },
      { type: 'heart', x: 2620, y: 336 },
    ],
    enemies: [
      { type: 'snowman', x: 1680, patrol: 150 },
      { type: 'snowman', x: 2450, patrol: 120 },
      { type: 'snowman', x: 3320, patrol: 140 },
      { type: 'snowman', x: 4150, patrol: 130 },
      { type: 'icesprite', x: 2560, y: 470, patrol: 90 },
      { type: 'icesprite', x: 4900, y: 470, patrol: 110 },
    ],
    hazards: [
      { type: 'snowball', x: 3550, range: 420 },
      { type: 'icicle', x: 3660, y: 120 },
    ],
    checkpoints: [2240, 4090],
    goal: 5150,
    hints: [
      { x: 100, text: '按方向键或点左下按钮，向右走' },
      { x: 520, text: '点右下角的跳跃按钮，跳过雪堆' },
      { x: 1000, text: '雪花可以收集，越多越好！' },
      { x: 2420, text: '踩敌人头顶可以把它压扁，魔法也能冻住它' },
      { x: 3760, text: '冰面很滑，小心滚过来的雪球' },
    ],
    decor: [
      { type: 'town-house', x: 300, y: GY, scale: 0.95 },
      { type: 'pine-tree', x: 780, y: GY, scale: 1.0 },
      { type: 'town-house', x: 2350, y: GY, scale: 0.85 },
      { type: 'pine-tree', x: 3520, y: GY, scale: 1.1 },
      { type: 'snow-rock', x: 3120, y: GY, scale: 0.7 },
      { type: 'snow-rock', x: 4820, y: GY, scale: 0.8 },
      { type: 'pine-tree', x: 4990, y: GY, scale: 0.9 },
    ],
  },

  // ============================================================ 2
  {
    id: 2,
    name: '北山冰雪之路',
    en: 'North Mountain Ice Road',
    theme: 'ice',
    bgm: 'bgm-ice',
    width: 5800,
    bg: { far: 'bg2-far', mid: 'bg2-mid' },
    sky: ['#e3f4ff', '#b7dcf7'],
    platforms: [
      G(0, 800),
      G(800, 520, 'ice'),
      G(1450, 780, 'ice'),
      G(2230, 690),
      G(2920, 580, 'ice'),
      G(3700, 900),
      G(4600, 1200, 'ice'),
      P(1340, 470, 140),
      P(1700, 412, 120, 40, 'ice'),
      P(2100, 470, 130),
      P(2400, 380, 130, 40, 'ice'),
      P(3350, 470, 300, 40, 'ice'),
      P(4300, 430, 140),
      P(4480, 320, 120, 40, 'ice'),
    ],
    movers: [
      { x: 3480, y: 560, w: 200, h: 34, to: { x: 3720, y: 320 }, speed: 78, style: 'ice' },
      { x: 4900, y: 470, w: 170, h: 32, to: { x: 4900, y: 300 }, speed: 62, style: 'snow' },
    ],
    items: [
      ...row(240, 740, 560, 5),
      ...row(820, 1280, 560, 4),
      ...row(1480, 2180, 560, 6),
      ...arc(2880, 540, 3080, 500, 4),
      ...row(2990, 3450, 560, 4),
      ...row(3380, 3650, 430, 3),
      ...row(3760, 4540, 560, 6),
      ...row(4640, 5720, 560, 8),
      { type: 'crystal', x: 1745, y: 372 },
      { type: 'crystal', x: 2430, y: 340 },
      { type: 'crystal', x: 4510, y: 280 },
      { type: 'crystal', x: 4930, y: 260 },
      { type: 'crystal', x: 3600, y: 430 },
      { type: 'chest', x: 5000, y: 300 },
      { type: 'heart', x: 2120, y: 430 },
    ],
    enemies: [
      { type: 'snowman', x: 1000, patrol: 160 },
      { type: 'snowman', x: 1900, patrol: 130 },
      { type: 'snowman', x: 3120, patrol: 120 },
      { type: 'icesprite', x: 1650, y: 470, patrol: 90 },
      { type: 'icesprite', x: 3900, y: 470, patrol: 140 },
      { type: 'icesprite', x: 5000, y: 420, patrol: 120 },
      { type: 'snowman', x: 5200, patrol: 160 },
    ],
    hazards: [
      { type: 'icicle', x: 980, y: 90 },
      { type: 'icicle', x: 1560, y: 90 },
      { type: 'icicle', x: 1880, y: 90 },
      { type: 'icicle', x: 2600, y: 90 },
      { type: 'icicle', x: 4000, y: 90 },
    ],
    checkpoints: [2250, 3720],
    goal: 5600,
    hints: [
      { x: 820, text: '冰面很滑，停不下来！提前起跳' },
      { x: 1450, text: '上面的冰柱听到声音会掉下来，快跑过去' },
      { x: 2900, text: '跳到移动的平台上，等它带你过去' },
      { x: 4600, text: '用冰雪魔法可以冻住前面的敌人' },
    ],
    decor: [
      { type: 'ice-pillar', x: 400, y: GY, scale: 0.9 },
      { type: 'ice-pillar', x: 1620, y: GY, scale: 1.2 },
      { type: 'snow-rock', x: 2500, y: GY, scale: 0.7 },
      { type: 'ice-pillar', x: 3880, y: GY, scale: 1.1 },
      { type: 'ice-pillar', x: 5100, y: GY, scale: 0.95 },
    ],
  },

  // ============================================================ 3
  {
    id: 3,
    name: '魔法森林',
    en: 'Enchanted Forest',
    theme: 'forest',
    bgm: 'bgm-forest',
    width: 5600,
    bg: { far: 'bg3-far', mid: 'bg3-mid' },
    sky: ['#eaf3ff', '#c8e3f2'],
    platforms: [
      G(0, 900),
      G(1080, 900),
      G(2200, 900),
      G(3300, 700),
      G(4250, 1350),
      P(940, 480, 120),
      P(1500, 430, 140),
      P(1800, 350, 130),
      P(2400, 470, 150),
      P(2700, 380, 140),
      P(3050, 300, 120, 40, 'wood'),
      P(3400, 470, 140, 40, 'wood'),
      P(3900, 400, 150, 40, 'ice'),
      P(4400, 470, 160),
      P(4900, 360, 140),
    ],
    movers: [{ x: 2380, y: 300, w: 150, h: 30, to: { x: 2700, y: 300 }, speed: 70, style: 'wood' }],
    items: [
      ...row(260, 840, 560, 5),
      ...row(1120, 1920, 560, 7),
      ...row(2250, 3040, 560, 6),
      ...row(3350, 3980, 560, 5),
      ...row(4300, 5000, 560, 6),
      ...row(5090, 5520, 560, 3),
      { type: 'crystal', x: 1840, y: 310 },
      { type: 'crystal', x: 2740, y: 340 },
      { type: 'crystal', x: 3090, y: 260 },
      { type: 'crystal', x: 3940, y: 360 },
      { type: 'crystal', x: 4940, y: 320 },
      { type: 'chest', x: 4490, y: 470 },
      { type: 'heart', x: 1520, y: 390 },
    ],
    enemies: [
      { type: 'snowman', x: 1300, patrol: 150 },
      { type: 'snowman', x: 2000, patrol: 130 },
      { type: 'icesprite', x: 2450, y: 470, patrol: 90 },
      { type: 'snowman', x: 3500, patrol: 140 },
      { type: 'icesprite', x: 4600, y: 470, patrol: 120 },
      { type: 'snowman', x: 5200, patrol: 150 },
    ],
    hazards: [
      { type: 'icicle', x: 1200, y: 80 },
      { type: 'icicle', x: 2850, y: 80 },
      { type: 'icicle', x: 4050, y: 80 },
    ],
    switches: [
      { x: 1510, y: 430, id: 's1' },
      { x: 2750, y: 380, id: 's2' },
      { x: 3920, y: 400, id: 's3' },
    ],
    gates: [
      { id: 'forest-bridge', x: 3980, y: 600, w: 260, h: 34, style: 'wood', requires: ['s1', 's2', 's3'] },
    ],
    breakables: [
      { x: 2980, y: 540, id: 'b1' },
      { x: 2990, y: 456, id: 'b2' },
    ],
    npcs: [
      { type: 'anna', x: 620, y: GY, text: '用冰魔法点亮三座祭坛，林间的路就会出现。' },
      { type: 'anna', x: 4100, y: GY, text: '如果桥没有升起，回头找找还没发光的祭坛。' },
    ],
    animals: [
      { x: 1800, y: GY },
      { x: 3350, y: GY },
      { x: 4700, y: GY },
    ],
    checkpoints: [2250, 4250],
    goal: 5400,
    hints: [
      { x: 1100, text: '魔法森林里藏着机关，用魔法冻一下试试' },
      { x: 2400, text: '冰砖挡路了，用魔法把它打碎！' },
      { x: 3560, text: '点亮全部三颗水晶，桥就会升起来' },
    ],
    decor: [
      { type: 'forest-lamp', x: 240, y: GY, scale: 1.0 },
      { type: 'pine-tree', x: 480, y: GY, scale: 1.15 },
      { type: 'town-house', x: 880, y: GY, scale: 0.6 },
      { type: 'forest-lamp', x: 2050, y: GY, scale: 0.9 },
      { type: 'pine-tree', x: 2180, y: GY, scale: 1.2 },
      { type: 'forest-lamp', x: 3600, y: GY, scale: 1.0 },
      { type: 'pine-tree', x: 4180, y: GY, scale: 1.1 },
      { type: 'forest-lamp', x: 5060, y: GY, scale: 0.95 },
    ],
  },

  // ============================================================ 4
  {
    id: 4,
    name: '艾莎的冰雪城堡',
    en: "Elsa's Ice Palace",
    theme: 'castle',
    bgm: 'bgm-castle',
    width: 5600,
    bg: { far: 'bg4-far', mid: 'bg4-mid' },
    sky: ['#e6f4ff', '#bcdff8'],
    platforms: [
      G(0, 1200, 'stone'),
      G(1450, 700, 'stone'),
      G(2350, 900, 'stone'),
      G(3450, 800, 'stone'),
      G(4450, 1150, 'stone'),
      // 二层
      P(900, 420, 260, 40, 'stone'),
      P(1250, 330, 200, 40, 'stone'),
      P(1700, 420, 220, 40, 'stone'),
      P(2100, 300, 240, 40, 'stone'),
      P(2600, 420, 220, 40, 'stone'),
      P(2900, 300, 200, 40, 'stone'),
      // 三层隐藏
      P(1350, 170, 180, 40, 'ice'),
      P(2200, 150, 220, 40, 'ice'),
      P(3050, 160, 200, 40, 'ice'),
      P(3600, 420, 200, 40, 'stone'),
      P(4000, 320, 180, 40, 'ice'),
      P(4700, 420, 220, 40, 'stone'),
      P(5000, 300, 180, 40, 'ice'),
    ],
    movers: [
      { x: 400, y: 460, w: 160, h: 30, to: { x: 700, y: 460 }, speed: 65, style: 'ice' },
      { x: 3150, y: 500, w: 150, h: 30, to: { x: 3150, y: 260 }, speed: 55, style: 'ice' },
      { x: 4350, y: 300, w: 170, h: 30, to: { x: 4700, y: 300 }, speed: 80, style: 'ice' },
    ],
    items: [
      ...row(200, 1100, 560, 6),
      ...row(1500, 2100, 560, 5),
      ...row(2400, 3200, 560, 5),
      ...row(3500, 4200, 560, 5),
      ...row(4500, 5200, 560, 6),
      ...row(900, 1140, 380, 3),
      ...row(2150, 2320, 260, 3),
      ...row(2250, 2400, 110, 3),
      { type: 'crystal', x: 1300, y: 290 },
      { type: 'crystal', x: 2290, y: 110 },
      { type: 'crystal', x: 3100, y: 120 },
      { type: 'crystal', x: 4040, y: 280 },
      { type: 'crystal', x: 5040, y: 260 },
      { type: 'chest', x: 1420, y: 170 },
      { type: 'chest', x: 5140, y: 300 },
      { type: 'heart', x: 2640, y: 380 },
    ],
    enemies: [
      { type: 'snowman', x: 900, patrol: 160 },
      { type: 'snowman', x: 2700, patrol: 160 },
      { type: 'icesprite', x: 1800, y: 420, patrol: 100 },
      { type: 'icesprite', x: 3000, y: 300, patrol: 100 },
      { type: 'snowman', x: 3800, patrol: 150 },
      { type: 'icesprite', x: 4800, y: 420, patrol: 120 },
      { type: 'snowman', x: 5200, patrol: 140 },
    ],
    hazards: [
      { type: 'icicle', x: 1600, y: 60 },
      { type: 'icicle', x: 2550, y: 60 },
      { type: 'icicle', x: 3650, y: 60 },
      { type: 'snowball', x: 3900, range: 380 },
    ],
    switches: [
      { x: 1000, y: 420, id: 'c1' },
      { x: 2700, y: 420, id: 'c2' },
    ],
    gates: [{ id: 'castle-bridge', x: 4260, y: 560, w: 240, h: 34, style: 'ice', requires: ['c1', 'c2'] }],
    breakables: [{ x: 2060, y: 250, id: 'cb1' }],
    npcs: [
      { type: 'olaf', x: 300, y: GY, text: '欢迎来到冰雪城堡！这里有好几层，用冰平台可以跳得更高哦。' },
      { type: 'olaf', x: 4300, y: GY, text: '趁着冰阶消失前起跳，宝箱就在高处。' },
    ],
    checkpoints: [2350, 3450],
    goal: 5380,
    hints: [
      { x: 400, text: '反复按魔法可以叠出冰台阶，上到高处' },
      { x: 1600, text: '城堡里有隐藏房间，别错过宝箱' },
    ],
    decor: [
      { type: 'castle-window', x: 260, y: 300, scale: 1.1 },
      { type: 'castle-window', x: 1600, y: 300, scale: 1.0 },
      { type: 'castle-window', x: 2600, y: 280, scale: 1.1 },
      { type: 'castle-window', x: 3700, y: 300, scale: 1.0 },
      { type: 'castle-window', x: 4900, y: 290, scale: 1.1 },
      { type: 'ice-pillar', x: 800, y: GY, scale: 1.0 },
      { type: 'ice-pillar', x: 3300, y: GY, scale: 1.1 },
    ],
  },

  // ============================================================ 5
  {
    id: 5,
    name: '拯救冰雪王国',
    en: 'Save the Ice Kingdom',
    theme: 'final',
    bgm: 'bgm-final',
    width: 5200,
    bg: { far: 'bg5-far', mid: 'bg5-mid' },
    sky: ['#e8f2ff', '#c3d9f5'],
    platforms: [
      G(0, 1000),
      G(1200, 800),
      G(2150, 700),
      G(3000, 800),
      G(3900, 1300),
      P(940, 470, 150),
      P(1300, 420, 130, 40, 'ice'),
      P(1650, 350, 130),
      P(2100, 460, 140),
      P(2550, 380, 140, 40, 'ice'),
      P(2900, 460, 140),
      P(3300, 380, 150, 40, 'ice'),
      P(3700, 300, 140),
      P(4300, 440, 180, 40, 'ice'),
      P(4650, 330, 160, 40, 'ice'),
    ],
    items: [
      ...row(240, 900, 560, 5),
      ...row(1250, 1900, 560, 5),
      ...row(2200, 2800, 560, 5),
      ...row(3050, 3700, 560, 5),
      ...row(3950, 4700, 560, 6),
      ...row(4780, 5100, 560, 3),
      { type: 'crystal', x: 1690, y: 310 },
      { type: 'crystal', x: 2590, y: 340 },
      { type: 'crystal', x: 3740, y: 260 },
      { type: 'crystal', x: 4690, y: 290 },
      { type: 'crystal', x: 4400, y: 400 },
      { type: 'chest', x: 3375, y: 380 },
      { type: 'heart', x: 2140, y: 420 },
    ],
    enemies: [
      { type: 'snowman', x: 1400, patrol: 150 },
      { type: 'snowman', x: 2400, patrol: 160 },
      { type: 'icesprite', x: 2980, y: 460, patrol: 100 },
      { type: 'snowman', x: 3400, patrol: 150 },
      { type: 'icesprite', x: 4080, y: 400, patrol: 130 },
      { type: 'snowman', x: 4700, patrol: 140 },
    ],
    hazards: [
      { type: 'icicle', x: 1350, y: 70 },
      { type: 'icicle', x: 2250, y: 70 },
      { type: 'icicle', x: 3100, y: 70 },
      { type: 'icicle', x: 4200, y: 70 },
    ],
    wind: [
      { x0: 2500, x1: 3400, force: -190, label: '暴风雪！' },
      { x0: 4300, x1: 4900, force: -230, label: '风更大了！' },
    ],
    boss: { x: 4380, y: 344, hp: 6 },
    checkpoints: [2150, 3050, 3950],
    goal: 5000,
    hints: [
      { x: 300, text: '冰雪王国的魔法被风暴夺走了，去把它找回来' },
      { x: 2600, text: '暴风雪会把你吹回去，趁着风小往前冲' },
      { x: 4000, text: '用魔法打风暴云怪的心，打三下就好！' },
    ],
    decor: [
      { type: 'ice-pillar', x: 500, y: GY, scale: 1.0 },
      { type: 'ice-pillar', x: 1900, y: GY, scale: 1.2 },
      { type: 'ice-pillar', x: 3600, y: GY, scale: 1.1 },
      { type: 'pine-tree', x: 2500, y: GY, scale: 1.0 },
      { type: 'ice-pillar', x: 4400, y: GY, scale: 1.3 },
    ],
  },
];

export default LEVELS;
export const LEVEL_COUNT = LEVELS.length;
export const GROUND_Y = GY;
export const GROUND_H = GH;
