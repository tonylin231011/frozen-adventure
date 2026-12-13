import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Vite 打包成 IIFE 之后，注入 index.html 的仍然是 <script type="module">。
 * 不支持 ES Module 的浏览器会直接忽略这种脚本，所以这里把标签改回普通 <script>。
 */
function classicScriptPlugin() {
  return {
    name: 'classic-script-tag',
    enforce: 'post',
    apply: 'build',
    closeBundle() {
      const file = path.resolve(process.cwd(), 'dist/index.html');
      if (!fs.existsSync(file)) return;
      const html = fs.readFileSync(file, 'utf8');
      const fixed = html
        .replace(/<script type="module"[^>]*?crossorigin\s*/g, '<script defer ')
        .replace(/<script type="module"\s*/g, '<script defer ')
        .replace(/<link rel="modulepreload"[^>]*>\s*/g, '');
      if (fixed !== html) fs.writeFileSync(file, fixed, 'utf8');
      console.log('[classic-script] index.html 已改为传统 script 标签');
    },
  };
}

/**
 * 关键约束：小米/华为等 ROM 自带浏览器普遍不支持 ES Module，
 * 一遇到 `import` 就抛 "Unexpected token 'import'"，整页脚本直接不执行。
 * 所以这里把产物打成单文件 IIFE（传统 <script>），彻底不产生任何 import/export，
 * 也不做代码分割，代价是首包略大，但换来“什么浏览器都能跑”。
 */
export default defineConfig({
  base: './',
  plugins: [classicScriptPlugin()],
  server: {
    host: true,
    port: 5180,
    strictPort: false,
  },
  build: {
    target: 'es2015',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 4000,
    modulePreload: false,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
        entryFileNames: 'assets/game-[hash].js',
      },
    },
  },
});

