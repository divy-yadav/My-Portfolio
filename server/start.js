import express from 'express'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
import { editStreams } from './edit-streams.js'
import { channels } from '../src/video-editing/channels.js'

const app = express()
editStreams(channels).configureServer({ middlewares: app })
const dist = resolve('dist')
const pages = new Set(['index','designing','writing','development','video-editing','content-creation'])
app.get(['/', '/:page.html'], async (req, res, next) => {
  const page = req.params.page || 'index'
  if (!pages.has(page)) return next()
  const html = await readFile(resolve(dist, page + '.html'), 'utf8')
  const base = process.env.SITE_URL
  res.type('html').send(base ? html.replaceAll('content="/generated/share/', 'content="' + new URL(base).origin + '/generated/share/') : html)
})
app.use(express.static(dist))
app.listen(Number(process.env.PORT || 4173), process.env.HOST || '0.0.0.0')
