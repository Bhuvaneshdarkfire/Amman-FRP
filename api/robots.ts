export default function handler(_req: any, res: any) {
  const site = process.env.SITE_URL
  if (!site) return res.status(503).send('SITE_URL not configured')
  res
    .setHeader('Content-Type', 'text/plain; charset=utf-8')
    .setHeader('Cache-Control', 'public, max-age=3600')
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production')
    return res.status(200).send('User-agent: *\nDisallow: /\n')
  return res
    .status(200)
    .send(
      `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${site.replace(/\/$/, '')}/sitemap.xml\n`,
    )
}
