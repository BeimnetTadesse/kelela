import { useEffect, useState, type FormEvent } from 'react'
import { getService, searchServices, type Category, type ServiceCard, type ServiceDetail } from '../api/services'
import PageHeader from '../components/PageHeader'
import { RIGHTS_TEXT } from '../content/rights'
import { numbersFor, todayISO, type EmergencyData, type EmergencyNumber } from '../emergency/logic'

// USSD/SMS SIMULATOR (SRS FR-16): a text-only menu showing how a basic phone could reach KELELA. It is a simulation:
// no message or call is made and there is no short code. Numbers, services and rights come from the same data as the
// rest of the site. The choice she makes stays in memory: not in the URL or storage. The first screen asks for the
// language, English or Amharic. The Amharic is a DRAFT, not yet checked by a native speaker.

type Screen = 'language' | 'main' | 'urgent' | 'services' | 'list' | 'detail' | 'rights' | 'right' | 'plan' | 'person' | 'end'

const SERVICES: Category[] = ['health_facility', 'legal_aid', 'counselling', 'shelter']
const RIGHTS = ['core-rights', 'domestic-violence', 'digital-abuse'] as const

const en = {
  main: ['1 Urgent help', '2 Services', '3 Your rights', '4 Safety plan', '5 Talk to a person'],
  urgent: 'URGENT HELP', services: 'SERVICES', rights: 'YOUR RIGHTS', plan: 'SAFETY PLAN', person: 'TALK TO A PERSON',
  kinds: ['Medical care', 'Legal help', 'Counselling', 'Safe shelter'],
  // Draft wording, not yet reviewed by a GBV practitioner.
  steps: [
    'Choose someone you trust and agree a code word.',
    'Think of a safe place you could go, and how to get there.',
    'If it is safe, keep ID, some money and medicine where you can reach them.',
    'Someone may check your phone. Delete or keep messages only when it is safe.',
  ],
  notAdvice: 'Draft information, not legal advice.', wait: 'Please wait...', none: 'No listed service yet.',
  failed: 'Services cannot be loaded now.', noNumber: 'No checked number to show. Go to the nearest hospital or police.',
  back: '0 Back', ended: 'Session ended.', again: '1 Start again', wrong: 'Not an option. Try again.',
  number: {} as Record<string, string>, // number labels are already in English
  pickOne: 'Press a number for details.', offers: 'Offers', hours: 'Hours', cost: 'Cost', reach: 'How to reach',
  sample: 'Sample entry, not a real service.', notSent: 'Nothing is sent to this service.', notListed: 'Not listed',
}
const am: typeof en = {
  main: ['1 አስቸኳይ እርዳታ', '2 አገልግሎቶች', '3 መብቶችዎ', '4 የደህንነት ዕቅድ', '5 ከሰው ጋር ይነጋገሩ'],
  urgent: 'አስቸኳይ እርዳታ', services: 'አገልግሎቶች', rights: 'መብቶችዎ', plan: 'የደህንነት ዕቅድ', person: 'ከሰው ጋር ይነጋገሩ',
  kinds: ['ሕክምና', 'የሕግ እርዳታ', 'የምክር አገልግሎት', 'መጠለያ'],
  steps: [
    'የሚያምኑትን ሰው ይምረጡ፤ ሚስጥራዊ ቃልም ይስማሙ።',
    'ሊሄዱበት የሚችሉበትን ደህንነቱ የተጠበቀ ቦታና እንዴት እንደሚደርሱ ያስቡ።',
    'ደህና ከሆነ መታወቂያ፣ ጥቂት ገንዘብና መድኃኒት በቀላሉ በሚያገኙበት ቦታ ያስቀምጡ።',
    'ስልክዎን ሰው ሊመለከት ይችላል። መልእክቶችን የሚያጠፉት ወይም የሚያስቀምጡት ደህና ሲሆን ብቻ ነው።',
  ],
  notAdvice: 'ረቂቅ መረጃ፤ የሕግ ምክር አይደለም።', wait: 'እባክዎ ይጠብቁ...', none: 'እስካሁን የተዘረዘረ አገልግሎት የለም።',
  failed: 'አገልግሎቶችን አሁን ማምጣት አልተቻለም።', noNumber: 'የሚታይ የተረጋገጠ ቁጥር የለም። ወደ ቅርብ ሆስፒታል ወይም ፖሊስ ይሂዱ።',
  back: '0 ተመለስ', ended: 'ክፍለ ጊዜው አብቅቷል።', again: '1 እንደገና ጀምር', wrong: 'ይህ ምርጫ የለም። እንደገና ይሞክሩ።',
  number: { ambulance: 'አምቡላንስ', police: 'ፖሊስ' },
  pickOne: 'ዝርዝር ለማየት ቁጥር ይጫኑ።', offers: 'የሚሰጠው', hours: 'ሰዓት', cost: 'ክፍያ', reach: 'እንዴት እንደሚደርሱ',
  sample: 'ናሙና ብቻ፤ እውነተኛ አገልግሎት አይደለም።', notSent: 'ወደዚህ አገልግሎት ምንም አይላክም።', notListed: 'አልተዘረዘረም',
}
const WORDS = { en, am }

export default function Ussd() {
  const [screen, setScreen] = useState<Screen>('language')
  const [lang, setLang] = useState<keyof typeof WORDS>('en')
  const [pick, setPick] = useState(0)
  const [typed, setTyped] = useState('')
  const [wrong, setWrong] = useState(false)
  const [data, setData] = useState<EmergencyData | null>(null)
  const [found, setFound] = useState<ServiceCard[] | 'failed' | null>(null)
  const [detail, setDetail] = useState<ServiceDetail | 'failed' | null>(null)

  useEffect(() => {
    fetch('/emergency-data.json').then((r) => r.json()).then(setData).catch(() => setData(null))
  }, [])

  const w = WORDS[lang]
  const rights = RIGHTS_TEXT[lang].topics
  const numbers = (group: EmergencyNumber['group']) => {
    const list = data ? numbersFor(data, group, todayISO()) : []
    return list.length ? list.map((n) => `${w.number[n.kind ?? ''] ?? n.label}: ${n.number}`) : [w.noNumber]
  }

  function text(): string[] {
    switch (screen) {
      case 'language': return ['KELELA', 'Choose language / ቋንቋ ይምረጡ', '1 English', '2 አማርኛ', '0 Exit / ውጣ']
      case 'main': return ['KELELA', ...w.main, w.back]
      case 'urgent': return [w.urgent, ...numbers('danger_now'), w.back]
      case 'services': return [w.services, ...w.kinds.map((kind, i) => `${i + 1} ${kind}`), w.back]
      // Service names and details are shown as listed.
      case 'list': return [w.kinds[pick], ...(found === null ? [w.wait] : found === 'failed' ? [w.failed] : found.length ? [...found.map((s, i) => `${i + 1} ${s.name}`), w.pickOne] : [w.none]), w.back]
      case 'detail': {
        if (detail === null) return [w.wait, w.back]
        if (detail === 'failed') return [w.failed, w.back]
        return [detail.name, ...(detail.synthetic ? [w.sample] : []), `${w.offers}: ${detail.offers}`, `${w.hours}: ${detail.hours ?? w.notListed}`,
          `${w.cost}: ${detail.cost}`, `${w.reach}: ${detail.how_to_reach}`, w.notSent, w.back]
      }
      case 'rights': return [w.rights, ...RIGHTS.map((id, i) => `${i + 1} ${rights[id].title}`), w.back]
      case 'right': return [rights[RIGHTS[pick]].title, ...rights[RIGHTS[pick]].law.slice(0, 4), w.notAdvice, w.back]
      case 'plan': return [w.plan, ...w.steps, w.back]
      case 'person': return [w.person, ...numbers('talk_to_person'), w.back]
      case 'end': return [w.ended, w.again]
    }
  }

  function loadServices(index: number) {
    setFound(null)
    searchServices({ category: SERVICES[index], region: '', language: '', q: '' })
      .then((r) => setFound(r.items.slice(0, 3)))
      .catch(() => setFound('failed'))
  }

  function loadDetail(id: string) {
    setDetail(null)
    getService(id).then(setDetail).catch(() => setDetail('failed'))
  }

  function choose(key: string): boolean {
    const n = Number(key)
    const go = (next: Screen) => { setScreen(next); return true }
    if (screen === 'end') return n === 1 && go('language')
    if (screen === 'language') {
      if (key === '0') return go('end')
      if (n !== 1 && n !== 2) return false
      setLang(n === 1 ? 'en' : 'am')
      return go('main')
    }
    if (key === '0') return go(screen === 'main' ? 'language' : screen === 'detail' ? 'list' : screen === 'list' ? 'services' : screen === 'right' ? 'rights' : 'main')
    if (screen === 'main') {
      const next = ([undefined, 'urgent', 'services', 'rights', 'plan', 'person'] as const)[n]
      return !!next && go(next)
    }
    if (screen === 'services' && SERVICES[n - 1]) { setPick(n - 1); loadServices(n - 1); return go('list') }
    if (screen === 'list' && Array.isArray(found) && found[n - 1]) { loadDetail(found[n - 1].id); return go('detail') }
    if (screen === 'rights' && RIGHTS[n - 1]) { setPick(n - 1); return go('right') }
    return false
  }

  const send = (key: string) => { setWrong(!choose(key.trim())); setTyped('') }
  const submit = (e: FormEvent) => { e.preventDefault(); if (typed.trim()) send(typed) }

  return (
    <div className="space-y-6">
      <PageHeader icon="online" title="USSD simulator" intro="See how a basic phone without internet could use KELELA through a short text menu." />
      <p role="note" className="mx-auto max-w-xl rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        <strong>This is a simulation.</strong> No message or call is made, and there is no short code yet. On a real phone,
        telecom operators keep logs of USSD and SMS use.
      </p>

      <section aria-label="Simulated phone" className="mx-auto max-w-xs rounded-[2rem] bg-slate-800 p-4 shadow-xl">
        <div aria-live="polite" data-testid="ussd-screen" lang={screen === 'language' ? undefined : lang} className="min-h-72 space-y-1 rounded-lg bg-teal-50 p-3 font-mono text-sm text-slate-900">
          {text().map((line, i) => <p key={i}>{line}</p>)}
          {wrong && <p className="font-bold">{w.wrong}</p>}
        </div>
        <form onSubmit={submit} className="mt-3 flex gap-2">
          <input aria-label="Your choice" value={typed} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ''))} inputMode="numeric" maxLength={2} autoComplete="off" className="k-input min-h-11 w-full min-w-0 text-center font-mono" />
          <button type="submit" className="min-h-11 rounded-lg bg-teal-700 px-4 font-semibold text-white hover:bg-teal-600">Send</button>
        </form>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0'].map((k) => (k
            ? <button key={k} type="button" onClick={() => send(k)} className="min-h-11 rounded-lg bg-slate-100 text-lg font-semibold text-slate-900 hover:bg-white">{k}</button>
            : <span key="gap" />))}
        </div>
      </section>
    </div>
  )
}
