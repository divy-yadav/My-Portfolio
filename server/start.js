import express from 'express'
import { contentPolicy } from './content-policy.js'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
import { rateLimit } from 'express-rate-limit'
import { editStreams } from './edit-streams.js'
import { channels } from '../src/video-editing/channels.js'

const app = express()
app.set('env', 'production')
app.disable('x-powered-by')
const trustedProxies = process.env.TRUST_PROXY?.trim()
if (trustedProxies) app.set('trust proxy', trustedProxies)
const port = Number(process.env.PORT || 4173)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be between 1 and 65535')
const siteUrl = process.env.SITE_URL ? new URL(process.env.SITE_URL) : null
if (siteUrl && (
  !['https:', 'http:'].includes(siteUrl.protocol) || siteUrl.username || siteUrl.password ||
  siteUrl.pathname !== '/' || siteUrl.search || siteUrl.hash
)) throw new Error('SITE_URL must be an HTTP(S) origin without credentials or a path')

const defaultPolicy = contentPolicy()
app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy': defaultPolicy,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  })
  if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000')
  next()
})
app.use('/media/edits', rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
}))
editStreams(channels).configureServer({ middlewares: app })
const dist = resolve('dist')
const pages = ['index', 'designing', 'writing', 'development', 'video-editing', 'content-creation']
for (const page of pages) {
  const source = await readFile(resolve(dist, page + '.html'), 'utf8')
  const html = siteUrl
    ? source.replaceAll('content="/generated/share/', 'content="' + siteUrl.origin + '/generated/share/')
    : source
  const policy = contentPolicy(html)
  app.get(page === 'index' ? ['/', '/index.html'] : '/' + page + '.html', (_req, res) => {
    res.set('Content-Security-Policy', policy).type('html').send(html)
  })
}
app.use(express.static(dist, { dotfiles: 'ignore', index: false }))
app.use((_req, res) => res.status(404).type('text').send('Not found.'))
app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error)
  console.error('Request failed', error.code ?? error.name)
  res.status(500).type('text').send('The request could not be completed.')
})
app.listen(port, process.env.HOST || '0.0.0.0')
