import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { describe, it } from 'node:test'
import { createAppLock, shakeDetector, type Level } from '../src/lock/core.ts'

// Samples every 40 ms; the phone lies still first so that gravity is known.
function run(level: Level, movement: (i: number) => [number, number, number], samples = 50) {
  const feed = shakeDetector(level)
  let t = 0
  for (let i = 0; i < 25; i++) feed(0, 0, 1, (t += 40))
  let hits = 0
  for (let i = 0; i < samples; i++) if (feed(...movement(i), (t += 40))) hits++
  return hits
}
const shaking = (g: number) => (i: number): [number, number, number] => [Math.floor(i / 3) % 2 ? -g : g, 0, 1]

describe('shake detection', () => {
  it('notices a firm back-and-forth shake once, not again right away', () => assert.equal(run('medium', shaking(2.5), 40), 1))
  it('ignores a phone lying still or being turned slowly', () => {
    assert.equal(run('high', () => [0, 0, 1]), 0)
    assert.equal(run('high', (i) => [Math.sin(i / 20), 0, Math.cos(i / 20)]), 0)
  })
  it('ignores walking', () => assert.equal(run('high', (i) => [0, 0, 1 + 0.5 * Math.sin(i / 2)], 200), 0))
  it('ignores a single knock or drop', () => assert.equal(run('high', (i) => (i === 5 ? [4, 0, 1] : i === 6 ? [-3, 0, 1] : [0, 0, 1])), 0))
  it('follows the chosen sensitivity', () => {
    assert.equal(run('high', shaking(1.4), 30), 1)
    assert.equal(run('low', shaking(1.4), 30), 0)
  })
})

function phone() {
  const secrets = new Map<string, string>()
  const clock = { t: 1_000_000 }
  const lock = createAppLock({
    secrets: { get: async (k) => secrets.get(k) ?? null, set: async (k, v) => void secrets.set(k, v), remove: async (k) => void secrets.delete(k) },
    randomHex: (n) => randomBytes(n).toString('hex'),
    sha256: async (x) => createHash('sha256').update(x).digest('hex'),
    now: () => clock.t,
  })
  return { lock, secrets, clock }
}

describe('app lock PIN', () => {
  it('stores nothing without a PIN, and does not remember being hidden', async () => {
    const { lock, secrets } = phone()
    await lock.setLocked(true)
    assert.equal(secrets.size, 0)
    assert.equal(await lock.isLocked(), false)
  })
  it('stays locked until opened, never storing the PIN itself', async () => {
    const { lock, secrets } = phone()
    await lock.setPin('482913')
    await lock.setLocked(true)
    assert.equal(await lock.isLocked(), true)
    assert.ok(![...secrets.values()].some((v) => v.includes('482913')))
    assert.deepEqual(await lock.check('482913'), { ok: true })
  })
  it('refuses weak PINs and slows down wrong tries', async () => {
    const { lock, clock } = phone()
    await assert.rejects(lock.setPin('123456'))
    await lock.setPin('482913')
    for (let i = 0; i < 4; i++) assert.deepEqual(await lock.check('000111'), { ok: false, waitSeconds: 0 })
    assert.deepEqual(await lock.check('000111'), { ok: false, waitSeconds: 60 })
    assert.equal((await lock.check('482913')).ok, false) // even the right PIN waits
    clock.t += 61_000
    assert.equal((await lock.check('482913')).ok, true)
  })
  it('removes the PIN only with the PIN', async () => {
    const { lock, secrets } = phone()
    await lock.setPin('482913')
    assert.equal((await lock.removePin('000111')).ok, false)
    assert.equal(await lock.hasPin(), true)
    assert.equal((await lock.removePin('482913')).ok, true)
    assert.equal(secrets.size, 0)
  })
})
