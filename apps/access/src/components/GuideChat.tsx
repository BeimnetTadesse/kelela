import { A11Y } from '../content/a11y'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ask, sendFeedback, type AskResponse, type ChatLanguage } from '../api/guide'
import { ApiError } from '../api/services'
import { ABOUT } from '../content/about'
import { chatAm, chatEn, type ChatText } from '../content/chat'
import { CHAT_WIDGET } from '../content/chatWidget'
import { isEmergencyText } from '../guide/emergency'
import { useGuideText, useT } from '../i18n/LanguageContext'
import CardView from './CardView'
import RichText from './RichText'
import { ListenButton, MicButton } from './VoiceControls'

// The conversation lives in component state only: nothing is written to storage or the address bar.
type Turn = { id: number; q: string; r?: AskResponse; error?: number; rated?: boolean }

function HumanOptions({ onLeave }: { onLeave?: () => void }) {
  const g = useGuideText()
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <h3 className="font-semibold">{g.humanHeading}</h3>
      <p className="text-sm">{g.humanBody}</p>
      <Link to="/services" onClick={onLeave} className="mt-2 inline-flex min-h-11 items-center rounded-full bg-teal-800 px-4 text-sm font-medium text-white hover:bg-teal-900">
        {g.humanButton}
      </Link>
    </div>
  )
}

function EmergencyPanel() {
  const g = useGuideText()
  return (
    <div role="alert" className="space-y-2 rounded-2xl border-2 border-red-700 bg-red-50 p-3">
      <h3 className="font-semibold text-red-900">{g.emergencyHeading}</h3>
      <p className="text-sm">{g.emergencyBody}</p>
      <a href="/emergency.html" className="inline-flex min-h-11 items-center rounded-full bg-red-800 px-4 font-medium text-white">{g.emergencyButton}</a>
    </div>
  )
}

function Reply({ turn, ct, onRate, onLeave }: { turn: Turn; ct: ChatText; onRate: (kind: 'helpful' | 'not_helpful' | 'wrong_language' | 'wrong_answer') => void; onLeave?: () => void }) {
  const g = useGuideText()
  const r = turn.r
  if (turn.error !== undefined) {
    return <p role="alert" className="rounded-2xl border border-slate-300 bg-white p-3">{turn.error === 429 ? g.rateLimited : g.askError}</p>
  }
  if (!r) return <p className="w-fit rounded-2xl bg-white px-4 py-2 text-slate-600 shadow-sm">{g.asking}</p>
  return (
    <section className="space-y-2" aria-label="Answer">
      {r.outcome === 'emergency' && <EmergencyPanel />}
      {r.outcome !== 'emergency' && (
        <div className="space-y-2 rounded-2xl rounded-ss-sm bg-white p-3 shadow-sm">
          <RichText text={r.message} lang={r.language} />
          {(r.outcome === 'answered' || r.language === 'am') && <ListenButton t={ct} text={r.message} lang={r.language === 'am' ? 'am' : 'en'} />}
        </div>
      )}
      {(r.notices ?? []).map((n) => <p key={n} className="rounded-xl border border-amber-200 bg-amber-50 p-2 text-xs text-amber-950" role="note">{n}</p>)}
      {r.outcome === 'cards' && r.cards.map((c) => <CardView key={c.slug} card={c} />)}
      {(r.outcome === 'fallback' || r.outcome === 'refused' || r.outcome === 'off_topic' || r.outcome === 'unavailable') && <HumanOptions onLeave={onLeave} />}
      {(r.outcome === 'answered' || r.outcome === 'cards') && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {turn.rated ? <span>{ct.thanks}</span> : (['helpful', 'not_helpful', 'wrong_language', 'wrong_answer'] as const).map((k) => (
            <button key={k} type="button" onClick={() => onRate(k)} className="min-h-9 rounded-full border border-slate-300 bg-white px-3 hover:border-slate-500">
              {{ helpful: ct.helpful, not_helpful: ct.notHelpful, wrong_language: ct.wrongLanguage, wrong_answer: ct.wrongAnswer }[k]}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

/** Ask by typing or speaking. `active` is false while the panel is closed, so the microphone stops. */
export default function GuideChat({ active = true, onLeave }: { active?: boolean; onLeave?: () => void }) {
  const g = useGuideText()
  const { lang: siteLang } = useT()
  const ct = siteLang === 'am' ? chatAm : chatEn
  const w = CHAT_WIDGET[siteLang]
  const [chosenLang, setChosenLang] = useState<ChatLanguage | null>(null)
  // Changing the page language moves the answer language with it.
  const [seenLang, setSeenLang] = useState(siteLang)
  if (seenLang !== siteLang) { setSeenLang(siteLang); setChosenLang(null) }
  const answerLang: ChatLanguage = chosenLang ?? (siteLang === 'am' ? 'am' : 'auto')
  const [question, setQuestion] = useState('')
  const [turns, setTurns] = useState<Turn[]>([])
  const nextId = useRef(0)
  const log = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  // Recognised on this device while typing, before anything is sent.
  const localEmergency = isEmergencyText(question)

  const m = useMutation<AskResponse, ApiError, { id: number; q: string }>({
    mutationFn: ({ q }) => ask(q, answerLang),
    onSuccess: (r, v) => setTurns((all) => all.map((t) => (t.id === v.id ? { ...t, r } : t))),
    onError: (e, v) => setTurns((all) => all.map((t) => (t.id === v.id ? { ...t, error: e.status ?? 0 } : t))),
  })
  const waiting = turns.some((t) => !t.r && t.error === undefined)

  useEffect(() => { if (active) input.current?.focus({ preventScroll: true }) }, [active])
  // Show the start of the newest exchange, so a long answer is read from the top.
  useEffect(() => {
    const el = log.current
    const last = el?.querySelector<HTMLElement>('[data-turn]:last-of-type')
    if (el && last) el.scrollTop = last.offsetTop - 8
  }, [turns])

  const send = () => {
    const q = question.trim()
    if (!q || localEmergency || waiting) return // an emergency message is never sent
    const id = ++nextId.current
    setTurns((all) => [...all, { id, q }])
    setQuestion('')
    m.mutate({ id, q })
  }
  const clear = () => { setQuestion(''); setTurns([]); m.reset() }
  const rate = (turn: Turn) => (kind: 'helpful' | 'not_helpful' | 'wrong_language' | 'wrong_answer') => {
    const l = turn.r?.language === 'am' ? 'am' : 'en'
    sendFeedback(kind, l, (turn.r?.sources ?? []).map((x) => x.chunk_id)).catch(() => undefined)
    setTurns((all) => all.map((t) => (t.id === turn.id ? { ...t, rated: true } : t)))
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={log} role="log" aria-label={A11Y[siteLang].chatLog} tabIndex={0} className="relative min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-100 p-3 text-[0.95rem]">
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-2 text-xs text-amber-950" role="note">{g.notice}</p>
        <p className="w-fit max-w-[90%] rounded-2xl rounded-ss-sm bg-white p-3 shadow-sm">{w.greeting}</p>
        <details className="rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-700">
          <summary className="min-h-11 cursor-pointer content-center font-medium text-teal-900">{ABOUT[siteLang].howItWorks}</summary>
          <div className="space-y-2 pb-3">
            <p><span className="font-medium">{ct.scopeHeading}: </span>{ct.scopeBody}</p>
            <p>{w.privacy}</p>
          </div>
        </details>
        {turns.length === 0 && (
          <div className="flex flex-col items-start gap-2" aria-label={ct.suggestedHeading}>
            {ct.suggested.map((q) => (
              <button key={q} dir="auto" lang={siteLang === 'am' ? 'am' : 'en'} type="button" onClick={() => { setQuestion(q); input.current?.focus() }} className="min-h-11 rounded-2xl border border-teal-200 bg-white px-3 py-2 text-start text-sm text-teal-900 hover:border-teal-800">{q}</button>
            ))}
          </div>
        )}
        {turns.map((t) => (
          <div key={t.id} data-turn className="space-y-2">
            <p dir="auto" data-from="user" className="ms-auto w-fit max-w-[85%] whitespace-pre-line break-words rounded-2xl rounded-ee-sm bg-teal-800 px-4 py-2 text-white">{t.q}</p>
            <Reply turn={t} ct={ct} onRate={rate(t)} onLeave={onLeave} />
          </div>
        ))}
        {localEmergency && <EmergencyPanel />}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send() }} className="space-y-2 border-t border-slate-200 bg-white p-3">
        <label htmlFor="q" className="sr-only">{g.askLabel}</label>
        <p id="q-help" className="text-xs text-slate-600">{g.askHelp}<span className="sr-only"> {A11Y[siteLang].chatKeys}</span></p>
        <div className="flex flex-wrap items-end gap-2">
          <textarea
            ref={input} id="q" aria-describedby="q-help" rows={2} maxLength={500} value={question} autoComplete="off"
            placeholder={g.askLabel}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send() }
            }}
            className="min-w-0 flex-1 resize-none rounded-2xl border border-slate-300 bg-slate-50 px-3 py-2 text-base focus:bg-white"
          />
          <MicButton t={ct} language={answerLang} onText={setQuestion} active={active} />
          <button
            type="submit" disabled={waiting || !question.trim() || localEmergency}
            className="min-h-12 rounded-2xl bg-teal-800 px-4 font-semibold text-white hover:bg-teal-900 disabled:opacity-50"
          >
            {g.askButton}
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-1 text-xs">
            <span className="sr-only">{ct.langLabel}</span>
            <select value={answerLang} onChange={(e) => setChosenLang(e.target.value as ChatLanguage)} className="min-h-11 rounded-lg border border-slate-300 bg-white px-2">
              <option value="auto">{ct.auto}</option><option value="en">{ct.english}</option><option value="am">{ct.amharic}</option>
            </select>
          </label>
          <button type="button" onClick={clear} className="min-h-11 text-xs text-teal-800 underline">{g.clear}</button>
        </div>
      </form>
    </div>
  )
}
