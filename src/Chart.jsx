import { useEffect, useRef, useState } from 'react'
import { macd, rsi, sma } from './engine.js'

const AXIS = 62
const PANE = 62
const MIN_PLOT = 130
const COLORS = { up: 'var(--up)', down: 'var(--down)', ink: 'var(--ink)' }

function useSize() {
  const ref = useRef(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    // Ignore a hidden chart (width 0), so it comes back without a blank frame.
    const ro = new ResizeObserver(([e]) => e.contentRect.width && setSize({ width: e.contentRect.width, height: e.contentRect.height }))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, size]
}

const line = (values, x, y) => {
  let d = ''
  values.forEach((v, i) => {
    if (v !== null) d += `${d ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`
  })
  return d
}

/** Round prices for the grid, about five of them. */
function gridPrices(lo, hi) {
  const raw = (hi - lo) / 5
  const ten = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map((m) => m * ten).find((s) => s >= raw)
  return Array.from({ length: 6 }, (_, i) => (Math.ceil(lo / step) + i) * step).filter((p) => p < hi)
}

/** Move labels that would overlap apart, keeping their order from top to bottom. */
function spread(ys, gap, bottom = Infinity) {
  const order = ys.map((_, i) => i).sort((a, b) => ys[a] - ys[b])
  const out = [...ys]
  order.forEach((k, n) => { if (n) out[k] = Math.max(out[k], out[order[n - 1]] + gap) })
  order.reverse().forEach((k, n) => { out[k] = Math.min(out[k], n ? out[order[n - 1]] - gap : bottom) })
  return out
}

/** Rising is an outline and falling is solid, so they differ without colour too. */
function Body({ x, y, w, h, up, edge = Math.min(1.5, w / 4) }) {
  if (!up) return <rect x={x} y={y} width={w} height={h} fill={COLORS.down} />
  return <rect x={x + edge / 2} y={y + edge / 2} width={w - edge} height={Math.max(h - edge, 0.5)} fill={COLORS.up} fillOpacity=".15" stroke={COLORS.up} strokeWidth={edge} />
}

/**
 * Candles on a dark ground, newest on the right.
 * height: pixels, or "fill" for the height of the container. scale: [low, high] to hold the price scale still.
 * lines: [{ price, label, color }], swings: [{ i, high, text }], ind: { ma, vol, rsi, macd }
 */
export default function Chart({ candles, show = 48, slots = show, height = 300, scale, lines = [], swings = [], ind = {}, onPrice, label }) {
  const [ref, { width, height: box }] = useSize()
  const start = Math.max(0, candles.length - show)
  const view = candles.slice(start)
  const closes = candles.map((c) => c.c)
  const cut = (list) => list.slice(start)

  const panes = [ind.vol && 'vol', ind.rsi && 'rsi', ind.macd && 'macd'].filter(Boolean)
  const below = panes.length * (PANE + 20)
  const fills = height === 'fill'
  const tall = fills ? Math.max(box - below, MIN_PLOT) : height
  const total = tall + below

  const near = lines.filter((l) => l.price > view[0].l * 0.7 && l.price < view[0].h * 1.4)
  const lo0 = scale?.[0] ?? Math.min(...view.map((c) => c.l), ...near.map((l) => l.price))
  const hi0 = scale?.[1] ?? Math.max(...view.map((c) => c.h), ...near.map((l) => l.price))
  const edge = swings.length ? 32 : 24 // room for the words above and below the candles
  const gap = ((hi0 - lo0) * edge) / (tall - 2 * edge)
  const lo = lo0 - gap
  const hi = hi0 + gap

  const plot = Math.max(width - AXIS, 10)
  const slot = plot / slots
  const x = (i) => slot * (i + 0.5)
  const y = (p) => ((hi - p) / (hi - lo)) * tall
  const wide = Math.max(slot * 0.7, 1.5)

  const last = closes.at(-1)
  const tags = spread([last, ...near.map((l) => l.price)].map(y), 22, tall - 11)
  const grid = gridPrices(lo + gap / 3, hi - gap / 3)
  const lowest = near.length > 1 && Math.min(...near.map((l) => l.price))

  const tap = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const at = e.clientY - box.top
    if (at >= 0 && at <= tall) onPrice(Math.round((hi - (at / tall) * (hi - lo)) * 20) / 20)
  }

  return (
    <div className="chart" ref={ref} style={fills ? { height: '100%', minHeight: MIN_PLOT + below + 2 } : { height: total }}>
      {width > 0 && (
        <svg width={width} height={total} role="img" aria-label={label ?? 'Price chart'} onPointerDown={onPrice && tap} className={onPrice ? 'tap' : ''}>
          {grid.map((p) => (
            <g key={p}>
              <path d={`M0 ${y(p)}H${plot}`} stroke="var(--line)" />
              {tags.every((t) => Math.abs(t - y(p)) > 19) && <text x={plot + 7} y={y(p) + 4.5} className="tick">{p.toFixed(grid[1] - grid[0] < 1 ? 1 : 0)}</text>}
            </g>
          ))}
          <path d={`M0 ${y(last)}H${plot}`} stroke="var(--soft)" strokeDasharray="1 4" />
          {view.map((c, i) => {
            const top = y(Math.max(c.o, c.c))
            const foot = Math.max(y(Math.min(c.o, c.c)), top + 1.5)
            return (
              <g key={start + i}>
                <path d={`M${x(i)} ${y(c.h)}V${top}M${x(i)} ${foot}V${Math.max(y(c.l), foot)}`} stroke={c.c >= c.o ? COLORS.up : COLORS.down} strokeWidth="1.25" />
                <Body x={x(i) - wide / 2} y={top} w={wide} h={foot - top} up={c.c >= c.o} />
              </g>
            )
          })}
          {ind.ma && <path d={line(cut(sma(closes, 20)).map((v) => (v > lo && v < hi ? v : null)), x, y)} fill="none" stroke="var(--violet)" strokeWidth="2" />}
          <g className="tag" style={{ color: 'var(--soft)' }}>
            <rect x={plot} y={tags[0] - 11} width={AXIS} height="22" />
            <text x={plot + 7} y={tags[0] + 4.5}>{last.toFixed(1)}</text>
          </g>
          {near.map((l, i) => (
            <g key={l.label} style={{ color: COLORS[l.color] ?? COLORS.ink }}>
              <path d={`M0 ${y(l.price)}H${plot}`} stroke="currentColor" strokeWidth="1.5" strokeDasharray="6 5" />
              <text x="8" y={y(l.price) + (l.price === lowest ? 16 : -7)} className="lname">{l.label}</text>
              <g className="tag">
                <rect x={plot} y={tags[i + 1] - 11} width={AXIS} height="22" />
                <text x={plot + 7} y={tags[i + 1] + 4.5}>{l.price.toFixed(1)}</text>
              </g>
            </g>
          ))}
          {swings.map((s) => {
            const c = candles[s.i]
            const px = Math.min(Math.max(x(s.i - start), 44), plot - 44)
            return c && s.i >= start && (
              <text key={s.i} x={px} y={s.high ? y(c.h) - 10 : y(c.l) + 20} textAnchor="middle" className="swing">{s.text}</text>
            )
          })}
          {panes.map((p, k) => (
            <g key={p} transform={`translate(0 ${tall + k * (PANE + 20) + 20})`}>
              <Pane kind={p} candles={candles} closes={closes} cut={cut} x={x} plot={plot} wide={wide} />
            </g>
          ))}
        </svg>
      )}
    </div>
  )
}

function Pane({ kind, candles, closes, cut, x, plot, wide }) {
  const title = { vol: 'Volume', rsi: 'RSI (14)', macd: 'MACD (12, 26, 9)' }[kind]
  const head = <><path d={`M0 -20H${plot + AXIS}`} stroke="var(--line)" /><text x="8" y="-5" className="lname">{title}</text></>
  if (kind === 'vol') {
    const v = cut(candles)
    const top = Math.max(...v.map((c) => c.v))
    return <>{head}{v.map((c, i) => <Body key={i} x={x(i) - wide / 2} y={PANE - (c.v / top) * PANE} w={wide} h={(c.v / top) * PANE} up={c.c >= c.o} />)}</>
  }
  if (kind === 'rsi') {
    const y = (r) => PANE - (r / 100) * PANE
    return (
      <>
        {head}
        <rect y={y(70)} width={plot} height={y(30) - y(70)} fill="var(--line)" opacity=".5" />
        {[70, 30].map((r) => <text key={r} x={plot + 7} y={y(r) + 4} className="tick">{r}</text>)}
        <path d={line(cut(rsi(closes)), x, y)} fill="none" stroke="var(--violet)" strokeWidth="2" />
      </>
    )
  }
  const m = cut(macd(closes))
  const top = Math.max(...m.flatMap((d) => [Math.abs(d.line), Math.abs(d.signal), Math.abs(d.bar)])) || 1
  const y = (n) => PANE / 2 - (n / top) * (PANE / 2 - 3)
  return (
    <>
      {head}
      <path d={`M0 ${PANE / 2}H${plot}`} stroke="var(--line)" />
      {m.map((d, i) => <Body key={i} x={x(i) - wide / 2} y={Math.min(y(0), y(d.bar))} w={wide} h={Math.max(Math.abs(y(d.bar) - y(0)), 1)} up={d.bar >= 0} />)}
      <path d={line(m.map((d) => d.line), x, y)} fill="none" stroke="var(--violet)" strokeWidth="2" />
      <path d={line(m.map((d) => d.signal), x, y)} fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="4 3" />
    </>
  )
}

/** One large candle with its four prices named. */
export function BigCandle({ o, h, l, c, min = 90, max = 120, names = true }) {
  const y = (p) => 20 + ((max - p) / (max - min)) * 240
  const up = c >= o
  const top = y(Math.max(o, c))
  const foot = Math.max(y(Math.min(o, c)), top + 4)
  const color = up ? COLORS.up : COLORS.down
  const sides = [[['High', h], ['Low', l]], [['Open', o], ['Close', c]]]
  return (
    <svg className="bigcandle" viewBox="0 0 420 280" role="img" aria-label={`${up ? 'Green' : 'Red'} candle. Open ${o}, high ${h}, low ${l}, close ${c}.`}>
      <path d={`M210 ${Math.min(y(h), top)}V${top}M210 ${foot}V${Math.max(y(l), foot)}`} stroke={color} strokeWidth="8" />
      <Body x={160} y={top} w={100} h={foot - top} up={up} edge={4} />
      {names && sides.map((side, k) => {
        const at = spread(side.map(([, p]) => y(p)), 24)
        return side.map(([n, p], i) => (
          <g key={n}>
            <path d={k ? `M130 ${at[i]}L156 ${y(p)}` : `M218 ${y(p)}L290 ${at[i]}`} stroke="var(--soft)" strokeWidth="1.5" />
            <text x={k ? 122 : 298} y={at[i] + 6} textAnchor={k ? 'end' : 'start'} className="ohlc">{n} {p}</text>
          </g>
        ))
      })}
    </svg>
  )
}
