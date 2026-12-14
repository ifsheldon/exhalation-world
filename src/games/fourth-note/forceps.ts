import { MathUtils, Mesh, Object3D, Quaternion, Vector3 } from 'three'

type Side = -1 | 1
type Part = (name: string) => Object3D
const V = Vector3
const { smoothstep, clamp } = MathUtils
const core = new V(0, 3.679, 0)

// The cables are thin, real tubes from the model. Blend their vertices between
// successive rigid transforms while keeping the plugs seated in both ends.
function controlLines(side: Side, cables: Object3D, base: Object3D, elbow: Object3D, wrist: Object3D) {
  const first = base.position,
    second = elbow.position.clone(),
    third = wrist.position.clone()
  const buffers: Array<() => void> = []
  const p = new V(),
    q = new V()
  cables.traverse((object) => {
    if (!(object instanceof Mesh)) return
    const positions = object.geometry.getAttribute('position')
    const points = Array.from({ length: positions.count }, (_, i) => {
      const rest = new V().fromBufferAttribute(positions, i)
      const z = rest.z
      // Bow the cable over the nearest suspended memory feed.
      if (side < 0) rest.x += 0.085 * Math.exp(-((z - 0.51) ** 2) / 0.044)
      else rest.y += 0.035 * Math.exp(-((z - 0.98) ** 2) / 0.043)
      return {
        a: rest,
        b: rest.clone().add(first).sub(second),
        c: rest.clone().add(first).sub(third),
        elbowWeight: smoothstep(z, 0.34, 0.75),
        wristWeight: smoothstep(z, 1.19, 1.405),
      }
    })
    buffers.push(() => {
      for (let i = 0; i < points.length; i++) {
        const { a, b, c, elbowWeight, wristWeight } = points[i]
        p.copy(a).applyQuaternion(base.quaternion).add(first)
        q.copy(b).applyQuaternion(elbow.quaternion).add(elbow.position)
        p.lerp(q, elbowWeight)
        q.copy(c).applyQuaternion(wrist.quaternion).add(wrist.position)
        p.lerp(q, wristWeight).sub(first)
        positions.setXYZ(i, p.x, p.y, p.z)
      }
      positions.needsUpdate = true
    })
  })
  return () => {
    for (const update of buffers) update()
  }
}

// The scissor and its return spring share a moving pin. Extend the spring
// along its own axis between that pin and its fixed seat on the handle.
function blade(jaw: Object3D, spring: Object3D, handle: Object3D, axis: Vector3, spread: Vector3) {
  const seat = spring.position.clone().sub(handle.position)
  const pin = jaw.position.clone().sub(handle.position).multiplyScalar(-0.16).addScaledVector(spread, 0.027)
  const rest = jaw.position.clone().add(pin).sub(spring.position)
  const unit = rest.clone().divideScalar(rest.lengthSq())
  const stretch = new V(),
    restWorld = new V()
  spring.matrixAutoUpdate = false
  return (fulcrum: Vector3, angle: number) => {
    jaw.position.copy(fulcrum)
    jaw.quaternion.setFromAxisAngle(axis, angle).premultiply(handle.quaternion)
    spring.position.copy(seat).applyQuaternion(handle.quaternion).add(handle.position)
    stretch.copy(pin).applyQuaternion(jaw.quaternion).add(fulcrum).sub(spring.position)
    stretch.sub(restWorld.copy(rest).applyQuaternion(handle.quaternion))
    const m = spring.matrix.makeRotationFromQuaternion(handle.quaternion)
    for (let i = 0; i < 3; i++) {
      const factor = unit.getComponent(i)
      m.elements[i * 4] += factor * stretch.x
      m.elements[i * 4 + 1] += factor * stretch.y
      m.elements[i * 4 + 2] += factor * stretch.z
    }
    m.setPosition(spring.position)
    spring.matrixWorldNeedsUpdate = true
  }
}

function pantograph(side: Side, part: Part) {
  const name = side < 0 ? 'WestProbe' : 'EastProbe'
  const base = part(name + 'Base'),
    elbow = part(name + 'Elbow'),
    wrist = part(name + 'Wrist')
  const jawA = part(name + 'A'),
    jawB = part(name + 'B')
  const springA = part(name + 'SpringA'),
    springB = part(name + 'SpringB')
  const first = elbow.position.clone().sub(base.position)
  const second = wrist.position.clone().sub(elbow.position)
  const hinge = jawA.position.clone().sub(wrist.position)
  // In optics._forceps the hinge lies 68.6% along the handle.
  const tool = hinge.clone().divideScalar(0.686)
  const shaft = new V().crossVectors(first, second).normalize()
  const hingeAxis = new V().crossVectors(second, tool).normalize()
  const spread = springA.position.clone().sub(springB.position).normalize()
  const pin = new V().crossVectors(spread, tool).normalize()
  const distance = tool.length() - hinge.length()
  const opening = Math.atan2(side < 0 ? 0.009 : 0.017, distance)
  const jawTravel = Math.hypot(distance, side < 0 ? 0.009 : 0.017)
  const bladeA = blade(jawA, springA, wrist, pin, spread)
  const bladeB = blade(jawB, springB, wrist, pin, spread.negate())
  const flex = controlLines(side, part(name + 'Cables'), base, elbow, wrist)
  const center = new V(),
    offset = new V(),
    lever = new V(),
    joint = new V()
  const swivel = new Quaternion()

  return (reach: number, sweep: number, pinch: number) => {
    const lift = 1 - reach
    // The two transmission posts flank different suspended air lines.
    const tilt = side === 1 ? 0.079 + 0.086 * lift : -0.157 - 0.058 * lift
    const pitch = (-0.055 + 0.39 * sweep) * reach - 0.43 * lift
    base.quaternion.setFromAxisAngle(shaft, tilt)
    elbow.position.copy(first).applyQuaternion(base.quaternion).add(base.position)
    swivel.setFromAxisAngle(hingeAxis, pitch)

    // With wrist pitch fixed, the tip describes a circle about the elbow's
    // shaft. Solve that circle against a shell just above the folded leaves.
    const shell = 0.468 - 0.016 * sweep * sweep - 0.011 * sweep + side * 0.003
    // Clear the raised edge of the vanes until the jaws converge.
    const radius = shell + 0.428 * lift + 0.013 * (1 - pinch) * reach
    offset.subVectors(elbow.position, core)
    lever.copy(tool).applyQuaternion(swivel).add(second)
    const axial = offset.dot(shaft) * lever.dot(shaft)
    const x = offset.dot(lever) - axial
    const y = offset.dot(joint.crossVectors(shaft, lever))
    const target = 0.5 * (radius * radius - offset.lengthSq() - lever.lengthSq()) - axial
    const arc = Math.atan2(y, x) - Math.acos(clamp(target / Math.hypot(x, y), -1, 1))
    elbow.quaternion.setFromAxisAngle(shaft, arc)
    wrist.position.copy(second).applyQuaternion(elbow.quaternion).add(elbow.position)
    wrist.quaternion.multiplyQuaternions(elbow.quaternion, swivel)

    joint.copy(hinge).applyQuaternion(wrist.quaternion).add(wrist.position)
    const aperture = Math.atan2(0.036 - 0.031 * pinch, distance)
    bladeA(joint, aperture - opening)
    bladeB(joint, opening - aperture)
    flex()
    return center
      .copy(tool)
      .setLength(jawTravel * Math.cos(aperture))
      .applyQuaternion(wrist.quaternion)
      .add(joint)
  }
}

export class Forceps {
  private west: ReturnType<typeof pantograph>
  private east: ReturnType<typeof pantograph>
  constructor(part: Part) {
    this.west = pantograph(-1, part)
    this.east = pantograph(1, part)
  }
  /** Returns this side's reusable world-space midpoint between the two ruby tips. */
  pose(side: Side, reach: number, sweep: number, pinch: number): Vector3 {
    return (side < 0 ? this.west : this.east)(reach, sweep, pinch)
  }
}
