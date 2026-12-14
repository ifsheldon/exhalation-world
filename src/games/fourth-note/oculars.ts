import * as T from 'three'

type Part = (name: string) => T.Object3D

// Each shutter overlaps its neighbour. Only the portion between the aperture's
// tangent and the circular housing is exposed. Reuse one blade for all 12.
class Diaphragm {
  private readonly geometry = new T.BufferGeometry()
  private readonly points = new T.BufferAttribute(new Float32Array(7 * 3), 3)
  private readonly metal = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.31,
    metalness: 0.68,
  })
  private readonly step = Math.PI / 6
  private readonly rim = 0.078
  private readonly cuts = [0, 0.04, 0.27, 0.5, 0.75, 1]

  constructor() {
    const colors = [0x755c3b, 0xffdf9d, 0x3b5053, 0x263338, 0x222f32, 0x1e292c, 0x10191e]
    this.geometry.setAttribute('position', this.points.setUsage(T.DynamicDrawUsage))
    this.geometry.setAttribute(
      'normal',
      new T.Float32BufferAttribute(
        colors.flatMap(() => [0, 0, 1]),
        3,
      ),
    )
    this.geometry.setAttribute(
      'color',
      new T.Float32BufferAttribute(
        colors.flatMap((c) => new T.Color(c).toArray()),
        3,
      ),
    )
    this.geometry.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6])
    this.geometry.boundingSphere = new T.Sphere(new T.Vector3(), this.rim)
    this.open(0.07)
  }

  mount(iris: T.Object3D) {
    const shutter = new T.InstancedMesh(this.geometry, this.metal, 12)
    for (let i = 0; i < shutter.count; i++) {
      shutter.setMatrixAt(i, new T.Matrix4().makeRotationZ(i * this.step))
    }
    shutter.position.z = 0.006
    iris.add(shutter)
  }

  open(radius: number) {
    this.points.setXYZ(0, radius, radius * Math.tan(this.step / 2), 0)
    const angle = Math.acos(radius / this.rim)
    for (let i = 0; i < this.cuts.length; i++) {
      const a = angle + this.cuts[i] * this.step
      this.points.setXYZ(i + 1, this.rim * Math.cos(a), this.rim * Math.sin(a), 0)
    }
    this.points.needsUpdate = true
  }
}

export class Oculars {
  private readonly barrels: T.Object3D
  private readonly pointer: T.Object3D
  private readonly diaphragm = new Diaphragm()
  private readonly eyes: ReturnType<Oculars['mount']>[]
  private readonly reflection = new T.MeshStandardMaterial({
    color: 0x2a9994,
    emissive: 0x51e6de,
    metalness: 0.36,
    roughness: 0.14,
  })
  private readonly beryl = new Set<T.MeshStandardMaterial>()

  constructor(part: Part) {
    this.barrels = part('Binoculars')
    this.pointer = part('ElevationIndex')
    this.eyes = [this.mount(part, 'West'), this.mount(part, 'East')]
  }

  private mount(part: Part, side: 'West' | 'East') {
    const iris = part(side + 'Iris')
    const pupil = part(side + 'Pupil')
    const hood = part(side + 'Ocular')
    iris.traverse((node) => {
      if (
        node instanceof T.Mesh &&
        node.material instanceof T.MeshStandardMaterial &&
        node.material.name.includes('beryl')
      )
        this.beryl.add(node.material)
    })
    this.diaphragm.mount(iris)
    // The sliding barrel rides on a smaller concentric tube. Its inner end
    // stays inside the front prism's field stop throughout the focus stroke.
    const sleeve = new T.Mesh(
      new T.CylinderGeometry(0.045, 0.045, 1, 32),
      new T.MeshStandardMaterial({ color: 0x8ea5a5, roughness: 0.24, metalness: 0.9 }),
    )
    sleeve.rotation.x = Math.PI / 2
    hood.add(sleeve)
    const rim = new T.Mesh(new T.TorusGeometry(0.083, 0.0024, 8, 56), this.reflection)
    rim.position.z = -0.787
    hood.add(rim)
    const glint = new T.Mesh(new T.SphereGeometry(1, 12, 8), this.reflection)
    glint.scale.set(0.013, 0.006, 0.003)
    glint.rotation.z = -0.47
    pupil.add(glint)
    return {
      iris,
      pupil,
      hood,
      sleeve,
      glint,
      origin: hood.position.z,
      center: pupil.position.clone(),
      sign: side === 'West' ? -1 : 1,
    }
  }

  pose(focus: number, sweep: number, blink: number) {
    // The head stays in its clamp. The rear bridge rotates about the gimbal
    // shaft and drives the magnified elevation reading beside the front prism.
    const elevation = 0.313 - 0.271 * focus + (0.075 + 0.065 * focus) * sweep
    this.barrels.rotation.x = -elevation
    this.pointer.rotation.x = 0.44 - 3.2 * elevation
    const travel = (0.106 + 0.009 * sweep) * focus
    const light = (1 - blink) * T.MathUtils.smoothstep(focus, 0.5, 0.975)
    this.reflection.emissiveIntensity = 0.05 + 2.8 * light
    for (const material of this.beryl) material.emissiveIntensity = 0.56 + 2.15 * light
    this.diaphragm.open((0.057 + 0.016 * focus) * (1 - blink))
    for (const { iris, pupil, hood, sleeve, glint, origin, center, sign } of this.eyes) {
      hood.position.z = origin - travel
      hood.rotation.z = sign * (2.18 * focus + 0.46 * sweep)
      sleeve.position.z = -0.153 + 0.5 * travel
      sleeve.scale.y = 0.01 + travel
      iris.rotation.z = sign * (0.9 * focus + 0.32 * sweep - 0.54 * blink)
      pupil.position.set(
        center.x - sign * 0.006 * (1 - focus),
        center.y + 0.01 * (1 - focus) + 0.005 * sweep,
        center.z,
      )
      const size = 1.1 - 0.25 * focus
      pupil.scale.set(size, size, 1)
      glint.position.set(-0.031 + 0.014 * sweep, 0.037 - 0.008 * focus, 0.022)
    }
  }
}
