import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

export function FlippingWordSwap({
  word1,
  word2,
  word3,
  word4,
  words,
  duration = 400,
  stagger = 44,
  className = '',
  toClassName = '',
  style = {},
  toStyle = {},
  interval = 3200,
}) {
  const choices = words?.length ? words : [word1, word2, word3, word4].filter(Boolean)
  const [index, setIndex] = useState(0)
  const current = choices[index] || ''

  useEffect(() => {
    if (choices.length < 2) return undefined
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % choices.length), interval)
    return () => window.clearInterval(timer)
  }, [choices.length, interval])

  const advance = () => setIndex((value) => (value + 1) % choices.length)
  const itemStyle = { ...style, ...toStyle }
  return <button
    type="button"
    className={`flip-word-button ${className} ${toClassName}`}
    style={itemStyle}
    onClick={advance}
    aria-label={`Role: ${current}. Show next role.`}
  >
    <span className="flip-word-window" aria-live="polite" aria-atomic="true">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={`${index}-${current}`}
          className="flip-word-line"
          initial="hidden"
          animate="visible"
          exit="exit"
          variants={{ hidden: {}, visible: {}, exit: {} }}
          aria-hidden="true"
        >
          {[...current].map((character, characterIndex) => (
            <motion.span
              key={`${character}-${characterIndex}`}
              className="flip-word-character"
              initial={{ rotateX: -42, y: 8, opacity: 0 }}
              animate={{ rotateX: 0, y: 0, opacity: 1 }}
              exit={{ rotateX: 32, y: -6, opacity: 0, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
              transition={{ duration: duration / 1000, delay: characterIndex * stagger / 1000, ease: [0.2, 0.75, 0.25, 1] }}
              style={{ display: character === ' ' ? 'inline-block' : undefined, width: character === ' ' ? '0.28em' : undefined }}
            >{character === ' ' ? '\u00a0' : character}</motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </span>
  </button>
}

