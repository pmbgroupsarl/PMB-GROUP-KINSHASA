import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const defaultSiteUrl = 'https://pmb-group-sarl-kinshasa.ai.studio';
  const configuredSiteUrl = (process.env.VITE_SITE_URL || defaultSiteUrl).replace(/\/+$/, '');

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'seo-site-url-sync',
        transformIndexHtml(html: string): string {
          if (configuredSiteUrl === defaultSiteUrl) {
            return html;
          }
          return html.split(defaultSiteUrl).join(configuredSiteUrl);
        },
        closeBundle(error?: Error): void {
          if (error || configuredSiteUrl === defaultSiteUrl) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          for (const fileName of ['robots.txt', 'sitemap.xml']) {
            const targetPath = path.join(distDir, fileName);
            if (fs.existsSync(targetPath)) {
              const raw = fs.readFileSync(targetPath, 'utf8');
              fs.writeFileSync(targetPath, raw.split(defaultSiteUrl).join(configuredSiteUrl), 'utf8');
            }
          }
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      sourcemap: false,
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
