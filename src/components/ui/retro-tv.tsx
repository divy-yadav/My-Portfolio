// Adapted from VenusUI Retro TV (MIT), https://venusui.com/r/retro-tv.json.
import { useEffect, useId, useRef, useState, type RefObject } from 'react'

export interface TvChannel {
  name: string
  preview: string
  stream: string
}

type SoundPreference = { muted: boolean; volume: number }

function ChannelPlayer({source, title, sound}: {source: TvChannel; title: string; sound: RefObject<SoundPreference>}) {
  const [usePreview, setUsePreview] = useState(false)
  const [needsSoundGesture, setNeedsSoundGesture] = useState(false)
  const player = useRef<HTMLVideoElement>(null)
  const policyMuted = useRef(false)

  useEffect(() => {
    const video = player.current
    if (!video) return
    let active = true
    video.muted = sound.current.muted
    video.volume = sound.current.volume
    video.play().catch(error => {
      if (!active || error.name !== 'NotAllowedError' || video.muted) return
      policyMuted.current = true
      video.muted = true
      setNeedsSoundGesture(true)
      void video.play().catch(() => {}) // Native controls remain usable if playback is blocked.
    })
    return () => { active = false }
  }, [sound])

  if (usePreview) return <iframe src={source.preview} title={title}
    allow="autoplay; fullscreen; encrypted-media" allowFullScreen/>
  return <>
    <video ref={player} src={source.stream} aria-label={title} playsInline controls
      onVolumeChange={({currentTarget: video}) => {
        sound.current.volume = video.volume
        if (policyMuted.current && video.muted) return
        policyMuted.current = false
        sound.current.muted = video.muted
        setNeedsSoundGesture(false)
      }}
      onError={() => setUsePreview(true)}/>
    {needsSoundGesture && <button type="button" className="crt-enable-sound" onClick={() => {
      const video = player.current
      if (!video) return
      video.muted = false
      if (!video.volume) video.volume = 1
      void video.play().catch(() => {})
    }}>Enable sound</button>}
  </>
}

interface RetroTvProps {
  channels: TvChannel[]
  channel: number
  onChannelChange: (index: number) => void
}

export function RetroTv({channels, channel, onChannelChange}: RetroTvProps) {
  const [on, setOn] = useState(true)
  const [tuning, setTuning] = useState(false)
  const previous = useRef(channel)
  const sound = useRef<SoundPreference>({ muted: false, volume: 1 })
  const noise = 'static-' + useId().replace(/[^a-z0-9]/gi, '')
  const current = channels[channel]
  const tune = (step: number) => onChannelChange((channel + step + channels.length) % channels.length)

  useEffect(() => {
    if (previous.current === channel) return
    previous.current = channel
    setTuning(true)
    const timer = setTimeout(() => setTuning(false), 420)
    return () => clearTimeout(timer)
  }, [channel])

  return <div className="retro-set" data-slot="retro-tv" data-power={on ? 'on' : 'off'}>
    <svg width="0" height="0" className="filter-def" aria-hidden="true">
      <filter id={noise}>
        <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="1" seed="1">
          {tuning && <animate attributeName="seed" values="1;5;9;3;7;2;8" dur=".35s" repeatCount="indefinite"/>}
        </feTurbulence>
        <feColorMatrix type="saturate" values="0"/>
      </filter>
    </svg>
    <div className="crt-bezel">
      <div className="crt-picture" inert={!on}>
        {on && <ChannelPlayer key={current.stream} source={current} sound={sound}
          title={current.name + ', channel ' + (channel + 1)}/>}
        <span className="crt-glass" aria-hidden="true"/>
        <span className="crt-id" aria-live="polite">CH {String(channel + 1).padStart(2, '0')}</span>
        {tuning && on && <span className="crt-static" aria-hidden="true" style={{filter:'url(#' + noise + ')'}}/>}
      </div>
    </div>
    <div className="crt-panel">
      <button className="crt-knob" type="button" role="slider" title="Change channel"
        aria-label="Channel" aria-valuemin={1} aria-valuemax={channels.length} aria-valuenow={channel + 1}
        aria-valuetext={String(channel + 1) + ': ' + current.name} onClick={() => tune(1)}
        onKeyDown={event => {
          if (['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','Home','End'].includes(event.key)) {
            event.preventDefault()
            if (event.key === 'Home') onChannelChange(0)
            else if (event.key === 'End') onChannelChange(channels.length - 1)
            else tune(event.key === 'ArrowUp' || event.key === 'ArrowRight' ? 1 : -1)
          }
        }} style={{rotate:channel / channels.length * 360 + 'deg'}}><span/></button>
      <span className="speaker-grille" aria-hidden="true"/>
      <button className="crt-power" type="button" role="switch" aria-label="TV power"
        aria-checked={on} title="TV power" onClick={() => setOn(!on)}><span/></button>
    </div>
  </div>
}
