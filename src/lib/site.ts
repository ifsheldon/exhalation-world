export const routes = {
  home: 'index.html',
  post: 'air-post.html',
  workshop: 'fourth-note.html',
  gallery: 'gallery.html',
} as const
export type PageId = keyof typeof routes
export type Language = 'en' | 'zh-Hans'

const storageKey = 'exhalation.language'
const valid = (value: string | null): value is Language => value === 'en' || value === 'zh-Hans'

export function preferredLanguage(url: URL, saved: string | null, locale = 'en'): Language {
  const requested = url.searchParams.get('lang')
  if (valid(requested)) return requested
  if (valid(saved)) return saved
  return locale.split('-')[0] === 'zh' ? 'zh-Hans' : 'en'
}

export function siteLink(page: PageId, language: Language) {
  return routes[page] + '?' + new URLSearchParams({ lang: language })
}

function remember(lang: Language) {
  try {
    localStorage.setItem(storageKey, lang)
  } catch {
    /* Links carry the language without storage. */
  }
}

export function savedLanguage(): Language | null {
  try {
    const saved = localStorage.getItem(storageKey)
    return valid(saved) ? saved : null
  } catch {
    return null // Storage can be disabled for local files.
  }
}

export function initialLanguage(): Language {
  const url = new URL(location.href)
  const lang = preferredLanguage(url, savedLanguage(), navigator.language)
  if (url.searchParams.get('lang') === lang) remember(lang)
  document.documentElement.lang = lang
  return lang
}

export function chooseLanguage(lang: Language) {
  remember(lang)
  document.documentElement.lang = lang
  const url = new URL(location.href)
  if (url.searchParams.has('lang')) {
    url.searchParams.set('lang', lang)
    try {
      history.replaceState(history.state, '', url)
    } catch {
      /* Some file viewers restrict history. */
    }
  }
}
