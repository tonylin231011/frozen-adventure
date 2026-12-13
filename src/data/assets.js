/**
 * 资源清单（唯一事实来源）
 * 由 tools/optimize_assets.py 统一转为 WebP（体积约为原 PNG 的 1/3，利于线上首屏加载）。
 */
export const BASE = 'assets/';

const frames = (folder, name, count) => {
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({ key: `${name}-${i}`, path: `${BASE}${folder}/${name}-${i}.webp` });
  }
  return list;
};

export const IMAGES = [
  // ---------- 艾莎 20 帧 ----------
  ...frames('elsa', 'elsa-idle', 3),
  ...frames('elsa', 'elsa-run', 4),
  ...frames('elsa', 'elsa-jump', 2),
  ...frames('elsa', 'elsa-fall', 2),
  ...frames('elsa', 'elsa-land', 2),
  ...frames('elsa', 'elsa-magic', 3),
  ...frames('elsa', 'elsa-hurt', 2),
  ...frames('elsa', 'elsa-victory', 2),

  // ---------- 安娜 / 雪宝 ----------
  { key: 'anna-idle-0', path: `${BASE}anna/anna-idle-0.webp` },
  { key: 'anna-wave-0', path: `${BASE}anna/anna-wave-0.webp` },
  { key: 'olaf-idle-0', path: `${BASE}olaf/olaf-idle-0.webp` },
  { key: 'olaf-hop-0', path: `${BASE}olaf/olaf-hop-0.webp` },

  // ---------- 敌人 ----------
  { key: 'snowman-0', path: `${BASE}enemy/snowman-0.webp` },
  { key: 'snowman-1', path: `${BASE}enemy/snowman-1.webp` },
  { key: 'snowman-frozen', path: `${BASE}enemy/snowman-frozen.webp` },
  { key: 'icesprite-0', path: `${BASE}enemy/icesprite-0.webp` },
  { key: 'icesprite-1', path: `${BASE}enemy/icesprite-1.webp` },
  { key: 'icesprite-frozen', path: `${BASE}enemy/icesprite-frozen.webp` },
  { key: 'boss-cloud-0', path: `${BASE}enemy/boss-cloud-0.webp` },
  { key: 'snowball-0', path: `${BASE}enemy/snowball-0.webp` },
  { key: 'icicle', path: `${BASE}enemy/icicle.webp` },

  // ---------- 收集物 / 交互物 ----------
  { key: 'snowflake', path: `${BASE}item/snowflake.webp` },
  { key: 'crystal', path: `${BASE}item/crystal.webp` },
  { key: 'chest-closed', path: `${BASE}item/chest-closed.webp` },
  { key: 'chest-open', path: `${BASE}item/chest-open.webp` },
  { key: 'heart', path: `${BASE}item/heart.webp` },
  { key: 'magic-core', path: `${BASE}item/magic-core.webp` },
  { key: 'checkpoint-off', path: `${BASE}item/checkpoint-off.webp` },
  { key: 'checkpoint-on', path: `${BASE}item/checkpoint-on.webp` },
  { key: 'goal-gate', path: `${BASE}item/goal-gate.webp` },
  { key: 'goal-gate-open', path: `${BASE}item/goal-gate-open.webp` },
  { key: 'star', path: `${BASE}item/star.webp` },

  // ---------- 地形 ----------
  { key: 'snow-band', path: `${BASE}tile/snow-band.webp` },
  { key: 'ice-band', path: `${BASE}tile/ice-band.webp` },
  { key: 'wood-band', path: `${BASE}tile/wood-band.webp` },
  { key: 'stone-band', path: `${BASE}tile/stone-band.webp` },
  { key: 'snow-lip', path: `${BASE}tile/snow-lip.webp` },

  // ---------- 场景道具 ----------
  { key: 'pine-tree', path: `${BASE}prop/pine-tree.webp` },
  { key: 'snow-rock', path: `${BASE}prop/snow-rock.webp` },
  { key: 'town-house', path: `${BASE}prop/town-house.webp` },
  { key: 'ice-pillar', path: `${BASE}prop/ice-pillar.webp` },
  { key: 'ice-block', path: `${BASE}prop/ice-block.webp` },
  { key: 'frozen-switch-off', path: `${BASE}prop/frozen-switch-off.webp` },
  { key: 'frozen-switch-on', path: `${BASE}prop/frozen-switch-on.webp` },
  { key: 'wood-sign', path: `${BASE}prop/wood-sign.webp` },
  { key: 'forest-lamp', path: `${BASE}prop/forest-lamp.webp` },
  { key: 'castle-window', path: `${BASE}prop/castle-window.webp` },
  { key: 'bunny', path: `${BASE}prop/bunny.webp` },

  // ---------- 背景（中层一律用镜像拼接的 *-mid-band 条带，旧 *-mid 原图已下线）----------
  { key: 'bg1-far', path: `${BASE}bg/level1-far.webp` },
  { key: 'bg2-far', path: `${BASE}bg/level2-far.webp` },
  { key: 'bg3-far', path: `${BASE}bg/level3-far.webp` },
  { key: 'bg4-far', path: `${BASE}bg/level4-far.webp` },
  { key: 'bg5-far', path: `${BASE}bg/level5-far.webp` },
  { key: 'bg1-midband', path: `${BASE}bg/level1-mid-band.webp` },
  { key: 'bg2-midband', path: `${BASE}bg/level2-mid-band.webp` },
  { key: 'bg3-midband', path: `${BASE}bg/level3-mid-band.webp` },
  { key: 'bg4-midband', path: `${BASE}bg/level4-mid-band.webp` },
  { key: 'bg5-midband', path: `${BASE}bg/level5-mid-band.webp` },

  // ---------- UI ----------
  { key: 'aurora', path: BASE + 'ui/aurora.png' },
  { key: 'menu-bg', path: `${BASE}ui/menu-bg.webp` },
  { key: 'elsa-portrait', path: `${BASE}ui/elsa-portrait.webp` },
];

/**
 * 背景音乐由 src/systems/Music.js 实时合成（原创音符数据，无需音频文件），
 * 因此这里不再声明任何音频资源，避免缺失文件解码报错。
 */
export const AUDIO = [];
