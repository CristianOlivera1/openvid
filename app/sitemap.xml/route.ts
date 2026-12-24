import { locales, defaultLocale } from '@/i18n';
import { LEGAL_UPDATED_AT } from '@/lib/seo';

const BASE_URL = 'https://openvid.dev';

const routes: Array<{ path: string; lastModified: string; priority: number; changeFrequency: string; locales?: string[] }> = [
  { path: '', lastModified: '2026-12-23', priority: 1.0, changeFrequency: 'weekly' },
  { path: '/video-editor', lastModified: '2026-12-23', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/screen-recorder', lastModified: '2026-12-23', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/guide', lastModified: '2026-12-23', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/donate', lastModified: '2026-08-03', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/privacy', lastModified: LEGAL_UPDATED_AT, priority: 0.5, changeFrequency: 'yearly' },
  { path: '/terms', lastModified: LEGAL_UPDATED_AT, priority: 0.5, changeFrequency: 'yearly' },
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function GET() {
  const urls = routes.flatMap(({ path, lastModified, priority, changeFrequency, locales: routeLocales }) => {
    const targetLocales = routeLocales ?? locales;
    return targetLocales.map((locale) => {
      const selfHref = `${BASE_URL}/${locale}${path}`;
      const xDefault = `${BASE_URL}/${(routeLocales?.[0] ?? defaultLocale)}${path}`;

      const alternates = targetLocales
        .map(
          (loc) =>
            `      <xhtml:link rel="alternate" hreflang="${loc}" href="${escapeXml(
              `${BASE_URL}/${loc}${path}`
            )}" />`
        )
        .join('\n');

      return `  <url>
    <loc>${escapeXml(selfHref)}</loc>
    <lastmod>${lastModified}</lastmod>
    <changefreq>${changeFrequency}</changefreq>
    <priority>${priority}</priority>
${alternates}
      <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(xDefault)}" />
  </url>`;
    });
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}