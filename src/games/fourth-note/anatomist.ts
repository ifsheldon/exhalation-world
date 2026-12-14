import { Matrix4, Object3D, Quaternion, Vector3 } from 'three'

type Part = (name: string) => Object3D
const V = Vector3,
  { sin, cos, sqrt } = Math
const keyAngles = [0.074, 0.068, 0.072, 0.078]

// A pair of rigid links meeting at a revolving elbow. The plane normal fixes
// roll as well as direction so the two sides of the hinge rotate together.
const u = new V(),
  v = new V(),
  normal = new V(),
  frame = new Matrix4()
function orientation(link: Vector3, axis: Vector3, out: Quaternion) {
  u.copy(link).normalize()
  v.crossVectors(axis, u)
  return out.setFromRotationMatrix(frame.makeBasis(u, v, axis))
}

export type Gesture = {
  lift: number
  turn: number
  presses: number[]
}

class Arm {
  private upper: Object3D
  private forearm: Object3D
  private palm: Object3D
  private dial: Object3D
  private digits: Object3D[][] = []
  private keys: Object3D[] = []
  private upperLength: number
  private lowerLength: number
  private restUpper = new Quaternion()
  private restLower = new Quaternion()
  private shoulder: Vector3
  private elbow: Vector3
  private wrist: Vector3
  private line = new V()
  private pole = new V()
  private humerus = new V()
  private radius = new V()

  constructor(
    part: Part,
    private side: -1 | 1,
    private chest: Object3D,
  ) {
    const label = side > 0 ? 'Left' : 'Right'
    this.upper = part(label + 'Upper')
    this.forearm = part(label + 'Forearm')
    this.palm = part(label + 'Palm')
    this.dial = part(label + 'Dial')
    this.shoulder = this.upper.position.clone().sub(chest.position)
    this.elbow = this.forearm.position.clone()
    this.wrist = this.palm.position.clone()
    this.humerus.subVectors(this.elbow, this.upper.position)
    this.radius.subVectors(this.wrist, this.elbow)
    this.upperLength = this.humerus.length()
    this.lowerLength = this.radius.length()
    normal.crossVectors(this.humerus, this.radius).normalize()
    orientation(this.humerus, normal, this.restUpper).invert()
    orientation(this.radius, normal, this.restLower).invert()
    for (let i = 0; i < 5; i++) {
      let previous = this.palm
      const joints = []
      for (let j = 0; j < 3; j++) {
        const link = part(label + 'Digit' + i + '_' + j)
        previous.attach(link)
        joints.push(link)
        previous = link
      }
      this.digits.push(joints)
      if (i < 4) this.keys.push(part(label + 'Key' + i))
    }
  }

  pose({ lift, turn, presses }: Gesture) {
    const s = this.side
    const a = this.upper.position
      .copy(this.shoulder)
      .applyQuaternion(this.chest.quaternion)
      .add(this.chest.position)
    const b = this.forearm.position
    const c = this.palm.position.copy(this.wrist)
    const strike = Math.max(...presses)
    // Lead the lift with the wrist, then curl the fingertips clear of the keys.
    c.x += s * lift * (0.19 + turn * 0.09)
    c.y += lift * 0.405 + 0.063 * sin(lift * Math.PI) + 0.016 * (1 - strike) * (1 - lift)
    c.z -= lift * (0.29 + 0.08 * turn)
    // Circle of intersection of the two spheres about the wrist and shoulder.
    const line = this.line.subVectors(c, a)
    const d = line.length()
    line.divideScalar(d)
    const along = (this.upperLength ** 2 - this.lowerLength ** 2 + d * d) / (2 * d)
    const height = sqrt(Math.max(0, this.upperLength ** 2 - along * along))
    const pole = this.pole.subVectors(this.elbow, a)
    pole.x += s * (0.38 * lift + 0.062 * turn)
    pole.addScaledVector(line, -pole.dot(line)).normalize()
    b.copy(a).addScaledVector(line, along).addScaledVector(pole, height)
    this.humerus.subVectors(b, a)
    this.radius.subVectors(c, b)
    normal.crossVectors(this.humerus, this.radius).normalize()
    orientation(this.humerus, normal, this.upper.quaternion).multiply(this.restUpper)
    orientation(this.radius, normal, this.forearm.quaternion).multiply(this.restLower)
    this.palm.rotation.set(-0.19 * lift - 0.004 * strike, s * 0.23 * lift, s * lift * (0.29 + 0.16 * turn))
    this.dial.rotation.y = s * turn * 0.75

    for (let i = 0; i < 4; i++) {
      const [base, middle, end] = this.digits[i]
      const p = presses[i]
      const curl = lift * (0.8 + 0.09 * i)
      // Cock the unused fingers above the stops. The fingertip moves a little
      // less than the rocker because its knuckle sits closer to the contact.
      base.rotation.x = -0.125 * (1 - p) + 0.09 * p + 0.21 * curl
      middle.rotation.x = 0.135 * (1 - p) + 0.031 * p + 0.26 * curl
      end.rotation.x = 0.095 * (1 - p) - 0.032 * p + 0.14 * curl
      this.keys[i].rotation.x = p * keyAngles[i]
    }
    const thumb = this.digits[4]
    thumb[0].rotation.set(0.026 * strike, s * (0.12 * turn - 0.23 * lift), 0)
    thumb[1].rotation.x = 0.21 * lift
    thumb[2].rotation.x = 0.24 * lift
  }
}

export class Anatomist {
  private chest: Object3D
  private neutral: Vector3
  private left: Arm
  private right: Arm
  constructor(part: Part) {
    this.chest = part('Thorax')
    this.neutral = this.chest.position.clone()
    this.left = new Arm(part, 1, this.chest)
    this.right = new Arm(part, -1, this.chest)
  }

  pose(t: number, focus: number, left: Gesture, right: Gesture) {
    const pressure = sin(t * 1.51 - 0.31) + 0.21 * sin(t * 3.02)
    const balance = left.lift - right.lift
    this.chest.position.copy(this.neutral)
    this.chest.position.y += 0.013 * pressure - 0.012 * focus
    this.chest.rotation.set(
      0.012 * pressure - 0.028 * focus,
      0.052 * balance + 0.01 * sin(0.87 * t),
      0.025 * balance + 0.006 * cos(1.2 * t),
    )
    this.left.pose(left)
    this.right.pose(right)
  }
}
