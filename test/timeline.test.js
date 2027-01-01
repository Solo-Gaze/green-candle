import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { clock, cues, locate, timeline } from '../src/timeline.js'

const lessons = JSON.parse(readFileSync(new URL('../src/content/lessons.json', import.meta.url)))
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`)

test('a recording sets the length of its part, otherwise the word count does', () => {
  const beats = [{ text: 'recorded' }, { text: 'two words' }, { text: Array(23).fill('word').join(' ') }]
  const { parts, total } = timeline(beats, (text) => (text === 'recorded' ? { url: 'a.mp3', seconds: 4 } : null))
  assert.deepEqual(parts.map((p) => p.start), [0, 4.5, 7.5])
  near(parts[1].seconds, 3)
  near(parts[2].seconds, 10)
  near(total, 17.5)
  assert.equal(parts[0].voice.url, 'a.mp3')
  assert.equal(parts[1].voice, null)
})

test('any time lands in one part, forwards or backwards', () => {
  const { parts, total } = timeline([{ text: 'a' }, { text: 'b' }, { text: 'c' }], () => null)
  assert.deepEqual(locate(parts, 0), { n: 0, t: 0 })
  assert.deepEqual(locate(parts, 4.5), { n: 1, t: 0.5 })
  assert.deepEqual(locate(parts, 3), { n: 1, t: 0 })
  assert.deepEqual(locate(parts, total), { n: 2, t: 1 })
  assert.deepEqual(locate(parts, total + 9), { n: 2, t: 1 })
  assert.deepEqual(locate(parts, -1), { n: 0, t: 0 })
})

test('times read as minutes and seconds', () => {
  assert.deepEqual([0, 9.9, 60, 83.2].map(clock), ['0:00', '0:09', '1:00', '1:23'])
})

test('boxes and bars arrive when they are named, in order, and never late', () => {
  const [first, second] = cues('In India, the exchanges are the NSE and the BSE. SEBI is the regulator.', ['NSE and BSE', 'SEBI'])
  assert.ok(first === 0.25 && second > 0.5)
  for (const { beats } of lessons) for (const b of beats) {
    const at = cues(b.text, (b.nodes ?? b.bars ?? []).map(([name]) => name))
    at.forEach((x, i) => assert.ok(x >= 0 && x <= 0.63 && (i === 0 || x > at[i - 1]), `${b.text}: ${at}`))
  }
})
