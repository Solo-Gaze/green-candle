import { useMemo, useState } from 'react'
import { PASS_MARK, rng } from './engine.js'

export default function Quiz({ questions, chapterTitle, sound, onDone }) {
  const [attempt, setAttempt] = useState(0)
  const [n, setN] = useState(0)
  const [picked, setPicked] = useState(null)
  const [wrong, setWrong] = useState([])

  // The right answer comes first in the content file, so shuffle for display.
  const order = useMemo(() => {
    const r = rng(attempt * 97 + questions.length + Math.floor(Math.random() * 1e6))
    return questions.map((q) => q.a.map((text, i) => ({ text, right: i === 0, k: r() })).sort((a, b) => a.k - b.k))
  }, [attempt, questions])

  if (n === questions.length) {
    const score = Math.round(((questions.length - wrong.length) / questions.length) * 100)
    const pass = score >= PASS_MARK
    return (
      <section className="quiz">
        <h2>{pass ? 'Quiz passed' : 'Not yet'}</h2>
        <p className="bigscore">{questions.length - wrong.length} of {questions.length} right</p>
        {wrong.length > 0 && (
          <>
            <p>Look at these again:</p>
            <ul className="revise">{wrong.map((i) => <li key={i}><b>{questions[i].q} {questions[i].a[0]}</b><span>{questions[i].why}</span></li>)}</ul>
          </>
        )}
        {pass ? (
          <button className="main" autoFocus onClick={onDone}>Continue the story</button>
        ) : (
          <button className="main" autoFocus onClick={() => { setAttempt(attempt + 1); setN(0); setWrong([]); setPicked(null) }}>Try the quiz again</button>
        )}
      </section>
    )
  }

  const q = questions[n]
  const pick = (i) => {
    if (picked !== null) return
    setPicked(i)
    sound(order[n][i].right ? 'filled' : 'stop')
    if (!order[n][i].right) setWrong([...wrong, n])
  }
  return (
    <section className="quiz">
      <h2>Quiz: {chapterTitle}</h2>
      <p className="soft">Question {n + 1} of {questions.length}. You need 3 right to go on.</p>
      <p className="question" id="question">{q.q}</p>
      <div className="answers" role="group" aria-labelledby="question">
        {order[n].map((a, i) => (
          <button key={a.text} onClick={() => pick(i)} aria-disabled={picked !== null} className={picked === null ? '' : a.right ? 'right' : i === picked ? 'wrong' : 'off'}>
            {a.text}{picked !== null && a.right && <em>Right answer</em>}{picked === i && !a.right && <em>Your answer</em>}
          </button>
        ))}
      </div>
      <div aria-live="polite">{picked !== null && <p className="why">{q.why}</p>}</div>
      {picked !== null && <button className="main" autoFocus onClick={() => { setN(n + 1); setPicked(null) }}>{n + 1 === questions.length ? 'See result' : 'Next question'}</button>}
    </section>
  )
}
