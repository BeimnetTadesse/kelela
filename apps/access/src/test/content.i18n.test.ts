import { describe, expect, it } from 'vitest'
import { en } from '../content/en'
import { bundles } from '../i18n/catalogs'
import { plain } from '../lib/display'
import { regionName } from '../i18n/regions'

const langs = ['am', 'om', 'ti', 'ar'] as const

describe('long information pages in every language', () => {
  it.each(langs)('%s translates every group, topic, step and sentence, keeping ids and links', (l) => {
    const c = bundles[l].content
    expect(c.happening.groups).toHaveLength(en.happening.groups.length)
    c.happening.groups.forEach((g, i) => {
      const src = en.happening.groups[i]
      expect(g.id).toBe(src.id)
      expect(g.categories).toEqual(src.categories)
      expect(g.title, g.id).not.toBe(src.title)
      expect(g.options, g.id).not.toBe(src.options)
      expect(g.examples, g.id).toHaveLength(src.examples.length)
      g.examples.forEach((e, j) => expect(e).not.toBe(src.examples[j]))
    })
    c.onlineAbuse.topics.forEach((t, i) => {
      expect(t.steps, t.id).toHaveLength(en.onlineAbuse.topics[i].steps.length)
      expect(t.title).not.toBe(en.onlineAbuse.topics[i].title)
    })
    for (const k of ['heading', 'intro', 'noRecord', 'findLabel', 'guideLink', 'onlineLink'] as const) expect(c.happening[k], k).not.toBe(en.happening[k])
    for (const k of ['heading', 'intro', 'legend', 'neverAsk', 'legal', 'noSpecialist', 'findLabel'] as const) expect(c.onlineAbuse[k], k).not.toBe(en.onlineAbuse[k])
    for (const k of ['heading', 'body', 'meanwhile', 'find'] as const) expect(c.rights[k], k).not.toBe(en.rights[k])
    expect(c.reviewNotice).not.toBe(en.reviewNotice)
  })

  it('English keeps the original text', () => {
    expect(bundles.en.content.happening.heading).toBe("What's happening?")
  })
})

describe('display helpers', () => {
  it('plain() drops the stored FICTIONAL marker from names', () => {
    expect(plain('FICTIONAL Abay Law Centre')).toBe('Abay Law Centre')
    expect(plain('Checked by FICTIONAL demo verifier')).toBe('Checked by demo verifier')
    expect(plain(null)).toBe('')
  })
  it('region names are translated by slug, English keeps the server name', () => {
    expect(regionName('am', 'oromia', 'Oromia')).toBe('ኦሮሚያ')
    expect(regionName('en', 'oromia', 'Oromia')).toBe('Oromia')
    expect(regionName('ar', 'unknown', 'X')).toBe('X')
  })
})
