import { CatmullRomCurve3, MathUtils, PerspectiveCamera, Spherical, Vector3 } from 'three'
import type { Place } from './game'

const V = Vector3
const { clamp, lerp, radToDeg } = MathUtils
type Point = [number, number, number]
type Shot = [Point, Point, number, number] // Eye, target, vertical and horizontal fields in world units
const shots: Record<Exclude<Place, 'micro'> | 'overview', Shot> = {
  room: [[4.17, 4.26, 6.38], [0, 2.45, 0.1], 6.16, 5.7],
  overview: [[4.17, 4.26, 6.38], [0, 1.49, 0.1], 8.6, 6.2],
  clock: [[1.24, 1.72, -2.37], [0.688, 1.65, -5.08], 3.85, 2.88],
  lungs: [[2.73, 0.32, 4.43], [1.89, 0.19, 2.13], 1.58, 1.78],
  controls: [[1.78, 2.24, 3.04], [1.04, 1.29, 1.663], 1.21, 1.31],
  optics: [[5.89, 4.46, 1.31], [0, 4.32, 0], 5.25, 4.35],
  memory: [[-1.06, 3.535, 1.075], [-1.85, 3.385, 0.16], 1.18, 0.91],
  brain: [[1.48, 4.63, 1.85], [0, 3.679, 0], 1.36, 1.3],
  ending: [[4.6, 3.27, 5.93], [0, 2.46, 0.19], 5.93, 5.26],
  plates: [[2.79, 2.01, 2.96], [2.255, 1.152, 1.395], 1.46, 1.69],
  drawing: [[-2.14, 2.42, 1.989], [-2.29, 0.965, 1.52], 1.35, 1.17],
  porthole: [[-0.44, 2.06, 3.14], [0, 2.23, 7.21], 4.98, 5.23],
}
export const anchors: Partial<Record<Place, Vector3>> = {
  clock: new V(0.688, 2.14, -4.98),
  lungs: new V(2.27, 0.246, 2.15),
  controls: new V(1.11, 1.32, 1.81),
  optics: new V(0, 3.165, 1.48),
  memory: new V(-1.85, 3.385, 0.16),
  brain: new V(0, 3.82, 0.08),
  micro: new V(0.29, 3.67, -0.51),
  plates: new V(2.3, 1.29, 1.35),
  drawing: new V(-2.31, 0.99, 1.58),
  porthole: new V(0, 2.2, 7.03),
}
export const prisms = [
  new V(0, 3.165, 1.48),
  new V(0, 5.55, 1.48),
  new V(0, 5.55, -1.5),
  new V(0, 3.165, -1.5),
]
const min = new V(-5.64, -1.81, -4.03)
const max = new V(6.04, 6.12, 6.51)
const up = new V(0, 1, 0)
const roomLimit = 0.07
const direction = new V()
const movement = new V()
const polar = new Spherical()

type Journey = {
  route: CatmullRomCurve3
  from: Vector3
  to: Vector3
  start: number
  end: number
  elapsed: number
  duration: number
}

export class Observer {
  camera = new PerspectiveCamera(45, 1, 0.009, 140)
  private target = new V(0, 2.7, 0)
  private trip?: Journey
  private shot: keyof typeof shots = 'room'
  private aspect = 1
  private offset = 0.14
  private distance = 1
  private baseDistance = 1
  private offsetTarget = 0.14
  private baseFov = 45
  private fly = false
  private vantage?: { eye: Vector3; look: Vector3; fly: boolean; fov: number }
  constructor() {
    this.camera.position.set(5.3, 4.03, 5.3)
  }
  get travelling() {
    return Boolean(this.trip)
  }
  get flying() {
    return this.fly
  }
  remember() {
    if (this.shot === 'overview' && !this.trip)
      this.vantage = {
        eye: this.camera.position.clone(),
        look: this.target.clone(),
        fly: this.fly,
        fov: this.camera.fov,
      }
  }
  private framing() {
    // Shift the subject above the captions. The clock has an off-centre pivot.
    if (this.shot === 'overview') return 0
    if (this.aspect < 0.88) return this.shot === 'clock' ? -0.085 : -0.246
    if (this.shot === 'clock') return 0.128
    if (this.shot === 'porthole') return 0.07
    return this.shot === 'optics' ? -0.155 : -0.102
  }
  private fov(key: keyof typeof shots) {
    const [eye, at, h, w] = shots[key]
    const d = new V(...eye).distanceTo(new V(...at))
    return Math.min(96, radToDeg(2 * Math.atan(Math.max(h, w / this.aspect) / (2 * d))))
  }
  resize(aspect: number) {
    this.aspect = aspect
    this.camera.aspect = aspect
    this.baseFov = this.fov(this.shot)
    this.offsetTarget = this.framing()
    if (this.trip && !this.fly) this.trip.end = this.baseFov
    else if (!this.fly) this.camera.fov = this.baseFov
    this.projection()
  }
  private projection() {
    this.camera.updateProjectionMatrix()
    this.camera.projectionMatrix.elements[9] = this.offset
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert()
  }
  frame(place: Exclude<Place, 'micro'>, freely: boolean, instant = false, restore = false) {
    const key = freely && place === 'room' ? 'overview' : place
    const saved = restore && key === 'overview' ? this.vantage : undefined
    const [eye, center] = shots[key]
    const start = this.camera.position.clone()
    const end = saved?.eye ?? new V(...eye)
    const look = saved?.look ?? new V(...center)
    this.shot = key
    this.fly = saved?.fly ?? false
    this.baseDistance = new V(...eye).distanceTo(new V(...center))
    this.baseFov = this.fov(key)
    this.offsetTarget = this.framing()
    const route = [start]
    // Cross from the clock wall to the bench via the aisle outside the chair.
    if ((start.z < -2 && end.z >= 0) || (end.z < -2 && start.z >= 0)) {
      const side = start.x + end.x < -0.2 ? -1 : 1
      const aisle = [new V(side * 3.54, 3.46, -2.74), new V(side * 3.68, 3.32, 2.52)]
      route.push(...(end.z < 0 ? aisle.reverse() : aisle))
    } else if (
      (start.x * end.x < 0 && Math.min(start.z, end.z) < 2.13) ||
      (Math.min(start.z, end.z) < 1.3 && Math.abs(end.x - start.x) > 3)
    ) {
      route.push(new V((start.x + end.x) * 0.46, Math.min(5.1, Math.max(start.y, end.y) + 0.38), 3.32))
    }
    route.push(end)
    this.trip = {
      route: new CatmullRomCurve3(route),
      from: this.target.clone(),
      to: look,
      start: this.camera.fov,
      end: saved?.fov ?? this.baseFov,
      elapsed: 0,
      duration: instant
        ? 0.001
        : clamp(0.6 + start.distanceTo(end) * 0.11 + 0.23 * (route.length - 2), 0.62, 2),
    }
    if (instant) {
      this.offset = this.offsetTarget
      this.update(0.05)
    }
  }
  update(dt: number) {
    const t = this.trip
    if (t) {
      t.elapsed += dt
      const a = clamp(t.elapsed / t.duration, 0, 1)
      const f = a * a * a * (10 - 15 * a + 6 * a * a)
      t.route.getPoint(f, this.camera.position).clamp(min, max)
      this.target.lerpVectors(t.from, t.to, f)
      this.camera.fov = lerp(t.start, t.end, f) + Math.sin(f * Math.PI) * 5
      this.distance = this.camera.position.distanceTo(this.target)
      if (a >= 1) this.trip = undefined
    }
    this.offset = lerp(this.offset, this.offsetTarget, 1 - Math.exp(-9 * dt))
    this.projection()
    this.camera.lookAt(this.target)
  }
  toggleFlight(instant = false) {
    if (this.fly) this.frame('room', true, instant)
    else {
      this.fly = true
      this.trip = undefined
      this.offsetTarget = 0
      this.camera.fov = clamp(this.camera.fov, 56, 80)
    }
  }
  drag(dx: number, dy: number) {
    this.trip = undefined
    const anchor = this.fly ? this.camera.position : this.target
    const moving = this.fly ? this.target : this.camera.position
    polar.setFromVector3(direction.subVectors(moving, anchor))
    polar.theta -= dx * (this.fly ? 2.83 : 4.62)
    polar.phi = clamp(polar.phi + dy * (this.fly ? -2.24 : 3.33), 0.094, Math.PI - 0.094)
    moving.setFromSpherical(polar).add(anchor)
    if (!this.fly) moving.clamp(min, max)
  }
  zoom(delta: number) {
    this.trip = undefined
    const camera = this.camera
    if (this.fly) {
      this.travel(0, 0, -delta * 1.75)
      return
    }
    direction.subVectors(camera.position, this.target).normalize()
    const d = this.distance
    this.distance = clamp(
      d * Math.exp(delta),
      Math.max(this.baseDistance * 0.49, roomLimit),
      this.baseDistance * 1.5,
    )
    camera.position.copy(this.target).addScaledVector(direction, this.distance).clamp(min, max)
    if (this.distance === d || camera.fov < this.baseFov)
      camera.fov = clamp(camera.fov * Math.exp(delta), this.baseFov * 0.35, this.baseFov)
  }
  travel(x: number, y: number, z: number) {
    if (!x && !y && !z) return
    this.trip = undefined
    if (!this.fly) this.toggleFlight()
    direction.subVectors(this.target, this.camera.position).normalize()
    movement.crossVectors(direction, up).normalize().multiplyScalar(x).addScaledVector(direction, z)
    movement.y += y
    const prev = this.camera.position
    const p = movement.add(prev).clamp(min, max)
    // Slide along the edges of the bench and chair rather than crossing the scientist.
    for (const [left, right, bottom, top, near, far] of [
      [-3.12, 3.12, -2.45, 1.12, 0.58, 2.37],
      [-1.31, 1.31, -2.45, 2.48, -0.7, 0.66],
      [-0.56, 0.56, 2.25, 4.06, -0.54, 0.58],
    ]) {
      if (p.x <= left || p.x >= right || p.y <= bottom || p.y >= top || p.z <= near || p.z >= far) continue
      if (prev.z <= near || prev.z >= far) p.z = prev.z
      else if (prev.x <= left || prev.x >= right) p.x = prev.x
      else if (prev.y <= bottom || prev.y >= top) p.y = prev.y
    }
    this.target.add(p).sub(prev)
    prev.copy(p)
  }
}
