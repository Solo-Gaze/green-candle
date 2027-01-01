import { useState } from 'react'
import TradeDesk, { reasonText } from './TradeDesk.jsx'
import { EMI, LOAN, cash, inr, price, tradingResult } from './engine.js'
import { BuildCandle, FirstTrade, MarkLevels, SizeTrades, SpotSigns } from './tasks.jsx'
import './trade.css'

const TASK_VIEWS = { firstTrade: FirstTrade, buildCandle: BuildCandle, markLevels: MarkLevels, sizeTrades: SizeTrades, spotSigns: SpotSigns }

/**
 * The trading app. With a `task` it runs that part of the story, without one it is free practice.
 * active: false while another app is in front.
 */
export default function TradeApp({ save, update, task, badWeek, sound, canTrade, onDone, active = true }) {
  const [tab, setTab] = useState('trade')
  const paused = tab !== 'trade' || !active
  const Task = TASK_VIEWS[task]
  const mode = { realTrades: 'real', finalTrades: 'final' }[task]
  const tabs = [['trade', 'Trade'], ['book', 'Account book'], ['money', 'Money']].filter(([k]) => k !== 'book' || save.chapter > 0)
  return (
    <div className="tradeapp">
      <nav aria-label="Trading app">
        {tabs.map(([k, name]) => <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>{name}</button>)}
      </nav>
      {/* Hidden and not removed, so a trade in progress is still there on the way back. */}
      <div className="view" key={task} hidden={tab !== 'trade'}>
        {Task ? <Task sound={sound} onDone={onDone} />
          : mode ? <TradeDesk save={save} update={update} mode={mode} badWeek={badWeek} sound={sound} paused={paused} onDone={onDone} />
          : canTrade ? <TradeDesk save={{ ...save, charts: 9000 + save.step }} mode="practice" sound={sound} paused={paused} />
          : <section className="narrow"><h2>Practice is not open yet</h2><p className="question">It opens in Chapter 3, once you can work out the size of a trade.</p></section>}
      </div>
      {tab === 'book' && <div className="view"><Journal save={save} /></div>}
      {tab === 'money' && <div className="view"><Money save={save} /></div>}
    </div>
  )
}

export function Journal({ save }) {
  const list = [...save.journal].reverse()
  if (!list.length) return <section className="narrow"><h2>Your account book</h2><p className="question">Empty for now. Every scored trade from Chapter 4 on is written here, with the reason you gave.</p></section>
  return (
    <section className="narrow">
      <h2>Your account book</h2>
      <ul className="journal">
        {list.map((t, i) => (
          <li key={list.length - i}>
            <b>{t.company}</b><span className={t.pnl >= 0 ? 'up' : 'down'}>{t.pnl > 0 ? '+' : ''}{inr(t.pnl)}</span>
            <p>{reasonText(t.reason)}. {t.qty} shares, {price(t.entry)} to {price(t.exit)}. {t.chapter === 4 ? 'Real money.' : 'Practice money.'} Score {t.score}.</p>
            {t.note && <p className="jot">“{t.note}”</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Money({ save }) {
  const paid = LOAN - save.debt
  const t = tradingResult(save)
  const real = save.journal.filter((j) => j.chapter === 4).length
  return (
    <section className="narrow">
      <h2>What is left to pay</h2>
      <p className="bigscore">{inr(save.debt)}</p>
      <div className="paidbar" role="img" aria-label={`${inr(paid)} of ${inr(LOAN)} paid`}><i style={{ width: `${(paid / LOAN) * 100}%` }} /></div>
      <p>{inr(paid)} of {inr(LOAN)} paid. The family pays {inr(EMI)} a month for 24 months. The last instalment is ₹60,000.</p>
      <h2>Your own savings</h2>
      <Ledger save={save} trading={t} count={real} />
    </section>
  )
}

export function Ledger({ save, trading = tradingResult(save), count = save.journal.filter((j) => j.chapter === 4).length }) {
  return (
    <table className="ledger">
      <tbody>
        {save.ledger.map((e, i) => <tr key={i}><th scope="row">{e.label}</th><td className={e.amount < 0 ? 'down' : ''}>{inr(e.amount)}</td></tr>)}
        {count > 0 && <tr><th scope="row">{count} real {count === 1 ? 'trade' : 'trades'}, after charges</th><td className={trading < 0 ? 'down' : 'up'}>{inr(trading)}</td></tr>}
      </tbody>
      <tfoot><tr><th scope="row">In your account</th><td>{inr(cash(save))}</td></tr></tfoot>
    </table>
  )
}
