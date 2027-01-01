import { memo, useEffect, useMemo, useRef, useState } from 'react'
import Chart, { BigCandle } from './Chart.jsx'
import glossary from './content/glossary.json'
import lessons from './content/lessons.json'
import { makeChart } from './engine.js'
import { clock, cues, locate, timeline } from './timeline.js'
import { clip } from './voice.js'
import './video.css'

const SEEDS = { uptrend: 12, downtrend: 5, support: 21, breakout: 9 }
const SHOW = 48 // candles in a picture
const SPEEDS = [1, 1.25, 1.5]
const ICONS = {
  play: 'M7 4v16l13-8z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  prev: 'M5 5h2.5v14H5zM20 5v14L9 12z',
  next: 'M16.5 5H19v14h-2.5zM4 5l11 7-11 7z',
  captions: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM6 10v2h7v-2zM15 10v2h3v-2zM6 14v2h3v-2zM11 14v2h7v-2z',
  sound: 'M3 9v6h4l5 4.5v-15L7 9zM14.5 8v8a4.5 4.5 0 0 0 0-8zM14.5 4v2a6.3 6.3 0 0 1 0 12v2a8.3 8.3 0 0 0 0-16z',
  muted: 'M3 9v6h4l5 4.5v-15L7 9zM15.4 8.2 14 9.6l2.4 2.4-2.4 2.4 1.4 1.4 2.4-2.4 2.4 2.4 1.4-1.4-2.4-2.4 2.4-2.4-1.4-1.4-2.4 2.4z',
  lock: 'M7 10V8a5 5 0 0 1 10 0v2h1.5v10h-13V10zM9 10h6V8a3 3 0 0 0-6 0z',
}
const Icon = ({ name }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} fillRule="evenodd" /></svg>

const ramp = (t, from, to) => Math.min(Math.max((t - from) / (to - from), 0), 1)
const ease = (x) => 1 - (1 - x) ** 3

/** The candle as it forms: price leaves the open, visits both ends and settles at the close. */
function forming([o, h, l, c], t) {
  const stops = c >= o ? [o, l, h, c] : [o, h, l, c]
  const x = ramp(t, 0, 0.45) * 3
  const k = Math.min(Math.floor(x), 2)
  const now = stops[k] + (stops[k + 1] - stops[k]) * (x - k)
  const been = [...stops.slice(0, k + 1), now]
  return { o, h: Math.max(...been), l: Math.min(...been), c: now }
}

/** Candles arrive one by one on a price scale that already has room for all of them. */
function Candles({ beat, t }) {
  const { past, levels, swings, scale } = useMemo(() => {
    const chart = makeChart(SEEDS[beat.kind], { kind: beat.kind })
    const stop = chart.floor * 0.995
    const at = { last: chart.last, stop, target: chart.last + 2 * (chart.last - stop), support: chart.support, resistance: chart.resistance }
    const levels = (beat.levels ?? []).map(([label, key, color]) => ({ label, price: at[key], color }))
    const prices = [...chart.past.slice(-SHOW).flatMap((c) => [c.l, c.h]), ...levels.map((l) => l.price)]
    return { ...chart, levels, scale: [Math.min(...prices), Math.max(...prices)] }
  }, [beat])
  const shown = Math.max(Math.ceil(ramp(t, 0, beat.levels || beat.swings ? 0.5 : 0.72) * SHOW), 1)
  return (
    <Chart
      candles={past.slice(0, past.length - SHOW + shown)}
      show={shown}
      slots={52}
      height="fill"
      scale={scale}
      ind={beat.ind}
      swings={beat.swings && swings.map((s, i) => ({ ...s, text: t > 0.52 + 0.05 * i ? beat.swings[s.high ? 0 : 1] : '' }))}
      lines={t > 0.55 ? levels : []}
      label={`Example chart: ${beat.kind}`}
    />
  )
}

/** One part of a lesson, t of the way through. Everything is on screen by t = 0.75. */
function Picture({ beat, t }) {
  switch (beat.show) {
    case 'grid': {
      const filled = Math.round(ramp(t, 0, 0.4) * 100)
      return (
        <div className="squares" role="img" aria-label="One hundred squares, one of them yours">
          <div>{Array.from({ length: 100 }, (_, i) => <i key={i} className={i < filled ? (i === 37 && t > 0.5 ? 'mine' : 'on') : ''} />)}</div>
          <p><span style={{ opacity: ramp(t, 0.35, 0.42) }}>100 shares.</span> <b style={{ opacity: ramp(t, 0.5, 0.57) }}>One is yours.</b></p>
        </div>
      )
    }
    case 'flow': {
      const at = cues(beat.text, beat.nodes.map(([name]) => name))
      return (
        <ol className="boxes">
          {beat.nodes.map(([a, b], i) => <li key={a} style={{ '--in': ease(ramp(t, at[i], at[i] + 0.1)) }}><b>{a}</b><span>{b}</span></li>)}
        </ol>
      )
    }
    case 'bars': {
      const at = cues(beat.text, beat.bars.map(([name]) => name))
      return (
        <div className="meters">
          {beat.bars.map(([label, n, color], i) => (
            <div key={label}>
              <span style={{ opacity: ramp(t, at[i], at[i] + 0.05) }}>{label}</span>
              <p><i className={color} style={{ width: `${Math.max(n, 1) * ease(ramp(t, at[i], at[i] + 0.12))}%` }} /></p>
            </div>
          ))}
        </div>
      )
    }
    case 'candle': {
      const [o, h, l, c] = beat.ohlc
      return (
        <div className="forming" role="img" aria-label={`${c >= o ? 'Green' : 'Red'} candle. Open ${o}, high ${h}, low ${l}, close ${c}.`} style={{ '--late': ramp(t, 0.48, 0.72) }}>
          <BigCandle {...forming(beat.ohlc, t)} />
        </div>
      )
    }
    default:
      return <Candles beat={beat} t={t} />
  }
}

// Pictures are laid out on a canvas of about 640 by 360 and scaled to the box. On a phone the canvas is
// narrower instead, so the words keep their size, but never under 270 high. A thumbnail just shrinks.
const Frame = memo(function Frame({ beat, t, thumb }) {
  const ref = useRef(null)
  const [box, setBox] = useState(null)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setBox(e.contentRect))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  const scale = box && Math.max(Math.min(box.width / 640, box.height / 360), thumb ? 0 : Math.min(box.height / 270, 1))
  return (
    <div className="frame" ref={ref}>
      {scale > 0 && (
        <div className="canvas" style={{ width: box.width / scale, height: box.height / scale, transform: `scale(${scale})` }}>
          <Picture beat={beat} t={t} />
        </div>
      )}
    </div>
  )
})

/** The picture that stands for the whole lesson. */
const cover = ({ beats }) => beats.find((b) => b.ind) ?? beats.find((b) => b.show !== 'flow')

export function VideoPlayer({ lesson, settings, onDone, doneLabel = 'Finish lesson', doneHint }) {
  const { parts, total } = useMemo(() => timeline(lesson.beats, clip), [lesson])
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [muted, setMuted] = useState(!settings.voice)
  const [captions, setCaptions] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [jumps, setJumps] = useState(0)
  const [broken, setBroken] = useState([])
  const [still] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const root = useRef(null)
  const audio = useRef(null)
  const now = useRef(0)

  const { n, t } = locate(parts, time)
  const beat = lesson.beats[n]
  const voice = broken.includes(parts[n].voice?.url) ? null : parts[n].voice
  const ended = time >= total
  const voiced = parts.some((p) => p.voice) // without a recording the words are always on screen, and there is nothing to mute
  const poster = !playing && time < 0.5

  // Line the recording up with the clock whenever the part, the position or play and pause change.
  useEffect(() => {
    const el = audio.current
    const from = now.current - parts[n].start
    if (voice && el.getAttribute('src') !== voice.url) el.src = voice.url
    el.playbackRate = speed // a new source puts this back to 1
    // play() starts a finished recording again, so the short gap after it must run without it.
    if (!voice || !playing || from >= Math.min(voice.seconds, el.duration || Infinity)) return el.pause()
    if (Math.abs(el.currentTime - from) > 0.25) el.currentTime = from
    el.play().catch((e) => e.name === 'NotAllowedError' && setPlaying(false))
  }, [n, voice, playing, speed, jumps, parts])

  // The recording is the clock while it plays. Without one, real time is.
  useEffect(() => {
    if (!playing) return
    let frame
    let last = performance.now()
    let heard
    let stuck = 0
    const tick = () => {
      const passed = (performance.now() - last) / 1000
      last += passed * 1000
      const el = audio.current
      let next = now.current + passed * speed
      if (voice && !el.paused && !el.ended) {
        next = parts[n].start + el.currentTime
        stuck = el.currentTime === heard ? stuck + passed : 0
        heard = el.currentTime
        if (stuck > 3) setBroken((b) => [...b, voice.url])
      }
      now.current = Math.min(next, total)
      setTime(now.current)
      if (now.current === total) setPlaying(false)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, n, voice, speed, parts, total])

  useEffect(() => {
    const url = parts[n + 1]?.voice?.url
    if (url) new Audio(url) // starts loading the next part
  }, [n, parts])

  useEffect(() => {
    const el = audio.current
    const hide = () => document.hidden && setPlaying(false)
    document.addEventListener('visibilitychange', hide)
    root.current.focus({ preventScroll: true })
    return () => {
      document.removeEventListener('visibilitychange', hide)
      el.pause()
    }
  }, [])

  const seek = (to) => {
    now.current = Math.min(Math.max(to, 0), total)
    setTime(now.current)
    setJumps(jumps + 1)
  }
  const toggle = () => {
    if (ended) seek(0)
    setPlaying(!playing)
  }
  // The pressed button goes away here, so the focus moves to the player and its keys keep working.
  const watch = () => {
    toggle()
    root.current.focus({ preventScroll: true })
  }
  const keys = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'k' || (e.key === ' ' && e.target.tagName !== 'BUTTON')) toggle()
    else if (e.key === 'ArrowLeft') seek(time - 5)
    else if (e.key === 'ArrowRight') seek(time + 5)
    else return
    e.preventDefault()
  }

  return (
    <section className="videoapp player" ref={root} tabIndex={-1} aria-label={`Video: ${lesson.title}`} onKeyDown={keys}>
      <audio ref={audio} muted={muted} onError={(e) => { const url = e.currentTarget.getAttribute('src'); setBroken((b) => [...b, url]) }} />
      <div className="about"><h2>{lesson.title}</h2><p>Part {n + 1} of {parts.length}</p></div>
      <div className="theatre">
        <div className={poster ? 'stage poster' : 'stage'} onClick={watch}>
          <Frame beat={poster ? cover(lesson) : beat} t={poster || still ? 1 : t} />
          {!playing && !ended && <button className="bigplay" aria-label="Play video"><Icon name="play" /></button>}
        </div>
      </div>
      {(captions || !voiced) && <p className="subs" aria-live={muted || !voiced ? 'polite' : 'off'}>{beat.text}</p>}
      <div className="bar">
        <div className="scrub">
          <span>{clock(time)}</span>
          <div>
            {parts.map((p, i) => <i key={p.start} style={{ left: `${(p.start / total) * 100}%`, width: `${(p.seconds / total) * 100}%` }}><b style={{ width: `${i < n ? 100 : i === n ? t * 100 : 0}%` }} /></i>)}
            <input type="range" min="0" max={total} step="any" value={time} onChange={(e) => seek(+e.target.value)} aria-label="Position in the video" aria-valuetext={`${clock(time)} of ${clock(total)}`} />
          </div>
          <span>{clock(total)}</span>
        </div>
        <div className="keys">
          <button aria-label="Previous part" onClick={() => seek(parts[Math.max(n - 1, 0)].start)}><Icon name="prev" /></button>
          <button aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}><Icon name={playing ? 'pause' : 'play'} /></button>
          <button aria-label="Next part" onClick={() => seek(parts[n + 1]?.start ?? total)}><Icon name="next" /></button>
        </div>
        <div className="keys">
          <button aria-label={`Speed ${speed}x`} onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}>{speed}x</button>
          {voiced && <button aria-label="Captions" aria-pressed={captions} onClick={() => setCaptions(!captions)}><Icon name="captions" /></button>}
          {voiced && <button aria-label={muted ? 'Unmute' : 'Mute'} onClick={() => setMuted(!muted)}><Icon name={muted ? 'muted' : 'sound'} /></button>}
        </div>
        <div className="finish">
          {doneHint && <p>{doneHint}</p>}
          {ended && <button className="quiet" onClick={watch}>Watch again</button>}
          <button className={ended ? 'main' : 'quiet'} onClick={onDone}>{doneLabel}</button>
        </div>
      </div>
    </section>
  )
}

function Words({ save }) {
  const terms = glossary.filter((g) => g.chapter <= save.chapter).flatMap((g) => g.terms)
  if (!terms.length) return <p className="none">Words appear here as you learn them, starting in Chapter 1.</p>
  return <dl className="wordlist">{terms.map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}</dl>
}

export default function VideoApp({ save, settings, passed, lesson, onDone }) {
  const [view, setView] = useState('Videos')
  const [watching, setWatching] = useState(null)
  const last = useRef(null)
  if (lesson) return <VideoPlayer key={lesson.id} lesson={lesson} settings={settings} onDone={onDone} />
  if (watching) return <VideoPlayer lesson={watching} settings={settings} doneLabel="Back to videos" onDone={() => setWatching(null)} />
  return (
    <section className="videoapp library">
      <div className="tabs">{['Videos', 'Words'].map((v) => <button key={v} aria-pressed={v === view} onClick={() => setView(v)}>{v}</button>)}</div>
      {view === 'Words' ? <Words save={save} /> : (
        <ul className="videos">
          {lessons.map((l) => {
            const open = passed((s) => s.lesson === l.id)
            return (
              <li key={l.id} className={open ? '' : 'locked'}>
                <div className="thumb" aria-hidden="true"><Frame beat={cover(l)} t={1} thumb />{!open && <Icon name="lock" />}</div>
                <button disabled={!open} autoFocus={last.current === l} onClick={() => { last.current = l; setWatching(l) }}>
                  <b>{l.title}</b>
                  <span>{open ? `Chapter ${l.chapter}` : `Opens in Chapter ${l.chapter}`}</span>
                  <span>{clock(timeline(l.beats, clip).total)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
