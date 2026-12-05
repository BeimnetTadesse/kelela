import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LanguageProvider } from '../i18n/LanguageContext'
import Ussd from '../pages/Ussd'

const number = (group: string, label: string, value: string) => ({ id: label, group, label, number: value, synthetic: false, verified_at: '2026-01-01', expires_at: '2099-01-01' })
const data = { numbers: [number('danger_now', 'Police', '991'), number('talk_to_person', 'Helpline', '7711')] }
const calls: string[] = []

beforeEach(() => {
  calls.length = 0
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    calls.push(url)
    const detail = { name: 'FICTIONAL Law Centre', synthetic: true, offers: 'Legal advice', hours: null, cost: 'Free', how_to_reach: 'Walk in' }
    const body = url === '/emergency-data.json' ? data : url.endsWith('/services/abc') ? detail : { count: 1, items: [{ id: 'abc', name: 'FICTIONAL Law Centre' }] }
    return new Response(JSON.stringify(body))
  }))
})
afterEach(() => vi.unstubAllGlobals())

const show = () => render(<LanguageProvider><Ussd /></LanguageProvider>)
const press = (key: string) => userEvent.click(screen.getByRole('button', { name: key }))
const phone = () => screen.getByTestId('ussd-screen')
const english = async () => { show(); await press('1') }

describe('USSD simulator', () => {
  it('says it is a simulation and that operators log real use', async () => {
    show()
    expect(phone()).toHaveTextContent('1 English')
    expect(phone()).toHaveTextContent('2 አማርኛ')
    expect(screen.getByRole('note')).toHaveTextContent(/This is a simulation.*No message or call is made.*logs/)
    await press('1')
    for (const item of ['1 Urgent help', '2 Services', '3 Your rights', '4 Safety plan', '5 Talk to a person']) expect(phone()).toHaveTextContent(item)
  })

  it('walks the menus and comes back with 0', async () => {
    await english()
    await press('1')
    expect(phone()).toHaveTextContent('Police: 991')
    await press('0')
    await press('2')
    await press('2')
    expect(await screen.findByText('1 FICTIONAL Law Centre')).toBeInTheDocument()
    await press('1')
    expect(await screen.findByText('How to reach: Walk in')).toBeInTheDocument()
    expect(phone()).toHaveTextContent('Hours: Not listed')
    expect(phone()).toHaveTextContent('Sample entry, not a real service.')
    expect(phone()).toHaveTextContent('Nothing is sent to this service.')
    await press('0')
    expect(phone()).toHaveTextContent('1 FICTIONAL Law Centre')
    await press('0')
    await press('0')
    await press('3')
    await press('1')
    expect(phone()).toHaveTextContent('Constitution, Articles 16 and 24')
    expect(phone()).toHaveTextContent('not legal advice')
    await press('0')
    await press('0')
    await press('5')
    expect(phone()).toHaveTextContent('Helpline: 7711')
  })

  it('runs the whole menu in Amharic and goes back to the language choice', async () => {
    show()
    await press('2')
    expect(phone()).toHaveAttribute('lang', 'am')
    expect(phone()).toHaveTextContent('1 አስቸኳይ እርዳታ')
    await press('3')
    await press('1')
    expect(phone()).toHaveTextContent('አንቀጽ 16 እና 24')
    expect(phone()).toHaveTextContent('የሕግ ምክር አይደለም')
    await press('0')
    await press('0')
    await press('0')
    expect(phone()).toHaveTextContent('Choose language')
  })

  it('refuses a wrong choice, ends with 0, and sends nothing about her choices', async () => {
    await english()
    await press('9')
    expect(phone()).toHaveTextContent('Not an option')
    await userEvent.type(screen.getByLabelText('Your choice'), '4{Enter}')
    expect(phone()).toHaveTextContent('SAFETY PLAN')
    await press('0')
    await press('0')
    await press('0')
    expect(phone()).toHaveTextContent('Session ended.')
    expect(calls).toEqual(['/emergency-data.json'])
  })
})
