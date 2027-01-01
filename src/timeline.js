// Timing of a lesson video. No UI in here, so it can be tested with `npm test`.

const GAP = 0.5 // silence after each recording, in seconds
const WORDS = 2.3 // words a second, when there is no recording to set the pace

const between = (n, lo, hi) => Math.min(Math.max(n, lo), hi)

/** One part per beat. `clip(text)` gives its recording as { url, seconds }, or null. */
export function timeline(beats, clip) {
  let total = 0
  const parts = beats.map(({ text }) => {
    const voice = clip(text)
    const start = total
    const seconds = voice ? voice.seconds + GAP : Math.max(3, text.split(' ').length / WORDS)
    total += seconds
    return { start, seconds, voice }
  })
  return { parts, total }
}

/** Which part is on at this time, and how far through it we are, from 0 to 1. */
export function locate(parts, time) {
  const n = Math.max(parts.findLastIndex((p) => p.start <= time), 0)
  return { n, t: between((time - parts[n].start) / parts[n].seconds, 0, 1) }
}

export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

/** When each named thing should arrive (0 to 0.62): as the voice says it, else evenly spaced.
 * Always in the order given, and the first by 0.25 so the screen is not left empty. */
export function cues(text, names) {
  const said = text.toLowerCase()
  let prev = -1
  let from = 0
  return names.map((name, i) => {
    const word = name.toLowerCase().match(/[₹\w,]{3,}/g)?.find((w) => said.includes(w, from))
    if (word) from = said.indexOf(word, from) + 1
    const at = word ? from / said.length : 0.05 + (0.55 * i) / names.length
    prev = Math.max(Math.min(at, 0.25 + (0.37 * i) / Math.max(names.length - 1, 1)), prev + 0.08)
    return prev
  })
}
