/**
 * 资源清单（唯一事实来源）
 * 由 tools/build_assets.py 生成的实际文件路径为准。
 */
export const BASE = 'assets/';

const frames = (folder, name, count) => {
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({ key: `${name}-${i}`, path: `${BASE}${folder}/${name}-${i}.png` });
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
  { key: 'anna-idle-0', path: `${BASE}anna/anna-idle-0.png` },
  { key: 'anna-wave-0', path: `${BASE}anna/anna-wave-0.png` },
  { key: 'olaf-idle-0', path: `${BASE}olaf/olaf-idle-0.png` },
  { key: 'olaf-hop-0', path: `${BASE}olaf/olaf-hop-0.png` },

  // ---------- 敌人 ----------
  { key: 'snowman-0', path: `${BASE}enemy/snowman-0.png` },
  { key: 'snowman-1', path: `${BASE}enemy/snowman-1.png` },
  { key: 'snowman-frozen', path: `${BASE}enemy/snowman-frozen.png` },
  { key: 'icesprite-0', path: `${BASE}enemy/icesprite-0.png` },
  { key: 'icesprite-1', path: `${BASE}enemy/icesprite-1.png` },
  { key: 'icesprite-frozen', path: `${BASE}enemy/icesprite-frozen.png` },
  { key: 'boss-cloud-0', path: `${BASE}enemy/boss-cloud-0.png` },
  { key: 'snowball-0', path: `${BASE}enemy/snowball-0.png` },
  { key: 'icicle', path: `${BASE}enemy/icicle.png` },

  // ---------- 收集物 / 交互物 ----------
  { key: 'snowflake', path: `${BASE}item/snowflake.png` },
  { key: 'crystal', path: `${BASE}item/crystal.png` },
  { key: 'chest-closed', path: `${BASE}item/chest-closed.png` },
  { key: 'chest-open', path: `${BASE}item/chest-open.png` },
  { key: 'heart', path: `${BASE}item/heart.png` },
  { key: 'magic-core', path: `${BASE}item/magic-core.png` },
  { key: 'checkpoint-off', path: `${BASE}item/checkpoint-off.png` },
  { key: 'checkpoint-on', path: `${BASE}item/checkpoint-on.png` },
  { key: 'goal-gate', path: `${BASE}item/goal-gate.png` },
  { key: 'goal-gate-open', path: `${BASE}item/goal-gate-open.png` },
  { key: 'star', path: `${BASE}item/star.png` },

  // ---------- 地形 ----------
  { key: 'snow-band', path: `${BASE}tile/snow-band.png` },
  { key: 'ice-band', path: `${BASE}tile/ice-band.png` },
  { key: 'wood-band', path: `${BASE}tile/wood-band.png` },
  { key: 'stone-band', path: `${BASE}tile/stone-band.png` },
  { key: 'snow-lip', path: `${BASE}tile/snow-lip.png` },

  // ---------- 场景道具 ----------
  { key: 'pine-tree', path: `${BASE}prop/pine-tree.png` },
  { key: 'snow-rock', path: `${BASE}prop/snow-rock.png` },
  { key: 'town-house', path: `${BASE}prop/town-house.png` },
  { key: 'ice-pillar', path: `${BASE}prop/ice-pillar.png` },
  { key: 'ice-block', path: `${BASE}prop/ice-block.png` },
  { key: 'frozen-switch-off', path: `${BASE}prop/frozen-switch-off.png` },
  { key: 'frozen-switch-on', path: `${BASE}prop/frozen-switch-on.png` },
  { key: 'wood-sign', path: `${BASE}prop/wood-sign.png` },
  { key: 'forest-lamp', path: `${BASE}prop/forest-lamp.png` },
  { key: 'castle-window', path: `${BASE}prop/castle-window.png` },
  { key: 'bunny', path: `${BASE}prop/bunny.png` },

  // ---------- 背景 ----------
  { key: 'bg1-far', path: `${BASE}bg/level1-far.webp` },
  { key: 'bg1-mid', path: `${BASE}bg/level1-mid.webp` },
  { key: 'bg2-far', path: `${BASE}bg/level2-far.webp` },
  { key: 'bg2-mid', path: `${BASE}bg/level2-mid.webp` },
  { key: 'bg3-far', path: `${BASE}bg/level3-far.webp` },
  { key: 'bg3-mid', path: `${BASE}bg/level3-mid.webp` },
  { key: 'bg4-far', path: `${BASE}bg/level4-far.webp` },
  { key: 'bg4-mid', path: `${BASE}bg/level4-mid.webp` },
  { key: 'bg5-far', path: `${BASE}bg/level5-far.webp` },
  { key: 'bg5-mid', path: `${BASE}bg/level5-mid.webp` },
  { key: 'bg1-midband', path: `${BASE}bg/level1-mid-band.webp` },
  { key: 'bg2-midband', path: `${BASE}bg/level2-mid-band.webp` },
  { key: 'bg3-midband', path: `${BASE}bg/level3-mid-band.webp` },
  { key: 'bg4-midband', path: `${BASE}bg/level4-mid-band.webp` },
  { key: 'bg5-midband', path: `${BASE}bg/level5-mid-band.webp` },

  // ---------- UI ----------
  { key: 'menu-bg', path: `${BASE}ui/menu-bg.webp` },
  { key: 'elsa-portrait', path: `${BASE}ui/elsa-portrait.png` },
];


/**
 * 背景音乐由 src/systems/Music.js 实时合成（原创音符数据，无需音频文件），
 * 因此这里不再声明任何音频资源，避免缺失文件解码报错。
 */
export const AUDIO = [];
