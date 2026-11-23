import React from 'react'
import { createRoot } from 'react-dom/client'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Signature } from '@/components/ui/signature'
import '@fontsource/bebas-neue/latin-400.css'
import './styles.css'

const Spiral3DSlider = React.lazy(() => import('@/components/ui/spiral-3d-slider').then((module) => ({ default: module.Spiral3DSlider })))
const VectorWordmark = React.lazy(() => import('@/components/ui/vector-wordmark-bg').then((module) => ({ default: module.default })))
const SPIRAL_REVEAL_STEP = 1
const SPIRAL_HOLD_STEPS = 7
const PAGE_SCROLL_STEP = SPIRAL_REVEAL_STEP + SPIRAL_HOLD_STEPS + 1
const spiralSlides = [
  { src: '/images/gallery/Divy2.JPG', alt: 'Divy Yadav portrait, second gallery image' },
  { src: '/images/gallery/Divy1.jpeg', alt: 'Divy Yadav at an event' },
  { src: '/images/gallery/Divy3.jpg', alt: 'Divy Yadav portrait, third gallery image' },
  { src: '/images/gallery/Divy4.jpg', alt: 'Divy Yadav portrait, fourth gallery image' },
  { src: '/images/gallery/Divy5.JPG', alt: 'Divy Yadav portrait, fifth gallery image' },
  { src: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900&h=1200&q=85&auto=format&fit=crop', alt: 'Sculptural architecture in warm light' },
  { src: 'https://images.unsplash.com/photo-1514906689926-25ba6dcb584b?w=900&h=1200&q=85&auto=format&fit=crop', alt: 'Abstract interior study' },
  { src: 'https://images.unsplash.com/photo-1568557412756-7d219873dd11?w=900&h=1200&q=85&auto=format&fit=crop', alt: 'A mountain landscape' },
  { src: 'https://images.unsplash.com/photo-1581892805885-73bdd91beff0?w=900&h=1200&q=85&auto=format&fit=crop', alt: 'A quiet architectural scene' },
  { src: 'https://images.unsplash.com/photo-1482938289607-e9573fc25ebb?w=900&h=1200&q=85&auto=format&fit=crop', alt: 'A flowing river through a landscape' },
  { src: 'https://images.unsplash.com/photo-1610846202780-b4d9837371ea?w=900&h=1200&q=85&auto=format&fit=crop', alt: 'Portrait in a dark studio' },
  { src: 'https://images.unsplash.com/photo-1527630941-4a229fd674ab?w=900&h=1200&q=85&auto=format&fit=crop', alt: 'A saturated red motion study' },
]

function Loader({ onDone }) {
  const [phase, setPhase] = React.useState('write')
  const [destination, setDestination] = React.useState({ x: 0, y: 0, scale: 0.15 })
  const signatureRef = React.useRef(null)
  const reduceMotion = useReducedMotion()

  const handleAnimationComplete = () => {
    if (phase === 'zoom') {
      const signature = signatureRef.current
      const wordmark = document.querySelector('.wordmark')
      if (!signature || !wordmark) {
        onDone()
        return
      }

      const signatureBounds = signature.getBoundingClientRect()
      const wordmarkBounds = wordmark.getBoundingClientRect()
      const scale = Math.min(0.32, Math.max(0.1, wordmarkBounds.width / signature.offsetWidth))
      setDestination({
        x: wordmarkBounds.left + wordmarkBounds.width / 2 - (signatureBounds.left + signatureBounds.width / 2),
        y: wordmarkBounds.top + wordmarkBounds.height / 2 - (signatureBounds.top + signatureBounds.height / 2),
        scale,
      })
      setPhase('travel')
    } else if (phase === 'travel') {
      onDone()
    }
  }
  return <motion.div
    className="loader"
    initial={{ opacity: 1 }}
    exit={{ opacity: 0, transition: { duration: 0.38, ease: [0.76, 0, 0.24, 1] } }}
  >
    <motion.div
      ref={signatureRef}
      className="signature-zoom"
      initial={{ scale: 1 }}
      animate={phase === 'write'
        ? { x: 0, y: 0, scale: 1 }
        : phase === 'zoom'
          ? { x: 0, y: 0, scale: 1.2 }
          : destination}
      transition={{ duration: phase === 'zoom' ? 2 : phase === 'travel' ? (reduceMotion ? 0.01 : 1.2) : 0, ease: [0.22, 1, 0.36, 1] }}
      onAnimationComplete={handleAnimationComplete}
    >
      <Signature text="Divy Yadav" color="#000000" fontSize={52} duration={2} onComplete={() => setPhase('zoom')} />
    </motion.div>
  </motion.div>
}

function App() {
  const [loading, setLoading] = React.useState(true)
  const [heroStep, setHeroStep] = React.useState(0)
  const heroRef = React.useRef(null)
  const heroStepRef = React.useRef(0)
  const wheelGestureRef = React.useRef({ lastAt: 0, direction: 0, captured: false })
  const reduceMotion = useReducedMotion()
  const finishLoading = React.useCallback(() => setLoading(false), [])

  React.useEffect(() => {
    if (loading) return undefined

    const handleWheel = (event) => {
      const hero = heroRef.current
      if (!hero || event.deltaY === 0) return

      const bounds = hero.getBoundingClientRect()
      const heroIsPinned = Math.abs(bounds.top) <= 10
      if (!heroIsPinned) return

      const now = performance.now()
      const direction = Math.sign(event.deltaY)
      const gesture = wheelGestureRef.current
      const isNewGesture = now - gesture.lastAt > 220 || direction !== gesture.direction

      if (isNewGesture) {
        gesture.lastAt = now
        gesture.direction = direction

        if (direction > 0) {
          const nextStep = Math.min(heroStepRef.current + 1, PAGE_SCROLL_STEP)
          heroStepRef.current = nextStep
          setHeroStep(nextStep)
          gesture.captured = nextStep < PAGE_SCROLL_STEP
        } else if (heroStepRef.current > 0) {
          const nextStep = heroStepRef.current - 1
          heroStepRef.current = nextStep
          setHeroStep(nextStep)
          gesture.captured = true
        } else {
          gesture.captured = false
        }
      }

      if (gesture.captured) event.preventDefault()
    }

    window.addEventListener('wheel', handleWheel, { capture: true, passive: false })
    return () => window.removeEventListener('wheel', handleWheel, true)
  }, [loading])

  return <>
    <AnimatePresence>{loading && <Loader key="signature-intro" onDone={finishLoading} />}</AnimatePresence>
    <main className="portfolio-shell">
      <header className="site-nav-wrap">
      <a className={`wordmark${loading ? ' wordmark-loading' : ''}`} href="#top" aria-label="Divy Yadav home">
        <span className="wordmark-signature"><Signature text="Divy Yadav" color="#000000" fontSize={52} duration={0} /></span>
      </a>
        <nav className="nav-glass" aria-label="Main navigation">
          <a href="#about">About Me</a>
          <a href="#work">Work</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <section className="hero" id="top" ref={heroRef}>
        <motion.div
          className="hero-spiral"
          initial={false}
          animate={{ opacity: 0.8 }}
          transition={{ duration: 0 }}
          aria-hidden={heroStep < SPIRAL_REVEAL_STEP}
        >
          <React.Suspense fallback={<div className="spiral-loading" />}>
            <Spiral3DSlider
              items={spiralSlides}
              initialIndex={1}
              controlledProgress={1 + Math.max(0, heroStep - SPIRAL_REVEAL_STEP) * 1.35}
              revealed={heroStep >= SPIRAL_REVEAL_STEP}
              autoRotate={false}
              radius={390}
              cardWidth={320}
              cardAspectRatio={1.85}
              className="hero-spiral-stage"
              ariaLabel="Divy's creative image spiral"
            />
          </React.Suspense>
        </motion.div>
        <div className="hero-copy">
          <motion.h3
            initial={reduceMotion ? false : { opacity: 0, x: -52 }}
            animate={loading && !reduceMotion ? { opacity: 0, x: -52 } : { opacity: 1, x: 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.85, delay: reduceMotion ? 0 : 0.12, ease: [0.16, 1, 0.3, 1] }}
          >A Collection Of</motion.h3>
          <motion.h1
            initial={reduceMotion ? false : { opacity: 0, x: 52 }}
            animate={loading && !reduceMotion ? { opacity: 0, x: 52 } : { opacity: 1, x: 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.9, delay: reduceMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
          >Everything I Am</motion.h1>
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, x: 52 }}
            animate={loading && !reduceMotion ? { opacity: 0, x: 52 } : { opacity: 1, x: 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.9, delay: reduceMotion ? 0 : 0.34, ease: [0.16, 1, 0.3, 1] }}
          >A developer by logic, a creator by instinct, and a curious mind trying to make sense of everything in between. This is a little glimpse into the things I've built, the moments I've lived, and the person I'm becoming.</motion.p>
        </div>
        <div className="hero-bottom-left">
          <p>Designer. Video Editor. Poet. Content Creator.</p>
        </div>
        <div className="hero-bottom-right" aria-hidden="true">
          Scroll for More
        </div>
      </section>

      <section className="about-section content-section" id="about">
        <div className="about-code-bg" aria-hidden="true">
          <React.Suspense fallback={null}>
            <VectorWordmark
              text="DIVY YADAV"
              background="#000000"
              textColor="#ffffff"
              shade="#ffffff"
              accent="#ffffff"
              reach={250}
              speed={32}
              handles={{ labels: false }}
              font={{ fontFamily: 'DM Sans, sans-serif', fontWeight: 800, fontSize: '190px', lineHeight: '1em', letterSpacing: '-0.04em' }}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', minWidth: 0, minHeight: 0, pointerEvents: 'none' }}
            />
          </React.Suspense>
        </div>
        <div className="about-content-layer">
          <div className="about-layout">
            <div className="about-introduction">
              <h2>About<br />Me.</h2>
              <p className="about-biography">I'm Divy Yadav, a developer, designer, writer and creator with an endless curiosity for the world around me. I love building things, exploring ideas and expressing myself through technology, art and storytelling. From writing poetry and developing digital products to leading teams and capturing little moments, I've always found myself drawn to more than just one thing.</p>
            </div>
            <aside className="about-thought">
              <p className="thought-label">A THOUGHT I KEEP COMING BACK TO</p>
              <blockquote>
                <p>I don't want to spend my life becoming just one thing.</p>
                <p>There is too much to learn, too much to create, and too much of the world left to discover.</p>
                <p><strong>Not there yet. Becoming.</strong></p>
              </blockquote>
              <cite>— Divy Yadav</cite>
            </aside>
          </div>
        </div>
      </section>

      <section className="work-section content-section" id="work">
        <div className="section-meta"><span>WORK / IN PROGRESS</span><span>02 / 03</span></div>
        <div className="work-heading"><h2>Different hats,<br /><i>different worlds.</i></h2><p>A growing mix of words, visuals, and experiments. I’m adding project stories as they’re ready.</p></div>
        <div className="work-categories">
          <article className="work-category category-words"><span>WORDS</span><h3>Editing<br />& poetry</h3><div className="category-mark">Aa</div></article>
          <article className="work-category category-visuals"><span>VISUALS</span><h3>Design<br />& images</h3><div className="category-mark"><i /></div></article>
          <article className="work-category category-digital"><span>DIGITAL</span><h3>Content<br />& experiments</h3><div className="category-mark pixel-mark">▟<br />▙ ▟</div></article>
        </div>
      </section>

      <section className="contact-section content-section" id="contact">
        <div className="section-meta"><span>CONTACT</span><span>03 / 03</span></div>
        <div className="contact-content"><span className="contact-script">Have a thought?</span><h2>Let’s make<br /><em>something.</em></h2><a className="contact-button" href="mailto:">SAY HELLO <span>↗</span></a><p>Add your email address to the contact link when you’re ready.</p></div>
        <footer className="site-footer"><span>DIVY YADAV</span><a href="#top">BACK TO TOP ↑</a></footer>
      </section>
    </main>
  </>
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>)
