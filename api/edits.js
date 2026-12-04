import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { editStreams } from '../server/edit-streams.js'
import { channels } from '../src/video-editing/channels.js'

const app = express()
app.disable('x-powered-by')
app.set('env', 'production')
app.set('trust proxy', 1)
app.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false }))
app.use((req, res, next) => {
  const file = req.query.edit
  if (typeof file !== 'string' || !/^[\w-]+\.mp4$/.test(file)) return res.sendStatus(404)
  req.url = '/media/edits/' + file
  next()
})
editStreams(channels, { maxRangeBytes: 4 * 1024 * 1024 }).configureServer({ middlewares: app })

export default app
