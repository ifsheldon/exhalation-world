import type { Leg } from './letters'

export type Point = { x: number; y: number }
export const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(x, hi))
export const span = 2.5
export const clockRates = [1.5, 0.5, 1] as const
export const clockIDs = [0, 1, 2] as const
export type Index = (typeof clockIDs)[number]
type Stage = 'letter' | 'ready' | 'flight' | 'return' | 'postcard'
export type Bell = 'hour' | 'song'
const start = () => ({ x: 0.18, y: 0.52 })

// Coordinates are in units of sky height. Every flight can be steered in both
// directions. The fourth location is a stamp, separate from the three rings.
const paths = [
  [0.38, 0.56, 0.35, 0.28, 0.51],
  [0.59, 0.32, 0.57, 0.65, 0.42],
  [0.32, 0.63, 0.47, 0.28, 0.37],
  [0.65, 0.46, 0.31, 0.66, 0.39],
] as const
function landmarks(leg: Leg) {
  return [0.54, 1.1, 1.77, 1.42, 2.23].map((x, i) => ({ x, y: paths[leg][i] }))
}

export class Flight {
  readonly marks: Point[]
  readonly velocity = { x: 0, y: 0 }
  position = start()
  target?: Point
  rings = 0
  constructor(leg: Leg) {
    this.marks = landmarks(leg)
  }
  get count() {
    return clockIDs.filter((i) => this.taken(i)).length
  }
  taken(i: number) {
    return !!(this.rings & (1 << i))
  }
  get next() {
    return clockIDs.find((i) => !this.taken(i)) ?? 4
  }
  aim(i: number) {
    this.target = this.marks[i]
  }
  move(seconds: number, direction: Point) {
    const { velocity: v, position: p } = this
    const length = Math.hypot(direction.x, direction.y)
    if (length) this.target = undefined
    const t = this.target
    const speed = 0.62
    const k = 1 - Math.exp(-seconds * 9)
    const dx = t ? t.x - p.x : direction.x
    const dy = t ? t.y - p.y : direction.y
    const gain = speed / Math.max(t ? 0.147 : 1, Math.hypot(dx, dy))
    v.x += (dx * gain - v.x) * k
    v.y += (dy * gain - v.y) * k
    p.x = clamp(p.x + v.x * seconds, 0.085, span - 0.085)
    p.y = clamp(p.y + v.y * seconds, 0.21, 0.8)
    if (t && Math.hypot(dx, dy) < 0.009) this.target = undefined
  }
  touching(i: number) {
    const q = this.marks[i]
    return !!q && Math.hypot(q.x - this.position.x, q.y - this.position.y) < 0.075
  }
}

const isLeg = (x: unknown): x is Leg => x === 0 || x === 1 || x === 2 || x === 3
const isStage = (s: unknown): s is Stage =>
  s === 'letter' || s === 'ready' || s === 'flight' || s === 'return' || s === 'postcard'
export class Journey {
  leg: Leg = 0
  stage: Stage = 'letter'
  flight = new Flight(0)
  stamps = 0
  bell?: Bell
  charge = 0
  clock: Index = 0
  leaves = [false, true, false]
  pressure = 0.18
  hasStamp(i: number) {
    return !!(this.stamps & (1 << i))
  }
  pump(amount: number) {
    if (this.stage !== 'letter' || this.leg !== 0 || !(amount > 0)) return
    this.charge = Math.min(1, this.charge + amount)
    if (this.charge === 1) this.stage = 'ready'
  }
  tryClock() {
    if (this.stage !== 'letter' || this.leg !== 1 || clockRates[this.clock] !== 1) return false
    this.stage = 'ready'
    return true
  }
  flip(i: Index) {
    if (this.stage !== 'letter' || this.leg !== 2) return
    this.leaves = this.leaves.map((open, n) => (Math.abs(i - n) <= 1 ? !open : open))
    if (this.leaves.every(Boolean)) this.stage = 'ready'
  }
  setPressure(value: number) {
    if (this.stage !== 'letter' || this.leg !== 3 || !Number.isFinite(value)) return
    this.pressure = clamp(value, 0.18, 1)
    if (this.pressure === 1) this.stage = 'ready'
  }
  depart() {
    if (this.stage !== 'ready') return
    this.stage = 'flight'
    this.flight = new Flight(this.leg)
  }
  collect() {
    if (this.stage !== 'flight') return
    const f = this.flight
    for (const i of clockIDs) {
      if (!f.taken(i) && f.touching(i)) {
        f.rings |= 1 << i
        return 'ring'
      }
    }
    if (!this.hasStamp(this.leg) && f.touching(3)) {
      this.stamps |= 1 << this.leg
      return 'stamp'
    }
    if (f.rings === 7 && f.touching(4)) {
      if (this.leg === 3) this.stage = 'return'
      else {
        this.leg = (this.leg + 1) as Leg
        this.stage = 'letter'
      }
      return 'land'
    }
  }
  ring(when: Bell) {
    if (this.stage === 'return' && !this.bell) this.bell = when
  }
  write() {
    if (this.stage === 'return' && this.bell) this.stage = 'postcard'
  }

  // Checkpoints hold the mail route, never presentation, timers or audio.
  save() {
    const {
      leg,
      stage,
      stamps,
      bell,
      flight: { position, rings },
    } = this
    return JSON.stringify({ leg, stage, stamps, bell, ...(stage === 'flight' ? { position, rings } : {}) })
  }
  static read(raw: string | null): Journey | undefined {
    if (!raw) return
    let d
    try {
      d = JSON.parse(raw)
    } catch {
      return
    }
    if (!isLeg(d?.leg) || !isStage(d.stage)) return
    const { leg, stage, stamps, bell, position: p, rings } = d
    if ((stage === 'return' || stage === 'postcard') && leg !== 3) return
    if (
      bell !== undefined &&
      ((bell !== 'hour' && bell !== 'song') || (stage !== 'return' && stage !== 'postcard'))
    )
      return
    if (stage === 'postcard' && !bell) return
    const unlocked = leg + Number(stage !== 'letter' && stage !== 'ready')
    if (!Number.isInteger(stamps) || stamps < 0 || stamps >= 1 << unlocked) return
    const j = new Journey()
    j.leg = leg
    j.stage = stage
    j.stamps = stamps
    j.bell = bell
    if (stage === 'ready') {
      j.charge = 1
      j.clock = 2
      j.leaves.fill(true)
      j.pressure = 1
    }
    if (stage === 'flight') {
      if (
        !Number.isInteger(rings) ||
        rings < 0 ||
        rings > 7 ||
        !Number.isFinite(p?.x) ||
        !Number.isFinite(p.y) ||
        p.x < 0.085 ||
        p.x > span - 0.085 ||
        p.y < 0.21 ||
        p.y > 0.8
      )
        return
      j.flight = new Flight(leg)
      j.flight.position = { x: p.x, y: p.y }
      j.flight.rings = rings
    }
    return j
  }
}
