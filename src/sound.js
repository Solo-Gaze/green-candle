// Every sound effect is synthesised. The only audio files are the voice in the lesson videos.
let ctx
let music

function tone(freq, at, length, { type = 'sine', gain = 0.15, slide } = {}) {
  const t = ctx.currentTime + at
  const osc = ctx.createOscillator()
  const vol = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t + length)
  vol.gain.setValueAtTime(0.0001, t)
  vol.gain.exponentialRampToValueAtTime(gain, t + 0.01)
  vol.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(vol).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + length)
}

const SOUNDS = {
  click: () => tone(900, 0, 0.05, { type: 'triangle', gain: 0.05 }),
  knock: () => [0, 0.18, 0.36].forEach((t) => tone(150, t, 0.1, { gain: 0.4, slide: 70 })),
  buzz: () => [0, 0.3].forEach((t) => tone(155, t, 0.2, { type: 'sawtooth', gain: 0.07 })),
  filled: () => [523, 784].forEach((f, i) => tone(f, i * 0.09, 0.22, { type: 'triangle', gain: 0.12 })),
  stop: () => tone(330, 0, 0.45, { type: 'triangle', gain: 0.14, slide: 165 }),
}

function ready() {
  const Audio = window.AudioContext ?? window.webkitAudioContext
  if (!Audio) return false
  ctx ??= new Audio()
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return true
}

export function play(name, settings) {
  if (settings.sound && ready()) SOUNDS[name]?.()
}

// Slow plucked notes on a five-note scale.
export function setMusic(on) {
  clearInterval(music)
  music = undefined
  if (!on || !ready()) return
  const notes = [196, 220, 247, 294, 330, 392]
  const pluck = () => {
    tone(98, 0, 3, { gain: 0.025 })
    tone(notes[Math.floor(Math.random() * notes.length)], 0, 2.4, { type: 'triangle', gain: 0.035 })
  }
  pluck()
  music = setInterval(pluck, 2200)
}
