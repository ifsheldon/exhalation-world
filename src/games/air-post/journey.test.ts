import { expect, test } from 'bun:test'
import { Journey, type Index } from './journey'

function toRing(g: Journey, i: number, dt: number) {
  g.flight.aim(i)
  for (let elapsed = 0; elapsed < 8; elapsed += dt) {
    g.flight.move(dt, { x: 0, y: 0 })
    const result = g.collect()
    if (result) return result
  }
  throw new Error('Courier did not reach landmark ' + i)
}
function depart() {
  const g = new Journey()
  g.pump(1)
  g.depart()
  return g
}
function reload(g: Journey) {
  const resumed = Journey.read(g.save())
  if (!resumed) throw new Error('Lost a valid delivery')
  return resumed
}

test('flight is gated by its own machine, and rings can be flown out of order', () => {
  const g = new Journey()
  g.pump(0.5)
  g.setPressure(1)
  g.flip(0)
  g.depart()
  expect(g.stage).toBe('letter')
  g.pump(0.5)
  g.depart()
  const f = g.flight
  f.position = { ...f.marks[4] }
  expect(g.collect()).toBeUndefined()
  expect(toRing(g, 2, 1 / 60)).toBe('ring')
  expect(g.collect()).toBeUndefined()
  expect(g.flight.next).toBe(0)
  const back = reload(g)
  expect(toRing(back, 1, 1 / 30)).toBe('ring')
  expect(toRing(back, 0, 0.065)).toBe('ring')
  expect(toRing(back, 4, 0.065)).toBe('land')
  expect(back.leg).toBe(1)
  expect(back.stamps).toBe(0)
  expect(back.collect()).toBeUndefined()
})

test('the full route can resume in air and after each discovery, with every stamp', () => {
  let g = depart()
  for (let i = 0; i < 4; i++) {
    for (const n of [0, 1, 3, 2, 4]) {
      expect(toRing(g, n, 0.035)).toBe(n === 3 ? 'stamp' : n === 4 ? 'land' : 'ring')
      g = reload(g)
    }
    if (i === 0) {
      expect(g.tryClock()).toBe(false)
      g.clock = 2
      expect(g.tryClock()).toBe(true)
    } else if (i === 1) {
      g.flip(0)
      expect(g.leaves).toEqual([true, false, false])
      g.flip(2)
    } else if (i === 2) {
      g.setPressure(0.99)
      expect(g.stage).toBe('letter')
      g.setPressure(1)
    } else break
    g = reload(g)
    expect(g.stage).toBe('ready')
    g.depart()
    expect(g.flight.count).toBe(0)
  }
  expect(g.stage).toBe('return')
  g.write()
  expect(g.stage).toBe('return')
  const onTime = reload(g)
  onTime.ring('hour')
  onTime.write()
  expect(reload(onTime).bell).toBe('hour')
  g.ring('song')
  g = reload(g)
  g.ring('hour')
  g.write()
  expect(reload(g).stamps).toBe(15)
  expect(reload(g).bell).toBe('song')
  expect(reload(g).stage).toBe('postcard')
})

test('any combination of turns leaves a solution for the three linked gold leaves', () => {
  const solvers: Index[][] = [[], [0], [1], [2], [0, 1], [1, 2], [0, 2], [0, 1, 2]]
  for (const seq of solvers) {
    expect(
      solvers.some((extra) => {
        const g = new Journey()
        g.leg = 2
        for (const i of [...seq, ...extra]) g.flip(i)
        return g.stage === 'ready' && g.leaves.every(Boolean)
      }),
    ).toBe(true)
  }
})

test('a damaged route cannot strand the bird offscreen or invent a future memory', () => {
  const valid = JSON.parse(depart().save())
  for (const bad of [
    { position: { x: -1, y: 0.55 } },
    { rings: 8 },
    { leg: 4 },
    { stage: 'postcard' },
    { stamps: 2 },
    { position: null },
  ]) {
    expect(Journey.read(JSON.stringify({ ...valid, ...bad }))).toBeUndefined()
  }
})
