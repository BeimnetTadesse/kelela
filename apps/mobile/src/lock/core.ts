// Shake-to-lock: the rules only, no phone APIs, so they can be tested on a computer (test/lock.test.ts).
import { pinProblem, waitFor } from '../vault/core.ts'

export type Level = 'low' | 'medium' | 'high'
// Movement needed, in g with gravity removed. Higher sensitivity needs less.
const NEEDED: Record<Level, number> = { low: 2.2, medium: 1.6, high: 1.1 }
const JOLTS = 4 // two quick back-and-forth movements
const WITHIN = 1200
const APART = 60
const COOLDOWN = 2000

/** Feed accelerometer samples (in g). Returns true once for a deliberate shake: strong movements that keep
 *  changing direction. Walking, a bumpy ride, one knock or dropping the phone on a bed are not enough. */
export function shakeDetector(level: Level) {
  let gravity: number[] | null = null
  let jolts: { at: number; v: number[] }[] = []
  let quietUntil = 0
  return (x: number, y: number, z: number, at: number): boolean => {
    const sample = [x, y, z]
    gravity = gravity ? gravity.map((g, i) => g * 0.92 + sample[i] * 0.08) : sample
    const v = sample.map((s, i) => s - gravity![i])
    if (at < quietUntil || Math.hypot(...v) < NEEDED[level]) return false
    jolts = jolts.filter((j) => at - j.at <= WITHIN)
    const last = jolts[jolts.length - 1]
    const turned = !last || v.reduce((n, a, i) => n + a * last.v[i], 0) < 0
    if (!turned || (last && at - last.at < APART)) return false
    jolts.push({ at, v })
    if (jolts.length < JOLTS) return false
    jolts = []
    quietUntil = at + COOLDOWN
    return true
  }
}

export type LockDeps = {
  secrets: { get(k: string): Promise<string | null>; set(k: string, v: string): Promise<void>; remove(k: string): Promise<void> }
  randomHex(bytes: number): string
  sha256(text: string): Promise<string>
  now(): number
}
export type Check = { ok: true } | { ok: false; waitSeconds: number }
const K = { salt: 'l.salt', hash: 'l.hash', fails: 'l.fails', until: 'l.until', locked: 'l.locked' }

/** The optional PIN for opening the app again after it was hidden. Nothing is stored unless a PIN is chosen. */
export function createAppLock(d: LockDeps) {
  const hasPin = async () => !!(await d.secrets.get(K.hash))

  async function setPin(pin: string) {
    if (pinProblem(pin)) throw new Error('weak pin')
    const salt = d.randomHex(16)
    await d.secrets.set(K.salt, salt)
    await d.secrets.set(K.hash, await d.sha256(salt + pin))
  }

  // Wrong tries slow down in the same way as for the locked record, also after the app is restarted.
  async function check(pin: string): Promise<Check> {
    const until = Number((await d.secrets.get(K.until)) ?? 0)
    if (d.now() < until) return { ok: false, waitSeconds: Math.ceil((until - d.now()) / 1000) }
    const [salt, hash] = await Promise.all([d.secrets.get(K.salt), d.secrets.get(K.hash)])
    if (salt && hash && (await d.sha256(salt + pin)) === hash) {
      await d.secrets.remove(K.fails)
      await d.secrets.remove(K.until)
      return { ok: true }
    }
    const fails = Number((await d.secrets.get(K.fails)) ?? 0) + 1
    await d.secrets.set(K.fails, String(fails))
    const wait = waitFor(fails)
    if (wait) await d.secrets.set(K.until, String(d.now() + wait * 1000))
    return { ok: false, waitSeconds: wait }
  }

  async function removePin(pin: string): Promise<Check> {
    const r = await check(pin)
    if (r.ok) for (const k of Object.values(K)) await d.secrets.remove(k)
    return r
  }

  /** Remembered only with a PIN, so that closing and reopening the app does not get past the lock. */
  async function setLocked(locked: boolean) {
    if (locked && (await hasPin())) await d.secrets.set(K.locked, '1')
    else await d.secrets.remove(K.locked)
  }
  const isLocked = async () => (await d.secrets.get(K.locked)) === '1' && (await hasPin())

  return { hasPin, setPin, check, removePin, setLocked, isLocked }
}
