import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useChat } from '../context/Chat'
import PageHeader from '../components/PageHeader'
import FindServicesButton from '../components/FindServicesButton'
import { CITE_NAME, RIGHTS_TEXT, SOURCE_BY_ID, TOPICS, TOPIC_BY_ID, searchTopics } from '../content/rights'
import type { Cite, RightsText, Topic, TopicId } from '../content/rights'
import { useT } from '../i18n/LanguageContext'

// Know your rights: awareness first, detail on demand, in the chosen language.
// State (search, open topic, drop-downs) lives in memory only: nothing goes into the URL, storage or any request, so
// the browser history does not record what she looked up. All text is a draft awaiting review (content/rights.ts).

// Simple line icons, one per topic.
const ICON: Record<string, string> = {
  'core-rights': 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM9 12l2.2 2.2L15.5 10',
  'domestic-violence': 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-5h4v5',
  'rape-sexual-assault': 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v6M12 16.5v.5',
  'sexual-harassment': 'M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5',
  'child-abuse': 'M12 8m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M6 21c0-3.5 2.7-6 6-6s6 2.5 6 6',
  'child-marriage': 'M8 12m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M16 12m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M3 20c.5-3 2.5-4 5-4M21 20c-.5-3-2.5-4-5-4',
  'fgm-harmful-practices': 'M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 11c0 5.5-7 10-7 10z',
  trafficking: 'M4 12h12M12 6l6 6-6 6M20 4v16',
  'digital-abuse': 'M3 5h18v12H3zM8 21h8M12 17v4',
  'economic-abuse': 'M12 3v18M16 7.5c0-1.7-1.8-3-4-3s-4 1.3-4 3 1.8 3 4 3 4 1.3 4 3-1.8 3-4 3-4-1.3-4-3',
}

const ACCENT = ['border-t-teal-800', 'border-t-sky-600', 'border-t-indigo-700', 'border-t-cyan-700']

function Icon({ id, size = 24 }: { id: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={ICON[id] ?? ICON['core-rights']} />
    </svg>
  )
}

type Ui = RightsText['ui']

function useRights() {
  const { lang } = useT()
  return { lang, text: RIGHTS_TEXT[lang] }
}

function Notice({ ui }: { ui: Ui }) {
  return (
    <p role="note" data-testid="rights-disclaimer" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
      <strong>{ui.notAdvice}</strong> <span data-testid="review-status">{ui.reviewStatus}</span>
      {ui.draftTranslation && <span> {ui.draftTranslation}</span>}
    </p>
  )
}

function Drop({ id, title, open, onToggle, children }: { id: string; title: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <section className="k-card overflow-hidden">
      <h2>
        <button
          type="button"
          id={`btn-${id}`}
          aria-expanded={open}
          aria-controls={`panel-${id}`}
          onClick={onToggle}
          className="flex min-h-14 w-full items-center justify-between gap-3 px-6 py-4 text-start text-lg font-semibold text-teal-900 hover:bg-teal-50"
        >
          <span>{title}</span>
          <span aria-hidden="true" className={`text-xl transition-transform ${open ? 'rotate-180' : ''}`}>⌄</span>
        </button>
      </h2>
      {open && (
        <div id={`panel-${id}`} role="region" aria-labelledby={`btn-${id}`} className="border-t border-slate-200 px-6 py-5">
          {children}
        </div>
      )}
    </section>
  )
}

// One point per card line, each with its citation underneath, linked to the source.
function Points({ items, cites, general }: { items: string[]; cites: Cite[]; general: string }) {
  return (
    <ul className="divide-y divide-slate-100">
      {items.map((text, i) => {
        const { src, art } = cites[i]
        return (
          <li key={text} className="flex gap-3 py-4 leading-relaxed first:pt-0 last:pb-0">
            <span aria-hidden="true" className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-teal-700" />
            <span>
              {text}
              <span className="mt-1.5 flex flex-wrap gap-2" data-testid="citation">
                {src.length ? (
                  src.map((id, n) => (
                    <a key={id} dir="ltr" lang="en" href={SOURCE_BY_ID[id].url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-900 underline-offset-2 hover:underline">
                      {CITE_NAME[id]}
                      {/* with two sources, "34; 6" gives one article to each */}
                      {art && `, Art. ${art.split('; ')[n] ?? art}`} ↗
                    </a>
                  ))
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">{general}</span>
                )}
              </span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function NextSteps({ ui, topic, help }: { ui: Ui; topic?: Topic; help?: string }) {
  const cats = topic?.categories ?? ['legal_aid', 'counselling', 'osc']
  const { setOpen: setChat } = useChat()
  const pill = 'inline-flex min-h-11 items-center rounded-full border border-teal-800 bg-white px-4 text-teal-900 hover:bg-teal-50'
  return (
    <section className="space-y-4 rounded-2xl border border-teal-200 bg-teal-50 p-6" aria-labelledby="next-h" data-testid="next-steps">
      <h2 id="next-h" className="text-xl font-semibold text-teal-900">{ui.next}</h2>
      <p className="max-w-2xl leading-relaxed">{help ? `${help} ` : ''}{ui.nextIntro}</p>
      <div className="flex flex-wrap gap-2">{cats.map((c) => <FindServicesButton key={c} category={c} />)}</div>
      <div className="flex flex-wrap gap-2 text-sm">
        <button type="button" onClick={() => setChat(true)} className="inline-flex min-h-11 items-center rounded-full bg-teal-800 px-4 font-medium text-white hover:bg-teal-900">{ui.ask}</button>
        <a className={pill} href="/emergency.html">{ui.helpNow}</a>
      </div>
      <p className="text-sm text-slate-700">{ui.danger}</p>
    </section>
  )
}

function MythFact({ ui, myth, fact }: { ui: Ui; myth: string; fact: string }) {
  const [shown, setShown] = useState(false)
  return (
    <section className="rounded-2xl bg-slate-800 p-6 text-white" aria-labelledby="myth-h" data-testid="myth-fact">
      <p id="myth-h" className="text-sm font-semibold text-sky-200">{ui.mythOrFact}</p>
      <p className="mt-2 text-xl font-semibold leading-snug">“{myth}”</p>
      {!shown ? (
        <button type="button" onClick={() => setShown(true)} className="mt-4 min-h-11 rounded-full bg-white px-5 font-medium text-slate-900 hover:bg-sky-100">{ui.showMe}</button>
      ) : (
        <div aria-live="polite" className="mt-4 rounded-xl bg-white p-4 text-slate-900">
          <p className="font-bold text-red-700">{ui.myth}</p>
          <p className="mt-1 leading-relaxed"><strong>{ui.fact}: </strong>{fact}</p>
          <button type="button" onClick={() => setShown(false)} className="mt-2 text-sm text-teal-800 underline">{ui.hide}</button>
        </div>
      )}
    </section>
  )
}

const ALL = ['law', 'rights', 'limits', 'sources']

function Article({ topic, onOpen, onBack }: { topic: Topic; onOpen: (id: TopicId) => void; onBack: () => void }) {
  const { text } = useRights()
  const ui = text.ui
  const tx = text.topics[topic.id]
  const order = useMemo(() => [...new Set([...[...topic.law, ...topic.rights, ...topic.limits].flatMap((p) => p.src), ...topic.myth])], [topic])
  const [open, setOpen] = useState<Set<string>>(new Set(['law']))
  const toggle = (k: string) => setOpen((o) => { const n = new Set(o); if (n.has(k)) n.delete(k); else n.add(k); return n })
  const allOpen = open.size === ALL.length
  // Focus the title once when the article opens. (Doing it on every render jumped the page to the top on each click.)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    window.scrollTo?.({ top: 0 })
    heading.current?.focus({ preventScroll: true })
  }, [])

  return (
    <article className="space-y-6" data-testid="rights-article">
      <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-teal-800 bg-white px-4 text-sm text-teal-900 hover:bg-teal-50">
        <span aria-hidden="true">←</span> {ui.allTopics}
      </button>

      <header className="flex flex-col gap-5 rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-100 via-white to-teal-50 p-6 md:flex-row md:items-center lg:p-8">
        <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-800 text-white"><Icon id={topic.id} size={32} /></span>
        <div className="space-y-2">
          <h1 ref={heading} tabIndex={-1} className="text-3xl font-semibold tracking-tight text-teal-900">{tx.title}</h1>
          <p className="text-lg leading-relaxed text-slate-700">{tx.short}</p>
          <p className="font-medium text-teal-900">{ui.notFault}</p>
        </div>
      </header>

      <section aria-labelledby="glance-h" data-testid="glance">
        <h2 id="glance-h" className="text-xl font-semibold text-teal-900">{ui.glance}</h2>
        <ol className="mt-3 grid gap-4 md:grid-cols-3">
          {tx.glance.map((g, i) => (
            <li key={g} className="k-card flex items-center gap-4 p-5">
              <span aria-hidden="true" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-800 font-semibold text-white">{i + 1}</span>
              <span className="leading-snug">{g}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-teal-900">{ui.more}</h2>
            <button type="button" onClick={() => setOpen(allOpen ? new Set() : new Set(ALL))} className="min-h-11 shrink-0 text-sm text-teal-800 underline">
              {allOpen ? ui.closeAll : ui.openAll}
            </button>
          </div>
          <Drop id="law" title={ui.law} open={open.has('law')} onToggle={() => toggle('law')}>
            <Points items={tx.law} cites={topic.law} general={ui.general} />
          </Drop>
          <Drop id="rights" title={ui.rights} open={open.has('rights')} onToggle={() => toggle('rights')}>
            <Points items={tx.rights} cites={topic.rights} general={ui.general} />
          </Drop>
          <Drop id="limits" title={ui.limits} open={open.has('limits')} onToggle={() => toggle('limits')}>
            <Points items={tx.limits} cites={topic.limits} general={ui.general} />
          </Drop>
          <Drop id="sources" title={ui.sources} open={open.has('sources')} onToggle={() => toggle('sources')}>
            <ul className="space-y-4" data-testid="sources">
              {order.map((id) => {
                const s = SOURCE_BY_ID[id]
                return (
                  <li key={id} className="leading-relaxed">
                    <span dir="ltr" lang="en">
                      <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-medium text-teal-800 underline">{s.title}</a>
                      <span className="block text-sm text-slate-700">{s.instrument}, {s.year}</span>
                    </span>
                    <span className="block text-sm text-slate-600">{s.verified === 'text' ? ui.checkedText : ui.checkedSummary}</span>
                  </li>
                )
              })}
            </ul>
            <p className="mt-4 text-sm text-slate-700">{ui.sourceNote}</p>
          </Drop>
        </div>

        <aside className="space-y-4">
          <MythFact ui={ui} myth={tx.myth} fact={tx.fact} />
          <NextSteps ui={ui} topic={topic} help={tx.help} />
          <section className="k-card p-5" aria-labelledby="rel-h">
            <h2 id="rel-h" className="text-lg font-semibold text-teal-900">{ui.related}</h2>
            <div className="mt-3 flex flex-col gap-2">
              {topic.related.map((id) => (
                <button key={id} type="button" onClick={() => onOpen(id)} className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 px-3 text-start text-sm text-teal-900 hover:border-teal-800 hover:bg-teal-50">
                  <Icon id={id} size={18} />{text.topics[id].title}
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>
      <Notice ui={ui} />
    </article>
  )
}

export default function Rights() {
  const { lang, text } = useRights()
  const ui = text.ui
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<TopicId | null>(null)
  const results = useMemo(() => (query ? searchTopics(query, lang) : TOPICS), [query, lang])

  if (openId) {
    // keyed by topic so drop-downs and the myth card start closed on every topic
    return <Article key={openId} topic={TOPIC_BY_ID[openId]} onOpen={setOpenId} onBack={() => setOpenId(null)} />
  }

  return (
    <div className="space-y-8">
      <PageHeader icon="rights" title={ui.heading} intro={ui.intro}>
        <Notice ui={ui} />
      </PageHeader>

      <div>
        <label htmlFor="rights-search" className="text-lg font-semibold text-teal-900">{ui.searchLabel}</label>
        <div className="mt-2 flex gap-2">
          <input
            id="rights-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
            placeholder={ui.searchPlaceholder}
            className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base focus:border-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-800/30"
          />
          {query && <button type="button" onClick={() => setQuery('')} className="min-h-12 shrink-0 rounded-xl border border-teal-800 bg-white px-5 text-teal-900 hover:bg-teal-50">{ui.clear}</button>}
        </div>
        <p className="mt-1 text-sm text-slate-600">{ui.searchPrivate}</p>
      </div>

      <p role="status" className="sr-only">{query ? `${results.length} / ${TOPICS.length}` : ''}</p>
      {results.length === 0 ? (
        <section className="k-card space-y-3 p-6" data-testid="no-results">
          <p className="text-lg">{ui.noResults}</p>
          <button type="button" onClick={() => setQuery('')} className="min-h-11 rounded-full border border-teal-800 bg-white px-4 text-teal-900 hover:bg-teal-50">{ui.showAll}</button>
        </section>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {results.map((t, i) => (
            <li key={t.id} data-testid="topic-card">
              <button
                type="button"
                onClick={() => setOpenId(t.id)}
                aria-label={`${ui.learn}: ${text.topics[t.id].title}`}
                className={`k-card k-card-link flex h-full w-full flex-col items-start gap-3 border-t-4 p-6 text-start ${ACCENT[i % ACCENT.length]}`}
              >
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-800"><Icon id={t.id} /></span>
                <span className="text-lg font-semibold leading-snug text-teal-900">{text.topics[t.id].title}</span>
                <span className="flex-1 leading-relaxed text-slate-600">{text.topics[t.id].short}</span>
                <span className="text-sm font-semibold text-teal-800">{ui.learn} →</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <NextSteps ui={ui} />
    </div>
  )
}
