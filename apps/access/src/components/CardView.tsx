import type { KnowledgeCard } from '../api/guide'
import { useGuideText } from '../i18n/LanguageContext'

/** A reviewed card, as the guide shows it in an answer. */
export default function CardView({ card }: { card: KnowledgeCard }) {
  const g = useGuideText()
  return (
    <article className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3" aria-label={card.title}>
      <h3 className="font-semibold text-teal-900">{card.title}</h3>
      {card.body.map((p, i) => <p key={i} className="leading-relaxed">{p}</p>)}
      <p className="text-sm text-slate-700">{g.generalNote}</p>
      {card.synthetic && <p className="text-xs font-medium text-amber-900">{g.syntheticTag}</p>}
    </article>
  )
}
