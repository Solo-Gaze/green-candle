import { useEffect, useRef, useState } from 'react'

const CELL = 3 // screen pixels per picture cell
const SHADES = 7 // per colour
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16)
const DARK = { add: [0.1, 0.08, 0.09], lamps: [] }

/** How much red, green and blue light falls on each cell. `see` is the part of the drawing in view. */
function shine(w, h, see, { add, lamps }, flames) {
  const out = new Float32Array(w * h * 3)
  for (let i = 0; i < w * h; i++) {
    const x = see.x + ((i % w) + 0.5) * see.step
    const y = see.y + (Math.floor(i / w) + 0.5) * see.step
    for (let c = 0; c < 3; c++) out[i * 3 + c] = flames ? 0 : add[c]
    for (const l of lamps) {
      if (!!l.flame !== flames) continue
      const near = Math.max(0, 1 - Math.hypot(x - l.x, (y - l.y) * 1.15) / l.r) ** 1.7
      for (let c = 0; c < 3; c++) out[i * 3 + c] += near * l.color[c]
    }
  }
  return out
}

/**
 * Draws the SVG inside it as a dark, grainy, low-resolution picture, lit only by `light`:
 * { add: [r, g, b], lamps: [{ x, y, r, color: [r, g, b], flame }] } in the SVG's own units. A flame flickers.
 * It fills its box and crops the drawing to fit. `middle` is the x to keep in view.
 */
export default function Grit({ children, className, light = DARK, middle, still }) {
  const source = useRef(null)
  const canvas = useRef(null)
  const [drawing, setDrawing] = useState('')
  const key = JSON.stringify([light, middle, still])
  useEffect(() => setDrawing(new XMLSerializer().serializeToString(source.current.firstElementChild)))

  useEffect(() => {
    if (!drawing) return
    const el = canvas.current
    const ctx = el.getContext('2d', { willReadFrequently: true })
    const box = source.current.firstElementChild.viewBox.baseVal
    let image
    let frame
    let gone = false

    const paint = () => {
      cancelAnimationFrame(frame)
      const w = Math.ceil(el.clientWidth / CELL)
      const h = Math.ceil(el.clientHeight / CELL)
      if (!image || !w || !h) return
      const scale = Math.max(w / box.width, h / box.height)
      const left = Math.min(Math.max(w / 2 - (middle ?? box.width / 2) * scale, w - box.width * scale), 0)
      const top = (h - box.height * scale) / 2
      el.width = w
      el.height = h
      ctx.drawImage(image, left, top, box.width * scale, box.height * scale)
      const pic = ctx.getImageData(0, 0, w, h)
      const flat = pic.data.slice()
      const see = { x: -left / scale, y: -top / scale, step: 1 / scale }
      const steady = shine(w, h, see, light, false)
      const flame = shine(w, h, see, light, true)
      const dirt = Float32Array.from({ length: w * h }, () => 0.84 + Math.random() * 0.24)

      const draw = (flicker) => {
        for (let i = 0; i < w * h; i++) {
          const p = i * 4
          const grey = flat[p] * 0.3 + flat[p + 1] * 0.59 + flat[p + 2] * 0.11
          const cut = BAYER[(i % w) % 4 + (Math.floor(i / w) % 4) * 4]
          for (let c = 0; c < 3; c++) {
            const lit = (grey * 0.3 + flat[p + c] * 0.7) * dirt[i] * (steady[i * 3 + c] + flame[i * 3 + c] * flicker)
            pic.data[p + c] = (Math.floor(Math.min(lit / 255, 1) * (SHADES - 1) + cut) * 255) / (SHADES - 1)
          }
          pic.data[p + 3] = flat[p + 3] > 127 ? 255 : 0
        }
        ctx.putImageData(pic, 0, 0)
      }
      draw(1)
      if (still || !light.lamps.some((l) => l.flame) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      let last = 0
      const burn = (now) => {
        frame = requestAnimationFrame(burn)
        if (now - last < 110) return
        last = now
        draw(1 + Math.sin(now / 190) * 0.05 + Math.sin(now / 71) * 0.04)
      }
      frame = requestAnimationFrame(burn)
    }

    const next = new Image()
    next.onload = () => { if (!gone) { image = next; paint() } }
    next.src = `data:image/svg+xml,${encodeURIComponent(drawing)}`
    const ro = new ResizeObserver(paint)
    ro.observe(el)
    return () => { gone = true; cancelAnimationFrame(frame); ro.disconnect() }
  }, [drawing, key])

  return (
    <>
      <div hidden ref={source}>{children}</div>
      <canvas ref={canvas} className={className} aria-hidden="true" />
    </>
  )
}
