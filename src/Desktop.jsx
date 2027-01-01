import { useEffect, useRef, useState } from 'react'
import Quiz from './Quiz.jsx'
import TradeApp from './TradeApp.jsx'
import VideoApp from './VideoApp.jsx'
import lessons from './content/lessons.json'
import quizzes from './content/quizzes.json'
import story from './content/story.json'
import { TASKS } from './tasks.jsx'

/** Which of the two apps a story step is done in, if it is done on the computer at all. */
export const appFor = (step) => (step.task ? 'trade' : step.lesson || step.quiz ? 'video' : null)

const APPS = { trade: 'Trading', video: 'Videos' }

const Tile = ({ app }) => (
  <svg viewBox="0 0 64 64" className={`tile ${app}`} aria-hidden="true">
    <rect x="1" y="1" width="62" height="62" />
    {app === 'trade' ? <path d="M12 35h10v12H12zM16 30h2v22h-2zM27 25h10v16H27zM31 20h2v28h-2zM42 15h10v14H42zM46 10h2v26h-2z" /> : <path d="M24 18h4v2h4v2h4v2h4v2h4v2h4v4h-4v2h-4v2h-4v2h-4v2h-4v2h-4z" />}
  </svg>
)

/** The computer: two apps, over the room gone out of focus. */
export default function Desktop({ save, update, settings, sound, passed, step, start, onDone, onClose }) {
  const [app, setApp] = useState(start)
  const [traded, setTraded] = useState(start === 'trade')
  const main = useRef(null)
  const jobApp = appFor(step)
  const chapter = story.chapters[save.chapter]
  const open = (k) => { sound('click'); if (k === 'trade') setTraded(true); setApp(k) }
  useEffect(() => { if (!main.current.contains(document.activeElement)) main.current.focus() }, [app])

  const title = app === jobApp ? (step.task ? TASKS[step.task].title : step.quiz ? 'Quiz' : 'Videos') : APPS[app]
  return (
    <div className="monitor" role="dialog" aria-modal="true" aria-label="Computer">
      {!app && (
        <div className="home" ref={main} tabIndex={-1}>
          {Object.entries(APPS).map(([k, name]) => (
            <button key={k} onClick={() => open(k)}><Tile app={k} /><b>{name}</b>{k === jobApp && <span>Your next step is here</span>}</button>
          ))}
        </div>
      )}
      <section className="screen" hidden={!app}>
        <header><h1>{title}</h1><button onClick={() => setApp(null)}>Close</button></header>
        <main ref={app ? main : undefined} tabIndex={-1}>
          {/* Kept in place while hidden, so a trade in progress survives a look at the videos. */}
          {traded && (
            <div hidden={app !== 'trade'}>
              <TradeApp save={save} update={update} task={step.task} badWeek={story.badWeek} sound={sound} active={app === 'trade'} canTrade={passed((s) => s.task === 'sizeTrades')} onDone={onDone} />
            </div>
          )}
          {app === 'video' && (step.quiz
            ? <div className="pad"><Quiz questions={quizzes[step.quiz]} chapterTitle={chapter.title} sound={sound} onDone={onDone} /></div>
            : <VideoApp save={save} settings={settings} passed={passed} lesson={lessons.find((l) => l.id === step.lesson)} onDone={onDone} />)}
        </main>
      </section>
      <nav className="dock" aria-label="Apps">
        {app && Object.entries(APPS).map(([k, name]) => <button key={k} aria-pressed={app === k} onClick={() => open(k)}><Tile app={k} /><span>{name}</span></button>)}
        <button onClick={onClose}>Back to the room</button>
      </nav>
    </div>
  )
}
