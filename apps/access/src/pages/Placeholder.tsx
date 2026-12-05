import { Link } from 'react-router-dom'
import { useT } from '../i18n/LanguageContext'

// Honest stand-in for features arriving in later milestones.
export default function Placeholder({ title, milestone }: { title: string; milestone?: string }) {
  const { t } = useT()
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold">{title}</h1>
      {milestone && (
        <p className="rounded border border-dashed border-slate-400 bg-white p-4">
          {t.placeholder.notBuilt} <span className="text-sm text-slate-600">(planned: {milestone})</span>
        </p>
      )}
      <Link to="/" className="inline-flex min-h-11 items-center text-teal-800 underline">
        {t.placeholder.back}
      </Link>
    </div>
  )
}
