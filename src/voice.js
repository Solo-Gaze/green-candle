import list from './content/voice.json'

const files = import.meta.glob('./voice/*.mp3', { eager: true, query: '?url', import: 'default' })

/** The recording of exactly this text, or null if it has no recording (new or edited text). */
export function clip(text) {
  const c = list[text]
  const url = c && files[`./voice/${c.file}`]
  return url ? { url, seconds: c.seconds } : null
}
