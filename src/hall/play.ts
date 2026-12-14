import { initialLanguage, chooseLanguage, savedLanguage, routes, siteLink, type PageId } from '../lib/site'
import { AirScore } from '../games/air-post/score'

const about = document.querySelector<HTMLDialogElement>('dialog')!
const sound = document.querySelector<HTMLButtonElement>('#music')!
const language = document.querySelector<HTMLButtonElement>('#language')!
const games = Array.from(document.querySelectorAll<HTMLAnchorElement>('.story'))
const music = new AirScore()
let lang = initialLanguage()
let playing = false

function translate() {
  const chinese = lang === 'zh-Hans'
  document.title = chinese ? '呼吸 · 选择故事' : 'Exhalation · Choose a story'
  document.querySelector('header nav')!.setAttribute('aria-label', chinese ? '呼吸' : 'Exhalation')
  document.querySelector('header nav+nav')!.setAttribute('aria-label', chinese ? '设置' : 'Settings')
  const text = language.querySelector('span')!
  text.lang = chinese ? 'en' : 'zh-Hans'
  text.textContent = chinese ? 'EN' : '中文'
  language.title = chinese ? 'Switch to English (L)' : '切换到简体中文（L）'
  language.setAttribute('aria-label', language.title)
  for (const page of Object.keys(routes) as PageId[]) {
    for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-page="' + page + '"]')) {
      link.href = siteLink(page, lang)
    }
  }
  updateMusic()
}
function updateMusic() {
  sound.title =
    lang === 'zh-Hans'
      ? playing
        ? '关闭首页音乐（M）'
        : '播放首页音乐（M）'
      : playing
        ? 'Mute menu music (M)'
        : 'Play menu music (M)'
  sound.setAttribute('aria-pressed', String(playing))
}
language.addEventListener('click', () => {
  lang = lang === 'zh-Hans' ? 'en' : 'zh-Hans'
  chooseLanguage(lang)
  translate()
})
sound.addEventListener('click', () => {
  playing = !playing
  music.mute(!playing)
  if (playing) music.unlock()
  updateMusic()
})
document.addEventListener('visibilitychange', () => music.pause(document.hidden))
document.querySelector('#about')!.addEventListener('click', () => about.showModal())
document.querySelector('#close')!.addEventListener('click', () => about.close())
about.addEventListener('click', (event) => {
  if (event.target !== about) return
  const bounds = about.getBoundingClientRect()
  if (
    event.clientX < bounds.left ||
    event.clientX > bounds.right ||
    event.clientY < bounds.top ||
    event.clientY > bounds.bottom
  )
    about.close()
})

document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing || about.open) return
  if (!event.repeat && event.code === 'KeyL') language.click()
  if (!event.repeat && event.code === 'KeyM') sound.click()
  if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return
  event.preventDefault()
  const backwards = event.key === 'ArrowUp' || event.key === 'ArrowLeft'
  const selected = games.findIndex((game) => game === document.activeElement)
  const index =
    selected < 0 ? Number(!backwards) : (selected + (backwards ? -1 : 1) + games.length) % games.length
  games[index].focus()
  if (playing) music.cue('spark', index)
})

translate()
window.addEventListener('pageshow', (event) => {
  if (!event.persisted) return
  // The player may have changed languages in a game before pressing Back.
  const saved = savedLanguage()
  if (saved && saved !== lang) {
    lang = saved
    chooseLanguage(lang)
    translate()
  }
})

const canvas = document.querySelector('canvas')!
const ctx = canvas.getContext('2d')!
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const stars = Array.from({ length: 145 }, () => ({
  x: Math.random(),
  y: Math.random(),
  radius: 0.45 + Math.random() * 1.3,
  phase: Math.random() * 6.28,
  speed: 0.002 + Math.random() * 0.009,
}))
let raf = 0
function draw(now: number) {
  const t = now / 1000
  const w = canvas.width,
    h = canvas.height
  ctx.clearRect(0, 0, w, h)
  for (const star of stars) {
    const x = star.x * w + 9 * Math.sin(t * 0.35 + star.phase)
    const y = (1 - ((star.y + t * star.speed) % 1)) * h
    ctx.fillStyle = star.radius > 1.1 ? '#ffcf7b' : '#fff6d2'
    ctx.globalAlpha = 0.38 + 0.27 * Math.cos(star.phase + t * 0.89)
    ctx.beginPath()
    ctx.arc(x, y, star.radius, 0, 2 * Math.PI)
    ctx.fill()
  }
  if (!motion.matches) raf = requestAnimationFrame(draw)
}
function resize() {
  cancelAnimationFrame(raf)
  canvas.width = canvas.clientWidth
  canvas.height = canvas.clientHeight
  draw(0)
}
window.addEventListener('resize', resize)
motion.addEventListener('change', resize)
resize()
