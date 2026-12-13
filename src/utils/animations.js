/** 动画定义：多纹理帧合成，一个动作一套节奏。 */
export function createAnims(scene) {
  const A = scene.anims;
  const mk = (key, frames, frameRate, repeat = -1, yoyo = false) => {
    if (A.exists(key)) A.remove(key);
    A.create({
      key,
      frames: frames.map((k) => ({ key: k })),
      frameRate,
      repeat,
      yoyo,
    });
  };

  // 艾莎
  mk('elsa-idle', ['elsa-idle-0', 'elsa-idle-1', 'elsa-idle-2', 'elsa-idle-1'], 5);
  mk('elsa-run', ['elsa-run-0', 'elsa-run-1', 'elsa-run-2', 'elsa-run-3'], 11);
  mk('elsa-jump', ['elsa-jump-0', 'elsa-jump-1'], 9, 0);
  mk('elsa-fall', ['elsa-fall-0', 'elsa-fall-1'], 6);
  mk('elsa-land', ['elsa-land-0', 'elsa-land-1'], 12, 0);
  mk('elsa-magic', ['elsa-magic-0', 'elsa-magic-1', 'elsa-magic-2'], 9, 0);
  mk('elsa-hurt', ['elsa-hurt-0', 'elsa-hurt-1'], 8, 0);
  mk('elsa-victory', ['elsa-victory-0', 'elsa-victory-1'], 4);

  // 敌人
  mk('snowman-walk', ['snowman-0', 'snowman-1'], 6);
  mk('icesprite-float', ['icesprite-0', 'icesprite-1'], 5);

  // 配角
  mk('anna-idle', ['anna-idle-0'], 1);
  mk('anna-wave', ['anna-wave-0', 'anna-idle-0'], 3);
  mk('olaf-idle', ['olaf-idle-0'], 1);
  mk('olaf-hop', ['olaf-idle-0', 'olaf-hop-0'], 3);
}
