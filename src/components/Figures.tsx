import { useState } from 'react'
import type { PointerEvent } from 'react'
import mri from '../assets/work/brain-mri.webp'
import chest from '../assets/work/chest-xray.webp'
import docs from '../assets/work/docs.webp'
import interview from '../assets/work/interview.webp'
import ocr from '../assets/work/ocr.webp'

// The lenses show a square this wide, as a fraction of the scan's width.
const LENS = 0.24
const RATIO = 614 / 826
const START = { x: 0.8, y: 0.54 }

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function BrainScan() {
  const [spot, setSpot] = useState(START)

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    setSpot({
      x: clamp((event.clientX - rect.left) / rect.width, 0.14, 0.86),
      y: clamp((event.clientY - rect.top) / rect.height, 0.12, 0.88),
    })
  }

  const lens = (x: number) => ({
    backgroundImage: `url(${mri})`,
    backgroundSize: `${100 / LENS}% auto`,
    backgroundPosition: `${((x - LENS / 2) / (1 - LENS)) * 100}% ${((spot.y - (LENS * RATIO) / 2) / (1 - LENS * RATIO)) * 100}%`,
  })
  const ring = (x: number) => ({ left: `${x * 100}%`, top: `${spot.y * 100}%`, width: `${LENS * 100}%` })
  const mirror = 1 - spot.x

  return (
    <div className="scan">
      <div className="scan-image" onPointerMove={follow} onPointerDown={follow} onPointerLeave={() => setSpot(START)}>
        <img src={mri} width="614" height="826" alt="Axial T1 MRI slice of a brain, with one region and its mirror region outlined" />
        <i className="ring picked" style={ring(spot.x)} />
        <i className="ring" style={ring(mirror)} />
      </div>
      <div className="lenses" aria-hidden="true">
        <div><i className="picked" style={lens(spot.x)} /><span>Region</span></div>
        <div><i className="flipped" style={lens(mirror)} /><span>Mirror region, flipped</span></div>
      </div>
    </div>
  )
}

export function ScoreScale() {
  const at = (score: number) => `${(score - 64) * 25}%`
  return (
    <div className="scale" role="img" aria-label="mAP@50:95 rose from 65.1 for the baseline to 67.3 for CA-YOLONet">
      <div className="scale-numbers">
        <p><b>65.1</b><span>Baseline YOLO</span></p>
        <p className="after"><b>67.3</b><span>CA-YOLONet</span></p>
      </div>
      <div className="scale-line">
        <i className="gain" style={{ left: at(65.1), width: '55%' }} />
        <i className="dot" style={{ left: at(65.1) }} />
        <i className="dot now" style={{ left: at(67.3) }} />
        {[64, 65, 66, 67, 68].map((tick) => <span key={tick} style={{ left: at(tick) }}>{tick}</span>)}
      </div>
      <p className="scale-name">mAP@50:95</p>
    </div>
  )
}

const SHOTS = {
  chest: { src: chest, alt: 'Frontal chest X-ray, the kind of image ChestAI classifies' },
  docs: { src: docs, alt: 'A question comparing attention mechanisms, and the agent’s saved answer from the project notebook' },
  voice: { src: interview, alt: 'Start screen of the AI Interview Assistant with a list of topics and a microphone' },
  ocr: { src: ocr, alt: 'Spell checker results for Telugu words, with suggestions from four distance measures' },
}

export function ProjectShot({ name }: { name: keyof typeof SHOTS }) {
  return <img {...SHOTS[name]} loading="lazy" decoding="async" />
}
