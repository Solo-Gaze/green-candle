// Builds the script for the lesson videos' voice: one entry for every part of every lesson.
// SAY is what the voice reads where the written form would be misread aloud.
import fs from 'node:fs'
const lessons = JSON.parse(fs.readFileSync(new URL('../src/content/lessons.json', import.meta.url)))

const SAY = [
  ['₹5,00,000', 'five lakh rupees'],
  ['₹1,00,000', 'one lakh rupees'],
  ['₹90,000', 'ninety thousand rupees'],
  ['₹20,000', 'twenty thousand rupees'],
  ['₹1,000', 'one thousand rupees'],
  ['₹400', 'four hundred rupees'],
  ['₹270', 'two hundred and seventy rupees'],
  ['₹250', 'two hundred and fifty rupees'],
  ['₹240', 'two hundred and forty'],
  ['₹200 divided by ₹10', 'Two hundred divided by ten'],
  ['₹200', 'two hundred rupees'],
  ['₹20', 'twenty rupees'],
  ['₹10', 'ten rupees'],
  ['0.2%', 'zero point two percent'],
  ['%', ' percent'],
  ['SEBI', '/ˈseːbi/'],
  ['demat', '/ˈdiːmæt/'],
  ['Closes of 100, 102, 104, 103 and 106 average 103.', 'Closes of one hundred, one hundred and two, one hundred and four, one hundred and three, and one hundred and six average one hundred and three.'],
]
export const spoken = (text) => SAY.reduce((t, [a, b]) => t.replaceAll(a, b), text)

export const lines = lessons.flatMap((l) => l.beats.map((b) => b.text))

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const all = lines.map(spoken)
  const odd = all.filter((t) => /[₹%]/.test(t))
  if (odd.length) throw new Error('Still unreadable aloud: ' + odd.join(' | '))
  fs.writeFileSync(new URL('lessons.txt', import.meta.url), '[calm] [warmly] ' + all.join('\n\n[long pause]\n\n') + '\n')
  console.log(`lines 0 to ${lines.length - 1}`)
}
