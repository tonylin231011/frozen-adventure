export const FONT = '"Microsoft YaHei","PingFang SC",sans-serif';
export function createUiTextures(scene) {
  for (const [key, rgb] of Object.entries({
    spark: '255,255,255',
    glow: '145,219,255',
    'spark-gold': '255,197,86',
    'spark-ice': '144,240,255',
  })) {
    const r = key === 'glow' ? 96 : 24;
    const t = scene.textures.createCanvas(key, 2 * r, 2 * r);
    const c = t.context;
    const g = c.createRadialGradient(r, r, 0, r, r, r);
    for (const [at, a] of [
      [0, 1],
      [0.2, 0.76],
      [0.5, 0.26],
      [1, 0],
    ])
      g.addColorStop(at, 'rgba(' + rgb + ',' + a + ')');
    c.fillStyle = g;
    c.fillRect(0, 0, r * 2, r * 2);
    if (key !== 'glow') {
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(r, 2);
      c.lineTo(r + 3, r - 3);
      c.lineTo(r * 2 - 4, r);
      c.lineTo(r + 3, r + 3);
      c.lineTo(r, r * 2 - 2);
      c.lineTo(r - 3, r + 3);
      c.lineTo(4, r);
      c.lineTo(r - 3, r - 3);
      c.fill();
    }
    t.refresh();
  }
}
