import * as T from 'three'
import { Swift } from './swift'
import { clamp, span, type Flight, type Point } from './journey'
import { scenes, type Scene } from './letters'

export const paintings = {} as Record<Scene, HTMLImageElement>
export function loadArt() {
  return Promise.all(
    scenes.map(async (name) => {
      const img = document.querySelector<HTMLImageElement>('img[data-scene="' + name + '"]')
      if (!img) throw new Error('Missing painting for ' + name)
      paintings[name] = img
      await img.decode()
    }),
  )
}

// The orthographic camera follows the bird, not the sky. Only its small
// transparent canvas needs a depth buffer, even on a large desktop.
class Courier {
  private bird = new Swift()
  private stage = new T.Scene()
  private eye = new T.OrthographicCamera(-1.8, 1.8, 1.8, -1.8, 0.1, 25)
  private renderer: T.WebGLRenderer
  constructor(canvas: HTMLCanvasElement, ctx: WebGL2RenderingContext) {
    this.renderer = new T.WebGLRenderer({ canvas, context: ctx, alpha: true, antialias: true })
    this.eye.position.set(1, 1.5, 7)
    this.eye.lookAt(0, 0, 0)
    const key = new T.DirectionalLight(0xffe4c1, 2.2)
    key.position.set(4, 6, 4)
    const rim = new T.DirectionalLight(0xffcb82, 3)
    rim.position.set(-4, 3, -3)
    this.stage.add(this.bird.root, key, rim, new T.HemisphereLight(0xfff3df, 0x96a9ca, 1.6))
  }
  render(time: number, flap: number, bank: number, size: number) {
    const pixels = Math.min(1300, Math.ceil(size * Math.min(2, devicePixelRatio)))
    if (this.renderer.domElement.width !== pixels) this.renderer.setSize(pixels, pixels, false)
    this.bird.pose(time, flap, bank, 0)
    this.renderer.render(this.stage, this.eye)
  }
}

const tau = 2 * Math.PI
const { sin, cos } = Math
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const motes = Array.from({ length: 75 }, () => ({
  u: Math.random(),
  v: Math.random(),
  size: 0.4 + Math.random() * 2.6,
  drift: 0.2 + 0.95 * Math.random(),
}))

type Burst = Point & { at: number }
export class Sky {
  private canvas = document.querySelector<HTMLCanvasElement>('#sky')!
  private c = this.canvas.getContext('2d', { alpha: false })!
  private sprite = document.querySelector<HTMLElement>('#swift')!
  private courier?: Courier
  private facing = 1
  private bursts: Burst[] = []
  private t = 0
  private entered = 0
  private scroll = 0
  private factor = 1
  private w = 0
  private h = 0
  constructor() {
    const canvas = this.sprite.querySelector('canvas')!
    const ctx = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true })
    if (ctx) this.courier = new Courier(canvas, ctx)
    else this.sprite.classList.add('paper')
    this.resize()
  }
  resize() {
    const ratio = Math.min(2, devicePixelRatio)
    this.w = this.canvas.clientWidth
    this.h = this.canvas.clientHeight
    this.canvas.width = this.w * ratio
    this.canvas.height = this.h * ratio
    this.c.setTransform(ratio, 0, 0, ratio, 0, 0)
    // Keep at least one ring and its approach visible on a narrow phone.
    this.factor = clamp(this.h, this.w / 1.65, this.w / 1.04)
  }
  start(time: number) {
    this.entered = time
    this.bursts = []
    this.scroll = 0
    this.facing = 1
  }
  project(p: Point) {
    return { x: p.x * this.factor - this.scroll, y: p.y * this.h }
  }
  toWorld(x: number, y: number) {
    return { x: clamp((x + this.scroll) / this.factor, 0.09, span - 0.09), y: clamp(y / this.h, 0.21, 0.8) }
  }
  spark(p: Point) {
    this.bursts.push({ ...p, at: this.t })
  }
  private glitter() {
    const { c, t, w, h } = this
    c.save()
    for (const m of motes) {
      const x = ((m.u + t * m.drift * 0.016 - (this.scroll * m.drift) / w + 9) % 1) * w
      const y = m.v * h + sin(t * m.drift + 8 * m.u) * 16
      c.globalAlpha = 0.34 + 0.27 * cos(2 * t + 34 * m.v)
      c.fillStyle = m.size > 2.6 ? '#ffcc6b' : '#fffad8'
      c.beginPath()
      c.arc(x, y, m.size, 0, tau)
      c.fill()
    }
    this.bursts = this.bursts.filter((b) => t - b.at < 0.94)
    for (const b of this.bursts) {
      const { x, y } = this.project(b)
      const u = t - b.at
      c.globalAlpha = 1 - u
      for (let j = 0; j < 27; j++) {
        const d = (44 + 55 * (j % 4)) * (1 - (1 - u) ** 3)
        const a = j * 2.4
        c.fillStyle = j % 2 ? '#ffbd48' : '#fffbea'
        c.beginPath()
        c.arc(x + cos(a) * d, y + sin(a) * d + 48 * u * u, 4 * (1 - u), 0, tau)
        c.fill()
      }
    }
    c.restore()
  }
  private route(f: Flight) {
    const { c, t } = this
    c.save()
    c.beginPath()
    let last = this.project({ x: 0.18, y: 0.52 })
    c.moveTo(last.x, last.y)
    for (const i of [0, 1, 2, 4]) {
      const p = this.project(f.marks[i])
      const mid = (last.x + p.x) * 0.5
      c.bezierCurveTo(mid, last.y, mid, p.y, p.x, p.y)
      last = p
    }
    c.setLineDash([2, 10])
    c.lineCap = 'round'
    c.lineDashOffset = -t * 12
    c.lineWidth = 4
    c.strokeStyle = '#442d2277'
    c.stroke()
    c.lineWidth = 2.4
    c.strokeStyle = '#fff7cf'
    c.stroke()
    c.restore()
  }
  private postmarkTrail(x: number, y: number, size: number) {
    const { c, w, h, t } = this
    c.save()
    c.beginPath()
    c.moveTo(-20, h * 0.67)
    c.bezierCurveTo(0.22 * w, h * 0.97, x - size * 0.79, y + size * 0.31, x - size * 0.59, y + size * 0.2)
    c.bezierCurveTo(
      x - size * 0.32,
      y + size * 0.04,
      x - size * 0.67,
      y + size * 0.015,
      x - size * 0.69,
      y + size * 0.16,
    )
    c.quadraticCurveTo(x - size * 0.7, y + size * 0.32, x - size * 0.32, y + size * 0.13)
    c.lineWidth = 1.8
    c.setLineDash([5, 8])
    c.lineDashOffset = -t * 13
    c.strokeStyle = '#963c2790'
    c.stroke()
    c.restore()
  }
  private show(x: number, y: number, size: number, flap: number, bank: number, pitch: number) {
    this.sprite.hidden = false
    this.sprite.style.width = size + 'px'
    this.sprite.style.transform =
      'translate3d(' +
      (x - size / 2) +
      'px,' +
      (y - size / 2) +
      'px,0) scaleX(' +
      this.facing +
      ') rotate(' +
      pitch +
      'rad)'
    this.courier?.render(this.t, flap, bank, size)
  }
  // Register the moving enamel dial with the bezel on the clock tower.
  // Its final sweep only plays as the player arrives at the fair.
  private noon(x: number, y: number, w: number, h: number, sweep: number) {
    const c = this.c
    c.save()
    c.translate(x + w * 0.849, y + h * 0.547)
    c.scale(w * 0.000566, h * 0.001207)
    const glow = c.createRadialGradient(-25, -15, 8, 0, 0, 102)
    glow.addColorStop(0, '#fff7df')
    glow.addColorStop(0.82, '#ffe5af')
    glow.addColorStop(1, '#d8924a')
    c.fillStyle = glow
    c.strokeStyle = '#935322'
    c.lineWidth = 3
    c.beginPath()
    c.arc(0, 0, 100, 0, tau)
    c.fill()
    c.stroke()
    c.fillStyle = '#925025'
    for (let i = 0; i < 60; i++) {
      if (i % 5 === 0) c.fillRect(-1.6, -98, 3.2, 17)
      else c.fillRect(-0.7, -98, 1.4, 6)
      c.rotate(tau / 60)
    }
    c.lineWidth = 1
    c.beginPath()
    c.arc(0, 0, 79, 0, tau)
    c.strokeStyle = '#a15d2a64'
    c.stroke()
    c.shadowColor = '#9c592e85'
    c.shadowOffsetX = 2
    c.shadowOffsetY = 2
    for (const hand of [12, 1]) {
      c.save()
      c.rotate(-sweep / hand)
      if (hand === 12) c.scale(1.52, 0.69)
      c.lineWidth = 1.7
      c.strokeStyle = '#6f371f'
      c.fillStyle = '#cc8d33'
      const p = new Path2D(
        'M-2 11 L-2 -36 Q-11 -44 0 -58 Q11 -44 2 -36 L2 11 Z M0 -55 L-4 -45 L0 -41 L4 -45Z M-2 -56 L0 -89 L2 -56Z',
      )
      c.fill(p, 'evenodd')
      c.stroke(p)
      c.restore()
    }
    c.beginPath()
    c.arc(0, 0, 8, 0, tau)
    c.fillStyle = '#b37727'
    c.fill()
    c.restore()
  }
  draw(time: number, scene: Scene, home: boolean, f?: Flight, fair?: 'approach' | 'noon') {
    const { w, h, c, factor } = this
    const t = (this.t = reduced.matches ? 0 : time)
    const max = span * factor - w
    const phone = w / h < 0.92
    this.scroll = f ? clamp(f.position.x * factor - w * (phone ? 0.32 : 0.38), 0, max) : 0
    const ratio = f ? this.scroll / max : home ? (phone ? 0.26 : 0.7) : fair && phone ? 0.9 : 0.77
    const current = paintings[scene]
    const scale = Math.max(w / current.width, h / current.height) * (f ? 1.15 : 1.025)
    const dw = scale * current.width,
      dh = scale * current.height
    const left = (w - dw) * ratio,
      top = (h - dh) * (f ? 0.48 : home ? 0.35 : 0.45)
    c.drawImage(current, left, top, dw, dh)
    if (fair) {
      const remaining = fair === 'noon' || reduced.matches ? 0 : clamp(1 - (time - this.entered) / 2.7, 0, 1)
      this.noon(left, top, dw, dh, remaining * remaining * 1.45)
    }
    if (home) {
      const size = phone ? Math.min(w * 0.96, h * 0.53) : Math.min(h * 0.81, w * 0.5)
      const x = w * (phone ? 0.56 : 0.679) + size * 0.012 * sin(t * 0.96)
      const y = (phone ? h * 0.295 : h * 0.446) + size * 0.017 * sin(t * 1.54)
      if (!phone) this.postmarkTrail(x, y, size)
      this.show(x, y, size, 0.16 + 0.1 * sin(1.22 * t), 0.16 * sin(0.93 * t), -0.09 + 0.05 * cos(0.9 * t))
    } else if (f) {
      this.route(f)
      const { x, y } = this.project(f.position)
      const v = f.velocity
      if (Math.abs(v.x) > 0.08) this.facing = Math.sign(v.x)
      const size = clamp(h * 0.245, 112, Math.min(w * 0.42, 285))
      this.show(
        x,
        y + 4 * sin(t * 2.6),
        size,
        0.37 + 0.58 * clamp(Math.hypot(v.x, v.y) * 1.6, 0, 1),
        v.y * 0.72,
        v.y * 0.53,
      )
    } else this.sprite.hidden = true
    if (!reduced.matches) this.glitter()
  }
}
