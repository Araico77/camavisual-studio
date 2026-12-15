import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const base = process.env.VITE_BASE_PATH || '/';
const siteUrl = (process.env.VITE_SITE_URL || '').replace(/\/+$/, '');

function pagesMetadataAnd404Plugin() {
  return {
    name: 'camavisual-pages-meta-and-404',
    transformIndexHtml(html: string) {
      if (!siteUrl) return html;
      return html
        .replace(
          /<meta property="og:url" content="[^"]*"\s*\/?>/,
          `<meta property="og:url" content="${siteUrl}/" />`,
        )
        .replace(
          /<meta property="og:image" content="[^"]*"\s*\/?>/,
          `<meta property="og:image" content="${siteUrl}/icons/og-image.png" />`,
        )
        .replace(
          /<meta name="twitter:image" content="[^"]*"\s*\/?>/,
          `<meta name="twitter:image" content="${siteUrl}/icons/og-image.png" />`,
        );
    },
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const indexFile = path.join(distDir, 'index.html');
      const fallbackFile = path.join(distDir, '404.html');
      if (fs.existsSync(indexFile)) {
        fs.copyFileSync(indexFile, fallbackFile);
      }
    },
  };
}

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), pagesMetadataAnd404Plugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vision: ['@mediapipe/tasks-vision'],
          peer: ['peerjs'],
        },
      },
    },
  },
});
