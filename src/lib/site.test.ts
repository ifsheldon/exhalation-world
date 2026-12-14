import { expect, test } from 'bun:test'
import { preferredLanguage, siteLink, routes } from './site'

test('every screen links to its sibling offline and under a web subdirectory, even when storage is disabled', () => {
  for (const base of ['file:///Workshop%20tour/', 'https://example.org/games/']) {
    const from = new URL('fourth-note.html?lang=en&view=story#brain', base)
    for (const name of Object.keys(routes) as (keyof typeof routes)[]) {
      const link = new URL(siteLink(name, 'zh-Hans'), from)
      expect(link.href).toBe(base + routes[name] + '?lang=zh-Hans')
      expect(preferredLanguage(link, null)).toBe('zh-Hans')
      expect(preferredLanguage(link, 'en')).toBe('zh-Hans')
      expect(preferredLanguage(new URL(siteLink(name, 'en'), link), 'zh-Hans')).toBe('en')
    }
  }
})

test('the first visit follows the browser, then respects saved choices and rejects invalid overrides', () => {
  const page = new URL('https://example.org/workshop/index.html')
  expect(preferredLanguage(page, null, 'zh-SG')).toBe('zh-Hans')
  expect(preferredLanguage(page, 'en', 'zh-CN')).toBe('en')
  page.searchParams.set('lang', 'unknown')
  expect(preferredLanguage(page, 'zh-Hans')).toBe('zh-Hans')
  expect(preferredLanguage(page, 'unknown', 'de')).toBe('en')
  expect(preferredLanguage(page, null)).toBe('en')
})
