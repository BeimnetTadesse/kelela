import { A11Y } from '../content/a11y'
import { useT } from '../i18n/LanguageContext'

export default function Accessibility() {
  const { lang } = useT()
  const a = A11Y[lang]
  const table = (title: string, rows: [string, string][]) => (
    <table className="k-card w-full max-w-3xl text-start">
      <caption className="mb-2 text-start text-lg font-semibold text-teal-900">{title}</caption>
      <thead><tr className="border-b border-slate-200"><th scope="col" className="p-3 text-start">{a.keys}</th><th scope="col" className="p-3 text-start">{a.action}</th></tr></thead>
      <tbody>
        {rows.map(([key, what]) => (
          <tr key={key} className="border-b border-slate-100">
            <th scope="row" className="whitespace-nowrap p-3 text-start align-top"><kbd dir="ltr">{key}</kbd></th>
            <td className="p-3">{what}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold tracking-tight text-teal-900">{a.help}</h1>
      <p className="max-w-3xl">{a.intro}</p>
      {table(a.help, [['Tab', a.tab], ['Shift + Tab', a.shiftTab], ['Enter', a.enter], ['Space', a.space], ['↑ ↓ ← →', a.arrows], ['Esc', a.esc], ['Esc, Esc', a.escTwice]])}
      {table(a.readerHeading, [['H', a.headings], ['D / R', a.landmarks], ['B', a.buttons], ['F', a.fields], ['F6 / F7', a.list]])}
    </div>
  )
}
