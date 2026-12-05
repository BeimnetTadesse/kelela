import { existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { SHOTS } from '../components/Screenshots'
import { LanguageProvider } from '../i18n/LanguageContext'
import GetApp from '../pages/GetApp'

const show = (apk?: { bytes: number; version: string } | null) =>
  render(<LanguageProvider><MemoryRouter><GetApp apk={apk} /></MemoryRouter></LanguageProvider>)
const file = (p: string) => resolve(__dirname, '../../public', p)
beforeEach(() => sessionStorage.clear())

describe('Get the app', () => {
  it('links straight to the APK and shows its version and size', () => {
    show({ bytes: 50 * 1048576, version: '9.9.9' })
    const link = screen.getByRole('link', { name: /download app/i })
    expect(link).toHaveAttribute('href', '/downloads/lumi.apk')
    expect(link).toHaveAttribute('download')
    expect(screen.getByText(/Version 9\.9\.9 · 50\.0 MB/)).toBeInTheDocument()
  })

  it('shows no download button when there is no file', () => {
    show(null)
    expect(screen.queryByRole('link', { name: /download/i })).toBeNull()
    expect(screen.getByText(/not available yet/i)).toBeInTheDocument()
  })

  it('the size the site announces is the size of the real file', () => {
    const apk = file('downloads/lumi.apk')
    expect(__APK__?.bytes ?? null).toBe(existsSync(apk) ? statSync(apk).size : null)
  })

  it('steps through the screenshots with arrows, dots and keys, and every picture exists', async () => {
    show(null)
    for (const s of SHOTS) expect(existsSync(file(`screens/${s}.png`)), s).toBe(true)
    const img = () => screen.getByRole('img').getAttribute('src')
    expect(img()).toBe('/screens/home.png')
    await userEvent.click(screen.getByRole('button', { name: 'Next screen' }))
    expect(img()).toBe(`/screens/${SHOTS[1]}.png`)
    await userEvent.click(screen.getByRole('button', { name: 'Previous screen' }))
    await userEvent.click(screen.getByRole('button', { name: 'Previous screen' }))
    expect(img()).toBe(`/screens/${SHOTS[SHOTS.length - 1]}.png`)
    await userEvent.click(screen.getByRole('button', { name: 'Screen 3 of 5' }))
    expect(img()).toBe(`/screens/${SHOTS[2]}.png`)
    await userEvent.keyboard('{ArrowRight}')
    expect(img()).toBe(`/screens/${SHOTS[3]}.png`)
  })

  it('describes the encrypted record and says what the download cannot do, with no list of planned features', () => {
    show(null)
    expect(screen.getByRole('heading', { name: 'Encrypted evidence record' })).toBeInTheDocument()
    expect(screen.getByText(/what you send is no longer encrypted/i)).toBeInTheDocument()
    expect(screen.queryByText(/planned/i)).toBeNull()
    expect(screen.getByText(/finding services, the guide chat and contact requests do not work/i)).toBeInTheDocument()
  })
})
