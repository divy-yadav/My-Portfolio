import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { RetroTv } from '../components/ui/retro-tv'
import { channels } from './channels'
import './broadcast.css'

function BroadcastRoom() {
  const [channel, setChannel] = useState(0)
  const current = channels[channel]
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const pane = list.current
    const button = pane?.children[channel] as HTMLButtonElement | undefined
    if (!pane || !button) return
    const top = button.offsetTop
    if (top < pane.scrollTop) pane.scrollTop = top
    else if (top + button.offsetHeight > pane.scrollTop + pane.clientHeight)
      pane.scrollTop = top + button.offsetHeight - pane.clientHeight
  }, [channel])
  return <main className="broadcast-page">
    <header className="broadcast-header"><a href="./index.html#selected-work">Back to selected work ←</a></header>
    <div className="broadcast-labels"><span>The broadcast room</span><span>Transition archive</span></div>
    <h1>Video Editing</h1>
    <div className="broadcast-floor">
      <nav className="channel-list" aria-label="Channel select">
        <h2>Channel select</h2>
        <div className="channel-options" ref={list}>
        {channels.map((item, index) => <button type="button" key={item.id}
          aria-pressed={channel === index} onClick={() => setChannel(index)}>
          <span>{String(index + 1).padStart(2, '0')}</span><b>{item.name}</b>
          <span aria-hidden="true">{channel === index ? '▶' : '↗'}</span>
        </button>)}
        </div>
      </nav>
      <div className="tv-bay"><RetroTv channels={channels} channel={channel} onChannelChange={setChannel}/></div>
      <aside className="channel-info" aria-label="Selected edit">
        <h2>Now playing</h2>
        <h3>{current.name}</h3>
        <p className="edit-category">MP4 · {current.size}</p>
        <a className="watch-edit" href={current.fullEdit} target="_blank" rel="noreferrer">Watch full edit <span aria-hidden="true">↗</span></a>
      </aside>
    </div>
    <footer className="broadcast-footer"><span>Cut. Colour. Create</span><span>Divy Yadav.</span></footer>
  </main>
}

createRoot(document.getElementById('broadcast')!).render(<BroadcastRoom/>)
