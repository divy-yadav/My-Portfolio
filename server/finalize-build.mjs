import { readFile, writeFile } from 'node:fs/promises'
import { contentPolicy } from './content-policy.js'

const productionDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL
const configured = process.env.SITE_URL || (productionDomain && 'https://' + productionDomain)
const origin = configured ? new URL(configured).origin : null
const routes = ['', 'development', 'designing', 'content-creation', 'writing', 'video-editing']
const canonicalUrls = routes.map(page => origin + '/' + (page ? page + '.html' : ''))

for (const [index, page] of routes.entries()) {
  const file = 'dist/' + (page || 'index') + '.html'
  let html = await readFile(file, 'utf8')
  const tags = []
  if (origin) {
    tags.push(`<link rel="canonical" href="${canonicalUrls[index]}">`)
    tags.push(`<meta property="og:url" content="${canonicalUrls[index]}">`)
    html = html.replaceAll('content="/generated/share/', 'content="' + origin + '/generated/share/')
  }
  if (process.env.VERCEL_ENV === 'preview') tags.push('<meta name="robots" content="noindex">')
  if (process.env.VERCEL) {
    const policy = contentPolicy(html).replace("; frame-ancestors 'none'", '')
    tags.push(`<meta http-equiv="Content-Security-Policy" content="${policy}">`)
  }
  await writeFile(file, html.replace('<head>', '<head>\n  ' + tags.join('\n  ')))
}

if (origin) {
  await writeFile('dist/robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n')
  await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    canonicalUrls.map(url => '  <url><loc>' + url + '</loc></url>').join('\n') + '\n</urlset>\n')
}
