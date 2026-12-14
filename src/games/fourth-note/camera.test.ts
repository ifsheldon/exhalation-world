import { expect, test } from 'bun:test'
import { Observer, prisms } from './camera'

test('leaving an instrument returns to the same position and heading in flight', () => {
  const viewer = new Observer()
  viewer.resize(1.6)
  viewer.frame('room', true, true)
  viewer.toggleFlight()
  viewer.travel(-1, 0.4, 1.2)
  viewer.drag(0.32, -0.17)
  viewer.update(0.05)
  const { camera } = viewer
  const position = camera.position.clone()
  const rotation = camera.quaternion.clone()
  const fov = camera.fov
  viewer.remember()
  viewer.frame('clock', true, true)
  expect(viewer.flying).toBe(false)
  expect(camera.position.distanceTo(position)).toBeGreaterThan(1)
  viewer.frame('room', true, false, true)
  for (let n = 0; n < 150; n++) viewer.update(0.016)
  expect(viewer.flying).toBe(true)
  expect(camera.position.distanceTo(position)).toBeLessThan(1e-6)
  expect(camera.quaternion.angleTo(rotation)).toBeLessThan(1e-6)
  expect(camera.fov).toBeCloseTo(fov)
})

test('the four prism targets stay above the prompt when the viewport changes', () => {
  const viewer = new Observer()
  viewer.frame('optics', false, true)
  for (const [width, height] of [
    [1260, 780],
    [390, 844],
    [1024, 768],
    [360, 690],
  ]) {
    viewer.resize(width / height)
    for (let n = 0; n < 45; n++) viewer.update(0.02)
    viewer.camera.updateMatrixWorld()
    const controls = width < 720 ? 260 : 190
    for (const p of prisms) {
      const v = p.clone().project(viewer.camera)
      const y = ((1 - v.y) * height) / 2
      expect(Math.abs(v.z)).toBeLessThan(1)
      expect(((1 - Math.abs(v.x)) * width) / 2).toBeGreaterThan(21)
      expect(y).toBeGreaterThan(82)
      expect(y + 21).toBeLessThan(height - controls)
    }
  }
})
