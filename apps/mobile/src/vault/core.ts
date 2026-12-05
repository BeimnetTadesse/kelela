// The locked record: all rules, no phone APIs, so it can be tested on a computer (test/vault.test.ts).
// Every file is AES-256-GCM encrypted with a random key. The key and the PIN check live in the phone's
// keystore-backed secure storage; the PIN guards the app, it is not what the key is made from.

export type Secrets = { get(k: string): Promise<string | null>; set(k: string, v: string): Promise<void>; remove(k: string): Promise<void> }
export type Files = { read(name: string): Promise<Uint8Array | null>; write(name: string, data: Uint8Array): Promise<void>; remove(name: string): Promise<void>; removeAll(): Promise<void> }
export type Box = { newKey(): Promise<string>; seal(data: Uint8Array, key: string): Promise<Uint8Array>; open(data: Uint8Array, key: string): Promise<Uint8Array> }
export type Deps = { secrets: Secrets; files: Files; box: Box; randomHex(bytes: number): string; sha256(text: string): Promise<string>; sha256Bytes(data: Uint8Array): Promise<string>; now(): number }

export type Fields = { when: string; where: string; who: string; what: string; incident?: string }
export type Entry = Fields & { id: string; addedAt: string; editedAt?: string; picture?: { mime: string; size: number; sha256?: string } }
/** Whether the saved copy still matches the fingerprint taken when it was added. */
export type Integrity = 'same' | 'changed' | 'unreadable' | 'none'
export type Unlock = { ok: true; key: string } | { ok: false; waitSeconds: number }

export const MAX_PICTURE_BYTES = 10 * 1024 * 1024
const FREE_TRIES = 5
const INDEX = 'index.bin'
const K = { key: 'v.key', salt: 'v.salt', hash: 'v.hash', fails: 'v.fails', until: 'v.until' }

export function pinProblem(pin: string): 'short' | 'weak' | null {
  if (!/^\d{6}$/.test(pin)) return 'short'
  const steps = [...pin].slice(1).map((d, i) => Number(d) - Number(pin[i]))
  return steps.every((x) => x === 0) || steps.every((x) => x === 1) || steps.every((x) => x === -1) ? 'weak' : null
}

/** Wait after the nth wrong try in a row: none for the first four, then 1, 2, 4 … minutes, at most an hour. */
export const waitFor = (fails: number) => (fails < FREE_TRIES ? 0 : Math.min(60 * 2 ** (fails - FREE_TRIES), 3600))

const encode = (x: unknown) => new TextEncoder().encode(JSON.stringify(x))
const decode = <T>(b: Uint8Array) => JSON.parse(new TextDecoder().decode(b)) as T

export function createVault(d: Deps) {
  // One change at a time, so two quick saves cannot overwrite each other.
  let queue: Promise<unknown> = Promise.resolve()
  const inTurn = <T>(fn: () => Promise<T>): Promise<T> => {
    const next = queue.then(fn, fn)
    queue = next.catch(() => undefined)
    return next
  }

  const hasPin = async () => !!(await d.secrets.get(K.hash))

  async function eraseAll() {
    // The key goes first: whatever is left on disk can no longer be read.
    for (const name of Object.values(K)) await d.secrets.remove(name)
    await d.files.removeAll()
  }

  async function setup(pin: string): Promise<string> {
    if (pinProblem(pin)) throw new Error('weak pin')
    if (await hasPin()) throw new Error('already set up')
    await eraseAll()
    const key = await d.box.newKey()
    const salt = d.randomHex(16)
    await d.secrets.set(K.key, key)
    await d.secrets.set(K.salt, salt)
    await d.secrets.set(K.hash, await d.sha256(salt + pin)) // written last: it marks the record as ready
    return key
  }

  async function unlock(pin: string): Promise<Unlock> {
    const until = Number((await d.secrets.get(K.until)) ?? 0)
    if (d.now() < until) return { ok: false, waitSeconds: Math.ceil((until - d.now()) / 1000) }
    const [salt, hash, key] = await Promise.all([d.secrets.get(K.salt), d.secrets.get(K.hash), d.secrets.get(K.key)])
    if (salt && hash && key && (await d.sha256(salt + pin)) === hash) {
      await d.secrets.remove(K.fails)
      await d.secrets.remove(K.until)
      return { ok: true, key }
    }
    const fails = Number((await d.secrets.get(K.fails)) ?? 0) + 1
    await d.secrets.set(K.fails, String(fails))
    const wait = waitFor(fails)
    if (wait) await d.secrets.set(K.until, String(d.now() + wait * 1000))
    return { ok: false, waitSeconds: wait }
  }

  /** Throws if the saved list cannot be read, so that a damaged list is never silently replaced. */
  async function list(key: string): Promise<Entry[]> {
    const raw = await d.files.read(INDEX)
    return raw ? decode<Entry[]>(await d.box.open(raw, key)) : []
  }
  const saveList = async (key: string, entries: Entry[]) => d.files.write(INDEX, await d.box.seal(encode(entries), key))

  const add = (key: string, fields: Fields, picture?: { mime: string; data: Uint8Array }) => inTurn(async () => {
    if (picture && picture.data.length > MAX_PICTURE_BYTES) throw new Error('too big')
    const entries = await list(key)
    const entry: Entry = { ...fields, id: d.randomHex(12), addedAt: new Date(d.now()).toISOString() }
    if (picture) {
      // Taken from the file as it was added, before it is encrypted.
      entry.picture = { mime: picture.mime, size: picture.data.length, sha256: await d.sha256Bytes(picture.data) }
      await d.files.write(`${entry.id}.bin`, await d.box.seal(picture.data, key))
    }
    await saveList(key, [entry, ...entries])
    return entry
  })

  async function picture(key: string, id: string): Promise<Uint8Array> {
    const raw = await d.files.read(`${id}.bin`)
    if (!raw) throw new Error('missing')
    return d.box.open(raw, key)
  }

  async function verify(key: string, id: string): Promise<Integrity> {
    const saved = (await list(key)).find((e) => e.id === id)?.picture?.sha256
    if (!saved) return 'none' // a note, or a picture added before fingerprints were kept
    try {
      return (await d.sha256Bytes(await picture(key, id))) === saved ? 'same' : 'changed'
    } catch {
      return 'unreadable' // missing, damaged or altered: it no longer decrypts
    }
  }

  /** Changes the written details only. The file, its fingerprint and the time it was added stay as they were,
   *  and the time of the change is kept. */
  const update = (key: string, id: string, fields: Fields) => inTurn(async () => {
    const entries = await list(key)
    if (!entries.some((e) => e.id === id)) throw new Error('missing')
    const { when, where, who, what, incident } = fields
    await saveList(key, entries.map((e) => (e.id === id ? { ...e, when, where, who, what, incident, editedAt: new Date(d.now()).toISOString() } : e)))
  })

  const remove = (key: string, id: string) => inTurn(async () => {
    await saveList(key, (await list(key)).filter((e) => e.id !== id))
    await d.files.remove(`${id}.bin`)
  })

  return { hasPin, setup, unlock, list, add, update, picture, verify, remove, eraseAll }
}
