import React, { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { useReducedMotion } from 'framer-motion'
import { Skiper47 } from '../components/ui/skiper47'
import { projects } from './projects'
import { Preview } from './Preview'
import './development.css'

function Development() {
  const [active, setActive] = useState(0)
  const slider = useRef(null)
  const preview = useRef(null)
  const reducedMotion = useReducedMotion()
  const project = projects[active]
  const number = n => String(n).padStart(2, '0')
  const openPreview = () => preview.current.showModal()
  return <main className="lab">
    <header className="lab-header"><a href="./index.html#selected-work">Back to selected work ←</a></header>
    <section className="showcase" aria-labelledby="lab-heading">
      <div className="lab-captions"><span>The digital lab</span><span>Build. Break. Repeat.</span></div>
      <h1 id="lab-heading">DEVELOPMENT</h1>
      <div className="carousel-space" onKeyDown={event => {
        if (event.key === 'ArrowLeft') slider.current?.slidePrev()
        if (event.key === 'ArrowRight') slider.current?.slideNext()
      }}>
        <Skiper47 items={projects} onReady={instance => { slider.current = instance }} onChange={setActive}
          onPreview={openPreview} renderItem={item => <Preview project={item}/>} reducedMotion={reducedMotion}/>
        <div className="deck-controls">
          <button onClick={() => slider.current?.slidePrev()}>← Previous project</button>
          <output aria-live="polite">{number(active+1)} / {number(projects.length)}</output>
          <button onClick={() => slider.current?.slideNext()}>Next project →</button>
        </div>
      </div>
    </section>
    <section className="project-info" aria-label="Selected project details">
      <div className="project-summary"><small>{number(active+1)} / {project.category}</small>
        <h2>{project.title}</h2><p>{project.description}</p></div>
      <div className="project-tech"><small>02 / Technologies</small>
        <ul>{project.tags.map(tag => <li key={tag}>{tag}</li>)}</ul></div>
      <div className="project-actions"><small>03 / Explore</small>
        <a className="source-action" href={project.source}>GitHub / {project.id === 'cold-storage' ? 'Prototype' : 'Source code'} <span aria-hidden="true">↗</span></a>
      </div>
    </section>
    <footer className="lab-footer"><span>Still making</span><span>Divy Yadav.</span></footer>
    <dialog ref={preview} className="preview-dialog" aria-label={project.title + ' project preview'}
      onClick={event => { if (event.target === event.currentTarget) preview.current.close() }}>
      <div><button autoFocus onClick={() => preview.current.close()}>Close preview ×</button>
        <Preview project={project}/></div>
    </dialog>
  </main>
}

createRoot(document.getElementById('development')).render(<Development/>)
