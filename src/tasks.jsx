import { useMemo, useRef, useState } from 'react'
import Chart, { BigCandle } from './Chart.jsx'
import { LastPrice } from './TradeDesk.jsx'
import { driftUp, inr, limitSellFill, makeChart, price, rng, sizeFor } from './engine.js'

export const TASKS = {
  firstTrade: { title: 'Your first practice trade', say: 'Buy 5 shares of Malabar Foods, then sell them.' },
  buildCandle: { title: 'Build a candle', say: 'Turn four prices into a candle. Two rounds.' },
  markLevels: { title: 'Mark support and resistance', say: 'Three charts. Put a line where price keeps turning.' },
  sizeTrades: { title: 'Work out the size', say: 'Three trades. How many shares can you buy and still risk only 1%?' },
  realTrades: { title: 'Ten real trades', say: 'Your own savings. Risk 1% or less on each trade.' },
  spotSigns: { title: 'Find the warning signs', say: 'There are five in the app. Some things on the screen are harmless.' },
  finalTrades: { title: 'Twenty trades on unseen charts', say: 'Practice money. Ravi marks the plan, not the profit.' },
}

function Note({ good, children }) {
  return <p className={`note ${good === undefined ? '' : good ? 'good' : 'bad'}`} role="status">{children}</p>
}

export function FirstTrade({ sound, onDone }) {
  const r = useRef(rng(2024))
  const [candles, setCandles] = useState(() => makeChart(33, { kind: 'uptrend' }).past)
  const [buy, setBuy] = useState(null)
  const [limit, setLimit] = useState('')
  const [order, setOrder] = useState(null)
  const [sold, setSold] = useState(null)
  const last = candles.at(-1).c
  const max = Math.floor(last * 1.02)
  const min = Math.ceil(last * 1.001)
  const value = Number(limit)
  const ok = value > last && value <= max

  const next = () => {
    const c = driftUp(r.current, last)
    setCandles([...candles, c])
    const fill = order && limitSellFill(order, c)
    if (fill) {
      setSold(fill)
      setOrder(null)
      sound('filled')
    }
  }
  const lines = [buy && { price: buy, label: 'You bought here', color: 'ink' }, order && { price: order, label: 'Your limit order', color: 'up' }].filter(Boolean)
  return (
    <section className="desk">
      <div className="market">
        <div className="deskhead">
          <div><h2>Malabar Foods</h2><p className="soft">Made-up company, practice money<span className="unseen">. Last price {price(last)}</span></p></div>
          <LastPrice candles={candles} />
        </div>
        <Chart candles={candles} slots={52} height="fill" lines={lines} label="Malabar Foods price chart" />
      </div>
      <div className="ticket">
        {!buy && (
          <>
            <h3>Buy with a market order</h3>
            <p>A market order takes the price that is there now.</p>
            <button className="main" onClick={() => { setBuy(last); sound('filled') }}>Buy 5 shares at market</button>
          </>
        )}
        {buy && !sold && (
          <>
            <Note good>Bought 5 shares at {price(buy)}.</Note>
            <h3>Sell with a limit order</h3>
            {order ? (
              <>
                <p>Waiting for {price(order)}. The price is {price(last)}.</p>
                <button className="main" onClick={next}>Next candle</button>
                <button className="quiet" onClick={() => setOrder(null)}>Cancel order</button>
              </>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); if (ok) setOrder(value) }}>
                <p>Choose a price above {price(last)}. Your order waits until price gets there.</p>
                <label>Limit price (₹)<input id="first-limit" inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder={`${min} to ${max}`} /></label>
                {limit && !ok && <Note good={false}>For this first try, use a price from {inr(min)} to {inr(max)}.</Note>}
                <button className="main" disabled={!ok}>Place limit order</button>
              </form>
            )}
          </>
        )}
        {sold && (
          <>
            <h3>Order filled</h3>
            <p>Sold 5 shares at {price(sold)}. {sold >= buy ? 'Profit' : 'Loss'} on paper: {price(Math.abs((sold - buy) * 5))}.</p>
            <p>The market order was instant. The limit order made you wait, but you chose the price.</p>
            <button className="main" autoFocus onClick={onDone}>Continue the story</button>
          </>
        )}
      </div>
    </section>
  )
}

const ROUNDS = [
  { text: 'The day opened at ₹100. Price climbed as high as ₹112, dipped to ₹96, and closed at ₹108.', o: 100, h: 112, l: 96, c: 108 },
  { text: 'The next day opened at ₹110. Price touched ₹114, fell as low as ₹94, and closed at ₹98.', o: 110, h: 114, l: 94, c: 98 },
]
const NAMES = { o: 'Open', h: 'High', l: 'Low', c: 'Close' }

export function BuildCandle({ sound, onDone }) {
  const [round, setRound] = useState(0)
  const [v, setV] = useState({ o: 104, h: 104, l: 104, c: 104 })
  const [checked, setChecked] = useState(false)
  const goal = ROUNDS[round]
  const off = Object.keys(NAMES).filter((k) => v[k] !== goal[k])
  const done = checked && off.length === 0
  return (
    <section className="desk">
      <div className="market"><h2>Build a candle</h2><p className="question">{goal.text}</p><BigCandle {...v} /></div>
      <div className="ticket">
        {Object.entries(NAMES).map(([k, name]) => (
          <label key={k} className="slide">{name}<output>{v[k]}</output>
            <input id={`candle-${k}`} type="range" min="92" max="118" step="2" value={v[k]} disabled={done} onChange={(e) => { setV({ ...v, [k]: Number(e.target.value) }); setChecked(false) }} />
          </label>
        ))}
        {checked && !done && <Note good={false}>Not quite. Check the {off.map((k) => NAMES[k].toLowerCase()).join(' and the ')}.</Note>}
        {done && <Note good>{v.c >= v.o ? 'Green. It closed above its open.' : 'Red. It closed below its open, with a long way down in between.'}</Note>}
        {!done && <button className="main" onClick={() => { setChecked(true); sound(off.length ? 'stop' : 'filled') }}>Check my candle</button>}
        {done && round === 0 && <button className="main" autoFocus onClick={() => { setRound(1); setChecked(false); setV({ o: 104, h: 104, l: 104, c: 104 }) }}>Next candle</button>}
        {done && round === 1 && <button className="main" autoFocus onClick={onDone}>Continue</button>}
      </div>
    </section>
  )
}

export function MarkLevels({ sound, onDone }) {
  const [n, setN] = useState(0)
  const chart = useMemo(() => makeChart([41, 58, 77][n], { kind: 'support' }), [n])
  const view = chart.past.slice(-48)
  const lo = Math.floor(Math.min(...view.map((c) => c.l)) * 0.98)
  const hi = Math.ceil(Math.max(...view.map((c) => c.h)) * 1.02)
  const fresh = () => ({ s: lo + (hi - lo) * 0.45, r: lo + (hi - lo) * 0.55 })
  const [v, setV] = useState(fresh)
  const [key, setKey] = useState(0)
  const [checked, setChecked] = useState(false)
  if (key !== n) {
    setKey(n)
    setV(fresh())
    setChecked(false)
  }
  const room = (chart.resistance - chart.support) * 0.13
  const sOk = Math.abs(v.s - chart.support) <= room
  const rOk = Math.abs(v.r - chart.resistance) <= room
  const done = checked && sOk && rOk
  const set = (k, p) => { if (!done) { setV({ ...v, [k]: p }); setChecked(false) } }
  const tap = (p) => set(Math.abs(p - v.s) < Math.abs(p - v.r) ? 's' : 'r', p)
  return (
    <section className="desk">
      <div className="market">
        <h2>Support and resistance, chart {n + 1} of 3</h2>
        <p className="soft">Tap the chart or use the sliders. The nearer line moves to your tap.</p>
        <Chart candles={chart.past} height="fill" onPrice={tap} lines={[{ price: v.r, label: 'Resistance', color: 'down' }, { price: v.s, label: 'Support', color: 'up' }]} label="Chart to mark" />
      </div>
      <div className="ticket">
        {[['r', 'Resistance, where rises keep stopping'], ['s', 'Support, where falls keep stopping']].map(([k, name]) => (
          <label key={k} className="slide">{name}<output>{v[k].toFixed(0)}</output>
            <input id={`level-${k}`} type="range" min={lo} max={hi} step="0.5" value={v[k]} disabled={done} onChange={(e) => set(k, Number(e.target.value))} />
          </label>
        ))}
        {checked && !done && <Note good={false}>{!sOk && !rOk ? 'Both lines need to move. ' : !sOk ? 'Resistance is good. ' : 'Support is good. '}{!sOk && 'Look for the lows that line up. '}{!rOk && 'Look for the highs that line up.'}</Note>}
        {done && <Note good>Good. Close is enough. These are zones, not exact lines.</Note>}
        {!done && <button className="main" onClick={() => { setChecked(true); sound(sOk && rOk ? 'filled' : 'stop') }}>Check my lines</button>}
        {done && <button className="main" autoFocus onClick={() => (n < 2 ? setN(n + 1) : onDone())}>{n < 2 ? 'Next chart' : 'Continue the story'}</button>}
      </div>
    </section>
  )
}

const SIZES = [
  { name: 'Nila Lamps', capital: 20000, entry: 150, stop: 145 },
  { name: 'Periyar Pumps', capital: 30000, entry: 420, stop: 408 },
  { name: 'Banyan Books', capital: 45000, entry: 80, stop: 77 },
]

export function SizeTrades({ sound, onDone }) {
  const [n, setN] = useState(0)
  const [qty, setQty] = useState('')
  const [tries, setTries] = useState(0)
  const [done, setDone] = useState(false)
  const t = SIZES[n]
  const answer = sizeFor(t.capital, t.entry, t.stop)
  const check = (e) => {
    e.preventDefault()
    const ok = Number(qty) === answer
    sound(ok ? 'filled' : 'stop')
    setDone(ok)
    setTries(tries + 1)
  }
  return (
    <section className="narrow">
      <h2>{t.name}, trade {n + 1} of 3</h2>
      <dl className="facts">
        <div><dt>Your money</dt><dd>{inr(t.capital)}</dd></div><div><dt>Risk</dt><dd>1%</dd></div>
        <div><dt>Entry</dt><dd>{inr(t.entry)}</dd></div><div><dt>Stop-loss</dt><dd>{inr(t.stop)}</dd></div>
      </dl>
      <form onSubmit={check}>
        <label>How many shares?<input id="size-qty" inputMode="numeric" value={qty} readOnly={done} onChange={(e) => setQty(e.target.value)} /></label>
        {!done && <button className="main" disabled={!qty}>Check</button>}
      </form>
      {!done && tries > 0 && (
        <Note good={false}>{tries === 1 ? `Start with 1% of ${inr(t.capital)}. Then divide by the gap between entry and stop.` : `1% of ${inr(t.capital)} is ${inr(t.capital / 100)}. The gap is ${inr(t.entry - t.stop)} a share. Divide the first by the second.`}</Note>
      )}
      {done && (
        <>
          <Note good>{inr(t.capital / 100)} ÷ {inr(t.entry - t.stop)} = {answer} shares. They cost {inr(answer * t.entry)}, but only {inr(t.capital / 100)} is at risk.</Note>
          <button className="main" autoFocus onClick={() => { if (n === 2) return onDone(); setN(n + 1); setQty(''); setTries(0); setDone(false) }}>{n === 2 ? 'Continue' : 'Next trade'}</button>
        </>
      )}
    </section>
  )
}

const APP = [
  { id: 'bal', text: 'Balance ₹0.00', ok: 'A balance is normal. Every trading app shows one.' },
  { id: 'ret', text: 'Guaranteed 5% profit every day', sign: 'Guaranteed returns. Nobody can promise a profit from trading.' },
  { id: 'lev', text: 'Trade with 500x leverage', sign: 'Huge leverage. A 0.2% move can wipe out the deposit.' },
  { id: 'chart', text: 'USD/INR live chart', ok: 'A chart is normal. It proves nothing either way.' },
  { id: 'rush', text: 'Deposit in 09:58 or lose your bonus', sign: 'Pressure to deposit. The clock is there to stop you thinking.' },
  { id: 'pay', text: 'Pay by UPI to: Rajan K (personal)', sign: 'Payment to a personal account. A real platform takes money in its own name.' },
  { id: 'lang', text: 'Language: English', ok: 'A language setting is harmless.' },
  { id: 'wd', text: 'Withdrawals paused. Pay 20% tax to unlock', sign: 'Blocked withdrawals. Paying to get your own money back is the scam.' },
]

export function SpotSigns({ sound, onDone }) {
  const [hit, setHit] = useState([])
  const [last, setLast] = useState(null)
  const found = APP.filter((a) => a.sign && hit.includes(a.id)).length
  const tap = (a) => {
    setLast(a)
    if (!hit.includes(a.id)) {
      setHit([...hit, a.id])
      sound(a.sign ? 'filled' : 'click')
    }
  }
  return (
    <section className="desk signs">
      <div className="market">
        <div className="fakeapp">
          <p className="brand">ZoomFX 500</p>
          {APP.map((a) => <button key={a.id} className={`${a.id} ${hit.includes(a.id) ? (a.sign ? 'found' : 'fine') : ''}`} onClick={() => tap(a)}>{a.text}</button>)}
        </div>
      </div>
      <div className="ticket">
        <h2>Find the warning signs</h2>
        <p>Tap anything that worries you. {found} of 5 found.</p>
        {last && <Note good={!!last.sign}>{last.sign ?? last.ok}</Note>}
        {found === 5 && <button className="main" autoFocus onClick={onDone}>Continue the story</button>}
      </div>
    </section>
  )
}
