import { useEffect, useRef, useState } from 'react'
import Chart from './Chart.jsx'
import {
  CHARGE, KIND_TEXT, PRACTICE_CAPITAL, TRADES_NEEDED, cash, exitOn, inr, limitBuyFill, makeChart, practiceCash, price, riskBudget, riskOf, scoreTrade, sizeFor,
} from './engine.js'

const COMPANIES = ['Nila Lamps', 'Kaveri Looms', 'Sahyadri Bricks', 'Periyar Pumps', 'Konkan Kettles', 'Vembanad Boats', 'Monsoon Umbrellas', 'Jackfruit Mobile', 'Banyan Books', 'Peacock Paints', 'Malabar Foods', 'Coconut Coir Works']
const REASONS = [['uptrend', 'Dip in an uptrend'], ['support', 'Bounce from support'], ['breakout', 'Breakout above resistance'], ['gut', 'It just feels right']]
export const reasonText = (r) => REASONS.find(([k]) => k === r)?.[1]
/** The last price, large, with the change since the candle before. */
export function LastPrice({ candles }) {
  const [before, last] = candles.slice(-2).map((c) => c.c)
  const change = last - before
  const sign = change > 0 ? '+' : change < 0 ? '−' : ''
  return (
    <p className="lastprice">
      <b>{price(last)}</b>
      <span className={change < 0 ? 'down' : 'up'}>{sign}{price(Math.abs(change))} ({sign}{Math.abs((change / before) * 100).toFixed(2)}%)</span>
    </p>
  )
}

const EMPTY = { reason: '', note: '', type: 'market', limit: '', stop: '', target: '', qty: '' }
const LIMIT_WAIT = 8

export function Choices({ options, onPick }) {
  // Next was where an answer now is, so ignore the second click of a double-click.
  const [since] = useState(() => performance.now())
  return <div className="answers">{options.map((o) => <button key={o.label} onClick={() => performance.now() - since > 400 && onPick(o)}>{o.label}</button>)}</div>
}

/** mode: 'real' (Chapter 4, story money), 'final' (Chapter 6, practice money) or 'practice' (never scored). `paused` holds the candles still. */
export default function TradeDesk({ save, update, mode, badWeek, sound, paused, onDone }) {
  const chapter = { real: 4, final: 6 }[mode]
  const mine = save.journal.filter((t) => t.chapter === chapter)
  const need = TRADES_NEEDED[chapter]
  const capital = mode === 'real' ? cash(save) : mode === 'final' ? practiceCash(save) : PRACTICE_CAPITAL

  const load = (count) => {
    const fall = mode === 'final' && mine.length >= 3 && !save.flags.badWeek
    const seed = save.seed * 1009 + count * 7919 + (chapter ?? 0) * 104729
    return { ...makeChart(seed, fall ? { kind: ['uptrend', 'support', 'breakout'][count % 3], fall } : {}), company: COMPANIES[(save.seed + count) % COMPANIES.length], count }
  }
  const [chart, setChart] = useState(() => load(save.charts))
  const [f, setF] = useState(EMPTY)
  const [aim, setAim] = useState('stop')
  const [ind, setInd] = useState({ ma: false, vol: false, rsi: false, macd: false })
  const [pos, setPos] = useState(null)
  const [n, setN] = useState(0) // future candles shown
  const [phase, setPhase] = useState('plan') // plan, wait, live, unfilled, result
  const [playing, setPlaying] = useState(true)
  const [result, setResult] = useState(null)
  const [tip, setTip] = useState('')
  const [after, setAfter] = useState(null)

  const candles = [...chart.past, ...chart.future.slice(0, n)]
  const last = candles.at(-1).c
  const num = (s) => (s.trim() === '' || !Number.isFinite(Number(s)) ? null : Number(s))
  const entry = f.type === 'limit' ? num(f.limit) : chart.last
  const stop = num(f.stop)
  const target = num(f.target)
  const qty = num(f.qty)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const problem =
    (!f.reason && 'Choose a reason first.') ||
    (f.type === 'limit' && !(entry > 0 && entry < chart.last) && `Set a limit price below ${price(chart.last)}.`) ||
    (f.stop && !(stop > 0 && stop < entry) && 'The stop must be below your entry.') ||
    (f.target && !(target > entry) && 'The target must be above your entry.') ||
    (!(Number.isInteger(qty) && qty > 0) && 'Enter how many shares to buy.') ||
    (qty * entry > capital && `That costs ${inr(qty * entry)}. You have ${inr(capital)}.`)
  const room = entry && stop && stop < entry ? Math.min(sizeFor(capital, entry, stop), Math.floor(capital / entry)) : null

  const fresh = (count) => {
    setChart(load(count))
    setF(EMPTY)
    setAim('stop')
    setPos(null)
    setN(0)
    setPhase('plan')
    setPlaying(true)
    setResult(null)
  }
  const nextCount = () => (mode === 'practice' ? chart.count + 1 : save.charts)

  const buy = (e) => {
    e.preventDefault()
    if (problem) return setTip(problem)
    setTip('')
    setPos({ reason: f.reason, note: f.note.trim(), qty, entry, stop, target, firstStop: stop, capital, widened: false })
    setPhase(f.type === 'limit' ? 'wait' : 'live')
    // Count the chart as used now, so leaving the desk can't bring it back.
    if (mode !== 'practice') update((s) => ({ ...s, charts: chart.count + 1 }))
    if (f.type === 'market') sound('filled')
  }
  const skip = () => {
    const count = chart.count + 1
    if (mode !== 'practice') update((s) => ({ ...s, charts: count }))
    setTip(chart.kind === 'downtrend' ? 'Good skip. That one was in a downtrend.' : `Skipped. That one showed ${KIND_TEXT[chart.kind]}.`)
    fresh(count)
  }

  const finish = (p, exit, why, close) => {
    const t = {
      chapter, company: chart.company, kind: chart.kind, reason: p.reason, note: p.note, capital: p.capital, qty: p.qty, entry: p.entry,
      firstStop: p.firstStop, target: p.target, exit, why, widened: p.widened, early: why === 'sold' && close >= chart.floor,
      pnl: Math.round((exit - p.entry) * p.qty - CHARGE),
    }
    const scored = scoreTrade(t)
    t.score = scored.score
    setResult({ ...t, checks: scored.checks })
    setPhase('result')
    sound(t.pnl > 0 ? 'filled' : 'stop')
    if (mode !== 'practice') update((s) => ({ ...s, journal: [...s.journal, t] }))
  }

  const step = () => {
    const c = chart.future[n]
    setN(n + 1)
    if (phase === 'wait') {
      const fill = limitBuyFill(pos.entry, c)
      if (!fill) return n + 1 >= LIMIT_WAIT && setPhase('unfilled')
      const p = { ...pos, entry: fill }
      setPos(p)
      sound('filled')
      if (p.stop && c.l <= p.stop) return finish(p, p.stop, 'stop', c.c)
      return setPhase('live')
    }
    const out = exitOn(c, pos)
    if (out) finish(pos, out.price, out.why, c.c)
    else if (n + 1 === chart.future.length) finish(pos, c.c, 'time', c.c)
  }
  const moving = phase === 'live' || phase === 'wait'
  const top = useRef(null)
  useEffect(() => {
    if (phase !== 'result') top.current?.scrollIntoView({ block: 'start' }) // on a phone the chart is above the form
  }, [phase])
  useEffect(() => {
    if (!moving || !playing || paused) return
    const id = setTimeout(step, 550)
    return () => clearTimeout(id)
  })

  const tap = (p) => {
    setF({ ...f, [aim]: p.toFixed(2) })
    if (aim === 'stop') setAim('target')
  }

  const badNow = mode === 'final' && !save.flags.badWeek && mine.length >= 3 && mine.slice(-3).every((t) => t.pnl < 0)
  const showBadWeek = () => {
    setResult({ ...result, seen: true })
  }
  const decide = (kind) => {
    const o = badWeek[kind]
    update((s) => ({
      ...s,
      story: Math.max(0, Math.min(100, s.story + o.story)),
      flags: { ...s.flags, badWeek: kind },
      journal: kind === 'chase' ? s.journal.filter((t) => t.chapter !== 6) : s.journal,
    }))
    setAfter(o.after)
  }
  if (after || (badNow && phase === 'result' && result.seen)) {
    return (
      <section className="narrow">
        <h2>A bad week</h2>
        <p className="question">{after ?? badWeek.say}</p>
        {after ? (
          <button className="main" autoFocus onClick={() => { setAfter(null); fresh(nextCount()) }}>Next chart</button>
        ) : (
          <Choices options={[badWeek.break, badWeek.chase]} onPick={(o) => decide(o === badWeek.break ? 'break' : 'chase')} />
        )}
      </section>
    )
  }

  const shownPos = pos ?? { entry, stop: stop < entry ? stop : null, target: target > entry ? target : null }
  const lines = [
    shownPos.target && { price: shownPos.target, label: 'Target', color: 'up' },
    (pos || f.type === 'limit') && shownPos.entry && { price: shownPos.entry, label: phase === 'wait' || !pos ? 'Limit order' : 'Entry', color: 'ink' },
    shownPos.stop && { price: shownPos.stop, label: 'Stop-loss', color: 'down' },
  ].filter(Boolean)
  const open = pos && phase === 'live' ? (last - pos.entry) * pos.qty : 0
  const finished = need && mine.length >= need
  const avg = mine.length ? Math.round(mine.reduce((a, t) => a + t.score, 0) / mine.length) : null

  if (finished && !badNow && phase === 'plan')
    return <section className="narrow"><h2>All {need} trades done</h2><p className="question">Average score {avg}.</p><button className="main" onClick={onDone}>Finish</button></section>

  const risk = qty > 0 && entry > 0 ? riskOf({ qty, entry, stop }) : null
  return (
    <section className="desk" ref={top}>
      <div className="market">
        <div className="deskhead">
          <div>
            <h2>{chart.company}</h2>
            <p className="soft">
              {mode === 'practice' ? 'Practice, not scored' : `Trade ${Math.min(mine.length + (phase === 'result' ? 0 : 1), need)} of ${need}`}
              {avg !== null && `, average score ${avg}`}
            </p>
          </div>
          <LastPrice candles={candles} />
          {/* The price is already large beside this, so here it is only read aloud. */}
          <p className="soft money">{mode === 'real' ? 'Your money' : 'Practice money'}: <b>{inr(pos?.capital ?? capital)}</b><span className="unseen">. Last price {price(last)}</span></p>
        </div>
        <Chart candles={candles} show={phase === 'plan' ? 48 : 60} slots={phase === 'plan' ? 52 : 62} height="fill" lines={lines} ind={ind} onPrice={phase === 'plan' ? tap : undefined} label={`${chart.company} price chart`} />
        <div className="tools">
          <div className="chips" role="group" aria-label="Indicators">
            {[['ma', 'Moving average'], ['rsi', 'RSI'], ['macd', 'MACD'], ['vol', 'Volume']].map(([k, name]) => (
              <button key={k} aria-pressed={ind[k]} onClick={() => setInd({ ...ind, [k]: !ind[k] })}>{name}</button>
            ))}
          </div>
          {phase === 'plan' && <p className="soft">Tap the chart to set the {aim === 'limit' ? 'limit price' : aim}.</p>}
        </div>
      </div>

      <div className="ticket">
        {phase === 'plan' && (
          <form onSubmit={buy} noValidate>
            <div className="parts">
              <div className="part">
                <fieldset>
                  <legend>Why this trade?</legend>
                  {REASONS.map(([k, name]) => (
                    <label key={k} className="pick"><input type="radio" name="reason" value={k} checked={f.reason === k} onChange={set('reason')} />{name}</label>
                  ))}
                </fieldset>
                <label>Note for your account book (optional)<input id="t-note" value={f.note} maxLength={140} onChange={set('note')} /></label>
              </div>
              <div className="part">
                <div className="chips either" role="group" aria-label="Order type">
                  {['market', 'limit'].map((k) => <button type="button" key={k} aria-pressed={f.type === k} onClick={() => { setF({ ...f, type: k }); setAim(k === 'limit' ? 'limit' : 'stop') }}>{k === 'market' ? 'Market order' : 'Limit order'}</button>)}
                </div>
                <div className="fields">
                  {f.type === 'limit' && <label className={aim === 'limit' ? 'aim' : ''}>Limit price<input id="t-limit" inputMode="decimal" value={f.limit} onFocus={() => setAim('limit')} onChange={set('limit')} /></label>}
                  <label className={aim === 'stop' ? 'aim' : ''}>Stop-loss<input id="t-stop" inputMode="decimal" value={f.stop} onFocus={() => setAim('stop')} onChange={set('stop')} /></label>
                  <label className={aim === 'target' ? 'aim' : ''}>Target<input id="t-target" inputMode="decimal" value={f.target} onFocus={() => setAim('target')} onChange={set('target')} /></label>
                  <label>Shares<input id="t-qty" inputMode="numeric" value={f.qty} onChange={set('qty')} /></label>
                </div>
                {room !== null && <button type="button" className="quiet" onClick={() => setF({ ...f, qty: String(Math.max(room, 1)) })}>1% at this stop is {room} shares. Use {Math.max(room, 1)}</button>}
              </div>
            </div>
            <div className="commit">
              <p className={`note ${risk === null ? '' : risk <= riskBudget(capital) + 0.01 ? 'good' : 'bad'}`}>
                {risk !== null && `${stop ? 'At risk' : 'No stop, so at risk'}: ${inr(risk)}. `}1% of your money is {inr(riskBudget(capital))}.
                {risk !== null && stop && target > entry ? ` Possible gain: ${inr((target - entry) * qty)}.` : ''}
              </p>
              {tip && <p className="note" role="status">{tip}</p>}
              <div className="row"><button className="main">Buy</button><button type="button" className="quiet" onClick={skip}>Skip this chart</button></div>
            </div>
          </form>
        )}

        {moving && (
          <>
            <h3>{phase === 'wait' ? `Waiting to buy at ${price(pos.entry)}` : `Holding ${pos.qty} shares`}</h3>
            {phase === 'live' && <p className={`bigscore ${open >= 0 ? 'up' : 'down'}`}>{open >= 0 ? '+' : ''}{inr(open)}</p>}
            <div className="row">
              <button className="main" onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
              {!playing && <button className="quiet" onClick={step}>Next candle</button>}
            </div>
            {phase === 'live' && (
              <div className="stack">
                <button className="quiet" onClick={() => finish(pos, last, 'sold', last)}>Sell now</button>
                {pos.stop && <button className="quiet" onClick={() => setPos({ ...pos, stop: Math.round((pos.stop - (pos.entry - pos.firstStop) * 0.5) * 100) / 100, widened: true })}>Move stop further away</button>}
                {/* Last, because it comes and goes with the price and must not push the others around. */}
                {pos.stop && last > pos.entry && pos.stop < pos.entry && <button className="quiet" onClick={() => setPos({ ...pos, stop: pos.entry })}>Raise stop to your entry</button>}
              </div>
            )}
          </>
        )}

        {phase === 'unfilled' && (
          <>
            <h3>Your limit order did not fill</h3>
            <p>Price never came down to {price(pos.entry)}. You missed the trade and lost nothing.</p>
            <button className="main" autoFocus onClick={skip}>Next chart</button>
          </>
        )}

        {phase === 'result' && (
          <div className="result" aria-live="polite">
            <div className="parts">
              <h3>{{ stop: 'Stop hit', target: 'Target hit', sold: 'You sold', time: 'Out of time, closed at the last price' }[result.why]}</h3>
              <p><b className={result.pnl >= 0 ? 'up' : 'down'}>{result.pnl > 0 ? '+' : ''}{inr(result.pnl)}</b> after the {inr(CHARGE)} charge.</p>
              <p className="bigscore">{result.score}<small> out of 100 for the decision</small></p>
              <ul className="checks">
                {result.checks.map((c) => <li key={c.label} className={c.got === c.max ? 'ok' : 'miss'}><b>{c.label}</b><span>{c.got}/{c.max}</span><p>{c.note}</p></li>)}
              </ul>
            </div>
            <div className="commit">
              {finished && !badNow ? (
                <button className="main" autoFocus onClick={onDone}>Finish</button>
              ) : (
                <button className="main" autoFocus onClick={() => (badNow ? showBadWeek() : fresh(nextCount()))}>Next chart</button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
