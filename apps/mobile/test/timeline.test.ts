import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Entry } from '../src/vault/core.ts'
import { dayOf, incidentsOf, timeline } from '../src/vault/timeline.ts'

const entry = (id: string, when: string, incident?: string): Entry => ({ id, when, incident, where: '', who: '', what: id, addedAt: `2026-12-05T00:00:0${id}Z` })

describe('timeline', () => {
  it('reads only real dates', () => {
    assert.equal(dayOf('2026-11-3 14:00'), '2026-11-03')
    for (const text of ['', 'last Easter', '2026-02-30', '2026-13-01', '03/11/2026', '2026-11-031']) assert.equal(dayOf(text), null, text)
  })
  const list = [entry('1', '2026-11-03 18:00', 'Calls'), entry('2', 'some time in autumn'), entry('3', '2026-10-01'), entry('4', '2026-11-03 09:00', 'Calls ')]
  it('groups by day in either order, with undated entries last', () => {
    const shape = (newest: boolean) => timeline(list, newest).map((d) => `${d.day}:${d.entries.map((e) => e.id).join('')}`)
    assert.deepEqual(shape(false), ['2026-10-01:3', '2026-11-03:41', 'null:2'])
    assert.deepEqual(shape(true), ['2026-11-03:14', '2026-10-01:3', 'null:2'])
  })
  it('shows one incident on its own', () => {
    assert.deepEqual(incidentsOf(list), ['Calls'])
    assert.deepEqual(timeline(list, false, 'Calls').flatMap((d) => d.entries.map((e) => e.id)), ['4', '1'])
  })
})
