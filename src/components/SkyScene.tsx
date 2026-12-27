import { useEffect, useRef } from 'react'

export type Weather = 'clear' | 'fog' | 'rain' | 'snow'
type RGB = [number, number, number]
type Look = { top: RGB; low: RGB; fog: number; rain: number; snow: number }

const LOOKS: Record<Weather, Look> = {
  clear: { top: [126, 190, 226], low: [226, 241, 247], fog: 0, rain: 0, snow: 0 },
  fog: { top: [178, 194, 202], low: [226, 232, 234], fog: 1, rain: 0, snow: 0 },
  rain: { top: [134, 160, 175], low: [196, 211, 218], fog: 0.35, rain: 1, snow: 0 },
  snow: { top: [168, 193, 208], low: [234, 241, 245], fog: 0.3, rain: 0, snow: 1 },
}

const INK: RGB = [16, 33, 46]
const SIGNAL = '#f4511e'

// Farthest first, so nearer drones paint on top. x and y are fractions of the flying area.
const DRONES = [
  { x: 0.86, y: 0.02, size: 0.3, depth: 0.65, speed: 0.6, phase: 4.4 },
  { x: 0.2, y: 0.07, size: 0.4, depth: 0.45, speed: 0.7, phase: 2.1 },
  { x: 0.52, y: 0.76, size: 0.86, depth: 0, speed: 0.5, phase: 0 },
]

const PARTICLES = Array.from({ length: 220 }, (_, i) => ({
  x: (i * 0.61803) % 1,
  y: (i * 0.75488) % 1,
  z: 0.4 + ((i * 0.56984) % 1) * 0.6,
}))

const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
const css = (c: RGB, alpha = 1) => `rgba(${c.map(Math.round).join(',')},${alpha})`

function drawDrone(ctx: CanvasRenderingContext2D, spin: number, body: string, light: string) {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = body
  ctx.fillStyle = body

  // Arms and motors
  ctx.lineWidth = 9
  ctx.beginPath()
  ctx.moveTo(-118, -22)
  ctx.quadraticCurveTo(-60, -12, 0, 0)
  ctx.quadraticCurveTo(60, -12, 118, -22)
  ctx.stroke()
  for (const x of [-118, 118]) {
    ctx.beginPath()
    ctx.roundRect(x - 9, -42, 18, 28, 5)
    ctx.fill()
  }

  // Spinning blades
  for (const x of [-118, 118]) {
    const reach = 26 + 42 * Math.abs(Math.cos(spin + x))
    ctx.globalAlpha *= 0.3
    ctx.beginPath()
    ctx.ellipse(x, -46, 70, 6, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha /= 0.3
    ctx.beginPath()
    ctx.ellipse(x, -46, reach, 3, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  // Landing gear
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(-28, 18)
  ctx.lineTo(-46, 56)
  ctx.moveTo(28, 18)
  ctx.lineTo(46, 56)
  ctx.moveTo(-62, 56)
  ctx.lineTo(-30, 56)
  ctx.moveTo(30, 56)
  ctx.lineTo(62, 56)
  ctx.stroke()

  // Hull, top light and camera
  ctx.beginPath()
  ctx.moveTo(-58, 4)
  ctx.bezierCurveTo(-50, -30, 50, -30, 58, 4)
  ctx.bezierCurveTo(48, 28, -48, 28, -58, 4)
  ctx.fill()
  ctx.strokeStyle = light
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(-40, -8)
  ctx.bezierCurveTo(-24, -20, 24, -20, 40, -8)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, 32, 14, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = light
  ctx.beginPath()
  ctx.arc(3, 33, 5.5, 0, Math.PI * 2)
  ctx.fill()
}

export default function SkyScene({ weather, paused }: { weather: Weather; paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const settings = useRef({ weather, paused })
  const wake = useRef(() => {})

  useEffect(() => {
    settings.current = { weather, paused }
    wake.current()
  }, [weather, paused])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    // Matches the breakpoint in App.css where the drones move below the hero text
    const stacked = window.matchMedia('(max-width: 1099px)')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const look: Look = structuredClone(LOOKS[settings.current.weather])
    const boxes = DRONES.map(() => ({ x: 0, y: 0, ready: false }))
    const push = DRONES.map(() => ({ x: 0, y: 0 }))
    const pointer = { x: -9999, y: -9999 }
    let width = 0
    let height = 0
    let time = 4
    let last = 0
    let frame = 0
    let onScreen = true

    const hill = (base: number, swell: number, shift: number, color: string) => {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(0, height)
      for (let x = 0; x <= width + 12; x += 12) {
        const u = x / Math.max(width, 700)
        const y = Math.sin(u * 5 + shift) * swell + Math.sin(u * 11 + shift * 2) * swell * 0.35
        ctx.lineTo(x, height - base - y)
      }
      ctx.lineTo(width, height)
      ctx.fill()
    }

    const draw = (dt: number, settle: boolean) => {
      const target = LOOKS[settings.current.weather]
      const ease = settle ? 1 : 1 - Math.exp(-dt * 2.4)
      look.top = mix(look.top, target.top, ease)
      look.low = mix(look.low, target.low, ease)
      look.fog += (target.fog - look.fog) * ease
      look.rain += (target.rain - look.rain) * ease
      look.snow += (target.snow - look.snow) * ease

      const sky = ctx.createLinearGradient(0, 0, 0, height)
      sky.addColorStop(0, css(look.top))
      sky.addColorStop(0.85, css(look.low))
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, width, height)

      const haze = 0.35 * look.fog
      const land: RGB = [29, 92, 125]
      hill(120, 26, 0.6, css(mix(land, look.low, 0.72 + haze * 0.5)))
      hill(78, 22, 2.4, css(mix(land, look.low, 0.45 + haze)))
      hill(30, 16, 4.2, css(mix(land, look.low, 0.08 + haze)))

      const narrow = stacked.matches
      const area = narrow
        ? { x: width * 0.08, y: height - 350, w: width * 0.84, h: 190 }
        : { x: width * 0.54, y: height * 0.14, w: width * 0.4, h: height * 0.56 }
      const base = narrow ? Math.min(width / 520, 1) : Math.min(width / 1000, 1.55)

      DRONES.forEach((drone, i) => {
        const t = time * drone.speed + drone.phase
        const scale = drone.size * base
        let x = area.x + area.w * drone.x + Math.sin(t) * area.w * 0.07
        let y = area.y + area.h * drone.y + Math.sin(t * 1.7) * area.h * 0.05

        // Drones shy away from the pointer
        const dx = x - pointer.x
        const dy = y - pointer.y
        const distance = Math.hypot(dx, dy) || 1
        const force = Math.max(0, 1 - distance / 240) * 70
        push[i].x += ((dx / distance) * force - push[i].x) * Math.min(1, dt * 4)
        push[i].y += ((dy / distance) * force - push[i].y) * Math.min(1, dt * 4)
        x += push[i].x
        y += push[i].y

        const fade = Math.min(0.86, drone.depth * 0.6 + look.fog * (0.42 + drone.depth * 0.3))
        const color = mix(INK, mix(look.top, look.low, 0.5), fade)
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(Math.cos(t) * 0.07 + push[i].x * 0.002)
        ctx.scale(scale, scale)
        drawDrone(ctx, time * 26, css(color), css(mix(color, look.low, 0.55)))
        ctx.restore()

        // The box trails the drone slightly, like a real tracker
        const box = boxes[i]
        const follow = box.ready && !settle ? Math.min(1, dt * 5) : 1
        box.x += (x - box.x) * follow
        box.y += (y - box.y) * follow
        box.ready = true
        const w = 218 * scale
        const h = 76 * scale
        ctx.strokeStyle = SIGNAL
        ctx.lineWidth = drone.size > 0.6 ? 3 : 2
        ctx.strokeRect(box.x - w, box.y - h, w * 2, h * 2)
        ctx.font = '600 14px Archivo, sans-serif'
        ctx.fillStyle = SIGNAL
        ctx.fillRect(box.x - w - ctx.lineWidth / 2, box.y - h - 24, 56, 24)
        ctx.fillStyle = css(INK)
        ctx.fillText('drone', box.x - w + 8, box.y - h - 7)
      })

      if (look.fog > 0.02) {
        for (let i = 0; i < 4; i += 1) {
          const y = height * (0.35 + i * 0.17)
          const drift = Math.sin(time * 0.12 + i * 2) * width * 0.12
          const band = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
          band.addColorStop(0, css(look.low, 0.5 * look.fog))
          band.addColorStop(1, css(look.low, 0))
          ctx.save()
          ctx.translate(width * (0.2 + i * 0.22) + drift, y)
          ctx.scale(width * 0.5, height * 0.14)
          ctx.fillStyle = band
          ctx.fillRect(-1, -1, 2, 2)
          ctx.restore()
        }
      }

      if (look.rain > 0.02) {
        ctx.strokeStyle = `rgba(255,255,255,${0.55 * look.rain})`
        ctx.lineWidth = 1.4
        ctx.beginPath()
        for (const p of PARTICLES) {
          const y = ((p.y + time * p.z * 1.3) % 1) * (height + 60) - 30
          const x = ((p.x + 1 - ((time * p.z * 0.16) % 1)) % 1) * width
          ctx.moveTo(x, y)
          ctx.lineTo(x - 5 * p.z, y + 28 * p.z)
        }
        ctx.stroke()
      }

      if (look.snow > 0.02) {
        ctx.fillStyle = `rgba(255,255,255,${0.95 * look.snow})`
        ctx.beginPath()
        for (const p of PARTICLES) {
          const y = ((p.y + time * p.z * 0.11) % 1) * (height + 20) - 10
          const x = p.x * width + Math.sin(time * 0.8 + p.y * 20) * 16
          ctx.moveTo(x + p.z * 3.6, y)
          ctx.arc(x, y, p.z * 3.6, 0, Math.PI * 2)
        }
        ctx.fill()
      }
    }

    const tick = (now: number) => {
      frame = 0
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
      last = now
      const frozen = still.matches || settings.current.paused
      if (!frozen) time += dt
      draw(dt, frozen)
      if (!frozen && onScreen) frame = requestAnimationFrame(tick)
    }
    const start = () => {
      if (!frame) frame = requestAnimationFrame(tick)
    }
    wake.current = start

    const resize = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = width * ratio
      canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      boxes.forEach((box) => { box.ready = false })
      draw(0, true)
      start()
    })
    resize.observe(canvas)

    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      if (onScreen) start()
    })
    visibility.observe(canvas)

    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const rect = canvas.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
    }
    window.addEventListener('pointermove', move, { passive: true })
    still.addEventListener('change', start)

    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      visibility.disconnect()
      window.removeEventListener('pointermove', move)
      still.removeEventListener('change', start)
      wake.current = () => {}
    }
  }, [])

  return <canvas ref={canvasRef} className="sky" aria-hidden="true" />
}
