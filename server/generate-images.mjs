import { mkdir, readdir, stat } from 'node:fs/promises'
import sharp from 'sharp'

async function render(source, target, width, height, fit) {
  const existing = await stat(target).catch(() => null)
  if (existing && existing.mtimeMs >= (await stat(source)).mtimeMs) return
  await sharp(source).rotate().resize(width, height, { fit, withoutEnlargement: true }).webp({ quality: 83 }).toFile(target)
}

await mkdir('public/generated/gallery', { recursive: true })
await mkdir('public/generated/share', { recursive: true })
for (const file of await readdir('designing section')) {
  if (/\.(png|jpe?g)$/i.test(file)) await render('designing section/' + file, 'public/generated/gallery/' + file + '.webp', 512, 512, 'inside')
}
const frames = { index: 'Hero Section', development: 'Development Section', designing: 'Designing Section', writing: 'Writing Section', 'video-editing': 'Video Editing Section', 'content-creation': 'Content Creation' }
for (const [page, frame] of Object.entries(frames)) {
  await render('assets/img/designs/' + frame + '.png', 'public/generated/share/' + page + '.webp', 1200, 630, 'cover')
}
