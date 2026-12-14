import { expect, test } from 'bun:test'
import { Box3, Mesh, Object3D, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { Forceps } from './forceps'
import { Inspection } from './inspection'

function ruby(jaw: Object3D) {
  const bead = jaw.children.find((o) => o instanceof Mesh && o.material.name === 'burgundy')
  if (!bead) throw Error('No ruby on ' + jaw.name)
  return new Box3().setFromObject(bead, true).getCenter(new Vector3())
}

async function loadModel() {
  const bytes = await Bun.file(new URL('./workshop.glb', import.meta.url)).arrayBuffer()
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, '')
  const part = (name: string) => {
    const obj = scene.getObjectByName(name)
    if (!obj) throw Error('Missing joint ' + name)
    return obj
  }
  return { scene, part }
}

test('the scan tracks each ruby tip as the pantographs reach, close and retract', async () => {
  const { part, scene } = await loadModel()
  const rig = new Forceps(part)
  for (const side of [-1, 1] as const) {
    const prefix = side < 0 ? 'WestProbe' : 'EastProbe'
    const base = part(prefix + 'Base'),
      elbow = part(prefix + 'Elbow'),
      wrist = part(prefix + 'Wrist')
    const length = () => [base.position.distanceTo(elbow.position), elbow.position.distanceTo(wrist.position)]
    const rest = length()
    const high = rig.pose(side, 0, -1, 0).clone()
    const crown = rig.pose(side, 1, -1, 0).clone()
    expect(high.distanceTo(crown)).toBeGreaterThan(0.4)
    for (const sweep of [-1, 0, 1]) {
      for (const pinch of [0, 1]) {
        const center = rig.pose(side, 1, sweep, pinch)
        scene.updateMatrixWorld()
        const a = ruby(part(prefix + 'A')),
          b = ruby(part(prefix + 'B'))
        expect(a.distanceTo(b)).toBeCloseTo(pinch ? 0.01 : 0.071, 2)
        expect(a.lerp(b, 0.5).distanceTo(center)).toBeLessThan(0.001)
        expect(length()[0]).toBeCloseTo(rest[0], 6)
        expect(length()[1]).toBeCloseTo(rest[1], 6)
        expect(center.x * side).toBeGreaterThan(0.15)
        if (sweep === 1) expect(center.y).toBeLessThan(crown.y - 0.2)
      }
    }
    expect(rig.pose(side, 0, -1, 0).distanceTo(high)).toBeLessThan(1e-6)
  }
})

test('the seated scientist lifts both arms without stretching the links, focuses and triggers a response at the grip', async () => {
  const { part } = await loadModel()
  const rig = new Inspection(part)
  const arms = ['Left', 'Right'].map((side) => {
    const shoulder = part(side + 'Upper').position,
      elbow = part(side + 'Forearm').position
    const hand = part(side + 'Palm').position
    const lengths = () => [shoulder.distanceTo(elbow), elbow.distanceTo(hand)]
    return { hand, lengths, rest: lengths(), raised: hand.y, low: hand.y, maxError: 0 }
  })
  const hood = part('EastOcular'),
    bridge = part('Binoculars')
  const pivot = bridge.position.clone()
  let min = Infinity,
    max = 0,
    low = Infinity,
    high = -Infinity,
    stroke = false,
    skew = 0
  for (let i = 0; i < 360; i++) {
    rig.update(1 / 30, i / 30, 'room')
    for (const arm of arms) {
      arm.raised = Math.max(arm.raised, arm.hand.y)
      arm.low = Math.min(arm.low, arm.hand.y)
      const error = arm.lengths().map((length, i) => Math.abs(length - arm.rest[i]))
      arm.maxError = Math.max(arm.maxError, ...error)
    }
    min = Math.min(min, hood.position.z)
    max = Math.max(max, hood.position.z)
    skew = Math.max(skew, Math.abs(part('WestOcular').position.z - hood.position.z))
    low = Math.min(low, bridge.rotation.x)
    high = Math.max(high, bridge.rotation.x)
    if (i > 90 && rig.pulseTime === 0 && rig.left.pinch > 0.45) {
      expect(rig.origin.distanceTo(rig.left.tip)).toBeLessThan(0.001)
      expect(rig.origin.distanceTo(new Vector3(0, 3.679, 0))).toBeLessThan(0.5)
      stroke = true
    }
  }
  for (const arm of arms) {
    expect(arm.raised - arm.low).toBeGreaterThan(0.36)
    expect(arm.maxError).toBeLessThan(1e-6)
  }
  expect(skew).toBeLessThan(0.001)
  expect(max - min).toBeGreaterThan(0.09)
  expect(high - low).toBeGreaterThan(0.21)
  expect(bridge.position.distanceTo(pivot)).toBeLessThan(1e-6)
  expect(stroke).toBe(true)
})

test('playing each note seats the corresponding finger pad on its key and releases it', async () => {
  const { scene, part } = await loadModel()
  const rig = new Inspection(part)
  function center(obj: Object3D, material: string) {
    const mesh = obj.children.find((child) => child instanceof Mesh && child.material.name === material)
    if (!mesh) throw Error('Missing ' + material + ' on ' + obj.name)
    return new Box3().setFromObject(mesh, true).getCenter(new Vector3())
  }
  for (let i = 0; i < 4; i++) {
    const key = part('LeftKey' + i)
    const separation = () => {
      scene.updateMatrixWorld()
      return center(part('LeftDigit' + i + '_2'), 'rubber').sub(center(key, i === 3 ? 'burgundy' : 'teal'))
    }
    rig.play(i, i)
    for (let j = 1; j <= 9; j++) rig.update(1 / 60, i + j / 60, 'controls')
    const contact = separation()
    expect(Math.hypot(contact.x, contact.z)).toBeLessThan(0.035)
    expect(contact.y).toBeGreaterThan(0.022)
    expect(contact.y).toBeLessThan(0.037)
    expect(key.rotation.x).toBeGreaterThan(0.055)
    for (let j = 10; j <= 60; j++) rig.update(1 / 60, i + j / 60, 'controls')
    expect(separation().y).toBeGreaterThan(0.05)
    expect(key.rotation.x).toBeCloseTo(0)
  }
})
