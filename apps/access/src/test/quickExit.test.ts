import { describe, expect, it } from 'vitest'
import { EXIT_SITES, pickExitUrl } from '../lib/quickExit'

describe('quick exit destination', () => {
  it('goes to Pinterest, over https', () => {
    for (const u of EXIT_SITES) expect(u).toMatch(/^https:\/\//)
    expect(pickExitUrl(() => 0)).toBe('https://www.pinterest.com/')
    expect(pickExitUrl(() => 0.99)).toBe('https://www.pinterest.com/')
  })
  it('never names KELELA or anything about help', () => {
    for (const u of EXIT_SITES) expect(u).not.toMatch(/kelela|help|abuse|violence/i)
  })
})
