import { useContent } from '../content/useContent'

export default function ReviewNotice() {
  const c = useContent()
  return (
    <p className="rounded border border-amber-400 bg-amber-50 p-3 text-sm text-amber-950" role="note">
      {c.reviewNotice}
    </p>
  )
}
