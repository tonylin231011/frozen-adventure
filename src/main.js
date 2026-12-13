import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, TUNING } from './config.js';
import BootScene from './scenes/BootScene.js';
import PreloadScene from './scenes/PreloadScene.js';
import MenuScene from './scenes/MenuScene.js';
import WorldMapScene from './scenes/WorldMapScene.js';
import GameScene from './scenes/GameScene.js';
import HudScene from './scenes/HudScene.js';
import PauseScene from './scenes/PauseScene.js';
import LevelCompleteScene from './scenes/LevelCompleteScene.js';
import SettingsScene from './scenes/SettingsScene.js';
import HowToPlayScene from './scenes/HowToPlayScene.js';
import EndingScene from './scenes/EndingScene.js';

/**
 * 平板（尤其国产 ROM 的内置浏览器 / 旧 WebView）经常会禁用 WebGL，
 * 或者对 powerPreference 报错。这里先探测，失败就直接用 Canvas 渲染，
 * 宁可少点特效，也不要出现“只有一片蓝底”的情况。
 */
function detectWebGL() {
  try {
    const c = document.createElement('canvas');
    const opts = { failIfMajorPerformanceCaveat: false };
    const gl = c.getContext('webgl', opts) || c.getContext('experimental-webgl', opts);
    if (!gl) return false;
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return true;
  } catch (e) {
    return false;
  }
}

const useWebGL = detectWebGL();

const config = {
  type: useWebGL ? Phaser.AUTO : Phaser.CANVAS,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#0b1f33',
  banner: false,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    // 不再用 expandParent：它会把父容器写成固定的 1280×720 像素，
    // 平板旋转/浏览器工具栏收起后画布就不再跟着视口缩放。
    expandParent: false,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: TUNING.gravity },
      debug: false,
      fps: 60,
    },
  },
  render: useWebGL
    ? { antialias: true, roundPixels: false }
    : { antialias: true, roundPixels: false, pixelArt: false },
  input: {
    activePointers: 3,
  },
  scene: [
    BootScene,
    PreloadScene,
    MenuScene,
    WorldMapScene,
    GameScene,
    HudScene,
    PauseScene,
    LevelCompleteScene,
    SettingsScene,
    HowToPlayScene,
    EndingScene,
  ],
};

let game = null;
try {
  game = new Phaser.Game(config);
  window.__FROZEN__ = game; // 供自动化测试读取状态
  window.__FROZEN_RENDERER__ = useWebGL ? 'webgl' : 'canvas';
} catch (err) {
  if (window.__DIAG__) {
    window.__DIAG__('创建游戏失败', (err && (err.stack || err.message)) || String(err));
  }
  throw err;
}

/**
 * 平板浏览器 UI 收起/展开、旋转屏幕时视口尺寸会晚一步确定，
 * 这里在 300ms / 1200ms 各补一次刷新，避免画布停在 0 宽高。
 */
const refreshScale = () => {
  // 关键：resize 事件触发时浏览器还没重排，此刻读父容器尺寸拿到的还是旧值，
  // 必须等一帧之后再 updateBounds + refresh。
  requestAnimationFrame(() => {
    try {
      game.scale.updateBounds();
      game.scale.refresh();
    } catch (e) {
      /* ignore */
    }
  });
};
window.__refreshScale__ = refreshScale;
window.addEventListener('resize', refreshScale);
window.addEventListener('orientationchange', () => {
  setTimeout(refreshScale, 300);
  setTimeout(refreshScale, 1000);
});
setTimeout(refreshScale, 300);
setTimeout(refreshScale, 1200);
