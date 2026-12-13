import Phaser from 'phaser';
import { frame, label, button, rule, serif, gold, ice, names, par } from '../ui/Aurora.js';
import { getMusic } from '../systems/Audio.js';
export default class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }
  create() {
    const game = this.scene.get('Game');
    this.add.rectangle(640, 360, 1280, 720, 0x020e21, 0.62).setInteractive();
    frame(this, 640, 360, 520, 524);
    label(this, 640, 161, names[game.levelId - 1] + '    /    暂停', 36, ice, serif);
    rule(this, 640, 207, 330);
    label(this, 640, 248, '目标 ' + par[game.levelId - 1] + ' 秒   ·   无伤   ·   8 连击', 20, gold);
    const resume = () => {
      this.scene.stop();
      game.resumeFromPause();
    };
    button(this, 640, 326, 308, '继续冒险', resume, true);
    button(this, 640, 410, 308, '重新挑战', () => {
      this.scene.stop();
      game.restartLevel();
    });
    button(this, 640, 494, 308, '返回主界面', () => {
      this.scene.stop('Game');
      this.scene.stop('Hud');
      getMusic(this.game).stop();
      this.scene.start('Menu');
    });
    label(this, 640, 563, '空格 跳跃     J 施法     K 冲刺', 19);
    this.input.keyboard.on('keydown-ESC', resume);
    this.input.keyboard.on('keydown-P', resume);
  }
}
