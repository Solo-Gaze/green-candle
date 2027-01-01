import { useCallback, useEffect, useRef, useState } from 'react'
import Desktop, { appFor } from './Desktop.jsx'
import Portrait from './Portrait.jsx'
import Room from './Room.jsx'
import { Journal, Ledger, Money } from './TradeApp.jsx'
import { Choices } from './TradeDesk.jsx'
import lessons from './content/lessons.json'
import story from './content/story.json'
import { LOAN, advance, cash, choose, discipline, fill, inr, newGame, replay, shown, tradeAverage } from './engine.js'
import { play, setMusic } from './sound.js'
import { TASKS } from './tasks.jsx'

const { chapters, endings, finalCard } = story
const SAVE = 'green-candle-save'
const SETTINGS = 'green-candle-settings-2'

const read = (key) => {
  try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
}
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); return true } catch { return false }
}
const readSave = () => {
  const s = read(SAVE)
  return s?.version === 1 && chapters[s.chapter]?.steps[s.step] ? s : null
}

const chapterName = (n) => (n === 0 ? 'Prologue' : n === 7 ? 'Ending' : `Chapter ${n}`)

export default function App() {
  const [save, setSave] = useState(readSave)
  const [screen, setScreen] = useState('start')
  const [settings, setSettings] = useState(() => ({ sound: true, music: false, voice: true, ...read(SETTINGS) }))
  const [stored, setStored] = useState(true)

  useEffect(() => { if (save) setStored(write(SAVE, save)) }, [save])
  useEffect(() => { write(SETTINGS, settings) }, [settings])
  const sound = useCallback((name) => play(name, settings), [settings])

  const go = (next) => {
    sound('click')
    if (settings.music) setMusic(true)
    setScreen(next)
  }
  const debt = save?.debt ?? LOAN
  if (screen === 'settings') return <Settings debt={debt} settings={settings} set={setSettings} onBack={() => setScreen('start')} />
  if (screen === 'setup') return <Setup debt={debt} hasSave={!!save} onBack={() => setScreen('start')} onStart={(name, child) => { setSave(newGame(name, child, 1 + Math.floor(Math.random() * 1e6))); go('play') }} />
  if (screen === 'play' && save)
    return <Play save={save} setSave={setSave} settings={settings} setSettings={setSettings} sound={sound} stored={stored} onMenu={() => setScreen('start')} onNew={() => setScreen('setup')} />
  return (
    <div className="start">
      <Room debt={debt} monthsLeft={24 - (save ? chapters[save.chapter].month : 0)} focus="candle" />
      <div className="cover">
        <h1>Green Candle</h1>
        <p>A family owes ₹3,00,000. You are 19, you teach tuition classes, and someone says there is money in the stock market.</p>
        <div className="row">
          {save && <button className="main" onClick={() => go('play')}>Continue, {chapterName(save.chapter).toLowerCase()}</button>}
          <button className={save ? 'quiet' : 'main'} onClick={() => go('setup')}>New game</button>
          <button className="quiet" onClick={() => go('settings')}>Settings</button>
        </div>
        <small>For education only, not financial advice. The companies and prices are made up. The voice in the videos is AI-generated.</small>
      </div>
    </div>
  )
}

function Setup({ debt, hasSave, onBack, onStart }) {
  const [name, setName] = useState('')
  const [child, setChild] = useState('')
  const ok = name.trim() && child
  return (
    <div className="plain">
      <Room debt={debt} monthsLeft={24} focus="none" />
      <form onSubmit={(e) => { e.preventDefault(); if (ok) onStart(name.trim(), child) }}>
        <h1>Who are you?</h1>
        <label>Your name<input id="player-name" value={name} maxLength={20} autoComplete="off" onChange={(e) => setName(e.target.value)} /></label>
        <fieldset className="who">
          <legend>You are the family's</legend>
          {['daughter', 'son'].map((c) => (
            <label key={c}><input type="radio" name="child" value={c} checked={child === c} onChange={() => setChild(c)} /><Portrait who={c} mood={child === c ? 'happy' : 'neutral'} /><b>{c === 'son' ? 'Son' : 'Daughter'}</b></label>
          ))}
        </fieldset>
        {hasSave && <p className="note bad">Starting a new game replaces your saved one.</p>}
        <div className="row"><button className="main" disabled={!ok}>Start the story</button><button type="button" className="quiet" onClick={onBack}>Back</button></div>
      </form>
    </div>
  )
}

function Toggles({ settings, set }) {
  const flip = (k) => () => {
    const next = { ...settings, [k]: !settings[k] }
    if (k === 'music') setMusic(next.music)
    set(next)
  }
  return (
    <div className="toggles">
      {[['voice', 'Voice in videos'], ['sound', 'Sound effects'], ['music', 'Music']].map(([k, name]) => (
        <label key={k}><input type="checkbox" id={`set-${k}`} checked={settings[k]} onChange={flip(k)} />{name}</label>
      ))}
    </div>
  )
}

function Settings({ debt, settings, set, onBack }) {
  return (
    <div className="plain"><Room debt={debt} monthsLeft={24} focus="none" /><div className="card">
      <h1>Settings</h1>
      <Toggles settings={settings} set={set} />
      <p className="soft">Your game saves by itself in this browser. It will not follow you to another device.</p>
      <button className="main" onClick={onBack}>Done</button>
    </div></div>
  )
}

const ICONS = {
  computer: 'M3 4h18v12H3zM9 20h6M12 16v4',
  phone: 'M7 2h10v20H7zM11 18h2',
  book: 'M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2zM9 3v18M12 8h4',
  letter: 'M3 5h18v14H3zM3 6l9 7 9-7',
  menu: 'M4 6h16M4 12h16M4 18h16',
}
const Icon = ({ k }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={ICONS[k]} /></svg>

function Play({ save, setSave, settings, setSettings, sound, stored, onMenu, onNew }) {
  const [panel, setPanel] = useState(null) // phone, book, letter, menu
  const [desk, setDesk] = useState(null) // null in the room, else { app } at the computer
  const chapter = chapters[save.chapter]
  const step = chapter.steps[save.step]
  const at = `${save.chapter}.${save.step}`

  const passed = (test) => chapters.some((c, ci) => c.steps.some((s, si) => (ci < save.chapter || (ci === save.chapter && si < save.step)) && shown(s, save.flags) && test(s)))
  const next = () => { setDesk(null); sound('click'); setSave((s) => advance(s, chapters)) }
  const pick = (o) => { sound('click'); setSave((s) => choose(s, o, chapters)) }

  const heard = useRef(null)
  useEffect(() => {
    if (heard.current === at) return
    heard.current = at
    if (step.sound) sound(step.sound)
  }, [at, step, sound])

  if (step.end) return <Ending save={save} onReplay={() => setSave(replay)} onNew={onNew} onMenu={onMenu} />

  const job = appFor(step)
  const sit = (app) => { sound('click'); setDesk({ app }) }
  const open = (what) => (what === 'computer' ? sit(null) : setPanel(what))
  return (
    <div className="play">
      <Room debt={save.debt} monthsLeft={24 - chapter.month} onOpen={open} book={save.chapter > 0} focus={desk || step.title ? 'none' : 'desk'} glow={job ? 'computer' : step.phone ? 'phone' : step.letter ? 'letter' : undefined} />
      {desk && <Desktop key={at} save={save} update={setSave} settings={settings} sound={sound} passed={passed} step={step} start={desk.app} onDone={next} onClose={() => setDesk(null)} />}
      {!desk && <nav className="hud" aria-label="Your desk">
        <p><b>{chapterName(save.chapter)}</b><span>{inr(save.debt)} to pay{chapter.month < 24 ? ` in ${24 - chapter.month} months` : ' this month'}</span><span>{inr(cash(save))} saved</span></p>
        {[['computer', 'Computer'], ['phone', 'Phone'], ['book', 'Account book'], ['letter', 'Debt'], ['menu', 'Menu']].filter(([k]) => k !== 'book' || save.chapter > 0).map(([k, name]) => (
          <button key={k} onClick={() => open(k)}><Icon k={k} /><span>{name}</span></button>
        ))}
      </nav>}
      {!stored && <p className="warn">This browser is not letting the game save. Keep this tab open to finish.</p>}
      {!desk && <Talk key={at} save={save} step={step} job={job} onNext={next} onPick={pick} onWork={() => sit(job)} />}
      {panel && <Panel kind={panel} save={save} settings={settings} setSettings={setSettings} onClose={() => setPanel(null)} onMenu={onMenu} />}
    </div>
  )
}

const personOf = (who, save) => (who === 'me' ? save.child : who)
const nameOf = (who, save) => ({ me: save.name, Ravi: 'Ravi Uncle' })[who] ?? who

function Speaker({ step, save }) {
  if (!step?.who) return null
  const face = <Portrait who={personOf(step.who, save)} mood={step.mood} />
  return <div className={`speaker${step.phone ? ' onphone' : ''}`}>{face}</div>
}

function Talk({ save, step, job, onNext, onPick, onWork }) {
  const steps = chapters[save.chapter].steps
  if (step.title)
    return (
      <div className="titlecard">
        <p>{chapterName(save.chapter)}</p>
        <h1>{chapters[save.chapter].title}</h1>
        <button className="main" autoFocus onClick={onNext}>Begin</button>
      </div>
    )
  // While choosing or about to start a task, keep the line that led here in view.
  const before = steps.slice(0, save.step).filter((s) => s.say && shown(s, save.flags)).at(-1)
  const line = step.say ? step : step.choice ? before : null
  const lesson = step.lesson && lessons.find((l) => l.id === step.lesson)
  return (
      <div className={`talk${line?.letter ? ' letter' : ''}`}>
        <Speaker step={line ?? before} save={save} />
        <p className="name">{line?.who ? nameOf(line.who, save) : job ? 'At the desk' : line?.letter ? 'The bank' : ''}{line?.phone && <small>by message</small>}</p>
        <div className="words" aria-live="polite">
          {line && <p className={line.who || line.letter ? '' : 'scene'}>{fill(line.say, save)}</p>}
          {lesson && <p><b>Lesson: {lesson.title}</b><br />About {Math.max(1, Math.round(lesson.beats.reduce((n, b) => n + b.text.split(' ').length, 0) / 110))} minute{lesson.beats.reduce((n, b) => n + b.text.split(' ').length, 0) > 165 ? 's' : ''}.</p>}
          {step.quiz && <p><b>Quiz: {chapters[save.chapter].title}</b><br />Five questions. Three right answers open the next chapter.</p>}
          {step.task && <p><b>{TASKS[step.task].title}</b><br />{TASKS[step.task].say}</p>}
          {step.choice && <Choices options={step.choice} onPick={onPick} />}
          {job && <button className="main" autoFocus onClick={onWork}>{lesson ? 'Start lesson' : step.quiz ? 'Start quiz' : 'Start'}</button>}
          {step.say && <button className="main" autoFocus onClick={onNext}>Next</button>}
        </div>
      </div>
  )
}

function Panel({ kind, save, settings, setSettings, onClose, onMenu }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.showModal()
  }, [])
  const title = { phone: 'Phone', book: 'Account book', letter: 'Debt tracker', menu: 'Menu' }[kind]
  return (
    <dialog ref={ref} className={`panel ${kind}`} aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div>
        <button className="quiet shut" onClick={() => ref.current.close()}>Close</button>
        {kind === 'phone' && <Messages save={save} />}
        {kind === 'book' && <Journal save={save} />}
        {kind === 'letter' && <Money save={save} />}
        {kind === 'menu' && (
          <section className="narrow">
            <h2>Menu</h2>
            <Toggles settings={settings} set={setSettings} />
            <p className="soft">Your game saves after every scene and trade, in this browser.</p>
            <button className="main" onClick={onMenu}>Leave to the start screen</button>
          </section>
        )}
      </div>
    </dialog>
  )
}

function Messages({ save }) {
  const list = chapters
    .flatMap((c, ci) => c.steps.map((s, si) => ({ ...s, ci, si })))
    .filter((s) => s.phone && shown(s, save.flags) && (s.ci < save.chapter || (s.ci === save.chapter && s.si <= save.step)))
  return (
    <section className="messages">
      <h2>Messages</h2>
      {list.length === 0 && <p>No messages yet.</p>}
      {list.map((m) => <p key={`${m.ci}.${m.si}`} className={m.who === 'me' ? 'mine' : ''}><b>{m.who === 'me' ? 'You, to Vicky' : nameOf(m.who, save)}</b>{fill(m.say, save)}</p>)}
    </section>
  )
}

function Ending({ save, onReplay, onNew, onMenu }) {
  const kind = save.flags.ending
  const e = endings[kind]
  return (
    <div className={`ending ${kind}`}>
      <Room debt={save.debt} monthsLeft={0} focus="candle" />
      <div className="endcard">
        <h1>{e.title}</h1>
        <p className="question">{e.text}</p>
        <div className="two">
          <div><h2>Where the money came from</h2><Ledger save={save} /></div>
          <div>
            <h2>Your discipline: {discipline(save)} out of 100</h2>
            <div className="bars">
              <div><span>How you traded: {Math.round(tradeAverage(save))}, counts for 70%</span><i className="up" style={{ width: `${tradeAverage(save)}%` }} /></div>
              <div><span>What you chose: {save.story}, counts for 30%</span><i className="ink" style={{ width: `${save.story}%` }} /></div>
            </div>
            <p className="finalcard">{finalCard}</p>
          </div>
        </div>
        <div className="row">
          {kind === 'low' && save.checkpoint && <button className="main" onClick={onReplay}>Replay from Chapter 3</button>}
          <button className={kind === 'low' ? 'quiet' : 'main'} onClick={onNew}>New game</button>
          <button className="quiet" onClick={onMenu}>Start screen</button>
        </div>
      </div>
    </div>
  )
}
