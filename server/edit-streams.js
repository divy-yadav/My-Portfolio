import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

// Serve the public edits as same-origin media, including byte ranges for seeking.
export function editStreams(channels, { maxRangeBytes = 0 } = {}) {
  const allowed = new Set(channels.map(channel => channel.id))
  let activeStreams = 0
  function install(server) {
    server.middlewares.use('/media/edits', async (req, res) => {
      const id = /^\/([\w-]+)\.mp4$/.exec(req.url)?.[1]
      if (!allowed.has(id)) return res.writeHead(404).end()
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return res.writeHead(405, { Allow: 'GET, HEAD' }).end()
      }
      let range = req.headers.range
      if (range && !/^bytes=(?:\d{1,16}-\d{0,16}|-\d{1,16})$/.test(range)) {
        return res.writeHead(400).end()
      }
      if (maxRangeBytes && req.method === 'GET') {
        const [first, last] = (range ?? 'bytes=0-').slice(6).split('-')
        if (!first) return res.writeHead(400).end()
        const start = Number(first)
        if (!Number.isSafeInteger(start + maxRangeBytes)) return res.writeHead(400).end()
        const end = Math.min(last ? Number(last) : Infinity, start + maxRangeBytes - 1)
        range = `bytes=${start}-${end}`
      }
      if (activeStreams >= 24) return res.writeHead(503, { 'Retry-After': '5' }).end()
      activeStreams++
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 15_000)
      res.on('close', () => controller.abort())
      try {
        const upstream = await fetch(
          `https://drive.usercontent.google.com/download?export=download&confirm=t&id=${id}`,
          { method: req.method, headers: range ? { Range: range } : {},
            signal: controller.signal },
        )
        clearTimeout(timeout)
        if (maxRangeBytes && req.method === 'GET' && upstream.ok && upstream.status !== 206) {
          await upstream.body?.cancel()
          return res.writeHead(502).end()
        }
        if (!upstream.ok || upstream.headers.get('content-type')?.split(';')[0] !== 'video/mp4') {
          await upstream.body?.cancel()
          if (upstream.status === 416) {
            const available = upstream.headers.get('content-range')
            if (available) res.setHeader('Content-Range', available)
            return res.writeHead(416).end()
          }
          return res.writeHead(502).end()
        }
        for (const name of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'etag', 'last-modified']) {
          const value = upstream.headers.get(name)
          if (value) res.setHeader(name, value)
        }
        res.writeHead(upstream.status)
        if (upstream.body) await pipeline(Readable.fromWeb(upstream.body), res)
        else res.end()
      } catch {
        if (!res.headersSent && !res.destroyed) res.writeHead(502).end()
        else res.destroy()
      } finally {
        clearTimeout(timeout)
        activeStreams--
      }
    })
  }
  return { name: 'portfolio-edit-streams', configureServer: install, configurePreviewServer: install }
}
