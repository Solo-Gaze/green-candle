// Game rules. No UI in here, so everything can be tested with `npm test`.

export const TUITION = 3000
export const LOAN = 300000
export const EMI = 10000
export const CHARGE = 20 // flat cost per completed trade
export const PRACTICE_CAPITAL = 100000
export const PASS_MARK = 60
export const TRADES_NEEDED = { 4: 10, 6: 20 }
export const TOPICS = ['uptrend', 'support', 'breakout']
export const ENDINGS = 7 // index of the endings chapter

const round2 = (n) => Math.round(n * 100) / 100
const tick = (n) => round2(Math.round(n * 20) / 20) // prices move in steps of ₹0.05
const sum = (list) => list.reduce((a, b) => a + b, 0)

export const inr = (n) => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN')
export const price = (n) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// ---------- Save ----------

export function newGame(name, child, seed) {
  return {
    version: 1,
    name,
    child,
    seed,
    chapter: 0,
    step: 0,
    story: 50,
    debt: LOAN,
    flags: {},
    ledger: [{ label: 'Savings at the start', amount: 20000 }],
    journal: [],
    charts: 0,
    checkpoint: null,
  }
}

export const shown = (step, flags) => Object.entries(step.if ?? {}).every(([k, v]) => flags[k] === v)

const realTrades = (s) => s.journal.filter((t) => t.chapter === 4)
export const tradingResult = (s) => sum(realTrades(s).map((t) => t.pnl))
export const cash = (s) => sum(s.ledger.map((e) => e.amount)) + tradingResult(s)
export const practiceCash = (s) => PRACTICE_CAPITAL + sum(s.journal.filter((t) => t.chapter === 6).map((t) => t.pnl))

const clamp = (n) => Math.max(0, Math.min(100, n))

export function tradeAverage(s) {
  return s.journal.length ? sum(s.journal.map((t) => t.score)) / s.journal.length : 0
}

// 70% how you traded, 30% what you chose in the story.
export const discipline = (s) => Math.round(0.7 * tradeAverage(s) + 0.3 * clamp(s.story))

export function endingFor(s) {
  const d = discipline(s)
  if (d >= 75 && cash(s) >= 60000) return 'high'
  return d >= 50 ? 'mid' : 'low'
}

function applyStep(s, step) {
  if (step.ledger) s.ledger.push(step.ledger)
  if (step.lose) s.ledger.push({ label: 'Lost by breaking your rules', amount: -Math.round(cash(s) * step.lose) })
  if (step.debt !== undefined) s.debt = step.debt
}

function enterChapter(s, n, chapters) {
  const months = chapters[n].month - chapters[s.chapter].month
  if (months > 0) {
    const row = { label: `Tuition, ${chapters[n].month} months`, amount: chapters[n].month * TUITION, tuition: true }
    s.ledger = [s.ledger[0], row, ...s.ledger.slice(1).filter((e) => !e.tuition)]
  }
  s.chapter = n
  s.step = -1
  s.debt = LOAN - EMI * chapters[n].month
  if (n === ENDINGS) s.flags.ending = endingFor(s)
  if (n === 3) s.checkpoint = structuredClone({ ...s, step: 0, checkpoint: null })
}

/** Move to the next step that applies to this player, and apply what it changes. */
export function advance(save, chapters) {
  const s = structuredClone(save)
  do {
    if (s.step + 1 >= chapters[s.chapter].steps.length) {
      if (s.chapter + 1 >= chapters.length) return s
      enterChapter(s, s.chapter + 1, chapters)
    }
    s.step++
  } while (!shown(chapters[s.chapter].steps[s.step], s.flags))
  applyStep(s, chapters[s.chapter].steps[s.step])
  return s
}

export function choose(save, option, chapters) {
  const s = structuredClone(save)
  s.story = clamp(s.story + (option.story ?? 0))
  Object.assign(s.flags, option.set)
  applyStep(s, option)
  return advance(s, chapters)
}

/** Back to the start of Chapter 3, keeping the chart counter so the charts are new ones. */
export const replay = (s) => ({ ...structuredClone(s.checkpoint), charts: s.charts, checkpoint: s.checkpoint })

export function fill(text, s) {
  const t = tradingResult(s)
  const slips = -sum(s.ledger.filter((e) => /tip|ZoomFX/.test(e.label)).map((e) => e.amount))
  const trading =
    (t >= 0 ? `Trading added ${inr(t)}.` : `Trading lost ${inr(-t)}.`) +
    (slips ? ` Chasing quick money cost me ${inr(slips)}.` : '')
  const words = { name: s.name, child: s.child, cash: inr(cash(s)), trading }
  return text.replace(/\{(\w+)\}/g, (m, k) => words[k] ?? m)
}

// ---------- Position size and scoring ----------

export const riskBudget = (capital) => capital * 0.01
export const sizeFor = (capital, entry, stop) => Math.floor(riskBudget(capital) / (entry - stop) + 1e-9)

/** Without a stop, everything you paid is at risk. */
export const riskOf = ({ qty, entry, stop }) => qty * (entry - (stop ?? 0))

export function scoreTrade(t) {
  const risk = riskOf({ qty: t.qty, entry: t.entry, stop: t.firstStop })
  const gut = !TOPICS.includes(t.reason)
  const fits = t.reason === t.kind
  const pct = (risk / t.capital) * 100
  const checks = [
    {
      label: 'Reason',
      max: 20,
      got: fits ? 20 : gut || t.kind === 'downtrend' ? 0 : 10,
      note: gut
        ? 'A feeling is not a reason. Name what the chart shows.'
        : fits
          ? 'Your reason matched the chart.'
          : t.kind === 'downtrend'
            ? 'This chart was in a downtrend. Skipping it was the stronger choice.'
            : `You gave a reason, but the chart showed ${KIND_TEXT[t.kind]}.`,
    },
    {
      label: 'Stop-loss before entry',
      max: 30,
      got: t.firstStop ? 30 : 0,
      note: t.firstStop ? 'You knew where you were wrong before you bought.' : 'No stop, so nothing limited the loss.',
    },
    {
      label: 'Risk of 1% or less',
      max: 30,
      got: risk <= riskBudget(t.capital) + 0.01 ? 30 : 0,
      note: `You risked ${inr(risk)}, which is ${pct < 10 ? pct.toFixed(1) : Math.round(pct)}% of ${inr(t.capital)}.`,
    },
    {
      label: 'Followed the plan',
      max: 20,
      got: !t.firstStop || t.widened || t.early ? 0 : 20,
      note: !t.firstStop
        ? 'Without a stop there was no plan to follow.'
        : t.widened
          ? 'You moved the stop further away.'
          : t.early
            ? 'You sold before the stop or target, while your reason still held.'
            : 'You let the stop, the target or the chart decide.',
    },
  ]
  return { checks, score: sum(checks.map((c) => c.got)) }
}

export const KIND_TEXT = {
  uptrend: 'a dip in an uptrend',
  support: 'a bounce from support',
  breakout: 'a breakout above resistance',
  downtrend: 'a downtrend',
}

// ---------- Orders ----------

/** A limit buy fills at your price, or better if the candle opens below it. */
export const limitBuyFill = (limit, c) => (c.l <= limit ? Math.min(c.o, limit) : null)
export const limitSellFill = (limit, c) => (c.h >= limit ? Math.max(c.o, limit) : null)

/** If one candle touches both the stop and the target, count it as the stop. */
export function exitOn(c, { stop, target }) {
  if (stop && c.o <= stop) return { price: c.o, why: 'stop' }
  if (target && c.o >= target) return { price: c.o, why: 'target' }
  if (stop && c.l <= stop) return { price: stop, why: 'stop' }
  if (target && c.h >= target) return { price: target, why: 'target' }
  return null
}

// ---------- Charts ----------

export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Shapes as [candle number, price relative to the start].
const SHAPES = {
  uptrend: [[0, 0.95], [18, 1.0], [26, 1.07], [33, 1.03], [43, 1.13], [50, 1.085], [61, 1.18], [69, 1.125]],
  downtrend: [[0, 1.25], [18, 1.2], [26, 1.12], [33, 1.16], [43, 1.05], [50, 1.1], [61, 0.97], [69, 1.01]],
  support: [[0, 1.05], [14, 1.0], [24, 1.1], [33, 1.0], [43, 1.1], [52, 1.0], [61, 1.1], [69, 1.015]],
  breakout: [[0, 1.05], [14, 1.1], [24, 1.0], [33, 1.1], [43, 1.02], [52, 1.1], [61, 1.04], [66, 1.09], [69, 1.13]],
}
const SWINGS = {
  uptrend: [[43, 1], [50, 0], [61, 1], [69, 0]],
  downtrend: [[43, 0], [50, 1], [61, 0], [69, 1]],
}
// The unseen part is a random walk. A good setup tilts it very slightly in your favour, no more.
const TILT = { uptrend: 0.0007, support: 0.0007, breakout: 0.0006, downtrend: -0.002 }
const SWING = 0.013 // typical size of one candle's move

function along(points, i) {
  const n = points.findIndex(([x]) => x >= i)
  if (n <= 0) return points[Math.max(n, 0)][1]
  const [x0, y0] = points[n - 1]
  const [x1, y1] = points[n]
  return y0 + ((y1 - y0) * (1 - Math.cos((Math.PI * (i - x0)) / (x1 - x0)))) / 2
}

function candle(r, open, close, heavy) {
  const body = Math.abs(close - open)
  const wick = () => (body * 0.5 + open * 0.004) * r()
  return {
    o: open,
    h: tick(Math.max(open, close) + wick()),
    l: tick(Math.min(open, close) - wick()),
    c: close,
    v: Math.round((6000 + 9000 * r() + (body / open) * 400000) * (heavy ? 2.2 : 1)),
  }
}

/** One more candle on a gently rising market, for the first practice trade. */
export const driftUp = (r, prev) => candle(r, prev, tick(prev * (1 + (r() - 0.42) * 0.012)))

/** One made-up chart: 70 candles of history and 30 still to come. `fall` forces a losing future. */
export function makeChart(seed, { kind, fall = false } = {}) {
  const r = rng(seed)
  kind ??= ['uptrend', 'support', 'breakout', 'uptrend', 'support', 'downtrend'][Math.floor(r() * 6)]
  const base = 80 + r() * 700
  const stretch = 0.85 + r() * 0.4
  const at = (points, i, from = 1) => from + (along(points, i) - from) * stretch
  const past = []
  let prev = tick(base * at(SHAPES[kind], 0))
  for (let i = 0; i < 70; i++) {
    const close = tick(base * at(SHAPES[kind], i) * (1 + (r() - 0.5) * 0.009))
    past.push(candle(r, prev, close, kind === 'breakout' && i >= 67))
    prev = close
  }
  const last = prev
  const future = []
  for (let i = 1; i <= 30; i++) {
    const bell = (r() + r() + r() - 1.5) * 2 // roughly normal, centred on 0
    let close = tick(prev * (1 + TILT[kind] + bell * SWING))
    if (fall) close = tick(Math.min(prev * 0.999, last * (1 - 0.005 * i)))
    const c = candle(r, prev, close)
    if (fall) c.h = prev
    future.push(c)
    prev = close
  }
  const resistance = tick(base * (1 + 0.1 * stretch))
  // A close below this level means the reason for buying has gone.
  const floor = kind === 'breakout' ? tick(resistance * 0.985) : Math.min(...past.slice(-22).map((c) => c.l))
  return {
    kind,
    past,
    future,
    last,
    floor,
    support: tick(base),
    resistance,
    swings: (SWINGS[kind] ?? []).map(([i, high]) => ({ i, high: !!high })),
  }
}

// ---------- Indicators ----------

export function sma(values, n) {
  return values.map((_, i) => (i < n - 1 ? null : sum(values.slice(i - n + 1, i + 1)) / n))
}

function ema(values, n) {
  const k = 2 / (n + 1)
  let e
  return values.map((v) => (e = e === undefined ? v : v * k + e * (1 - k)))
}

export function rsi(closes, n = 14) {
  let gain = 0
  let loss = 0
  return closes.map((c, i) => {
    if (i === 0) return null
    const d = c - closes[i - 1]
    const up = Math.max(d, 0)
    const down = Math.max(-d, 0)
    if (i <= n) {
      gain += up / n
      loss += down / n
      if (i < n) return null
    } else {
      gain = (gain * (n - 1) + up) / n
      loss = (loss * (n - 1) + down) / n
    }
    return loss === 0 ? 100 : 100 - 100 / (1 + gain / loss)
  })
}

export function macd(closes) {
  const fast = ema(closes, 12)
  const slow = ema(closes, 26)
  const line = fast.map((f, i) => f - slow[i])
  const signal = ema(line, 9)
  return line.map((l, i) => ({ line: l, signal: signal[i], bar: l - signal[i] }))
}
