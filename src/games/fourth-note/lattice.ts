import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { abs, cos, exp, sin, PI } = Math
const { clamp, smoothstep } = THREE.MathUtils
const V = THREE.Vector3
const Y = new V(0, 1, 0)
const Z = new V(0, 0, 1)
const TERMINAL = 5.55
const TRANSIT = 1.85

// All parts, including the particle trails, share the folds of one bank.
function surface(x: number, row: number, depth = 0, out = new V()) {
  return out.set(
    x,
    row + 0.48 * sin(0.64 * x + 0.3 * row) + 0.046 * x,
    0.34 * sin(0.78 * x + 0.38 * row) +
      0.11 * cos(row * 1.27 - x * 0.55) -
      0.023 * x * x -
      0.024 * row * row +
      depth,
  )
}

// A foil is creased across its width, with a small turned lip at its free end.
// Slightly different tangents across the surface split up the reflected light.
function foil() {
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const uv: number[] = []
  const profile = [0, 0.016, 0.08, 0.18, 0.32, 0.47, 0.61, 0.74, 0.81, 0.85, 0.91, 0.96, 0.987, 1]
  const across = [-1, -0.977, -0.89, -0.7, -0.38, 0, 0.38, 0.7, 0.89, 0.977, 1]
  profile.forEach((v, row) => {
    const tip = Math.max(0, v - 0.82)
    across.forEach((u, col) => {
      const rim = row === profile.length - 1 || abs(u) === 1
      const bend = 0.045 * v * v + tip * 0.29 + 0.018 * u * u + 0.023 * v * sin(4 * u + v * 3)
      positions.push(0.423 * u * (1 - 1.23 * tip), -0.906 * v, bend - (rim ? 0.005 : 0))
      uv.push((u + 1) / 2, v)
      const shade = (0.62 + 0.38 * smoothstep(v, 0, 0.23)) * (rim ? 1.23 : 1)
      colors.push(shade, shade, shade)
      if (row && col) {
        const d = row * across.length + col
        const b = d - across.length
        indices.push(b - 1, d - 1, b, b, d - 1, d)
      }
    })
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

// Roughness follows the fine striations left by rolling the metal.
function grain() {
  const size = 256
  const pixels = new Uint8Array(size * size * 4)
  let seed = 6
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296 - 0.5
  }
  for (let y = 0; y < size; y++) {
    const line = noise()
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      const d = Math.min(x, size - x, y, size - y)
      const roll =
        0.48 * sin(0.037 * x + 0.025 * y) + 0.36 * cos(0.05 * y + 0.066 * x) + 0.16 * sin(0.09 * x - 0.15 * y)
      const etch = d === 7 || d === 10
      pixels[i] = etch ? 35 : 128 + 25 * roll + 24 * line + 23 * noise()
      pixels[i + 1] = etch ? 246 : 165 + 16 * roll + 52 * line + 32 * noise()
      pixels[i + 2] = pixels[i + 3] = 255
    }
  }
  const map = new THREE.DataTexture(pixels, size, size)
  map.generateMipmaps = true
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

// Merge the stationary parts by finish so that individual hinges cost no draws.
function framework(scene: THREE.Scene) {
  const wire = new THREE.MeshStandardMaterial({ color: 0xe5ad62, metalness: 0.92, roughness: 0.24 })
  const oxide = new THREE.MeshStandardMaterial({ color: 0x75432a, metalness: 0.89, roughness: 0.28 })
  const iron = new THREE.MeshStandardMaterial({ color: 0x153a43, metalness: 0.8, roughness: 0.36 })
  const parts = new Map<THREE.Material, THREE.BufferGeometry[]>()
  function add(m: THREE.Material, g: THREE.BufferGeometry) {
    if (!parts.has(m)) parts.set(m, [])
    parts.get(m)!.push(g)
  }
  function tube(m: THREE.Material, points: THREE.Vector3[], radius: number, segments = 10) {
    const path = new THREE.CatmullRomCurve3(points)
    add(m, new THREE.TubeGeometry(path, points.length * 2, radius, segments))
  }
  function ferrule(
    m: THREE.Material,
    at: THREE.Vector3,
    axis: THREE.Vector3,
    r: number,
    h: number,
    segments = 12,
  ) {
    const g = new THREE.CylinderGeometry(r, r, h, segments)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, axis))
    add(m, g.translate(at.x, at.y, at.z))
  }
  for (let row = -6; row <= 7; row++) {
    tube(
      wire,
      Array.from({ length: 39 }, (_, i) => surface((i - 19) * 0.5, row - 0.5)),
      0.026,
    )
  }
  for (const side of [-1, 1]) {
    for (let band = 0; band < 6; band++) {
      tube(
        band === 1 ? wire : oxide,
        Array.from({ length: 39 }, (_, i) =>
          surface((i - 19) * 0.5, side * (6.64 + 0.24 * band), -0.09 * band),
        ),
        band === 1 ? 0.053 : 0.114,
        12,
      )
    }
  }
  for (let col = -10; col <= 9; col++) {
    const x = col + 0.5
    const warp = Array.from({ length: 27 }, (_, i) => surface(x, (i - 13) * 0.5, -0.018))
    tube(oxide, warp, 0.024)
    // Behind the filigree, bundles of feed pipes disappear into the dark.
    for (const d of [-0.32, -0.18, 0, 0.18, 0.32]) {
      tube(
        d === 0 ? oxide : iron,
        warp.map(
          (p) => new V(p.x + d + 0.36 * sin(p.y * 0.59 + x), p.y, p.z - 1.2 - 0.26 * cos(p.y * 0.62 + x)),
        ),
        d === 0 ? 0.103 : 0.057,
        8,
      )
    }
    if (abs(x) < 5.5) {
      // A fine branch behind each hinge supplies its pair of outlets.
      for (let row = -5; row <= 5; row++) {
        const p = surface(x, row + 0.5, -0.13)
        const q = surface(x, row + 0.02, -1.2)
        q.x += 0.36 * sin(q.y * 0.59 + x)
        q.z -= 0.26 * cos(q.y * 0.62 + x)
        tube(oxide, [q, new V(q.x, p.y - 0.17, q.z + 0.23), new V(p.x, p.y - 0.05, p.z - 0.41), p], 0.046, 8)
        ferrule(iron, p, Z, 0.076, 0.116)
        ferrule(wire, p.clone().addScaledVector(Z, 0.069), Z, 0.067, 0.034)
      }
    }
    if (abs(x) !== 5.5) continue
    const side = Math.sign(x)
    for (const d of [-0.26, 0, 0.26]) {
      const spine = Array.from({ length: 27 }, (_, i) => {
        const y = (i - 13) * 0.5
        return surface(x + side * (0.37 + d + 0.14 * sin(y * 0.94)), y, 0.11)
      })
      tube(d ? oxide : wire, spine, d ? 0.113 : 0.135, 16)
    }
    for (const row of [-4, -2, 0, 2, 4]) {
      const p = surface(x + side * 0.37, row)
      const depth = (z: number) => p.clone().addScaledVector(Z, z)
      ferrule(iron, depth(0.19), Z, 0.423, 0.36, 40)
      ferrule(oxide, depth(0.392), Z, 0.405, 0.076, 40)
      ferrule(wire, depth(0.438), Z, 0.329, 0.044, 40)
      ferrule(iron, depth(0.478), Z, 0.296, 0.048, 40)
      for (let k = 0; k < 12; k++) {
        const a = (k * PI) / 6
        ferrule(wire, depth(0.507).add(new V(0.239 * cos(a), 0.239 * sin(a), 0)), Z, 0.021, 0.026, 8)
      }
      ferrule(oxide, depth(0.517), Z, 0.19, 0.063, 24)
      if (row) {
        ferrule(wire, depth(0.57), Z, 0.141, 0.071, 6)
        ferrule(iron, depth(0.613), Z, 0.071, 0.026, 6)
      } else {
        // An exposed collar joins the transmitter and receiver to the test row.
        for (const [offset, r, h, m] of [
          [0.35, 0.15, 0.18, oxide],
          [0.46, 0.148, 0.073, wire],
          [0.537, 0.108, 0.085, iron],
          [0.589, 0.114, 0.031, wire],
        ] as const) {
          const a = new V(-side, 0, 0.54).normalize()
          ferrule(m, depth(0.25).addScaledVector(a, offset), a, r, h, 24)
        }
      }
    }
  }
  for (const [material, geometries] of parts) {
    const joined = mergeGeometries(geometries)
    scene.add(new THREE.Mesh(joined, material))
    geometries.forEach((g) => g.dispose())
  }
}

interface Hinge {
  home: THREE.Matrix4
  x: number
  row: number
  tint: THREE.Color
  phase: number
}

// Both background dust and pulse tracers use soft, optically small point sprites.
function motes(count: number) {
  const geometry = new THREE.BufferGeometry()
  const points = new THREE.BufferAttribute(new Float32Array(count * 3), 3)
  const radiance = new THREE.BufferAttribute(new Float32Array(count * 2), 2)
  geometry.setAttribute('position', points.setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('glow', radiance.setUsage(THREE.DynamicDrawUsage))
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec2 glow;
      varying float brightness;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(glow.x*21./max(.1,-eye.z),1.,144.);
        brightness=glow.y;
      }`,
    fragmentShader: `
      varying float brightness;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        float light=exp(-22.*r)+.36*exp(-5.*r);
        gl_FragColor=vec4(1.,.71,.34,brightness*light);
      }`,
  })
  const cloud = new THREE.Points(geometry, material)
  cloud.frustumCulled = false
  return { cloud, points, radiance, count }
}

export class Lattice {
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(40, 1, 0.05, 110)
  private readonly hinges: Hinge[] = []
  private readonly vanes: THREE.InstancedMesh
  private readonly dust = motes(300)
  private readonly tracers = motes(320)
  private readonly crest = new THREE.PointLight(0xffad47, 0, 5)
  private readonly terminals: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>[] = []
  private flow = 0.65
  private age = Infinity
  private time = 0
  private reach = 0
  private yaw = 0.24
  private pitch = 0.16
  private magnification = 1
  private readonly turn = new THREE.Matrix4()
  private readonly hue = new THREE.Color()
  private readonly trail = new V()
  private readonly fog = new THREE.Fog(0x04131a)

  constructor() {
    this.scene.background = this.fog.color
    this.scene.fog = this.fog
    this.scene.environmentIntensity = 0.335
    this.scene.add(new THREE.HemisphereLight(0xffca73, 0x164c68, 0.38))
    for (const [color, intensity, x, y, z] of [
      [0xffc590, 4.4, -3, 5, 3],
      [0x7adfff, 4.6, 4, 0, -1],
      [0xff8f3a, 3, 0, -2, -3],
    ]) {
      const sun = new THREE.DirectionalLight(color, intensity)
      sun.position.set(x, y, z)
      this.scene.add(sun)
    }
    this.scene.add(this.crest, this.dust.cloud, this.tracers.cloud)
    framework(this.scene)
    for (const side of [-1, 1]) {
      const stone = new THREE.Mesh(
        new THREE.SphereGeometry(0.143, 24, 12),
        new THREE.MeshStandardMaterial({
          color: 0x144448,
          metalness: 0.45,
          roughness: 0.18,
          emissive: 0xffba50,
        }),
      )
      stone.position.copy(surface(side * 5.87, 0, 0.547))
      stone.scale.z = 0.72
      this.scene.add(stone)
      this.terminals.push(stone)
    }
    const alloys = [0xffad32, 0xdf7420, 0xffc251, 0xffca67, 0xe98c27]
    for (let x = -9; x <= 9; x++) {
      if (abs(x) === 6) continue
      for (let row = -6; row <= 6; row++) {
        const p = surface(x, row + 0.5)
        const along = surface(x + 0.25, row + 0.5)
          .sub(surface(x - 0.25, row + 0.5))
          .normalize()
        const normal = along.clone().cross(Y).normalize()
        const up = normal.clone().cross(along).normalize()
        const home = new THREE.Matrix4().makeBasis(along, up, normal).setPosition(p)
        const tint = new THREE.Color(alloys[abs(7 * x + 13 * row) % alloys.length])
        tint.multiplyScalar((abs(x) > 5 ? 0.28 : 1) * (1 - 0.84 * smoothstep(abs(row), 0, 3.5)))
        this.hinges.push({ home, x, row, tint, phase: sin(x * 82 + row * 94) * 2 })
      }
    }
    const texture = grain()
    this.vanes = new THREE.InstancedMesh(
      foil(),
      new THREE.MeshStandardMaterial({
        metalness: 0.95,
        roughness: 0.385,
        vertexColors: true,
        side: THREE.DoubleSide,
        bumpMap: texture,
        bumpScale: 0.017,
        roughnessMap: texture,
      }),
      this.hinges.length,
    )
    this.vanes.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    // Each leaf curls round a pin in two places.
    const curls = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.051, 0.051, 0.12, 16).rotateZ(PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xffcb74, metalness: 0.9, roughness: 0.27 }),
      this.hinges.length * 2,
    )
    this.hinges.forEach(({ home }, i) => {
      curls.setMatrixAt(2 * i, home.clone().multiply(new THREE.Matrix4().makeTranslation(-0.288, 0, 0)))
      curls.setMatrixAt(2 * i + 1, home.clone().multiply(new THREE.Matrix4().makeTranslation(0.288, 0, 0)))
    })
    this.scene.add(curls, this.vanes)
    this.update(0)
    this.vanes.instanceColor?.setUsage(THREE.DynamicDrawUsage)
    this.aim()
  }

  private aim() {
    const aspect = this.camera.aspect
    const height = clamp(14.3 / aspect, 6.6, 41) * this.magnification
    const distance = height / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)))
    const target = new V(0.41, -0.117 * height, 0.37)
    this.camera.position.setFromSphericalCoords(distance, PI / 2 - this.pitch, this.yaw).add(target)
    this.camera.lookAt(target)
    this.fog.near = distance - 0.9
    this.fog.far = distance + 5.6
  }

  resize(aspect: number) {
    this.camera.aspect = aspect
    this.camera.updateProjectionMatrix()
    this.aim()
  }

  move(dx: number, dy: number) {
    this.yaw = clamp(this.yaw - 2.4 * dx, -0.93, 0.93)
    this.pitch = clamp(this.pitch + 1.95 * dy, -0.65, 0.86)
    this.aim()
  }

  zoom(delta: number) {
    this.magnification = clamp(this.magnification * exp(delta), 0.32, 1.24)
    this.aim()
  }

  reset() {
    this.yaw = 0.24
    this.pitch = 0.16
    this.magnification = 1
    this.aim()
  }

  setFlow(value: number) {
    this.flow = clamp(value, 0, 1)
  }

  pulse() {
    this.age = 0
    // The pulse samples the current at the instant the release opens.
    this.reach = Math.min(1, (this.flow / 0.65) ** 1.42)
  }

  update(dt: number) {
    this.time += dt * this.flow
    this.age += dt
    const t = this.time
    const front = this.age / TRANSIT
    const live = this.reach > 0 && this.flow > 0 ? 1 - smoothstep(front, this.reach, this.reach + 0.135) : 0
    const x = TERMINAL * (2 * Math.min(front, this.reach) - 1)
    surface(x, 0, 1.3, this.crest.position)
    this.crest.intensity = live * 27
    this.terminals[0].material.emissiveIntensity = this.flow * 0.5 + live * 4 * exp(-this.age * 5)
    this.terminals[1].material.emissiveIntensity =
      this.reach === 1 ? 3 * smoothstep(front, 0.962, 1) * (1 - smoothstep(front, 1.12, 1.55)) : 0
    for (let i = 0; i < this.hinges.length; i++) {
      const h = this.hinges[i]
      const phase = 2.8 * t - 0.67 * h.x + 0.79 * h.row + 0.43 * h.phase
      const lift = this.flow * (0.795 + 0.435 * sin(phase) + 0.24 * sin(phase * 2.1 + h.phase))
      const dx = x - h.x
      const pulse = live * exp(-(0.51 * dx * dx + 1.02 * h.row * h.row))
      const angle = lift + (1.53 - lift) * pulse
      this.vanes.setMatrixAt(i, this.turn.makeRotationX(-angle).premultiply(h.home))
      this.vanes.setColorAt(i, this.hue.copy(h.tint).multiplyScalar(1 + 8 * pulse))
    }
    this.vanes.instanceMatrix.needsUpdate = true
    if (this.vanes.instanceColor) this.vanes.instanceColor.needsUpdate = true
    this.air(x, live)
  }

  private air(x: number, live: number) {
    const t = this.time
    const { dust, tracers } = this
    for (let i = 0; i < dust.count; i++) {
      const p = ((i * 0.31951 + t * (0.04 + 0.01 * sin(i))) % 1) * 18 - 9
      const y = sin(i * 34) * 4.6 + 0.48 * sin(0.64 * p + 0.3 * i)
      dust.points.setXYZ(i, p, y, 1.06 + cos(i * 62) * 1.3)
      dust.radiance.setXY(i, 3.5 + 2.5 * sin(i), 0.6 * (0.22 + this.flow))
    }
    this.tracers.cloud.visible = live > 0
    if (live) {
      for (let i = 0; i < tracers.count; i++) {
        const u = i / tracers.count
        const h = x - 3.9 * u * u
        const p = surface(h, 0, 1.12, this.trail)
        const roll = i * 65 + this.age * 5
        const width = 0.12 + 0.37 * u
        const alpha = smoothstep(h, -TERMINAL - 0.19, -TERMINAL) * live * (1 - u)
        tracers.points.setXYZ(i, h, p.y + width * sin(roll) + 0.11 * sin(6 * u), p.z + width * cos(roll))
        const halo = i % 8 === 0
        tracers.radiance.setXY(i, halo ? 76 : i % 4 === 0 ? 15 : 4.6, halo ? alpha * 0.16 : alpha)
      }
      tracers.points.needsUpdate = tracers.radiance.needsUpdate = true
    }
    dust.points.needsUpdate = dust.radiance.needsUpdate = true
  }
}
