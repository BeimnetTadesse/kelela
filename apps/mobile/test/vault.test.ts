import assert from 'node:assert/strict'
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { describe, it } from 'node:test'
import { toBase64 } from '../src/vault/base64.ts'
import { MAX_PICTURE_BYTES, createVault, pinProblem, waitFor, type Deps } from '../src/vault/core.ts'

// Stand-ins for the phone: real AES-GCM, in-memory storage.
function phone() {
  const secrets = new Map<string, string>()
  const files = new Map<string, Uint8Array>()
  const clock = { t: 1_000_000 }
  const deps: Deps = {
    secrets: { get: async (k) => secrets.get(k) ?? null, set: async (k, v) => void secrets.set(k, v), remove: async (k) => void secrets.delete(k) },
    files: {
      read: async (n) => files.get(n) ?? null, write: async (n, d) => void files.set(n, d),
      remove: async (n) => void files.delete(n), removeAll: async () => files.clear(),
    },
    box: {
      newKey: async () => randomBytes(32).toString('base64'),
      async seal(data, key) {
        const iv = randomBytes(12)
        const c = createCipheriv('aes-256-gcm', Buffer.from(key, 'base64'), iv)
        const body = Buffer.concat([c.update(data), c.final()])
        return new Uint8Array(Buffer.concat([iv, body, c.getAuthTag()]))
      },
      async open(data, key) {
        const b = Buffer.from(data)
        const c = createDecipheriv('aes-256-gcm', Buffer.from(key, 'base64'), b.subarray(0, 12))
        c.setAuthTag(b.subarray(b.length - 16))
        return new Uint8Array(Buffer.concat([c.update(b.subarray(12, b.length - 16)), c.final()]))
      },
    },
    randomHex: (n) => randomBytes(n).toString('hex'),
    sha256: async (t) => createHash('sha256').update(t).digest('hex'),
    sha256Bytes: async (b) => createHash('sha256').update(b).digest('hex'),
    now: () => clock.t,
  }
  return { vault: createVault(deps), secrets, files, clock }
}
const note = { when: '2026-12-05 10:00', where: 'Telegram', who: 'fictional_account', what: 'SYNTHETIC threat text' }
const contains = (data: Uint8Array, text: string) => Buffer.from(data).includes(text)

describe('PIN rules', () => {
  it('needs six digits that are not trivial', () => {
    for (const p of ['12345', '1234567', 'abcdef']) assert.equal(pinProblem(p), 'short')
    for (const p of ['000000', '123456', '654321']) assert.equal(pinProblem(p), 'weak')
    assert.equal(pinProblem('280941'), null)
  })
  it('waits longer after repeated wrong tries, up to an hour', () => {
    assert.deepEqual([1, 4, 5, 6, 7, 30].map(waitFor), [0, 0, 60, 120, 240, 3600])
  })
})

describe('locked record', () => {
  it('opens only with the right PIN and never stores the PIN', async () => {
    const p = phone()
    await p.vault.setup('280941')
    assert.equal((await p.vault.unlock('280942')).ok, false)
    assert.equal((await p.vault.unlock('280941')).ok, true)
    assert.ok(![...p.secrets.values()].includes('280941'))
    await assert.rejects(p.vault.setup('775533'), /already/)
  })
  it('refuses even the right PIN while waiting, and counts survive until a success', async () => {
    const p = phone()
    await p.vault.setup('280941')
    for (let i = 0; i < 5; i++) await p.vault.unlock('111222')
    assert.deepEqual(await p.vault.unlock('280941'), { ok: false, waitSeconds: 60 })
    p.clock.t += 61_000
    assert.equal((await p.vault.unlock('280941')).ok, true)
    assert.equal(p.secrets.has('v.fails'), false)
  })
  it('keeps notes and pictures encrypted on disk, and reads them back', async () => {
    const p = phone()
    const key = await p.vault.setup('280941')
    const data = new TextEncoder().encode('SYNTHETIC PICTURE BYTES')
    const entry = await p.vault.add(key, note, { mime: 'image/png', data })
    for (const file of p.files.values()) {
      assert.equal(contains(file, 'SYNTHETIC'), false)
      assert.equal(contains(file, 'fictional_account'), false)
    }
    assert.equal((await p.vault.list(key))[0].what, note.what)
    assert.deepEqual(await p.vault.picture(key, entry.id), data)
  })
  it('does not lose entries saved at the same moment, and deletes the picture with its entry', async () => {
    const p = phone()
    const key = await p.vault.setup('280941')
    const [a] = await Promise.all([p.vault.add(key, note, { mime: 'image/png', data: new Uint8Array([1]) }), p.vault.add(key, note)])
    assert.equal((await p.vault.list(key)).length, 2)
    await p.vault.remove(key, a.id)
    assert.equal((await p.vault.list(key)).length, 1)
    assert.equal(p.files.has(`${a.id}.bin`), false)
  })
  it('fingerprints each picture and notices a changed or damaged copy', async () => {
    const p = phone()
    const key = await p.vault.setup('280941')
    const data = new TextEncoder().encode('SYNTHETIC PICTURE BYTES')
    const entry = await p.vault.add(key, note, { mime: 'image/png', data })
    assert.equal(entry.picture?.sha256, createHash('sha256').update(data).digest('hex'))
    assert.equal(await p.vault.verify(key, entry.id), 'same')
    assert.equal(await p.vault.verify(key, (await p.vault.add(key, note)).id), 'none')
    const file = `${entry.id}.bin`
    // Another file, properly encrypted with the same key, put in its place.
    const other = await p.vault.add(key, note, { mime: 'image/png', data: new TextEncoder().encode('OTHER') })
    const original = p.files.get(file)!
    p.files.set(file, p.files.get(`${other.id}.bin`)!)
    assert.equal(await p.vault.verify(key, entry.id), 'changed')
    const damaged = new Uint8Array(original)
    damaged[20] ^= 1
    p.files.set(file, damaged)
    assert.equal(await p.vault.verify(key, entry.id), 'unreadable')
  })
  it('changes written details without touching the file, its fingerprint or when it was added', async () => {
    const p = phone()
    const key = await p.vault.setup('280941')
    const entry = await p.vault.add(key, note, { mime: 'image/png', data: new Uint8Array([7]) })
    p.clock.t += 60_000
    await p.vault.update(key, entry.id, { ...note, what: 'corrected', incident: 'Calls' })
    const [now] = await p.vault.list(key)
    assert.equal(now.what, 'corrected')
    assert.equal(now.incident, 'Calls')
    assert.equal(now.addedAt, entry.addedAt)
    assert.deepEqual(now.picture, entry.picture)
    assert.ok(now.editedAt && now.editedAt > now.addedAt)
    assert.equal(await p.vault.verify(key, entry.id), 'same')
    await assert.rejects(p.vault.update(key, 'nothing', note), /missing/)
  })
  it('never replaces a list it cannot read', async () => {
    const p = phone()
    const key = await p.vault.setup('280941')
    await p.vault.add(key, note)
    const damaged = new Uint8Array(p.files.get('index.bin')!)
    damaged[20] ^= 1
    p.files.set('index.bin', damaged)
    await assert.rejects(p.vault.add(key, note))
    assert.deepEqual(p.files.get('index.bin'), damaged)
  })
  it('refuses an oversized picture and erases everything on request', async () => {
    const p = phone()
    const key = await p.vault.setup('280941')
    await assert.rejects(p.vault.add(key, note, { mime: 'image/png', data: new Uint8Array(MAX_PICTURE_BYTES + 1) }), /too big/)
    await p.vault.add(key, note)
    await p.vault.eraseAll()
    assert.equal(p.files.size, 0)
    assert.equal(p.secrets.size, 0)
    assert.equal(await p.vault.hasPin(), false)
  })
})

describe('picture display', () => {
  it('encodes bytes the same way as Node for every length remainder', () => {
    for (const n of [0, 1, 2, 3, 4, 1000]) {
      const b = new Uint8Array(randomBytes(n))
      assert.equal(toBase64(b), Buffer.from(b).toString('base64'))
    }
  })
})
