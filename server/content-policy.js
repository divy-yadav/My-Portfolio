import { createHash } from 'node:crypto'

export function contentPolicy(html = '') {
  const scripts = Array.from(html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))
    .map(([, script]) => script.replace(/\r\n?/g, '\n'))
    .filter(script => script.trim())
    .map(script => "'sha256-" + createHash('sha256').update(script).digest('base64') + "'")
  return [
    "default-src 'self'",
    "script-src 'self' " + scripts.join(' '),
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://api.fontshare.com",
    "font-src 'self' https://fonts.gstatic.com https://cdn.fontshare.com",
    "img-src 'self' data: blob:",
    "frame-src https://drive.google.com",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join('; ')
}
