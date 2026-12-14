import { copy, type Message } from './copy'

import { type Language, initialLanguage, chooseLanguage, siteLink } from '../../lib/site'
let current: Language = 'en'

export function text(id: Message, n?: number) {
  const line = copy[id][current === 'en' ? 0 : 1]
  return n === undefined ? line : line.replace('{n}', String(n))
}

// Bind the text alone. Switching languages must not replace live inputs,
// highlighted keys, playing captions or the current WebGL scene.
export function label(id: Message, n?: number) {
  const value = text(id, n).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  return `<span data-t="${id}"${n === undefined ? '' : ' data-count="' + n + '"'}>${value}</span>`
}

export function setLabel(el: HTMLElement, id?: Message) {
  if (id) el.dataset.t = id
  else delete el.dataset.t
  el.textContent = id ? text(id) : ''
}

function message(value: string): Message {
  if (!Object.hasOwn(copy, value)) throw new Error('Unknown translation key ' + value)
  return value as Message
}

export function localize(root: ParentNode) {
  for (const el of root.querySelectorAll<HTMLElement>('[data-t],[data-tip],[data-aria]')) {
    const { t, tip, aria, count } = el.dataset
    if (t) el.textContent = text(message(t), count === undefined ? undefined : Number(count))
    if (tip) el.title = text(message(tip))
    if (aria) el.setAttribute('aria-label', text(message(aria)))
  }
  for (const button of root.querySelectorAll<HTMLElement>('[data-act=language]')) {
    button.lang = current === 'en' ? 'zh-Hans' : 'en'
  }
  for (const link of root.querySelectorAll<HTMLAnchorElement>('a[data-gallery]'))
    link.href = siteLink('gallery', current)
  for (const link of root.querySelectorAll<HTMLAnchorElement>('a[data-post]'))
    link.href = siteLink('post', current)
  for (const link of root.querySelectorAll<HTMLAnchorElement>('a[data-home]'))
    link.href = siteLink('home', current)
}

function refresh() {
  document.title = text('windowTitle')
  localize(document)
}

export function initializeLanguage() {
  current = initialLanguage()
  refresh()
}

export function toggleLanguage() {
  current = current === 'en' ? 'zh-Hans' : 'en'
  chooseLanguage(current)
  refresh()
}
