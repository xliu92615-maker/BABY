import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { ROUTE_SEO_MAP, SEO_BASE_URL } from './src/data/seoRoutes';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function injectRouteSeoIntoHtml(html: string, routePath: string): string {
  const normalizedPath = routePath.length > 1 && routePath.endsWith('/')
    ? routePath.slice(0, -1)
    : routePath;
  const seo = ROUTE_SEO_MAP[normalizedPath];
  if (!seo) return html;

  const title = escapeHtml(seo.title);
  const description = escapeHtml(seo.description);
  const canonicalUrl = escapeHtml(`${SEO_BASE_URL}${normalizedPath === '/' ? '/' : normalizedPath}`);

  return html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`)
    .replace(
      /<meta\s+name=["']description["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta name="description" content="${description}" />`
    )
    .replace(
      /<link\s+rel=["']canonical["']\s+href=["'][^"']*["']\s*\/?>/i,
      `<link rel="canonical" href="${canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property=["']og:url["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta property="og:url" content="${canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property=["']og:title["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta property="og:title" content="${title}" />`
    )
    .replace(
      /<meta\s+property=["']og:description["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta property="og:description" content="${description}" />`
    )
    .replace(
      /<meta\s+name=["']twitter:url["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta name="twitter:url" content="${canonicalUrl}" />`
    )
    .replace(
      /<meta\s+name=["']twitter:title["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta name="twitter:title" content="${title}" />`
    )
    .replace(
      /<meta\s+name=["']twitter:description["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta name="twitter:description" content="${description}" />`
    );
}

function routeSeoHtmlPlugin(): Plugin {
  let outDir = 'dist';

  return {
    name: 'global-edu-route-seo-html',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    transformIndexHtml(html, ctx) {
      const rawUrl = ctx.originalUrl || '';
      const pathname = rawUrl.split('?')[0].split('#')[0];
      if (!pathname || pathname === '/index.html') return html;
      return injectRouteSeoIntoHtml(html, pathname);
    },
    closeBundle() {
      const distDir = path.resolve(__dirname, outDir);
      const indexHtmlPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexHtmlPath)) return;

      const baseHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
      const seoDir = path.join(distDir, '__seo');

      for (const routePath of Object.keys(ROUTE_SEO_MAP)) {
        if (routePath === '/') continue;
        const routeHtml = injectRouteSeoIntoHtml(baseHtml, routePath);
        const relativeFile = `${routePath.replace(/^\//, '')}.html`;
        const targetPath = path.join(seoDir, relativeFile);
        fs.mkdirSync(path.dirname(targetPath), { recursive: true });
        fs.writeFileSync(targetPath, routeHtml, 'utf-8');
      }
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || req.method !== 'GET') return next();
        const pathname = req.url.split('?')[0].split('#')[0];
        const normalized = pathname.length > 1 && pathname.endsWith('/')
          ? pathname.slice(0, -1)
          : pathname;

        if (normalized !== '/' && ROUTE_SEO_MAP[normalized]) {
          const seoHtmlPath = path.resolve(
            __dirname,
            outDir,
            '__seo',
            `${normalized.replace(/^\//, '')}.html`
          );
          if (fs.existsSync(seoHtmlPath)) {
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(fs.readFileSync(seoHtmlPath, 'utf-8'));
            return;
          }
        }
        next();
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), routeSeoHtmlPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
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
