import { useEffect, useState } from 'react'

const QUERY = '(max-width: 63.99rem)' // below Tailwind's `lg`, where the chat fills the screen

export function useCompact(): boolean {
  const [compact, setCompact] = useState(() => window.matchMedia?.(QUERY).matches ?? false)
  useEffect(() => {
    const media = window.matchMedia?.(QUERY)
    if (!media) return
    const change = () => setCompact(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  return compact
}
