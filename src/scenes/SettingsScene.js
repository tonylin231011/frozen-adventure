import Phaser from 'phaser';
import { page, label, frame, button, gold, ice } from '../ui/Aurora.js';
import { getMusic } from '../systems/Audio.js';
import save from '../systems/SaveManager.js';
export default class SettingsScene extends Phaser.Scene {
  constructor() {
    super('Settings');
  }
  create() {
    page(this, '游戏设置', 'S E T T I N G S');
    frame(this, 640, 390, 700, 394, 0.87);
    [
      ['背景音乐', 'music'],
      ['游戏音效', 'sfx'],
      ['镜头震动', 'shake'],
      ['旅途辅助', 'assist'],
    ].forEach(([str, key], i) => {
      const y = 237 + 55 * i;
      label(this, 370, y, str, 22, ice, undefined, 0);
      const refresh = () => {
        b.t.setText(save.settings[key] ? '开启' : '关闭');
        getMusic(this.game).refresh();
      };
      const b = button(
        this,
        819,
        y,
        150,
        '',
        () => {
          save.setSetting(key, !save.settings[key]);
          refresh();
        },
        false,
        44,
        20,
      );
      refresh();
    });
    label(this, 370, 458, '音乐音量', 22, ice, undefined, 0);
    const vol = label(this, 819, 458, Math.round(save.settings.musicVolume * 100) + '%', 22, gold);
    for (const d of [-1, 1])
      button(
        this,
        819 + d * 83,
        458,
        52,
        d > 0 ? '+' : '−',
        () => {
          const v = Phaser.Math.Clamp(save.settings.musicVolume + d * 0.1, 0, 1);
          save.setSetting('musicVolume', v);
          vol.setText(Math.round(v * 100) + '%');
          getMusic(this.game).refresh();
        },
        false,
        45,
      );
    const clear = button(
      this,
      640,
      536,
      350,
      '清除存档',
      () => {
        if (this.confirming) {
          save.reset();
          this.confirming = false;
          this.scene.restart();
          return;
        }
        this.confirming = true;
        clear.t.setText('再次点击确认清除全部存档');
        this.time.delayedCall(3000, () => {
          this.confirming = false;
          clear.t.setText('清除存档');
        });
      },
      false,
      48,
      19,
    );
    this.confirming = false;
  }
}
