import { SITEMAP_CHAIN_IDS_BY_KEY } from '../_common/chain-sitemap'

const sitemapFiles = [
  '/sitemap.xml',
  '/academy/sitemap.xml',
  '/blog/sitemap.xml',
  '/faq/sitemap.xml',
  ...Array.from(
    SITEMAP_CHAIN_IDS_BY_KEY.keys(),
    (key) => `/sitemap/${key}.xml`,
  ),
  '/aptos/sitemap.xml',
  '/stellar/sitemap.xml',
  '/legal/sitemap.xml',
]

const generateSitemapLink = (url: string) =>
  `<sitemap><loc>https://www.sushi.com${url}</loc></sitemap>`

export async function GET() {
  const sitemapIndexXML = `<?xml version="1.0" encoding="UTF-8"?>
    <sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
        ${sitemapFiles.map((file) => generateSitemapLink(file)).join('')}
    </sitemapindex>`

  return new Response(sitemapIndexXML, {
    headers: { 'Content-Type': 'text/xml' },
  })
}
