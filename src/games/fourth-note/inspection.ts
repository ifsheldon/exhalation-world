import { MathUtils, Vector3 } from 'three'
import type { Object3D } from 'three'
import { Anatomist } from './anatomist'
import { Forceps } from './forceps'
import { Oculars } from './oculars'
import type { Place } from './game'

const { smootherstep: ease, damp } = MathUtils
const { sin, max } = Math
const cycle = 11.6
const windowed = (t: number, a: number, b: number, c: number, d: number) => ease(t, a, b) - ease(t, c, d)

// The same drive powers the hand, the rocker and the instrument above it.
// Lower the tool, scan the row, close the jaws, then vent and retract.
class Drive {
  lift = 0
  turn = 0
  reach = 0
  sweep = 0
  pinch = 0
  presses = [0, 0, 0, 0]
  tip = new Vector3()

  advance(dt: number, phase: number, notes: number[] | undefined, manual: boolean) {
    const t = phase % cycle
    const lift = windowed(t, 0, 0.72, 1.01, 1.94)
    const lower = windowed(t, 1.94, 2.18, 7.44, 7.74)
    const fine = windowed(t, 3.87, 4.19, 5.13, 5.48)
    const pinch = windowed(t, 5.45, 5.69, 6.6, 7.02)
    const reset = windowed(t, 7.52, 7.83, 8.07, 8.53)
    this.presses[0] = notes?.[0] ?? lower
    this.presses[1] = notes?.[1] ?? fine
    this.presses[2] = notes?.[2] ?? pinch
    this.presses[3] = notes?.[3] ?? reset
    const reach = windowed(t, 2.1, 3.43, 7.55, 8.8)
    const sweep = -0.83 + 1.74 * ease(t, 3.85, 5.46) - 1.74 * ease(t, 6.65, 9.72)
    const active = notes ? max(...notes) : 0
    this.lift = damp(this.lift, notes ? 0 : lift, manual ? 13 : 20, dt)
    this.reach = damp(this.reach, notes ? 0.19 + 0.8 * active : reach, notes ? 9 : 15, dt)
    this.sweep = damp(this.sweep, notes ? notes[2] - notes[0] : sweep, 11, dt)
    this.turn = damp(this.turn, 0.71 * this.sweep + 0.23 * sin(phase * 2.1), 9, dt)
    this.pinch = damp(this.pinch, notes ? active : pinch, 22, dt)
  }
}

export class Inspection {
  readonly left = new Drive()
  readonly right = new Drive()
  readonly center = new Vector3()
  private body: Anatomist
  private optics: Oculars
  private probes: Forceps
  private phase = 0
  private focus = 0
  private sight = 0
  private sample?: number
  private notes = [0, 0, 0, 0]
  private played = [-2, -2, -2, -2]
  strength = 0
  pulseTime = 8
  origin = new Vector3()
  private closing = false

  constructor(part: (name: string) => Object3D) {
    this.body = new Anatomist(part)
    this.optics = new Oculars(part)
    this.probes = new Forceps(part)
  }
  begin() {
    this.phase = 0
    this.sample = undefined
    this.pulseTime = 8
  }
  examine() {
    this.sample = 0
  }
  cancel() {
    this.sample = undefined
  }
  play(i: number, t: number) {
    this.played[i] = t
  }

  update(dt: number, t: number, p: Place) {
    for (let i = 0; i < 4; i++) {
      this.notes[i] = windowed(t - this.played[i], 0, 0.097, 0.187, 0.38)
    }
    const seated = p === 'controls' || p === 'clock' || p === 'memory' || p === 'ending'
    const manual = this.sample !== undefined
    // The slow-motion study starts with the left tool above the first row.
    if (this.sample !== undefined) {
      this.sample += dt
      this.phase = 1.56 + this.sample * 1.64
      if (this.sample > 4.44) this.sample = undefined
    } else this.phase += dt
    const a = this.phase % cycle
    const b = (this.phase + cycle * 0.5) % cycle
    const l = this.left,
      r = this.right
    l.advance(dt, a, seated ? this.notes : undefined, manual)
    r.advance(dt, b, undefined, manual)
    const refocus = windowed(a, 1.88, 2.48, 2.56, 3.25) + windowed(b, 1.88, 2.48, 2.56, 3.25)
    this.focus = damp(this.focus, 1 - refocus, 23, dt)
    const blink = windowed(a, 2.37, 2.5, 2.57, 2.78) + windowed(b, 2.37, 2.5, 2.57, 2.78)
    this.body.pose(t, this.focus, l, r)
    l.tip.copy(this.probes.pose(1, l.reach, l.sweep, l.pinch))
    r.tip.copy(this.probes.pose(-1, r.reach, r.sweep, r.pinch))
    const lead = l.reach > r.reach ? l : r
    this.sight = damp(this.sight, -lead.sweep, 12, dt)
    this.optics.pose(this.focus, this.sight, blink)
    this.center.copy(lead.tip)
    this.strength = lead.reach * (0.085 + 0.17 * this.focus + 0.745 * lead.pinch)
    this.pulseTime += dt
    const closed = lead.pinch > 0.48 && lead.reach > 0.93
    if (closed && !this.closing) {
      this.origin.copy(lead.tip)
      this.pulseTime = 0
    }
    this.closing = closed
    return max(...this.notes)
  }
}
