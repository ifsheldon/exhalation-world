import { Vector3 } from 'three'
import { Investigation, fresh, isStation, readCheckpoint, score } from './game'
import type { Place, Station } from './game'
import { button, entries, footer, get, help, icon } from './view'
import { prisms, anchors } from './camera'
import { Soundscape } from './sound'
import { Workshop } from './workshop'
import { duration, shots } from './direction'
import { initializeLanguage, toggleLanguage, label, setLabel, localize, text } from './language'
import type { Message } from './copy'

const canvas = get('world') as HTMLCanvasElement
const main = document.querySelector('main')!
const dialog = document.querySelector('dialog')!
const sound = new Soundscape()
const SAVE = 'exhalation.fourth-note'
const AUDIO = 'exhalation.audio'
const pointer = matchMedia('(pointer:coarse)')
const held = new Set<string>()
let soundOn = true,
  volume = 65,
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
let home = true,
  ready = false,
  hiddenPins = false
let world: Workshop
let game = new Investigation()
let practice: Investigation | undefined
let speed = 100,
  flow = 25
let storage = true
let toastTimer = 0
let lastFrame = 0
let reel: { shot: number; time: number; still: boolean } | undefined
let frames: Array<{ left: number; run: () => void }> = []
const buttons = (a: string) => document.querySelectorAll<HTMLButtonElement>('[data-act="' + a + '"]')
const setPressed = (a: string, b: boolean) =>
  buttons(a).forEach((e) => e.setAttribute('aria-pressed', String(b)))
const mainButton = (a: string) => buttons(a)[0]
const busy = () => frames.length > 0
const delay = (left: number, run: () => void) => frames.push({ left, run })
const trial = () => practice ?? game
try {
  game = new Investigation(readCheckpoint(localStorage.getItem(SAVE)))
  const settings = localStorage.getItem(AUDIO)
  if (settings) {
    try {
      const prefs = JSON.parse(settings)
      if (typeof prefs?.on === 'boolean') soundOn = prefs.on
      if (Number.isInteger(prefs?.volume) && prefs.volume >= 0 && prefs.volume <= 100) volume = prefs.volume
    } catch {
      /* Ignore invalid audio preferences independently of the story. */
    }
  }
} catch {
  storage = false
}
sound.music(volume / 100)

function flash(id: Message) {
  setLabel(get('toast'), id)
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    setLabel(get('toast'))
  }, 2300)
}
function feedback(id: Message) {
  const line = get('feedback')
  if (line) setLabel(line, id)
  else flash(id)
}
function save() {
  if (!storage) return
  try {
    localStorage.setItem(SAVE, JSON.stringify(game.data))
  } catch {
    storage = false
    flash('localOnly')
  }
}
function rememberAudio() {
  if (!storage) return
  try {
    localStorage.setItem(AUDIO, JSON.stringify({ on: soundOn, volume }))
  } catch {
    flash('audioLocalOnly')
  }
}
function startLabel() {
  setLabel(
    get('begin'),
    game.data.finished ? 'playAgain' : game.data.chapter === 'room' ? 'begin' : 'continue',
  )
}
function intro() {
  reel = undefined
  frames = []
  closeDialog()
  home = true
  document.body.className = 'home'
  main.hidden = true
  get('markers').replaceChildren()
  sound.scene('room')
  if (ready) {
    world.go('room', false, true)
    document.body.classList.toggle('live', !reduced)
    startLabel()
  }
}
function start(free: boolean) {
  if (!ready) return
  home = false
  main.hidden = false
  document.body.classList.remove('home')
  sound.enable(soundOn)
  world.beginInspection()
  if (!free && game.data.finished) game = new Investigation()
  if (free) game.explore()
  else game.resume()
  arrive()
  if (!storage) flash('localOnly')
}
function aperture() {
  if (reduced) return
  get('iris')?.remove()
  const iris = document.createElement('div')
  iris.id = 'iris'
  main.append(iris)
  iris.onanimationend = () => iris.remove()
}
function arrive() {
  reel = undefined
  document.body.classList.remove('watching')
  frames = []
  practice = undefined
  clearMovement()
  closeDialog()
  const p = game.place,
    free = game.mode === 'explore'
  const openRoom = free && p === 'room'
  if (world.microscopic || p === 'micro') aperture()
  document.body.classList.toggle('free', openRoom)
  setPressed('story', !free)
  setPressed('explore', free)
  setLabel(mainButton('story').querySelector('span')!, free ? 'resume' : 'story')
  setLabel(get('toast'))
  speed = 100
  flow = game.data.weak ? 80 : 25
  world.go(p, free, reduced, true)
  world.pressure = game.data.pressure
  world.trace = game.data.prisms
  world.setFlow(flow / 100)
  sound.scene(isStation(p) || p === 'ending' ? p : 'room')
  sound.flow(p === 'micro' ? flow / 100 : 0.65)
  sound.cue('focus')
  save()
  controls()
  refresh()
}
function showInspection() {
  clearMovement()
  world.beginInspection()
  reel = { shot: -1, time: 0, still: reduced }
  document.body.classList.add('watching')
  get('task').innerHTML = button('stop', 'back', 'secondary', 'cross')
  get('controls').innerHTML = '<div id="transport"></div>'
  get('touchpad').hidden = true
}
function stopInspection() {
  reel = undefined
  document.body.classList.remove('watching')
  controls()
  refresh()
}
function direct(dt: number) {
  if (!reel) return
  const previous = reel.time
  const time = (reel.time += dt)
  if (time >= duration) {
    stopInspection()
    return
  }
  if (shots[reel.shot + 1]?.start <= time) {
    const cut = shots[++reel.shot]
    get('voice').innerHTML =
      '<div class="cap">' + label(cut.title) + '</div><h2>' + label(cut.caption) + '</h2>'
  }
  for (const [at, cue] of [
    [2.08, 'click'],
    [2.56, 'focus'],
    [4.04, 'click'],
    [5.58, 'air'],
    [7.67, 'click'],
  ] as const)
    if (previous < at && at <= time) sound.cue(cue)
  get('transport').style.transform = 'scaleX(' + time / duration + ')'
}
function refresh() {
  footer(trial(), flow, speed, !!practice)
  refreshRoomHint()
  pins()
}
function refreshRoomHint() {
  if (game.mode === 'explore' && game.place === 'room') {
    setLabel(
      document.querySelector('#voice p')!,
      world.observer.flying
        ? pointer.matches
          ? 'flyTouch'
          : 'flyKeys'
        : pointer.matches
          ? 'orbitTouch'
          : 'orbitKeys',
    )
  }
}
function controls() {
  const strip = get('controls')
  const free = game.mode === 'explore'
  strip.innerHTML = ''
  const open = free && game.place === 'room'
  get('touchpad').hidden = !(pointer.matches && open && world.observer.flying)
  if (free && !open) strip.innerHTML = button('explore', 'studio', 'mini', 'compass')
  if (open) {
    strip.innerHTML =
      button('flight', world.observer.flying ? 'orbit' : 'fly', 'mini', 'compass') +
      button('pins', hiddenPins ? 'showPins' : 'hidePins', 'mini', '')
  }
  strip.insertAdjacentHTML(
    'beforeend',
    '<button data-act="reset" data-tip="resetView" data-aria="resetView">' + icon('point') + '</button>',
  )
  localize(strip)
}

// Pins live on 3D landmarks. Hide overlaps in a fixed priority order when
// two instruments line up, rather than drawing a misleading displaced pin.
const markers: Array<{ button: HTMLButtonElement; point: Vector3 }> = []
const projected = new Vector3()
function pins() {
  const layer = get('markers')
  layer.replaceChildren()
  markers.length = 0
  const add = (act: string, id: Message, point: Vector3, style: string, txt = '', show = false) => {
    const b = document.createElement('button')
    b.dataset.act = act
    b.dataset.aria = id
    b.setAttribute('aria-label', text(id))
    b.className = show ? 'show' : ''
    b.innerHTML =
      '<span class="pin ' + style + '">' + txt + '</span><span class="pinlabel">' + label(id) + '</span>'
    layer.append(b)
    markers.push({ button: b, point })
  }
  const state = trial()
  if (game.place === 'optics' && !state.solved) {
    prisms.forEach((pos, i) => {
      const n = state.data.prisms
      add(
        'prism-' + i,
        (['nearLowPrism', 'nearHighPrism', 'farHighPrism', 'farLowPrism'] as const)[i],
        pos,
        'number ' + (i === n ? 'aim' : i < n ? 'read' : ''),
        i < n ? '✓' : String(i + 1),
      )
    })
  }
  if (game.mode !== 'explore' || game.place !== 'room' || hiddenPins) return
  const active = game.data.chapter === 'room' ? 'clock' : game.data.chapter
  const keys = Object.keys(anchors) as Place[]
  for (const p of keys.sort((a, b) => Number(b === active) - Number(a === active))) {
    const done = isStation(p) && game.data.findings.includes(p)
    add('visit-' + p, p, anchors[p]!, p === active ? 'aim' : done ? 'read' : '', '', p === active)
  }
}
function project() {
  const visible: Array<[number, number]> = []
  for (const { button: b, point } of markers) {
    const v = projected.copy(point).project(world.observer.camera)
    const x = (1 + v.x) * innerWidth * 0.5,
      y = (1 - v.y) * innerHeight * 0.5
    const hide =
      world.observer.travelling ||
      Math.abs(v.z) > 1 ||
      x < 21 ||
      x > innerWidth - 21 ||
      y < 63 ||
      y > innerHeight - 68 ||
      visible.some(([u, w]) => Math.hypot(x - u, y - w) < 42)
    b.hidden = hide
    if (!hide) {
      b.style.transform = 'translate(' + (x - 21).toFixed(1) + 'px,' + (y - 21).toFixed(1) + 'px)'
      b.style.setProperty('--nudge', Math.max(0, 78 - x) + Math.min(0, innerWidth - x - 78) + 'px')
      visible.push([x, y])
    }
  }
}
function completed(p: Station) {
  const state = trial()
  state.record(p)
  if (!state.solved) return
  sound.cue('success')
  practice = undefined
  save()
  refresh()
}
function pressureTest() {
  const v = trial().data.pressure
  if (v < 54 || v > 68) {
    sound.cue('error')
    feedback(v < 54 ? 'tooLow' : 'tooHigh')
    return
  }
  sound.cue('air')
  feedback('stable')
  delay(0.72, () => completed('lungs'))
}
function note(n: number) {
  sound.cue('note', n)
  world.play(n)
}
function phrase(action: string) {
  const clock = action === 'listen' || action === 'finish'
  if (clock) {
    sound.cue('chime')
    feedback('firstBell')
    delay(2.42, () => {
      sound.cue('chime')
      feedback('secondBell')
    })
  }
  const sequence = clock ? [0.49, 1.245, 2.0, 2.77] : [0.11, 0.69, 1.27, 1.85]
  sequence.forEach((at, i) => {
    delay(at, () => {
      note(score[i])
      if (clock && i === 3) feedback('fourth')
      const mark = document.querySelector('[data-note="' + i + '"]')
      mark?.classList.add('on')
      const key = mainButton('key-' + score[i])
      key?.classList.add('down')
    })
    delay(at + 0.39, () => {
      document.querySelector('[data-note="' + i + '"]')?.classList.remove('on')
      mainButton('key-' + score[i])?.classList.remove('down')
    })
  })
  delay(sequence[3] + 0.75, () => {
    if (action === 'finish') {
      game.finish()
      save()
      refresh()
    }
    if (action === 'listen') completed('clock')
    if (action === 'recall') completed('memory')
  })
}
function press(n: number) {
  const state = trial()
  if (state.solved || game.place !== 'controls') return
  note(n)
  const right = state.note(n)
  save()
  refresh()
  mainButton('key-' + n)?.classList.add('down')
  if (!right) feedback('wrongKey')
  delay(0.165, () => {
    mainButton('key-' + n)?.classList.remove('down')
    if (state.solved) completed('controls')
  })
}
function prism(i: number) {
  const state = trial()
  if (!state.trace(i)) {
    feedback('wrongPrism')
    sound.cue('error')
    return
  }
  world.trace = state.data.prisms
  sound.cue('note', i)
  save()
  if (state.solved) {
    pins()
    feedback('reached')
    delay(0.84, () => completed('optics'))
  } else refresh()
}
function pulse() {
  const state = trial()
  const value = flow
  world.pulse()
  sound.cue('pulse')
  feedback(value === 0 ? 'noAir' : 'followPulse')
  delay(2.15, () => {
    state.test(value)
    if (state.solved) {
      completed('micro')
      return
    }
    save()
    refresh()
    feedback(value <= 35 ? 'faded' : value >= 65 ? 'arrived' : 'wrongRange')
  })
}

function closeDialog() {
  if (dialog.open) dialog.close()
}
function showDialog(name: string) {
  clearMovement()
  const content = get('content')
  if (name === 'journal') content.innerHTML = entries(game)
  else if (name === 'restart')
    content.innerHTML =
      `<div class="cap">${label('newStory')}</div><h2 id="heading">${label('confirm')}</h2><p>${label('clear')}</p>` +
      button('confirm', 'restart') +
      button('close', 'keep', 'secondary', '')
  else content.innerHTML = help(volume, soundOn, reduced, !home)
  localize(content)
  if (!dialog.open || name !== 'help') dialog.scrollTop = 0
  if (!dialog.open) dialog.showModal()
}
function soundLabel() {
  setPressed('sound', soundOn)
  setLabel(mainButton('sound').querySelector('span')!, soundOn ? 'soundOn' : 'soundOff')
}
function toggleSound() {
  soundOn = !soundOn
  sound.enable(soundOn)
  sound.cue('click')
  soundLabel()
  rememberAudio()
  if (dialog.open) showDialog('help')
}
function choose(action: string) {
  if (action === 'language') {
    toggleLanguage()
    return
  }
  if (action === 'help') {
    showDialog('help')
    return
  }
  if (action === 'close') {
    closeDialog()
    return
  }
  if (action === 'sound') {
    toggleSound()
    return
  }
  if (action === 'motion') {
    reduced = !reduced
    if (home) document.body.classList.toggle('live', !reduced)
    showDialog('help')
    return
  }
  if (action === 'fullscreen') {
    const promise = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    promise.catch(() => flash('noFullscreen'))
    return
  }
  if (action === 'title') {
    if (!home) intro()
    return
  }
  if (!ready) return
  if (action === 'restart') {
    showDialog('restart')
    return
  }
  if (action === 'confirm') {
    game = new Investigation()
    start(false)
    return
  }
  if (action === 'begin' || action === 'start-free') {
    start(action === 'start-free')
    return
  }
  if (home) return
  if (action === 'stop') {
    stopInspection()
    return
  }
  if (action === 'watch') {
    showInspection()
    return
  }
  if (action === 'journal') {
    showDialog('journal')
    return
  }
  if (action === 'story') {
    if (game.mode === 'story') {
      closeDialog()
      return
    }
    game.resume()
    arrive()
    return
  }
  if (action === 'explore') {
    if (game.mode === 'explore' && game.place === 'room') return
    game.explore()
    arrive()
    return
  }
  if (action.startsWith('visit-')) {
    const p = action.slice(6)
    if (isStation(p) || p === 'drawing' || p === 'plates' || p === 'porthole') {
      game.explore(p)
      arrive()
    }
    return
  }
  if (action === 'reset') {
    world.go(game.place, game.mode === 'explore', reduced)
    world.speed = speed / 100
    world.setFlow(flow / 100)
    controls()
    refreshRoomHint()
    return
  }
  if (action === 'flight') {
    world.observer.toggleFlight(reduced)
    controls()
    refresh()
    return
  }
  if (action === 'pins') {
    hiddenPins = !hiddenPins
    controls()
    pins()
    return
  }
  if (busy()) return
  if (action === 'next') {
    game.advance()
    arrive()
    return
  }
  if (action === 'clock' || action === 'thoughts') {
    if (game.explain(action)) {
      arrive()
      sound.cue('success')
    } else {
      feedback('gravity')
      sound.cue('error')
    }
    return
  }
  if (action === 'retry' && isStation(game.place)) {
    practice = new Investigation(fresh())
    practice.mode = game.mode
    practice.place = game.place
    speed = 100
    flow = 25
    world.speed = 1
    world.trace = 0
    world.pressure = 24
    world.setFlow(0.25)
    refresh()
    return
  }
  if (action === 'finding') {
    arrive()
    return
  }
  if (action.startsWith('key-')) press(Number(action.slice(4)))
  if (action.startsWith('prism-')) prism(Number(action.slice(6)))
  if (['listen', 'recall', 'finish', 'replay'].includes(action)) phrase(action)
  if (action === 'steady') pressureTest()
  if (action === 'hold') {
    if (speed > 25) {
      feedback('slowDown')
      return
    }
    sound.cue('focus')
    world.examine()
    feedback('watchTips')
    delay(2.42, () => {
      sound.cue('air')
      feedback('followRipple')
    })
    delay(4.4, () => completed('brain'))
  }
  if (action === 'pulse') pulse()
  lockButtons()
}
function lockButtons() {
  get('task')
    .querySelectorAll<HTMLButtonElement | HTMLInputElement>('button,input')
    .forEach((b) => {
      b.disabled = busy()
    })
}
document.addEventListener('click', (e) => {
  if (e.target === dialog) {
    if (e.clientX < dialog.getBoundingClientRect().left) closeDialog()
    return
  }
  const el = (e.target as Element).closest<HTMLButtonElement>('button[data-act]')
  if (el && !el.disabled) choose(el.dataset.act!)
})
document.addEventListener('input', (e) => {
  const slider = e.target as HTMLInputElement
  const v = slider.valueAsNumber
  if (slider.type !== 'range') return
  get(slider.id + 'Out').textContent = v + '%'
  switch (slider.id) {
    case 'valve':
      trial().data.pressure = v
      world.pressure = v
      sound.flow(v / 100)
      save()
      break
    case 'speed':
      speed = v
      world.speed = v / 100
      break
    case 'music':
      volume = v
      sound.music(v / 100)
      rememberAudio()
      break
    case 'flow':
      flow = v
      world.setFlow(v / 100)
      sound.flow(v / 100)
      break
  }
})

const touches = new Map<number, [number, number]>()
const joystick = get('touchpad')
let stickX = 0,
  stickY = 0
function clearMovement() {
  touches.clear()
  held.clear()
  stickX = stickY = 0
  ;(joystick.firstElementChild as HTMLElement).style.transform = ''
}
function flying() {
  return game.mode === 'explore' && game.place === 'room' && world.observer.flying
}
canvas.addEventListener('pointerdown', (e) => {
  if (!ready || home || reel) return
  canvas.setPointerCapture(e.pointerId)
  touches.set(e.pointerId, [e.clientX, e.clientY])
})
canvas.addEventListener('pointermove', (e) => {
  const p = touches.get(e.pointerId)
  if (!p) return
  const [x, y] = p
  if (touches.size === 2) {
    const [a, b] = Array.from(touches.values()).find((t) => t !== p)!
    const delta = Math.log(
      Math.max(2, Math.hypot(x - a, y - b)) / Math.max(2, Math.hypot(e.clientX - a, e.clientY - b)),
    )
    world.zoom(delta)
  } else if (touches.size === 1) world.drag((e.clientX - x) / innerWidth, (e.clientY - y) / innerHeight)
  p[0] = e.clientX
  p[1] = e.clientY
})
canvas.addEventListener('lostpointercapture', (e) => touches.delete(e.pointerId))
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    if (!home && !reel) world.zoom(Math.min(0.18, Math.max(-0.18, e.deltaY * (e.deltaMode ? 0.08 : 0.0016))))
  },
  { passive: false },
)
function steer(e: PointerEvent) {
  const bounds = joystick.getBoundingClientRect()
  const x = e.clientX - bounds.left - bounds.width / 2,
    y = e.clientY - bounds.top - bounds.height / 2
  const radius = Math.max(Math.hypot(x, y), 34)
  stickX = x / radius
  stickY = -y / radius
  ;(joystick.firstElementChild as HTMLElement).style.transform =
    'translate(' + stickX * 34 + 'px,' + -stickY * 34 + 'px)'
}
joystick.addEventListener('pointerdown', (e) => {
  joystick.setPointerCapture(e.pointerId)
  steer(e)
})
joystick.addEventListener('pointermove', (e) => {
  if (joystick.hasPointerCapture(e.pointerId)) steer(e)
})
joystick.addEventListener('lostpointercapture', clearMovement)
window.addEventListener('blur', clearMovement)
window.addEventListener('resize', () => world?.resize())
window.addEventListener('keyup', (e) => held.delete(e.code))
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return
  if (e.code === 'KeyL' && !e.repeat) {
    toggleLanguage()
    return
  }
  if (dialog.open) return
  if (e.code === 'KeyM' && !e.repeat) {
    toggleSound()
    return
  }
  if (home || !ready) return
  if (reel) {
    if (e.code === 'Escape') stopInspection()
    return
  }
  if (e.code === 'Escape') {
    if (game.mode === 'explore' && game.place === 'room') choose('story')
    else choose('explore')
    return
  }
  if (e.code === 'KeyJ') {
    choose('journal')
    return
  }
  if (e.code === 'KeyR') {
    choose('reset')
    return
  }
  if (e.code === 'KeyH') {
    choose('help')
    return
  }
  if (!e.repeat && /^[1-4]$/.test(e.key) && !trial().solved) {
    if (game.place === 'controls') choose('key-' + (Number(e.key) - 1))
    if (game.place === 'optics') choose('prism-' + (Number(e.key) - 1))
  }
  if (game.mode === 'explore' && game.place === 'room' && /^Key[WASDQE]$/.test(e.code)) {
    if (!flying()) choose('flight')
    held.add(e.code)
  }
})
const down = (key: string) => Number(held.has('Key' + key))
function animate(time: number) {
  requestAnimationFrame(animate)
  const dt = Math.min(0.1, (time - lastFrame) / 1000)
  lastFrame = time
  if (!ready || dialog.open || document.hidden) return
  if (home) {
    if (!reduced) world.render(dt, 'cover')
    return
  }
  if (reel) {
    direct(dt)
    world.render(dt, reel)
    return
  }
  if (flying()) {
    world.observer.travel(
      (down('D') - down('A') + stickX) * dt * 2.3,
      (down('E') - down('Q')) * dt * 1.9,
      (down('W') - down('S') + stickY) * dt * 2.3,
    )
  }
  if (busy()) {
    const todo = frames.filter((item) => (item.left -= dt) <= 0)
    frames = frames.filter((item) => item.left > 0)
    for (const item of todo) item.run()
    if (!busy()) lockButtons()
  }
  world.render(dt)
  project()
}

async function load() {
  initializeLanguage()
  intro()
  soundLabel()
  if (!document.fullscreenEnabled) mainButton('fullscreen').hidden = true
  try {
    world = new Workshop(canvas)
    if (!canvas.dataset.model) throw new Error('Missing workshop asset URL')
    await world.load(new URL(canvas.dataset.model, document.baseURI))
    ready = true
    document.body.classList.toggle('live', !reduced)
    startLabel()
    document.querySelectorAll<HTMLButtonElement>('.choices button').forEach((b) => {
      b.disabled = false
    })
    requestAnimationFrame(animate)
  } catch (err) {
    console.error(err)
    get('load').innerHTML = `${label('webgl')} <a data-gallery><u>${label('gallery')}</u></a>`
    localize(get('load'))
  }
}
void load()
