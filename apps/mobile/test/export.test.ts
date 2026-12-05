import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Entry } from '../src/vault/core.ts'
import { fileNames, folderName, report, type ExportWords } from '../src/vault/export.ts'

const words: ExportWords = {
  title: 'Copies', date: 'Date', where: 'Where', who: 'Who', what: 'What', incident: 'Incident', added: 'Added', edited: 'Changed',
  file: 'File', fingerprint: 'SHA-256', check: { same: 'unchanged', changed: 'CHANGED', unreadable: 'unreadable', none: 'no fingerprint' }, note: 'Not proof.',
}
const base = { where: 'Telegram', who: 'fictional_account', what: 'SYNTHETIC words', incident: 'Calls', addedAt: '2026-12-05T09:00:00Z' }
const entries: Entry[] = [
  { ...base, id: 'a', when: '2026-11-01' },
  { ...base, id: 'b', when: '2026-11-02', picture: { mime: 'audio/mp4', size: 3, sha256: 'abc123' } },
]

describe('export', () => {
  it('uses neutral file and folder names', () => {
    assert.deepEqual([...fileNames(entries)], [['b', 'item-02.m4a']])
    assert.equal(folderName(new Date(2026, 11, 5, 9, 7, 3)), 'files-20261205-090703')
  })
  it('lists dates, files, fingerprints and the check result', () => {
    const text = report(entries, words, true, { b: 'same' }, (x) => x)
    for (const part of ['Date: 2026-11-01', 'What: SYNTHETIC words', 'Who: fictional_account', 'File: item-02.m4a', 'SHA-256: abc123', 'unchanged', 'Not proof.']) assert.ok(text.includes(part), part)
  })
  it('leaves the written details out when not asked for', () => {
    const text = report(entries, words, false, { b: 'same' }, (x) => x)
    for (const part of ['SYNTHETIC', 'fictional_account', 'Telegram', 'Calls']) assert.ok(!text.includes(part), part)
    assert.ok(text.includes('SHA-256: abc123'))
  })
})
