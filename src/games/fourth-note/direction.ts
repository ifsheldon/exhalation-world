import { MathUtils, PerspectiveCamera, Vector3 } from 'three'

import type { Message } from './copy'

type Point = [number, number, number]
type Cut = {
  start: number
  eye: Point
  to: Point
  look: Point
  height: number
  width: number
  title: Message
  caption: Message
}

// Timed to the two halves of the inspection stroke. Maintain a separate
// camera so a cut never displaces the player's own view of the workshop.
export const shots: Cut[] = [
  {
    start: 0,
    eye: [3.23, 2.95, 4.3],
    to: [2.88, 2.68, 3.76],
    look: [0.43, 1.95, 0.9],
    height: 2.96,
    width: 2.38,
    title: 'cutControls',
    caption: 'byTouch',
  },
  {
    start: 1.48,
    eye: [1.87, 1.78, 2.66],
    to: [1.47, 1.69, 2.61],
    look: [1.08, 1.41, 1.66],
    height: 0.96,
    width: 1.01,
    title: 'cutKeys',
    caption: 'joint',
  },
  {
    start: 2.34,
    eye: [1.38, 3.37, 1.47],
    to: [1.74, 3.22, 0.82],
    look: [0.155, 3.19, 0.51],
    height: 0.83,
    width: 0.95,
    title: 'cutEyes',
    caption: 'focus',
  },
  {
    start: 3.86,
    eye: [1.77, 4.92, 1.91],
    to: [1.89, 4.99, 0.37],
    look: [0.06, 3.91, -0.06],
    height: 1.72,
    width: 1.84,
    title: 'cutForceps',
    caption: 'traceRow',
  },
  {
    start: 5.23,
    eye: [0.434, 4.091, -0.755],
    to: [0.513, 4.015, -0.689],
    look: [0.306, 3.836, -0.225],
    height: 0.34,
    width: 0.397,
    title: 'cutLeaf',
    caption: 'puff',
  },
  {
    start: 6.86,
    eye: [0.59, 4.97, 0.39],
    to: [-0.48, 4.97, 0.84],
    look: [0, 3.82, 0],
    height: 1.18,
    width: 1.32,
    title: 'cutResponse',
    caption: 'ripple',
  },
  {
    start: 9.56,
    eye: [1.98, 3.54, 2.84],
    to: [3.3, 3.74, 4.57],
    look: [0, 2.78, 0.24],
    height: 4.39,
    width: 3.46,
    title: 'cutObserver',
    caption: 'thought',
  },
]
export const duration = 12

const target = new Vector3()
const moveTo = new Vector3()
export class Director {
  camera = new PerspectiveCamera(45, 1, 0.009, 140)
  private compose(height: number, width: number, x: number, y: number) {
    const cam = this.camera
    cam.aspect = innerWidth / innerHeight
    const distance = target.distanceTo(cam.position)
    cam.fov = MathUtils.radToDeg(2 * Math.atan(Math.max(height, width / cam.aspect) / (2 * distance)))
    cam.lookAt(target)
    cam.updateProjectionMatrix()
    cam.projectionMatrix.elements[8] = x
    cam.projectionMatrix.elements[9] = y
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    return cam
  }
  cover() {
    const portrait = matchMedia('(max-width:720px) and (orientation:portrait)').matches
    this.camera.position.set(3.27, 4.08, 4.08)
    target.set(0, 3.4, 0.06)
    return portrait ? this.compose(4.65, 2.56, 0, -0.36) : this.compose(2.94, 2.9, -0.38, 0)
  }
  take(index: number, t: number, still: boolean) {
    const cut = shots[index]
    const end = shots[index + 1]?.start ?? duration
    const f = still ? 0.5 : MathUtils.smoothstep(t, cut.start, end)
    this.camera.position.fromArray(cut.eye).lerp(moveTo.fromArray(cut.to), f)
    target.fromArray(cut.look)
    return this.compose(cut.height, cut.width, 0, innerWidth / innerHeight < 0.88 ? -0.2 : -0.115)
  }
}
