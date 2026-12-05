import '../index.css'
import { installEscapeExit, quickExit } from '../lib/quickExit'
import { type EmergencyData, isEmergencyData, numbersForCard, todayISO } from './logic'
import { renderNumbers, renderQuickCalls } from './render'
import { type Loaded, RTL, type EmergencyLang, loadLocale, translatePage } from './translate'
import { enFeatures } from './features'
import { initNearby } from './nearby'
import { enUi } from './ui'
import { regionNamesFor } from '../i18n/regions'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

document.getElementById('quick-exit')?.addEventListener('click', quickExit)
installEscapeExit()

// Language: the choice made on the main site (kept for this tab only). Non-English text is a DRAFT
// that has not been reviewed by native speakers; the page says so, in that language. Anything without
// a translation stays English. Everything below works with the English page if this fails.
let ui = enUi
let feat = enFeatures
let lang: EmergencyLang = 'en'
try {
  const stored = sessionStorage.getItem('kelela.lang')
  if (stored === 'am' || stored === 'om' || stored === 'ti' || stored === 'ar') lang = stored
} catch {
  /* storage unavailable: stay in English */
}
const ready: Promise<void> = (async () => {
  if (lang === 'en') return
  try {
    const loaded: Loaded | null = await loadLocale(lang)
    if (!loaded) return
    ui = loaded.ui
    feat = loaded.features
    translatePage(document.body, loaded)
    document.documentElement.lang = lang
    document.documentElement.dir = RTL.includes(lang) ? 'rtl' : 'ltr'
  } catch {
    /* keep the English page */
  }
})()

// Be plain about calling: a computer or tablet usually cannot place a call, so say so a bit louder there.
if (!(/Android|iPhone|iPod/i.test(navigator.userAgent) || (navigator as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData?.mobile === true)) {
  $('call-note').classList.add('font-semibold', 'ring-amber-500', '!bg-amber-50')
}

function show(data: EmergencyData) {
  const today = todayISO()
  const police = numbersForCard(data, 'police', today)
  const medical = numbersForCard(data, 'medical', today)
  const talk = numbersForCard(data, 'talk', today)
  renderQuickCalls($('quick-calls'), [police, medical, talk], today, ui)
  const jump = document.createElement('a')
  jump.href = '#nearby'
  jump.className = 'k-btn k-btn-secondary col-span-3 !min-h-10'
  jump.textContent = `${feat.listRegion} ↓`
  $('quick-calls').append(jump)
  renderNumbers($('danger-list'), police, today, ui, feat)
  renderNumbers($('medical-numbers'), medical, today, ui, feat)
  renderNumbers($('talk-list'), talk, today, ui, feat)
  // The "nothing verified" note depends on REAL verified entries only: a fictional demo row
  // must not hide the fact that no real number has been verified.
  $('danger-none').classList.toggle('hidden', police.some((n) => !n.synthetic))
  $('talk-none').classList.toggle('hidden', talk.some((n) => !n.synthetic))

  const select = $<HTMLSelectElement>('region')
  for (const r of data.regions) select.append(new Option(regionNamesFor(lang)[r.slug] ?? r.name, r.slug))
  $('updated').textContent = ui.updated(data.generated_on)

  $('map-column').setAttribute('aria-label', feat.mapLabel)
  initNearby({ mount: $('nearby-mount'), mapMount: $('map-mount'), select, data, today, ui, feat })
}

// The ONLY request the page's code makes: a static file from the same origin (never /api).
// (The map pictures are plain <img> tiles that the browser loads from OpenStreetMap; see tilemap.ts.)
fetch('/emergency-data.json', { cache: 'no-cache' })
  .then((r) => {
    if (!r.ok) throw new Error('load failed')
    return r.json()
  })
  .then(async (d: unknown) => {
    if (!isEmergencyData(d)) throw new Error('bad data')
    await ready // text is translated first, so dynamic rows use the same language
    show(d)
  })
  .catch(async () => {
    await ready
    const note = $('load-note')
    note.textContent = ui.loadFail
    note.classList.remove('hidden')
  })
