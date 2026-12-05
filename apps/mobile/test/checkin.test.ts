import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compose, left, minutesProblem, phoneProblem, emailProblem, readPlan, reminders, SOON_MS, smsUrl, stage, type Plan } from '../src/checkin/core.ts'

const plan: Plan = { until: 10_000_000, name: 'Test', phone: '0000 000000', message: 'SYNTHETIC message', location: true, reminder: 'SYNTHETIC' }

describe('safety check-in', () => {
  it('accepts sensible durations and numbers only', () => {
    for (const m of [0, 1.5, 24 * 60 + 1, NaN]) assert.equal(minutesProblem(m), true, String(m))
    assert.equal(minutesProblem(15), false)
    for (const p of ['', '12', 'abc123', '09;11', '+']) assert.equal(phoneProblem(p), true, p)
    assert.equal(phoneProblem('+251 000 000000'), false)
  })
  it('accepts one email address only', () => {
    for (const e of ['', 'a', 'a@b', 'a@b.c', 'a@b.co,c@d.co', 'a b@c.co']) assert.equal(emailProblem(e), true, e)
    assert.equal(emailProblem(' friend@example.com '), false)
  })
  it('goes from running to soon to due', () => {
    assert.equal(stage(plan, plan.until - SOON_MS - 1), 'running')
    assert.equal(stage(plan, plan.until - 1000), 'soon')
    assert.equal(stage(plan, plan.until), 'due')
    assert.equal(left(61_000), '1:01')
    assert.equal(left(3_600_000), '1:00:00')
    assert.equal(left(-5), '0:00')
  })
  it('reminds before and at the end, never in the past', () => {
    assert.deepEqual(reminders(plan, 0), [plan.until - SOON_MS, plan.until])
    assert.deepEqual(reminders(plan, plan.until - 1000), [plan.until])
  })
  it('adds a place only when there is one, and encodes the message safely', () => {
    assert.equal(compose(' hi ', 'Where I am'), 'hi')
    assert.equal(compose('hi', 'Where I am', { latitude: 9.0123456, longitude: 38.7 }), 'hi\nWhere I am: https://maps.google.com/?q=9.01235,38.70000')
    assert.equal(smsUrl('0000 000000', 'a&b ?c'), 'sms:0000000000?body=a%26b%20%3Fc')
  })
  it('ignores anything saved that is not a plan', () => {
    for (const raw of [null, '', 'x', '{}', '{"until":"1"}']) assert.equal(readPlan(raw), null)
    assert.deepEqual(readPlan(JSON.stringify(plan)), plan)
  })
})
