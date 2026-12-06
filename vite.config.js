import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync } from 'node:fs';

/* SITE_URL is where the site will live (for example https://karunya.dev/). When it is set, share images,
   the canonical link and sitemap.xml use absolute addresses, which LinkedIn and search engines need.
   Leave it empty while the site is only previewed. */
function siteMeta(site) {
  const base = site ? site.replace(/\/?$/, '/') : '';
  return {
    name: 'site-meta',
    transformIndexHtml(html) {
      let out = html.replaceAll('%SITE%', base);
      if (base) out = out.replace('</title>', `</title>\n<link rel="canonical" href="${base}">\n<meta property="og:url" content="${base}">`);
      return out;
    },
    generateBundle() {
      const robots = `User-agent: *\nAllow: /\n${base ? `Sitemap: ${base}sitemap.xml\n` : ''}`;
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots });
      if (base) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source:
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${base}</loc><changefreq>monthly</changefreq></url>\n</urlset>\n` });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  /* the résumé link only appears when public/resume.pdf exists */
  return { plugins: [react(), siteMeta(env.SITE_URL || '')], base: "./", define: { __HAS_RESUME__: JSON.stringify(existsSync('public/resume.pdf')) } };
});
