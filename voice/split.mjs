// node voice/split.mjs recording.mp3 firstLine lastLine
// Cuts one long recording into one file per script line, and writes src/content/voice.json.
// Picks the cuts from the silences, so that every line's length fits its number of letters.
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import { lines, spoken } from './script.mjs'

const [file, from, to] = [process.argv[2], +process.argv[3], +process.argv[4]]
const part = lines.slice(from, to + 1)
const total = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])
const log = spawnSync('ffmpeg', ['-i', file, '-af', 'silencedetect=noise=-38dB:d=0.25', '-f', 'null', '-'], { encoding: 'utf8' }).stderr
const starts = [...log.matchAll(/silence_start: ([\d.-]+)/g)].map((m) => Math.max(0, +m[1]))
const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1])
const gaps = starts.map((s, i) => [s, ends[i] ?? total])
const head = gaps[0]?.[0] < 0.05 ? gaps.shift()[1] : 0
const tail = gaps.at(-1)?.[1] >= total - 0.05 ? gaps.pop()[0] : total

const letters = part.map((t) => spoken(t).length)
const quiet = gaps.reduce((a, [s, e]) => a + e - s, 0)
const pace = (tail - head - quiet * 0.8) / letters.reduce((a, b) => a + b, 0)
// best[i][g]: cheapest way to end line i at gap g
const INF = 1e9
const startAfter = (g) => (g < 0 ? head : gaps[g][1])
const best = part.map(() => gaps.map(() => [INF, -2]))
const cost = (i, a, g) => {
  const end = g < gaps.length ? gaps[g][0] : tail
  const want = letters[i] * pace
  const gap = g < gaps.length ? gaps[g][1] - gaps[g][0] : 2
  return ((end - startAfter(a) - want) / Math.sqrt(want + 0.5)) ** 2 - Math.min(gap, 2) * 1.5
}
for (let i = 0; i < part.length - 1; i++)
  for (let g = i; g < gaps.length; g++)
    for (let a = i ? i - 1 : -1; a < (i ? g : 0); a++) {
      const c = (i ? best[i - 1][a][0] : 0) + cost(i, a, g)
      if (c < best[i][g][0]) best[i][g] = [c, a]
    }
let last = [INF, -1]
best.at(-2).forEach(([c], g) => { const t = c + cost(part.length - 1, g, gaps.length); if (t < last[0]) last = [t, g] })
const cuts = [last[1]]
for (let i = part.length - 2; i > 0; i--) cuts.unshift(best[i][cuts[0]][1])

const json = new URL('../src/content/voice.json', import.meta.url)
const list = JSON.parse(fs.readFileSync(json))
const report = []
part.forEach((text, i) => {
  const a = Math.max(0, (i ? gaps[cuts[i - 1]][1] : head) - 0.08)
  const b = Math.min(total, (i < cuts.length ? gaps[cuts[i]][0] : tail) + 0.22)
  const name = `${String(from + i).padStart(2, '0')}.mp3`
  const len = b - a
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', a.toFixed(3), '-t', len.toFixed(3), '-i', file, '-af', `afade=t=in:d=0.02,afade=t=out:st=${(len - 0.12).toFixed(3)}:d=0.12`, '-ac', '1', '-ar', '44100', '-b:a', '80k', new URL(`../src/voice/${name}`, import.meta.url).pathname])
  list[text] = { file: name, seconds: +len.toFixed(2) }
  report.push([from + i, (i < cuts.length ? gaps[cuts[i]][1] - gaps[cuts[i]][0] : 0).toFixed(2), len.toFixed(2), (len / (letters[i] * pace)).toFixed(2), text.slice(0, 46)])
})
fs.writeFileSync(json, '{\n' + Object.entries(list).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n')
console.log(`${total.toFixed(1)}s, ${gaps.length} silences, ${part.length} lines. Columns: line, gap after, seconds, length vs expected, text`)
report.forEach((r) => console.log(r.join('\t')))
