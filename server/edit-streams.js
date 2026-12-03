import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

// Serve the public edits as same-origin media, including byte ranges for seeking.
export function editStreams(channels) {
  const allowed = new Set(channels.map(channel => channel.id))
  function install(server) {
    server.middlewares.use('/media/edits', async (req, res) => {
      const id = /^\/([\w-]+)\.mp4$/.exec(req.url)?.[1]
      if (!allowed.has(id)) return res.writeHead(404).end()
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return res.writeHead(405, { Allow: 'GET, HEAD' }).end()
      }
      const controller = new AbortController()
      res.on('close', () => controller.abort())
      try {
        const upstream = await fetch(
          `https://drive.usercontent.google.com/download?export=download&confirm=t&id=${id}`,
          { method: req.method, headers: req.headers.range ? { Range: req.headers.range } : {},
            signal: controller.signal },
        )
        if (!upstream.ok || !upstream.headers.get('content-type')?.startsWith('video/')) {
          await upstream.body?.cancel()
          return res.writeHead(upstream.status === 416 ? 416 : 502).end()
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
      }
    })
  }
  return { name: 'portfolio-edit-streams', configureServer: install, configurePreviewServer: install }
}
