import { useEffect, useId, useState } from 'react'
import { motion } from 'framer-motion'

/** Reveals the Lastoria script font one letter at a time from left to right. */
export function Signature({
  text = 'Signature',
  color = 'currentColor',
  fontSize = 52,
  duration = 1.5,
  delay = 0,
  className = '',
  inView = false,
  once = true,
  fontUrl = '/LastoriaBoldRegular.otf',
  onComplete,
}) {
  const [glyphs, setGlyphs] = useState([])
  const [viewBox, setViewBox] = useState({ x: 0, y: 0, width: 1, height: 1 })
  const [fontReady, setFontReady] = useState(false)
  const maskId = `signature-reveal-${useId().replace(/:/g, '')}`

  useEffect(() => {
    let cancelled = false
    async function loadFont() {
      try {
        const { default: opentype } = await import('opentype.js')
        const font = await opentype.load(fontUrl)
        if (cancelled) return

        let x = 0
        const nextGlyphs = []
        const bounds = []
        for (const character of [...text]) {
          if (character === ' ') {
            x += fontSize * 0.34
            continue
          }
          const glyph = font.charToGlyph(character)
          const path = glyph.getPath(x, fontSize * 1.55, fontSize)
          const box = path.getBoundingBox()
          nextGlyphs.push({ d: path.toPathData(3), character })
          bounds.push(box)
          x += (glyph.advanceWidth ?? font.unitsPerEm) * (fontSize / font.unitsPerEm)
        }

        if (cancelled || !bounds.length) return
        const padding = fontSize * 0.2
        const minX = Math.min(...bounds.map((box) => box.x1))
        const maxX = Math.max(...bounds.map((box) => box.x2))
        const minY = Math.min(...bounds.map((box) => box.y1))
        const maxY = Math.max(...bounds.map((box) => box.y2))
        setViewBox({ x: minX - padding, y: minY - padding, width: maxX - minX + padding * 2, height: maxY - minY + padding * 2 })
        setGlyphs(nextGlyphs)
        setFontReady(true)
      } catch (error) {
        console.error('Signature font could not be loaded:', error)
      }
    }
    loadFont()
    return () => { cancelled = true }
  }, [text, fontSize, fontUrl])

  useEffect(() => {
    if (!fontReady || !onComplete) return undefined
    const timer = window.setTimeout(onComplete, duration * 1000)
    return () => window.clearTimeout(timer)
  }, [fontReady, duration, onComplete])

  const letterDuration = glyphs.length ? duration / glyphs.length : duration
  const variants = { hidden: { pathLength: 0, opacity: 0 }, visible: { pathLength: 1, opacity: 1 } }

  return (
    <motion.svg
      key={glyphs.length}
      className={`signature-svg ${className}`}
      viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
      fill="none"
      initial="hidden"
      animate={inView ? undefined : 'visible'}
      whileInView={inView ? 'visible' : undefined}
      viewport={{ once }}
      role="img"
      aria-label={text}
    >
      <defs>
        <mask
          id={maskId}
          x={viewBox.x - fontSize}
          y={viewBox.y - fontSize}
          width={viewBox.width + fontSize * 2}
          height={viewBox.height + fontSize * 2}
          maskUnits="userSpaceOnUse"
          maskContentUnits="userSpaceOnUse"
        >
          {glyphs.map(({ d, character }, index) => (
            <motion.path
              key={`mask-${index}`}
              d={d}
              stroke="white"
              strokeWidth={fontSize * 0.22}
              fill="none"
              variants={variants}
              transition={{ pathLength: { delay: delay + index * letterDuration, duration: letterDuration, ease: 'linear' }, opacity: { delay: delay + index * letterDuration, duration: 0.01 } }}
              vectorEffect="non-scaling-stroke"
              strokeLinecap="round"
              strokeLinejoin="round"
              data-letter={character}
            />
          ))}
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        {glyphs.map(({ d }, index) => <path key={`fill-${index}`} d={d} fill={color} />)}
      </g>
    </motion.svg>
  )
}
