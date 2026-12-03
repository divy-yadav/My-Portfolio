import React from 'react'

export function Preview({ project }) {
  return <div className={'preview-window preview-' + project.id}>
    <div className="window-bar" aria-hidden="true"><span/><span/><span/><i>{project.title}</i></div>
    <img className="project-thumbnail" src={project.thumbnail} alt={project.alt} draggable={false}/>
  </div>
}
