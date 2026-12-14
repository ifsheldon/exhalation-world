import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { Observer, prisms } from './camera'
import { enclose } from './enclosure'
import { Lattice } from './lattice'
import { Inspection } from './inspection'
import { Director } from './direction'
import type { Place } from './game'

const V = T.Vector3
const { sin, PI } = Math

// The actual leaf hinges are exported from Blender. Rotate both positions and
// normals around the hinge so the reflections travel with the moving foil.
function rigLeaves(
  root: T.Object3D,
  time: T.IUniform<number>,
  signal: T.IUniform<number>,
  memory: boolean,
  origin: T.Vector3,
  elapsed: T.IUniform<number>,
) {
  root.traverse((object) => {
    if (!(object instanceof T.Mesh)) return
    const material = (object.material = object.material.clone() as T.MeshStandardMaterial)
    material.side = T.DoubleSide
    material.customProgramCacheKey = () => (memory ? 'memory' : 'thought')
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { beat: time, recall: signal, source: { value: origin }, elapsed })
      shader.vertexShader =
        `
        attribute vec3 _pivot;
        attribute vec3 _axis;
        uniform float beat;
        uniform float recall;
        uniform vec3 source;
        uniform float elapsed;
        varying float wave;
        varying float probe;
        vec3 swivel(vec3 v, float a) {
          vec3 ax=normalize(_axis);
          return v*cos(a)+cross(ax,v)*sin(a)+ax*dot(ax,v)*(1.-cos(a));
        }
      ` +
        shader.vertexShader
          .replace(
            '#include <beginnormal_vertex>',
            `
          #include <beginnormal_vertex>
          float phase=dot(_pivot,vec3(8.,17.,-13.));
          float sweep=recall*1.25-fract(_pivot.y+0.9);
          wave=exp(-76.*sweep*sweep);
          probe=0.;
          ${
            memory
              ? ''
              : `
            float front=distance(source,_pivot)-elapsed*.277;
            probe=exp(-350.*front*front)*(1.-smoothstep(2.67,3.41,elapsed));`
          }
          float tilt=${memory ? 'wave*1.04+0.028*sin(phase+beat)' : '0.35*sin(beat*8.+phase)+.19*sin(beat*13.+phase*2.)+wave*.37+probe*1.02'};
          objectNormal=swivel(objectNormal,tilt);
        `,
          )
          .replace('#include <begin_vertex>', 'vec3 transformed=_pivot+swivel(position-_pivot,tilt);')
      shader.fragmentShader =
        'varying float wave; varying float probe;\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(2.6,1.18,.23)*wave+vec3(.29,2.84,2.14)*probe;',
        )
    }
  })
}

function radial() {
  const el = document.createElement('canvas')
  el.width = el.height = 128
  const c = el.getContext('2d')!
  const gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [n, a] of [
    [0, 1],
    [0.13, 0.63],
    [0.41, 0.18],
    [0.75, 0.04],
    [1, 0],
  ])
    gradient.addColorStop(n, 'rgba(255,255,255,' + a + ')')
  c.fillStyle = gradient
  c.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(el)
}
function makeBeam() {
  const beam = new T.Group()
  const lightPath = [new V(0, 3.165, 0.52), ...prisms, new V(0, 3.165, -1.29), new V(0, 3.68, 0)]
  const lines: T.Mesh[] = []
  for (let i = 1; i < lightPath.length; i++) {
    const a = lightPath[i - 1],
      b = lightPath[i],
      d = b.clone().sub(a)
    for (const [r, opacity] of [
      [0.009, 1],
      [0.038, 0.13],
    ]) {
      const line = new T.Mesh(
        new T.CylinderGeometry(r, r, d.length(), 10),
        new T.MeshBasicMaterial({
          color: 0xffdc87,
          opacity,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          blending: T.AdditiveBlending,
        }),
      )
      line.position.lerpVectors(a, b, 0.5)
      line.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize())
      line.renderOrder = 3
      lines.push(line)
      beam.add(line)
    }
  }
  const mote = new T.Mesh(
    new T.SphereGeometry(0.037, 16, 8),
    new T.MeshBasicMaterial({ color: 0xfff4cf, depthTest: false }),
  )
  mote.renderOrder = 4
  beam.add(mote)
  return {
    beam,
    show(count: number, t: number) {
      lines.forEach((l, i) => {
        l.visible = Math.floor(i / 2) < (count === 4 ? 6 : count)
      })
      const s = (t * 2.2) % (count === 4 ? 6 : Math.max(1, count))
      mote.visible = count > 0
      mote.position.lerpVectors(lightPath[Math.floor(s)], lightPath[Math.floor(s) + 1], s % 1)
    },
  }
}

export class Workshop {
  readonly observer = new Observer()
  private renderer: T.WebGLRenderer
  private scene = new T.Scene()
  private lens?: Lattice
  private map = new Map<string, T.Object3D>()
  private glow = radial()
  private beam = makeBeam()
  private dust: T.Points
  private motor = { value: 0 }
  private signal = { value: 4 }
  private inspection!: Inspection
  private elapsed = { value: 8 }
  private director = new Director()
  private instrument = new T.PointLight(0xa7f9f2, 0, 0.39)
  private tip = new T.Sprite(
    new T.SpriteMaterial({
      map: this.glow,
      color: 0x99fff2,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  private light = new T.PointLight(0xffbe65, 0, 2.4)
  private env: T.Texture
  private time = 0
  private current: Place = 'room'
  private playing = false
  private reading = 24
  private ratio = 1
  private slow = 0
  pressure = 24
  trace = 0
  speed = 1

  constructor(canvas: HTMLCanvasElement) {
    const renderer = (this.renderer = new T.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
    }))
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    const room = new RoomEnvironment()
    const pmrem = new T.PMREMGenerator(renderer)
    this.env = pmrem.fromScene(room, 0.035).texture
    room.dispose()
    pmrem.dispose()
    const s = this.scene
    s.background = new T.Color(0x0d242b)
    s.environment = this.env
    s.environmentIntensity = 0.46
    s.fog = new T.FogExp2(0x132a33, 0.039)
    s.add(new T.HemisphereLight(0x9dd1e8, 0x604137, 0.57))
    const sun = new T.DirectionalLight(0xffdeaf, 2.76)
    sun.position.set(-4.8, 6.48, 3.55)
    sun.target.position.set(0.3, 1.2, 0)
    sun.castShadow = true
    Object.assign(sun.shadow.camera, { top: 6, bottom: -6, left: -7, right: 7, near: 0.1, far: 20 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.normalBias = 0.005
    sun.shadow.bias = -0.00012
    sun.shadow.radius = 3
    s.add(sun, sun.target)
    const point = (p: number[], color: number, strength: number, range: number) => {
      const l = new T.PointLight(color, strength, range)
      l.position.fromArray(p)
      s.add(l)
    }
    point([2.93, 5.8, -1.83], 0xffaf55, 26, 8.3)
    point([-4.45, 3.75, 1.28], 0x89ceff, 31, 9)
    point([2.18, 2.4, 4.26], 0xffd29a, 12, 7.6)
    point([-0.46, 4.12, 0.84], 0xffca72, 1.89, 2.38)
    point([3.4, 2.8, -3.4], 0x9bdafa, 9, 6.7)
    point([-1.7, 0, 4.22], 0x8db6ce, 7, 4.8)
    for (const x of [-5.942, -1.212, 2.575]) {
      point([x, 1.68, -4.325], 0xff8c36, 2.65, 2.72)
      const lamp = new T.Sprite(
        new T.SpriteMaterial({
          map: this.glow,
          color: 0xff9a45,
          opacity: 0.64,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      )
      lamp.position.set(x, 1.677, -4.535)
      lamp.scale.setScalar(1.88)
      s.add(lamp)
    }
    const shadow = (x: number, y: number, z: number, w: number, d: number, opacity: number) => {
      const plane = new T.Mesh(
        new T.PlaneGeometry(w, d),
        new T.MeshBasicMaterial({
          map: this.glow,
          color: 0x000000,
          depthWrite: false,
          transparent: true,
          opacity,
        }),
      )
      plane.rotation.x = -PI / 2
      plane.position.set(x, y, z)
      s.add(plane)
    }
    shadow(0, -2.442, 0.6, 9, 6, 0.94)
    for (const x of [-1.12, 0, 1.12]) shadow(x, 0.943, 1.57, 2, 1.63, 0.94)
    const pos = Float32Array.from({ length: 1900 * 3 }, (_, i) =>
      i % 3 === 1 ? Math.random() * 8 - 2 : Math.random() * 9 - 4.5,
    )
    const dustGeo = new T.BufferGeometry()
    dustGeo.setAttribute('position', new T.BufferAttribute(pos, 3))
    this.dust = new T.Points(
      dustGeo,
      new T.PointsMaterial({
        map: this.glow,
        size: 0.029,
        depthWrite: false,
        color: 0xffdfab,
        opacity: 0.49,
        transparent: true,
        blending: T.AdditiveBlending,
      }),
    )
    s.add(this.light, this.beam.beam, this.dust, this.instrument, this.tip)
    enclose(s)
    this.ratio = Math.min(devicePixelRatio, 1.65, Math.sqrt(3300000 / (innerWidth * innerHeight)))
    this.resize()
  }

  async load(source: URL) {
    const response = await fetch(source)
    if (!response.ok) throw new Error('Could not load the workshop model (' + response.status + ')')
    const gltf = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(await response.arrayBuffer(), '')
    gltf.scene.traverse((o) => {
      this.map.set(o.name, o)
      if (!(o instanceof T.Mesh)) return
      const mat = o.material as T.MeshStandardMaterial
      o.receiveShadow = true
      if (mat.transparent) mat.depthWrite = false
    })
    // The shadow map is baked once. Only stationary geometry belongs in it.
    this.part('Workshop').traverse((o) => {
      if (o instanceof T.Mesh)
        o.castShadow = !o.material.transparent && !/Anodised|Argon|Basalt|Milk glass/.test(o.material.name)
    })
    this.scene.add(gltf.scene)
    this.inspection = new Inspection((name) => this.part(name))
    rigLeaves(this.part('Thought'), this.motor, this.signal, false, this.inspection.origin, this.elapsed)
    rigLeaves(this.part('Memory'), this.motor, this.signal, true, this.inspection.origin, this.elapsed)
    this.renderer.shadowMap.needsUpdate = true
    this.observer.frame('room', true, true)
    this.render(0.001)
  }
  private part(name: string) {
    const part = this.map.get(name)
    if (!part) throw Error('Missing mechanism: ' + name)
    return part
  }
  resize() {
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.setSize(innerWidth, innerHeight, false)
    this.observer.resize(innerWidth / innerHeight)
    this.lens?.resize(innerWidth / innerHeight)
  }
  get microscopic() {
    return this.current === 'micro'
  }
  go(place: Place, free: boolean, instant: boolean, restore = false) {
    if (this.current === 'room') this.observer.remember()
    this.current = place
    this.inspection.cancel()
    this.speed = 1
    this.signal.value = 4
    if (place === 'micro') {
      if (!this.lens) {
        this.lens = new Lattice()
        this.lens.scene.environment = this.env
        this.lens.resize(innerWidth / innerHeight)
      }
      this.lens.reset()
    } else this.observer.frame(place, free, instant, restore)
  }
  setFlow(amount: number) {
    this.lens?.setFlow(amount)
  }
  pulse() {
    this.lens?.pulse()
  }
  beginInspection() {
    this.inspection.begin()
  }
  examine() {
    this.inspection.examine()
  }
  play(n: number) {
    this.inspection.play(n, this.time)
    this.signal.value = 0
    this.playing = true
  }
  drag(x: number, y: number) {
    if (this.microscopic) this.lens!.move(x, y)
    else this.observer.drag(x, y)
  }
  zoom(delta: number) {
    if (this.microscopic) this.lens!.zoom(delta)
    else this.observer.zoom(delta)
  }
  private animate(dt: number) {
    const t = (this.time += dt)
    this.motor.value += dt * this.speed
    this.signal.value += dt * 1.34
    this.dust.rotation.y = t * 0.009
    this.dust.position.y = 0.16 * sin(t * 0.28)
    this.part('Pendulum').rotation.z = 0.161 * sin(t * PI)
    const tick = Math.floor(t) + T.MathUtils.smoothstep(t % 1, 0.02, 0.15)
    this.part('SecondHand').rotation.z = (-tick * PI) / 30
    this.part('MinuteHand').rotation.z = (-t * PI) / 1800
    this.part('HourHand').rotation.z = (-t * PI) / 21600
    this.reading = T.MathUtils.damp(this.reading, this.pressure, 9, dt)
    this.part('Supply').rotation.z = 1.037 + (50 - this.reading) * 0.0456 + 0.012 * sin(t * 12)
    this.part('Valve').rotation.z = -this.reading * 0.068
    const work = this.inspection
    const lift = work.update(dt, t, this.current)
    this.elapsed.value = work.pulseTime
    this.part('WestGauge').rotation.y = sin(2 * t) * 0.09 + work.right.reach * 0.51
    this.part('EastGauge').rotation.y = sin(t * 1.34) * 0.077 + Math.max(lift, work.left.reach) * 0.56
    this.instrument.position.copy(work.center)
    this.instrument.intensity = 0.026 * work.strength
    this.tip.position.copy(work.center)
    this.tip.scale.setScalar(0.114 + work.strength * 0.14)
    this.tip.material.opacity = 0.87 * work.strength
    this.beam.beam.visible = this.current === 'optics'
    if (this.beam.beam.visible) this.beam.show(this.trace, t)
    if (this.playing) {
      if (this.current === 'memory') this.light.position.set(-1.6, 3.43, 0.52)
      else if (this.current === 'controls') this.light.position.set(1.06, 1.36, 1.96)
      else this.light.position.set(0, 3.77, 0.64)
      this.light.intensity = lift * (this.current === 'controls' ? 0.19 : 0.81)
      if (this.signal.value > 1.6) this.playing = false
    }
  }
  render(dt: number, view?: 'cover' | { shot: number; time: number; still: boolean }) {
    if (dt > 1 / 24) this.slow++
    else this.slow = Math.max(0, this.slow - 1)
    if (this.slow > 27 && this.ratio > 0.83) {
      this.ratio = Math.max(0.82, this.ratio * 0.77)
      this.slow = 0
      this.resize()
    }
    if (this.microscopic && this.lens && !view) {
      this.lens.update(dt)
      this.renderer.render(this.lens.scene, this.lens.camera)
    } else {
      this.animate(dt)
      this.observer.update(dt)
      const camera = !view
        ? this.observer.camera
        : view === 'cover'
          ? this.director.cover()
          : this.director.take(view.shot, view.time, view.still)
      this.renderer.render(this.scene, camera)
    }
  }
}
