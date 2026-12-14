import { chooseLanguage, initialLanguage, siteLink } from '../lib/site'
import { labels, plates, imageAlt, number } from './plates'

const nav = document.querySelector('nav')!
const views = Array.from(nav.querySelectorAll('button'), (button) => {
  const image = button.querySelector('img')!
  return { button, image, name: button.querySelector('.name')!, fullSize: new URL(image.src) }
})
const toggle = document.querySelector<HTMLButtonElement>('#language')!
const main = document.querySelector<HTMLImageElement>('#plate')!
const original = document.querySelector<HTMLAnchorElement>('#open')!
const full = document.querySelector<HTMLAnchorElement>('#full')!
const prev = document.querySelector<HTMLButtonElement>('#prev')!
const next = document.querySelector<HTMLButtonElement>('#next')!
const home = document.querySelector<HTMLAnchorElement>('#home')!
const workshop = document.querySelector<HTMLAnchorElement>('#play')!
let language = initialLanguage()
let current = 0

// Offline HTML embeds JPEGs as data URLs, which browsers block in new tabs.
// Keep one Blob URL per opened plate for the lifetime of the gallery.
function offlineImage(source: URL): URL {
  const binary = atob(source.pathname.slice(source.pathname.indexOf(',') + 1))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i)
  return new URL(URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' })))
}

function show(index: number) {
  views[current].button.removeAttribute('aria-current')
  current = (index + plates.length) % plates.length
  const view = views[current]
  view.button.setAttribute('aria-current', 'true')
  const plate = plates[current]
  const [title, caption] = plate[language]
  if (main.src !== view.image.src) main.src = view.image.src
  main.alt = imageAlt(current, language)
  if (view.fullSize.protocol === 'data:') view.fullSize = offlineImage(view.fullSize)
  original.href = full.href = view.fullSize.href
  document.querySelector('#caption')!.textContent = caption
  document.querySelector('#count')!.textContent = number(current + 1) + ' / ' + number(plates.length)
  document.title = labels[language].heading + ' · ' + title
}

function translate() {
  const copy = labels[language]
  home.href = siteLink('home', language)
  workshop.href = siteLink('workshop', language)
  home.lastElementChild!.textContent = copy.home
  workshop.firstElementChild!.textContent = copy.workshop
  document.querySelector('h1')!.textContent = copy.heading
  document.querySelector('#credit')!.textContent = copy.credit
  document.querySelector('#author')!.textContent = copy.author
  full.firstElementChild!.textContent = copy.full
  original.title = copy.open
  prev.setAttribute('aria-label', copy.prev)
  next.setAttribute('aria-label', copy.next)
  nav.setAttribute('aria-label', copy.nav)
  views.forEach((view, i) => {
    view.name.textContent = plates[i][language][0]
  })
  const target = language === 'en' ? 'zh-Hans' : 'en'
  toggle.lang = target
  toggle.textContent = labels[target].toggle
  toggle.title = labels[target].switchTo
  toggle.setAttribute('aria-label', toggle.title)
  show(current)
}

toggle.onclick = () => {
  language = language === 'en' ? 'zh-Hans' : 'en'
  chooseLanguage(language)
  translate()
}
views.forEach((view, i) => {
  view.button.onclick = () => show(i)
})
prev.onclick = () => show(current - 1)
next.onclick = () => show(current + 1)
document.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return
  if (event.code === 'KeyL' && !event.repeat) toggle.click()
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
  event.preventDefault()
  show(current + (event.key === 'ArrowRight' ? 1 : -1))
  if (nav.contains(document.activeElement)) views[current].button.focus()
})
translate()
