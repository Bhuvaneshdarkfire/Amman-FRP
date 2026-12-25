import { adminDb } from '../server/firebaseAdmin'
export default async function handler(_req: any, res: any) {
  const site = process.env.SITE_URL
  if (!site) return res.status(503).send('SITE_URL is not configured')
  try {
    const products = await adminDb
      .collection('products')
      .where('published', '==', true)
      .get()
    const fixed = [
      '',
      'about',
      'products',
      'applications',
      'gallery',
      'contact',
      'estimation',
      'privacy-policy',
    ]
    const urls = fixed.map(
      (p) => `<url><loc>${site.replace(/\/$/, '')}/${p}</loc></url>`,
    )
    for (const d of products.docs) {
      const data = d.data()
      if (data.slug)
        urls.push(
          `<url><loc>${site.replace(/\/$/, '')}/products/${encodeURIComponent(data.slug)}</loc><lastmod>${data.updatedAt?.toDate?.().toISOString().slice(0, 10) ?? new Date().toISOString().slice(0, 10)}</lastmod></url>`,
        )
    }
    res
      .setHeader('Content-Type', 'application/xml; charset=utf-8')
      .setHeader(
        'Cache-Control',
        'public, s-maxage=300, stale-while-revalidate=3600',
      )
    return res
      .status(200)
      .send(
        `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
      )
  } catch {
    return res.status(500).send('Unable to build sitemap')
  }
}
