import { defineConfig } from 'vite';
import legacy from '@vitejs/plugin-legacy';

export default defineConfig({
  base: './',
  plugins: [
    /**
     * 平板内置浏览器（小米/华为等 ROM 自带浏览器、旧 WebView）不支持 ES Module
     * 和可选链等新语法时，会整页空白。legacy 插件会额外产出一份 ES5 + polyfill 包，
     * 只在老环境下载，现代浏览器仍然走新包。
     */
    legacy({
      targets: ['chrome >= 60', 'android >= 7', 'ios >= 11', 'safari >= 11'],
      modernPolyfills: true,
      renderLegacyChunks: true,
    }),
  ],
  server: {
    host: true,
    port: 5180,
    strictPort: false,
  },
  build: {
    target: 'es2019',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 4000,
    rollupOptions: {
      output: {
        manualChunks: { phaser: ['phaser'] },
      },
    },
  },
});
