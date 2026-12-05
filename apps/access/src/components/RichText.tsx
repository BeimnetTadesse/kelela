import type { ReactNode } from 'react'

// The little formatting the guide uses: paragraphs, "- " and "1. " lists, and **bold**. Built as React
// elements, so text from the model can never become HTML.
const BULLET = /^\s*[-*•]\s+/
const NUMBER = /^\s*\d{1,2}[.)]\s+/

const inline = (s: string): ReactNode[] =>
  s.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part.replace(/\*/g, '')))

export default function RichText({ text, lang }: { text: string; lang?: string }) {
  const blocks: { kind: 'p' | 'ul' | 'ol'; lines: string[]; start?: number }[] = []
  let gap = true
  for (const line of text.split('\n')) {
    if (!line.trim()) { gap = true; continue }
    const kind = BULLET.test(line) ? 'ul' : NUMBER.test(line) ? 'ol' : 'p'
    const last = blocks[blocks.length - 1]
    const item = line.replace(kind === 'ul' ? BULLET : kind === 'ol' ? NUMBER : /^\s+/, '')
    if (last && last.kind === kind && (kind !== 'p' || !gap)) last.lines.push(item)
    else blocks.push({ kind, lines: [item], start: kind === 'ol' ? parseInt(line, 10) : undefined })
    gap = false
  }
  return (
    <div dir="auto" lang={lang} className="space-y-2 leading-relaxed">
      {blocks.map((b, i) => {
        if (b.kind === 'p') return <p key={i} className="whitespace-pre-line">{inline(b.lines.join('\n'))}</p>
        const items = b.lines.map((l, j) => <li key={j}>{inline(l)}</li>)
        return b.kind === 'ul'
          ? <ul key={i} className="list-disc space-y-1 ps-5">{items}</ul>
          : <ol key={i} start={b.start} className="list-decimal space-y-1 ps-5">{items}</ol>
      })}
    </div>
  )
}
