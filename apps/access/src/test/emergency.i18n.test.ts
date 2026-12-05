import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { EN } from '../emergency/locales/en'
import { loadLocale, norm, translatePage } from '../emergency/translate'

const html = readFileSync('emergency.html', 'utf8')
const body = html.slice(html.indexOf('<body'), html.indexOf('<script'))

function pageTexts(): string[] {
  document.body.innerHTML = body.replace(/^<body[^>]*>/, '')
  const out: string[] = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = norm(n.nodeValue ?? '')
    if (t) out.push(t)
  }
  return out
}

const dynamicOnly = new Set(['This language is waiting for native-speaker and practitioner review, so this page is shown in English for now.'])

describe('emergency page translations', () => {
  it('the English source list matches every fixed text on the page, in order', () => {
    // Headings repeat the jump-button words, so compare each distinct line once, in order of first use.
    const texts = [...new Set(pageTexts().filter((t) => !dynamicOnly.has(t) && t !== '.'))]
    expect(texts).toEqual(EN.map(norm))
  })

  it.each(['am', 'om', 'ti', 'ar'] as const)('%s has a translation for every line, and keeps the brand name', async (lang) => {
    const loaded = await loadLocale(lang)
    expect(loaded).not.toBeNull()
    const l = loaded!
    expect(l.dict.size).toBe(new Set(EN.map(norm)).size)
    for (const en of EN) {
      const t = l.dict.get(norm(en))
      expect(t, en).toBeTruthy()
      expect(t, en).not.toBe(en)
      if (en.includes('KELELA')) expect(t, en).toContain('KELELA')
    }
    expect(l.ui.call('123')).toContain('123')
    expect(l.draft.length).toBeGreaterThan(10)
  })

  it('translating the page replaces the text and leaves links and buttons in place', async () => {
    pageTexts()
    const l = (await loadLocale('am'))!
    translatePage(document.body, l)
    expect(document.querySelector('h1')?.textContent).toBe('አሁን እርዳታ ያግኙ')
    expect(document.getElementById('quick-exit')).not.toBeNull()
    expect(document.querySelector('#card-police h2')?.textContent?.trim()).toBe('ፖሊስ፦ አሁን አደጋ ውስጥ ነኝ')
  })

  it('English and unknown languages are left alone', async () => {
    expect(await loadLocale('en')).toBeNull()
    expect(await loadLocale('xx')).toBeNull()
  })
})
