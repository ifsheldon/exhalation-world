import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { cos, sin, PI } = Math
const { lerp } = T.MathUtils
const brass = 0xe29532,
  bronze = 0x854017,
  gold = 0xffcd66,
  glint = 0xffefae
const white = 0xfff2d1,
  blue = 0x163755,
  ink = 0x09192e,
  teal = 0x206a83
const scarlet = 0xd82318,
  wine = 0x881022
type Point = [number, number, number]
const metal = new T.MeshPhongMaterial({
  vertexColors: true,
  specular: 0x514230,
  shininess: 32,
  side: T.DoubleSide,
})
const light = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })

function joint(parent: T.Group, x = 0, y = 0, z = 0) {
  const node = new T.Group()
  node.position.set(x, y, z)
  parent.add(node)
  return node
}

// Batch each rigid part once. All the engraved edges, rivets and vanes on
// a wing share two draw calls, one on either side of the wrist pivot.
class Inlay {
  private readonly parts: T.BufferGeometry[] = []

  plate(geometry: T.BufferGeometry, tint?: number) {
    geometry.deleteAttribute('uv')
    if (tint !== undefined) {
      const color = new T.Color(tint)
      const rgb = new Float32Array(3 * geometry.attributes.position.count)
      for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i)
      geometry.setAttribute('color', new T.BufferAttribute(rgb, 3))
    }
    this.parts.push(geometry)
  }

  mount(parent: T.Group, finish: T.Material = metal) {
    const geometry = mergeGeometries(this.parts)
    this.parts.length = 0
    parent.add(new T.Mesh(geometry, finish))
  }

  bead(tint: number, x: number, y: number, z: number, a: number, b = a, c = a) {
    const n = Math.max(a, b, c) > 0.09 ? 26 : 12
    this.plate(new T.SphereGeometry(1, n, n / 2).scale(a, b, c).translate(x, y, z), tint)
  }

  ring(tint: number, x: number, y: number, z: number, radius: number, rim: number, tilt = 0) {
    this.plate(new T.TorusGeometry(radius, rim, 6, 32).rotateY(tilt).translate(x, y, z), tint)
  }

  line(tint: number, radius: number, ...points: Point[]) {
    const route = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    this.plate(new T.TubeGeometry(route, points.length === 2 ? 1 : points.length * 3, radius, 6), tint)
  }

  stud(x: number, y: number, z: number, r: number) {
    this.bead(bronze, x, y, z, r, r, r * 0.35)
    this.ring(gold, x, y, z + r * 0.22, r * 0.87, r * 0.12)
    this.bead(ink, x, y, z + r * 0.24, r * 0.68, r * 0.68, r * 0.22)
    this.bead(brass, x, y, z + r * 0.4, r * 0.49, r * 0.49, r * 0.21)
    this.bead(glint, x, y, z + r * 0.56, r * 0.25, r * 0.25, r * 0.12)
  }

  // Cambered lenticular feather. Its central ridge catches the light
  // independently of the edge. The two outer bands form the brass piping.
  feather(a: Point, b: Point, width: number, bend: number, color: number, tip = color) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1]
    const span = Math.hypot(dx, dy)
    const nx = -dy / span,
      ny = dx / span
    const p: number[] = [],
      rgb: number[] = [],
      index: number[] = []
    const cols = [-1, -0.91, -0.84, -0.18, -0.04, 0.04, 0.18, 0.82, 0.89, 1]
    const count = cols.length
    const rows = [0, 0.07, 0.2, 0.36, 0.48, 0.6, 0.7, 0.76, 0.8, 0.83, 0.87, 0.93, 0.97, 1]
    const paint = new T.Color()
    for (const [i, t] of rows.entries()) {
      const swell = Math.max(0.006, Math.pow(sin(PI * t), 0.68) * (1.31 - 0.68 * t))
      const z = lerp(a[2], b[2], t) + 0.018 * sin(t * PI)
      for (const [j, v] of cols.entries()) {
        const offset = bend * 4 * t * (1 - t) + width * 0.5 * v * swell
        p.push(
          a[0] + dx * t + nx * offset,
          a[1] + dy * t + ny * offset,
          z + width * swell * (0.23 * (1 - Math.abs(v)) - 0.08 * v),
        )
        const field = t >= 0.83 ? tip : color
        const edge = Math.abs(v) > 0.88
        const rib = Math.abs(v) < 0.05 && t < 0.7 && width > 0.08
        paint.setHex(edge ? brass : rib ? gold : field)
        paint.multiplyScalar(0.78 + 0.18 * v + 0.24 * t).toArray(rgb, rgb.length)
        if (i && j) {
          const n = i * count + j
          index.push(n - count - 1, n - 1, n, n - count - 1, n, n - count)
        }
      }
    }
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    shape.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    shape.setIndex(index)
    shape.computeVertexNormals()
    this.plate(shape)
  }
}

function wing(parent: T.Group, side: number) {
  const base = joint(parent, -0.008, 0.079, 0.217 * side)
  base.scale.z = side
  const arm = joint(base)
  const hand = joint(arm, 0.091, 0.503, 0.027)
  const work = new Inlay()
  // Long primaries fan out behind the wrist. Raised leading feathers
  // overlap the trailing ones to make a continuous, ribbed surface.
  for (let i = 0; i < 7; i++) {
    const u = i / 6
    work.feather(
      [-0.23 * u, -0.14 * u, -u * 0.072],
      [-0.43 - 0.56 * sin(1.76 * u), 0.886 - 0.53 * u - 0.131 * u * u, -0.12 * u],
      0.176 + 0.042 * u,
      0.087 - 0.078 * u,
      i % 2 ? 0x163b5b : blue,
      white,
    )
  }
  for (let i = 0; i < 6; i++) {
    const u = i / 5
    work.feather(
      [-0.12 * u, -0.1 * u, 0.018 - 0.03 * u],
      [-0.2 - 0.526 * sin(1.41 * u), 0.555 - 0.54 * u, 0.073 - 0.069 * u],
      0.175,
      0.044,
      teal,
      glint,
    )
  }
  work.feather([0.018, -0.031, 0.04], [-0.497, 0.253, 0.05], 0.192, 0.015, teal)
  work.feather([-0.034, -0.036, 0.1], [-0.191, 0.525, 0.08], 0.143, 0.033, white)
  work.mount(hand)
  for (let i = 0; i < 6; i++) {
    const u = i / 5
    work.feather(
      [0.025, 0.49 - 0.43 * u, -0.034 - 0.06 * u],
      [-0.811 + 0.234 * u, 0.616 - 0.726 * u, -0.126 - 0.044 * u],
      0.206,
      0.031,
      blue,
      white,
    )
  }
  for (let i = 0; i < 5; i++) {
    const u = i / 4
    work.feather(
      [0.013, 0.41 - 0.31 * u, 0.02],
      [-0.527 + 0.129 * u, 0.61 - 0.62 * u, 0.028 - 0.036 * u],
      0.203,
      0.063,
      teal,
      glint,
    )
  }
  for (let i = 0; i < 3; i++) {
    work.feather(
      [0.008, 0.036 + i * 0.097, 0.048],
      [-0.353 + 0.088 * i, 0.154 + 0.18 * i, 0.093],
      0.219,
      0.027,
      white,
    )
  }
  work.feather([-0.006, 0.074, 0.021], [-0.142, 0.49, 0.053], 0.268, 0.093, white)
  work.feather([-0.026, 0.487, 0.009], [-0.416, 0.417, 0.093], 0.215, 0.07, teal)
  work.line(bronze, 0.034, [0, 0, 0], [-0.053, 0.211, 0.033], [0.091, 0.503, 0.034])
  work.line(gold, 0.019, [0.011, 0, 0.039], [-0.036, 0.201, 0.067], [0.101, 0.503, 0.068])
  work.feather([-0.015, 0.012, 0.063], [0.11, 0.485, 0.079], 0.107, -0.075, white)
  work.stud(0.091, 0.503, 0.092, 0.069)
  work.ring(gold, 0.091, 0.503, -0.012, 0.045, 0.009)
  work.bead(blue, 0.091, 0.503, -0.012, 0.041, 0.041, 0.012)
  work.bead(gold, 0.091, 0.503, -0.023, 0.016)
  work.stud(-0.042, 0.214, 0.089, 0.04)
  work.mount(arm)
  work.stud(0, 0, 0.078, 0.117)
  work.ring(glint, 0, 0, 0.115, 0.084, 0.005)
  for (let i = 0; i < 12; i++) {
    const t = (i * PI) / 6
    work.bead(gold, 0.071 * cos(t), 0.071 * sin(t), 0.122, 0.006)
  }
  work.mount(base)
  return { arm, hand }
}

function head(parent: T.Group) {
  const neck = joint(parent, 0.285, 0.105)
  const face = joint(neck, 0.091, 0.065)
  const work = new Inlay()
  work.bead(white, 0, 0, 0, 0.262, 0.235, 0.233)
  // A little dark hood and a swept-back pair of crests.
  work.bead(blue, -0.052, 0.081, 0, 0.244, 0.174, 0.203)
  for (const s of [-1, 1]) {
    work.feather([0.074, 0.168, 0.072 * s], [-0.334, 0.298, 0.073 * s], 0.093, 0.033, teal, gold)
    work.feather([-0.069, 0.149, 0.106 * s], [-0.373, 0.199, 0.114 * s], 0.082, 0.017, blue, gold)
    work.line(
      gold,
      0.009,
      [-0.231, 0.144, s * 0.075],
      [-0.093, 0.166, s * 0.172],
      [0.084, 0.167, s * 0.138],
      [0.189, 0.109, s * 0.095],
    )
    work.line(
      brass,
      0.007,
      [-0.239, -0.042, 0.098 * s],
      [-0.121, -0.08, 0.193 * s],
      [0.029, -0.117, 0.196 * s],
      [0.17, -0.073, 0.161 * s],
    )
    work.bead(brass, -0.105, -0.09, s * 0.2, 0.012)
    work.bead(brass, -0.065, -0.109, s * 0.197, 0.009)
  }
  // A short hooked brass beak, split along the hinge line.
  work.plate(
    new T.ConeGeometry(0.101, 0.253, 8)
      .scale(1, 1, 0.802)
      .rotateZ(-PI / 2 - 0.119)
      .translate(0.334, -0.03, 0),
    brass,
  )
  work.plate(
    new T.ConeGeometry(0.088, 0.242, 8)
      .scale(1, 1, 0.92)
      .rotateZ(-PI / 2 + 0.023)
      .translate(0.321, -0.068, 0),
    bronze,
  )
  for (const s of [-1, 1]) {
    work.line(ink, 0.006, [0.216, -0.055, 0.077 * s], [0.308, -0.053, 0.052 * s], [0.45, -0.047, 0.002 * s])
    work.bead(bronze, 0.263, 0.002, 0.058 * s, 0.017, 0.009, 0.008)
  }
  work.mount(face)
  const eyes: T.Group[] = []
  for (const s of [-1, 1]) {
    const lens = joint(face, 0.094, 0.035, 0.212 * s)
    lens.rotation.y = s > 0 ? 0.31 : PI - 0.31
    work.bead(blue, 0, 0, -0.025, 0.126, 0.13, 0.047)
    work.ring(bronze, 0, 0, 0.001, 0.109, 0.014)
    work.ring(gold, 0, 0, 0.018, 0.104, 0.011)
    work.bead(ink, 0, 0, 0.017, 0.096, 0.096, 0.033)
    work.ring(brass, 0, 0, 0.037, 0.077, 0.005)
    work.mount(lens)
    const eye = joint(lens, 0, 0, 0.044)
    eyes.push(eye)
    work.bead(0x26a6b5, 0, 0, 0, 0.066, 0.066, 0.02)
    work.ring(0x75f5eb, 0, 0, 0.015, 0.051, 0.007)
    work.bead(0x011627, 0.009, 0.001, 0.009, 0.046, 0.052, 0.028)
    work.bead(0xffffff, 0.025, 0.031, 0.029, 0.016)
    work.bead(0xd3fffa, -0.012, -0.024, 0.03, 0.006)
    work.mount(eye, light)
  }
  return { neck, eyes }
}

function tailFan(parent: T.Group) {
  const fan = joint(parent, -0.431, 0.015, 0)
  // The tail has its own roll axis so the fork can steer independently.
  const work = new Inlay()
  for (let i = 0; i <= 6; i++) {
    const v = i / 3 - 1,
      k = Math.abs(v)
    work.feather(
      [0, 0.071 * v, -0.056 * k],
      [-0.409 - 0.41 * k * k, 0.315 * v, -0.078 * k],
      0.146,
      -0.051 * v,
      blue,
      white,
    )
  }
  for (let i = 0; i < 5; i++) {
    const v = i * 0.5 - 1
    work.feather(
      [0, 0.043 * v, 0.01],
      [-0.32 - 0.048 * Math.abs(v), 0.184 * v, 0.033],
      0.118,
      0.02 * v,
      teal,
      gold,
    )
  }
  work.mount(fan)
  return fan
}

function mail(parent: T.Group) {
  const hook = joint(parent, 0.114, -0.193, 0.155)
  const work = new Inlay()
  for (const s of [-1, 1]) {
    work.line(bronze, 0.011, [0, 0.02, 0], [0.123 * s, -0.069, 0])
    work.ring(brass, 0.123 * s, -0.066, 0, 0.024, 0.007)
  }
  work.plate(new T.BoxGeometry(0.335, 0.194, 0.021).translate(0, -0.185, 0.008), brass)
  work.plate(new T.BoxGeometry(0.322, 0.181, 0.024).translate(0, -0.185, 0.009), white)
  for (const s of [-1, 1]) {
    work.line(0xba8764, 0.003, [s * 0.158, -0.27, 0.022], [0, -0.149, 0.022])
    work.line(0x87432d, 0.006, [s * 0.159, -0.103, 0.024], [0, -0.2, 0.024])
  }
  work.bead(wine, 0, -0.203, 0.03, 0.044, 0.044, 0.013)
  work.bead(scarlet, 0, -0.2, 0.038, 0.041, 0.042, 0.012)
  work.ring(0xfa8240, 0, -0.199, 0.049, 0.028, 0.003)
  work.bead(gold, 0, -0.197, 0.051, 0.012, 0.018, 0.006)
  work.mount(hook)
  return hook
}

function feet(parent: T.Group) {
  const legs = joint(parent, -0.102, -0.186)
  const work = new Inlay()
  for (const s of [-1, 1]) {
    const z = 0.071 * s
    work.line(brass, 0.019, [0, 0, z], [-0.053, -0.157, z])
    work.bead(bronze, -0.053, -0.157, z, 0.034)
    work.line(gold, 0.016, [-0.053, -0.157, z], [-0.019, -0.288, z])
    for (const dx of [-0.088, 0.113]) {
      work.line(bronze, 0.012, [-0.019, -0.288, z], [dx * 0.52 - 0.019, -0.315, z], [dx - 0.019, -0.333, z])
    }
  }
  work.mount(legs)
  return legs
}

function torso(parent: T.Group) {
  const work = new Inlay()
  const shape = new T.SphereGeometry(1, 32, 28)
  const p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getY(i),
      r = (1 + 0.31 * x) * 0.256
    p.setXYZ(i, x * 0.53 - 0.107, -p.getX(i) * r * 1.079, p.getZ(i) * r)
  }
  shape.computeVertexNormals()
  work.plate(shape, white)
  for (const [x, r] of [
    [-0.448, 0.156],
    [-0.393, 0.184],
    [-0.273, 0.22],
  ]) {
    work.ring(bronze, x, 0, 0, r, 0.019, PI / 2)
    work.ring(gold, x + 0.007, 0, 0, r + 0.007, 0.014, PI / 2)
  }
  // The scarf, knot and mail loop all move with the keel.
  for (const k of [-1, 0, 1]) {
    work.plate(
      new T.TorusGeometry(0.236, 0.05 - 0.006 * Math.abs(k), 9, 36)
        .rotateY(PI / 2)
        .rotateZ(0.406)
        .translate(0.204 + 0.031 * k, 0.05 + 0.018 * k, 0),
      k === -1 ? wine : scarlet,
    )
  }
  work.bead(wine, 0.225, -0.049, 0.245, 0.068, 0.059, 0.059)
  work.bead(scarlet, 0.232, -0.046, 0.264, 0.071, 0.058, 0.061)
  work.stud(0.23, -0.047, 0.31, 0.037)
  work.line(brass, 0.015, [0.247, -0.084, 0.239], [0.21, -0.184, 0.187], [0.119, -0.203, 0.157])
  work.ring(gold, 0.119, -0.203, 0.157, 0.026, 0.01)
  work.mount(parent)
}

// A narrow selvedge follows the fabric, including its forked end. Moving the
// centre line first keeps the two sides in phase as the wind curves the silk.
class Scarf {
  private readonly segments = 40
  private readonly cols = [-1, -0.9, -0.83, -0.73, -0.66, -0.35, 0, 0.44, 0.74, 0.87, 1]
  private readonly silk = new T.BufferGeometry()
  private readonly p = new T.BufferAttribute(new Float32Array((this.segments + 1) * this.cols.length * 3), 3)
  constructor(
    parent: T.Group,
    private readonly shorter: boolean,
  ) {
    const rgb: number[] = [],
      indices: number[] = []
    const colors = [
      wine,
      scarlet,
      0xffbb52,
      0xffbb52,
      scarlet,
      0xb9181d,
      scarlet,
      0xf33917,
      scarlet,
      0xfd593a,
      0xff9057,
    ]
    for (let i = 0; i <= this.segments; i++)
      for (const [j, tint] of colors.entries()) {
        new T.Color(tint).toArray(rgb, rgb.length)
        if (i && j) {
          const n = i * colors.length + j,
            m = n - colors.length
          indices.push(m - 1, n - 1, n, m - 1, n, m)
        }
      }
    this.silk.setIndex(indices)
    this.silk.setAttribute('position', this.p.setUsage(T.DynamicDrawUsage))
    this.silk.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    this.silk.boundingSphere = new T.Sphere(new T.Vector3(-0.61, -0.331, 0.24), 1.3)
    parent.add(new T.Mesh(this.silk, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })))
  }

  flow(time: number, perch: number, flap: number) {
    const secondary = this.shorter
    const drift = 4.6 * time
    for (let i = 0; i <= this.segments; i++) {
      const t = i / this.segments
      const w = (secondary ? 0.045 : 0.076) * (0.49 + 0.51 * Math.min(1, t * 4))
      const phase = t * 10.1 - drift + (secondary ? 1.3 : 0)
      const twist = sin(phase),
        pitch = cos(phase)
      const extension = t * (secondary ? 1.365 : 1.747) * (1 - 0.36 * perch)
      const x = 0.235 - extension - 0.16 * perch * sin(t * PI * 0.813)
      const y =
        -0.042 -
        0.047 * perch * Math.min(1, 6 * t) -
        (secondary ? 0.36 : 0.266) * (1 - Math.exp(-t * 4)) +
        (0.038 + 0.112 * t + 0.029 * flap) * (1 - 0.44 * perch) * twist * Math.min(1, t * 4) +
        perch * (0.028 + 0.19 * t * t)
      const z =
        0.297 +
        0.062 * sin(phase * 0.64) * t +
        (0.089 - 0.207 * perch) * Math.min(1, 3 * t) -
        (secondary ? 0.23 * t : 0)
      const notch = 0.118 * Math.pow(t, 9)
      for (let j = 0; j < this.cols.length; j++) {
        const v = this.cols[j]
        const end = notch * (1 - Math.abs(v))
        this.p.setXYZ(
          i * this.cols.length + j,
          x + end + w * v * pitch * 0.54,
          y + v * w,
          z + w * (v * 0.53 * twist - 0.24 * v * v),
        )
      }
    }
    this.p.needsUpdate = true
    this.silk.computeVertexNormals()
  }
}

export class Swift {
  readonly root = new T.Group()
  private readonly body = joint(this.root)
  private readonly head = head(this.body)
  private readonly wings = [wing(this.body, -1), wing(this.body, 1)]
  private readonly tail = tailFan(this.body)
  private readonly letter = mail(this.body)
  private readonly feet = feet(this.body)
  private readonly ribbons = [new Scarf(this.body, false), new Scarf(this.body, true)]

  constructor() {
    torso(this.body)
    this.pose(0, 0, 0, 0)
  }

  // Pass absolute seconds, flight effort [0, 1], bank [-1, 1] and the
  // landing blend [0, 1]. The caller owns the world transform of root.
  pose(time: number, flap: number, bank: number, perched: number) {
    const air = 1 - perched
    const phase = time * 10.9 + 0.23 * sin(time * 1.87)
    const stroke = cos(phase)
    const pitch = lerp(0.019 - 0.059 * flap * stroke, 0.59 + 0.021 * sin(2.6 * time), perched)
    this.body.rotation.set(-0.175 + bank * 0.6 * air, -0.19, pitch, 'ZYX')
    this.body.position.y = air * 0.025 * flap * sin(phase) + 0.011 * sin(2.2 * time)
    const peek = Math.pow(Math.max(0, cos(time * 1.59)), 6)
    this.head.neck.rotation.z = -pitch * 0.81 + 0.042 * sin(1.98 * time) - peek * (0.12 + 0.14 * perched)
    this.head.neck.rotation.y = -0.22 * peek - 0.088 * cos(time * 1.67)
    const blink = 1 - 0.974 * Math.pow(Math.max(0, cos(time * 1.52 + 1.684)), 280)
    for (const eye of this.head.eyes) eye.scale.y = blink
    for (const { arm, hand } of this.wings) {
      const spread = lerp(0.69 + 0.081 * sin(time * 2.84), 1.23 - 0.946 * stroke, flap)
      arm.rotation.set(air * spread, 0, lerp(0.092, 0.941, perched), 'ZXY')
      arm.scale.set(1 - 0.36 * perched, 1 - 0.34 * perched, 1)
      hand.rotation.x = air * (0.097 - 0.391 * flap * sin(phase))
      hand.rotation.z = lerp(0.077 + 0.118 * flap * sin(phase), 0.39, perched)
    }
    this.tail.rotation.x = -1.08 + 0.17 * sin(time * 2.88) - bank * 0.34
    this.tail.rotation.z = 0.055 * cos(time * 3.48) - 0.074 * flap * sin(phase)
    this.letter.rotation.z = -pitch + lerp(-0.264, 0.164, perched) + 0.103 * sin(phase * 0.45)
    this.feet.rotation.z = lerp(-1.66, -pitch, perched)
    this.feet.scale.y = lerp(0.55, 1, perched)
    for (const ribbon of this.ribbons) ribbon.flow(time, perched, flap)
  }
}
