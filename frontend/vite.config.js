import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const KIT_STYLESHEETS = [
  '/static/assets/system.css',
  '/static/assets/ui/cards.css',
  '/static/assets/motion/motion.css',
  '/static/assets/backgrounds/backgrounds.css',
  '/static/assets/layout/layout.css',
  '/static/assets/tokens.css',
  '/static/assets/ui/base.css',
  '/static/assets/ui/window/fragment.css',
  '/static/assets/ui/chat/fragment.css',
  '/static/assets/ui/voice/fragment.css',
  '/static/assets/ui/stat/fragment.css',
  '/static/assets/ui/checklist/fragment.css',
  '/static/assets/ui/calendar/fragment.css',
  '/static/assets/ui/terminal-run/fragment.css',
];

function injectKitStylesPlugin() {
  return {
    name: 'inject-kit-styles',
    transformIndexHtml(html) {
      const links = KIT_STYLESHEETS.map((href) => {
        const isToken = href.endsWith('/tokens.css');
        return isToken
          ? `  <link rel="stylesheet" href="${href}">`
          : `  <link rel="stylesheet" href="${href}" data-landing-style="1">`;
      }).join('\n');
      return html.replace('<!-- KIT_STYLES_PLACEHOLDER -->', links);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), injectKitStylesPlugin()],
  base: '/static/',
  build: {
    outDir: '../static',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      external: [/^\/static\/assets\/.*\.js$/],
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
});
