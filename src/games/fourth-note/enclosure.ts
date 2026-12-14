/** The two walls behind the original cameras and the district outside the glass. */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Point = [number, number, number]
const { sin, cos, PI } = Math
const turn = 2 * PI
const up = new THREE.Vector3(0, 1, 0)
const front = 7.23
const east = 6.94
const sill = 2.16
const center = 0.26
const aperture = 2.34

export function enclose(scene: THREE.Scene): void {
  const room = new THREE.Group()
  room.name = 'Studio enclosure'
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>()

  function add(mat: THREE.Material, geometry: THREE.BufferGeometry, xyz: Point) {
    geometry.translate(...xyz)
    geometry.deleteAttribute('uv')
    if (!geometry.index) {
      const count = geometry.getAttribute('position').count
      geometry.setIndex(Array.from({ length: count }, (_, i) => i))
    }
    const batch = batches.get(mat)
    if (batch) batch.push(geometry)
    else batches.set(mat, [geometry])
  }

  function box(mat: THREE.Material, xyz: Point, size: Point, radius = 0) {
    add(mat, radius ? new RoundedBoxGeometry(...size, 1, radius) : new THREE.BoxGeometry(...size), xyz)
  }

  function rod(mat: THREE.Material, from: Point, to: Point, radius: number, sides = 12) {
    const origin = new THREE.Vector3(...from)
    const delta = new THREE.Vector3(...to).sub(origin)
    const pipe = new THREE.CylinderGeometry(radius, radius, delta.length(), sides)
    const midpoint = origin.addScaledVector(delta, 0.5)
    pipe.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, delta.normalize()))
    add(mat, pipe, midpoint.toArray())
  }

  function finish(name: string, color: number, metalness: number, roughness: number) {
    return new THREE.MeshStandardMaterial({ name, color, metalness, roughness })
  }
  const wall = finish('Patinated wall', 0x244249, 0.32, 0.52)
  const inset = finish('Recessed panel', 0x142a31, 0.39, 0.53)
  const iron = finish('Blackened iron', 0x223138, 0.73, 0.33)
  const brass = finish('Burnished brass', 0xd0a465, 0.9, 0.28)
  const bronze = finish('Oxidised brass', 0x8a593b, 0.83, 0.37)
  const copper = finish('Spun copper', 0xc47a55, 0.9, 0.26)
  const light = new THREE.MeshStandardMaterial({
    name: 'Scalloped lamp',
    color: 0xffdead,
    emissive: 0xffac53,
    emissiveIntensity: 3.3,
  })
  const glass = new THREE.MeshStandardMaterial({
    name: 'Polished glass',
    color: 0x93c3c9,
    roughness: 0.08,
    metalness: 0.62,
    opacity: 0.14,
    transparent: true,
    depthWrite: false,
  })

  function lamp(x: number, z: number) {
    const h = 1.67
    rod(bronze, [x, h + 0.37, front], [x, h + 0.37, z], 0.031)
    rod(brass, [x, h + 0.35, z], [x, h + 0.16, z], 0.043)
    add(light, new THREE.SphereGeometry(0.164, 20, 12).scale(1, 1.31, 1), [x, h, z])
    for (const sign of [-1, 1]) {
      add(bronze, new THREE.CylinderGeometry(0.082, 0.171, 0.099, 20).rotateX(sign > 0 ? 0 : PI), [
        x,
        h + 0.167 * sign,
        z,
      ])
      rod(brass, [x, h + 0.111 * sign, z], [x, h + 0.13 * sign, z], 0.176, 20)
    }
    for (let i = 0; i < 8; i++) {
      const px = x + 0.167 * cos((i * PI) / 4)
      const pz = z + 0.167 * sin((i * PI) / 4)
      rod(iron, [px, h - 0.112, pz], [px, h + 0.112, pz], 0.009, 6)
    }
  }

  function observationWindow() {
    // A real opening gives the distant pipes and towers parallax as the eye moves.
    const panel = new THREE.Shape()
    panel.moveTo(-6.68, -4.61)
    panel.lineTo(-6.68, 4.7)
    panel.lineTo(6.68, 4.7)
    panel.lineTo(6.68, -4.61)
    panel.closePath()
    const hole = new THREE.Path()
    hole.absarc(0, 0, aperture, 0, turn)
    panel.holes.push(hole)
    const p: Point = [center, sill, front]
    add(wall, new THREE.ShapeGeometry(panel, 64).rotateY(PI), p)
    add(glass, new THREE.CircleGeometry(aperture, 96).rotateY(PI), p)
    const bore = new THREE.CylinderGeometry(aperture, aperture, 0.178, 112, 1, true)
      .scale(-1, 1, 1)
      .rotateX(PI / 2)
    // Mirroring reveals the bore's inner faces. Reverse their lighting normals too.
    const normals = bore.getAttribute('normal')
    for (let i = 0; i < normals.count; i++) {
      normals.setXYZ(i, -normals.getX(i), -normals.getY(i), -normals.getZ(i))
    }
    add(iron, bore, [center, sill, front - 0.089])
    add(bronze, new THREE.RingGeometry(aperture, 2.665, 112).rotateY(PI), [center, sill, front - 0.179])
    const bands = [
      [2.665, 0.108, iron],
      [2.684, 0.03, brass],
      [2.561, 0.018, brass],
      [2.392, 0.014, brass],
      [2.337, 0.062, iron],
      [2.309, 0.017, brass],
      [1.89, 0.033, bronze],
      [1.836, 0.016, brass],
    ] as const
    for (const [r, gauge, mat] of bands) {
      const z = r < 2 ? front - 0.055 : front - 0.184
      add(mat, new THREE.TorusGeometry(r, gauge, 8, 104), [center, sill, z])
    }
    for (let i = 0; i < 72; i++) {
      const a = (turn * i) / 72
      const radial = (r: number, back: number): Point => [
        center + r * cos(a),
        sill + r * sin(a),
        front - back,
      ]
      if (i % 3 === 0) {
        rod(iron, radial(2.48, 0.178), radial(2.48, 0.208), 0.057, 16)
        rod(brass, radial(2.48, 0.208), radial(2.48, 0.237), 0.041, 6)
        rod(bronze, radial(1.84, 0.055), radial(2.36, 0.055), 0.023)
        rod(brass, radial(1.89, 0.075), radial(1.89, 0.102), 0.038, 10)
      } else {
        rod(brass, radial(2.49, 0.181), radial(2.554, 0.181), 0.009, 6)
      }
    }
    for (const sign of [-1, 1]) {
      const x = center + 3.44 * sign
      box(inset, [x, 1.67, front - 0.018], [0.94, 3.95, 0.04], 0.019)
      for (const dx of [-0.439, 0.439]) {
        rod(bronze, [x + dx, -0.27, front - 0.066], [x + dx, 3.61, front - 0.066], 0.029)
      }
      lamp(x, front - 0.31)
    }
  }

  function wallReturns() {
    box(wall, [east + 0.07, 2.205, 0.875], [0.14, 9.31, 12.71])
    for (const [h, depth, width, mat] of [
      [-2.35, 0.22, 0.18, iron],
      [-2.21, 0.135, 0.04, brass],
      [-0.758, 0.12, 0.063, bronze],
      [-0.622, 0.176, 0.118, iron],
      [-0.543, 0.17, 0.026, brass],
      [5.323, 0.105, 0.05, bronze],
      [5.48, 0.221, 0.167, iron],
      [5.597, 0.16, 0.046, brass],
    ] as const) {
      box(mat, [center, h, front - depth / 2], [13.36, width, depth])
      box(mat, [east - depth / 2, h, 0.875], [depth, width, 12.71])
    }
    for (let i = -4; i <= 4; i++) {
      const x = center + 1.462 * i
      box(inset, [x, -1.478, front - 0.042], [1.34, 1.209, 0.085], 0.029)
      for (const y of [-0.921, -2.037]) box(bronze, [x, y, front - 0.09], [1.222, 0.022, 0.017])
      for (const offset of [-0.61, 0.61])
        box(bronze, [x + offset, -1.479, front - 0.09], [0.022, 1.112, 0.017])
    }

    function pier(x: number, z: number) {
      rod(iron, [x, -2.45, z], [x, 6.86, z], 0.148, 20)
      for (let i = 0; i < 10; i++) {
        const a = (turn * i) / 10
        const px = x + 0.147 * cos(a)
        const pz = z + 0.147 * sin(a)
        rod(bronze, [px, -0.47, pz], [px, 5.208, pz], 0.018, 8)
      }
      for (const h of [-2.39, -0.72, -0.529, 5.22, 5.43, 6.56]) {
        rod(bronze, [x, h, z], [x, h + 0.098, z], 0.212, 20)
        rod(brass, [x, h + 0.091, z], [x, h + 0.122, z], 0.216, 20)
      }
    }
    for (const x of [-6.16, -3.969, 4.489, 6.71]) pier(x, front - 0.207)
    for (const z of [-5.214, -1.273, 2.884]) pier(east - 0.207, z)

    // Repeated ranks of air risers terminate at a common overhead header.
    for (const z of [-3.25, 0.81, 4.903]) {
      box(inset, [east - 0.04, 1.52, z], [0.093, 7.564, 3.483], 0.035)
      for (const y of [0.276, 4.444]) {
        box(iron, [east - 0.238, y, z], [0.312, 0.139, 3.64], 0.026)
      }
      for (let i = -3; i <= 3; i++) {
        const radius = 0.196 - 0.024 * Math.abs(i)
        const x = east - 0.428
        const axis = z + i * 0.469
        const end = 4.841 + 0.197 * (3 - Math.abs(i))
        const material = i % 2 === 0 ? copper : bronze
        rod(material, [x, -2.45, axis], [x, end, axis], radius, 24)
        const elbow = new THREE.TorusGeometry(0.395, radius, 12, 12, PI / 2)
        add(material, elbow.rotateZ(PI / 2), [x + 0.395, end, axis])
        rod(iron, [east - 0.113, end + 0.395, axis], [east, end + 0.395, axis], radius + 0.028, 20)
        for (const h of [-2.229, -0.69, 0.22, 3.299 - 0.268 * Math.abs(i), 4.389]) {
          rod(iron, [x, h, axis], [x, h + 0.118, axis], radius + 0.043, 20)
          for (const lip of [h, h + 0.107]) {
            rod(brass, [x, lip, axis], [x, lip + 0.014, axis], radius + 0.049, 20)
          }
        }
      }
    }
    for (const sign of [-1, 1]) {
      for (let i = -2; i <= 2; i++) {
        const x = center + 5.33 * sign + i * 0.31
        const z = front - 0.26
        rod(i % 2 ? bronze : copper, [x, -0.52, z], [x, 5.39, z], 0.104, 16)
        for (const h of [-0.497, 0.61, 4.155, 5.258]) {
          rod(iron, [x, h, z], [x, h + 0.106, z], 0.137, 16)
          rod(brass, [x, h + 0.092, z], [x, h + 0.119, z], 0.141, 16)
        }
      }
    }
  }

  function ceiling() {
    const z = 0.875
    box(inset, [center, 6.927, z], [13.36, 0.134, 12.71])
    for (let i = -2; i <= 2; i++) {
      const x = center + i * 2.864
      box(iron, [x, 6.773, z], [0.172, 0.176, 12.67], 0.021)
      box(bronze, [x, 6.69, z], [0.068, 0.025, 12.67])
      box(iron, [center, 6.786, z + i * 2.76], [13.35, 0.136, 0.131])
    }
    for (const [r, tube, mat] of [
      [1.872, 0.122, iron],
      [1.831, 0.046, brass],
      [1.512, 0.043, bronze],
      [0.637, 0.041, brass],
      [0.588, 0.036, iron],
    ] as const) {
      add(mat, new THREE.TorusGeometry(r, tube, 8, 72).rotateX(PI / 2), [center, 6.584, z])
    }
    const opal = new THREE.MeshStandardMaterial({
      name: 'Frosted lantern',
      color: 0x537070,
      emissive: 0x89adb0,
      emissiveIntensity: 0.74,
    })
    rod(opal, [center, 6.62, z], [center, 6.695, z], 1.864, 80)
    rod(iron, [center, 6.51, z], [center, 6.63, z], 0.575, 48)
    rod(brass, [center, 6.499, z], [center, 6.516, z], 0.416, 48)
    rod(bronze, [center, 6.452, z], [center, 6.51, z], 0.386, 48)
    for (let i = 0; i < 24; i++) {
      const a = (turn * i) / 24
      const r = i % 2 ? 1.512 : 0.524
      const point = (rad: number): Point => [center + rad * cos(a), 6.578, z + rad * sin(a)]
      rod(iron, point(r), point(1.852), 0.033)
    }
  }

  function district() {
    // Parallax comes from three separate ranks of stations. Bake the distant
    // atmospheric perspective into vertex colours to keep this to two draws.
    const horizon = new THREE.MeshBasicMaterial({
      name: 'Luminous vault',
      side: THREE.BackSide,
      vertexColors: true,
      fog: false,
    })
    const sphere = new THREE.SphereGeometry(54, 48, 32)
    const zenith = new THREE.Color(0x28556a)
    const haze = new THREE.Color(0xcde2df)
    const ground = new THREE.Color(0x18303a)
    const colors: number[] = []
    const vertex = new THREE.Vector3()
    for (let i = 0; i < sphere.attributes.position.count; i++) {
      vertex.fromBufferAttribute(sphere.attributes.position, i).normalize()
      const color = haze.clone().lerp(vertex.y < 0 ? ground : zenith, Math.pow(Math.abs(vertex.y), 0.55))
      colors.push(color.r, color.g, color.b)
    }
    sphere.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    add(horizon, sphere, [center, sill, front])

    const city = new THREE.MeshBasicMaterial({
      name: 'Filling stations',
      vertexColors: true,
      fog: false,
    })
    const skyLight = new THREE.Vector3(-0.83, 0.49, -0.2).normalize()
    const towers = new THREE.Color(0x172e38)
    const sunlit = new THREE.Color(0x617e80)
    const warm = new THREE.Color(0xffcf80).multiplyScalar(1.35)
    function silhouette(g: THREE.BufferGeometry, xyz: Point, glow = false) {
      const tint: number[] = []
      const color = new THREE.Color()
      const veil = THREE.MathUtils.clamp((xyz[2] - 10) * 0.028, 0.08, 0.86)
      for (let i = 0; i < g.attributes.position.count; i++) {
        vertex.fromBufferAttribute(g.attributes.normal, i)
        color.copy(towers).lerp(sunlit, Math.max(0, skyLight.dot(vertex)))
        if (glow) color.copy(warm)
        color.lerp(haze, veil)
        tint.push(color.r, color.g, color.b)
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3))
      add(city, g, xyz)
    }
    for (let layer = 0; layer < 3; layer++) {
      const spacing = 3.23 + layer * 0.8
      const depth = 13 + layer * 11
      silhouette(new THREE.BoxGeometry(12 * spacing, 17, 1), [0, -11, depth])
      for (let i = -5; i <= 5; i++) {
        const x = (i + 0.57 - layer * 0.47) * spacing
        const z = depth + 1.1 * sin(i * 4)
        const height = 1.26 + layer * 2.16 + 2.73 * sin(i * 9 + layer * 4.5)
        const r = spacing * (0.195 + 0.065 * cos(i))
        silhouette(new THREE.CylinderGeometry(r, r * 1.1, 18, 16), [x, height - 9, z])
        silhouette(new THREE.CylinderGeometry(r * 1.16, r * 1.16, 0.27, 16), [x, height, z])
        if ((i + layer) % 2) {
          silhouette(new THREE.ConeGeometry(r * 1.14, r * 1.4, 16), [x, height + r * 0.7, z])
        } else {
          silhouette(new THREE.SphereGeometry(r, 16, 8), [x, height, z])
        }
        silhouette(new THREE.CylinderGeometry(0.042, 0.109, 2.1, 8), [x, height + 1.05, z])
        for (let j = -2; j <= 2; j++) {
          const angle = j * 0.5
          const window = new THREE.BoxGeometry(0.119, 0.267, 0.085).rotateY(-angle)
          silhouette(window, [x + r * sin(angle), height - 0.51, z - r * cos(angle)], true)
        }
      }
    }
    for (const h of [-1.2, -0.68]) {
      silhouette(new THREE.CylinderGeometry(0.174, 0.174, 44, 12).rotateZ(PI / 2), [0, h, 12.47])
    }
    for (let i = -8; i <= 8; i++) {
      silhouette(new THREE.BoxGeometry(0.266, 14, 0.512), [i * 2.17, -7.47, 12.47])
    }
    // A pair of elevated mains across the middle distance, carried on lattice piers.
    for (const height of [2.67, 3.14]) {
      silhouette(new THREE.CylinderGeometry(0.115, 0.115, 58, 10).rotateZ(PI / 2), [0, height, 26])
    }
    for (let i = -20; i <= 20; i++) {
      silhouette(new THREE.BoxGeometry(0.071, 0.842, 0.145).rotateZ(i % 2 ? 0.84 : -0.84), [
        i * 0.64,
        2.905,
        26,
      ])
      if (i % 5 === 0) {
        const x = i * 0.64
        silhouette(new THREE.CylinderGeometry(0.162, 0.383, 13, 10), [x, -3.861, 26])
        silhouette(new THREE.SphereGeometry(0.069, 8, 4), [x, 3.288, 25.93], true)
      }
    }
  }

  observationWindow()
  wallReturns()
  ceiling()
  district()
  for (const [material, parts] of batches) {
    const geometry = mergeGeometries(parts)
    if (!geometry) throw new Error(`Cannot merge the ${material.name} geometry.`)
    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = material.name
    mesh.receiveShadow = material instanceof THREE.MeshStandardMaterial
    room.add(mesh)
  }
  scene.add(room)
}
