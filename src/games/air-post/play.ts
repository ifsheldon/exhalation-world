import { Sky, loadArt, paintings } from './sky'
import { Journey, clockIDs, clockRates, clamp, type Point } from './journey'
import { letters, scenes, song, chorus } from './letters'
import { AirScore } from './score'
import { View, type Overlay } from './ui'
import { drawInstrument, type Instrument } from './instruments'
import { drawPostcard } from './postcard'
import { initialLanguage, chooseLanguage, siteLink } from '../../lib/site'

const get = (id: string) => document.getElementById(id)!
const main = document.querySelector('main')!
const dialog = document.querySelector('dialog')!
const audio = new AirScore()
const saveKey = 'exhalation.air-post'
let stored = true
function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    stored = false
    return null
  }
}
function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    stored = false
  }
}
const ui = new View(initialLanguage() === 'zh-Hans')
const t = ui.t
const soundKey = 'exhalation.air-post.silent'
let muted = read(soundKey) === '1'
audio.mute(muted)
const restored = Journey.read(read(saveKey))
let game = restored ?? new Journey()
let started = !!restored
let home = true
let modal: Overlay | undefined
let memory = 0,
  chosen = 0,
  signature = ''
let press = false,
  drag: Point | undefined
let last = 0,
  time = 0,
  solvedAt = -5,
  noticeUntil = 0
let flightHint = false,
  wrong = false
const held = new Set<string>()
const sky = new Sky()
let marks: HTMLButtonElement[] = []
let instrument: CanvasRenderingContext2D | null = null
let loaded = false
const isFlight = () => !home && game.stage === 'flight'
const save = () => {
  if (started) store(saveKey, game.save())
}
const cancelInput = () => {
  press = false
  drag = undefined
  held.clear()
}
function notice(message: string) {
  get('notice').textContent = message
  get('notice').hidden = false
  noticeUntil = time + 2.65
}
function top() {
  get('tools').innerHTML = ui.tools(home, muted)
  get('brand').setAttribute('aria-label', t('Title screen', '标题画面'))
  ;(get('hall-link') as HTMLAnchorElement).href = siteLink('home', ui.zh ? 'zh-Hans' : 'en')
}
function open(mode: Overlay) {
  cancelInput()
  modal = mode
  dialog.innerHTML = ui.overlay(mode, game, home, memory, stored)
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function close() {
  if (dialog.open) dialog.close()
  modal = undefined
}
dialog.addEventListener('cancel', () => {
  modal = undefined
})
function postcard() {
  const s = chosen ? scenes[chosen] : 'night'
  const message = ui.line(chosen ? letters[chosen - 1].memory : game.bell === 'hour' ? chorus : song)
  const signer = signature.trim() || t('Pip, the post swallow', '邮差小燕子 皮普')
  const canvas = get('card') as HTMLCanvasElement
  drawPostcard(canvas, { image: paintings[s], chinese: ui.zh, message, signature: signer, serial: chosen })
  canvas.setAttribute('aria-label', message + ' — ' + signer)
}
function operation() {
  get('operation').innerHTML = ui.operation(game)
  if (wrong && game.stage === 'letter' && game.leg === 1) {
    get('hint').textContent =
      game.clock === 0
        ? t('This one swings too fast. Try another clock.', '这座钟摆得太快。换一座试试。')
        : t('This pendulum is too slow. Try another clock.', '这座钟摆得太慢。换一座试试。')
  }
}
function mission() {
  const { flight, leg } = game
  const goal = get('mission')
  goal.textContent =
    flight.count < 3
      ? t('Fly through the rings', '穿过光环') + '  ' + flight.count + ' / 3'
      : t('Deliver the letter', '投递信件')
  if (flight.count === 2 && !game.hasStamp(leg)) {
    goal.nextElementSibling!.textContent = t('Blue stamp · Optional memory', '蓝色邮票 · 可选回忆')
  } else {
    goal.nextElementSibling!.textContent = matchMedia('(pointer: coarse)').matches
      ? t('Tap or drag to fly', '点按或拖动飞行')
      : t('Click, drag or use arrow keys', '点击、拖动或按方向键飞行')
  }
  marks.forEach((el, i) => {
    el.hidden = i < 3 ? flight.taken(i) : i === 3 ? game.hasStamp(leg) : false
    el.classList.toggle('next', i === flight.next)
    if (i === 4) el.classList.toggle('locked', flight.count < 3)
  })
}
function language() {
  ui.zh = !ui.zh
  const lang = ui.zh ? 'zh-Hans' : 'en'
  chooseLanguage(lang)
  render(false)
  if (modal) open(modal)
}
function render(enter = true) {
  cancelInput()
  document.documentElement.lang = ui.zh ? 'zh-Hans' : 'en'
  document.title = ui.title() + ' · ' + t('Exhalation', '呼吸')
  document.body.className = home ? 'home' : game.stage
  get('notice').hidden = true
  top()
  marks = []
  instrument = null
  if (enter) {
    sky.start(time)
    flightHint = false
    wrong = false
    audio.chapter(home ? 0 : game.stage === 'return' || game.stage === 'postcard' ? 4 : game.leg)
  }
  get('splash').hidden = !home
  main.hidden = home
  if (home) {
    main.replaceChildren()
    get('begin').textContent = started ? t('Continue', '继续旅程') : t('Open the letter', '拆开信件')
    get('restart').hidden = !started
    ;(get('workshop') as HTMLAnchorElement).href = siteLink('workshop', ui.zh ? 'zh-Hans' : 'en')
  } else
    switch (game.stage) {
      case 'letter':
      case 'ready': {
        main.innerHTML = ui.letter(game)
        instrument = (get('instrument') as HTMLCanvasElement).getContext('2d')
        if (wrong) operation()
        break
      }
      case 'flight':
        main.innerHTML = ui.flight(game)
        marks = Array.from(main.querySelectorAll<HTMLButtonElement>('.mark'))
        mission()
        break
      case 'return':
        main.innerHTML = ui.ending(game)
        break
      case 'postcard':
        main.innerHTML = ui.postcard(game, chosen)
        ;(get('signature') as HTMLInputElement).value = signature
        postcard()
        break
    }
  draw()
  if (enter && !home && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    main.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 560, easing: 'ease-out' })
  }
}
function begin() {
  home = false
  started = true
  audio.unlock()
  audio.cue('letter')
  save()
  render()
}
function solved() {
  press = false
  solvedAt = time
  wrong = false
  document.body.className = 'ready'
  operation()
  save()
  audio.cue('ready')
  const pane = main.querySelector('.scroll')!
  if (pane.scrollHeight > pane.clientHeight) pane.scrollTop = pane.scrollHeight
}
function pump(n: number) {
  if (home || modal || game.stage !== 'letter' || game.leg !== 0) return
  game.pump(n)
  get('level').textContent = Math.round(game.charge * 100) + '%'
  if (game.charge === 1) solved()
}
function glide(i = game.flight.next) {
  if (isFlight() && !modal) {
    game.flight.aim(i)
    audio.cue('wing')
  }
}
function use(action: string) {
  switch (action) {
    case 'language':
      language()
      return
    case 'help':
    case 'bag':
    case 'restart':
      open(action)
      return
    case 'close':
      close()
      return
    case 'mute':
      muted = !muted
      store(soundKey, muted ? '1' : '0')
      audio.mute(muted)
      if (!muted) {
        audio.unlock()
        audio.cue('spark')
      }
      top()
      return
    case 'reset':
      close()
      game = new Journey()
      chosen = 0
      signature = ''
      begin()
      return
    case 'home':
      close()
      save()
      home = true
      render()
      return
    case 'begin':
      begin()
      return
    case 'depart':
      if (game.stage === 'ready') {
        game.depart()
        audio.cue('wing')
        save()
        render()
      }
      return
    case 'match':
      if (game.tryClock()) {
        audio.cue('bell')
        solved()
      } else {
        wrong = true
        operation()
        audio.cue('click')
      }
      return
    case 'glide':
      glide()
      return
    case 'song':
    case 'hour':
      if (game.stage !== 'return' || game.bell) return
      game.ring(action)
      audio.cue(action === 'hour' ? 'chorus' : 'solo')
      save()
      render()
      return
    case 'write':
      game.write()
      save()
      audio.cue('letter')
      render()
      return
    case 'save': {
      const link = document.createElement('a')
      link.href = (get('card') as HTMLCanvasElement).toDataURL('image/png')
      link.download = 'The Air Post - ' + (chosen + 1) + '.png'
      link.click()
      audio.cue('stamp')
      return
    }
  }
  for (const i of clockIDs) {
    if (action === 'clock' + i) {
      game.clock = i
      wrong = false
      operation()
      audio.cue('click')
    }
    if (action === 'leaf' + i) {
      game.flip(i)
      audio.cue('click')
      if (game.stage === 'ready') solved()
      else operation()
    }
  }
  for (let i = 0; i <= 4; i++) {
    if (action === 'letter' + i && i <= game.leg) {
      memory = i
      open('reread')
    }
    if (action === 'read' + i && game.hasStamp(i)) {
      memory = i
      open('memory')
    }
    if (action === 'pick' + i && (i === 0 || game.hasStamp(i - 1))) {
      chosen = i
      for (const el of main.querySelectorAll<HTMLElement>('.option'))
        el.classList.toggle('selected', el.dataset.do === action)
      audio.cue('stamp')
      postcard()
    }
  }
}

document.addEventListener('click', (e) => {
  const el = (e.target as Element).closest<HTMLButtonElement>('button')
  if (el?.dataset.do === 'pump' && e.detail === 0) pump(0.25)
  else if (el?.dataset.do) use(el.dataset.do)
  else if (el?.dataset.to !== undefined && e.detail === 0) glide(Number(el.dataset.to))
})
document.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement
  if (el.id === 'pressure') {
    game.setPressure(el.valueAsNumber / 100)
    if (game.stage === 'ready') solved()
  }
  if (el.id === 'signature') {
    signature = el.value
    postcard()
  }
})
main.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0 || modal) return
  const el = e.target as Element
  if (el.closest('[data-do=pump]')) {
    press = true
    audio.cue('air')
    pump(0.075)
  }
  if (!isFlight() || !el.closest('#air')) return
  const mark = el.closest<HTMLButtonElement>('.mark')
  if (mark) {
    glide(Number(mark.dataset.to))
    return
  }
  drag = { x: e.clientX, y: e.clientY }
  game.flight.target = sky.toWorld(drag.x, drag.y)
  audio.cue('wing')
})
window.addEventListener('pointermove', (e) => {
  if (drag && e.isPrimary) drag = { x: e.clientX, y: e.clientY }
})
const release = (e: PointerEvent) => {
  if (e.isPrimary) {
    drag = undefined
    press = false
  }
}
window.addEventListener('pointercancel', release)
window.addEventListener('pointerup', release)
window.addEventListener('blur', cancelInput)
window.addEventListener('resize', () => {
  sky.resize()
  if (loaded) draw()
})
window.addEventListener('pagehide', save)
document.addEventListener('visibilitychange', () => {
  audio.pause(document.hidden)
  if (document.hidden) {
    cancelInput()
    save()
  }
  last = 0
})

window.addEventListener('keydown', (e) => {
  if (!loaded || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
  if ((e.target as HTMLElement).id === 'signature') {
    if (e.code === 'Escape') (e.target as HTMLElement).blur()
    return
  }
  if (e.code === 'KeyL' && !e.repeat) {
    language()
    return
  }
  if (modal) return
  if (e.code === 'KeyM' && !e.repeat) {
    use('mute')
    return
  }
  if (e.code === 'KeyH' || e.code === 'Escape') {
    open('help')
    return
  }
  if (!home && e.code === 'KeyB') {
    open('bag')
    return
  }
  if (isFlight()) {
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) glide()
    }
    if (
      ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)
    ) {
      e.preventDefault()
      held.add(e.code)
    }
  }
  if (!home && game.stage === 'letter' && game.leg === 0 && e.code === 'Space') {
    e.preventDefault()
    if (!press) {
      press = true
      audio.cue('air')
    }
  }
})
window.addEventListener('keyup', (e) => {
  held.delete(e.code)
  if (e.code === 'Space') press = false
})
function fly(dt: number) {
  const f = game.flight
  const key = (a: string, b: string) => Number(held.has(a) || held.has(b))
  if (drag) f.target = sky.toWorld(drag.x, drag.y)
  f.move(dt, {
    x: key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft'),
    y: key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp'),
  })
  const event = game.collect()
  if (event) {
    save()
    if (event === 'land') {
      audio.cue(game.stage === 'return' ? 'finish' : 'letter')
      render()
      return
    }
    sky.spark(f.position)
    if (event === 'stamp') {
      notice(t('Stamp collected · ', '已收集邮票 · ') + ui.line(letters[game.leg].stamp))
      audio.cue('stamp')
    } else audio.cue('spark', f.count - 1)
    mission()
  }
  if (!flightHint && f.count < 3 && f.touching(4)) {
    notice(t('Follow the gold rings first.', '先穿过全部金色光环。'))
    flightHint = true
  }
}
function draw(background = true) {
  const stage = game.stage
  const index = home
    ? 0
    : stage === 'return'
      ? 1
      : stage === 'postcard'
        ? 4
        : game.leg + Number(stage === 'flight')
  const flight = isFlight() ? game.flight : undefined
  const fair = !home && stage === 'return' ? (game.bell ? 'noon' : 'approach') : undefined
  if (background) sky.draw(time, scenes[index], home, flight, fair)
  if (flight) {
    const margin = Math.min(56, innerWidth * 0.095)
    marks.forEach((el, i) => {
      if (el.hidden) return
      const { x, y } = sky.project(flight.marks[i])
      const edge = x < margin || x > innerWidth - margin
      const pin = edge && i === flight.next
      el.style.visibility = !edge || pin ? 'visible' : 'hidden'
      if (edge && !pin) return
      el.classList.toggle('edge', edge)
      el.classList.toggle('left', x < margin)
      el.style.transform =
        'translate3d(' + clamp(x, margin, innerWidth - margin) + 'px,' + y + 'px,0) translate(-50%,-50%)'
    })
  }
  if (instrument) {
    const c = instrument
    const state: Instrument =
      game.leg === 0
        ? { kind: 'wind', time, charge: game.charge }
        : game.leg === 1
          ? { kind: 'clock', time, rate: clockRates[game.clock] }
          : game.leg === 2
            ? {
                kind: 'mind',
                time,
                turns: game.leaves,
                pulse: stage === 'ready' ? clamp((time - solvedAt) / 1.5, 0, 1) : 0,
              }
            : { kind: 'city', time, pressure: game.pressure }
    c.setTransform(1.5, 0, 0, 1.5, 0, 0)
    c.clearRect(0, 0, 640, 400)
    drawInstrument(c, state)
  }
}
function frame(now: number) {
  const dt = last ? Math.min(0.065, (now - last) / 1000) : 0
  last = now
  if (!modal && !document.hidden) {
    time += dt
    if (time > noticeUntil && !get('notice').hidden) get('notice').hidden = true
    if (press) pump(dt * 0.48)
    if (isFlight()) fly(dt)
    if (home || instrument || isFlight() || game.stage === 'return') draw(!instrument)
  }
  requestAnimationFrame(frame)
}
async function boot() {
  await Promise.all([
    loadArt(),
    document.fonts.load('600 46px Cormorant'),
    document.fonts.load('italic 500 52px Cormorant'),
    document.fonts.load('500 24px Cormorant'),
    document.fonts.load('600 14px "DM Sans"'),
  ])
  loaded = true
  render()
  requestAnimationFrame(frame)
}
boot().catch((err) => {
  console.error(err)
  main.textContent = t(
    'Could not open the city illustrations. Reopen the complete air-post.html file.',
    '无法载入城市插画。请重新打开完整的 air-post.html 文件。',
  )
})
