import { expect, test } from 'bun:test'
import { Investigation, fresh, readCheckpoint } from './game'

function restore(game: Investigation) {
  return new Investigation(readCheckpoint(JSON.stringify(game.data)))
}

test('free discoveries survive a reload without advancing the guided bookmark', () => {
  const game = new Investigation()
  game.advance()
  game.explore('brain')
  game.record('brain')
  game.explore('lungs')
  game.record('lungs')
  game.record('lungs')
  game.advance()
  expect(game.place).toBe('lungs')
  game.explore('drawing')
  game.record('clock') // A callback from a station the player left must be ignored.

  const back = restore(game)
  expect(back.place).toBe('clock')
  back.advance()
  expect(back.place).toBe('clock')
  back.record('clock')
  back.advance()
  expect(back.place).toBe('lungs')
  expect(back.solved).toBe(true)
  back.advance()
  expect(back.place).toBe('controls')
  expect(back.data.findings).toEqual(['brain', 'lungs', 'clock'])
})

test('a wrong key can begin a new attempt and that partial tune survives a detour', () => {
  const game = new Investigation()
  game.explore('controls')
  game.note(0)
  game.note(2)
  expect(game.note(0)).toBe(false)
  game.explore('plates')
  expect(game.note(2)).toBe(false)

  const back = restore(game)
  back.explore('controls')
  expect(back.note(2)).toBe(true)
  expect(back.note(1)).toBe(true)
  expect(back.solved).toBe(false)
  expect(back.note(3)).toBe(true)
  expect(back.solved).toBe(true)
  expect(back.note(0)).toBe(false)
  expect(restore(back).data.findings).toEqual(['controls'])
})

test('prisms only extend the light path in order, including after a reload', () => {
  const game = new Investigation()
  game.explore('optics')
  expect(game.trace(3)).toBe(false)
  expect(game.trace(0)).toBe(true)
  expect(game.trace(0)).toBe(false)
  expect(game.trace(1)).toBe(true)
  game.explore('clock')
  expect(game.trace(2)).toBe(false)

  const back = restore(game)
  back.explore('optics')
  expect(back.trace(3)).toBe(false)
  expect(back.trace(2)).toBe(true)
  expect(back.solved).toBe(false)
  expect(back.trace(3)).toBe(true)
  expect(back.solved).toBe(true)
  expect(back.trace(3)).toBe(false)
  expect(restore(back).data.findings).toEqual(['optics'])
})

for (const [first, second] of [
  [35, 65],
  [65, 35],
]) {
  test(`the microscope needs both currents, starting at ${first}%`, () => {
    const game = new Investigation()
    game.explore('micro')
    game.test(first)
    game.test(first)
    game.test(36)
    game.test(64)
    game.explore('memory')
    game.test(second)

    const back = restore(game)
    back.explore('micro')
    expect(back.solved).toBe(false)
    back.test(second)
    expect(back.solved).toBe(true)
    expect(restore(back).data.findings).toEqual(['micro'])
  })
}

test('the ending requires the last observation and an explicit story advance', () => {
  const game = new Investigation()
  game.advance()
  game.record('clock')
  game.advance()
  game.record('lungs')
  game.advance()
  for (const key of [0, 2, 1, 3]) game.note(key)
  game.advance()
  for (const prism of [0, 1, 2, 3]) game.trace(prism)
  game.advance()
  game.record('memory')
  game.advance()
  game.record('brain')
  game.advance()
  game.test(25)

  const back = restore(game)
  back.advance()
  expect(back.place).toBe('micro')
  back.explore('micro')
  back.test(81)
  back.advance()
  expect(back.place).toBe('micro')
  back.resume()
  expect(back.solved).toBe(true)
  back.advance()
  expect(back.place).toBe('porthole')
  back.finish()
  expect(back.data.finished).toBe(false)
  const coda = restore(back)
  coda.explore('porthole')
  expect(coda.explain('thoughts')).toBe(false)
  coda.resume()
  expect(coda.explain('clock')).toBe(false)
  coda.advance()
  expect(coda.place).toBe('porthole')
  expect(coda.explain('thoughts')).toBe(true)
  expect(coda.place).toBe('ending')
  coda.finish()
  coda.explore('porthole')
  const finished = restore(coda)
  expect(finished.place).toBe('ending')
  expect(finished.data.finished).toBe(true)
})

test('damaged saves cannot skip chapters, forge findings or strand an unfinished experiment', () => {
  const game = new Investigation()
  game.advance()
  game.record('clock')
  game.advance()
  const save = game.data
  expect(readCheckpoint(JSON.stringify(save).slice(0, -1))).toEqual(fresh())
  for (const corruption of [
    { chapter: 'porthole' },
    { chapter: 'micro' },
    { chapter: 'ending' },
    { finished: true },
    { findings: ['clock', 'clock'] },
    { findings: ['clock', 'unknown'] },
    { pressure: 101 },
    { notes: 4 },
    { prisms: 4 },
    { weak: true, strong: true },
    { findings: ['clock', 'optics'], prisms: 3 },
    { findings: ['clock', 'controls'], notes: 1 },
    { findings: ['clock', 'micro'], weak: true },
  ]) {
    expect(readCheckpoint(JSON.stringify({ ...save, ...corruption })), JSON.stringify(corruption)).toEqual(
      fresh(),
    )
  }
})
