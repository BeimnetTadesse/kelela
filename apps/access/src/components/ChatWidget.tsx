import { useCompact } from '../hooks/useCompact'
import { useEffect, useRef, useState } from 'react'
import { CHAT_WIDGET } from '../content/chatWidget'
import { useChat } from '../context/Chat'
import { useGuideText, useT } from '../i18n/LanguageContext'
import { quickExit } from '../lib/quickExit'
import GuideChat from './GuideChat'
import { stopReading } from '../lib/voice'

const BUBBLE = 'M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5'
function Icon({ path }: { path: string }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={path} /></svg>
}

/** Floating guide chat on every survivor page. It stays below the header, so "Get help now" and quick exit stay reachable. */
export default function ChatWidget() {
  const { lang, t } = useT()
  const g = useGuideText()
  const w = CHAT_WIDGET[lang]
  const { open, setOpen, opener } = useChat()
  const [started, setStarted] = useState(open) // the chat is only built once it has been opened
  const launcher = useRef<HTMLButtonElement>(null)
  if (open && !started) setStarted(true)
  const compact = useCompact() // the chat covers the whole screen
  // A full-screen chat must not let the keyboard or a screen reader wander into the hidden page behind it.
  useEffect(() => {
    if (!open || !compact) return
    const behind = document.querySelectorAll<HTMLElement>('header.sticky, #main, footer.k-footer')
    behind.forEach((el) => el.setAttribute('inert', ''))
    return () => behind.forEach((el) => el.removeAttribute('inert'))
  }, [open, compact])

  useEffect(() => {
    if (!open) stopReading() // nothing keeps reading aloud after closing
  }, [open])

  const close = () => {
    setOpen(false)
    // After the screen has updated: the page is no longer inert and the launcher is visible again.
    setTimeout(() => {
      const back = opener.current
      ;(back?.isConnected && back !== document.body ? back : launcher.current)?.focus()
    })
  }

  return (
    <>
      {started && (
        <div
          id="guide-chat" role="dialog" aria-modal={compact || undefined} aria-labelledby="guide-chat-h" hidden={!open}
          onKeyDown={(e) => { if (e.key === 'Escape') close() }} // a second Escape still leaves the page
          className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-white lg:inset-auto lg:bottom-20 lg:end-4 lg:z-30 lg:h-[min(38rem,calc(100dvh-14rem))] lg:min-h-80 lg:w-[26rem] lg:rounded-3xl lg:border lg:border-slate-200 lg:shadow-2xl"
        >
          <header className="k-navy flex items-center gap-3 px-4 py-2">
            <Icon path={BUBBLE} />
            <h2 id="guide-chat-h" className="min-w-0 flex-1 font-semibold">{g.heading}</h2>
            <button type="button" onClick={close} aria-label={w.close} className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15"><Icon path="M6 6l12 12M18 6L6 18" /></button>
          </header>
          {/* Small screens: the chat covers the page, so it carries the two safety controls itself. */}
          <div className="flex flex-wrap gap-2 border-b border-slate-200 px-3 py-2 lg:hidden">
            <a href="/emergency.html" className="inline-flex min-h-11 items-center rounded-lg bg-red-700 px-4 text-sm font-semibold text-white">{t.getHelp}</a>
            <button type="button" onClick={quickExit} className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800">{t.quickExit}</button>
          </div>
          <GuideChat active={open} onLeave={() => setOpen(false)} />
        </div>
      )}
      <button
        ref={launcher} type="button" aria-expanded={open} aria-controls={started ? 'guide-chat' : undefined}
        onClick={() => setOpen(!open)}
        className={`fixed bottom-4 end-4 z-30 ${open ? 'hidden lg:inline-flex' : 'inline-flex'} min-h-14 items-center gap-2 rounded-full bg-teal-800 px-5 font-semibold text-white shadow-xl ring-2 ring-white hover:bg-teal-900`}
      >
        <Icon path={open ? 'M6 9l6 6 6-6' : BUBBLE} />
        <span>{open ? w.close : w.open}</span>
      </button>
    </>
  )
}
