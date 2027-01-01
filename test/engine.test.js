import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as g from '../src/engine.js'

const load = (f) => JSON.parse(readFileSync(new URL(`../src/content/${f}.json`, import.meta.url)))
const { chapters } = load('story')
const lessons = load('lessons')
const quizzes = load('quizzes')

const trade = (score, chapter = 4, pnl = 0) => ({ score, chapter, pnl })

/** Play the whole story. `pick` chooses an option, `trades` fills in the trading tasks. */
function play(pick, trades) {
  let s = g.newGame('Anu', 'daughter', 1)
  const seen = []
  for (let n = 0; n < 500; n++) {
    const step = chapters[s.chapter].steps[s.step]
    if (step.say) seen.push(g.fill(step.say, s))
    if (step.end) return { s, seen }
    if (step.task === 'realTrades') s.journal.push(...trades(4))
    if (step.task === 'finalTrades') s.journal.push(...trades(6))
    s = step.choice ? g.choose(s, pick(step.choice), chapters) : g.advance(s, chapters)
  }
  assert.fail('the story never ended')
}
const best = (o) => o.reduce((a, b) => ((b.story ?? 0) > (a.story ?? 0) ? b : a))
const worst = (o) => o.reduce((a, b) => ((b.story ?? 0) < (a.story ?? 0) ? b : a))
const all = (score) => (ch) => Array.from({ length: g.TRADES_NEEDED[ch] }, () => trade(score, ch))

test('every ending can be reached and tells one consistent story', () => {
  const high = play(best, all(95))
  assert.equal(high.s.flags.ending, 'high')
  assert.equal(g.cash(high.s), 92000 - 60000)
  assert.equal(high.s.debt, 0)
  assert.ok(high.seen.some((t) => t.includes('₹60,000 on the table')))

  const mid = play(best, all(50))
  assert.equal(mid.s.flags.ending, 'mid')
  assert.ok(!mid.seen.some((t) => t.includes('₹60,000 on the table')))

  const low = play(worst, all(30))
  assert.equal(low.s.flags.ending, 'low')
  assert.ok(g.cash(low.s) > 0 && g.cash(low.s) < 20000)
  assert.equal(low.s.debt, 60000)
  for (const { seen } of [high, mid, low]) assert.ok(!seen.some((t) => /[{}]/.test(t)), 'unfilled token')
})

test('falling for both the tip and the app rules out the best ending, one mistake does not', () => {
  const both = (o) => o.find((c) => c.set?.tip || c.set?.app) ?? best(o)
  assert.equal(play(both, all(100)).s.flags.ending, 'mid')
  const one = (o) => o.find((c) => c.set?.tip) ?? best(o)
  assert.equal(play(one, all(90)).s.flags.ending, 'high')
})

test('the best ending needs enough money to pay', () => {
  const s = play(best, all(95)).s
  s.journal[0].pnl = -50000
  s.ledger.pop()
  assert.equal(g.endingFor(s), 'mid')
})

test('money: the tip costs 3,000 and leaves 17,000', () => {
  let s = g.newGame('Anu', 'daughter', 1)
  while (!chapters[s.chapter].steps[s.step].choice?.some((c) => c.set.tip)) {
    const st = chapters[s.chapter].steps[s.step]
    s = st.choice ? g.choose(s, st.choice[0], chapters) : g.advance(s, chapters)
  }
  s = g.choose(s, chapters[3].steps[s.step].choice[0], chapters)
  assert.equal(g.cash(s), 17000)
})

test('debt follows the instalments, and replay returns to Chapter 3 clean', () => {
  const { s } = play(worst, all(0))
  const r = g.replay(s)
  assert.deepEqual([r.chapter, r.step, r.debt, r.journal.length, g.cash(r)], [3, 0, 300000, 0, 20000])
  assert.deepEqual(chapters.map((c) => g.LOAN - g.EMI * c.month), [300000, 300000, 300000, 300000, 240000, 180000, 60000, 60000])
})

test('content: every lesson and quiz the story uses exists', () => {
  const steps = chapters.flatMap((c) => c.steps)
  for (const s of steps) {
    if (s.lesson) assert.ok(lessons.some((l) => l.id === s.lesson), s.lesson)
    if (s.quiz) assert.equal(quizzes[s.quiz].length, 5)
  }
  assert.equal(steps.filter((s) => s.lesson).length, lessons.length)
  for (const q of Object.values(quizzes).flat()) assert.equal(new Set(q.a).size, q.a.length)
})

test('position size matches the worked examples', () => {
  assert.equal(g.sizeFor(20000, 250, 240), 20)
  assert.equal(g.sizeFor(50000, 100, 95), 100)
})

test('scoring rewards the decision, not the profit', () => {
  const t = { reason: 'uptrend', kind: 'uptrend', capital: 20000, qty: 20, entry: 250, firstStop: 240 }
  assert.equal(g.scoreTrade(t).score, 100)
  assert.equal(g.scoreTrade({ ...t, qty: 21 }).score, 70)
  assert.equal(g.scoreTrade({ ...t, widened: true }).score, 80)
  assert.equal(g.scoreTrade({ ...t, early: true }).score, 80)
  assert.equal(g.scoreTrade({ ...t, reason: 'gut' }).score, 80)
  assert.equal(g.scoreTrade({ ...t, kind: 'downtrend' }).score, 80)
  assert.equal(g.scoreTrade({ ...t, kind: 'support' }).score, 90)
  assert.equal(g.scoreTrade({ ...t, firstStop: null }).score, 20)
})

test('orders: gaps fill at the open, and the stop wins a tie', () => {
  const c = { o: 100, h: 112, l: 92, c: 105 }
  assert.deepEqual(g.exitOn(c, { stop: 95, target: 110 }), { price: 95, why: 'stop' })
  assert.deepEqual(g.exitOn(c, { target: 110 }), { price: 110, why: 'target' })
  assert.deepEqual(g.exitOn({ ...c, o: 90, l: 88 }, { stop: 95 }), { price: 90, why: 'stop' })
  assert.equal(g.exitOn(c, { stop: 80, target: 130 }), null)
  assert.equal(g.limitBuyFill(95, c), 95)
  assert.equal(g.limitBuyFill(105, c), 100)
  assert.equal(g.limitBuyFill(90, c), null)
  assert.equal(g.limitSellFill(111, c), 111)
})

test('charts are valid, repeatable, and the forced fall always loses', () => {
  for (let seed = 1; seed <= 400; seed++) {
    const ch = g.makeChart(seed, { fall: seed % 4 === 0 })
    assert.equal(ch.past.length + ch.future.length, 100)
    for (const c of [...ch.past, ...ch.future]) {
      assert.ok(c.l > 0 && c.h >= Math.max(c.o, c.c) && c.l <= Math.min(c.o, c.c), `bad candle, seed ${seed}`)
    }
    if (seed % 4 === 0) assert.ok(ch.future.every((c) => c.h <= ch.last))
    assert.ok(ch.floor < ch.last, `no room for a stop, seed ${seed}`)
  }
  assert.deepEqual(g.makeChart(7), g.makeChart(7))
})

test('following the plan makes a small profit over many trades, not a fortune', () => {
  const average = (stopFor) => {
    let total = 0
    let n = 0
    for (let seed = 1; seed <= 6000; seed++) {
      const ch = g.makeChart(seed * 31)
      if (ch.kind === 'downtrend') continue
      const stop = stopFor(ch)
      const target = ch.last + 2 * (ch.last - stop)
      let exit
      for (const c of ch.future) if ((exit = g.exitOn(c, { stop, target }))) break
      total += ((exit?.price ?? ch.future.at(-1).c) - ch.last) / (ch.last - stop)
      n++
    }
    return total / n
  }
  // No stop distance may turn the game into free money.
  for (const stopFor of [(c) => c.floor * 0.995, (c) => c.last * 0.992, (c) => c.last * 0.97, (c) => c.last * 0.94]) {
    const result = average(stopFor)
    assert.ok(result > -0.1 && result < 0.35, `average ${result}`)
  }
  assert.ok(average((c) => c.floor * 0.995) > 0.05)
})

test('indicators', () => {
  assert.equal(g.sma([100, 102, 104, 103, 106], 5).at(-1), 103)
  const up = g.rsi(Array.from({ length: 30 }, (_, i) => 100 + i))
  assert.equal(up.at(-1), 100)
  assert.ok(g.macd(Array.from({ length: 60 }, (_, i) => 100 + i)).at(-1).line > 0)
})
