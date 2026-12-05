import Screenshots from '../components/Screenshots'
import { getAppText } from '../content/getApp'
import { ONLINE } from '../content/onlineTools'
import { useT } from '../i18n/LanguageContext'

export const APK_PATH = '/downloads/lumi.apk'

export default function GetApp({ apk = __APK__ }: { apk?: typeof __APK__ }) {
  const { lang } = useT()
  const { text: a, lang: textLang } = getAppText(lang)
  return (
    <div lang={textLang} className="space-y-14">
      <header className="k-navy k-hero rounded-3xl px-6 py-12 text-center lg:py-16">
        <h1 className="text-3xl font-semibold tracking-tight lg:text-5xl">{ONLINE[lang].getApp}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-teal-100">{a.intro}</p>
        <div className="mt-7 flex flex-col items-center gap-3">
          {apk ? (
            <>
              <a href={APK_PATH} download className="k-btn k-btn-primary !min-h-14 !rounded-full px-9 text-lg">⬇ {a.download}</a>
              <p className="text-sm font-semibold text-slate-700">{a.version(apk.version)} · {a.size((apk.bytes / 1048576).toFixed(1))} · {a.android}</p>
            </>
          ) : <p role="note" className="rounded-xl bg-amber-50 px-5 py-3 text-amber-950">{a.noFile}</p>}
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="install-h" className="k-card p-6">
          <h2 id="install-h" className="text-xl font-semibold text-teal-900">{a.installHeading}</h2>
          <ul className="mt-3 list-disc space-y-2 ps-5 leading-relaxed">{a.install.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
        <section aria-labelledby="about-h" className="k-card p-6">
          <h2 id="about-h" className="text-xl font-semibold text-teal-900">{a.aboutHeading}</h2>
          <p className="mt-3 leading-relaxed">{a.about}</p>
          <p role="note" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">{a.needsServer}</p>
        </section>
      </div>

      <Screenshots t={a} />

      <section aria-labelledby="now-h" className="space-y-5">
        <h2 id="now-h" className="text-center text-2xl font-semibold text-teal-900">{a.nowHeading}</h2>
        <ul className="flex flex-wrap justify-center gap-4">
          {a.now.map((f) => (
            <li key={f.title} className="k-card w-full border-t-4 border-t-teal-800 p-5 md:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.7rem)]">
              <h3 className="text-lg font-semibold text-teal-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
