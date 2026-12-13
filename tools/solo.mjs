import fs from 'node:fs';
import path from 'node:path';
import { IMAGES } from '../src/data/assets.js';
const data = {};
for (const { path: p } of IMAGES) {
  const mime = p.endsWith('.png') ? 'png' : 'webp';
  data[p] = 'data:image/' + mime + ';base64,' + fs.readFileSync('public/' + p, 'base64');
}
const html = fs
  .readFileSync('dist/index.html', 'utf8')
  .replace(/<script [^>]*src="([^"]+)"[^>]*><\/script>/, (_, url) => {
    const code = fs.readFileSync(path.join('dist', url), 'utf8').replace(/<\/script/gi, '<\\/script');
    return '<script>window.__OFFLINE__=' + JSON.stringify(data) + '</script><script>' + code + '</script>';
  });
fs.writeFileSync(process.argv[2] || 'Aurora.html', html);
